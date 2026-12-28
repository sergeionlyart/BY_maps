'use client';

import { useLang } from '@/lib/i18n';
import { studyBrief } from '@/lib/studyBrief';
import { methodHref } from '@/lib/methodHref';
import styles from './StudyBrief.module.css';

/** Один и тот же вывод для исследования и его пакета, включая статический экспорт.
 * В развёрнутом варианте между выводом и разбором ограничений находится карта. */
export default function StudyBrief({ slug, breadcrumb, title, children }: {
  slug: string;
  breadcrumb?: React.ReactNode;
  title?: string;
  children?: React.ReactNode;
}) {
  const lang = useLang();
  const be = lang === 'be';
  const brief = studyBrief(slug, lang);
  return (
    <div data-study={slug}>
      <div className={styles.meta}>
        {breadcrumb}
        <span data-period>{brief.period}</span>
        {!breadcrumb && <span>· {brief.kind}</span>}
      </div>
      {title && <h1 className={styles.heading}>{title}</h1>}
      <p className={styles.finding} data-finding>{brief.finding}</p>
      {children}
      <div className={styles.notes}>
        <p data-limitation>
          <strong>{be ? 'Абмежаванні' : 'Ограничения'}.</strong> {brief.limitation}
        </p>
        <a href={methodHref(slug, lang)}>{be ? 'Методыка' : 'Методика'} (MD)</a>
        {slug === 'nightlights' && (
          <a href={methodHref('nightlights-divergence', lang)}>
            {be ? 'Методыка разыходжанняў' : 'Методика расхождений'} (MD)
          </a>
        )}
      </div>
    </div>
  );
}
