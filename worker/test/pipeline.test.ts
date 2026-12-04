// Fase 5: rantai serah terima. Kriteria: data mengalir dari enumerator ke supervisor dengan log lengkap.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { api, joinAs, staff, submittedInterview, TEAM_A, TEAM_B } from './helpers';
import { setEventPhase } from './phase';

const setPhase = (phase: string) => setEventPhase(env.DB, phase);
const SUP = 1;
const ENUM = 2;
const DE = 4;
const QC = 5;

async function review(token: string, id: string) {
  return (await api(`/interviews/${id}/review`, { token })).json;
}

async function toQC(id: string, enumToken: string) {
  await api(`/interviews/${id}/handoff`, { token: enumToken, body: { checked: true } });
  await setPhase('qc');
  const de = await joinAs(TEAM_A, DE);
  await api(`/interviews/${id}/handoff`, { token: de, body: { checked: true } });
  return { de, qc: await joinAs(TEAM_A, QC) };
}

describe('rantai lengkap', () => {
  it('kriteria Fase 5: enumerator -> data entry -> QC -> supervisor, dengan log lengkap', async () => {
    await setPhase('interview');
    const { id, token: enu } = await submittedInterview(TEAM_A, ENUM, 'r2');

    expect((await api(`/interviews/${id}/handoff`, { token: enu, body: {} })).status).toBe(400);
    expect((await api(`/interviews/${id}/handoff`, { token: enu, body: { checked: true } })).status).toBe(200);

    // Data entry works as soon as data arrives; no event phase to wait for (tahap per tim, keputusan 5 Nov).
    const de = await joinAs(TEAM_A, DE);
    const atDE = await review(de, id);
    expect(atDE.interview).toMatchObject({ holder: 'data_entry', canAct: true });
    // Only values changed by a scheduled injection differ from the enumerator's record.
    const injected = await env.DB.prepare(
      'SELECT COUNT(DISTINCT v.record_id) AS n FROM record_versions v JOIN records r ON r.id = v.record_id WHERE r.interview_id = ? AND v.is_injected = 1',
    )
      .bind(id)
      .first<{ n: number }>();
    expect(atDE.records.filter((r: { changed: boolean }) => r.changed)).toHaveLength(injected!.n);
    expect((await api(`/interviews/${id}/handoff`, { token: de, body: { checked: true } })).status).toBe(200);

    const qc = await joinAs(TEAM_A, QC);
    const atQC = await review(qc, id);
    expect(atQC.interview.holder).toBe('qc_officer');
    expect((await api(`/interviews/${id}/handoff`, { token: qc, body: { checked: true } })).status).toBe(409);
    for (const [i, r] of atQC.records.entries()) {
      const action = i === 0 ? 'flag' : 'verify';
      expect(
        (
          await api(`/records/${r.id}/review`, {
            token: qc,
            body: { action, note: i === 0 ? 'Perlu dicek supervisor' : '' },
          })
        ).status,
      ).toBe(200);
    }
    expect((await api(`/interviews/${id}/handoff`, { token: qc, body: { checked: true } })).status).toBe(200);

    const sup = await joinAs(TEAM_A, SUP);
    const homeStage = async () =>
      (await api('/home', { token: sup })).json.stages.find((x: { key: string }) => x.key === 'audit').status;
    expect(await homeStage()).toBe('locked');
    const approved = await api(`/interviews/${id}/approve`, { token: sup, method: 'POST' });
    expect(approved.status).toBe(200);
    // The only interview of the team is final, so the team's audit opens by itself (keputusan 5 Nov).
    expect(approved.json.auditOpen).toBe(true);
    expect(await homeStage()).toBe('running');

    const records = (await api(`/interviews/${id}/records`, { token: sup })).json.records;
    for (const r of records) {
      expect(r.state).toBe('approved');
      expect(
        r.versions.map((v: { changeType: string; actorRole: string }) => `${v.changeType}:${v.actorRole}`),
      ).toEqual(['entry:enumerator', 'handoff:enumerator', 'handoff:data_entry', 'handoff:qc_officer']);
    }
    const { results: handoffs } = await env.DB.prepare(
      'SELECT trigger, checked FROM handoffs WHERE interview_id = ? ORDER BY created_at',
    )
      .bind(id)
      .all();
    expect(handoffs).toEqual([
      { trigger: 'enumerator_to_data_entry', checked: 1 },
      { trigger: 'data_entry_to_qc', checked: 1 },
      { trigger: 'qc_to_supervisor', checked: 1 },
    ]);
    const activity = (await api('/home', { token: sup })).json.activity.map((a: { text: string }) => a.text);
    for (const step of [
      'menyerahkan wawancara ke data entry',
      'meneruskan data ke QC',
      'meneruskan data ke supervisor',
      'menyetujui data akhir',
    ]) {
      expect(activity).toContain(step);
    }
    const pipeline = (await api('/pipeline', { token: sup })).json.interviews[0];
    expect(pipeline).toMatchObject({ holder: 'pm_supervisor', approved: records.length, openQueries: 0 });
  });

  it('hanya pemegang data saat itu yang bisa bertindak; tim lain tidak melihat', async () => {
    await setPhase('interview');
    const { id } = await submittedInterview(TEAM_A, ENUM, 'r2');
    await setPhase('qc');
    const de = await joinAs(TEAM_A, DE);
    expect((await api(`/interviews/${id}/handoff`, { token: de, body: { checked: true } })).status).toBe(403);
    expect((await review(de, id)).interview.canAct).toBe(false);
    expect(
      (await api(`/interviews/${id}/handoff`, { token: await joinAs(TEAM_A, 3), body: { checked: true } })).status,
    ).toBe(403);
    expect((await api(`/interviews/${id}/review`, { token: await joinAs(TEAM_B, DE) })).status).toBe(404);
    expect((await api(`/interviews/${id}/approve`, { token: await joinAs(TEAM_A, SUP), method: 'POST' })).status).toBe(
      403,
    );
  });
});

describe('data entry dan koreksi', () => {
  it('data entry mengedit dengan alasan wajib; versi edit tercatat dan tampil berubah', async () => {
    await setPhase('interview');
    const { id, token } = await submittedInterview(TEAM_A, ENUM, 'r2');
    await api(`/interviews/${id}/handoff`, { token, body: { checked: true } });
    await setPhase('qc');
    const de = await joinAs(TEAM_A, DE);
    const rec = (await review(de, id)).records[0];
    const value = { ...rec.current, amount: rec.current.amount + 500 };
    expect((await api(`/records/${rec.id}`, { token: de, method: 'PUT', body: { value } })).status).toBe(400);
    expect(
      (
        await api(`/records/${rec.id}`, {
          token: de,
          method: 'PUT',
          body: { value, note: 'Sesuai daftar harga pasar' },
        })
      ).status,
    ).toBe(200);
    const after = (await review(de, id)).records[0];
    expect(after).toMatchObject({ changed: true, versions: 3 });
    const versions = (await api(`/interviews/${id}/records`, { token: de })).json.records[0].versions;
    expect(versions.at(-1)).toMatchObject({
      changeType: 'edit',
      actorRole: 'data_entry',
      note: 'Sesuai daftar harga pasar',
    });
  });

  it('QC membuat koreksi (qc_correction) yang tercatat di routing slip', async () => {
    await setPhase('interview');
    const { id, token } = await submittedInterview(TEAM_A, ENUM, 'r2');
    const { qc } = await toQC(id, token);
    const rec = (await review(qc, id)).records[1];
    await api(`/records/${rec.id}`, {
      token: qc,
      method: 'PUT',
      body: { value: { ...rec.current, unit: 'kg' }, note: 'Satuan disamakan' },
    });
    const versions = (await api(`/interviews/${id}/records`, { token: qc })).json.records[1].versions;
    expect(versions.at(-1)).toMatchObject({ changeType: 'qc_correction', actorRole: 'qc_officer' });
    const csv = await api(`/interviews/${id}/slips.csv`, { token: qc });
    expect(csv.type).toContain('text/csv');
    expect(csv.text).toContain('correction');
    expect(csv.text).toContain('Satuan disamakan');
  });
});

describe('query ke enumerator', () => {
  it('QC mengirim query, enumerator menjawab dengan koreksi, QC lalu menyetujui', async () => {
    await setPhase('interview');
    const { id, token: enu } = await submittedInterview(TEAM_A, ENUM, 'r2');
    const { qc } = await toQC(id, enu);
    const rec = (await review(qc, id)).records[2];

    expect(
      (await api(`/records/${rec.id}/queries`, { token: qc, body: { reason: 'karangan', message: 'x' } })).status,
    ).toBe(400);
    expect(
      (await api(`/records/${rec.id}/queries`, { token: qc, body: { reason: 'unit', message: 'Mohon cek satuan.' } }))
        .status,
    ).toBe(201);
    expect(
      (await api(`/records/${rec.id}/queries`, { token: qc, body: { reason: 'unit', message: 'lagi' } })).status,
    ).toBe(409);
    expect((await api(`/records/${rec.id}/review`, { token: qc, body: { action: 'verify' } })).status).toBe(409);

    const mine = (await api('/queries', { token: enu })).json.queries;
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ reason: 'unit', message: 'Mohon cek satuan.', status: 'open', key: rec.key });
    expect(
      (await api(`/queries/${mine[0].id}/answer`, { token: await joinAs(TEAM_A, 3), body: { response: 'x' } })).status,
    ).toBe(403);
    const corrected = { ...rec.current, amount: rec.current.amount + 1000 };
    expect(
      (
        await api(`/queries/${mine[0].id}/answer`, {
          token: enu,
          body: { response: 'Responden mengoreksi angka', value: corrected },
        })
      ).status,
    ).toBe(200);
    expect((await api(`/queries/${mine[0].id}/answer`, { token: enu, body: { response: 'lagi' } })).status).toBe(409);

    const after = (await review(qc, id)).records[2];
    expect(after.current.amount).toBe(corrected.amount);
    expect((await api(`/records/${rec.id}/review`, { token: qc, body: { action: 'verify' } })).status).toBe(200);
    const csv = (await api(`/interviews/${id}/slips.csv`, { token: qc })).text;
    for (const action of ['query', 'query_answered', 'verify']) expect(csv).toContain(action);
  });
});

describe('kartu inject dan keputusan', () => {
  it('fasilitator mengirim kartu; supervisor memutuskan dengan alasan; fasilitator memberi nilai', async () => {
    await setPhase('qc');
    const fac = await staff('facilitator');
    expect((await api('/facilitator/cards/isi_saja/send', { token: fac, body: { teams: [TEAM_A] } })).json).toEqual({
      sent: 1,
      skipped: 0,
    });
    expect((await api('/facilitator/cards/isi_saja/send', { token: fac, body: { teams: [TEAM_A] } })).json).toEqual({
      sent: 0,
      skipped: 1,
    });

    const sup = await joinAs(TEAM_A, SUP);
    const list = (await api('/decisions', { token: sup })).json.decisions;
    expect(list).toHaveLength(1);
    expect(list[0].choices.length).toBeGreaterThan(1);
    const dId = list[0].id;
    expect(
      (await api(`/facilitator/dispatches/${dId}/rating`, { token: fac, method: 'PUT', body: { rating: 3 } })).status,
    ).toBe(409);
    expect(
      (
        await api(`/decisions/${dId}`, {
          token: await joinAs(TEAM_A, ENUM),
          method: 'PUT',
          body: { choice: 0, note: 'x' },
        })
      ).status,
    ).toBe(403);
    expect((await api(`/decisions/${dId}`, { token: sup, method: 'PUT', body: { choice: 9, note: 'x' } })).status).toBe(
      400,
    );
    expect((await api(`/decisions/${dId}`, { token: sup, method: 'PUT', body: { choice: 0 } })).status).toBe(400);
    expect(
      (await api(`/decisions/${dId}`, { token: sup, method: 'PUT', body: { choice: 0, note: 'Integritas data.' } }))
        .status,
    ).toBe(200);
    expect(
      (await api(`/decisions/${dId}`, { token: sup, method: 'PUT', body: { choice: 1, note: 'ubah' } })).status,
    ).toBe(409);

    expect(
      (await api(`/facilitator/dispatches/${dId}/rating`, { token: fac, method: 'PUT', body: { rating: 5 } })).status,
    ).toBe(400);
    expect(
      (await api(`/facilitator/dispatches/${dId}/rating`, { token: fac, method: 'PUT', body: { rating: 4 } })).status,
    ).toBe(200);
    const decided = (await api('/decisions', { token: sup })).json.decisions[0];
    expect(decided).toMatchObject({ decision_choice: 0, decision_note: 'Integritas data.', rating: 4 });
    const home = await api('/home', { token: sup });
    expect(home.json.stages.find((s: { key: string }) => s.key === 'keputusan').status).toBe('done');
  });

  it('kartu bisa dikirim serentak ke semua tim; hanya fasilitator', async () => {
    await setPhase('qc');
    const fac = await staff('facilitator');
    await api('/facilitator/cards/menolak/send', { token: fac, body: { teams: [TEAM_B] } });
    expect((await api('/facilitator/cards/menolak/send', { token: fac, body: { teams: 'all' } })).json).toEqual({
      sent: 13,
      skipped: 1,
    });
    const cards = (await api('/facilitator/cards', { token: fac })).json.cards;
    expect(cards.find((k: { key: string }) => k.key === 'menolak').dispatches).toHaveLength(14);
    expect(
      (await api('/facilitator/cards/menolak/send', { token: await joinAs(TEAM_A, SUP), body: { teams: 'all' } }))
        .status,
    ).toBe(403);
  });
});
