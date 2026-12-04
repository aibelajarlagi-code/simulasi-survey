// Menyiapkan D1 lokal: migrasi sekali per berkas tes, lalu seed ulang sebelum setiap tes
// (seed diawali DELETE di semua tabel, jadi setiap tes mulai dari data yang sama).
import { applyD1Migrations } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { beforeEach } from 'vitest';

await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);

beforeEach(async () => {
  await env.DB.batch(env.TEST_SEED.map((s) => env.DB.prepare(s.sql).bind(...s.params)));
});
