#!/usr/bin/env node
// Menyiapkan event dari daftar peserta (keputusan 4 Nov): fase setup, impor CSV, survei tiap tim, aturan injeksi.
// Sama dengan langkah fasilitator di Panel > Setup dan Panel > Injeksi. Impor mereset pekerjaan tim.
//   node scripts/setup-peserta.mjs --csv .wrangler/peserta-12-tim.csv --pin 0611              (lokal)
//   node scripts/setup-peserta.mjs --url https://<alamat-produksi> --csv ... --pin <PIN> --yes
// Daftar peserta berisi nama asli: simpan di luar git (.wrangler/ sudah diabaikan).
import { readFileSync } from 'node:fs';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const BASE = arg('url', 'http://localhost:5173');
const PIN = arg('pin');
const CSV = arg('csv');
const EVENT = arg('event', 'SF0611');
/** Survey per team number (opsi B, keputusan 4 Nov; tim 11-12 ditambahkan untuk pembagian 12 tim). */
const SURVEYS = {
  1: 'pihps-trad',
  2: 'sph',
  3: 'spe',
  4: 'sk',
  5: 'sk',
  6: 'skdu',
  7: 'skdu',
  8: 'shpr-primer',
  9: 'ppkom',
  10: 'ppkom',
  // Keputusan 4 Nov (12 tim): CV Panca Putra Mandiri memegang dua survei PIHPS.
  11: 'pihps-pb',
  12: 'pihps-pasokan',
  // Keputusan 5 Nov malam: kelompok SHPR dipecah; Tim 13 memegang SHPR Sekunder.
  13: 'shpr-sekunder',
};

if (!PIN || !CSV) {
  console.error('Pakai: node scripts/setup-peserta.mjs --csv <berkas> --pin <PIN> [--url <alamat>] [--yes]');
  process.exit(1);
}
if (!BASE.includes('localhost') && !process.argv.includes('--yes')) {
  console.error(`Ini mereset pekerjaan tim di ${BASE}. Tambahkan --yes bila memang dimaksud.`);
  process.exit(1);
}

let token = null;
async function api(path, body, method, retry = true) {
  const verb = method ?? (body ? 'POST' : 'GET');
  const res = await fetch(BASE + '/api' + path, {
    method: verb,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  // The local dev server sometimes drops one request while reloading; reads are safe to repeat.
  if (res.status >= 500 && verb === 'GET' && retry) return api(path, body, method, false);
  if (!res.ok) throw new Error(`${verb} ${path}: ${res.status} ${JSON.stringify(json)}`);
  return json;
}

token = (await api('/staff/login', { joinCode: EVENT, pin: PIN, role: 'facilitator' })).token;
await api('/facilitator/phase', { phase: 'setup' });
const roster = await api('/facilitator/roster', { csv: readFileSync(CSV, 'utf8') });
console.log(`Impor: ${roster.teams} tim, ${roster.participants} akun peserta.`);
for (const i of roster.issues ?? []) console.log('  catatan:', JSON.stringify(i));

const setup = await api('/facilitator/setup');
for (const t of setup.teams) {
  const n = Number(t.name.replace(/\D/g, ''));
  const surveyKey = SURVEYS[n];
  if (!surveyKey) continue;
  await api(`/facilitator/teams/${t.code}`, { surveyKey }, 'PUT');
}
const prepared = await api('/facilitator/injections/prepare', {});
const after = await api('/facilitator/setup');
for (const t of after.teams) console.log(`${t.name} (${t.code}): ${t.surveyKey} · ${t.members.length} akun`);
console.log(`Aturan injeksi disiapkan untuk ${prepared.prepared} tim. Fase: setup.`);
