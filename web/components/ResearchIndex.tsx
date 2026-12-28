'use client';

import Link from 'next/link';
import ResearchCard from '@/components/ResearchCard';
import { useLocalizedHref, useT } from '@/lib/i18n';
import { RESEARCH } from '@/lib/research';

const published = RESEARCH.filter(r => r.status === 'published');
const planned = RESEARCH.filter(r => r.status === 'planned');

export default function ResearchIndex() {
  const t = useT();
  const href = useLocalizedHref();
  return (
    <main className="page research-index">
      <h1>{t('Исследования')}</h1>
      <p className="page-lead">
        {t('Каждое исследование публикуется с методологическим блоком (данные, преобразования, ограничения) и')}{' '}
        <Link href={href('/artifacts')}>{t('проверяемым пакетом артефактов')}</Link>
        {t(': данные + код + допущения, достаточные, чтобы воспроизвести и оспорить каждое число.')}
      </p>
      <div className="cards research-cards">
        {published.map(entry => <ResearchCard key={entry.slug} entry={entry} heading="h2" />)}
      </div>
      {planned.length > 0 && (
        <section>
          <h2>{t('В плане работ')}</h2>
          <div className="cards research-cards">
            {planned.map(entry => <ResearchCard key={entry.slug} entry={entry} heading="h3" />)}
          </div>
        </section>
      )}
      <p className="hint">
        {t('Порядок и зависимости этапов — в')}{' '}
        <a
          href="https://github.com/sergeionlyart/BY_maps/blob/master/docs/TASK_SPEC.md"
          target="_blank" rel="noreferrer"
        >{t('задании на доработку (TASK_SPEC.md)')}</a>.
      </p>
    </main>
  );
}
