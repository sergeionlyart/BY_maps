# BY Maps · Компоненты и экраны

[Задача DOB-6951](https://linear.app/dobrovola/issue/DOB-6951/by-maps-33-opisat-edinuyu-sistemu-komponentov-v-figma) · [Файл Figma](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I) · [Версия на согласование](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?version-id=2437736937131587724)

Материалы для согласования перед внедрением. Состояние сайта взято из [master на момент слияния PR № 13](https://github.com/sergeionlyart/BY_maps/tree/9e3ef5b057392a68470721854d2e26dc9e222571). [Предложение CSS](proposal.css) хранится отдельно от приложения. В нём шесть дополнительных цветовых ролей, размеры отступов, скруглений и элементов управления.

## Что согласовать

1. На широком экране после вводного блока главной идут четыре показателя в один ряд. На телефоне график стоит рядом с числом. В каталоге карточка темы ведёт в исследование целиком.
2. Исследование начинается с вывода и условий расчёта. На телефоне за картой следуют показатели, пояснение ограничений и проверяемый пакет. На широком экране показатели стоят справа от карты.
3. Синий обозначает действие или основной ряд. Медный выделяет авторскую и вводную информацию. Цвета данных сохраняют значение во всех темах.

## Макеты Figma

| Страница | Ширина | RU, светлая | RU, тёмная | BE, светлая | BE, тёмная |
|---|---:|---|---|---|---|
| Главная | 1440 px | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-2) | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-135) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-476) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-609) |
| Главная | 390 px | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-266) | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-372) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-740) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=7-846) |
| Старение районов | 1440 px | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-474) | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-733) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-1482) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-1741) |
| Старение районов | 390 px | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-991) | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-1237) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-1999) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=8-2245) |
| Сетка расселения | 1440 px | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-1666) | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-1779) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-2090) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-2203) |
| Сетка расселения | 390 px | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-1891) | [Открыть](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-1991) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-2315) | [Адкрыць](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-2415) |

Это примеры компоновки. Макеты показывают выбранные состояния исследований. Действия, переключение языка и повтор запросов проверяются в работающем приложении. Перед выпуском нужна вычитка новых белорусских формулировок.

В макетах сокращён подвал и опущен блок автора. При внедрении в DOB-6952 сохранить авторский блок, методические оговорки и все ссылки из [главной](../../../web/components/LandingBody.tsx) и [подвала](../../../web/components/Footer.tsx). Сверить пункты B-1, B-2 и B-4 требований к бренду.

## Компоненты

| Набор | Применение в проекте | Поведение |
|---|---|---|
| [Шапка](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=5-201) | [SiteNav](../../../web/components/SiteNav.tsx) | При ширине до 980 px разделы собраны в меню. Язык сохраняет экран, район и шаг истории. |
| [Тема](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=5-202) | [LandingBody](../../../web/components/LandingBody.tsx) и [ResearchIndex](../../../web/components/ResearchIndex.tsx) | Код, версия, заголовок, вопрос и одна ссылка. Заголовок переносится без обрезки. |
| [Пакет](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=5-203) | [Каталог ZIP](../../../web/public/artifacts/catalog.json) | Версия, размер и URL берутся из каталога. Скачивание доступно без JavaScript. |
| [Действие](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=4-31) | `.btn`, `.btn.primary` | Два приоритета. Обычное, наведение, фокус, загрузка, отключено. Высота от 48 px. |
| [Переключатель](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=4-44) | `.seg`, `aria-pressed` | Выбранное состояние различимо по заливке и начертанию. Цель от 44 × 44 px. |
| [Состояния данных](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=4-67) | [MapApp](../../../web/components/MapApp.tsx) | Загрузка, пустая выборка, ошибка данных или слоя. Недоступный слой не блокирует карту. При повторе остаются год и район. |
| [Панели](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=4-90) и [мобильная версия](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=9-2575) | [MethodDrawer](../../../web/components/MethodDrawer.tsx), [GoogleAnalytics](../../../web/components/GoogleAnalytics.tsx) | Tab остаётся в модальном окне. Escape закрывает верхний слой и возвращает фокус. Решение об аналитике остаётся в потоке под ползунком. Оба действия равноценны. |

## Цвет и типографика

[Светлая тема](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=10-1890) · [Тёмная тема](https://www.figma.com/design/EEZsXo72IqWCZ2iWViKB9I?node-id=10-2172) · [Требования к бренду](../COLOR_AND_BRAND_REQUIREMENTS.md) · [Исходные переменные](../../../web/app/globals.css)

В коллекции «BY · Тема» каждой роли соответствует CSS-имя в поле Web. В обеих темах сохраняются 21 исходная роль. Отдельные цвета текста нужны в случаях, когда исходный цвет на более тёмной подложке не достигает контраста 4,5 к 1.

| Предложение | Светлая | Тёмная | Назначение |
|---|---|---|---|
| `--text-muted` | #6D6A63 | #A8A69C | Второстепенный текст на поверхностях и подложке |
| `--text-link` | #2266BD | #4593F1 | Ссылка и текстовое выделение |
| `--on-accent` | #FFFFFF | #0D0D0D | Текст на сплошных цветных кнопках |
| `--focus` | #2266BD | #5B9FE8 | Кольцо 2 px с зазором 2 px цвета поверхности |
| `--tint` | #ECF0F4 | #101419 | Подложка блока проверки |
| `--control-border` | #85847C | #808078 | Видимая граница элемента управления |

Шрифт макетов — Inter с кириллицей. В приложении сохраняется `system-ui`. Размеры приведены как кегль и высота строки в пикселях. При внедрении нужно проверить переносы на системных шрифтах.

| Стиль | px | Насыщенность |
|---|---|---:|
| Display | 52/60 | 700 |
| Title | 36/44 | 700 |
| Mobile | 30/36 | 700 |
| Section | 26/32 | 600 |
| Card | 20/26 | 600 |
| Metric | 34/40 | 700 |
| Lead | 18/28 | 400 |
| Body | 16/24 | 400 |
| Small | 14/21 | 400 |
| Button | 15/20 | 600 |
| Meta | 13/18 | 500 |
| Label | 12/16 | 600 |
| Number | 24/30 | 600 |

Базовый шаг отступов 4 px. Ширина основного блока до 1200 px, поля мобильной версии 20 px. Для четырёх показателей используются 1, 2 или 4 колонки с промежутком 16 px. При минимальной ширине карточки 240 px две колонки помещаются от 496 px, четыре от 1008 px **ширины контейнера**. При увеличенном тексте высота карточек и кнопок растёт.

## Карты и данные

- Главная использует числа из [publicationFacts](../../../web/lib/publicationFacts.ts), [ряда населения](../../../web/public/data/data.json), миграционной лестницы и прогноза. Убыль и рост подписаны. По [forecast.ts](../../../web/lib/forecast.ts) базовый сценарий показан сплошной линией, оптимистический штрихом 7 / 4, негативный штрихом 2 / 3.
- Для [aging](../../../web/components/AgingView.tsx) сохранены шесть цветов шкалы доли 65+ и границы классов 14, 16, 18, 20 и 22%. Пирамида Свислочского района показывает перепись 2019 года. Значения из [aging.json](../../../web/public/data/aging.json), версия ZIP из каталога. Контуры районов обобщены для макета. Источники геометрии — geoBoundaries (CC BY 3.0) и © OpenStreetMap contributors (ODbL).
- Для [grid](../../../web/components/GridView.tsx) в макет помещён [кадр 2020 года](../../../web/public/data/grid_frames/pop_2020.webp). Нормировка плотности и цвета соответствуют [grid_frames.py](../../../etl/grid_frames.py). Верхняя граница 5000 человек на км², γ = 0,92. На узком экране подпись «1000» отодвинута от «5000+» с сохранением положения засечки. Вывод о направлении изменений сопровождается оговоркой о ночных огнях.

## Локальная проверка

Запуск из корня проекта через Python 3.11 без установки зависимостей.

```bash
python3 -B handoff/06_brand_ui/DOB-6951/check_contrast.py
python3 -B handoff/06_brand_ui/DOB-6951/check_contrast.py --json
```

Скрипт читает обе темы из исходного CSS и предложения. Проверяет 72 сочетания для текста и 16 сочетаний для контура и фокуса. Решение принимается до округления. Код выхода 1 означает недостаточный контраст, 2 — ошибку входных данных. Проверка охватывает указанные пары. Она не оценивает весь сайт и не заменяет проверку с клавиатурой.

При внедрении проверить русскую и белорусскую версии на 360, 390, 768, 1024 и 1440 px, увеличение текста, обход Tab, закрытие Escape и отсутствие перекрытий. Следующая задача — [DOB-6952](https://linear.app/dobrovola/issue/DOB-6952/by-maps-34-unificirovat-glavnuyu-menyu-i-kartochki-katalogov).
