import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import { altFor } from '@/lib/seo';
import fs from 'fs';
import path from 'path';
import ContentDoc from '@/components/ContentDoc';
import MethodologyTabs from '@/components/MethodologyTabs';
import AuthorCard from '@/components/AuthorCard';
import { loadContent } from '@/lib/content';

const overview = loadContent('be', 'methodology');

function readPublic(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), 'public', rel), 'utf8');
}
const method = readPublic('content/methodology.be.md');
const sources = readPublic('content/sources.be.md');

export const metadata: Metadata = {
  title: overview.title || 'Метадалогія — BY Maps',
  description: overview.description,
  alternates: altFor('/be/methodology'),
};

function Page() {
  return (
    <ContentDoc
      body={overview.body}
      lang="be"
      footer={
        <>
          <MethodologyTabs method={method} sources={sources} />
          <AuthorCard variant="callout" lang="be" />
        </>
      }
    />
  );
}

export default withMessages('/methodology', Page);
