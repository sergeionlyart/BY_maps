import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import ShocksArtifactBody from '@/components/artifacts/ShocksArtifactBody';
import JsonLd from '@/components/JsonLd';
import { altFor } from '@/lib/seo';
import { artifactMeta, artifactDataset } from '@/lib/artifactsSeo';

export const metadata: Metadata = {
  ...artifactMeta('shocks', 'be'),
  alternates: altFor('/be/artifacts/shocks'),
};

function Page() {
  return (
    <>
      <JsonLd data={artifactDataset('shocks', 'be', '/be/artifacts/shocks')} />
      <ShocksArtifactBody lang="be" />
    </>
  );
}

export default withMessages('packages', Page);
