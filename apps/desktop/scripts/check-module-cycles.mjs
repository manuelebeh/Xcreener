/**
 * Fails when two desktop modules start importing each other. The pairs below existed when the
 * check was added: remove a line once the pair is untangled, never add one.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const KNOWN_PAIRS = new Set([
  'balance <-> editor',
  'cloud <-> history',
  'cloud <-> licensing',
  'cloud <-> settings',
  'cloud <-> team',
  'collab <-> editor',
  'editor <-> export',
  'editor <-> redaction',
  'editor <-> style-suggestion',
  'editor <-> text-extraction',
  'licensing <-> settings',
  'licensing <-> team',
  'settings <-> team',
]);

const modulesDir = fileURLToPath(new URL('../src/modules', import.meta.url));
/** module -> imported module -> first file that does it */
const imports = new Map();

for (const entry of readdirSync(modulesDir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const from = relative(modulesDir, file).split(sep)[0];
  for (const [, to] of readFileSync(file, 'utf8').matchAll(
    /(?:from|import)\s*\(?\s*['"]@\/modules\/([^/'"]+)/g
  )) {
    if (to === from) continue;
    if (!imports.has(from)) imports.set(from, new Map());
    if (!imports.get(from).has(to)) imports.get(from).set(to, relative(process.cwd(), file));
  }
}

const added = [];
for (const [a, targets] of imports) {
  for (const [b, file] of targets) {
    const back = imports.get(b)?.get(a);
    if (a < b && back && !KNOWN_PAIRS.has(`${a} <-> ${b}`)) {
      added.push(`${a} <-> ${b}\n  ${file}\n  ${back}`);
    }
  }
}

if (added.length > 0) {
  console.error(`New circular import between desktop modules:\n${added.join('\n')}`);
  console.error('Move the shared code to src/shared/ or a package instead.');
  process.exit(1);
}
