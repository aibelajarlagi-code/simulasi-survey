// Mesin pembangun konten: pembentuk pertanyaan, persona rekaan berlatar Riau, riwayat periode lalu, dan kunci
// jawaban. Semua angka dummy dan deterministik (dari kode survei, persona, dan kunci pertanyaan), sehingga
// menjalankan ulang skrip menghasilkan seed yang sama.

// ---------- Deterministic randomness ----------

export function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export function rng(seed) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const roundTo = (v, step) => Math.round(v / step) * step;
export const fix = (v) => Math.round(v * 1e6) / 1e6;
export const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const pick = (r, xs) => xs[Math.floor(r() * xs.length) % xs.length];

// ---------- Question builders ----------

export const UNIT_KG = { units: ['kg', 'ons'], rule: { std: 'kg', convert: { kg: 1, ons: 10 } } };
export const UNIT_KG_BUTIR = { units: ['kg', 'butir'], rule: { std: 'kg', convert: { kg: 1, butir: 15 } } };
export const UNIT_KG_GROSIR = { units: ['kg', 'kuintal'], rule: { std: 'kg', convert: { kg: 1, kuintal: 0.01 } } };
export const UNIT_LITER = { units: ['liter'], rule: { std: 'liter', convert: { liter: 1 } } };
export const UNIT_QTY = {
  units: ['kuintalq', 'tonq', 'kgq'],
  rule: { std: 'kuintalq', convert: { kuintalq: 1, tonq: 10, kgq: 0.01 } },
};
export const unitOf = (u) => ({ units: [u], rule: { std: u, convert: { [u]: 1 } } });

export const PRICE_KIND = {
  stabil: { warn: 0.05, alert: 0.1, vol: 0.008, round: 100 },
  sedang: { warn: 0.08, alert: 0.2, vol: 0.02, round: 500 },
  daging: { warn: 0.05, alert: 0.1, vol: 0.008, round: 1000 },
  gejolak: { warn: 0.12, alert: 0.3, vol: 0.06, round: 500 },
};
export const NAIK_TETAP_TURUN = ['Naik', 'Tetap', 'Turun'];
const SCORE3 = [1, 0, -1];

/** Price of one commodity row. */
export function price(key, label, text, base, kind, unit = UNIT_KG, extra = {}) {
  const k = PRICE_KIND[kind];
  return {
    key,
    label,
    text,
    type: 'price',
    unit,
    base,
    validation: {
      warn: k.warn,
      alert: k.alert,
      min: roundTo(base * 0.2, k.round),
      max: roundTo(base * 4, k.round),
      round: k.round,
      vol: k.vol,
      na: 'Tidak tersedia',
      required: true,
    },
    blank: true,
    ...extra,
  };
}

/** A count or amount with a single display unit (e.g. "orang", "Rp juta"). */
export function number(key, label, text, base, unitLabel, v = {}, extra = {}) {
  const round = v.round ?? 1;
  return {
    key,
    label,
    text,
    type: 'number',
    unit: { units: [unitLabel], rule: {} },
    base,
    validation: {
      warn: v.warn ?? 0.15,
      alert: v.alert ?? 0.4,
      min: v.min ?? 0,
      max: v.max ?? fix(roundTo(base * 6, round) || round * 10),
      round,
      vol: v.vol ?? 0.04,
      required: true,
      ...(v.extra ?? {}),
    },
    ...extra,
  };
}

export function percent(key, label, text, base, v = {}, extra = {}) {
  return {
    key,
    label,
    text,
    type: 'percent',
    unit: { units: ['%'], rule: {} },
    base,
    validation: {
      warnPP: v.warnPP ?? 5,
      min: v.min ?? 0,
      max: v.max ?? 100,
      round: v.round ?? 1,
      vol: v.vol ?? 1,
      required: true,
      ...(v.noNa ? { noNa: true } : {}),
    },
    ...extra,
  };
}

/** Single choice. Ordinal (Naik/Tetap/Turun and the like) gets the panel "jump" check and a score. */
export function choice(key, label, text, options, ordinal, extra = {}) {
  return {
    key,
    label,
    text,
    type: extra.scale5 ? 'scale5' : 'choice',
    options,
    validation: ordinal
      ? { ordinal: true, ...(options.length === 3 ? { score: SCORE3 } : {}), required: true }
      : { ordinal: false, required: true },
    ...extra,
  };
}

/** "Jawaban boleh lebih dari 1". */
export function multi(key, label, text, options, extra = {}) {
  return { key, label, text, type: 'multi_choice', options, validation: { required: true }, ...extra };
}

export function text(key, label, textValue, extra = {}) {
  return { key, label, text: textValue, type: 'text', validation: { required: extra.required ?? true }, ...extra };
}

export const showIf = (...conds) => ({ any: conds.map(([q, values]) => ({ q, in: values })) });

// ---------- Riau ----------

export const KOTA = ['Pekanbaru', 'Dumai', 'Kampar', 'Siak', 'Pelalawan', 'Bengkalis', 'Indragiri Hulu', 'Rokan Hilir'];
export const JALAN = [
  'Jl. Jenderal Sudirman',
  'Jl. Tuanku Tambusai',
  'Jl. Soekarno-Hatta',
  'Jl. Riau',
  'Jl. HR Soebrantas',
  'Jl. Arifin Achmad',
  'Jl. Nangka',
  'Jl. Kaharuddin Nasution',
  'Jl. Sultan Syarif Kasim',
  'Jl. Yos Sudarso',
];
const PANGGIL = ['Pak', 'Bu'];
const NAMA_L = [
  'Syahrul',
  'Zulkifli',
  'Hendra Siregar',
  'Azwar',
  'Rizal Effendi',
  'Datuk Mansur',
  'Ahin',
  'Tengku Fadli',
  'Joni Saragih',
  'Yusuf',
  'Ilham',
  'Darmawan',
];
const NAMA_P = [
  'Nurhayati',
  'Rosmawati',
  'Yusnita',
  'Siti Aisyah',
  'Lina Wati',
  'Erni Hasibuan',
  'Fitriani',
  'Maryam',
  'Desi Ratnasari',
  'Wan Normah',
  'Sri Rahayu',
  'Juliana',
];

/**
 * A respondent's name and contact details; dummy, deterministic per survey and persona. Seeds of the form
 * "<survey>/r<n>[/<role>]" give the personas of one survey different names (participants pick personas by name).
 */
export function riauPerson(seed) {
  const r = rng(seed + '/orang');
  const m = seed.match(/^(.*)\/r(\d+)(\/.*)?$/);
  let female, nama;
  if (m) {
    const base = hash(m[1] + (m[3] ?? ''));
    const i = Number(m[2]) - 1;
    female = (base + i) % 2 === 1;
    nama = (female ? NAMA_P : NAMA_L)[(Math.floor(base / 2) + i) % NAMA_L.length];
    r();
  } else {
    female = r() < 0.5;
    nama = pick(r, female ? NAMA_P : NAMA_L);
  }
  const sapaan = nama.startsWith('Datuk') || nama.startsWith('Tengku') ? '' : female ? 'Bu' : 'Pak';
  const kota = pick(r, KOTA);
  const telp = `0761-${String(400000 + Math.floor(r() * 499999)).slice(0, 6)}`;
  const hp = `0812-${String(6000 + Math.floor(r() * 3999))}-${String(1000 + Math.floor(r() * 8999))}`;
  return {
    nama,
    panggilan: sapaan ? `${sapaan} ${nama.split(' ')[0]}` : nama,
    jk: female ? 'Perempuan' : 'Laki-laki',
    kota,
    alamat: `${pick(r, JALAN)} No. ${1 + Math.floor(r() * 220)}, ${kota}, Riau`,
    telp,
    hp,
    npwp: `0${Math.floor(r() * 9)}.${100 + Math.floor(r() * 899)}.${100 + Math.floor(r() * 899)}.${Math.floor(r() * 9)}-216.000`,
    kodepos: String(28111 + Math.floor(r() * 880)),
  };
}
export { PANGGIL };

// ---------- Generation ----------

const NUMERIC = ['price', 'number', 'percent'];
const CHOICE = ['choice', 'scale5'];

function walk(r, end, vol, step, n = 10) {
  const out = [end];
  for (let i = 1; i < n; i++) out.unshift(Math.max(step, roundTo(out[0] * (1 + (r() - 0.5) * 2 * vol), step)));
  return out.map(fix);
}
function choiceWalk(r, end, k, ordinal, n = 8) {
  if (!ordinal) return Array(n).fill(end);
  const out = [end];
  for (let i = 1; i < n; i++) {
    const move = r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0;
    out.unshift(Math.min(k - 1, Math.max(0, out[0] + move)));
  }
  return out;
}

const DEFAULT_HINTS = (d, prevLabel) => ({
  neutral:
    d.type === 'multi_choice'
      ? ['Ada lagi selain itu?', 'Boleh dijelaskan lebih lanjut?']
      : d.type === 'text'
        ? ['Boleh diulang supaya saya catat dengan benar?']
        : ['Boleh disebutkan angkanya?', 'Itu untuk periode yang mana?', 'Apa yang membuat Bapak/Ibu menilai begitu?'],
  avoid: [
    d.type === 'price'
      ? `Apakah harga ${lower(d.label)} masih sama dengan ${prevLabel}?`
      : d.type === 'text'
        ? 'Sama seperti yang lama, ya?'
        : `Jawabannya sama dengan ${prevLabel}, ya?`,
  ],
  note: d.hint ?? null,
});

/** Is the question asked, given the persona's answers so far (multi-choice ticks count too). */
function shownBy(def, key) {
  if (!def.showIf?.any?.length) return true;
  return def.showIf.any.some((c) => {
    const a = key[c.q];
    const picked = a?.choices ?? (a?.choice != null ? [a.choice] : []);
    return picked.some((v) => c.in.includes(v));
  });
}

/**
 * Builds one instrument and its personas.
 * spec: { survey_key, title, meta, questions: defs, personas: [{ key, name, profile, channel, difficulty, scenario,
 *   answers?: { [qKey]: Answer }, identity?: { [qKey]: string } }] }
 * scenario: { real: 0|1|2, eksp: 0|1|2 } directions (Naik/Tetap/Turun) used by `gen: 'real' | 'eksp'`.
 */
export function buildInstrument(spec) {
  const { survey_key: sk, meta, questions: defs } = spec;
  const keys = new Set();
  for (const d of defs) {
    if (keys.has(d.key)) throw new Error(`${sk}: kunci ganda ${d.key}`);
    keys.add(d.key);
    for (const c of d.showIf?.any ?? [])
      if (!keys.has(c.q)) throw new Error(`${sk}.${d.key}: skip logic menunjuk ${c.q} yang belum ada`);
  }
  const groups = [...new Set(defs.map((d) => d.group).filter(Boolean))];

  // Answer keys first (history is then built to end near the key, so values look like a real panel).
  const personas = spec.personas.map((p) => {
    const key = {};
    const sc = p.scenario ?? { real: 1, eksp: 1 };
    for (const d of defs) {
      if (!shownBy(d, key)) continue;
      const r = rng(`${sk}/${p.key}/${d.key}/key`);
      const given = p.answers?.[d.key];
      if (given !== undefined) {
        if (given !== null) key[d.key] = given;
        continue;
      }
      key[d.key] = answerFor(d, p, sc, r, key);
    }
    // Percent groups total 100: the last member present takes the remainder.
    for (const g of groups) {
      const members = defs.filter((d) => d.group === g && key[d.key]?.amount != null);
      if (!members.length) continue;
      const vals = fitTo100(members.map((d) => key[d.key].amount));
      members.forEach((d, i) => (key[d.key] = { ...key[d.key], amount: vals[i] }));
    }
    return { ...p, ans: key };
  });

  const questions = defs.map((d, i) => {
    const prior = {};
    for (const p of personas) {
      const r = rng(`${sk}/${p.key}/${d.key}/hist`);
      const a = p.ans[d.key];
      if (d.noHistory || !a || a.na) continue;
      if (NUMERIC.includes(d.type) && a.amount != null) {
        const step = d.validation.round ?? 1;
        const prevEnd =
          p.prev?.[d.key] ?? Math.max(d.type === 'percent' ? 0 : step, roundTo(a.amount / (1 + driftOf(p, d)), step));
        prior[p.key] = d.type === 'percent' ? [fix(prevEnd)] : walk(r, fix(prevEnd), d.validation.vol || 0.01, step);
      } else if (CHOICE.includes(d.type) && a.choice != null && d.panel !== false) {
        const end = p.prev?.[d.key] ?? Math.max(0, Math.min(d.options.length - 1, a.choice + (r() < 0.25 ? 1 : 0)));
        prior[p.key] = choiceWalk(r, end, d.options.length, d.validation.ordinal);
      }
    }
    return {
      ord: i + 1,
      key: d.key,
      label: d.label,
      text_verbatim: d.text,
      answer_type: d.type,
      unit_options: d.unit?.units ?? (d.type === 'percent' ? ['%'] : []),
      options: d.options ?? [],
      reference_period: ['price', 'number'].includes(d.type) && !d.noPeriod ? meta.current_label : null,
      prior_value: prior,
      probe_hints: d.hints ?? DEFAULT_HINTS(d, meta.prev_label),
      pitfalls: d.pitfalls ?? [],
      unit_rule: d.unit?.rule ?? {},
      percent_group: d.group ?? null,
      skip_logic: d.showIf ?? null,
      blank_allowed: !!d.blank,
      validation: d.validation,
      ...(d.composed ? { composed: true } : {}),
      ...(d.section ? { section: d.section } : {}),
    };
  });

  // Last period of a percent group totals 100 as well.
  for (const g of groups) {
    const members = questions.filter((q) => q.percent_group === g);
    for (const p of personas) {
      const hs = members.map((m) => m.prior_value[p.key]).filter((h) => h?.length);
      if (hs.length < 2) continue;
      const vals = fitTo100(hs.map((h) => h[h.length - 1]));
      hs.forEach((h, i) => (h[h.length - 1] = vals[i]));
    }
  }

  return {
    instrument: {
      survey_key: sk,
      title: spec.title,
      meta: { ...meta, groups: (meta.groups ?? []).filter((g) => groups.includes(g.id)) },
      questions,
    },
    personas: personas.map((p) => ({
      survey_key: sk,
      key: p.key,
      name: p.name,
      profile: p.profile,
      channel: p.channel ?? 'face_to_face',
      difficulty: p.difficulty ?? 2,
      behavior: { reserve: false, trainee: p.key === 'r1' },
      answer_key: p.ans,
      clarifications: p.clarifications ?? {
        default: 'Responden mengonfirmasi jawabannya berlaku untuk periode survei ini.',
      },
    })),
  };
}

/** Shares that total exactly 100: the last one takes the remainder; if the others already exceed it, scale them down. */
function fitTo100(xs) {
  let head = xs.slice(0, -1);
  const sum = head.reduce((a, b) => a + b, 0);
  if (sum > 95) head = head.map((v) => Math.floor((v * 90) / sum));
  return [...head.map(fix), fix(100 - head.reduce((a, b) => a + b, 0))];
}

/** Change from last period to now (as a fraction) for a persona and question; planned anomalies are larger. */
function driftOf(p, d) {
  const r = rng(`${p.key}/${d.key}/drift`);
  const dir = (p.scenario?.real ?? 1) === 0 ? 1 : (p.scenario?.real ?? 1) === 2 ? -1 : r() < 0.5 ? 1 : -1;
  const vol = d.validation.vol || 0.01;
  if (p.anomalies?.includes(d.key)) return dir * Math.max((d.validation.alert ?? 0.2) * 0.9, 0.08);
  return dir * vol * (0.2 + r() * 0.8);
}

function answerFor(d, p, sc, r, so) {
  const id = p.identity?.[d.key];
  if (d.type === 'text') return { text: id ?? d.sample?.(p, r) ?? '-' };
  if (CHOICE.includes(d.type)) {
    let c;
    if (typeof d.gen === 'number') c = d.gen;
    else if (d.gen === 'real' || d.gen === 'eksp') {
      c = sc[d.gen] ?? 1;
      // Not every item moves with the business as a whole.
      if (!d.strict && r() < 0.25) c = 1;
      if (d.reverse) c = 2 - c;
    } else if (typeof d.gen === 'function') c = d.gen(p, r, so);
    else {
      const usable = d.options.map((o, i) => i).filter((i) => !/^lain/i.test(d.options[i]));
      c = pick(r, usable);
    }
    const out = { choice: c };
    if (/^lain/i.test(d.options[c] ?? '')) out.text = d.otherText ?? 'Kondisi khusus perusahaan';
    return out;
  }
  if (d.type === 'multi_choice') {
    if (typeof d.gen === 'function') return { choices: [...new Set(d.gen(p, r, so))].sort((a, b) => a - b) };
    const usable = d.options.map((o, i) => i).filter((i) => !/^lain|^belum/i.test(d.options[i]));
    const n = 1 + Math.floor(r() * Math.min(2, usable.length));
    const set = new Set();
    while (set.size < n) set.add(pick(r, usable));
    return { choices: [...set].sort((a, b) => a - b) };
  }
  // Numeric: persona-specific level around the base, rounded to the question's step.
  const step = d.validation.round ?? 1;
  const spread = 1 + ((hash(`${p.key}/${d.key}/lvl`) % 41) - 20) / 100;
  const raw = typeof d.gen === 'function' ? d.gen(p, r, so) : d.base * spread;
  const amount = fix(
    d.type === 'percent'
      ? Math.min(d.validation.max ?? 100, Math.max(0, roundTo(raw, step)))
      : Math.max(typeof d.gen === 'function' ? 0 : step, roundTo(raw, step)),
  );
  return { amount, unit: d.unit?.rule?.std ?? d.unit?.units?.[0], period: null };
}
