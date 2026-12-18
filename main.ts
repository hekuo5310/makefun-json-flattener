// Fastest Nested JSON Flattener to Dotted CSV.
// Flatten nested plain objects into dotted columns, arrays stay compact
// JSON strings, null/missing become empty fields. Columns sorted
// lexicographically (UTF-16 code-unit order, matching the reference),
// input row order preserved, RFC 4180 quoting. Empty objects contribute
// no column. Reads the single file in /input, writes /output/<id>.out;
// falls back to stdin/stdout for the public sample.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const NEEDS_QUOTE = /[",\n\r]/;
function quote(s: string): string {
  return NEEDS_QUOTE.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

function solve(text: string): string {
  const rows = JSON.parse(text) as unknown[];
  const columns = new Map<string, number>();
  const flat: Map<string, string>[] = [];
  for (const row of rows) {
    const cells = new Map<string, string>();
    const walk = (value: unknown, path: string): void => {
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        for (const key of Object.keys(value as Record<string, unknown>)) {
          walk((value as Record<string, unknown>)[key], path === '' ? key : path + '.' + key);
        }
      } else {
        if (!columns.has(path)) columns.set(path, columns.size);
        cells.set(path, value === null ? '' : Array.isArray(value) ? JSON.stringify(value) : String(value));
      }
    };
    walk(row, '');
    flat.push(cells);
  }
  const cols = [...columns.keys()].sort();
  const lines: string[] = [cols.map(quote).join(',')];
  for (const cells of flat) {
    lines.push(cols.map((c) => quote(cells.get(c) ?? '')).join(','));
  }
  return lines.join('\n') + '\n';
}

const inDir = '/input';
let done = false;
if (existsSync(inDir)) {
  const names = readdirSync(inDir).filter((f) => f.endsWith('.in')).sort();
  if (names.length > 0) {
    const name = names[0];
    const out = solve(readFileSync(join(inDir, name), 'utf8'));
    mkdirSync('/output', { recursive: true });
    writeFileSync(join('/output', name.slice(0, -3) + '.out'), out);
    done = true;
  }
}
if (!done) {
  process.stdout.write(solve(readFileSync(0, 'utf8')));
}
