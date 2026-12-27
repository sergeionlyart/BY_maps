"""DOB-6951. Контраст пар из макетов. --json выводит отчёт в stdout."""

import argparse
import json
from pathlib import Path
import re
import sys


HERE = Path(__file__).resolve().parent
GLOBALS = HERE.parents[2] / "web/app/globals.css"
PROPOSAL = HERE / "proposal.css"
SURFACES = ("--page", "--surface-1", "--surface-2", "--tint")
FILLS = ("--accent", "--accent-2", "--pos", "--neg")
TEXT = ("--ink", "--ink-2", "--text-muted", "--text-link", "--accent-2", "--pos", "--neg")
CHIPS = ("--chip-data", "--chip-calc", "--chip-model", "--chip-interp")


def theme(css, mode):
    """В обоих файлах есть начальный :root и :root внутри тёмной темы."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    prefix = r"^\s*" if mode == "light" else r"@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*"
    block = re.search(prefix + r":root\s*\{([^{}]+)\}", css)
    if not block:
        raise ValueError(f"Не найден :root для {mode}")
    return dict(re.findall(r"(--[a-z0-9-]+)\s*:\s*([^;]+);", block[1]))


def rgb(value):
    if not re.fullmatch(r"#[\da-fA-F]{3}(?:[\da-fA-F]{3})?", value):
        raise ValueError(f"Ожидался непрозрачный цвет в HEX, получено {value!r}")
    code = value[1:]
    if len(code) == 3:
        code = "".join(c * 2 for c in code)
    return bytes.fromhex(code)


def luminance(value):
    def linear(channel):
        c = channel / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = map(linear, rgb(value))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def checks(tokens):
    for surface in SURFACES:
        for name in TEXT:
            yield name, surface, tokens[surface], 4.5
        for name in ("--focus", "--control-border"):
            yield name, surface, tokens[surface], 3.0
    for fill in FILLS:
        yield "--on-accent", fill, tokens[fill], 4.5
    # Как в .chip, 10% цвета метки поверх --surface-1 в sRGB.
    for name in CHIPS:
        channels = zip(rgb(tokens[name]), rgb(tokens["--surface-1"]))
        bg = "#" + "".join(f"{round(0.1 * c + 0.9 * s):02x}" for c, s in channels)
        yield name, "10% " + name + " + 90% --surface-1", bg, 4.5


def report(base_css, proposal_css):
    rows = []
    for mode in ("light", "dark"):
        tokens = {**theme(base_css, mode), **theme(proposal_css, mode)}
        for name, surface, bg, minimum in checks(tokens):
            fg = tokens[name]
            low, high = sorted((luminance(fg), luminance(bg)))
            ratio = (high + 0.05) / (low + 0.05)
            # Решение принимается до округления для вывода в таблице.
            rows.append(dict(theme=mode, role=name, surface=surface, foreground=fg,
                             background=bg, ratio=ratio, minimum=minimum, passed=ratio >= minimum))
    return dict(total=len(rows), failed=sum(not row["passed"] for row in rows), checks=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Вывести JSON вместо таблицы")
    args = parser.parse_args()
    try:
        result = report(GLOBALS.read_text(encoding="utf-8"), PROPOSAL.read_text(encoding="utf-8"))
    except (OSError, KeyError, ValueError) as error:
        print(f"Ошибка чтения переменных CSS — {error}", file=sys.stderr)
        return 2
    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(f"{'Тема':6} {'Роль':17} {'Фон':38} {'Контраст':>8} {'Порог':>6}  Итог")
        for row in result["checks"]:
            status = "OK" if row["passed"] else "FAIL"
            print(f"{row['theme']:6} {row['role']:17} {row['surface']:38} "
                  f"{row['ratio']:8.3f} {row['minimum']:6.1f}  {status}")
        print(f"Проверено {result['total']} пар. Ниже порога — {result['failed']}.")
    return int(result["failed"] > 0)


if __name__ == "__main__":
    sys.exit(main())
