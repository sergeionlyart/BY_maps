'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import StudyBrief from '@/components/StudyBrief';
import studyStyles from '@/components/StudyBrief.module.css';
import { useLang, useLocalizedHref, useT } from '@/lib/i18n';
import { releaseFor, type Release } from '@/lib/releases';
import ArtifactDownload, { ArtifactStudyLink } from './ArtifactDownload';
import styles from './ArtifactPage.module.css';

interface ReleaseNote {
  date: string;
  note: string;
  forecast?: string;
}

interface Verification {
  install?: boolean;
  runtime?: string;
  output: string;
  notice?: ReactNode;
}

interface ArtifactPageProps {
  slug: string;
  code: string;
  title: string;
  lead: ReactNode;
  current: ReleaseNote;
  history?: (ReleaseNote & { version: string })[];
  related?: ReleaseNote & { title: string; slug: string };
  verification: Verification;
  contents?: string;
  children?: ReactNode;
}

function ReleaseCard({ release, details, actions, label }: {
  release: Release;
  details: ReleaseNote;
  actions?: ReactNode;
  label?: string;
}) {
  const t = useT();
  const tag = release.directory.replace(/^by-maps-/, 'artifact-');
  return (
    <div className={`card ${styles.release}`}>
      <div className="card-code">
        {label && `${label} `}v{release.version} · <time dateTime={details.date}>{details.date}</time> · {t('git-тег')} {tag}
        {details.forecast && ` · ${t('прогноз')} v${details.forecast}`}
      </div>
      <div className={`card-foot ${styles.actions} ${actions ? styles.current : ''}`}>
        <ArtifactDownload release={release} />
        {actions}
      </div>
      <p>{details.note}</p>
    </div>
  );
}

function RunCommand({ release, check }: { release: Release; check?: Verification }) {
  const lines = [`unzip ${release.file} && cd ${release.directory}`];
  if (check?.install) {
    lines.push('python3 -m venv .venv && . .venv/bin/activate', 'python3 -m pip install -r code/requirements.lock');
  }
  lines.push('bash code/run.sh' + (check?.runtime ? `          # ${check.runtime}` : ''));
  if (check) lines.push(check.output);
  return <pre><code>{lines.join('\n')}</code></pre>;
}

export default function ArtifactPage({
  slug, code, title, lead, current, history, related, verification, contents, children,
}: ArtifactPageProps) {
  const t = useT();
  const be = useLang() === 'be';
  const p = useLocalizedHref();
  const release = releaseFor(slug);
  const extra = related && releaseFor(related.slug);

  return (
    <main className={`page ${studyStyles.study} ${styles.artifacts}`}>
      <div className={`page-breadcrumb ${studyStyles.crumb}`}>
        <Link href={p('/artifacts')}>{t('Артефакты')}</Link> · {code}
      </div>
      <StudyBrief slug={slug} title={title} />

      <h2>{be ? 'Актуальная версія' : 'Текущая версия'}</h2>
      <ReleaseCard
        release={release}
        details={current}
        actions={
          <>
            <ArtifactStudyLink slug={slug} />
            <a href="#verification">{t('Быстрая проверка')}</a>
          </>
        }
      />

      <p className="page-lead">{lead}</p>

      <h2 id="verification">{t('Быстрая проверка')}</h2>
      {verification.notice}
      <RunCommand release={release} check={verification} />
      {children}

      {related && extra && (
        <>
          <h2>{related.title}</h2>
          <ReleaseCard release={extra} details={related} label={related.slug} />
          <RunCommand release={extra} />
        </>
      )}

      {contents && (
        <>
          <h2>{t('Состав')} (v{release.version})</h2>
          <pre><code>{`${release.directory}/\n${contents}`}</code></pre>
        </>
      )}

      {history && (
        <>
          <h2>{be ? 'Папярэднія версіі' : 'Предыдущие версии'}</h2>
          {history.map((entry) => (
            <ReleaseCard key={entry.version} release={releaseFor(slug, entry.version)} details={entry} />
          ))}
        </>
      )}
    </main>
  );
}
