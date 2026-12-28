'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import type { LandingFacts } from '@/lib/publicationFacts';
import { RESEARCH } from '@/lib/research';
import BelarusOutline from '@/components/BelarusOutline';
import LandingIndicators from '@/components/LandingIndicators';
import ResearchCard from '@/components/ResearchCard';
import AuthorCard from '@/components/AuthorCard';
import { useT, useLang, useLocalizedHref } from '@/lib/i18n';
import { districts } from '@/lib/districts';
import { localizedHref } from '@/lib/navigation';

const highlights: Record<string, string> = {
  aging: 'В каких районах естественная убыль сохранится даже без миграции?',
  grid: 'Как менялась плотность населения с 1975 по 2020 год?',
};
const published = RESEARCH.filter(r => r.status === 'published');
const featured = published.filter(r => highlights[r.slug]);

export default function LandingBody({ facts }: { facts: LandingFacts }) {
  const t = useT();
  const lang = useLang();
  const p = useLocalizedHref();

  // Старые ссылки на район сохраняют язык, параметры и якорь.
  useEffect(() => {
    const { search, hash } = window.location;
    if (new URLSearchParams(search).get('sel')) {
      window.location.replace(localizedHref('/map' + search + hash, lang));
    }
  }, [lang]);

  return (
    <main className="page land">
      <section className="land-hero">
        <div>
          <p className="land-kicker">{facts.kicker}</p>
          <h1 className="land-title">{facts.headline}</h1>
          <p className="land-lead">{facts.lead}</p>
          <div className="land-cta">
            <Link href={p('/map')} className="btn primary">{t('Открыть карту →')}</Link>
            <Link href={p('/article')} className="btn">{t('Читать статью')}</Link>
          </div>
        </div>
        <BelarusOutline className="land-hero-outline" fill="var(--tint)" labels={lang} />
      </section>

      <LandingIndicators facts={facts} />

      <section className="land-research">
        <div className="land-section-heading">
          <h2>{t('Исследования')}</h2>
          <Link href={p('/research')} aria-label={`${t('Все')} ${facts.studies}`}>
            {t('Все')} {published.length} →
          </Link>
        </div>
        <div className="cards research-cards">
          {featured.map(entry => (
            <ResearchCard key={entry.slug} entry={entry} heading="h3" question={highlights[entry.slug]} />
          ))}
        </div>
      </section>

      <section>
        <h2>{lang === 'be' ? 'Насельніцтва раёнаў' : 'Население районов'}</h2>
        <div className="land-districts">
          {districts.map(d => (
            <Link key={d.slug} href={p('/districts/' + d.slug)}>{d[lang]} <span aria-hidden="true">→</span></Link>
          ))}
        </div>
      </section>

      <section className="land-verify">
        <div>
          <h2>{t('Проверьте расчёты')}</h2>
          <p>{t('К каждому исследованию прилагаются данные, код и инструкция для запуска.')}</p>
        </div>
        <Link href={p('/artifacts')} className="btn primary">{t('Открыть пакеты')}</Link>
      </section>

      {/* ── О проекте / авторе ────────────────────────────────── */}
      <section className="land-about">
        <h2>{t('Кто это сделал и зачем')}</h2>
        <p className="page-lead">
          {t('BY Maps — самостоятельное открытое исследование демографии Беларуси на проверяемых данных, с явно выписанными предпосылками и ограничениями. Проект не заменяет профессиональную демографию: его прогнозы — условные сценарии, а корреляции — не причинность.')}
        </p>
        <AuthorCard variant="full" lang={lang} />
        <p className="land-about-note">
          {t('BY Maps — витрина метода: так же можно разобрать ваши данные и процессы.')}
          {lang === 'ru' && (
            <>
              {' '}
              <a href="https://dobrovola.dev/ru/work/by-maps">
                {t('Описание проекта BY Maps в исследовательском портфолио.')}
              </a>
            </>
          )}
        </p>
        <div className="land-cta">
          <a href="https://www.linkedin.com/in/sergei-audzeichyk" target="_blank" rel="noreferrer" className="btn">LinkedIn</a>
          <a href="https://www.facebook.com/share/1C5Ev1hwPw/?mibextid=wwXIfr" target="_blank" rel="noreferrer" className="btn">Facebook</a>
          <Link href={p('/about')} className="btn">{t('О проекте')}</Link>
          <Link href={p('/methodology')} className="btn">{t('Методология')}</Link>
        </div>
      </section>
    </main>
  );
}
