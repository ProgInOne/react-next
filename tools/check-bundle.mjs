#!/usr/bin/env node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

// First-load JavaScript budget (D-012/D-013). Vite's entry chunk is the app shell; screens and
// the runner load lazily, so only `assets/index-*.js` is counted.
const DIR = 'apps/web/dist/assets';
const BUDGET_GZIP = 250 * 1024;

const entries = readdirSync(DIR).filter((name) => /^index-.*\.js$/.test(name));
if (entries.length === 0) {
  console.error(`번들 예산: ${DIR}에 index-*.js가 없습니다. 먼저 pnpm build를 실행하세요.`);
  process.exit(1);
}
if (entries.length > 1) {
  console.error(`번들 예산: index-*.js가 여러 개입니다: ${entries.join(', ')}`);
  process.exit(1);
}
const file = join(DIR, entries[0]);
const raw = readFileSync(file);
const gzip = gzipSync(raw);
const format = (n) => `${(n / 1024).toFixed(2)}KB`;
console.log(`첫 화면 번들: ${file} ${format(raw.length)} (gzip ${format(gzip.length)})`);
if (gzip.length > BUDGET_GZIP) {
  console.error(`번들 예산 초과: gzip ${format(gzip.length)} > ${format(BUDGET_GZIP)}`);
  process.exit(1);
}
console.log(`번들 예산: 통과 (gzip ${format(gzip.length)} ≤ ${format(BUDGET_GZIP)})`);
