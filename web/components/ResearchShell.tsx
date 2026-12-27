'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AuthorCard from '@/components/AuthorCard';
import JsonLd from '@/components/JsonLd';
import { articleJsonLd } from '@/lib/seo';
import { releasesForPage } from '@/lib/releases';
import { localizedHref } from '@/lib/navigation';
import { useT, useLang } from '@/lib/i18n';

/** Клиентская оболочка страницы исследования: хлебные крошки + заголовок +
 *  лид + вьюшка + карточка автора. Русские строки идут через t(); язык — из
 *  маршрута (useLang). Один и тот же компонент рендерит и RU (/research/*),
 *  и BE (/be/research/*) — различие даёт словарь + языковой контекст. */
export default function ResearchShell({
  code,
  slug,
  studyVersion,
  title,
  lead,
  hideHeader,
  children,
}: {
  code: string;
  /** Идентификатор маршрута, в том числе ml для пакета mlchallenger. */
  slug: string;
  /** Научная версия может отличаться от версии ZIP. */
  studyVersion?: string;
  title: string;
  lead: string;
  /** Скрыть <h1>/лид оболочки, когда вьюшка сама рисует заголовок и лид
   *  (INF-13: два слоя текста, переключатель «Просто/Профессионально» -
   *  title/lead всё равно идут в JsonLd/SEO). Опционально, по умолчанию
   *  false - остальные страницы исследований не затронуты. */
  hideHeader?: boolean;
  children: React.ReactNode;
}) {
  const t = useT();
  const lang = useLang();
  const pathname = usePathname();
  const be = lang === 'be';
  const [current, related] = releasesForPage(slug);
  return (
    <div className="page page-wide">
      <JsonLd
        data={articleJsonLd({
          title: t(title),
          description: t(lead),
          path: pathname,
          lang,
          scholarly: true,
        })}
      />
      <div className="page-breadcrumb">
        <Link href={localizedHref('/research', lang)}>{t('Исследования')}</Link>
        {' · '}{code}
        {studyVersion && ` · ${be ? 'даследаванне' : 'исследование'} v${studyVersion}`}
        {' · '}
        <Link href={localizedHref('/artifacts/' + slug, lang)}>{t('пакет')} v{current.version}</Link>
        {' · '}
        <a href={current.href} download>
          {be ? 'Спампаваць ZIP' : 'Скачать ZIP'} ({current.sizeLabel})
        </a>
        {related && (
          <>
            {' · '}
            <a href={related.href} download>
              {t('Связанный пакет: расхождение свет/статистика')} v{related.version} (ZIP, {related.sizeLabel})
            </a>
          </>
        )}
      </div>
      {!hideHeader && (
        <>
          <h1>{t(title)}</h1>
          <p className="page-lead">{t(lead)}</p>
        </>
      )}
      {children}
      <AuthorCard variant="compact" lang={lang} />
    </div>
  );
}
