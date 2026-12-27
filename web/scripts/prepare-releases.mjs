import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readReleases } from './release-catalog.mjs';

const releases = readReleases(fileURLToPath(new URL('../public/artifacts/', import.meta.url)));
const output = new URL('../lib/releases.generated.json', import.meta.url);
const json = JSON.stringify(releases) + '\n';
if (!existsSync(output) || readFileSync(output, 'utf8') !== json) writeFileSync(output, json);
