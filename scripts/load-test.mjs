#!/usr/bin/env node
// Uji beban (SPEC 10 poin 4): 14 tim x 5 peran + 8 staf menjalankan satu sesi penuh secara bersamaan,
// sambil setiap orang melakukan polling seperti aplikasi. Lulus bila tidak ada tulis yang gagal dan skor akhir
// konsisten (semua injeksi terpicu, QC menangkap yang bisa ditangkap, temuan audit cocok, skor sama bila dihitung ulang).
//
// Pemakaian:
//   node scripts/load-test.mjs                               (server lokal http://localhost:5173, PIN lokal 0611)
//   node scripts/load-test.mjs --url https://... --pin <PIN> --yes
// PERINGATAN: skrip ini menjalankan "Mode latihan" (menghapus semua pekerjaan tim) pada event yang dituju.

const args = Object.fromEntries(
  process.argv
    .slice(2)
    .map((a, i, all) =>
      a.startsWith('--') ? [a.slice(2), all[i + 1]?.startsWith('--') || all[i + 1] == null ? true : all[i + 1]] : [],
    )
    .filter((x) => x.length),
);
const BASE = String(args.url ?? 'http://localhost:5173').replace(/\/$/, '');
const CODE = String(args.code ?? 'SF0611');
const PIN = String(args.pin ?? process.env.LOAD_PIN ?? '0611');
const POLL_MS = Number(args.poll ?? 5000);
const STAFF = 8;
const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE);
if (!local && !args.yes) {
  console.error(`Server ${BASE} bukan lokal. Tambahkan --yes bila memang ingin mereset dan menguji event di sana.`);
  process.exit(2);
}

// ---------- HTTP with bookkeeping ----------

const stats = new Map(); // name -> ms[]
const failures = [];
let requests = 0;

async function call(name, path, { token, body, method, ok = [200, 201] } = {}) {
  const t0 = performance.now();
  let status = 0;
  let text;
  try {
    const res = await fetch(BASE + '/api' + path, {
      method: method ?? (body ? 'POST' : 'GET'),
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    status = res.status;
    text = await res.text();
  } catch (e) {
    text = String(e);
  }
  const ms = performance.now() - t0;
  requests++;
  (stats.get(name) ?? stats.set(name, []).get(name)).push(ms);
  if (!ok.includes(status)) failures.push({ name, path, status, text: text.slice(0, 200) });
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return text;
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Background polling, like open phones ----------

let polling = true;
function poller(name, path, token) {
  return (async () => {
    await sleep(Math.random() * POLL_MS);
    while (polling) {
      await call(name, path, { token });
      await sleep(POLL_MS);
    }
  })();
}

// ---------- Answers ----------

/** Answers equal to last period (no anomaly), as an enumerator who checked everything would enter. */
function calmAnswers(iv) {
  const answers = {};
  iv.questions.forEach((q, i) => {
    const prev = q.history?.[q.history.length - 1];
    if (q.answerType === 'text') answers[q.key] = { text: 'Catatan uji beban' };
    else if (q.answerType === 'multi_choice') answers[q.key] = { choice: prev ?? 0 };
    else if (['choice', 'scale5'].includes(q.answerType))
      answers[q.key] = { choice: prev ?? 0, ...(q.validation?.askMonth ? { month: 'Mei 2026' } : {}) };
    else
      answers[q.key] = {
        // Without history, a distinct value per question (as real answers are), so value swaps can apply.
        amount: prev ?? (q.validation?.min ?? 1) + i,
        unit: q.unitRule?.std ?? q.unitOptions?.[0],
        period: iv.instrument.currentPeriod,
        same_as: 'periode lalu',
      };
  });
  return answers;
}

/**
 * What a careful enumerator does with the server's list of problems: completes percent groups to 100,
 * picks a reason, answers the three price confirmations, and says which period the value equals.
 */
function fixAnswers(iv, answers, p) {
  const out = structuredClone(answers);
  const groups = new Set(p.blocked.map((k) => iv.questions.find((q) => q.key === k)?.percentGroup).filter(Boolean));
  for (const g of groups) {
    const members = iv.questions.filter((q) => q.percentGroup === g);
    const each = Math.floor(100 / members.length);
    members.forEach(
      (q, i) =>
        (out[q.key] = { ...out[q.key], amount: i === members.length - 1 ? 100 - each * (members.length - 1) : each }),
    );
  }
  for (const k of p.reason) out[k] = { ...out[k], reason: iv.instrument.reasons?.[0] ?? 'Lainnya' };
  for (const k of p.confirm) out[k] = { ...out[k], discount_included: false, bonus_included: false, same_size: true };
  for (const k of p.sameAs) out[k] = { ...out[k], same_as: 'periode lalu' };
  return out;
}

// ---------- Scenario ----------

async function main() {
  const started = performance.now();
  console.log(`Uji beban ke ${BASE} (event ${CODE}), polling tiap ${POLL_MS / 1000} detik`);

  // Staff: 1 facilitator + observers.
  const fac = (
    await call('staff-login', '/staff/login', {
      body: { joinCode: CODE, pin: PIN, role: 'facilitator', displayName: 'Fasilitator uji' },
    })
  )?.token;
  if (!fac) throw new Error('Login fasilitator gagal: ' + JSON.stringify(failures));
  const observers = [];
  for (let i = 1; i < STAFF; i++)
    observers.push(
      (
        await call('staff-login', '/staff/login', {
          body: { joinCode: CODE, pin: PIN, role: 'observer', displayName: `Observer ${i}` },
        })
      )?.token,
    );
  const phase = (p) => call('phase', '/facilitator/phase', { token: fac, body: { phase: p } });

  await call('reset', '/facilitator/reset', { token: fac, body: { confirm: CODE } });
  await call('prepare', '/facilitator/injections/prepare', { token: fac, method: 'POST' });
  const setup = await call('setup', '/facilitator/setup', { token: fac });
  const teams = setup.teams.map((t) => ({ code: t.code, name: t.name, members: [] }));
  await phase('preparation');

  // Everyone joins at once (one public IP for the whole room).
  await Promise.all(
    teams.map(async (t) => {
      const look = await call('join-lookup', '/join/lookup', { body: { joinCode: CODE, teamCode: t.code } });
      t.members = await Promise.all(
        look.members.map(async (m) => ({
          ...m,
          token: (await call('join', '/join', { body: { joinCode: CODE, teamCode: t.code, participantId: m.id } }))
            ?.token,
        })),
      );
    }),
  );
  const pollers = [
    poller('poll-monitor', '/facilitator/monitor', fac),
    ...observers.map((o, i) => poller('poll-home', `/home?code=${teams[i % teams.length].code}`, o)),
    ...teams.flatMap((t) => t.members.map((m) => poller('poll-home', '/home', m.token))),
  ];
  const role = (t, r, n = 0) => t.members.filter((m) => m.role === r)[n];

  // Session 1: each supervisor assigns respondents and confirms the plan, which opens interviews for that team
  // (tahap per tim, keputusan 5 Nov). Session 2: interviews.
  await phase('interview');
  await Promise.all(
    teams.map(async (t) => {
      const token = role(t, 'pm_supervisor').token;
      const p = await call('plan', '/plan', { token });
      const ids = p.enumerators.map((e) => e.id);
      const assignments = Object.fromEntries(p.personas.map((x, i) => [x.key, ids[i % ids.length]]));
      await call('plan-save', '/plan', {
        token,
        method: 'PUT',
        body: { objective: 'Uji beban', area: 'Jakarta', assignments, modes: {}, risks: [], riskNotes: '' },
      });
      await call('plan-confirm', '/plan/confirm', { token, method: 'POST' });
    }),
  );
  await Promise.all(
    teams.map(async (t) => {
      const e1 = role(t, 'enumerator', 0);
      const e2 = role(t, 'enumerator', 1);
      // Each enumerator interviews every respondent assigned to them, so the whole plan becomes final data.
      const mine = async (e) =>
        (await call('interviews', '/interviews', { token: e.token })).respondents
          .filter((r) => r.canStart)
          .map((r) => ({ key: r.key, by: e }));
      const plan = [...(await mine(e1)), ...(await mine(e2))];
      t.interviews = [];
      await Promise.all(
        [e1, e2].map(async (e) => {
          for (const p of plan.filter((x) => x.by === e)) {
            const start = await call('iv-start', '/interviews', { token: e.token, body: { personaKey: p.key } });
            const iv = await call('iv-get', `/interviews/${start.id}`, { token: e.token });
            const all = calmAnswers(iv);
            const keys = Object.keys(all);
            // Autosave as the answers come in, like the app does every few seconds.
            for (const part of [0.3, 0.7, 1]) {
              const answers = Object.fromEntries(keys.slice(0, Math.ceil(keys.length * part)).map((k) => [k, all[k]]));
              await call('iv-draft', `/interviews/${start.id}/draft`, {
                token: e.token,
                method: 'PUT',
                body: { answers, evidence: true, evidenceNote: 'Rekaman uji beban' },
              });
            }
            // Submit; when the server lists problems, fix them as the app guides the enumerator to.
            let answers = all;
            for (let attempt = 0; attempt < 4; attempt++) {
              const last = attempt === 3;
              const res = await call('iv-submit', `/interviews/${start.id}/submit`, {
                token: e.token,
                method: 'POST',
                ok: last ? [200] : [200, 400],
              });
              if (!res?.problems) break;
              answers = fixAnswers(iv, answers, res.problems);
              await call('iv-draft', `/interviews/${start.id}/draft`, {
                token: e.token,
                method: 'PUT',
                body: { answers, evidence: true, evidenceNote: 'Rekaman uji beban' },
              });
            }
            await call('handoff', `/interviews/${start.id}/handoff`, { token: e.token, body: { checked: true } });
            t.interviews.push({ id: start.id, enumerator: e });
          }
        }),
      );
    }),
  );
  // Observers score some interviews.
  await Promise.all(
    teams.map((t, i) =>
      call('observation', `/observations/${t.interviews[0].id}`, {
        token: observers[i % observers.length],
        method: 'PUT',
        body: { scores: { netral: 'ya', periode: 'tidak' }, leading: 1, neutral: 3, notes: 'uji beban' },
      }),
    ),
  );

  // Session 3: input, QC, inject cards, approval.
  await phase('qc');
  const cards = await call('cards', '/facilitator/cards', { token: fac });
  await Promise.all(
    cards.cards.map((k) =>
      call('card-send', `/facilitator/cards/${k.key}/send`, { token: fac, body: { teams: 'all' } }),
    ),
  );
  await Promise.all(
    teams.map(async (t) => {
      const de = role(t, 'data_entry');
      const qc = role(t, 'qc_officer');
      const sup = role(t, 'pm_supervisor');
      const decide = (async () => {
        const list = await call('decisions', '/decisions', { token: sup.token });
        for (const d of list.decisions)
          await call('decide', `/decisions/${d.id}`, {
            token: sup.token,
            method: 'PUT',
            body: { choice: 0, note: 'Alasan uji beban' },
          });
      })();
      for (const iv of t.interviews) {
        await call('review', `/interviews/${iv.id}/review`, { token: de.token });
        await call('handoff', `/interviews/${iv.id}/handoff`, { token: de.token, body: { checked: true } });
      }
      for (const [n, iv] of t.interviews.entries()) {
        let rev = await call('review', `/interviews/${iv.id}/review`, { token: qc.token });
        if (n === 0) {
          // One query round trip per team: QC asks, the enumerator confirms.
          const target = rev.records.find((r) => !r.changed);
          await call('query', `/records/${target.id}/queries`, {
            token: qc.token,
            body: { reason: 'unit', message: 'Mohon konfirmasi satuan.' },
          });
          const qs = await call('queries', '/queries', { token: iv.enumerator.token });
          for (const q of qs.queries.filter((x) => x.status === 'open'))
            await call('query-answer', `/queries/${q.id}/answer`, {
              token: iv.enumerator.token,
              body: { response: 'Sudah sesuai.' },
            });
          rev = await call('review', `/interviews/${iv.id}/review`, { token: qc.token });
        }
        for (const r of rev.records)
          await call('qc-review', `/records/${r.id}/review`, {
            token: qc.token,
            body: { action: r.changed ? 'flag' : 'verify', note: r.changed ? 'Berbeda dari catatan' : undefined },
          });
        await call('handoff', `/interviews/${iv.id}/handoff`, { token: qc.token, body: { checked: true } });
        await call('approve', `/interviews/${iv.id}/approve`, { token: sup.token, method: 'POST' });
      }
      await decide;
    }),
  );
  const sent = await call('cards', '/facilitator/cards', { token: fac });
  await Promise.all(
    sent.cards.flatMap((k) =>
      k.dispatches.map((d, i) =>
        call('rate-card', `/facilitator/dispatches/${d.id}/rating`, {
          token: fac,
          method: 'PUT',
          body: { rating: 1 + (i % 4) },
        }),
      ),
    ),
  );

  // Audit: opened per team by the facilitator (only some respondents were interviewed here), then findings on
  // every value that changed after entry, reveal, commitments.
  await Promise.all(
    teams.map((t) => call('open-audit', `/facilitator/teams/${t.code}/audit`, { token: fac, method: 'POST' })),
  );
  await Promise.all(
    teams.map(async (t) => {
      const enumerator = role(t, 'enumerator');
      const audit = await call('audit', '/audit', { token: enumerator.token });
      const changed = audit.interviews.flatMap((iv) =>
        iv.records.filter((r) => new Set(r.versions.map((v) => JSON.stringify(v.value))).size > 1),
      );
      t.expectedFindings = changed.length;
      for (const r of changed)
        await call('finding', '/audit/findings', {
          token: enumerator.token,
          body: { recordId: r.id, stage: 'input', errorType: 'other', cause: 'Berubah saat serah terima' },
        });
      await call('findings-submit', '/audit/findings/submit', {
        token: role(t, 'pm_supervisor').token,
        method: 'POST',
      });
      await Promise.all(
        t.members.map((m) =>
          call('commitment', '/audit/commitments', {
            token: m.token,
            method: 'PUT',
            body: { text: 'Saya akan memeriksa satuan dan periode sebelum menyerahkan data.' },
          }),
        ),
      );
    }),
  );
  await Promise.all(
    teams.map((t) => call('reveal', `/facilitator/teams/${t.code}/reveal`, { token: fac, method: 'POST' })),
  );
  await Promise.all(
    teams.map(async (t) => {
      const audit = await call('audit', `/audit?code=${t.code}`, { token: fac });
      for (const c of audit.commitments)
        await call('rate-commitment', `/facilitator/commitments/${c.id}/rating`, {
          token: fac,
          method: 'PUT',
          body: { rating: 3 },
        });
    }),
  );

  polling = false;
  await Promise.all(pollers);

  // ---------- Checks ----------
  const s1 = await call('scores', '/facilitator/scores', { token: fac });
  const s2 = await call('scores', '/facilitator/scores', { token: fac });
  await call('export', '/facilitator/export.csv', { token: fac });
  const problems = [];
  if (JSON.stringify(s1) !== JSON.stringify(s2)) problems.push('Skor berbeda saat dihitung ulang.');
  for (const t of s1.teams) {
    const d = t.detail;
    if (d.injections !== 4) problems.push(`${t.name}: ${d.injections} injeksi terpicu, seharusnya 4.`);
    if (d.caught !== d.catchable)
      problems.push(
        `${t.name}: QC menangkap ${d.caught}/${d.catchable}, seharusnya semua (semua nilai berubah ditandai).`,
      );
    if (t.scores.audit !== 1)
      problems.push(`${t.name}: kualitas audit ${t.scores.audit}, seharusnya 1 (temuan = nilai yang berubah).`);
    if (t.scores.commitment !== 0.75) problems.push(`${t.name}: komitmen ${t.scores.commitment}, seharusnya 0,75.`);
    if (d.answers === 0) problems.push(`${t.name}: tidak ada jawaban yang dinilai.`);
  }

  // ---------- Report ----------
  const pct = (xs, p) => xs.slice().sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor((xs.length * p) / 100))];
  const rows = [...stats.entries()]
    .map(([name, xs]) => ({ name, n: xs.length, p50: pct(xs, 50), p95: pct(xs, 95), max: Math.max(...xs) }))
    .sort((a, b) => b.p95 - a.p95);
  console.log('\nPermintaan        jumlah   p50 ms   p95 ms   maks ms');
  for (const r of rows)
    console.log(
      `${r.name.padEnd(17)} ${String(r.n).padStart(6)} ${r.p50.toFixed(0).padStart(8)} ${r.p95.toFixed(0).padStart(8)} ${r.max.toFixed(0).padStart(9)}`,
    );
  const writes = rows.filter(
    (r) =>
      ![
        'poll-home',
        'poll-monitor',
        'review',
        'audit',
        'interviews',
        'iv-get',
        'decisions',
        'queries',
        'plan',
        'cards',
        'setup',
        'scores',
        'export',
      ].includes(r.name),
  );
  const writeP95 = Math.max(...writes.map((r) => r.p95));
  console.log(
    `\n${requests} permintaan dalam ${((performance.now() - started) / 1000).toFixed(1)} detik. p95 tulis terlama: ${writeP95.toFixed(0)} ms.`,
  );
  console.log(
    `${teams.length} tim, ${teams.reduce((a, t) => a + t.members.length, 0)} peserta, ${STAFF} staf, ${teams.reduce((a, t) => a + t.interviews.length, 0)} wawancara.`,
  );
  if (failures.length) {
    console.log(`\nGAGAL: ${failures.length} permintaan tidak berhasil:`);
    for (const f of failures.slice(0, 20)) console.log(`  ${f.name} ${f.path} -> ${f.status} ${f.text}`);
  }
  if (problems.length) {
    console.log('\nGAGAL: skor tidak konsisten:');
    for (const p of problems) console.log('  ' + p);
  }
  if (!failures.length && !problems.length)
    console.log('\nLULUS: tidak ada tulis yang gagal dan skor akhir konsisten.');
  process.exit(failures.length || problems.length ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  for (const f of failures.slice(0, 20)) console.error(`  ${f.name} ${f.path} -> ${f.status} ${f.text}`);
  process.exit(1);
});
