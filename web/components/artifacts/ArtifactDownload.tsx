'use client';

import Link from 'next/link';
import { useLang, useLocalizedHref, useT } from '@/lib/i18n';
import type { Release } from '@/lib/releases';

export function ArtifactStudyLink({ slug }: { slug: string }) {
  const t = useT();
  const p = useLocalizedHref();
  const be = useLang() === 'be';
  if (slug === 'forecast') return <Link href={p('/map')}>{t('Открыть карту →')}</Link>;
  if (slug === 'pyramid') {
    return <Link href={p('/pyramid')}>{be ? 'Адкрыць піраміду →' : 'Открыть пирамиду →'}</Link>;
  }
  return <Link href={p(`/research/${slug}`)}>{t('Открыть исследование →')}</Link>;
}

export default function ArtifactDownload({ release }: { release: Release }) {
  const action = useLang() === 'be' ? 'Спампаваць' : 'Скачать';
  return (
    <a href={release.href} download aria-label={`${action} ${release.file} (${release.sizeLabel})`}>
      ⬇ {release.file} ({release.sizeLabel})
    </a>
  );
}
