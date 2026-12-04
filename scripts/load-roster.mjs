#!/usr/bin/env node
// Memuat CSV peserta ke acara yang sedang berjalan lewat API panel (sama seperti Panel > Setup > Impor peserta).
// Fase acara harus Persiapan. Daftar peserta asli disimpan di .wrangler/ (tidak masuk git).
//
//   node scripts/load-roster.mjs .wrangler/peserta-riau.csv                 (server lokal, PIN lokal)
//   FACILITATOR_PIN=<pin> node scripts/load-roster.mjs <csv> https://<alamat-worker>
import { readFileSync } from 'node:fs';

const [file, base = 'http://localhost:5173'] = process.argv.slice(2);
if (!file) throw new Error('Pakai: node scripts/load-roster.mjs <berkas.csv> [alamat server]');
const pin =
  process.env.FACILITATOR_PIN ||
  readFileSync(new URL('./build-seed-sql.mjs', import.meta.url), 'utf8').match(/FACILITATOR_PIN \|\| '(\d+)'/)[1];

async function post(path, body, token) {
  const res = await fetch(base + '/api' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
    body: JSON.stringify(body),
  });
  return [res.status, await res.json()];
}

const [s1, login] = await post('/staff/login', { pin, role: 'facilitator', displayName: 'Impor peserta' });
if (s1 !== 200) throw new Error(`Gagal masuk (${s1}): ${login.error}`);
const [s2, res] = await post('/facilitator/roster', { csv: readFileSync(file, 'utf8') }, login.token);
if (s2 !== 200) throw new Error(`Impor gagal (${s2}): ${JSON.stringify(res)}`);
console.log(
  `${res.participants} peserta dalam ${res.teams} kelompok dimuat.${res.issues.length ? ' Catatan: ' + JSON.stringify(res.issues) : ''}`,
);
