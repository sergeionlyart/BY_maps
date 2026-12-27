'use client';

import Link from 'next/link';
import { useLocalizedHref, useT } from '@/lib/i18n';
import type { ResearchEntry } from '@/lib/research';

type Props = {
  entry: ResearchEntry;
  heading: 'h2' | 'h3';
  question?: string;
};

/** Одна ссылка на всю опубликованную карточку. В плане нет кликабельных заглушек. */
export default function ResearchCard({ entry, heading: Heading, question = entry.question }: Props) {
  const t = useT();
  const href = useLocalizedHref();
  const published = entry.status === 'published';
  const content = (
    <>
      <div className="card-code">
        <span className="ccode">{entry.code}</span>
        {entry.artifact && <span className="card-ver">{t('Пакет')} v{entry.artifact.version}</span>}
        {!published && <span>{t('этап')} {entry.stage} {t('плана')}</span>}
      </div>
      <Heading className="card-title">{t(entry.title)}</Heading>
      <p>{t(question)}</p>
      {published && <div className="card-foot">{t('Открыть исследование →')}</div>}
    </>
  );
  return published
    ? <Link className="card research-card" href={href('/research/' + entry.slug)}>{content}</Link>
    : <div className="card research-card planned">{content}</div>;
}
