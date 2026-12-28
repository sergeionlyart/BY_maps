'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AuthorCard from '@/components/AuthorCard';
import JsonLd from '@/components/JsonLd';
import StudyBrief from '@/components/StudyBrief';
import { studyGuide } from '@/lib/studyBrief';
import { articleJsonLd } from '@/lib/seo';
import { releasesForPage } from '@/lib/releases';
import { useT, useLang, useLocalizedHref } from '@/lib/i18n';
import styles from './StudyBrief.module.css';

export default function ResearchShell({
  code, slug, studyVersion, title, lead, children,
}: {
  code: string;
  /** Идентификатор маршрута, в том числе ml для пакета mlchallenger. */
  slug: string;
  /** Научная версия может отличаться от версии ZIP. */
  studyVersion?: string;
  title: string;
  lead: string;
  children: React.ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const pathname = usePathname();
  const p = useLocalizedHref();
  const be = lang === 'be';
  const [current, related] = releasesForPage(slug);
  const guide = studyGuide(slug, lang);
  const back = <Link href={p('/research')}>← {t('Исследования')}</Link>;
  const downloads = (
    <div className={`page-breadcrumb ${styles.crumb} ${guide ? styles.package : ''}`}>
      {!guide && <>{back} / {code} · </>}
      {studyVersion && `${be ? 'даследаванне' : 'исследование'} v${studyVersion} · `}
      <Link href={p('/artifacts/' + slug)}>{t('пакет')} v{current.version}</Link>
      {guide && <span>{be ? 'Даныя, код і праверка разлікаў' : 'Данные, код и проверка расчётов'}</span>}
      <span className={guide ? 'controls' : undefined}>
        <a href={current.href} download>
          {be ? 'Спампаваць ZIP' : 'Скачать ZIP'} · {current.sizeLabel}
        </a>
      </span>
      {related && (
        <a href={related.href} download>
          {t('Связанный пакет: расхождение свет/статистика')} v{related.version} (ZIP, {related.sizeLabel})
        </a>
      )}
    </div>
  );
  const intro = slug !== 'pension' && (
    <details className={styles.intro}>
      <summary>{be ? 'Пра даследаванне' : 'Об исследовании'}</summary>
      <p className="page-lead">{t(lead)}</p>
    </details>
  );

  return (
    <main className={`page page-wide ${styles.study} ${guide ? styles.wide : ''}`}>
      <JsonLd
        data={articleJsonLd({
          title: t(title),
          description: t(lead),
          path: pathname,
          lang,
          scholarly: true,
        })}
      />
      {!guide && downloads}
      <StudyBrief slug={slug} title={t(title)} breadcrumb={guide && <>{back} / {code} ·</>}>
        {guide && (
          <>
            {children}
            <div className={styles.guide}>
              <h2>{guide.heading}</h2>
              <p>{guide.text}</p>
            </div>
          </>
        )}
      </StudyBrief>
      {intro}
      {guide ? downloads : children}
      <AuthorCard variant="compact" lang={lang} />
    </main>
  );
}
