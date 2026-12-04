// Fase 1: seed termuat lengkap dari seed/.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

const count = async (sql: string) => (await env.DB.prepare(sql).first<{ n: number }>())!.n;

describe('seed', () => {
  it('memuat event, 3 klaster, 14 tim, dan 70 peserta', async () => {
    expect(await count('SELECT COUNT(*) AS n FROM events')).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM clusters')).toBe(3);
    expect(await count('SELECT COUNT(*) AS n FROM teams')).toBe(14);
    expect(await count("SELECT COUNT(*) AS n FROM participants WHERE role NOT IN ('facilitator', 'observer')")).toBe(
      70,
    );
    expect(await count('SELECT COUNT(*) AS n FROM teams WHERE instrument_id IS NULL')).toBe(0);
  });

  it('setiap tim berisi 1 supervisor, 2 enumerator, 1 data entry, 1 QC', async () => {
    const { results } = await env.DB.prepare(
      "SELECT team_id, GROUP_CONCAT(role, ',') AS roles FROM (SELECT team_id, role FROM participants WHERE team_id IS NOT NULL ORDER BY role) GROUP BY team_id",
    ).all<{ roles: string }>();
    for (const r of results) expect(r.roles).toBe('data_entry,enumerator,enumerator,pm_supervisor,qc_officer');
  });

  it('memuat 10 instrumen dengan pertanyaan, persona, dan riwayat periode lalu', async () => {
    expect(await count('SELECT COUNT(*) AS n FROM instruments')).toBe(10);
    expect(await count('SELECT COUNT(DISTINCT instrument_id) AS n FROM questions')).toBe(10);
    expect(await count('SELECT COUNT(DISTINCT instrument_id) AS n FROM personas')).toBe(10);
    const q = await env.DB.prepare(
      "SELECT prior_value, answer_type FROM questions WHERE id = 'q_pihps-trad_cabai_rawit'",
    ).first<{ prior_value: string; answer_type: string }>();
    expect(q!.answer_type).toBe('price');
    expect(JSON.parse(q!.prior_value).r1).toHaveLength(10);
  });

  it('memuat aturan injeksi, kartu inject, dan aturan QC', async () => {
    expect(await count('SELECT COUNT(*) AS n FROM injection_rules WHERE team_id IS NULL')).toBeGreaterThan(20);
    expect(await count('SELECT COUNT(*) AS n FROM inject_cards')).toBe(6);
    expect(await count("SELECT COUNT(*) AS n FROM qc_rules WHERE survey_key = 'shpr-primer'")).toBe(2);
  });

  it('PIN fasilitator tersimpan sebagai hash, bukan teks biasa', async () => {
    const ev = await env.DB.prepare('SELECT facilitator_pin_hash AS h FROM events').first<{ h: string }>();
    expect(ev!.h).toMatch(/^pbkdf2-sha256\$/);
    expect(ev!.h).not.toContain('0611');
  });
});
