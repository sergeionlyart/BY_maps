import { describe, expect, it } from 'vitest';
import DICT from './be-dict';
import { loadContent } from './content';
import { publicationFacts } from './publicationFacts';
import { RESEARCH } from './research';

describe('Сводка проекта', () => {
  it('считает только опубликованные исследования, отдельно от прогноза и пирамиды', () => {
    const active = RESEARCH.filter(r => r.status === 'published');
    expect(active).toHaveLength(14);
    for (const { title, question } of active) {
      expect(DICT[title], title).toBeTruthy();
      expect(DICT[question], title).toBeTruthy();
    }
    const registry = [...active, { status: 'planned' as const }];
    expect(publicationFacts('ru', registry).studies).toBe('14 исследований');
    expect(publicationFacts('be', registry).studies).toBe('14 даследаванняў');
    expect(publicationFacts('ru', registry.slice(0, 2)).studies).toBe('2 исследования');
    expect(publicationFacts('be', registry.slice(0, 1)).studies).toBe('1 даследаванне');
  });

  it('измеряет интервал, а не количество годов с обеими границами', () => {
    expect(publicationFacts('ru').duration).toBe('129 лет');
    expect(publicationFacts('be').duration).toBe('129 гадоў');
    const changed = publicationFacts('ru', RESEARCH, [1897, 2028]);
    expect(changed.summary).toContain('131 год (1897–2028)');
    expect(changed.landing.headline).toContain('131 год');
  });

  for (const lang of ['ru', 'be'] as const) {
    it(`${lang} — главная, миграция, статья и описание проекта используют одни факты`, () => {
      const facts = publicationFacts(lang);
      expect(facts.period).toBe('1897–2026');
      expect(facts.landing.lead).toContain(facts.studies);
      expect(facts.landing.points[0]).toBe(515975);
      expect(facts.landing.points.at(-1)).toBe(2018281);
      expect(facts.minskGrowth).toMatch(/1959.*2019.*3,91/);
      expect(facts.migrationLead).toContain(facts.minskGrowth);
      expect(facts.migrationLead).toContain('178–416');
      expect(loadContent(lang, 'article').body).toContain(facts.minskGrowth);
      for (const name of ['about', 'article']) {
        const { body, description } = loadContent(lang, name);
        expect(body).toContain(facts.summary);
        expect(description).toContain(facts.summary);
        expect(body).not.toContain('<!-- facts:');
      }
    });
  }
});
