// E2E: satu triad masuk, menjalani tiga ronde Sesi 1 dengan peran bergiliran, dan hasilnya tampil di panel.
// Observer mengisi form observasi; responden membuka panduan persona; di Sesi 2 layar panduannya mengikuti pertanyaan
// yang dibuka enumerator; di fase Umpan balik enumerator melihat jawabannya dibanding kunci dan catatan observer.
// Jawaban wawancara diisi lewat API simpan-draf (sama seperti simpan otomatis aplikasi); semua langkah lain lewat layar.
import { devices, expect, test, type Browser, type Page } from '@playwright/test';
import { id } from '../src/i18n/id';

const EVENT = 'SF0611';
const PIN = process.env.E2E_PIN ?? '0611';
const TEAM = 'PSR1KQ';
const MEMBERS = ['Andi A.', 'Bunga H.', 'Cahyo O.'];

/** The narrowest phone the app supports (360 px), with touch. */
const PHONE = { ...devices['Pixel 7'], viewport: { width: 360, height: 760 } };

async function open(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext(PHONE);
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

/** Mobile-first: nothing on the screen may need sideways scrolling at 360 px. */
async function fitsPhone(page: Page) {
  const overflow = await page.evaluate<number>('document.documentElement.scrollWidth - window.innerWidth');
  expect(overflow, `${page.url()} lebih lebar dari layar`).toBeLessThanOrEqual(0);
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
    answers[q.key] =
      q.answerType === 'text'
        ? { text: 'Isian latihan' }
        : q.answerType === 'multi_choice'
          ? { choices: [0] }
          : q.answerType === 'choice' || q.answerType === 'scale5'
            ? { choice: prev ?? 0 }
            : prev == null
              ? { na: true }
              : { amount: prev, unit: q.unitRule.std, period, same_as: 'periode lalu' };
  }
  return answers;
}

test('satu triad: tiga ronde Sesi 1 bergiliran, lalu panduan responden mengikuti enumerator di Sesi 2', async ({
  browser,
}) => {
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
    // The respondent's guide: the persona's answer for each question, moved by hand in Sesi 1.
    await respondent.getByRole('button', { name: id.guide.open }).click();
    await expect(respondent.getByRole('heading', { name: id.guide.title })).toBeVisible();
    await expect(respondent.getByText(id.guide.paper)).toBeVisible();
    await expect(respondent.getByTestId('guide-answer')).not.toBeEmpty();
    await fitsPhone(respondent);
    await observer.goto('/beranda');
    await expect(observer.getByText(`${id.home.yourRole}: ${id.roundRoles.observer}`)).toBeVisible();
    // The observer's sheet, opened before the enumerator starts; saved automatically.
    await observer.getByRole('button', { name: id.observation.open }).click();
    await expect(observer.getByText(id.observation.ivStatus.not_started)).toBeVisible();
    await observer.getByText(id.observation.marks.ya, { exact: true }).first().click();
    await expect(observer.getByText(id.observation.saved).first()).toBeVisible();
    await fitsPhone(observer);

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
    await fitsPhone(enumerator);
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

  // Sesi 2, round 1: seat 1 interviews seat 2 in the app; the respondent's guide follows the enumerator.
  await fac.goto('/fasilitator?bagian=fase');
  await setPhase(fac, 'session2');
  const [enumerator, respondent] = pages;
  await respondent.goto('/panduan');
  await expect(respondent.getByText(id.guide.following)).toBeVisible();
  await expect(respondent.getByText(id.guide.waiting)).toBeVisible();
  await enumerator.goto('/beranda');
  await enumerator.getByRole('button', { name: id.home.startInterview }).click();
  await enumerator.waitForURL(/\/wawancara\/[\w-]+$/);
  await expect(respondent.getByText(/^Pertanyaan 1 dari \d+$/)).toBeVisible();
  await enumerator.getByRole('button', { name: id.interview.nextBtn }).click();
  await expect(respondent.getByText(/^Pertanyaan 2 dari \d+$/)).toBeVisible({ timeout: 15_000 });

  // The facilitator sees the three interviews on the monitor and the score dashboard.
  await fac.goto('/fasilitator');
  await expect(fac.getByText(id.home.submitted(3)).first()).toBeVisible();
  await fac.goto('/skor');
  await expect(fac.getByRole('heading', { name: id.scores.individuals })).toBeVisible();
  await expect(fac.getByText(id.scores.awardNames.most_accurate)).toBeVisible();

  // Umpan balik: the enumerator compares the session 1 interview with the key and reads the observer's sheet.
  await setPhase(fac, 'feedback');
  await enumerator.goto('/beranda');
  await enumerator.getByRole('link', { name: id.feedback.open }).click();
  await expect(enumerator.getByRole('heading', { name: id.feedback.title })).toBeVisible();
  await expect(enumerator.getByText(id.scores.mine)).toBeVisible();
  await expect(enumerator.getByText(MEMBERS[2]).first()).toBeVisible();
  await expect(enumerator.getByText(id.feedback.notSent)).toBeVisible();
  await fitsPhone(enumerator);
  await enumerator.goto('/beranda');
  await expect(enumerator.getByRole('heading', { name: id.home.title })).toBeVisible();
  await fitsPhone(enumerator);
});
