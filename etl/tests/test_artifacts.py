"""Тесты конвейера пакетов: сборка-валидация, ловля подделок, гейты."""
import json
import shutil
import zipfile

import pytest

from etl.common import ROOT
from etl.artifacts.build import all_slugs, load_spec, stage, ARTIFACTS_OUT
from etl.artifacts.validate import (ValidationError, validate_tree,
                                    run_reproduction, validate_zip)


@pytest.fixture(scope="module")
def staged(tmp_path_factory):
    """Собранное дерево пакета zipf во временной директории."""
    dest = tmp_path_factory.mktemp("pkg") / "by-maps-zipf"
    dest.mkdir()
    stage("zipf", load_spec("zipf"), dest)
    return dest


def test_all_published_zips_validate_structurally():
    zips = sorted(ARTIFACTS_OUT.glob("by-maps-*.zip"))
    assert zips, "нет опубликованных пакетов"
    for z in zips:
        validate_zip(z, run=False)


def test_staged_tree_validates_and_reproduces(staged):
    m = validate_tree(staged)
    run_reproduction(staged, m)


def test_tampered_data_is_caught(staged, tmp_path):
    box = tmp_path / "t1"
    shutil.copytree(staged, box)
    target = box / "data" / "final" / "zipf_slopes.csv"
    target.write_text(target.read_text().replace("-0.9651", "-0.5000"))
    with pytest.raises(ValidationError, match="sha256|сумма"):
        validate_tree(box)


def test_extra_undeclared_file_is_caught(staged, tmp_path):
    box = tmp_path / "t2"
    shutil.copytree(staged, box)
    (box / "malware.py").write_text("print('hi')")
    with pytest.raises(ValidationError, match="не описан"):
        validate_tree(box)


def test_out_of_tolerance_result_is_caught(staged, tmp_path):
    box = tmp_path / "t3"
    shutil.copytree(staged, box)
    m = validate_tree(box)
    m["expected_results"][0]["value"] += 1.0  # заведомо ложное ожидание
    with pytest.raises(ValidationError, match="допуск"):
        run_reproduction(box, m)


def test_method_blocks_exist_for_published_slugs():
    """Гейт Р3: инфографика без методблока не публикуется."""
    methods = ROOT / "web" / "public" / "content" / "methods"
    for slug in all_slugs():
        f = methods / f"{slug}.md"
        assert f.is_file() and len(f.read_text()) > 500, (
            f"нет методологического блока для '{slug}': {f}")
    # ретро-методблок главной карты (TASK_SPEC Р3, этап 0)
    assert (methods / "map.md").is_file()


@pytest.mark.parametrize("slug", all_slugs())
def test_zip_matches_staged_content(slug, tmp_path):
    """Проверяем входы каждого выпуска до сжатия, чтобы назвать расходящийся файл."""
    spec = load_spec(slug)
    stage(slug, spec, tmp_path)
    name = f"by-maps-{slug}-v{spec['version']}"
    files = {f"{name}/{p.relative_to(tmp_path).as_posix()}": p
             for p in tmp_path.rglob("*") if p.is_file()}
    with zipfile.ZipFile(ARTIFACTS_OUT / f"{name}.zip") as zf:
        assert sorted(zf.namelist()) == sorted(files)
        # Сначала проверяем входные файлы. Манифест и суммы меняются вслед за ними.
        generated = {f"{name}/manifest.json", f"{name}/checks/checksums.sha256"}
        for path in sorted(files, key=lambda x: (x in generated, x)):
            if zf.read(path) != files[path].read_bytes():
                pytest.fail(f"{path} расходится с опубликованным ZIP. "
                            "Проверьте входы выпуска в artifact.yaml.")
