import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import ChernobylArtifactBody from '@/components/artifacts/ChernobylArtifactBody';
import JsonLd from '@/components/JsonLd';
import { altFor } from '@/lib/seo';
import { artifactMeta, artifactDataset } from '@/lib/artifactsSeo';

export const metadata: Metadata = {
  ...artifactMeta('chernobyl', 'be'),
  alternates: altFor('/be/artifacts/chernobyl'),
};

function Page() {
  return (
    <>
      <JsonLd data={artifactDataset('chernobyl', 'be', '/be/artifacts/chernobyl')} />
      <ChernobylArtifactBody lang="be" />
    </>
  );
}

export default withMessages('packages', Page);
