/** Реестр исследований (TASK_SPEC.md, Р2). Публикация требует методблока
 *  и проверяемого пакета - гейт в CI. */

export interface ResearchEntry {
  slug: string;
  code: string;
  title: string;
  question: string;
  status: 'published' | 'planned';
  /** этап приоритетного плана (TASK_SPEC §6) */
  stage: number;
  /** slug пакета артефактов, если отличается от route-slug (напр. ml → mlchallenger) */
  artifactSlug?: string;
  artifact?: { file: string; version: string; sizeKb: number };
}

// В клиентские компоненты попадают только данные выпуска. Полный каталог
// с архивными версиями и контрольными суммами читают тесты публикации.
function release(slug: string, version: string, sizeKb: number) {
  const directory = `by-maps-${slug}-v${version}`;
  return { version, sizeKb, directory, file: `${directory}.zip` };
}

export const AGING_ARTIFACT = release('aging', '1.0.3', 712);
export const NIGHTLIGHTS_ARTIFACT = release('nightlights', '2.1.2', 4645);

export const RESEARCH: ResearchEntry[] = [
  {
    slug: 'zipf',
    code: 'INF-01',
    title: 'Иерархия городов и закон Ципфа',
    question:
      'Как менялось соответствие городской системы закону Ципфа в 1897–2026 гг. и когда возникла макроцефалия Минска (сегодня — 4× Гомеля при «ципфовском» ожидании 2×)?',
    status: 'published',
    stage: 1,
    artifact: { file: 'by-maps-zipf-v1.0.0.zip', version: '1.0.0', sizeKb: 68 },
  },
  {
    slug: 'aging',
    code: 'INF-02',
    title: 'Старение районов',
    question:
      'Где и когда возрастная структура делает депопуляцию самоподдерживающейся — естественная убыль даже при нулевой миграции?',
    status: 'published',
    stage: 4,
    artifact: AGING_ARTIFACT,
  },
  {
    slug: 'wages',
    code: 'INF-03',
    title: 'Зарплата × динамика населения',
    question:
      'Следует ли население за деньгами: эластичность десятилетней динамики района по зарплатному дифференциалу к Минску и аномалии (моногорода, агрогородки)?',
    status: 'published',
    stage: 6,
    artifact: { file: 'by-maps-wages-v1.0.0.zip', version: '1.0.0', sizeKb: 136 },
  },
  {
    slug: 'access',
    code: 'INF-04',
    title: 'Транспортная доступность и «тень Минска»',
    question:
      'Пригород (<45 мин) растёт, кольцо 1,5–2,5 ч убывает быстрее всего? Как закрытие границ с ЕС изменило положение западных районов?',
    status: 'published',
    stage: 6,
    artifact: { file: 'by-maps-access-v1.0.0.zip', version: '1.0.0', sizeKb: 13950 },
  },
  {
    slug: 'migration',
    code: 'INF-05',
    title: 'Внутренняя и внешняя миграция',
    question:
      'Как устроена «лестница» село → райцентр → облцентр → Минск → зарубеж; каковы масштабы и география волны 2020+?',
    status: 'published',
    stage: 7,
    artifact: { file: 'by-maps-migration-v1.0.0.zip', version: '1.0.0', sizeKb: 2402 },
  },
  {
    slug: 'monotowns',
    code: 'INF-06',
    title: 'Моногорода и градообразующие предприятия',
    question:
      'Насколько траектория моногорода определяется состоянием градообразующего предприятия; кто в зоне риска при негативном сценарии?',
    status: 'published',
    stage: 8,
    artifact: { file: 'by-maps-monotowns-v1.0.0.zip', version: '1.0.0', sizeKb: 145 },
  },
  {
    slug: 'chernobyl',
    code: 'INF-07',
    title: 'Чернобыльский след',
    question:
      'Как отселение изменило траектории юго-восточных районов относительно демографически схожих незагрязнённых?',
    status: 'published',
    stage: 4,
    artifact: { file: 'by-maps-chernobyl-v1.0.0.zip', version: '1.0.0', sizeKb: 614 },
  },
  {
    slug: 'nightlights',
    code: 'INF-08',
    title: 'Беларусь из космоса, 1992–2075',
    question:
      'Что 33 года ночной светимости (DMSP + VIIRS) говорят о расхождении света и официального населения — и как выглядела бы карта света при трёх сценариях прогноза?',
    status: 'published',
    stage: 7,
    artifact: NIGHTLIGHTS_ARTIFACT,
  },
  {
    slug: 'shocks',
    code: 'INF-09',
    title: 'Демографические шоки XX века',
    question:
      'Вклад Первой мировой, границы 1921–1939, репрессий, Второй мировой, Холокоста и «неперспективных деревень» в сегодняшнюю карту?',
    status: 'published',
    stage: 8,
    artifact: { file: 'by-maps-shocks-v1.0.0.zip', version: '1.0.0', sizeKb: 114 },
  },
  {
    slug: 'ml',
    code: 'ML',
    title: 'ML-challenger: слепые пятна структурной модели',
    question:
      'Где когортная модель районов (CCR/Гамильтон-Перри) систематически ошибается и по какому сигналу, которого она не видит? Градиентный бустинг на её ошибке 2019→2026 — как диагностика, не как конкурирующий прогноз.',
    status: 'published',
    stage: 8,
    artifactSlug: 'mlchallenger',
    artifact: { file: 'by-maps-mlchallenger-v1.0.0.zip', version: '1.0.0', sizeKb: 872 },
  },
  {
    slug: 'urban-overhang',
    code: 'INF-12',
    title: 'Цена пустеющей карты: материальный навес городов',
    question:
      'Что происходит с физической оболочкой города, когда людей становится меньше? Спутниковый ряд застройки GHSL 1975–2020 против рядов населения: где накопленный фонд на жителя растёт, где активность смещается из ядра на край — и где навеса нет.',
    status: 'published',
    stage: 9,
    artifact: { file: 'by-maps-urban-overhang-v1.0.0.zip', version: '1.0.0', sizeKb: 743 },
  },
  /* INF-13 BEGIN */
  {
    slug: 'pension',
    code: 'INF-13',
    title: 'Кто кого содержит: коэффициент поддержки по районам',
    question:
      'Сколько работающих (по годовой законной границе трудоспособного возраста, не по константе) приходится на одного человека старше трудоспособного возраста — в каждом из 118 районов Беларуси, 1989–2056 — и в каком году район проходит пороги 3:1, 1,5:1, 1:1? Как это меняется при трёх сценариях, двух стартовых рядах и трёх вариантах пенсионного возраста?',
    status: 'published',
    stage: 9,
    artifact: { file: 'by-maps-pension-v1.0.0.zip', version: '1.0.0', sizeKb: 4280 },
  },
  /* INF-13 END */
  /* INF-15 BEGIN */
  {
    slug: 'grid',
    code: 'INF-15',
    title: 'Полотно: карта расселения Беларуси по сетке 1 км',
    question:
      'Как устроено расселение Беларуси без административных границ — сеткой в один километр — с 1975 по 2020 год и куда оно идёт до 2050-го? Люди концентрируются быстрее, чем пустеет территория — но проверка независимым сенсором (ночные огни) не подтвердила совпадение направления изменений, поэтому вывод подаётся как открытый вопрос.',
    status: 'published',
    stage: 10,
    artifact: { file: 'by-maps-grid-v1.3.0.zip', version: '1.3.0', sizeKb: 18865 },
  },
  /* INF-15 END */
  /* INF-20 BEGIN */
  {
    slug: 'seam',
    code: 'INF-20',
    title: 'Шов на карте: Беларусь и соседи по обе стороны границы',
    question:
      'Видна ли государственная граница Беларуси из космоса — в полях, застройке и ночных огнях по обе стороны пяти границ? Разрывная регрессия по 234 тысячам квадратов 1 км: шов есть в пашне, но не в росте застройки и не в яркости огней при равной застройке.',
    status: 'published',
    stage: 11,
    artifact: { file: 'by-maps-seam-v1.0.0.zip', version: '1.0.0', sizeKb: 11667 },
  },
  /* INF-20 END */
];
