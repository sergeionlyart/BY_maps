import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import MonotownsArtifactBody from '@/components/artifacts/MonotownsArtifactBody';
import JsonLd from '@/components/JsonLd';
import { altFor } from '@/lib/seo';
import { artifactMeta, artifactDataset } from '@/lib/artifactsSeo';

export const metadata: Metadata = {
  ...artifactMeta('monotowns', 'be'),
  alternates: altFor('/be/artifacts/monotowns'),
};

function Page() {
  return (
    <>
      <JsonLd data={artifactDataset('monotowns', 'be', '/be/artifacts/monotowns')} />
      <MonotownsArtifactBody lang="be" />
    </>
  );
}

export default withMessages('packages', Page);
