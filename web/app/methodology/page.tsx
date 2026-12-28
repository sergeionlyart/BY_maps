import type { Metadata } from 'next';
import { altFor } from '@/lib/seo';
import fs from 'fs';
import path from 'path';
import ContentDoc from '@/components/ContentDoc';
import MethodologyTabs from '@/components/MethodologyTabs';
import AuthorCard from '@/components/AuthorCard';
import { loadContent } from '@/lib/content';

const overview = loadContent('ru', 'methodology');

function readPublic(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), 'public', rel), 'utf8');
}
const method = readPublic('content/methodology.md');
const sources = readPublic('content/sources.md');

export const metadata: Metadata = {
  title: overview.title || 'Методология — BY Maps',
  description: overview.description,
  alternates: altFor('/methodology'),
};

export default function MethodologyPage() {
  return (
    <ContentDoc
      body={overview.body}
      lang="ru"
      footer={
        <>
          <MethodologyTabs method={method} sources={sources} />
          <AuthorCard variant="callout" lang="ru" />
        </>
      }
    />
  );
}
