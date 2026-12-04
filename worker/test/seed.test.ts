// Seed termuat lengkap dari seed/.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

describe('seed', () => {
  it('memuat event, 3 klaster, 14 tim, dan 42 peserta', async () => {
    expect(await count('SELECT COUNT(*) AS n FROM events')).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM clusters')).toBe(3);
    expect(await count('SELECT COUNT(*) AS n FROM teams')).toBe(14);
    expect(await count("SELECT COUNT(*) AS n FROM participants WHERE role NOT IN ('facilitator', 'observer')")).toBe(
      42,
    );
    expect(await count('SELECT COUNT(*) AS n FROM teams WHERE instrument_id IS NULL')).toBe(0);
  });

  it('setiap tim berisi tiga enumerator (triad)', async () => {
    const { results } = await env.DB.prepare(
      "SELECT team_id, GROUP_CONCAT(role, ',') AS roles FROM participants WHERE team_id IS NOT NULL GROUP BY team_id",
    ).all<{ roles: string }>();
    for (const r of results) expect(r.roles).toBe('enumerator,enumerator,enumerator');
  });

  it('memuat 25 instrumen dengan pertanyaan, persona, dan riwayat periode lalu', async () => {
    expect(await count('SELECT COUNT(*) AS n FROM instruments')).toBe(25);
    expect(await count('SELECT COUNT(DISTINCT instrument_id) AS n FROM questions')).toBe(25);
    expect(await count('SELECT COUNT(DISTINCT instrument_id) AS n FROM personas')).toBe(25);
    const q = await env.DB.prepare(
      "SELECT prior_value, answer_type FROM questions WHERE id = 'q_pihps-trad_cabai_rawit'",
    ).first<{ prior_value: string; answer_type: string }>();
    expect(q!.answer_type).toBe('price');
    expect(JSON.parse(q!.prior_value).r1).toHaveLength(10);
  });

  it('PIN fasilitator tersimpan sebagai hash, bukan teks biasa', async () => {
    const ev = await env.DB.prepare('SELECT facilitator_pin_hash AS h FROM events').first<{ h: string }>();
    expect(ev!.h).toMatch(/^pbkdf2-sha256\$/);
    expect(ev!.h).not.toContain('0611');
  });
});
