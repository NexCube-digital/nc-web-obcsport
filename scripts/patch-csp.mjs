import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const htaccess = 'dist/.htaccess';
const apiBase = process.env.VITE_API_BASE_URL || '';

let apiOrigin = '';
if (/^https?:\/\//i.test(apiBase)) {
  try {
    apiOrigin = new URL(apiBase).origin;
  } catch {
    apiOrigin = '';
  }
}

if (!apiOrigin) {
  console.log('patch-csp: VITE_API_BASE_URL bukan URL absolut, tidak menambah origin.');
  process.exit(0);
}

if (!existsSync(htaccess)) {
  const message = `patch-csp: ${htaccess} tidak ditemukan. Jalankan build dulu.`;
  if (process.env.CI === 'true') {
    console.error(message);
    process.exit(1);
  }
  console.log(`${message} (mode lokal, dilewati)`);
  process.exit(0);
}

const source = readFileSync(htaccess, 'utf8');
const header = source.match(/Header always set Content-Security-Policy "([^"]+)"/);

if (!header) {
  console.log('patch-csp: header Content-Security-Policy tidak ditemukan, tidak ada yang dipatch.');
  process.exit(0);
}

let csp = header[1];

for (const directive of ['connect-src', 'img-src']) {
  const segment = csp.match(new RegExp(`${directive} [^;]*`))?.[0] ?? '';
  if (segment.includes(apiOrigin)) continue;

  const needle = `${directive} 'self'`;
  if (!csp.includes(needle)) {
    console.error(`patch-csp: directive "${needle}" tidak ditemukan`);
    process.exit(1);
  }

  csp = csp.replace(needle, `${needle} ${apiOrigin}`);
}

writeFileSync(
  htaccess,
  source.replace(header[0], `Header always set Content-Security-Policy "${csp}"`),
);

console.log(`patch-csp: ${apiOrigin} diizinkan di connect-src dan img-src`);
