const isCI = process.env.CI === 'true';

const REQUIRED = ['VITE_API_BASE_URL'];
const OPTIONAL = [
  'VITE_MIDTRANS_CLIENT_KEY',
  'VITE_MIDTRANS_IS_PRODUCTION',
  'VITE_GOOGLE_CLIENT_ID',
  'VITE_COMPRO_APP_URL',
];

const problems = [];
const warnings = [];

for (const name of REQUIRED) {
  const value = (process.env[name] || '').trim();
  if (!value) {
    problems.push(`${name} kosong`);
    continue;
  }
  if (name === 'VITE_API_BASE_URL' && !/^https?:\/\//i.test(value)) {
    problems.push(`${name} harus URL absolut (http/https), dapat: ${value}`);
  }
}

for (const name of OPTIONAL) {
  if (!(process.env[name] || '').trim()) {
    warnings.push(`${name} kosong`);
  }
}

if (warnings.length > 0) {
  console.warn(`check-env: ${warnings.join(', ')}. Cek GitHub Environment variables.`);
}

if (problems.length > 0) {
  const message = `check-env: konfigurasi build tidak valid:\n  - ${problems.join('\n  - ')}`;
  if (isCI) {
    console.error(message);
    process.exit(1);
  }
  console.warn(`${message}\ncheck-env: mode lokal, lanjut build dengan fallback.dev`);
} else {
  console.log('check-env: environment build valid.');
}
