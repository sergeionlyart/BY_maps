import { withMessages } from '@/lib/pageMessages';
import { publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import LandingBody from '@/components/LandingBody';
import JsonLd from '@/components/JsonLd';
import { altFor, webSiteJsonLd, organizationJsonLd } from '@/lib/seo';

const facts = publicationFacts('be');
export const metadata: Metadata = {
  title: facts.title,
  description: facts.summary,
  alternates: altFor('/be'),
};

function Page() {
  return (
    <>
      <JsonLd data={[webSiteJsonLd('be', facts.title), organizationJsonLd()]} />
      <LandingBody facts={facts.landing} />
    </>
  );
}

export default withMessages('/', Page);
