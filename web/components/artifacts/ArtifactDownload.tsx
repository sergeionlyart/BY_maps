import type { Release } from '@/lib/releases';

export default function ArtifactDownload({ release }: { release: Release }) {
  return (
    <a href={release.href} download>
      ⬇ {release.file} ({release.sizeLabel})
    </a>
  );
}
