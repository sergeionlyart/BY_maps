// Публичные очерки есть только у районов, для которых проверены спрос и ряды.
export const districts = [
  { slug: 'stolinski', ru: 'Столинский район', be: 'Столінскі раён' },
  { slug: 'minski', ru: 'Минский район', be: 'Мінскі раён' },
  { slug: 'pinski', ru: 'Пинский район', be: 'Пінскі раён' },
] as const;

export type DistrictSlug = typeof districts[number]['slug'];
