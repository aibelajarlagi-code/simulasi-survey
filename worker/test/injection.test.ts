// Fase 6: mesin injeksi. Kriteria: tes injeksi dan akses lulus, tim tidak melihat penanda sebelum Ungkap.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import type { Question } from '../../shared/validation';
import { ensureTeamRules, mutate, resolveRule } from '../lib/injection';
import { api, joinAs, staff, submittedInterview, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const teamId = (code: string) => `tm_${code}`;

const price: Question = {
  key: 'cabai',
  label: 'Cabai',
  answerType: 'price',
  unitOptions: ['kg', 'ons'],
  unitRule: { std: 'kg', convert: { kg: 1, ons: 10 } },
  options: [],
  percentGroup: null,
  blankAllowed: true,
  validation: {},
};
const scale: Question = {
  ...price,
  key: 'arah',
  answerType: 'choice',
  options: ['Naik', 'Tetap', 'Turun'],
  unitRule: {},
  unitOptions: [],
  validation: { score: [1, 0, -1] },
};

describe('mutasi', () => {
  const v = { amount: 14500, unit: 'kg', period: 'hari ini' };
  it('setiap jenis mengubah nilai sesuai SPEC 6', () => {
    expect(mutate(price, v, { type: 'unit_swap', from: 'kg', to: 'ons' })).toMatchObject({
      amount: 14500,
      unit: 'ons',
    });
    expect(mutate(price, v, { type: 'drop_value' })).toEqual({});
    expect(mutate(price, v, { type: 'outlier', factor: 3.2 })).toMatchObject({ amount: 46400 });
    expect(mutate(price, v, { type: 'period_shift', to: 'kemarin' })).toMatchObject({ period: 'kemarin' });
    expect(mutate(price, v, { type: 'format_scale', factor: 1000000 })).toMatchObject({ amount: 14500000000 });
    expect(mutate(price, v, { type: 'promo_price' })).toMatchObject({ amount: 12300 });
    expect(mutate(price, { na: true }, { type: 'zero_fill' })).toEqual({ na: false, amount: 0 });
    expect(mutate(scale, { choice: 0 }, { type: 'direction_flip' })).toEqual({ choice: 2 });
    expect(
      mutate({ ...price, answerType: 'percent', percentGroup: 'g' }, { amount: 70 }, { type: 'percent_break' }),
    ).toEqual({ amount: 80 });
  });

  it('tidak berlaku pada jawaban yang tidak cocok', () => {
    expect(mutate(price, { na: true }, { type: 'outlier', factor: 3 })).toBeNull();
    expect(mutate(price, v, { type: 'zero_fill' })).toBeNull();
    expect(mutate(price, {}, { type: 'drop_value' })).toBeNull();
  });

  it('target dipilih dari seed tim: sama setiap kali, berbeda antartim', () => {
    const qs = [price, { ...price, key: 'bawang' }, { ...price, key: 'telur' }, scale];
    const tpl = { id: 'ir_x', mutation: { type: 'value_swap' as const }, target: {} };
    const a1 = resolveRule(tpl, 'PSR1KQ', qs, new Set());
    expect(resolveRule(tpl, 'PSR1KQ', qs, new Set())).toEqual(a1);
    expect(a1.target.with_question_key).not.toBe(a1.target.question_key);
    const others = ['PSR2MD', 'PSR3TW', 'PSR4BX', 'PSR5HN', 'UKN6RA'].map((code) =>
      JSON.stringify(resolveRule(tpl, code, qs, new Set()).target),
    );
    expect(new Set([JSON.stringify(a1.target), ...others]).size).toBeGreaterThan(1);
  });

  it('mutasi yang tidak punya pertanyaan cocok diganti drop_value agar jumlah tetap', () => {
    const r = resolveRule(
      { id: 'ir_y', mutation: { type: 'direction_flip' }, target: {} },
      'PSR1KQ',
      [price],
      new Set(),
    );
    expect(r.mutation.type).toBe('drop_value');
  });
});

describe('aturan per tim', () => {
  it('setiap tim mendapat 4 aturan: 1 di enumerator->DE, 2 di DE->QC, 1 di QC->supervisor', async () => {
    for (const code of [TEAM_A, TEAM_B, 'PRP1SG', 'UKN6RA']) {
      await ensureTeamRules(env.DB, teamId(code));
      await ensureTeamRules(env.DB, teamId(code));
      const { results } = await env.DB.prepare(
        'SELECT trigger, COUNT(*) AS n FROM injection_rules WHERE team_id = ? GROUP BY trigger ORDER BY trigger',
      )
        .bind(teamId(code))
        .all();
      expect(results).toEqual([
        { trigger: 'data_entry_to_qc', n: 2 },
        { trigger: 'enumerator_to_data_entry', n: 1 },
        { trigger: 'qc_to_supervisor', n: 1 },
      ]);
    }
  });

  it('dua tim dengan instrumen sama mendapat jenis kesalahan yang sama', async () => {
    const types = async (code: string) => {
      await ensureTeamRules(env.DB, teamId(code));
      const { results } = await env.DB.prepare(
        "SELECT json_extract(mutation, '$.type') AS t FROM injection_rules WHERE team_id = ? ORDER BY id",
      )
        .bind(teamId(code))
        .all<{ t: string }>();
      return results.map((r) => r.t);
    };
    expect(await types('PSR4BX')).toEqual(await types('PSR5HN'));
  });
});

/** Pushes the team's first two interviews through every handoff so all rules have their chance. */
async function runChain(team: string) {
  await setPhase('interview');
  const ivs = [await submittedInterview(team, 2, 'r1'), await submittedInterview(team, 3, 'r2')];
  for (const iv of ivs) await api(`/interviews/${iv.id}/handoff`, { token: iv.token, body: { checked: true } });
  await setPhase('qc');
  const de = await joinAs(team, 4);
  for (const iv of ivs) await api(`/interviews/${iv.id}/handoff`, { token: de, body: { checked: true } });
  const qc = await joinAs(team, 5);
  for (const iv of ivs) {
    const rev = (await api(`/interviews/${iv.id}/review`, { token: qc })).json;
    for (const r of rev.records) await api(`/records/${r.id}/review`, { token: qc, body: { action: 'verify' } });
    expect((await api(`/interviews/${iv.id}/handoff`, { token: qc, body: { checked: true } })).status).toBe(200);
  }
  return ivs.map((i) => i.id);
}

describe('injeksi saat serah terima', () => {
  it('semua aturan tim terpicu, menyimpan kunci jawaban, dan nilai lama tidak dihapus', async () => {
    const ids = await runChain(TEAM_A);
    const { results: rules } = await env.DB.prepare(
      'SELECT status, fired_record_id, fired_at, target FROM injection_rules WHERE team_id = ?',
    )
      .bind(teamId(TEAM_A))
      .all<{ status: string; fired_record_id: string | null; fired_at: string | null; target: string }>();
    expect(rules).toHaveLength(4);
    for (const r of rules) {
      expect(r.status).toBe('fired');
      expect(r.fired_record_id).toBeTruthy();
      expect(r.fired_at).toBeTruthy();
      expect(ids).toContain(JSON.parse(r.target).interview_id);
    }
    const injected = await env.DB.prepare(
      `SELECT v.record_id, v.actor_role, v.actor_id, v.handoff_actor_id, v.version_no FROM record_versions v
       JOIN records r ON r.id = v.record_id JOIN interviews i ON i.id = r.interview_id WHERE i.team_id = ? AND v.is_injected = 1`,
    )
      .bind(teamId(TEAM_A))
      .all<{
        record_id: string;
        actor_role: string;
        actor_id: string | null;
        handoff_actor_id: string;
        version_no: number;
      }>();
    expect(injected.results.length).toBeGreaterThanOrEqual(4);
    for (const v of injected.results) {
      expect(v).toMatchObject({ actor_role: 'system', actor_id: null });
      expect(v.handoff_actor_id).toMatch(/^pt_PSR1KQ_[2-5]$/);
      const entry = await env.DB.prepare(
        'SELECT change_type FROM record_versions WHERE record_id = ? AND version_no = 1',
      )
        .bind(v.record_id)
        .first();
      expect(entry).toEqual({ change_type: 'entry' });
    }
  });

  it('sebelum Ungkap, peserta melihat versi injeksi sebagai serah terima biasa tanpa penanda', async () => {
    const ids = await runChain(TEAM_A);
    const token = await joinAs(TEAM_A, 1);
    await setPhase('audit');
    for (const id of ids) {
      const res = await api(`/interviews/${id}/records`, { token });
      expect(res.text).not.toMatch(
        /is_?injected|"injected"|"system"|unit_swap|value_swap|drop_value|outlier|period_shift|direction_flip|format_scale/i,
      );
      for (const rec of res.json.records) {
        expect(rec.versions.map((v: { changeType: string }) => v.changeType)).toEqual([
          'entry',
          'handoff',
          'handoff',
          'handoff',
        ]);
      }
    }
    const review = await api(`/interviews/${ids[0]}/review`, { token });
    expect(review.text).not.toMatch(/is_?injected|"injected"|"system"/i);
    expect((await api('/injection-rules', { token })).status).toBe(403);
  });

  it('setelah Ungkap, tim melihat versi injeksi dan aturan yang terpicu; tim lain tidak', async () => {
    const ids = await runChain(TEAM_A);
    const fac = await staff('facilitator');
    await api(`/facilitator/teams/${TEAM_A}/audit`, { token: fac, method: 'POST' });
    await api(`/facilitator/teams/${TEAM_A}/reveal`, { token: fac, method: 'POST' });
    const token = await joinAs(TEAM_A, 1);
    const all = await Promise.all(ids.map((id) => api(`/interviews/${id}/records`, { token })));
    const injectedVersions = all.flatMap((r) =>
      r.json.records.flatMap((rec: { versions: { isInjected: boolean; changeType: string }[] }) =>
        rec.versions.filter((v) => v.isInjected),
      ),
    );
    expect(injectedVersions.length).toBeGreaterThanOrEqual(4);
    expect(injectedVersions.every((v: { changeType: string }) => v.changeType === 'injected')).toBe(true);
    const rules = await api('/injection-rules', { token });
    expect(rules.json.rules).toHaveLength(4);
    expect(rules.json.rules.every((r: { status: string }) => r.status === 'revealed')).toBe(true);
    expect((await api('/injection-rules', { token: await joinAs(TEAM_B, 1) })).status).toBe(403);
  });

  it('injeksi enumerator -> data entry terlihat sebagai "berbeda dari catatan" bagi data entry', async () => {
    await setPhase('interview');
    const ivs = [await submittedInterview(TEAM_A, 2, 'r1'), await submittedInterview(TEAM_A, 3, 'r2')];
    for (const iv of ivs) await api(`/interviews/${iv.id}/handoff`, { token: iv.token, body: { checked: true } });
    await setPhase('qc');
    const de = await joinAs(TEAM_A, 4);
    const changed = [];
    for (const iv of ivs)
      changed.push(
        ...(await api(`/interviews/${iv.id}/review`, { token: de })).json.records.filter(
          (r: { changed: boolean }) => r.changed,
        ),
      );
    expect(changed).toHaveLength(1);
  });

  it('tim lain menerima jumlah kesalahan yang sama', async () => {
    await runChain(TEAM_A);
    await runChain(TEAM_B);
    const count = async (code: string) =>
      (await env.DB.prepare("SELECT COUNT(*) AS n FROM injection_rules WHERE team_id = ? AND status = 'fired'")
        .bind(teamId(code))
        .first<{ n: number }>())!.n;
    expect(await count(TEAM_A)).toBe(4);
    expect(await count(TEAM_B)).toBe(4);
  });
});

describe('serah terima bersamaan', () => {
  it('satu aturan hanya diterapkan sekali walau banyak serah terima terjadi bersamaan', async () => {
    await setPhase('interview');
    // Survei Konsumen has four respondents (K1-K4, keputusan 4 Nov), enough for four handoffs.
    const PB = 'UKN0VE';
    const ivs = [
      await submittedInterview(PB, 2, 'r1'),
      await submittedInterview(PB, 3, 'r2'),
      await submittedInterview(PB, 2, 'r3'),
      await submittedInterview(PB, 3, 'r4'),
    ];
    // Joining again replaced the first sessions; take one fresh token per enumerator.
    const token = { 2: await joinAs(PB, 2), 3: await joinAs(PB, 3) };
    const handoff = (i: number) =>
      api(`/interviews/${ivs[i].id}/handoff`, { token: token[i % 2 ? 3 : 2], body: { checked: true } });
    expect((await handoff(0)).status).toBe(200);
    // The rest at the same moment: the rule for the second handoff must be applied once only.
    expect((await Promise.all([1, 2, 3].map(handoff))).map((r) => r.status)).toEqual([200, 200, 200]);
    // Every injected version belongs to a fired rule's answer key, and every key record was injected.
    const injected = (
      await env.DB.prepare(
        `SELECT v.record_id FROM record_versions v JOIN records r ON r.id = v.record_id JOIN interviews i ON i.id = r.interview_id
         WHERE i.team_id = ? AND v.is_injected = 1`,
      )
        .bind(teamId(PB))
        .all<{ record_id: string }>()
    ).results.map((r) => r.record_id);
    const keyed = (
      await env.DB.prepare("SELECT target FROM injection_rules WHERE team_id = ? AND status = 'fired'")
        .bind(teamId(PB))
        .all<{ target: string }>()
    ).results.flatMap((r) => JSON.parse(r.target).record_ids as string[]);
    expect(injected.sort()).toEqual(keyed.sort());
    expect(injected.length).toBeGreaterThan(0);
  });

  it('tim dengan dua wawancara yang diserahkan bersamaan tetap menerima semua kesalahan tahap itu', async () => {
    await setPhase('interview');
    // SPH has two actor respondents (H1, H2). When both enumerators hand over at the same moment (24 ms apart in
    // the load test), neither sees the other's handoff, so the count reads "first" for both. The "n = 2" rule must
    // still fire, on the interview started second.
    const SPH = 'PSR4BX';
    const ivs = [await submittedInterview(SPH, 2, 'r1'), await submittedInterview(SPH, 3, 'r2')];
    await ensureTeamRules(env.DB, teamId(SPH));
    await env.DB.prepare(
      "UPDATE injection_rules SET target = json_set(target, '$.n', 2) WHERE team_id = ? AND trigger = 'enumerator_to_data_entry'",
    )
      .bind(teamId(SPH))
      .run();
    const token = { 2: await joinAs(SPH, 2), 3: await joinAs(SPH, 3) };
    expect((await api(`/interviews/${ivs[0].id}/handoff`, { token: token[2], body: { checked: true } })).status).toBe(
      200,
    );
    // The concurrent request had not written its handoff yet when the second one counted.
    await env.DB.prepare('DELETE FROM handoffs WHERE interview_id = ?').bind(ivs[0].id).run();
    expect((await api(`/interviews/${ivs[1].id}/handoff`, { token: token[3], body: { checked: true } })).status).toBe(
      200,
    );
    const left = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM injection_rules WHERE team_id = ? AND trigger = 'enumerator_to_data_entry' AND status = 'scheduled'",
    )
      .bind(teamId(SPH))
      .first<{ n: number }>();
    expect(left!.n).toBe(0);
  });
});

describe('target sesuai kartu aktor', () => {
  it('setiap aturan menargetkan pertanyaan yang dijawab aktor tim, agar selalu bisa terpicu', async () => {
    // Bu Sari sells only chili and shallots, Pak Joko only rice, eggs, oil, and sugar: no question both answer.
    await ensureTeamRules(env.DB, teamId(TEAM_A));
    const personas = (
      await env.DB.prepare(
        "SELECT key, answer_key FROM personas WHERE instrument_id = 'ins_pihps-trad' AND COALESCE(json_extract(behavior, '$.reserve'), 0) = 0",
      ).all<{ key: string; answer_key: string }>()
    ).results.map((p) => ({ key: p.key, answers: JSON.parse(p.answer_key) as Record<string, { na?: boolean }> }));
    expect(personas.map((p) => p.key)).toEqual(['r1', 'r2']);
    const answers = (p: (typeof personas)[number], k: string) => !!p.answers[k] && !p.answers[k].na;
    const rules = (
      await env.DB.prepare('SELECT target FROM injection_rules WHERE team_id = ?')
        .bind(teamId(TEAM_A))
        .all<{ target: string }>()
    ).results.map((r) => JSON.parse(r.target) as { n: number; question_key: string; with_question_key?: string });
    expect(rules.length).toBeGreaterThan(0);
    for (const t of rules) {
      const by = personas.filter((p) => answers(p, t.question_key));
      expect(by.length, t.question_key).toBeGreaterThan(0);
      // Answered by one respondent only: fires on whichever interview comes first with it.
      if (by.length < personas.length) expect(t.n).toBe(1);
      if (t.with_question_key) expect(by.some((p) => answers(p, t.with_question_key!))).toBe(true);
    }
  });
});
