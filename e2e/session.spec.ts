// E2E (SPEC 10 poin 3): satu tim dengan lima peran dari masuk sampai komitmen, di tampilan HP.
// Menegaskan bahwa kesalahan injeksi tampil sebagai serah terima biasa sebelum Ungkap, dan terungkap sesudahnya.
// Jawaban wawancara diisi lewat API simpan-draf (sama seperti simpan otomatis aplikasi); semua langkah lain lewat layar.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { id } from '../src/i18n/id';

const EVENT = 'SF0611';
const PIN = process.env.E2E_PIN ?? '0611';
const TEAM = 'PSR1KQ';
const MEMBERS = {
  sup: 'Andi A.',
  enum: 'Bunga H.',
  de: 'Dewi V.',
  qc: 'Eko C.',
};
// Actor cards (keputusan 4 Nov): P1 and P2 of PIHPS Pasar Tradisional.
const PERSONAS = ['Bu Sari', 'Pak Joko'];

async function open(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  return page;
}

async function staffLogin(page: Page) {
  await page.goto('/masuk/staf');
  await page.getByLabel(id.staff.eventCode).fill(EVENT);
  await page.getByLabel(id.staff.pin).fill(PIN);
  await page.getByRole('button', { name: id.staff.submit, exact: true }).click();
  await expect(page.getByRole('heading', { name: id.panel.title })).toBeVisible();
}

async function join(page: Page, name: string) {
  await page.goto('/masuk');
  await page.getByLabel(id.join.eventCode).fill(EVENT);
  await page.getByLabel(id.join.teamCode).fill(TEAM);
  await page.getByRole('button', { name: id.join.find }).click();
  await page.getByRole('radio', { name: new RegExp(name) }).check();
  await page.getByRole('button', { name: id.join.submit, exact: true }).click();
  await expect(page.getByRole('heading', { name: id.home.title })).toBeVisible();
}

async function setPhase(fac: Page, phase: string) {
  await fac.goto('/fasilitator?bagian=fase');
  await fac
    .getByRole('listitem')
    .filter({ hasText: id.phases[phase] })
    .getByRole('button', { name: id.panel.setPhase })
    .click();
  await expect(fac.getByRole('heading', { name: `${id.panel.phaseNow}: ${id.phases[phase]}` })).toBeVisible();
}

async function apiAs<T>(page: Page, path: string, init: { method?: string; data?: unknown } = {}): Promise<T> {
  const token = await page.evaluate(() => localStorage.getItem('sf.token'));
  const res = await page.request.fetch('/api' + path, {
    method: init.method ?? 'GET',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    data: init.data,
  });
  expect(res.ok(), `${path}: ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()) as T;
}

/**
 * Ticks "sudah saya periksa" and passes the open interview on. The review panel re-renders when the queue
 * refreshes (which clears the tick), so wait for quiet and retry the tick until the button is enabled.
 */
async function passOn(page: Page, button: string) {
  await page.waitForLoadState('networkidle');
  await expect(async () => {
    await page.getByLabel(id.pipeline.checkReceive).check();
    await expect(page.getByRole('button', { name: button })).toBeEnabled({ timeout: 1000 });
  }).toPass();
  await page.getByRole('button', { name: button }).click();
  await page.waitForLoadState('networkidle');
}

interface IvQuestion {
  key: string;
  answerType: string;
  unitRule: { std?: string };
  history: number[];
}

/** Answers equal to last period, as a careful enumerator would record for a calm respondent; not sold: N/A. */
function calmAnswers(questions: IvQuestion[], period: string) {
  const answers: Record<string, unknown> = {};
  for (const q of questions) {
    const prev = q.history[q.history.length - 1];
    if (q.answerType === 'text') continue;
    answers[q.key] =
      q.answerType === 'choice' || q.answerType === 'scale5'
        ? { choice: prev ?? 0 }
        : prev == null
          ? { na: true }
          : { amount: prev, unit: q.unitRule.std, period, same_as: 'periode lalu' };
  }
  return answers;
}

test('satu tim dari masuk sampai komitmen', async ({ browser }) => {
  const fac = await open(browser);
  await staffLogin(fac);

  // Mode latihan: start from a clean event.
  await fac.goto('/fasilitator?bagian=latihan');
  await fac.getByLabel(id.panel.practiceConfirm(EVENT)).fill(EVENT);
  await fac.getByRole('button', { name: id.panel.practiceButton }).click();
  await expect(fac.getByText(id.panel.practiceDone)).toBeVisible();

  const [sup, enumerator, de, qc] = await Promise.all([open(browser), open(browser), open(browser), open(browser)]);
  await join(sup, MEMBERS.sup);
  await join(enumerator, MEMBERS.enum);
  await join(de, MEMBERS.de);
  await join(qc, MEMBERS.qc);

  // The event runs; each team moves on by itself (keputusan 5 Nov). The supervisor assigns both respondents and
  // confirms the plan, which opens interviews for this team only.
  await setPhase(fac, 'interview');
  await enumerator.goto('/wawancara');
  await expect(enumerator.getByText(id.stage.locked.wawancara)).toBeVisible();
  const plan = await apiAs<{ personas: { key: string }[]; enumerators: { id: string; displayName: string }[] }>(
    sup,
    '/plan',
  );
  const enumId = plan.enumerators.find((e) => e.displayName === MEMBERS.enum)!.id;
  await apiAs(sup, '/plan', {
    method: 'PUT',
    data: {
      objective: 'Memantau harga eceran harian',
      area: 'Pasar uji',
      assignments: Object.fromEntries(plan.personas.map((p) => [p.key, enumId])),
      modes: {},
      risks: [],
      riskNotes: '',
    },
  });
  await apiAs(sup, '/plan/confirm', { method: 'POST' });

  // Session 2: two interviews, each submitted and handed to data entry.
  const ivIds: string[] = [];
  for (const persona of PERSONAS) {
    await enumerator.goto('/wawancara');
    await enumerator
      .getByRole('listitem')
      .filter({ hasText: persona })
      .getByRole('button', { name: id.interviews.start })
      .click();
    await enumerator.waitForURL(/\/wawancara\/[\w-]+$/);
    const ivId = enumerator.url().split('/').pop()!;
    ivIds.push(ivId);
    const iv = await apiAs<{ questions: IvQuestion[]; instrument: { currentPeriod: string } }>(
      enumerator,
      `/interviews/${ivId}`,
    );
    await apiAs(enumerator, `/interviews/${ivId}/draft`, {
      method: 'PUT',
      data: {
        answers: calmAnswers(iv.questions, iv.instrument.currentPeriod),
        index: iv.questions.length,
      },
    });
    await enumerator.reload();
    await enumerator.getByRole('button', { name: id.interview.submit }).click();
    await enumerator.waitForURL(/\/wawancara$/);
    const card = enumerator.getByRole('listitem').filter({ hasText: persona });
    await card.getByLabel(id.pipeline.checkSend).check();
    await card.getByRole('button', { name: id.pipeline.toDataEntry }).click();
    await expect(card.getByText(id.pipeline.holder.data_entry)).toBeVisible();
  }

  // Session 3: data entry -> QC -> supervisor, without waiting for a facilitator phase.
  await de.goto('/input');
  for (let i = 0; i < PERSONAS.length; i++) await passOn(de, id.pipeline.toQC);
  await expect(de.getByRole('button', { name: id.pipeline.toQC })).toHaveCount(0);
  await qc.goto('/qc');
  for (let i = 0; i < PERSONAS.length; i++) {
    const verify = qc.getByRole('button', { name: id.pipeline.verify, exact: true }).and(qc.locator(':enabled'));
    await expect(verify.first()).toBeVisible();
    for (let n = await verify.count(); n > 0; n--) {
      await verify.first().click();
      await expect(verify).toHaveCount(n - 1);
    }
    await passOn(qc, id.pipeline.toSupervisor);
  }
  await expect(qc.getByRole('button', { name: id.pipeline.toSupervisor })).toHaveCount(0);
  await sup.goto('/keputusan');
  await sup.getByRole('button', { name: id.pipeline.approve, exact: true }).click();
  await expect(sup.getByRole('button', { name: id.pipeline.approved })).toBeVisible();
  // The audit stays closed until every planned interview is final; the second one is approved here.
  await enumerator.goto('/audit');
  await expect(enumerator.getByText(id.stage.locked.audit)).toBeVisible();
  for (const ivId of ivIds) await apiAs(sup, `/interviews/${ivId}/approve`, { method: 'POST' });

  // Both planned interviews are final, so the team's audit opened by itself.
  // Audit before Ungkap: every change looks like an ordinary handoff.
  const audit = await apiAs<{
    interviews: {
      id: string;
      persona: string;
      records: { id: string; key: string; versions: { value: unknown }[] }[];
    }[];
    questions: { key: string; label: string }[];
  }>(enumerator, '/audit');
  const changed = audit.interviews.flatMap((iv) =>
    iv.records
      .filter((r) => new Set(r.versions.map((v) => JSON.stringify(v.value))).size > 1)
      .map((r) => ({ persona: iv.persona, label: audit.questions.find((q) => q.key === r.key)!.label })),
  );
  expect(changed.length).toBeGreaterThan(0);
  await enumerator.goto('/audit');
  await expect(enumerator.getByText(id.audit.beforeReveal)).toBeVisible();
  await enumerator.getByLabel(id.audit.respondent).selectOption({ label: `${changed[0].persona} · ${MEMBERS.enum}` });
  await enumerator.getByLabel(id.audit.question).selectOption({ label: changed[0].label });
  await expect(enumerator.getByText(id.audit.changedPill)).toBeVisible();
  await expect(enumerator.getByText(id.audit.injectedPill)).toHaveCount(0);
  // No timeline entry is attributed to the system before Ungkap.
  await expect(enumerator.locator('ol li').filter({ hasText: `${id.audit.system} ·` })).toHaveCount(0);
  await expect(enumerator.locator('ol li').filter({ hasText: id.audit.actions.handoff })).not.toHaveCount(0);
  await expect(enumerator.locator('body')).not.toContainText(/injected|unit_swap|drop_value|value_swap/);

  // Findings: the enumerator records one, the supervisor sends them.
  await enumerator
    .getByPlaceholder(id.audit.causePlaceholder)
    .fill('Nilai berubah saat serah terima, tidak dicek ulang');
  await enumerator.getByRole('button', { name: id.audit.add }).click();
  await expect(enumerator.getByText(`${changed[0].persona} · ${changed[0].label}`)).toBeVisible();
  await sup.goto('/audit');
  await sup.getByRole('button', { name: id.audit.submit }).click();
  await expect(sup.getByText(id.audit.waitFacilitator)).toBeVisible();

  // Commitments per role.
  for (const [page, role] of [
    [sup, 'pm_supervisor'],
    [enumerator, 'enumerator'],
    [de, 'data_entry'],
    [qc, 'qc_officer'],
  ] as const) {
    await page.goto('/audit');
    await page
      .getByRole('textbox', { name: id.roles[role], exact: true })
      .fill('Saya memeriksa satuan dan periode sebelum menyerahkan data.');
    await page.getByRole('button', { name: id.audit.saveCommitment }).click();
    await expect(page.getByText(id.audit.savedBy(''), { exact: false }).first()).toBeVisible();
  }

  // Ungkap from the facilitator's monitor, then the team sees what was injected and the match.
  await fac.goto('/fasilitator');
  await fac
    .getByRole('region')
    .or(fac.locator('section'))
    .filter({ hasText: 'Tim 1' })
    .filter({ hasText: id.panel.findingsSent })
    .getByRole('button', { name: id.panel.reveal })
    .click();
  await expect(fac.getByText(id.panel.revealed).first()).toBeVisible();

  await enumerator.goto('/audit');
  await expect(enumerator.getByText(id.audit.revealResult)).toBeVisible();
  await expect(enumerator.getByText(id.audit.found).first()).toBeVisible();
  await enumerator.getByLabel(id.audit.respondent).selectOption({ label: `${changed[0].persona} · ${MEMBERS.enum}` });
  await enumerator.getByLabel(id.audit.question).selectOption({ label: changed[0].label });
  await expect(enumerator.getByText(id.audit.injectedPill)).toBeVisible();

  // The score dashboard has the team's audit quality now.
  await fac.goto('/skor');
  await expect(fac.getByRole('heading', { name: id.scores.ranking })).toBeVisible();
  await expect(fac.getByText(id.scores.awardNames.most_accurate)).toBeVisible();
});
