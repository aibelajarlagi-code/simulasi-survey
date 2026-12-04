// E2E: satu triad masuk, menjalani tiga ronde Sesi 1 dengan peran bergiliran, dan hasilnya tampil di panel.
// Jawaban wawancara diisi lewat API simpan-draf (sama seperti simpan otomatis aplikasi); semua langkah lain lewat layar.
import { expect, test, type Browser, type Page } from '@playwright/test';
import { id } from '../src/i18n/id';

const EVENT = 'SF0611';
const PIN = process.env.E2E_PIN ?? '0611';
const TEAM = 'PSR1KQ';
const MEMBERS = ['Andi A.', 'Bunga H.', 'Cahyo O.'];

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

test('satu triad: tiga ronde Sesi 1 dengan peran bergiliran', async ({ browser }) => {
  const fac = await open(browser);
  await staffLogin(fac);

  // Mode latihan: start from a clean event.
  await fac.goto('/fasilitator?bagian=latihan');
  await fac.getByLabel(id.panel.practiceConfirm(EVENT)).fill(EVENT);
  await fac.getByRole('button', { name: id.panel.practiceButton }).click();
  await expect(fac.getByText(id.panel.practiceDone)).toBeVisible();

  const pages = await Promise.all(MEMBERS.map(() => open(browser)));
  for (let i = 0; i < MEMBERS.length; i++) await join(pages[i], MEMBERS[i]);

  // Interviews stay locked until the facilitator opens Sesi 1.
  await pages[0].goto('/wawancara');
  await expect(pages[0].getByText(id.stage.locked.wawancara)).toBeVisible();
  await setPhase(fac, 'session1');

  // Three rounds: seat r interviews the next seat, the third member observes. Roles rotate each round.
  for (let round = 1; round <= 3; round++) {
    const enumerator = pages[round - 1];
    const respondent = pages[round % 3];
    const observer = pages[(round + 1) % 3];
    await respondent.goto('/beranda');
    await expect(respondent.getByText(`${id.home.yourRole}: ${id.roundRoles.respondent}`)).toBeVisible();
    await observer.goto('/beranda');
    await expect(observer.getByText(`${id.home.yourRole}: ${id.roundRoles.observer}`)).toBeVisible();

    await enumerator.goto('/beranda');
    await expect(enumerator.getByText(`${id.home.yourRole}: ${id.roundRoles.enumerator}`)).toBeVisible();
    await enumerator.getByRole('button', { name: id.home.startInterview }).click();
    await enumerator.waitForURL(/\/wawancara\/[\w-]+$/);
    const ivId = enumerator.url().split('/').pop()!;
    const iv = await apiAs<{ questions: IvQuestion[]; instrument: { currentPeriod: string } }>(
      enumerator,
      `/interviews/${ivId}`,
    );
    // Session 1: the answers written on paper are typed in afterwards.
    await apiAs(enumerator, `/interviews/${ivId}/draft`, {
      method: 'PUT',
      data: { answers: calmAnswers(iv.questions, iv.instrument.currentPeriod), index: iv.questions.length },
    });
    await enumerator.reload();
    await enumerator.getByRole('button', { name: id.interview.submit }).click();
    await enumerator.waitForURL(/\/wawancara$/);
    const card = enumerator
      .getByRole('listitem')
      .filter({ hasText: id.round(round) })
      .first();
    await expect(card.getByText(id.interviews.status.submitted)).toBeVisible();
    // The answer key never reaches the participant's screen.
    await expect(enumerator.locator('body')).not.toContainText(/answer_?key|clarifications/i);

    if (round < 3) {
      await fac.goto('/fasilitator?bagian=fase');
      await fac.getByRole('button', { name: id.panel.nextRound }).click();
      await expect(fac.getByText(id.roundOf(round + 1, 3)).first()).toBeVisible();
    }
  }

  // The facilitator sees the three interviews on the monitor and the score dashboard.
  await fac.goto('/fasilitator');
  await expect(fac.getByText(id.home.submitted(3)).first()).toBeVisible();
  await fac.goto('/skor');
  await expect(fac.getByRole('heading', { name: id.scores.ranking })).toBeVisible();
  await expect(fac.getByText(id.scores.awardNames.most_accurate)).toBeVisible();
});
