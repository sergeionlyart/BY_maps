import { withMessages } from '@/lib/pageMessages';
import type { Metadata } from 'next';
import AccessArtifactBody from '@/components/artifacts/AccessArtifactBody';
import JsonLd from '@/components/JsonLd';
import { altFor } from '@/lib/seo';
import { artifactMeta, artifactDataset } from '@/lib/artifactsSeo';

export const metadata: Metadata = {
  ...artifactMeta('access', 'be'),
  alternates: altFor('/be/artifacts/access'),
};

function Page() {
  return (
    <>
      <JsonLd data={artifactDataset('access', 'be', '/be/artifacts/access')} />
      <AccessArtifactBody lang="be" />
    </>
  );
}

export default withMessages('packages', Page);
