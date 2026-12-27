import releases from './releases.generated.json';

export function releaseFor(slug: string, archiveVersion?: string) {
  const pkg = slug === 'ml' ? 'mlchallenger' : slug;
  const key = archiveVersion ? `${pkg}@${archiveVersion}` : pkg;
  if (!Object.hasOwn(releases, key)) throw new Error(`В catalog.json нет выпуска ${key}`);
  const release = releases[key as keyof typeof releases];
  return { ...release, href: new URL(release.url).pathname, directory: release.file.slice(0, -4) };
}

export type Release = ReturnType<typeof releaseFor>;

/** У INF-08 два самостоятельных выпуска на одной странице. */
export function releasesForPage(slug: string) {
  const primary = releaseFor(slug);
  return slug === 'nightlights' ? [primary, releaseFor('nightlights-divergence')] : [primary];
}

// Без приложения Markdown ведёт на страницу пакета. В методблоке
// ?download и ?download=divergence открывают соответствующие ZIP.
export function resolveDownloadLinks(text: string) {
  return text.replace(
    /\[([^\]\n]+)\]\((?:\/be)?\/artifacts\/([a-z-]+)\?download(?:=([a-z-]+))?\)/g,
    (_, label, route, variant) => {
      const current = releaseFor(variant ? `${route}-${variant}` : route);
      return `[${label} · v${current.version}](${current.href})`;
    },
  );
}
