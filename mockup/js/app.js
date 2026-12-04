(function () {
  'use strict';

  var SV = window.SF_SURVEYS, E = window.SF_ENGINE, U = SV.UNITS;
  var STORE = 'survey-floor-v3';
  var ROLES = ['Supervisor', 'Enumerator 1', 'Enumerator 2', 'Data entry', 'QC officer', 'Observer', 'Fasilitator'];
  var NONRES = ['Menolak diwawancara', 'Tidak ditemui', 'Usaha/rumah tutup', 'Pindah alamat'];
  var EVENT_CODE = 'SF0611', FAC_PIN = '0611';
  var QFLAGS = [['sinyal_buruk', 'Sinyal buruk'], ['terburu_buru', 'Terburu-buru'], ['istilah', 'Istilah disalahpahami'], ['menolak_sebagian', 'Menolak sebagian']];
  var QREASONS = [['unit', 'Satuan'], ['period', 'Periode'], ['outlier', 'Nilai tidak wajar'], ['missing', 'Data kosong'], ['definition', 'Definisi atau istilah'], ['other', 'Lainnya']];
  var FIND_STAGES = ['Wawancara', 'Pencatatan', 'Input data', 'QC', 'Sistem atau proses'];
  var FIND_TYPES = ['Satuan berubah', 'Nilai tertukar', 'Jawaban hilang', 'Nilai tidak wajar', 'Periode berubah', 'Format angka', 'Pilihan jawaban berubah', 'Lainnya'];
  var WITNESS = ['Teknik wawancara tidak mengarahkan', 'Konfirmasi "sama dengan periode kapan"', 'Pemahaman responden atas pertanyaan', 'Jumlah sampel sesuai', 'Satuan sesuai TOR', 'Data panel konsisten', 'Update database responden', 'Rapport dengan responden'];
  var PHASES = [
    ['setup', 'Setup event', 'Peserta bergabung. Semua tahap terkunci.'],
    ['preparation', 'Sesi 1 · Persiapan', 'Rencana lapangan dibuka untuk supervisor dan tim.'],
    ['interview', 'Sesi 2 · Wawancara', 'Enumerator mulai mewawancarai responden.'],
    ['qc', 'Sesi 3 · Input, QC, keputusan', 'Input data, QC, dan kartu inject dibuka.'],
    ['audit', 'Audit data', 'Linimasa data dibuka. Tim mengirim temuan sebelum Anda menekan Ungkap.'],
    ['closed', 'Selesai', 'Semua isian dikunci, skor final.']
  ];
  var STAGE_PHASE = { rencana: 'preparation', kumpul: 'interview', entri: 'qc', qc: 'qc', keputusan: 'qc', laporan: 'audit', observasi: 'interview' };
  var view = document.getElementById('view');

  // ---------- Teams (dummy, SPEC 1: 14 tim, 3 klaster) ----------

  var CLUSTERS = { pasar_harga: 'Pasar dan Harga', usaha_konsumen: 'Pelaku Usaha dan Konsumen', properti: 'Properti' };
  var FIRST = ['Andi', 'Bunga', 'Cahyo', 'Dewi', 'Eko', 'Fitri', 'Gilang', 'Hana', 'Irfan', 'Joko', 'Kartika', 'Lukman', 'Maya', 'Nanda', 'Oki', 'Putri', 'Rizal', 'Sari', 'Taufik', 'Umi', 'Vina', 'Wahyu', 'Yuni', 'Zaki', 'Agus', 'Bella', 'Citra', 'Dimas', 'Elsa', 'Fajar', 'Gita', 'Hendra', 'Indah', 'Jefri', 'Kiki'];
  var TEAMS = [
    ['PSR1KQ', 'pasar_harga', 'pihps-trad'], ['PSR2MD', 'pasar_harga', 'pihps-pb'], ['PSR3TW', 'pasar_harga', 'pihps-pasokan'], ['PSR4BX', 'pasar_harga', 'sph'], ['PSR5HN', 'pasar_harga', 'sph'],
    ['UKN6RA', 'usaha_konsumen', 'spe'], ['UKN7FZ', 'usaha_konsumen', 'sk'], ['UKN8LC', 'usaha_konsumen', 'skdu'], ['UKN9JP', 'usaha_konsumen', 'spe'], ['UKN0VE', 'usaha_konsumen', 'sk'],
    ['PRP1SG', 'properti', 'shpr-primer'], ['PRP2DY', 'properti', 'shpr-sekunder'], ['PRP3WU', 'properti', 'ppkom'], ['PRP4QM', 'properti', 'shpr-primer']
  ].map(function (t, i) {
    var roles = ['Supervisor', 'Enumerator 1', 'Enumerator 2', 'Data entry', 'QC officer'];
    return {
      code: t[0], cluster: t[1], survey: t[2], name: 'Tim ' + (i + 1),
      members: roles.map(function (r, j) {
        var n = i * 5 + j;
        return { name: FIRST[n % FIRST.length] + ' ' + String.fromCharCode(65 + (n * 7) % 26) + '.', mitra: 'Mitra ' + String.fromCharCode(65 + (i + j) % 6), role: r };
      })
    };
  });
  function teamOf(code) { return TEAMS.filter(function (t) { return t.code === code; })[0]; }

  // ---------- State ----------

  function blank() { return { mode: 'simulasi', role: 'Enumerator 1', key: null, session: null, surveys: {} }; }

  function load() {
    try {
      var raw = localStorage.getItem(STORE);
      if (raw) { var s = JSON.parse(raw); if (s && s.surveys) return s; }
    } catch (e) { /* storage unavailable: start fresh */ }
    return blank();
  }

  var state = load();

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { toast('Data tidak bisa disimpan di perangkat ini'); }
  }

  function S() { return state.surveys[state.key]; }
  function svy() { return S() ? SV.byId(S().sid) : null; }
  function sim() { return state.mode === 'simulasi'; }
  function itemOf(s, id) { return s.items.filter(function (x) { return x.id === id; })[0]; }
  function respOf(rid) { return svy().respondents.filter(function (r) { return r.id === rid; })[0]; }
  function clone(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }
  function now() { return Date.now(); }
  function low(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function phaseIdx(p) { return PHASES.map(function (x) { return x[0]; }).indexOf(p); }
  function isOpen(stage) {
    if (!sim() || !STAGE_PHASE[stage]) return true;
    return phaseIdx(S().phase) >= phaseIdx(STAGE_PHASE[stage]);
  }

  function injections(s) {
    var t = s.inject, L = [], lab = function (id) { return low(itemOf(s, id).label); };
    if (t.drop) L.push({ id: 'drop', point: 'enum-de', where: 'Enumerator ke data entry', type: 'drop_value', label: 'Jawaban ' + lab(t.drop) + ' hilang', def: false });
    if (t.unit) {
      var it = itemOf(s, t.unit);
      L.push({ id: 'unit', point: 'de-qc', where: 'Data entry ke QC', type: 'unit_swap', label: 'Satuan ' + lab(t.unit) + ' berubah (' + U[it.units[0]].label + ' ↔ ' + U[it.units[1]].label + ')', def: true });
    } else if (t.format) {
      L.push({ id: 'format', point: 'de-qc', where: 'Data entry ke QC', type: 'format_scale', label: 'Nilai ' + lab(t.format) + ' berubah dari juta rupiah ke rupiah penuh', def: true });
    } else if (t.shift) {
      L.push({ id: 'outlier', point: 'de-qc', where: 'Data entry ke QC', type: 'outlier', label: 'Nilai ' + lab(t.shift) + ' naik 3,2× tanpa penjelasan', def: true });
    }
    if (t.swap) L.push({ id: 'swap', point: 'de-qc', where: 'Data entry ke QC', type: 'value_swap', label: 'Nilai ' + lab(t.swap[0]) + ' dan ' + lab(t.swap[1]) + ' tertukar', def: true });
    if (t.period) L.push({ id: 'period', point: 'qc-sup', where: 'QC ke supervisor', type: 'period_shift', label: 'Periode ' + lab(t.period) + ' berubah ke ' + s.prevLabel, def: false });
    else if (t.flip) L.push({ id: 'flip', point: 'qc-sup', where: 'QC ke supervisor', type: 'direction_flip', label: 'Arah jawaban ' + lab(t.flip) + ' dibalik', def: false });
    return L;
  }

  function initSurvey(s) {
    var st = {
      sid: s.id, phase: 'interview', revealed: false,
      plan: { tujuan: s.tujuan, wilayah: '', confirmed: false, assign: {}, risksOther: '' },
      checks: {}, resp: {}, rec: {}, key: {}, de: null, qc: null, fin: null,
      flow: { enum: false, de: false, qc: false },
      qcs: {}, log: [], issues: [], inj: {}, rootCause: '', findings: [], findingsSent: false,
      commit: {}, commitRating: null, obs: {}, activity: [], ui: { qi: {} }
    };
    var t0 = now() - 3 * 3600e3;
    s.respondents.forEach(function (r, i) {
      st.plan.assign[r.id] = r.id === 'r1' ? 'Enumerator 1' : 'Enumerator 2';
      st.resp[r.id] = { status: 'belum', active: !r.reserve, flags: [] };
      if (r.id === 'r1' || r.reserve) return;
      // Other respondents were already interviewed by Enumerator 2 and serve as peers.
      var row = {};
      s.items.forEach(function (it) {
        var a = SV.peerAnswer(s, r.id, it);
        if (a == null) return;
        row[it.id] = Array.isArray(a) ? { v: a[0], u: a[1] } : { v: a };
        if (it.type === 'price' || it.type === 'number') row[it.id].per = s.qPeriod;
      });
      st.rec[r.id] = row;
      st.key[r.id] = clone(row);
      st.resp[r.id] = { status: 'selesai', active: true, flags: [], evidence: r.channel !== 'face_to_face', startedAt: t0 + i * 1800e3, finishedAt: t0 + i * 1800e3 + 24 * 60e3 };
      Object.keys(row).forEach(function (id) {
        st.log.push({ t: st.resp[r.id].finishedAt, who: 'Enumerator 2', rid: r.id, item: id, act: 'catat', from: null, to: clone(row[id]), note: '', sys: false });
      });
    });
    // Answer key for the trainee respondent is the scripted persona answer.
    st.key.r1 = {};
    Object.keys(s.scenario).forEach(function (id) {
      var v = s.scenario[id], it = itemOf(s, id);
      st.key.r1[id] = Array.isArray(v) ? { v: v[0], u: v[1] } : { v: v, u: it.units ? it.units[0] : undefined };
    });
    // Enumerator 2 already probed anomalies in their interviews.
    var peerCtx = { survey: s, data: st.rec, active: function (rid) { return st.resp[rid].active && st.resp[rid].status !== 'nonres'; } };
    Object.keys(st.rec).forEach(function (rid) { explain(s, st.rec[rid], E.checkRespondent(peerCtx, rid)); });
    injections(s).forEach(function (j) { st.inj[j.id] = j.def; });
    st.activity = [[s.name, 'disiapkan untuk periode ' + s.period, now()]];
    return st;
  }

  // Fill probing results the way a careful enumerator would (used for peers and the demo).
  function explain(s, row, issues) {
    s.items.forEach(function (it) {
      var r = row[it.id];
      if (!r) return;
      if (E.needsReason(issues[it.id]) && !r.reason) r.reason = s.reasons[0];
      if (E.needsConfirm(it, issues[it.id]) && !r.conf) r.conf = { diskon: 'Tidak', bonus: 'Tidak', ukuran: 'Ya' };
      if (E.needsSame(issues[it.id]) && !r.sameAs) r.sameAs = s.prevLabel;
    });
  }

  function act(subject, text) {
    var st = S();
    st.activity.unshift([subject, text, now()]);
    st.activity = st.activity.slice(0, 30);
  }

  function logCell(rid, itemId, kind, from, to, note, sys) {
    S().log.push({ t: now(), who: sys ? 'Sistem' : state.role, rid: rid, item: itemId, act: kind, from: clone(from), to: clone(to), note: note || '', sys: !!sys });
  }

  function isActive(rid) {
    var r = S().resp[rid];
    return r && r.active && r.status !== 'nonres';
  }

  function ctx(data) { return { survey: svy(), data: data || {}, active: isActive }; }
  function activeResp() { return svy().respondents.filter(function (r) { return S().resp[r.id].active; }); }

  function trainee() {
    var st = S();
    if (st.resp.r1.active && st.resp.r1.status !== 'nonres') return 'r1';
    var rep = svy().respondents.filter(function (r) { return st.resp[r.id].replaces === 'r1' && st.resp[r.id].active; })[0];
    return rep ? rep.id : null;
  }

  // ---------- Formatting helpers ----------

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function parseNum(raw) {
    var s = String(raw).trim().replace(/\s|Rp/gi, '');
    if (s === '') return '';
    if (s.indexOf(',') !== -1) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = Number(s);
    return isNaN(n) ? String(raw) : n;
  }

  function numInput(v) { return v === '' || v == null ? '' : typeof v === 'number' ? E.nf(v, 2) : String(v); }
  function time(t) { return t ? new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : ''; }
  function mins(a, b) { return Math.max(0, Math.round((b - a) / 60000)); }
  function pill(cls, text) { return '<span class="pill ' + cls + '">' + esc(text) + '</span>'; }
  function fmtRec(it, rec) {
    var t = E.fmtRec(it, rec);
    if (rec && !rec.na && rec.per && (it.type === 'price' || it.type === 'number')) t += ', ' + rec.per;
    return t;
  }

  var LEVEL = { error: ['bad', 'Kemungkinan salah'], alert: ['warn', 'Anomali besar'], warn: ['warn', 'Anomali'], info: ['ok', 'Info'], missing: ['wait', 'Belum diisi'] };

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  var ICON = {
    home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>',
    plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    talk: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    keys: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>',
    check: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    out: '<path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/>'
  };

  function icon(name) {
    return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[name] + '</svg>';
  }

  function spark(values, current) {
    var all = values.concat(current == null ? [] : [current]).filter(function (v) { return v != null && !isNaN(v); });
    if (all.length < 2) return '';
    var w = 120, h = 30, min = Math.min.apply(null, all), max = Math.max.apply(null, all), span = max - min || 1;
    var x = function (i) { return (i / (all.length - 1)) * (w - 6) + 3; };
    var y = function (v) { return h - 4 - ((v - min) / span) * (h - 8); };
    var pts = values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var last = all.length - 1;
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" aria-hidden="true">' +
      '<polyline points="' + pts + '" fill="none" stroke="#9aa7c2" stroke-width="1.6"/>' +
      (current != null ? '<line x1="' + x(last - 1).toFixed(1) + '" y1="' + y(values[values.length - 1]).toFixed(1) + '" x2="' + x(last).toFixed(1) + '" y2="' + y(current).toFixed(1) + '" stroke="#c2410c" stroke-width="1.6" stroke-dasharray="3 2"/>' +
        '<circle cx="' + x(last).toFixed(1) + '" cy="' + y(current).toFixed(1) + '" r="3" fill="#c2410c"/>' : '') + '</svg>';
  }

  // ---------- Stages ----------

  function stages() {
    var L = [
      { key: 'beranda', label: 'Beranda tim', icon: 'home' },
      { key: 'rencana', label: 'Rencana lapangan', icon: 'plan', session: 'Sesi 1 · Persiapan' },
      { key: 'kumpul', label: 'Wawancara dan pencatatan', icon: 'talk', session: 'Sesi 2 · Pengumpulan data' }
    ];
    if (sim()) L.push({ key: 'entri', label: 'Input data', icon: 'keys', session: 'Sesi 3 · Entri data' });
    L.push({ key: 'qc', label: 'Quality control', icon: 'check', session: 'Sesi 3 · QC' });
    L.push({ key: 'keputusan', label: 'Keputusan lapangan', icon: 'flag', session: 'Sesi 3 · Problem solving' });
    L.push({ key: 'laporan', label: 'Audit data dan laporan', icon: 'chart', session: 'Sesi 3 · Audit data' });
    return L;
  }

  var DESC = {
    rencana: 'Tujuan, daftar responden, pembagian tugas, bekal data historis.',
    kumpul: 'Satu pertanyaan per layar, dengan pengecekan anomali dan laci probing.',
    entri: 'Data entry meninjau catatan enumerator dan meneruskan ke QC.',
    qc: 'Cek otomatis, setujui, tandai, atau kirim query ke enumerator.',
    keputusan: 'Kartu inject dari fasilitator dan non-respons.',
    laporan: 'Linimasa data, temuan tim, pengungkapan, dan komitmen.'
  };

  function status(key) {
    var st = S();
    if (!isOpen(key)) return 'locked';
    switch (key) {
      case 'rencana': return st.plan.confirmed ? 'done' : 'run';
      case 'kumpul': return st.flow.enum ? 'done' : 'run';
      case 'entri': return st.flow.de ? 'done' : st.flow.enum ? 'run' : 'wait';
      case 'qc': return st.flow.qc ? 'done' : (st.flow.de ? 'run' : 'wait');
      case 'keputusan':
        if (!st.issues.length) return 'wait';
        return st.issues.every(function (i) { return i.done; }) ? 'done' : 'run';
      case 'laporan': return st.revealed && Object.keys(st.commit).length ? 'done' : 'run';
    }
    return 'wait';
  }

  var STATUS = { done: ['ok', 'Selesai'], run: ['run', 'Berjalan'], wait: ['wait', 'Menunggu'], locked: ['wait', 'Terkunci'] };

  // ---------- Shell ----------

  function primaryTabs() {
    var r = state.role, t = [['beranda', 'Beranda', 'home']];
    if (r === 'Supervisor') t.push(['rencana', 'Rencana', 'plan'], ['keputusan', 'Keputusan', 'flag']);
    else if (/^Enumerator/.test(r)) t.push(['kumpul', 'Wawancara', 'talk']);
    else if (r === 'Data entry') t.push(['entri', 'Input', 'keys']);
    else if (r === 'QC officer') t.push(['qc', 'QC', 'check']);
    else if (r === 'Observer') t.push(['observasi', 'Observasi', 'eye']);
    else if (r === 'Fasilitator') t.push(['fasilitator', 'Panel', 'sliders'], ['skor', 'Skor', 'trophy']);
    if (r !== 'Fasilitator' || t.length < 4) t.push(['laporan', 'Audit', 'chart']);
    return t.slice(0, 4);
  }

  function renderShell(route) {
    var s = svy(), team = state.session && state.session.team ? teamOf(state.session.team) : null;
    document.getElementById('title').textContent = s ? (team ? team.name + ' · ' : '') + s.name : 'Survey Floor';
    document.getElementById('subtitle').textContent = s ? (state.session && state.session.name ? state.session.name + ' · ' : '') + s.freq + ' · ' + s.period : 'Capacity Building Surveyor · KPw BI DKI Jakarta';
    var chip = document.getElementById('mode-chip');
    chip.textContent = !s ? '' : sim() ? PHASES[phaseIdx(S().phase)][1].replace(/^Sesi \d · /, '') : 'Lapangan';
    chip.className = 'mode-chip ' + (sim() ? 'sim' : 'field');
    chip.hidden = !s;
    var roleSel = document.getElementById('role');
    roleSel.innerHTML = ROLES.filter(function (r) { return sim() || (r !== 'Fasilitator' && r !== 'Observer'); }).map(function (r) {
      return '<option' + (r === state.role ? ' selected' : '') + '>' + r + '</option>';
    }).join('');
    roleSel.parentNode.hidden = !s;

    var base = route.split('/')[0];
    var side = document.getElementById('sidebar'), bottom = document.getElementById('bottombar');
    if (!s || base === 'join' || base === 'pilih') { side.innerHTML = ''; bottom.innerHTML = ''; document.body.classList.add('no-survey'); return; }
    document.body.classList.remove('no-survey');

    var list = stages().map(function (g, i) {
      var cur = g.key === base, locked = !isOpen(g.key);
      return '<li><a class="step' + (cur ? ' current' : '') + (locked ? ' locked' : '') + '" href="#' + g.key + '"' + (cur ? ' aria-current="page"' : '') +
        '><span class="num">' + (i + 1) + '</span><span>' + esc(g.label) + (locked ? ' <span class="sr">(terkunci)</span>' : '') + '</span></a></li>';
    }).join('');
    var staff = sim() ? [['observasi', 'Observasi', 'eye'], ['fasilitator', 'Panel fasilitator', 'sliders'], ['skor', 'Skor tim', 'trophy']] : [];
    side.innerHTML = '<span class="eyebrow">TAHAP SURVEI</span><ul>' + list + '</ul>' +
      (staff.length ? '<span class="eyebrow">STAF</span>' + staff.map(function (o) {
        return '<a class="step' + (base === o[0] ? ' current' : '') + '" href="#' + o[0] + '">' + icon(o[2]) + '<span>' + o[1] + '</span></a>';
      }).join('') : '') +
      '<div class="side-foot"><a href="#pilih" class="link">' + icon('grid') + 'Mode demo: semua survei</a>' +
      '<button type="button" class="link" data-act="logout">' + icon('out') + 'Keluar</button></div>';

    bottom.innerHTML = primaryTabs().map(function (t) {
      var cur = t[0] === base;
      return '<a href="#' + t[0] + '" class="tab' + (cur ? ' current' : '') + '"' + (cur ? ' aria-current="page"' : '') + '>' + icon(t[2]) + '<span>' + t[1] + '</span></a>';
    }).join('') + '<button type="button" class="tab" data-act="sheet-open" aria-haspopup="dialog">' + icon('menu') + '<span>Menu</span></button>';

    var tabs = primaryTabs().map(function (t) { return t[0]; });
    var others = stages().filter(function (g) { return tabs.indexOf(g.key) === -1; }).map(function (g) { return [g.key, g.label, g.icon]; }).concat(staff.filter(function (o) { return tabs.indexOf(o[0]) === -1; }));
    others.push(['pilih', 'Mode demo: semua survei', 'grid']);
    document.getElementById('sheet-links').innerHTML = others.map(function (o) {
      return '<a href="#' + o[0] + '" class="sheet-link">' + icon(o[2]) + esc(o[1]) + (isOpen(o[0]) ? '' : ' · terkunci') + '</a>';
    }).join('') + '<button type="button" class="sheet-link" data-act="logout">' + icon('out') + 'Keluar</button>';
  }

  var footnote = function () {
    return '<p class="note">Prototipe alat peraga. Instrumen, responden, dan angka hanya data dummy.</p>';
  };

  // Which demo stage fills a locked screen with sample data.
  var DEMO_FOR = { rencana: 'interview', kumpul: 'interview', observasi: 'qc', entri: 'entri', qc: 'qc', keputusan: 'qc', laporan: 'reveal' };

  function lockedScreen(title, stage) {
    var p = PHASES[phaseIdx(STAGE_PHASE[stage])];
    return '<section class="col"><div><h1>' + esc(title) + '</h1></div><div class="locked-box"><span class="card-title">Terkunci</span>' +
      '<span class="small">Tahap ini dibuka fasilitator pada fase <b>' + esc(p[1]) + '</b>. Fase sekarang: ' + esc(PHASES[phaseIdx(S().phase)][1]) + '.</span>' +
      '<button type="button" class="btn outline" data-act="demo" data-id="' + DEMO_FOR[stage] + '" data-dest="#' + stage + '">Lihat contoh tahap ini (data dummy)</button></div></section>';
  }

  // ---------- Screen: join ----------

  function screenJoin() {
    var j = state.joinDraft || {}, team = j.team ? teamOf(j.team) : null;
    var members = team ? team.members.map(function (m, i) {
      return '<label class="member"><input type="radio" name="member" value="' + i + '" data-join="member"' + (j.member === i ? ' checked' : '') + '><span><b>' + esc(m.name) + '</b><span class="small"> · ' + esc(m.mitra) + '</span></span>' + pill('soft', m.role) + '</label>';
    }).join('') : '';
    return '<div class="stack narrow">' +
      '<div class="join-hero"><span class="logo big">SF</span><h1>Survey Floor</h1><p class="lead">Simulasi survei Capacity Building Surveyor · KPw BI DKI Jakarta · 6 November 2026</p></div>' +
      '<div class="card"><div class="field"><label for="j-event">1. Kode event</label><input type="text" id="j-event" data-join="event" autocomplete="off" autocapitalize="characters" value="' + esc(j.event || '') + '" placeholder="Contoh: ' + EVENT_CODE + '"></div>' +
      '<div class="field"><label for="j-team">2. Kode tim (6 karakter)</label><input type="text" id="j-team" data-join="teamcode" autocomplete="off" autocapitalize="characters" maxlength="6" value="' + esc(j.teamInput || '') + '" placeholder="Dari kartu tim">' +
      '<span class="small">Kode demo: ' + TEAMS.slice(0, 3).concat([TEAMS[6], TEAMS[10]]).map(function (t) { return '<button type="button" class="chip" data-act="fill-team" data-id="' + t.code + '">' + t.code + '</button>'; }).join(' ') + '</span></div>' +
      (team ? '<div class="field"><span class="label">3. Pilih nama Anda · ' + esc(team.name) + ', klaster ' + esc(CLUSTERS[team.cluster]) + ', ' + esc(SV.byId(team.survey).name) + '</span><div class="members" role="radiogroup">' + members + '</div></div>' : '') +
      '<button type="button" class="btn" data-act="join"' + (team && j.member != null ? '' : ' disabled') + '>Masuk</button></div>' +
      '<details class="card note-d"><summary>Masuk sebagai fasilitator atau observer</summary><div class="field"><label for="j-pin">PIN event</label><input type="text" inputmode="numeric" id="j-pin" data-join="pin" autocomplete="off" value="' + esc(j.pin || '') + '"><span class="small">PIN demo: ' + FAC_PIN + '</span></div>' +
      '<div class="field"><label for="j-fteam">Tim yang dipantau</label><select id="j-fteam" data-join="fteam">' + TEAMS.map(function (t) { return '<option value="' + t.code + '"' + (j.fteam === t.code ? ' selected' : '') + '>' + t.name + ' · ' + esc(SV.byId(t.survey).name) + '</option>'; }).join('') + '</select></div>' +
      '<div class="btns"><button type="button" class="btn outline grow" data-act="join-staff" data-id="Fasilitator">Masuk sebagai fasilitator</button><button type="button" class="btn outline grow" data-act="join-staff" data-id="Observer">Masuk sebagai observer</button></div></details>' +
      '<a href="#pilih" class="link center">' + icon('grid') + 'Mode demo: jelajahi semua survei tanpa kode</a>' + footnote() + '</div>';
  }

  // ---------- Screen: pilih survei (demo) ----------

  function screenPilih() {
    var groups = [];
    SV.list.forEach(function (s) { if (groups.indexOf(s.group) === -1) groups.push(s.group); });
    var GROUP = {
      PIHPS: 'Pusat Informasi Harga Pangan Strategis', SPH: 'Survei Pemantauan Harga', SPE: 'Survei Penjualan Eceran',
      SK: 'Survei Konsumen', SKDU: 'Survei Kegiatan Dunia Usaha', SHPR: 'Survei Harga Properti Residensial', PPKom: 'Perkembangan Properti Komersial'
    };
    var cards = groups.map(function (g) {
      return '<section class="pick-group"><h2>' + esc(g) + ' <span>' + esc(GROUP[g]) + '</span></h2><div class="pick-grid">' +
        SV.list.filter(function (s) { return s.group === g; }).map(function (s) {
          var st = state.surveys['demo-' + s.id];
          return '<button type="button" class="card pick" data-act="pick" data-id="' + s.id + '">' +
            '<span class="row"><span class="stage-name">' + esc(s.name) + '</span>' + pill('soft', s.freq) + '</span>' +
            '<span class="small">' + esc(s.respType) + ' · ' + s.items.length + ' pertanyaan</span>' +
            '<span class="small">' + esc(s.period) + '</span>' + (st ? pill('ok', 'Lanjutkan') : '') + '</button>';
        }).join('') + '</div></section>';
    }).join('');
    return '<div class="stack wide">' +
      '<a href="#join" class="back">' + icon('back') + 'Kembali ke layar masuk</a>' +
      '<div><h1>Mode demo: semua survei</h1><p class="lead">Jelajahi instrumen dan aturan validasi setiap survei tanpa kode tim. Peran bisa diganti dari header.</p></div>' +
      '<div class="card setup"><div class="field"><span class="label" id="mode-l">Mode penggunaan</span><div class="seg" role="group" aria-labelledby="mode-l">' +
      '<button type="button" data-act="mode" data-id="simulasi" aria-pressed="' + sim() + '">Simulasi pelatihan</button>' +
      '<button type="button" data-act="mode" data-id="lapangan" aria-pressed="' + !sim() + '">Pengambilan data lapangan</button></div>' +
      '<span class="small">' + (sim() ? 'Dengan fase dari fasilitator, injeksi kesalahan, audit, dan skor.' : 'Tanpa fase dan injeksi. Usulan pengembangan setelah pelatihan.') + '</span></div></div>' +
      cards + footnote() + '</div>';
  }

  // ---------- Screen: beranda ----------

  function counts() {
    var st = S(), s = svy(), anomalies = 0, data = st.qc || st.rec;
    activeResp().forEach(function (r) {
      if (!data[r.id]) return;
      var iss = E.checkRespondent(ctx(data), r.id);
      s.items.forEach(function (it) { if (E.needsReason(iss[it.id])) anomalies++; });
    });
    var queries = Object.keys(st.qcs).filter(function (k) { return st.qcs[k].st === 'query'; }).length;
    var act = activeResp();
    return {
      done: act.filter(function (r) { return st.resp[r.id].status === 'selesai'; }).length, total: act.length, anomalies: anomalies, queries: queries,
      issues: st.issues.filter(function (i) { return !i.done; }).length
    };
  }

  function kpi(v, label) { return '<div class="kpi"><span class="kpi-v">' + esc(v) + '</span><span class="kpi-l">' + esc(label) + '</span></div>'; }

  function screenBeranda() {
    var s = svy(), st = S(), c = counts(), team = state.session && state.session.team ? teamOf(state.session.team) : null;
    var cards = stages().slice(1).map(function (g) {
      var stt = status(g.key), p = STATUS[stt];
      return '<a class="card stage' + (stt === 'run' ? ' current' : '') + (stt === 'locked' ? ' locked' : '') + '" href="#' + g.key + '">' +
        '<span class="small eyebrow-sm">' + esc(g.session) + '</span><span class="stage-name">' + esc(g.label) + '</span>' +
        '<span class="small">' + esc(DESC[g.key]) + '</span>' + pill(p[0], p[1]) + '</a>';
    }).join('');
    var acts = st.activity.slice(0, 6).map(function (a) {
      return '<div class="activity"><b>' + esc(a[0]) + '</b> ' + esc(a[1]) + '<span class="when"> · ' + time(a[2]) + '</span></div>';
    }).join('');
    var members = team ? team.members.map(function (m) {
      return '<div class="kv"><span>' + esc(m.name) + (state.session.name === m.name ? ' (Anda)' : '') + '<span class="small"> · ' + esc(m.mitra) + '</span></span><span>' + esc(m.role) + '</span></div>';
    }).join('') : [['Supervisor', 'Arahan dan keputusan'], ['Enumerator 1 dan 2', 'Wawancara'], ['Data entry', 'Input dan serah terima'], ['QC officer', 'Pemeriksaan dan query']].map(function (t) {
      return '<div class="kv"><span>' + t[0] + '</span><span>' + t[1] + '</span></div>';
    }).join('');
    var phase = sim() ? '<div class="card phase-card"><span class="small">Fase dari fasilitator</span><span class="stage-name">' + esc(PHASES[phaseIdx(st.phase)][1]) + '</span><span class="small">' + esc(PHASES[phaseIdx(st.phase)][2]) + '</span></div>' : '';
    return '<section class="col">' +
      '<div><h1>Beranda Tim</h1><p class="lead">' + (team ? esc(team.name) + ' · klaster ' + esc(CLUSTERS[team.cluster]) + ' · ' : '') + esc(s.name) + ' · ' + esc(s.period) + '</p></div>' + phase +
      '<div class="kpis">' + kpi(c.done + '/' + c.total, 'Responden selesai') + kpi(c.anomalies, 'Anomali terdeteksi') + kpi(c.queries, 'Query terbuka') + kpi(c.issues, 'Kendala terbuka') + '</div>' +
      '<div class="grid3">' + cards + '</div></section>' +
      '<aside class="aside w320"><div class="card"><span class="card-sub">Anggota tim</span>' + members +
      '<span class="small">Anda masuk sebagai <b>' + esc(state.role) + '</b>.</span></div>' +
      '<div class="card"><span class="card-sub">Aktivitas terakhir</span>' + acts + '</div>' + footnote() + '</aside>';
  }

  // ---------- Screen: rencana ----------

  function screenRencana() {
    if (!isOpen('rencana')) return lockedScreen('Rencana Lapangan', 'rencana');
    var s = svy(), st = S(), p = st.plan;
    var checklist = SV.BASE_CHECKLIST.concat(s.checklist || []), roles = [];
    checklist.forEach(function (c) { if (roles.indexOf(c[0]) === -1) roles.push(c[0]); });
    var checks = roles.map(function (role) {
      return '<span class="role-label">' + esc(role) + '</span>' + checklist.map(function (c, i) {
        if (c[0] !== role) return '';
        return '<label class="check"><input type="checkbox" data-check="c' + i + '"' + (st.checks['c' + i] ? ' checked' : '') + '>' + esc(c[1]) + '</label>';
      }).join('');
    }).join('');
    var resp = s.respondents.map(function (r) {
      if (!st.resp[r.id].active) return '';
      return '<div class="resp-row"><div><b>' + esc(r.name) + '</b><span class="small"> · ' + esc(r.place) + ' · ' + esc(SV.CHANNEL[r.channel]) + '</span></div>' +
        '<label class="sr" for="as-' + r.id + '">Enumerator untuk ' + esc(r.name) + '</label>' +
        '<select id="as-' + r.id + '" data-assign="' + r.id + '"' + (p.confirmed ? ' disabled' : '') + '>' +
        ['Enumerator 1', 'Enumerator 2'].map(function (e) { return '<option' + (p.assign[r.id] === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></div>';
    }).join('');
    var risks = s.risks.map(function (r, i) {
      return '<label class="chip-check"><input type="checkbox" data-check="risk' + i + '"' + (st.checks['risk' + i] ? ' checked' : '') + '><span>' + esc(r) + '</span></label>';
    }).join('');
    var bekal = s.items.filter(function (it) { return it.type !== 'text'; }).map(function (it) {
      var prevs = [], all = [];
      s.respondents.forEach(function (r) {
        if (r.reserve) return;
        var h = SV.history(s, r.id, it);
        prevs.push(h[h.length - 1]);
        all = all.concat(h.slice(-4));
      });
      if (it.type === 'choice') {
        var cnt = it.options.map(function (_, i) { return prevs.filter(function (v) { return v === i; }).length; });
        return '<tr><td>' + esc(it.label) + '</td><td>' + esc(it.options[cnt.indexOf(Math.max.apply(null, cnt))]) + '</td><td class="muted">jawaban terbanyak</td></tr>';
      }
      return '<tr><td>' + esc(it.label) + '</td><td>' + E.fmt(it, E.median(prevs)) + '</td><td class="muted">' + E.fmt(it, Math.min.apply(null, all)) + ' – ' + E.fmt(it, Math.max.apply(null, all)) + '</td></tr>';
    }).join('');
    return '<section class="col">' +
      '<div><h1>Rencana Lapangan</h1><p class="lead">Sesi 1 · Persiapan. Setelah dikonfirmasi, rencana menjadi acuan di Sesi 3.</p></div>' +
      '<div class="card"><div class="row"><span class="card-title">Misi survei</span>' + pill('ok', s.group + ' · ' + s.freq.toLowerCase()) + '</div>' +
      '<div class="field"><label for="tujuan">Tujuan survei</label><textarea id="tujuan" rows="3" data-plan="tujuan"' + (p.confirmed ? ' disabled' : '') + '>' + esc(p.tujuan) + '</textarea></div>' +
      '<div class="grid2"><div class="field"><span class="label">Instrumen dan periode</span><span class="static">' + esc(s.name) + ' · ' + esc(s.period) + '</span></div>' +
      '<div class="field"><label for="wilayah">Wilayah tugas</label><input type="text" id="wilayah" data-plan="wilayah" value="' + esc(p.wilayah) + '" placeholder="Contoh: Jakarta Timur"></div></div></div>' +
      '<div class="card"><div class="row"><span class="card-title">Responden simulasi dan pembagian tugas</span>' + pill('soft', activeResp().length + ' responden') + '</div>' + resp + '</div>' +
      '<div class="card"><span class="card-title">Antisipasi risiko</span><div class="pills">' + risks + '</div>' +
      '<div class="field"><label for="risk-o">Risiko lain</label><input type="text" id="risk-o" data-plan="risksOther" value="' + esc(p.risksOther) + '" placeholder="Tulis risiko lain yang mungkin terjadi"></div></div>' +
      '<div class="card"><div class="row"><span class="card-title">Bekal lapangan: data ' + esc(s.prevLabel) + '</span>' + pill('soft', 'Jangan dibacakan ke responden') + '</div>' +
      '<div class="table-wrap"><table class="compact"><thead><tr><th>Pertanyaan</th><th>Median ' + esc(s.prevLabel) + '</th><th>Rentang 4 periode</th></tr></thead><tbody>' + bekal + '</tbody></table></div></div>' +
      '</section>' +
      '<aside class="aside w360"><div class="card"><span class="card-title">Checklist pencegahan per peran</span>' + checks + '</div>' +
      '<div class="btns"><button type="button" class="btn outline grow" data-act="plan-draft">Simpan draf</button>' +
      '<button type="button" class="btn grow" data-act="plan-confirm"' + (p.confirmed ? ' disabled' : '') + '>' + (p.confirmed ? 'Rencana terkonfirmasi' : 'Konfirmasi rencana') + '</button></div>' +
      footnote() + '</aside>';
  }

  // ---------- Screen: kumpul (respondent list) ----------

  function respProgress(rid) {
    var s = svy(), row = S().rec[rid] || {}, req = s.items.filter(function (it) { return it.required; });
    return [req.filter(function (it) { return !E.isEmpty(row[it.id]); }).length, req.length];
  }

  function difficulty(n) { return '<span class="diff-dots" aria-label="Tingkat kesulitan ' + n + ' dari 3">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= n ? 'on' : '') + '"></span>'; }).join('') + '</span>'; }

  function queryCards() {
    var st = S(), s = svy();
    var keys = Object.keys(st.qcs).filter(function (k) { return st.qcs[k].st === 'query'; });
    if (!keys.length) return '';
    return '<div class="card attention"><div class="row"><span class="card-title">Query dari QC</span>' + pill('warn', keys.length + ' perlu dijawab') + '</div>' +
      keys.map(function (k) {
        var rid = k.split('|')[0], it = itemOf(s, k.split('|')[1]), q = st.qcs[k], kk = k.replace('|', '-');
        var got = st.qc && st.qc[rid] ? st.qc[rid][it.id] : null, mine = st.rec[rid] ? st.rec[rid][it.id] : null;
        var input = it.type === 'choice'
          ? '<select id="corr-' + kk + '">' + it.options.map(function (o, i) { return '<option value="' + i + '"' + (mine && Number(mine.v) === i ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>'
          : '<input type="text" inputmode="decimal" id="corr-' + kk + '" value="' + esc(mine ? numInput(mine.v) : '') + '">';
        return '<div class="query"><div class="row"><span><b>' + esc(it.label) + '</b><span class="small"> · ' + esc(respOf(rid).name) + '</span></span>' + pill('soft', 'Alasan: ' + qreason(q.reason)) + '</div>' +
          '<div class="qmsg">“' + esc(q.msg) + '”</div>' +
          '<div class="kv"><span>Data diterima QC</span><span>' + esc(fmtRec(it, got)) + '</span></div>' +
          '<div class="kv"><span>Catatan lapangan Anda</span><span>' + esc(fmtRec(it, mine)) + '</span></div>' +
          '<button type="button" class="btn outline" data-act="q-confirm" data-key="' + k + '">Nilai di catatan sudah benar</button>' +
          '<div class="corr"><label for="corr-' + kk + '" class="label">Atau koreksi setelah konfirmasi ulang ke responden</label>' +
          '<div class="inline">' + input + '<button type="button" class="btn" data-act="q-correct" data-key="' + k + '">Kirim</button></div></div></div>';
      }).join('') + '</div>';
  }

  function qreason(id) { var r = QREASONS.filter(function (x) { return x[0] === id; })[0]; return r ? r[1] : 'Lainnya'; }

  function screenKumpul() {
    if (!isOpen('kumpul')) return lockedScreen('Wawancara', 'kumpul');
    var s = svy(), st = S(), mine = /^Enumerator/.test(state.role) ? state.role : null;
    var cards = activeResp().map(function (r) {
      var rs = st.resp[r.id], pr = respProgress(r.id);
      var stx = rs.status === 'selesai' ? pill('ok', 'Selesai') : rs.status === 'proses' ? pill('run', 'Berjalan') : rs.status === 'nonres' ? pill('bad', 'Non-respons') : pill('wait', 'Belum mulai');
      var isMine = mine && st.plan.assign[r.id] === mine;
      return '<a class="card resp' + (isMine ? ' mine' : '') + '" href="#kumpul/' + r.id + '">' +
        '<span class="row"><span class="stage-name">' + esc(r.name) + '</span>' + stx + '</span>' +
        '<span class="small">' + esc(r.place) + (r.note ? ' · ' + esc(r.note) : '') + (rs.replaces ? ' · pengganti ' + esc(respOf(rs.replaces).name) : '') + '</span>' +
        '<span class="row small"><span>' + pill('ok', SV.CHANNEL[r.channel]) + ' ' + difficulty(r.difficulty) + '</span><span>' + esc(st.plan.assign[r.id]) + (isMine ? ' (Anda)' : '') + '</span></span>' +
        '<span class="row small"><span>' + pr[0] + '/' + pr[1] + ' terisi</span></span>' +
        '<span class="bar"><span style="width:' + Math.round(pr[0] / pr[1] * 100) + '%"></span></span></a>';
    }).join('');
    var ready = activeResp().every(function (r) { return st.resp[r.id].status === 'selesai' || st.resp[r.id].status === 'nonres'; }) &&
      activeResp().some(function (r) { return st.resp[r.id].status === 'selesai'; });
    var target = sim() ? 'data entry' : 'QC';
    return '<section class="col">' +
      '<div><h1>Wawancara</h1><p class="lead">Sesi 2 · ' + esc(s.respType) + '. Pilih responden untuk mulai.</p></div>' + queryCards() +
      '<div class="grid2">' + cards + '</div>' +
      '<div class="card"><div class="row"><span class="card-title">Serah terima ke ' + target + '</span>' + (st.flow.enum ? pill('ok', 'Sudah diserahkan') : '') + '</div>' +
      '<span class="small">' + (st.flow.enum ? 'Perubahan berikutnya hanya lewat jawaban query QC.' : ready ? 'Semua responden selesai atau tercatat non-respons.' : 'Selesaikan semua responden aktif atau catat non-respons.') + '</span>' +
      (st.flow.enum ? '' : '<label class="check"><input type="checkbox" data-check="enum-verify"' + (st.checks['enum-verify'] ? ' checked' : '') + '>Data yang saya serahkan sudah saya periksa</label>') +
      '<button type="button" class="btn" data-act="enum-submit"' + (ready && !st.flow.enum && st.checks['enum-verify'] ? '' : ' disabled') + '>Serahkan ke ' + target + '</button></div>' +
      '</section><aside class="aside w360">' +
      '<div class="card"><span class="card-title">Probing yang dibenarkan</span><span class="quote">“Boleh disebutkan angkanya?”</span><span class="quote">“Itu untuk ' + esc(s.qPeriod) + ' atau ' + esc(s.prevLabel) + '?”</span><span class="quote">“Sama dengan periode kapan?”</span></div>' +
      '<div class="card amber"><span class="card-title">Perlu dihindari</span><span class="quote">“Apakah harganya masih sama dengan ' + esc(s.prevLabel) + '?” (mengarahkan)</span><span class="quote">Mengisi sendiri karena “biasanya mirip”</span></div>' +
      footnote() + '</aside>';
  }

  // ---------- Screen: wawancara (one question per screen) ----------

  function problems(rid) {
    var s = svy(), st = S(), row = st.rec[rid] || {}, issues = E.checkRespondent(ctx(st.rec), rid), rs = st.resp[rid], r = respOf(rid);
    var p = { missing: [], blocked: [], reason: [], confirm: [], same: [], evidence: false };
    s.items.forEach(function (it, i) {
      var rec = row[it.id] || {}, iss = issues[it.id];
      if (it.required && E.isEmpty(rec)) p.missing.push(i);
      if (E.blocking(iss)) p.blocked.push(i);
      if (E.needsReason(iss) && !rec.reason) p.reason.push(i);
      if (E.needsConfirm(it, iss) && !(rec.conf && rec.conf.diskon && rec.conf.bonus && rec.conf.ukuran)) p.confirm.push(i);
      if (E.needsSame(iss) && !rec.sameAs) p.same.push(i);
    });
    p.evidence = r.channel !== 'face_to_face' && !rs.evidence;
    p.issues = issues;
    p.count = p.missing.length + p.blocked.length + p.reason.length + p.confirm.length + p.same.length + (p.evidence ? 1 : 0);
    return p;
  }

  function itemState(i, p, rec, it) {
    if (it.type === 'text') return E.isEmpty(rec) ? 'empty' : 'ok';
    if (p.blocked.indexOf(i) !== -1) return 'bad';
    if (p.missing.indexOf(i) !== -1) return 'empty';
    if (p.reason.indexOf(i) !== -1 || p.confirm.indexOf(i) !== -1 || p.same.indexOf(i) !== -1) return 'warn';
    return 'ok';
  }

  function dots(rid, qi, p) {
    var s = svy(), row = S().rec[rid] || {};
    return s.items.map(function (it, i) {
      var cls = itemState(i, p, row[it.id], it);
      return '<button type="button" class="dot ' + cls + (i === qi ? ' current' : '') + '" data-act="goto-q" data-rid="' + rid + '" data-i="' + i + '" aria-label="Pertanyaan ' + (i + 1) + '"' + (i === qi ? ' aria-current="step"' : '') + '>' + (i + 1) + '</button>';
    }).join('') + '<button type="button" class="dot sum' + (qi >= s.items.length ? ' current' : '') + '" data-act="goto-q" data-rid="' + rid + '" data-i="' + s.items.length + '">Ringkasan</button>';
  }

  function radios(name, opts, cur, attrs, dis) {
    return '<span class="mini-seg">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + esc(o) + '"' + (cur === o ? ' checked' : '') + ' ' + attrs + dis + '><span>' + esc(o) + '</span></label>';
    }).join('') + '</span>';
  }

  function feedback(rid, it, issues, locked) {
    var s = svy(), st = S(), rec = (st.rec[rid] || {})[it.id], dis = locked ? ' disabled' : '';
    if (it.type === 'text') return '';
    if (E.isEmpty(rec)) return '<p class="hint">Nilai pembanding muncul setelah jawaban diisi, supaya responden tidak diarahkan.</p>';
    var html = '';
    if (!rec.na) {
      var hist = SV.history(s, rid, it), p = hist[hist.length - 1];
      if (it.type === 'choice') {
        if (s.panel !== false) html += '<div class="compare"><span>' + E.cap(s.prevLabel) + ': <b>' + esc(it.options[p]) + '</b></span></div>';
      } else {
        var pv = E.peers(ctx(st.rec), rid, it), n = E.norm(it, rec);
        var conv = it.units && rec.u && rec.u !== it.units[0] && !isNaN(n) ? '<span>Dikonversi: <b>' + E.fmt(it, n) + '</b></span>' : '';
        html += '<div class="compare">' + spark(hist, isNaN(n) ? null : n) + '<span>' + E.cap(s.prevLabel) + ': <b>' + E.fmt(it, p) + '</b></span>' +
          (pv.length ? '<span>Median ' + pv.length + ' responden lain: <b>' + E.fmt(it, E.median(pv)) + '</b></span>' : '') + conv + '</div>';
      }
    }
    issues.filter(function (i) { return i.level !== 'missing'; }).forEach(function (i) {
      html += '<div class="issue ' + LEVEL[i.level][0] + '"><b>' + LEVEL[i.level][1] + '.</b> ' + esc(i.msg) +
        (i.probes && i.probes.length ? '<ul class="probes">' + i.probes.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>' : '') + '</div>';
    });
    if (E.blocking(issues)) html += '<p class="hint warn-t">Perbaiki jawaban ini sebelum wawancara diselesaikan.</p>';
    if (E.needsConfirm(it, issues)) {
      var cf = rec.conf || {};
      html += '<div class="confirm"><span class="label">Konfirmasi kepekaan angka (wajib)</span>' +
        [['diskon', 'Termasuk diskon?'], ['bonus', 'Termasuk bonus?'], ['ukuran', 'Ukuran atau spesifikasi sama?']].map(function (c) {
          return '<div class="confirm-row"><span>' + c[1] + '</span>' + radios('cf-' + it.id + '-' + c[0], ['Ya', 'Tidak'], cf[c[0]], 'data-conf="' + c[0] + '" data-item="' + it.id + '"', dis) + '</div>';
        }).join('') + '</div>';
    }
    if (E.needsSame(issues)) {
      html += '<div class="field"><label class="label" for="sm-' + it.id + '">Sama dengan periode kapan? (wajib)</label><select id="sm-' + it.id + '" data-same="' + it.id + '"' + dis + '><option value="">Pilih</option>' +
        [s.prevLabel, '2 periode lalu', 'Lebih lama', 'Responden tidak ingat'].map(function (o) { return '<option' + (rec.sameAs === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></div>';
    }
    if (E.needsReason(issues)) {
      html += '<div class="field"><label class="label" for="rs-' + it.id + '">Alasan menurut responden (wajib)</label>' +
        '<select id="rs-' + it.id + '" data-reason="' + it.id + '"' + dis + '><option value="">Pilih alasan</option>' +
        s.reasons.map(function (r) { return '<option' + (rec.reason === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select></div>';
    }
    return html;
  }

  function itemInput(it, rec, locked) {
    var s = svy(), dis = locked ? ' disabled' : '', id = 'v-' + it.id;
    rec = rec || {};
    if (it.type === 'choice') {
      return '<div class="choices' + (it.options.length > 3 ? ' stacked' : '') + '" role="radiogroup" aria-labelledby="lb-' + it.id + '">' + it.options.map(function (o, i) {
        return '<label class="choice"><input type="radio" name="c-' + it.id + '" value="' + i + '" data-f="choice" data-item="' + it.id + '"' + (!rec.na && rec.v !== '' && rec.v != null && Number(rec.v) === i ? ' checked' : '') + dis + '><span>' + esc(o) + '</span></label>';
      }).join('') + '</div>';
    }
    if (it.type === 'text') return '<textarea id="' + id + '" rows="3" data-f="text" data-item="' + it.id + '"' + dis + ' aria-labelledby="lb-' + it.id + '">' + esc(rec.v || '') + '</textarea>';
    var unit = it.units
      ? (it.units.length > 1
        ? '<select data-f="u" data-item="' + it.id + '" aria-label="Satuan"' + dis + '>' + it.units.map(function (u) { return '<option value="' + u + '"' + ((rec.u || it.units[0]) === u ? ' selected' : '') + '>' + U[u].label + '</option>'; }).join('') + '</select>'
        : '<span class="suffix">' + U[it.units[0]].label + '</span>')
      : '<span class="suffix">' + esc(it.unit) + '</span>';
    var period = it.type === 'price' || it.type === 'number'
      ? '<div class="field"><label class="label" for="per-' + it.id + '">Periode referensi</label><select id="per-' + it.id + '" data-f="per" data-item="' + it.id + '"' + dis + '>' +
        s.periods.map(function (p) { return '<option' + ((rec.per || s.qPeriod) === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></div>' : '';
    return '<div class="field"><label class="label" for="' + id + '">Jawaban</label><div class="inline">' + (it.type === 'price' ? '<span class="prefix">Rp</span>' : '') +
      '<input type="text" inputmode="decimal" autocomplete="off" id="' + id + '" data-f="v" data-item="' + it.id + '" value="' + esc(rec.na ? '' : numInput(rec.v)) + '"' + (rec.na ? ' disabled' : dis) + '>' + unit + '</div></div>' + period +
      '<label class="check small-check"><input type="checkbox" data-f="na" data-item="' + it.id + '"' + (rec.na ? ' checked' : '') + dis + '>' + esc(it.na || 'Responden tidak tahu') + (it.type === 'price' ? ' (isian dikosongkan, bukan 0)' : '') + '</label>';
  }

  function badge(issues, rec, it) {
    if (it.type === 'text') return '';
    if (E.isEmpty(rec)) return pill('wait', 'Belum diisi');
    if (E.blocking(issues)) return pill('bad', 'Harus diperbaiki');
    var w = E.worst(issues);
    if (w === 'error' || w === 'alert' || w === 'warn') return rec.reason ? pill('soft', 'Anomali, ada alasan') : pill('warn', 'Anomali');
    return pill('ok', 'Wajar');
  }

  function probeDrawer(it) {
    var s = svy();
    return '<details class="drawer"><summary>Laci probing</summary>' +
      '<span class="label">Probe netral</span><ul class="probes"><li>Boleh disebutkan angkanya?</li><li>Itu untuk ' + esc(s.qPeriod) + ' atau ' + esc(s.prevLabel) + '?</li>' +
      (it.type === 'price' ? '<li>Itu per kilogram atau per ons?</li><li>Itu harga normal atau harga promo?</li>' : '<li>Angka ini dari catatan atau perkiraan?</li>') + '<li>Sama dengan periode kapan?</li></ul>' +
      '<span class="label">Hindari</span><ul class="probes avoid"><li>“Apakah ' + esc(low(it.label)) + ' masih sama dengan ' + esc(s.prevLabel) + '?”</li><li>Menyebut angka ' + esc(s.prevLabel) + ' sebelum responden menjawab</li></ul>' +
      (s.pitfalls.length ? '<span class="label">Istilah dan jebakan</span><ul class="probes">' + s.pitfalls.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' : '') +
      (it.hint ? '<span class="label">Catatan instrumen</span><p class="hint">' + esc(it.hint) + '</p>' : '') + '</details>';
  }

  function questionCard(rid, it, i, issues, locked) {
    var s = svy(), st = S(), rec = (st.rec[rid] || {})[it.id] || {}, photo = (st.resp[rid].photos || {})[it.id];
    return '<div class="card item" id="it-' + it.id + '">' +
      '<div class="row"><span class="pill read">Baca apa adanya</span><span id="bd-' + it.id + '">' + badge(issues[it.id], rec, it) + '</span></div>' +
      '<span class="item-label" id="lb-' + it.id + '">' + (i + 1) + ' dari ' + s.items.length + ' · ' + esc(it.label) + '</span>' +
      '<p class="verbatim">' + esc(it.q) + '</p>' + itemInput(it, rec, locked) +
      '<div class="fb" id="fb-' + it.id + '">' + feedback(rid, it, issues[it.id], locked) + '</div>' +
      '<div class="field"><label class="label" for="note-' + it.id + '">Catatan lapangan</label><textarea id="note-' + it.id + '" rows="2" data-f="note" data-item="' + it.id + '"' + (locked ? ' disabled' : '') + '>' + esc(rec.note || '') + '</textarea></div>' +
      '<div class="row"><label class="btn outline sm file-btn">' + icon('camera') + 'Foto bukti<input type="file" accept="image/*" capture="environment" data-photo="' + it.id + '" hidden' + (locked ? ' disabled' : '') + '></label>' +
      (photo ? '<span class="small">Terlampir: ' + esc(photo) + '</span>' : '<span class="small">Opsional, foto simulasi</span>') + '</div>' +
      probeDrawer(it) + '</div>';
  }

  function summaryStep(rid, p, locked) {
    var s = svy(), st = S(), row = st.rec[rid] || {}, rs = st.resp[rid], r = respOf(rid);
    var list = s.items.map(function (it, i) {
      var cls = itemState(i, p, row[it.id], it);
      var lab = { ok: pill('ok', 'Lengkap'), warn: pill('warn', 'Perlu dilengkapi'), bad: pill('bad', 'Harus diperbaiki'), empty: pill('wait', 'Kosong') }[cls];
      return '<button type="button" class="sum-row" data-act="goto-q" data-rid="' + rid + '" data-i="' + i + '"><span><b>' + (i + 1) + '. ' + esc(it.label) + '</b><span class="small">' + esc(fmtRec(it, row[it.id])) + '</span></span>' + lab + '</button>';
    }).join('');
    var flags = QFLAGS.map(function (f) {
      return '<label class="chip-check"><input type="checkbox" data-qflag="' + f[0] + '"' + (rs.flags.indexOf(f[0]) !== -1 ? ' checked' : '') + (locked ? ' disabled' : '') + '><span>' + f[1] + '</span></label>';
    }).join('');
    return '<div class="card"><span class="card-title">Ringkasan jawaban</span><div class="sum-list">' + list + '</div></div>' +
      '<div class="card"><span class="card-title">Penanda kualitas wawancara</span><span class="small">Tandai bila terjadi, terutama untuk wawancara telepon dan online.</span><div class="pills">' + flags + '</div></div>' +
      (r.channel !== 'face_to_face' ? '<div class="card' + (p.evidence ? ' attention' : '') + '"><span class="card-title">Bukti wawancara ' + esc(low(SV.CHANNEL[r.channel])) + '</span><span class="small">Wajib untuk saluran telepon dan online: rekaman atau arsip surel.</span>' +
        '<label class="check"><input type="checkbox" data-evidence="' + rid + '"' + (rs.evidence ? ' checked' : '') + (locked ? ' disabled' : '') + '>Rekaman atau arsip sudah tersimpan sebagai bukti</label></div>' : '') +
      (p.count && !locked ? '<div class="issue warn"><b>Belum bisa diselesaikan.</b> ' + [
        p.missing.length ? p.missing.length + ' pertanyaan kosong' : '', p.blocked.length ? p.blocked.length + ' harus diperbaiki' : '',
        p.reason.length ? p.reason.length + ' anomali tanpa alasan' : '', p.confirm.length ? p.confirm.length + ' konfirmasi diskon/bonus/ukuran' : '',
        p.same.length ? p.same.length + ' isian "sama dengan periode kapan"' : '', p.evidence ? 'bukti rekaman' : ''
      ].filter(Boolean).join(', ') + '.</div>' : '');
  }

  function screenWawancara(rid) {
    if (!isOpen('kumpul')) return lockedScreen('Wawancara', 'kumpul');
    var s = svy(), st = S(), r = respOf(rid), rs = st.resp[rid];
    if (!r || !rs.active) return screenKumpul();
    var locked = st.flow.enum || rs.status === 'nonres';
    var qi = Math.min(st.ui.qi[rid] || 0, s.items.length), p = problems(rid);
    var dur = rs.startedAt ? (rs.finishedAt ? 'Durasi ' + mins(rs.startedAt, rs.finishedAt) + ' menit' : 'Mulai ' + time(rs.startedAt)) : 'Belum dimulai';
    var online = r.channel === 'online_self_fill' && !locked
      ? '<div class="issue ok"><b>Responden mengisi sendiri secara online.</b> Tindak lanjuti jawaban yang ambigu lewat "Hubungi responden".' + (rs.contacted ? ' <b>Klarifikasi diterima:</b> ' + esc(rs.contacted) : '') + '</div>' +
        '<button type="button" class="btn outline sm self-start" data-act="contact" data-rid="' + rid + '"' + (rs.contacting ? ' disabled' : '') + '>' + (rs.contacting ? 'Menunggu jawaban responden…' : 'Hubungi responden') + '</button>' : '';
    var nonres = rs.status === 'nonres'
      ? '<div class="issue bad"><b>Non-respons:</b> ' + esc(rs.nonres) + '. Menunggu keputusan supervisor.</div>'
      : (locked ? '' : '<details class="note-d"><summary>Responden tidak dapat diwawancara?</summary><div class="inline"><select id="nonres-reason" aria-label="Alasan non-respons">' +
        NONRES.map(function (n) { return '<option>' + n + '</option>'; }).join('') + '</select><button type="button" class="btn outline sm" data-act="nonres" data-rid="' + rid + '">Catat</button></div></details>');
    var body = qi < s.items.length ? questionCard(rid, s.items[qi], qi, p.issues, locked) : summaryStep(rid, p, locked);
    return '<div class="stack wide interview">' +
      '<a href="#kumpul" class="back">' + icon('back') + 'Semua responden</a>' +
      '<div class="card resp-head"><div class="row"><span class="card-title">' + esc(r.name) + '</span>' + pill(rs.status === 'selesai' ? 'ok' : rs.status === 'nonres' ? 'bad' : 'run', rs.status === 'selesai' ? 'Selesai' : rs.status === 'nonres' ? 'Non-respons' : 'Berjalan') + '</div>' +
      '<span class="small">' + esc(r.place) + ' · ' + esc(st.plan.assign[rid]) + '</span>' +
      '<div class="meta">' + pill('ok', SV.CHANNEL[r.channel]) + '<span>Kesulitan ' + difficulty(r.difficulty) + '</span><span>' + dur + '</span></div>' + online + nonres + '</div>' +
      '<nav class="dots" id="dots" aria-label="Pertanyaan">' + dots(rid, qi, p) + '</nav>' +
      body + '<div class="sticky-foot" id="foot">' + footer(rid, qi, p, locked) + '</div></div>';
  }

  function footer(rid, qi, p, locked) {
    var s = svy(), rs = S().resp[rid], n = s.items.length;
    var prev = qi > 0 ? '<button type="button" class="btn outline" data-act="goto-q" data-rid="' + rid + '" data-i="' + (qi - 1) + '">Sebelumnya</button>' : '<span></span>';
    if (qi < n) return prev + '<span class="small center-t">' + (qi + 1) + '/' + n + '</span><button type="button" class="btn" data-act="goto-q" data-rid="' + rid + '" data-i="' + (qi + 1) + '">' + (qi === n - 1 ? 'Ringkasan' : 'Berikutnya') + '</button>';
    if (locked || rs.status === 'nonres') return prev + '<a class="btn outline" href="#kumpul">Kembali</a>';
    return prev + '<button type="button" class="btn" data-act="finish" data-rid="' + rid + '"' + (p.count ? ' aria-disabled="true"' : '') + '>' + (rs.status === 'selesai' ? 'Simpan perubahan' : 'Selesaikan wawancara') + '</button>';
  }

  // Re-render feedback without touching the inputs, so focus and caret stay put.
  function refreshInterview(rid) {
    var s = svy(), st = S(), qi = Math.min(st.ui.qi[rid] || 0, s.items.length), p = problems(rid), row = st.rec[rid] || {};
    var it = s.items[qi];
    if (it) {
      var fb = document.getElementById('fb-' + it.id), bd = document.getElementById('bd-' + it.id);
      if (fb) fb.innerHTML = feedback(rid, it, p.issues[it.id], false);
      if (bd) bd.innerHTML = badge(p.issues[it.id], row[it.id], it);
    }
    var d = document.getElementById('dots'); if (d) d.innerHTML = dots(rid, qi, p);
    var f = document.getElementById('foot'); if (f) f.innerHTML = footer(rid, qi, p, false);
  }

  // ---------- Screen: entri ----------

  function screenEntri() {
    if (!isOpen('entri')) return lockedScreen('Input Data', 'entri');
    var s = svy(), st = S();
    if (!st.flow.enum) return waiting('Input Data', 'Sesi 3 · Menunggu enumerator menyerahkan catatan.', 'Antrean wawancara muncul setelah enumerator menekan "Serahkan ke data entry".', 'kumpul', 'Buka wawancara');
    var diffs = 0;
    var blocks = activeResp().filter(function (r) { return st.de[r.id]; }).map(function (r) {
      var rows = s.items.map(function (it) {
        var a = st.rec[r.id][it.id], b = st.de[r.id][it.id], eq = E.same(it, a, b);
        if (!eq) diffs++;
        return '<div class="qrow' + (eq ? '' : ' flag') + '"><span class="q-l">' + esc(it.label) + '</span>' +
          '<span><span class="mlabel">Catatan enumerator</span>' + esc(fmtRec(it, a)) + '</span>' +
          '<span' + (eq ? '' : ' class="diff"') + '><span class="mlabel">Data diterima</span>' + esc(fmtRec(it, b)) + '</span>' +
          '<span>' + (eq ? pill('ok', 'Sama') : (st.flow.de ? pill('warn', 'Berbeda') : '<button type="button" class="btn outline sm" data-act="de-fix" data-rid="' + r.id + '" data-item="' + it.id + '">Samakan dengan catatan</button>')) + '</span></div>';
      }).join('');
      return '<div class="card tight"><div class="row pad"><span class="card-title">' + esc(r.name) + '</span><span class="small">' + esc(st.plan.assign[r.id]) + ' · ' + esc(SV.CHANNEL[r.channel]) + '</span></div>' +
        '<div class="qhead"><span>Pertanyaan</span><span>Catatan enumerator</span><span>Data diterima</span><span>Status</span></div>' + rows + '</div>';
    }).join('');
    return '<section class="col"><div><h1>Input Data</h1><p class="lead">Sesi 3 · Tinjau antrean wawancara, cocokkan dengan catatan lapangan, lalu teruskan ke QC.</p></div>' + blocks + '</section>' +
      '<aside class="aside w360"><div class="card"><span class="card-title">Serah terima ke QC</span>' +
      '<span class="small">' + (diffs ? '<b class="warn-t">' + diffs + ' item</b> berbeda dari catatan enumerator.' : 'Semua data sama dengan catatan enumerator.') + '</span>' +
      '<label class="check"><input type="checkbox" data-check="de-verify"' + (st.checks['de-verify'] ? ' checked' : '') + (st.flow.de ? ' disabled' : '') + '>Data yang saya terima sudah saya periksa</label>' +
      '<button type="button" class="btn" data-act="de-submit"' + (st.flow.de || !st.checks['de-verify'] ? ' disabled' : '') + '>' + (st.flow.de ? 'Sudah diteruskan ke QC' : 'Teruskan ke QC') + '</button></div>' + footnote() + '</aside>';
  }

  function waiting(title, lead, msg, href, cta) {
    return '<section class="col"><div><h1>' + esc(title) + '</h1><p class="lead">' + esc(lead) + '</p></div>' +
      '<div class="locked-box"><span class="card-title">Belum ada data</span><span class="small">' + esc(msg) + '</span>' +
      (href ? '<a class="btn outline" href="#' + href + '">' + esc(cta) + '</a>' : '') + '</div></section>';
  }

  // ---------- Screen: QC ----------

  function qcCells() {
    var s = svy(), st = S(), out = [];
    activeResp().forEach(function (r) {
      if (!st.qc[r.id]) return;
      var issues = E.checkRespondent(ctx(st.qc), r.id);
      s.items.forEach(function (it) {
        var a = st.rec[r.id] && st.rec[r.id][it.id], b = st.qc[r.id][it.id];
        var mismatch = !E.same(it, a, b) || (a && b && (a.per || '') !== (b.per || ''));
        var iss = issues[it.id].filter(function (i) { return i.level !== 'info'; });
        var key = r.id + '|' + it.id, q = st.qcs[key];
        var attention = mismatch || iss.length > 0;
        out.push({ rid: r.id, it: it, a: a, b: b, mismatch: mismatch, issues: iss, key: key, q: q, attention: attention, pending: attention && !(q && (q.st === 'verified' || q.st === 'flagged')) });
      });
    });
    return out;
  }

  function suggestReason(c) {
    if (c.mismatch && c.a && c.b && c.a.u !== c.b.u) return 'unit';
    if (c.mismatch && E.isEmpty(c.b)) return 'missing';
    if (c.issues.some(function (i) { return i.code === 'period'; })) return 'period';
    if (c.issues.length) return 'outlier';
    return 'other';
  }

  function suggestQuery(c) {
    if (c.mismatch) return 'Mohon cek ulang ' + low(c.it.label) + ': data diterima ' + fmtRec(c.it, c.b) + ', berbeda dari catatan lapangan.';
    return 'Mohon konfirmasi ' + low(c.it.label) + ' ke responden. ' + (c.issues[0] ? c.issues[0].msg : '');
  }

  function screenQC() {
    if (!isOpen('qc')) return lockedScreen('Quality Control', 'qc');
    var s = svy(), st = S();
    if (!st.qc) return waiting('Quality Control', 'Sesi 3 · Menunggu data.', sim() ? 'Data muncul setelah data entry meneruskan ke QC.' : 'Data muncul setelah enumerator mengirim.', sim() ? 'entri' : 'kumpul', sim() ? 'Buka input data' : 'Buka wawancara');
    var cells = qcCells(), filter = st.ui.qcAll ? 'all' : 'attention';
    var pending = cells.filter(function (c) { return c.pending; });
    var blocks = activeResp().filter(function (r) { return st.qc[r.id]; }).map(function (r) {
      var rs = st.resp[r.id], mine = cells.filter(function (c) { return c.rid === r.id && (filter === 'all' || c.attention); });
      var para = [SV.CHANNEL[r.channel]];
      if (rs.startedAt && rs.finishedAt) para.push('Durasi ' + mins(rs.startedAt, rs.finishedAt) + ' menit');
      if (rs.flags.length) para.push('<span class="warn-t">Penanda: ' + rs.flags.map(function (f) { return QFLAGS.filter(function (x) { return x[0] === f; })[0][1].toLowerCase(); }).join(', ') + '</span>');
      if (r.channel !== 'face_to_face') para.push(rs.evidence ? 'Bukti rekaman ada' : '<span class="warn-t">Bukti rekaman belum ada</span>');
      var rows = mine.map(function (c) {
        var stx = !c.attention ? pill('ok', 'Sesuai') : !c.q ? pill('warn', 'Perlu tindakan') : { verified: pill('ok', 'Disetujui'), flagged: pill('soft', 'Ditandai'), answered: pill('soft', 'Dijawab enumerator'), query: pill('soft', 'Query terkirim') }[c.q.st];
        var conf = c.a && c.a.conf ? '<div class="small">Konfirmasi enumerator: diskon ' + esc(low(c.a.conf.diskon || '-')) + ', bonus ' + esc(low(c.a.conf.bonus || '-')) + ', ukuran sama ' + esc(low(c.a.conf.ukuran || '-')) + '</div>' : '';
        var notes = (c.mismatch ? '<div class="issue warn">Berbeda dari catatan lapangan.</div>' : '') +
          c.issues.map(function (i) { return '<div class="issue ' + LEVEL[i.level][0] + '">' + esc(i.msg) + '</div>'; }).join('') +
          (c.a && c.a.reason ? '<div class="small">Alasan dari enumerator: <b>' + esc(c.a.reason) + '</b>' + (c.a.note ? ' · ' + esc(c.a.note) : '') + '</div>' : '') + conf +
          (c.q && c.q.reply ? '<div class="small">Jawaban enumerator: <b>' + esc(c.q.reply) + '</b></div>' : '');
        var actions = '';
        if (c.pending && !st.flow.qc) {
          var open = st.ui['q:' + c.key], kk = c.key.replace('|', '-');
          if (open) {
            actions = '<div class="field"><label class="label" for="qr-' + kk + '">Alasan query</label><select id="qr-' + kk + '">' + QREASONS.map(function (q) { return '<option value="' + q[0] + '"' + (q[0] === suggestReason(c) ? ' selected' : '') + '>' + q[1] + '</option>'; }).join('') + '</select>' +
              '<label class="label" for="qm-' + kk + '">Pesan</label><textarea rows="2" id="qm-' + kk + '">' + esc(suggestQuery(c)) + '</textarea>' +
              '<div class="btns"><button type="button" class="btn sm" data-act="q-send" data-key="' + c.key + '">Kirim query</button><button type="button" class="btn outline sm" data-act="q-toggle" data-key="' + c.key + '">Batal</button></div></div>';
          } else {
            var canApprove = !(c.q && c.q.st === 'query') && !(c.mismatch && !(c.q && c.q.st === 'answered'));
            actions = '<div class="btns">' + (canApprove ? '<button type="button" class="btn sm" data-act="q-verify" data-key="' + c.key + '">Setujui</button>' : '') +
              (!c.q || c.q.st !== 'query' ? '<button type="button" class="btn outline sm" data-act="q-toggle" data-key="' + c.key + '">Kirim query</button>' : '') +
              '<button type="button" class="btn outline sm" data-act="q-flag" data-key="' + c.key + '">Tandai</button></div>';
          }
        }
        return '<div class="qrow' + (c.pending ? ' flag' : '') + '"><span class="q-l">' + esc(c.it.label) + '</span>' +
          '<span><span class="mlabel">Catatan enumerator</span>' + esc(fmtRec(c.it, c.a)) + '</span>' +
          '<span' + (c.mismatch ? ' class="diff"' : '') + '><span class="mlabel">Data diterima</span>' + esc(fmtRec(c.it, c.b)) + '</span>' +
          '<span class="q-s">' + stx + '</span>' + (notes || actions ? '<div class="q-x">' + notes + actions + '</div>' : '') + '</div>';
      }).join('') || '<p class="small pad">Tidak ada item yang perlu perhatian.</p>';
      return '<div class="card tight"><div class="row pad"><span class="card-title">' + esc(r.name) + '</span><span class="small">' + esc(st.plan.assign[r.id]) + '</span></div>' +
        '<div class="meta pad">' + para.map(function (p) { return '<span>' + p + '</span>'; }).join('') + '</div>' +
        '<div class="qhead"><span>Pertanyaan</span><span>Catatan enumerator</span><span>Data diterima</span><span>Hasil cek</span></div>' + rows + '</div>';
    }).join('');
    var canForward = !pending.length && st.checks['qc-1'] && !st.flow.qc;
    return '<section class="col"><div><h1>Quality Control</h1><p class="lead">Sesi 3 · Cek otomatis terhadap catatan lapangan, ' + esc(s.prevLabel) + ', responden lain, dan aturan QC ' + esc(s.group) + '.</p></div>' +
      '<div class="kpis">' + kpi(cells.length, 'Item diperiksa') + kpi(cells.filter(function (c) { return c.attention; }).length, 'Perlu perhatian') + kpi(cells.filter(function (c) { return c.q && c.q.st === 'query'; }).length, 'Query terbuka') + kpi(pending.length, 'Belum selesai') + '</div>' +
      '<div class="seg" role="group" aria-label="Filter"><button type="button" data-act="qc-filter" data-id="attention" aria-pressed="' + (filter === 'attention') + '">Perlu perhatian</button><button type="button" data-act="qc-filter" data-id="all" aria-pressed="' + (filter === 'all') + '">Semua item</button></div>' +
      blocks + '</section>' +
      '<aside class="aside w360"><div class="card"><span class="card-title">Aturan QC ' + esc(s.group) + '</span><div class="pills">' +
      ['Kelengkapan', 'Satuan sama dengan catatan', 'Rentang wajar', 'Selisih dengan ' + s.prevLabel, 'Outlier vs responden lain', 'Jumlah persen 100%', 'Periode referensi'].map(function (t) { return pill('ok', t); }).join('') + '</div>' +
      (s.pitfalls.length ? '<span class="small">' + s.pitfalls.map(esc).join('. ') + '.</span>' : '') + '</div>' +
      '<div class="card"><span class="card-title">Serah terima ke supervisor</span>' +
      '<label class="check"><input type="checkbox" data-check="qc-1"' + (st.checks['qc-1'] ? ' checked' : '') + (st.flow.qc ? ' disabled' : '') + '>Data yang saya terima sudah saya periksa</label>' +
      (pending.length && !st.flow.qc ? '<span class="small"><b class="warn-t">' + pending.length + ' item</b> masih perlu disetujui, ditandai, atau di-query.</span>' : '') +
      '<button type="button" class="btn" data-act="qc-submit"' + (canForward ? '' : ' disabled') + '>' + (st.flow.qc ? 'Sudah diteruskan' : 'Teruskan ke supervisor') + '</button></div>' + footnote() + '</aside>';
  }

  // ---------- Screen: keputusan ----------

  function screenKeputusan() {
    if (!isOpen('keputusan')) return lockedScreen('Keputusan Lapangan', 'keputusan');
    var st = S(), s = svy();
    var reserves = s.respondents.filter(function (r) { return r.reserve && !st.resp[r.id].active; });
    var list = st.issues.slice().reverse().map(function (is) {
      var src = { inject: 'Kartu inject', nonres: 'Non-respons', lapor: 'Laporan tim' }[is.kind];
      var body = '';
      if (is.kind === 'inject') {
        body = '<div class="choices stacked" role="radiogroup" aria-label="Pilihan keputusan">' + is.choices.map(function (c, i) {
          return '<label class="choice"><input type="radio" name="dc-' + is.id + '" value="' + i + '" data-choice="' + is.id + '"' + (is.choice === i ? ' checked' : '') + (is.done ? ' disabled' : '') + '><span>' + esc(c) + '</span></label>';
        }).join('') + '</div>';
      } else if (is.kind === 'nonres' && !is.done) {
        body = '<div class="btns">' + (reserves.length ? '<button type="button" class="btn sm" data-act="use-reserve" data-id="' + is.id + '">Aktifkan ' + esc(reserves[0].name) + '</button>' : '') +
          '<button type="button" class="btn outline sm" data-act="revisit" data-id="' + is.id + '">Jadwalkan kunjungan ulang</button></div>';
      }
      return '<div class="card"><div class="row"><span class="card-title">' + esc(is.title) + '</span>' + (is.done ? pill('ok', 'Diputuskan') : pill('warn', 'Perlu keputusan')) + '</div>' +
        '<span class="small">' + src + ' · ' + time(is.t) + '</span>' + (is.desc ? '<span>' + esc(is.desc) + '</span>' : '') + body +
        '<div class="field"><label class="label" for="dec-' + is.id + '">Alasan keputusan</label><textarea rows="2" id="dec-' + is.id + '" data-issue="' + is.id + '"' + (is.done ? ' disabled' : '') + '>' + esc(is.decision || '') + '</textarea></div>' +
        (is.done ? (is.kind === 'inject' ? '<span class="small">' + (is.rating ? 'Nilai fasilitator: <b>' + is.rating + ' dari 4</b>' : 'Menunggu penilaian fasilitator') + '</span>' : '') : '<button type="button" class="btn sm self-start" data-act="issue-done" data-id="' + is.id + '">Kirim keputusan</button>') + '</div>';
    }).join('') || '<div class="locked-box"><span class="card-title">Belum ada kejadian</span><span class="small">Kartu inject dari fasilitator, non-respons, dan laporan tim muncul di sini.</span></div>';
    return '<section class="col"><div><h1>Keputusan Lapangan</h1><p class="lead">Sesi 3 · Pilih keputusan dan tulis alasannya. Fasilitator menilai setiap keputusan.</p></div>' + list + '</section>' +
      '<aside class="aside w360"><div class="card"><span class="card-title">Laporkan kendala</span>' +
      '<div class="field"><label class="label" for="lap-kat">Kategori</label><select id="lap-kat">' + ['Responden', 'Instrumen', 'Logistik', 'Keamanan data', 'Lainnya'].map(function (k) { return '<option>' + k + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="label" for="lap-desc">Uraian</label><textarea id="lap-desc" rows="3"></textarea></div>' +
      '<button type="button" class="btn" data-act="report-issue">Kirim ke supervisor</button></div>' +
      '<div class="card"><span class="card-title">Acuan dari rencana lapangan</span><span class="small"><b>Tujuan:</b> ' + esc(st.plan.tujuan) + '</span>' +
      '<span class="small">Jangan mengisi data tanpa responden. Data responden bersifat rahasia. Ganti responden hanya dari daftar cadangan.</span></div>' + footnote() + '</aside>';
  }

  // ---------- Screen: laporan / audit ----------

  function bestData() {
    var st = S();
    if (st.fin) return [st.fin, 'Data final dari QC'];
    if (st.qc) return [st.qc, 'Data di tahap QC'];
    return [st.rec, 'Data enumerator'];
  }

  function narrative(sum, data) {
    var s = svy(), st = S(), out = [];
    var done = activeResp().filter(function (r) { return st.resp[r.id].status === 'selesai'; }).length;
    var nr = s.respondents.filter(function (r) { return st.resp[r.id].status === 'nonres'; }).length;
    out.push(done + ' responden selesai diwawancara' + (nr ? ', ' + nr + ' non-respons' : '') + '.');
    sum.filter(function (r) { return r.change != null && Math.abs(r.change) >= (r.item.type === 'percent' ? r.item.warnPP : (r.item.warn || r.item.up || 0.1)); })
      .sort(function (a, b) { return Math.abs(b.change) - Math.abs(a.change); }).slice(0, 3).forEach(function (r) {
        var d = r.item.type === 'percent' ? E.nf(Math.abs(r.change)) + ' poin' : E.pctTxt(r.change);
        out.push(r.item.label + ' ' + (r.change > 0 ? 'naik ' : 'turun ') + d + ' dibanding ' + s.prevLabel + ' (median ' + r.n + ' responden: ' + E.fmt(r.item, r.med) + ').');
      });
    var q = st.log.filter(function (l) { return l.act === 'query'; }).length, corr = st.log.filter(function (l) { return l.act === 'koreksi'; }).length;
    if (q) out.push(q + ' query QC dikirim, ' + corr + ' berujung koreksi nilai.');
    return out;
  }

  // Cells changed by injections (the answer key for the reveal).
  function injectedCells() {
    var out = {};
    S().log.filter(function (l) { return l.act === 'injeksi'; }).forEach(function (l) {
      (out[l.note] = out[l.note] || { label: l.note, cells: [], t: l.t, point: l.point }).cells.push(l.rid + '|' + l.item);
    });
    return Object.keys(out).map(function (k) { return out[k]; });
  }

  function caughtByQC(inj) {
    var st = S();
    return inj.cells.some(function (cell) {
      return st.log.some(function (x) { return x.rid + '|' + x.item === cell && x.t >= inj.t && !x.sys && ['ubah', 'query', 'tandai', 'koreksi'].indexOf(x.act) !== -1; });
    });
  }

  function auditMatch() {
    var st = S(), inj = injectedCells();
    var cells = [];
    inj.forEach(function (i) { cells = cells.concat(i.cells); });
    var found = inj.map(function (i) { return st.findings.some(function (f) { return i.cells.indexOf(f.rid + '|' + f.item) !== -1; }); });
    var correct = st.findings.filter(function (f) { return cells.indexOf(f.rid + '|' + f.item) !== -1; }).length;
    return {
      inj: inj, found: found,
      precision: st.findings.length ? correct / st.findings.length : null,
      recall: inj.length ? found.filter(Boolean).length / inj.length : null
    };
  }

  function screenLaporan() {
    if (!isOpen('laporan')) return lockedScreen('Audit Data', 'laporan');
    var s = svy(), st = S(), bd = bestData(), data = bd[0], sum = E.summarize(ctx(data));
    var rows = sum.filter(function (r) { return r.item.type !== 'text'; }).map(function (r) {
      var nw, before, ch = '—';
      if (r.item.type === 'choice') {
        if (r.sb != null) { nw = 'SB ' + E.nf(r.sb, 0); before = r.sbPrev == null ? '—' : 'SB ' + E.nf(r.sbPrev, 0); ch = r.sbPrev == null ? '—' : (r.sb - r.sbPrev >= 0 ? '+' : '−') + E.nf(Math.abs(r.sb - r.sbPrev), 0); }
        else { var top = r.dist.indexOf(Math.max.apply(null, r.dist)); nw = r.n ? r.item.options[top] : '—'; before = '—'; }
      } else {
        nw = E.fmt(r.item, r.med); before = E.fmt(r.item, r.medPrev);
        if (r.change != null) ch = r.item.type === 'percent' ? (r.change >= 0 ? '+' : '−') + E.nf(Math.abs(r.change)) + ' poin' : E.signed(r.change);
      }
      return '<tr><td>' + esc(r.item.label) + '</td><td>' + r.n + '</td><td>' + esc(nw) + '</td><td class="muted">' + esc(before) + '</td><td>' + esc(ch) + '</td></tr>';
    }).join('');
    var reveal = sim() ? (st.revealed ? revealCard() : '<div class="card"><div class="row"><span class="card-title">Pengungkapan</span>' + pill('wait', 'Menunggu fasilitator') + '</div><span class="small">' + (st.findingsSent ? 'Temuan tim sudah terkirim. Fasilitator akan menekan Ungkap.' : 'Kirim temuan tim terlebih dahulu. Setelah itu fasilitator menekan Ungkap dan sistem mencocokkan temuan dengan kesalahan yang sebenarnya.') + '</span></div>') : '';
    return '<section class="col"><div><h1>Audit Data</h1><p class="lead">Telusuri linimasa setiap record. Temukan di mana data berubah, siapa yang mengubah, dan mengapa lolos.</p></div>' +
      auditTrail() + findingsCard() + reveal +
      '<div class="card tight"><span class="card-title pad">Hasil per pertanyaan · ' + esc(bd[1]) + '</span><div class="table-wrap"><table class="compact"><thead><tr><th>Pertanyaan</th><th>n</th><th>Median / SB</th><th>' + esc(E.cap(s.prevLabel)) + '</th><th>Perubahan</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="small pad">SB (saldo bersih) = persentase jawaban positif dikurangi persentase jawaban negatif.</p></div>' +
      '</section><aside class="aside w400">' +
      '<div class="card"><span class="card-title">Ringkasan otomatis</span><ul class="bullets">' + narrative(sum, data).map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>' +
      commitCard() +
      '<div class="card"><span class="card-title">Ekspor</span><div class="btns"><button type="button" class="btn outline grow" data-act="csv">Unduh CSV</button><button type="button" class="btn outline grow" data-act="print">Cetak</button></div></div>' +
      footnote() + '</aside>';
  }

  function auditTrail() {
    var s = svy(), st = S();
    var cell = st.ui.auditCell || ((trainee() || 'r1') + '|' + s.items.filter(function (it) { return it.type !== 'text'; })[0].id);
    var rid = cell.split('|')[0], it = itemOf(s, cell.split('|')[1]);
    var showSys = !sim() || st.revealed;
    var LABEL = { catat: 'mencatat', ubah: 'mengubah', injeksi: 'mengubah saat serah terima', serah: 'serah terima', query: 'mengirim query', jawab: 'mengonfirmasi nilai', koreksi: 'mengoreksi nilai', verifikasi: 'menyetujui', tandai: 'menandai' };
    var entries = st.log.filter(function (l) { return l.rid === rid && l.item === it.id && (showSys || !l.sys); });
    var prevVal = null;
    var tl = entries.map(function (l) {
      var cls = l.sys ? 'sys' : ['query', 'verifikasi', 'tandai'].indexOf(l.act) !== -1 ? 'qc' : l.act === 'serah' ? 'hand' : '';
      var val = l.to != null ? fmtRec(it, l.to) : (l.act === 'injeksi' || l.act === 'serah' ? '(kosong)' : '');
      var changed = (l.act === 'serah' || l.act === 'injeksi') && prevVal != null && val !== prevVal;
      if (val && l.act !== 'query' && l.act !== 'verifikasi' && l.act !== 'tandai') prevVal = val;
      return '<div class="tl"><div class="tl-rail"><span class="tl-dot ' + cls + '"></span><span class="tl-line"></span></div><div class="tl-body">' +
        '<div class="row"><span class="who">' + esc(l.who) + ' · ' + LABEL[l.act] + '</span><span class="when">' + time(l.t) + '</span></div>' +
        (val ? '<div class="tl-val' + (changed ? ' changed' : '') + '">' + esc(val) + (changed ? ' <span class="pill warn">Nilai berubah</span>' : '') + '</div>' : '') +
        (l.note && l.act !== 'serah' ? '<span class="small">' + esc(l.note) + '</span>' : '') + (l.sys ? pill('warn', 'Disuntikkan sistem') : '') + '</div></div>';
    }).join('') || '<p class="small">Belum ada riwayat untuk item ini.</p>';
    var rOpts = activeResp().map(function (r) { return '<option value="' + r.id + '"' + (r.id === rid ? ' selected' : '') + '>' + esc(r.name) + '</option>'; }).join('');
    var iOpts = s.items.filter(function (x) { return x.type !== 'text'; }).map(function (x) {
      return '<option value="' + x.id + '"' + (x.id === it.id ? ' selected' : '') + '>' + esc(x.label) + '</option>';
    }).join('');
    return '<div class="card"><div class="row"><span class="card-title">Linimasa record</span>' + (showSys ? pill('warn', 'Injeksi diungkap') : pill('soft', 'Sebelum pengungkapan')) + '</div>' +
      '<div class="grid2"><div class="field"><label class="label" for="au-r">Responden</label><select id="au-r" data-audit="r">' + rOpts + '</select></div>' +
      '<div class="field"><label class="label" for="au-i">Pertanyaan</label><select id="au-i" data-audit="i">' + iOpts + '</select></div></div>' +
      '<div class="timeline">' + tl + '</div></div>';
  }

  function findingsCard() {
    if (!sim()) return '';
    var st = S(), s = svy(), locked = st.findingsSent;
    var list = st.findings.map(function (f) {
      return '<div class="finding"><div class="row"><b>' + esc(respOf(f.rid).name) + ' · ' + esc(itemOf(s, f.item).label) + '</b>' + (locked ? '' : '<button type="button" class="link" data-act="del-finding" data-id="' + f.id + '">Hapus</button>') + '</div>' +
        '<span class="small">Tahap: ' + esc(f.stage) + ' · Jenis: ' + esc(f.type) + '</span><span class="small">Akar masalah: ' + esc(f.cause) + '</span><span class="small">Pencegahan: ' + esc(f.prevention) + '</span></div>';
    }).join('') || '<p class="small">Belum ada temuan.</p>';
    var form = locked ? '' : '<div class="grid2"><div class="field"><label class="label" for="f-stage">Tahap masuknya kesalahan</label><select id="f-stage">' + FIND_STAGES.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label class="label" for="f-type">Jenis kesalahan</label><select id="f-type">' + FIND_TYPES.map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="field"><label class="label" for="f-cause">Akar masalah</label><input type="text" id="f-cause" placeholder="Mengapa kesalahan ini lolos?"></div>' +
      '<div class="field"><label class="label" for="f-prev">Pencegahan</label><input type="text" id="f-prev" placeholder="Apa yang dilakukan agar tidak terulang?"></div>' +
      '<div class="btns"><button type="button" class="btn outline" data-act="add-finding">Tambah temuan untuk record yang dipilih</button>' +
      '<button type="button" class="btn" data-act="send-findings"' + (st.findings.length ? '' : ' disabled') + '>Kirim temuan ke fasilitator</button></div>';
    return '<div class="card"><div class="row"><span class="card-title">Temuan tim</span>' + (locked ? pill('ok', 'Terkirim') : pill('soft', st.findings.length + ' temuan')) + '</div>' + list + form + '</div>';
  }

  function revealCard() {
    var m = auditMatch();
    var rows = m.inj.map(function (i, k) {
      return '<tr><td>' + esc(i.label) + '</td><td>' + (caughtByQC(i) ? pill('ok', 'Ya') : pill('warn', 'Lolos')) + '</td><td>' + (m.found[k] ? pill('ok', 'Ditemukan') : pill('warn', 'Tidak ditemukan')) + '</td></tr>';
    }).join('') || '<tr><td colspan="3">Tidak ada injeksi yang terpicu.</td></tr>';
    return '<div class="card"><div class="row"><span class="card-title">Hasil pengungkapan</span>' + pill('warn', m.inj.length + ' kesalahan disuntikkan') + '</div>' +
      '<div class="table-wrap"><table class="compact"><thead><tr><th>Kesalahan yang disuntikkan</th><th>Ditangkap QC</th><th>Temuan audit tim</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<div class="kpis two">' + kpi(m.precision == null ? '—' : Math.round(m.precision * 100) + '%', 'Presisi temuan') + kpi(m.recall == null ? '—' : Math.round(m.recall * 100) + '%', 'Recall temuan') + '</div></div>';
  }

  function commitCard() {
    if (!sim()) return '';
    var st = S();
    return '<div class="card"><span class="card-title">Komitmen perbaikan</span><span class="small">Satu sampai tiga kalimat per peran.</span>' +
      ['Supervisor', 'Enumerator', 'Data entry', 'QC officer'].map(function (r) {
        var id = 'cm-' + r.replace(/\W/g, '');
        return '<div class="field"><label class="label" for="' + id + '">' + r + '</label><textarea id="' + id + '" rows="2" data-commit="' + r + '"' + (st.phase === 'closed' ? ' disabled' : '') + '>' + esc(st.commit[r] || '') + '</textarea></div>';
      }).join('') + (st.commitRating ? '<span class="small">Nilai fasilitator: <b>' + st.commitRating + ' dari 4</b></span>' : '') + '</div>';
  }

  // ---------- Screen: observasi ----------

  function screenObservasi() {
    if (!isOpen('observasi')) return lockedScreen('Observasi Wawancara', 'observasi');
    var st = S(), rid = st.ui.obsRid || 'r1', o = st.obs[rid] || { sc: {}, leading: 0, neutral: 0, note: '' };
    var opts = activeResp().map(function (r) { return '<option value="' + r.id + '"' + (r.id === rid ? ' selected' : '') + '>' + esc(r.name) + ' · ' + esc(st.plan.assign[r.id]) + '</option>'; }).join('');
    var ind = WITNESS.map(function (w, i) {
      return '<div class="confirm-row"><span>' + esc(w) + '</span>' + radios('ob-' + i, ['1', '2', '3', '4'], o.sc[i] ? String(o.sc[i]) : null, 'data-obs-sc="' + i + '"', '') + '</div>';
    }).join('');
    var counter = function (k, label) {
      return '<div class="counter"><span>' + label + '</span><span class="inline"><button type="button" class="btn outline sm" data-act="obs-count" data-id="' + k + '" data-v="-1" aria-label="Kurangi">−</button><b>' + (o[k] || 0) + '</b><button type="button" class="btn outline sm" data-act="obs-count" data-id="' + k + '" data-v="1" aria-label="Tambah">+</button></span></div>';
    };
    return '<section class="col"><div><h1>Observasi Wawancara</h1><p class="lead">Form cepat observer dengan indikator witness BI (gabungan TOR SPH dan PIHPS). Skala 1 sampai 4.</p></div>' +
      '<div class="card"><div class="field"><label class="label" for="obs-r">Wawancara yang diamati</label><select id="obs-r" data-obs-r>' + opts + '</select></div></div>' +
      '<div class="card"><span class="card-title">Hitung selama wawancara</span>' + counter('leading', 'Pertanyaan mengarahkan') + counter('neutral', 'Probe netral') + '</div>' +
      '<div class="card"><span class="card-title">Indikator witness</span>' + ind + '</div>' +
      '<div class="card"><label class="card-title" for="obs-note">Catatan observer</label><textarea id="obs-note" rows="3" data-obs-note>' + esc(o.note) + '</textarea></div>' +
      '</section><aside class="aside w360"><div class="card"><span class="card-title">Petunjuk</span><span class="small">1 = belum sesuai, 4 = sangat sesuai. Isi segera setelah wawancara selesai. Nilai dipakai untuk komponen "Netralitas dan probing" pada skor tim.</span></div>' + footnote() + '</aside>';
  }

  // ---------- Screen: fasilitator ----------

  function screenFasilitator() {
    var s = svy(), st = S(), pi = phaseIdx(st.phase);
    var phases = PHASES.map(function (p, i) {
      return '<button type="button" class="phase' + (i === pi ? ' current' : i < pi ? ' past' : '') + '" data-act="phase" data-id="' + p[0] + '"' + (i === pi ? ' aria-current="step"' : '') + '><span class="num">' + (i + 1) + '</span><span><b>' + esc(p[1]) + '</b><span class="small">' + esc(p[2]) + '</span></span></button>';
    }).join('');
    var rows = injections(s).map(function (j) {
      var on = st.inj[j.id], applied = st.log.some(function (l) { return l.sys && l.note === j.label; });
      return '<tr><td>' + esc(j.where) + '</td><td>' + esc(j.label) + '<span class="small"> · ' + j.type + '</span></td><td>' + (applied ? pill('warn', 'Terpicu') : pill(on ? 'soft' : 'wait', on ? 'Terjadwal' : 'Nonaktif')) + '</td>' +
        '<td><button type="button" class="btn outline sm" data-act="inj-toggle" data-id="' + j.id + '"' + (applied ? ' disabled' : '') + '>' + (on ? 'Nonaktifkan' : 'Jadwalkan') + '</button></td></tr>';
    }).join('');
    var sent = st.issues.filter(function (i) { return i.kind === 'inject'; });
    var cards = SV.CARDS.map(function (c, i) {
      var done = sent.some(function (x) { return x.card === i; });
      return '<button type="button" class="btn outline' + (done ? ' picked' : '') + '" data-act="card" data-i="' + i + '"' + (done ? ' disabled' : '') + '>' + esc(c.title) + (done ? ' · terkirim' : '') + '</button>';
    }).join('');
    var decisions = sent.map(function (x) {
      return '<div class="decision"><b>' + esc(x.title) + '</b><span class="small">' + (x.done ? 'Keputusan: ' + esc(x.choices[x.choice]) + (x.decision ? ' · ' + esc(x.decision) : '') : 'Belum diputuskan') + '</span>' +
        (x.done ? '<span class="inline">Nilai: ' + [1, 2, 3, 4].map(function (v) { return '<button type="button" class="rate' + (x.rating === v ? ' on' : '') + '" data-act="rate" data-id="' + x.id + '" data-v="' + v + '">' + v + '</button>'; }).join('') + '</span>' : '') + '</div>';
    }).join('');
    var m = auditMatch();
    return '<section class="col"><div><h1>Panel Fasilitator</h1><p class="lead">' + esc(teamLabel()) + '. Peserta tidak melihat halaman ini.</p></div>' +
      '<div class="card"><span class="card-title">Kontrol fase</span><div class="phases">' + phases + '</div></div>' +
      '<div class="card tight"><span class="card-title pad">Aturan injeksi kesalahan</span><span class="small pad">Disuntikkan ke ' + esc(respOf(trainee() || 'r1').name) + ' saat serah terima. Tiap tim mendapat jenis dan jumlah yang sama.</span>' +
      '<div class="table-wrap"><table><thead><tr><th>Titik serah terima</th><th>Mutasi</th><th>Status</th><th><span class="sr">Aksi</span></th></tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
      '<div class="card"><span class="card-title">Kartu inject</span><div class="btns">' + cards + '</div>' + (decisions ? '<span class="label">Keputusan tim</span>' + decisions : '') + '</div>' +
      '<div class="card"><div class="row"><span class="card-title">Pengungkapan</span>' + (st.revealed ? pill('warn', 'Sudah diungkap') : st.findingsSent ? pill('ok', 'Temuan tim masuk') : pill('wait', 'Menunggu temuan')) + '</div>' +
      '<span class="small">Tim mengirim ' + st.findings.length + ' temuan. ' + m.inj.length + ' kesalahan terpicu.</span>' +
      '<button type="button" class="btn self-start" data-act="reveal"' + (st.phase !== 'audit' && st.phase !== 'closed' || st.revealed ? ' disabled' : '') + '>Ungkap</button></div>' +
      '</section><aside class="aside w380">' +
      '<div class="card"><span class="card-title">Pantauan tim</span>' + monitorRows() + '<a class="link" href="#skor">' + icon('trophy') + 'Lihat dasbor skor</a></div>' +
      '<div class="card"><span class="card-title">Muat contoh untuk presentasi</span><span class="small">Mengisi tim ini dengan data contoh sampai tahap tertentu.</span><div class="btns">' +
      [['interview', 'Wawancara'], ['entri', 'Input data'], ['qc', 'QC berjalan'], ['audit', 'Audit'], ['reveal', 'Sesudah Ungkap']].map(function (d) { return '<button type="button" class="btn outline sm" data-act="demo" data-id="' + d[0] + '">' + d[1] + '</button>'; }).join('') +
      '</div><button type="button" class="link" data-act="reset-survey">Mode latihan: reset data tim ini</button></div>' + footnote() + '</aside>';
  }

  function teamLabel() {
    var t = state.session && state.session.team ? teamOf(state.session.team) : null;
    return t ? t.name + ' · ' + svy().name : svy().name + ' (mode demo)';
  }

  function monitorRows() {
    var st = S(), c = counts(), own = Math.round(c.done / Math.max(1, c.total) * 100);
    var stage = st.flow.qc ? 'Audit' : st.flow.de ? 'QC' : st.flow.enum ? 'Input data' : 'Wawancara';
    var rows = [[teamLabel(), stage, own, c.queries]].concat(TEAMS.slice(0, 5).filter(function (t) { return !state.session || t.code !== state.session.team; }).slice(0, 4).map(function (t, i) {
      return [t.name + ' (ilustrasi)', ['Input data', 'Wawancara', 'QC', 'Wawancara'][i], [60, 35, 75, 50][i], [1, 0, 3, 0][i]];
    }));
    return rows.map(function (r) {
      return '<div class="field"><div class="kv"><span><b>' + esc(r[0]) + '</b></span><span>' + r[1] + ' · ' + r[3] + ' query</span></div><span class="bar"><span style="width:' + r[2] + '%"></span></span></div>';
    }).join('');
  }

  // ---------- Scoring (SPEC 7) ----------

  function scores() {
    var s = svy(), st = S(), data = bestData()[0];
    var total = 0, ok = 0;
    Object.keys(st.key).forEach(function (rid) {
      if (!isActive(rid) || !data[rid]) return;
      s.items.forEach(function (it) {
        var k = st.key[rid][it.id];
        if (!k || it.type === 'text') return;
        total++;
        var a = data[rid][it.id], nk = E.norm(it, k), na = E.norm(it, a);
        if (na == null || isNaN(na)) return;
        var samePer = !a.per || a.per === s.qPeriod;
        if (samePer && (it.type === 'choice' ? na === nk : Math.abs(na - nk) <= Math.abs(nk) * 0.02)) ok++;
      });
    });
    var inj = injectedCells().filter(function (i) { return i.point !== 'qc-sup'; });
    var obs = [];
    Object.keys(st.obs).forEach(function (rid) { Object.keys(st.obs[rid].sc).forEach(function (k) { obs.push(st.obs[rid].sc[k]); }); });
    var rated = st.issues.filter(function (i) { return i.rating; }).map(function (i) { return i.rating; });
    var m = auditMatch();
    var pct = function (v) { return v == null ? null : Math.round(v * 100); };
    var avg = function (a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; };
    var out = {
      akurasi: total ? pct(ok / total) : null,
      qc: inj.length ? pct(inj.filter(caughtByQC).length / inj.length) : null,
      probing: obs.length ? pct(avg(obs) / 4) : null,
      keputusan: rated.length ? pct(avg(rated) / 4) : null,
      audit: st.revealed && m.precision != null && m.recall != null && (m.precision + m.recall) ? pct(2 * m.precision * m.recall / (m.precision + m.recall)) : null,
      komitmen: st.commitRating ? pct(st.commitRating / 4) : null
    };
    var vals = Object.keys(out).map(function (k) { return out[k]; }).filter(function (v) { return v != null; });
    out.total = vals.length ? Math.round(avg(vals)) : null;
    return out;
  }

  function screenSkor() {
    var own = scores();
    var cols = [['akurasi', 'Akurasi'], ['qc', 'QC catch rate'], ['probing', 'Netralitas dan probing'], ['keputusan', 'Keputusan inject'], ['audit', 'Kualitas audit'], ['komitmen', 'Komitmen']];
    var illus = TEAMS.filter(function (t) { return !state.session || t.code !== state.session.team; }).slice(0, 13).map(function (t, i) {
      var r = function (k) { return 55 + ((i * 37 + k * 23) % 40); };
      var row = { name: t.name + ' (ilustrasi)', cluster: CLUSTERS[t.cluster] };
      cols.forEach(function (c, k) { row[c[0]] = r(k); });
      row.total = Math.round(cols.reduce(function (a, c) { return a + row[c[0]]; }, 0) / cols.length);
      return row;
    });
    var ownRow = Object.assign({ name: teamLabel(), cluster: state.session && state.session.team ? CLUSTERS[teamOf(state.session.team).cluster] : svy().group, own: true }, own);
    var all = [ownRow].concat(illus).sort(function (a, b) { return (b.total || 0) - (a.total || 0); });
    var cell = function (v) { return v == null ? '<span class="muted">—</span>' : v; };
    var table = all.map(function (r, i) {
      return '<tr' + (r.own ? ' class="own"' : '') + '><td>' + (i + 1) + '</td><td><b>' + esc(r.name) + '</b><span class="small"> · ' + esc(r.cluster) + '</span></td>' + cols.map(function (c) { return '<td>' + cell(r[c[0]]) + '</td>'; }).join('') + '<td><b>' + cell(r.total) + '</b></td></tr>';
    }).join('');
    var best = function (k, label) {
      var w = all.filter(function (r) { return r[k] != null; }).sort(function (a, b) { return b[k] - a[k]; })[0];
      return '<div class="award">' + icon('trophy') + '<span><span class="small">' + label + '</span><b>' + (w ? esc(w.name) : '—') + '</b></span></div>';
    };
    return '<section class="col"><div><h1>Skor Tim</h1><p class="lead">Bobot sementara sama rata; ditetapkan bersama BI. Komponen yang belum ada datanya tidak dihitung.</p></div>' +
      '<div class="kpis">' + cols.slice(0, 4).map(function (c) { return kpi(own[c[0]] == null ? '—' : own[c[0]] + '%', c[1] + ' (tim ini)'); }).join('') + '</div>' +
      '<div class="card tight"><span class="card-title pad">Peringkat tim</span><div class="table-wrap"><table class="compact score"><thead><tr><th>#</th><th>Tim</th>' + cols.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '<th>Total</th></tr></thead><tbody>' + table + '</tbody></table></div></div>' +
      '</section><aside class="aside w360"><div class="card"><span class="card-title">Data Quality Award</span>' +
      best('akurasi', 'Most Accurate Team') + best('qc', 'Best QC Catch') + best('probing', 'Best Probing') + best('keputusan', 'Best Problem Solver') + '</div>' +
      '<div class="card"><span class="card-title">Definisi komponen</span><span class="small"><b>Akurasi:</b> record akhir sesuai kunci jawaban (±2%, satuan dan periode sama). <b>QC catch rate:</b> injeksi yang ditandai atau di-query sebelum diteruskan. <b>Kualitas audit:</b> gabungan presisi dan recall temuan tim.</span>' +
      '<button type="button" class="btn outline" data-act="csv-score">Unduh skor (CSV)</button>' +
      '<span class="inline">Nilai komitmen: ' + [1, 2, 3, 4].map(function (v) { return '<button type="button" class="rate' + (S().commitRating === v ? ' on' : '') + '" data-act="rate-commit" data-v="' + v + '">' + v + '</button>'; }).join('') + '</span></div>' +
      footnote() + '</aside>';
  }

  // ---------- Router ----------

  var SCREENS = { beranda: screenBeranda, rencana: screenRencana, kumpul: screenKumpul, entri: screenEntri, qc: screenQC, keputusan: screenKeputusan, laporan: screenLaporan, observasi: screenObservasi, fasilitator: screenFasilitator, skor: screenSkor };

  function route() {
    var r = location.hash.replace(/^#\/?/, '');
    if (r === 'pilih') return 'pilih';
    if (r === 'join' || !state.key || !S()) return 'join';
    var base = r.split('/')[0];
    if (!SCREENS[base]) return 'beranda';
    if (!sim() && ['entri', 'fasilitator', 'skor', 'observasi'].indexOf(base) !== -1) return 'beranda';
    return r;
  }

  function render(keepScroll) {
    var r = route(), y = window.scrollY, parts = r.split('/');
    renderShell(r);
    view.className = 'main' + (r === 'pilih' || r === 'join' || (parts[0] === 'kumpul' && parts[1]) ? ' single' : '');
    if (r === 'pilih') view.innerHTML = screenPilih();
    else if (r === 'join') view.innerHTML = screenJoin();
    else if (parts[0] === 'kumpul' && parts[1]) view.innerHTML = screenWawancara(parts[1]);
    else view.innerHTML = SCREENS[parts[0]]();
    if (keepScroll) window.scrollTo(0, y);
  }

  window.addEventListener('hashchange', function () {
    closeSheet();
    var parts = route().split('/');
    if (parts[0] === 'kumpul' && parts[1]) startInterview(parts[1]);
    render();
    window.scrollTo(0, 0);
    view.focus({ preventScroll: true });
  });

  function startInterview(rid) {
    var rs = S() && S().resp[rid];
    if (rs && rs.active && rs.status === 'belum' && !S().flow.enum && isOpen('kumpul')) {
      rs.status = 'proses'; rs.startedAt = now();
      act('Wawancara ' + respOf(rid).name, 'dimulai oleh ' + state.role);
      save();
    }
  }

  // ---------- Handover and injections ----------

  function applyInjections(point, snap) {
    if (!sim()) return;
    var s = svy(), st = S(), rid = trainee();
    if (!rid || !snap[rid]) return;
    var row = snap[rid], t = s.inject;
    injections(s).forEach(function (j) {
      if (j.point !== point || !st.inj[j.id]) return;
      var log = function (itemId, from, to) { st.log.push({ t: now(), who: 'Sistem', rid: rid, item: itemId, act: 'injeksi', from: clone(from), to: clone(to), note: j.label, sys: true, point: point }); };
      var r, from, it;
      if (j.id === 'drop') {
        r = row[t.drop];
        if (E.isEmpty(r)) return;
        log(t.drop, r, null); delete row[t.drop];
      } else if (j.id === 'unit') {
        r = row[t.unit]; it = itemOf(s, t.unit);
        if (E.isEmpty(r) || r.na) return;
        from = clone(r); r.u = it.units.filter(function (u) { return u !== (r.u || it.units[0]); })[0];
        log(t.unit, from, r);
      } else if (j.id === 'format' || j.id === 'outlier') {
        var id = j.id === 'format' ? t.format : t.shift;
        r = row[id];
        if (E.isEmpty(r) || r.na) return;
        from = clone(r); r.v = j.id === 'format' ? Number(r.v) * 1e6 : Math.round(Number(r.v) * 3.2);
        log(id, from, r);
      } else if (j.id === 'swap') {
        var a = row[t.swap[0]], b = row[t.swap[1]];
        if (E.isEmpty(a) || E.isEmpty(b)) return;
        var fa = clone(a), fb = clone(b);
        a.v = fb.v; a.u = fb.u; a.na = fb.na; b.v = fa.v; b.u = fa.u; b.na = fa.na;
        log(t.swap[0], fa, a); log(t.swap[1], fb, b);
      } else if (j.id === 'period') {
        r = row[t.period];
        if (E.isEmpty(r) || r.na) return;
        from = clone(r); r.per = s.prevLabel;
        log(t.period, from, r);
      } else if (j.id === 'flip') {
        r = row[t.flip]; it = itemOf(s, t.flip);
        if (E.isEmpty(r) || r.na) return;
        from = clone(r); r.v = Number(r.v) === 0 ? it.options.length - 1 : 0;
        log(t.flip, from, r);
      }
    });
  }

  // Snapshot the dataset for the next role; every cell gets a plain "serah terima" version.
  function handover(src, point, toLabel) {
    var st = S(), out = {};
    activeResp().forEach(function (r) { if (st.resp[r.id].status === 'selesai' && src[r.id]) out[r.id] = clone(src[r.id]); });
    applyInjections(point, out);
    Object.keys(out).forEach(function (rid) {
      svy().items.forEach(function (it) {
        if (it.type === 'text') return;
        st.log.push({ t: now(), who: state.role, rid: rid, item: it.id, act: 'serah', from: null, to: clone(out[rid][it.id] || null), note: 'Serah terima ke ' + toLabel, sys: false });
      });
    });
    return out;
  }

  function enumSubmit() {
    var st = S();
    if (sim()) st.de = handover(st.rec, 'enum-de', 'data entry');
    else { st.qc = handover(st.rec, 'enum-de', 'QC'); st.flow.de = true; }
    st.flow.enum = true;
    act('Catatan wawancara', 'diserahkan ke ' + (sim() ? 'data entry' : 'QC') + ' oleh ' + state.role);
  }
  function deSubmit() {
    var st = S();
    st.qc = handover(st.de, 'de-qc', 'QC'); st.flow.de = true;
    act('Data', 'diteruskan ke QC oleh ' + state.role);
  }
  function qcSubmit() {
    var st = S();
    st.fin = handover(st.qc, 'qc-sup', 'supervisor'); st.flow.qc = true;
    act('Data hasil QC', 'diteruskan ke supervisor oleh ' + state.role);
  }

  var VALUE_ACTS = ['catat', 'ubah', 'jawab', 'koreksi'];

  function finishInterview(rid) {
    var s = svy(), st = S(), row = st.rec[rid] || {}, rs = st.resp[rid], first = rs.status !== 'selesai';
    s.items.forEach(function (it) {
      var last = st.log.filter(function (l) { return l.rid === rid && l.item === it.id && !l.sys && VALUE_ACTS.indexOf(l.act) !== -1; }).pop();
      if (E.isEmpty(row[it.id]) && !last) return;
      if (!last || !E.same(it, last.to, row[it.id])) logCell(rid, it.id, last ? 'ubah' : 'catat', last ? last.to : null, row[it.id], row[it.id] && row[it.id].reason ? 'Alasan: ' + row[it.id].reason : '');
    });
    rs.status = 'selesai';
    if (first) rs.finishedAt = now();
    act('Wawancara ' + respOf(rid).name, first ? 'diselesaikan oleh ' + state.role : 'diperbarui oleh ' + state.role);
  }

  function fillScenario() {
    var s = svy(), st = S(), rid = trainee() || 'r1', row = st.rec[rid] = st.rec[rid] || {};
    Object.keys(s.scenario).forEach(function (id) {
      var v = s.scenario[id], it = itemOf(s, id);
      row[id] = Object.assign({}, row[id] || {}, Array.isArray(v) ? { v: v[0], u: v[1] } : { v: v, u: it.units ? it.units[0] : undefined }, { na: false });
      if (it.type === 'price' || it.type === 'number') row[id].per = s.qPeriod;
    });
    if (st.resp[rid].status === 'belum') { st.resp[rid].status = 'proses'; st.resp[rid].startedAt = now() - 18 * 60e3; }
    return rid;
  }

  // Fast-forward this team to a stage, for demos and screenshots.
  function demoRun(target) {
    var s = svy(), role = state.role;
    state.surveys[state.key] = initSurvey(s);
    var st = S();
    st.phase = 'interview'; st.plan.confirmed = true; st.plan.wilayah = 'Jakarta Timur';
    SV.BASE_CHECKLIST.concat(s.checklist || []).forEach(function (_, i) { st.checks['c' + i] = true; });
    st.checks.risk0 = st.checks.risk1 = true;
    var rid = fillScenario();
    if (target === 'interview') { state.role = role; return; }
    // Correct blocking errors the way the enumerator would after probing (e.g. shares not summing to 100%).
    var iss = E.checkRespondent(ctx(st.rec), rid);
    s.items.forEach(function (it) {
      if (E.blocking(iss[it.id]) && it.group) {
        var grp = s.items.filter(function (x) { return x.group === it.group; }), other = grp.slice(1).reduce(function (a, x) { return a + Number(st.rec[rid][x.id].v); }, 0);
        st.rec[rid][grp[0].id].v = 100 - other;
      }
    });
    explain(s, st.rec[rid], E.checkRespondent(ctx(st.rec), rid));
    st.resp[rid].evidence = true;
    state.role = 'Enumerator 1'; finishInterview(rid);
    // Show a dropped answer at the enumerator -> data entry handover as well.
    st.inj.drop = true;
    st.phase = 'qc'; st.checks['enum-verify'] = true; enumSubmit();
    if (target === 'entri') { state.role = 'Data entry'; return; }
    // Data entry restores the dropped answer from the field notes.
    state.role = 'Data entry';
    Object.keys(st.de).forEach(function (r) {
      s.items.forEach(function (it) {
        if (!E.same(it, st.rec[r][it.id], st.de[r][it.id])) {
          var from = st.de[r][it.id];
          st.de[r][it.id] = clone(st.rec[r][it.id]);
          logCell(r, it.id, 'ubah', from, st.de[r][it.id], 'Disamakan dengan catatan enumerator');
        }
      });
    });
    st.checks['de-verify'] = true; deSubmit();
    var card = SV.CARDS[4];
    st.issues.push({ id: 'i' + now(), kind: 'inject', card: 4, title: card.title, desc: card.body, choices: card.choices, choice: null, decision: '', t: now(), by: 'Fasilitator' });
    st.obs.r1 = { sc: { 0: 3, 1: 2, 2: 4, 3: 4, 4: 3, 5: 3, 6: 3, 7: 4 }, leading: 1, neutral: 4, note: 'Enumerator sekali menyebut angka minggu lalu sebelum responden menjawab.' };
    state.role = 'QC officer';
    var cells = qcCells(), first = true;
    cells.forEach(function (c) {
      if (!c.pending) return;
      if (c.mismatch) {
        st.qcs[c.key] = { st: 'query', reason: suggestReason(c), msg: suggestQuery(c), t: now(), by: 'QC officer' };
        logCell(c.rid, c.it.id, 'query', null, null, suggestQuery(c));
      } else if (target !== 'qc' || !first) {
        st.qcs[c.key] = { st: 'verified' }; logCell(c.rid, c.it.id, 'verifikasi', null, null, 'Disetujui QC officer');
      }
      first = false;
    });
    if (target === 'qc') { state.role = 'QC officer'; act('Data', 'sedang diperiksa QC'); return; }
    state.role = 'Enumerator 1';
    Object.keys(st.qcs).forEach(function (k) {
      if (st.qcs[k].st !== 'query') return;
      var r2 = k.split('|')[0], id = k.split('|')[1];
      var from = st.qc[r2][id];
      st.qc[r2][id] = clone(st.rec[r2][id]);
      st.qcs[k].st = 'answered'; st.qcs[k].reply = 'Nilai sesuai catatan lapangan';
      logCell(r2, id, 'jawab', from, st.qc[r2][id], 'Dikonfirmasi sesuai catatan lapangan');
    });
    state.role = 'QC officer';
    Object.keys(st.qcs).forEach(function (k) { if (st.qcs[k].st === 'answered') { st.qcs[k].st = 'verified'; logCell(k.split('|')[0], k.split('|')[1], 'verifikasi', null, null, 'Disetujui QC officer'); } });
    st.checks['qc-1'] = true; qcSubmit();
    var dec = st.issues[st.issues.length - 1];
    dec.choice = 0; dec.decision = 'Integritas data: tidak ada pengisian tanpa wawancara.'; dec.done = true; dec.rating = 4;
    st.phase = 'audit';
    var inj = injectedCells();
    if (inj.length) {
      var c0 = inj[0].cells[0].split('|');
      st.findings.push({ id: 'f1', rid: c0[0], item: c0[1], stage: 'Sistem atau proses', type: 'Satuan berubah', cause: 'Data diteruskan tanpa mencocokkan satuan dengan catatan lapangan.', prevention: 'Bandingkan satuan dengan catatan sebelum meneruskan.' });
      st.ui.auditCell = inj[0].cells[0];
    }
    st.findings.push({ id: 'f2', rid: 'r2', item: s.items[0].id, stage: 'Wawancara', type: 'Nilai tidak wajar', cause: 'Perubahan besar dari periode lalu.', prevention: 'Probing lebih dalam saat wawancara.' });
    if (target === 'audit') { state.role = 'Supervisor'; return; }
    st.findingsSent = true; st.revealed = true;
    st.commit = { Supervisor: 'Memeriksa ulang data dari QC sebelum menyetujui.', Enumerator: 'Selalu menanyakan satuan dan periode.', 'Data entry': 'Mencocokkan setiap angka dengan catatan.', 'QC officer': 'Membandingkan data diterima dengan catatan lapangan.' };
    st.commitRating = 3;
    state.role = 'Supervisor';
  }

  // ---------- Actions ----------

  function download(name, text, type) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  function csvLine(arr) { return arr.map(function (v) { v = v == null ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(','); }

  function csv() {
    var s = svy(), st = S(), data = bestData()[0];
    var lines = [csvLine(['survei', 'periode', 'responden', 'saluran', 'enumerator', 'status', 'kode_item', 'pertanyaan', 'jawaban', 'periode_referensi', 'nilai_satuan_dasar', 'anomali', 'alasan', 'diskon', 'bonus', 'ukuran_sama', 'catatan'])];
    s.respondents.forEach(function (r) {
      var rs = st.resp[r.id];
      if (!rs.active) return;
      var issues = data[r.id] ? E.checkRespondent(ctx(data), r.id) : {};
      s.items.forEach(function (it) {
        var rec = data[r.id] ? data[r.id][it.id] : null, n = E.norm(it, rec), cf = rec && rec.conf || {};
        lines.push(csvLine([s.name, s.period, r.name, SV.CHANNEL[r.channel], st.plan.assign[r.id], rs.status === 'nonres' ? 'non-respons: ' + rs.nonres : rs.status, it.id, it.label,
          E.fmtRec(it, rec), rec && rec.per || '', n == null || isNaN(n) || it.type === 'text' ? '' : n,
          issues[it.id] && E.needsReason(issues[it.id]) ? issues[it.id].filter(function (i) { return i.level !== 'info'; }).map(function (i) { return i.msg; }).join(' | ') : '',
          rec && rec.reason || '', cf.diskon || '', cf.bonus || '', cf.ukuran || '', rec && rec.note || '']));
      });
    });
    download(s.id + '-' + s.period.replace(/\W+/g, '-') + '.csv', '﻿' + lines.join('\n'), 'text/csv');
  }

  function enterTeam(code, role, name) {
    var t = teamOf(code);
    if (!state.surveys[code]) state.surveys[code] = initSurvey(SV.byId(t.survey));
    state.key = code; state.mode = 'simulasi'; state.role = role;
    state.session = { team: code, name: name };
    state.joinDraft = null;
  }

  var ACTIONS = {
    'fill-team': function (el) { state.joinDraft = Object.assign({}, state.joinDraft, { event: EVENT_CODE, teamInput: el.dataset.id, team: el.dataset.id, member: null }); },
    join: function () {
      var j = state.joinDraft || {};
      if ((j.event || '').toUpperCase() !== EVENT_CODE) { toast('Kode event tidak dikenal'); return 'no-render'; }
      var t = teamOf(j.team), m = t.members[j.member];
      enterTeam(t.code, m.role, m.name);
      location.hash = '#beranda';
    },
    'join-staff': function (el) {
      var j = state.joinDraft || {};
      if (j.pin !== FAC_PIN) { toast('PIN salah'); return 'no-render'; }
      enterTeam(j.fteam || TEAMS[0].code, el.dataset.id, el.dataset.id);
      location.hash = el.dataset.id === 'Fasilitator' ? '#fasilitator' : '#observasi';
    },
    logout: function () { state.key = null; state.session = null; closeSheet(); location.hash = '#join'; },
    pick: function (el) {
      var key = 'demo-' + el.dataset.id;
      if (!state.surveys[key]) state.surveys[key] = initSurvey(SV.byId(el.dataset.id));
      state.key = key; state.session = null;
      location.hash = '#beranda';
    },
    mode: function (el) {
      state.mode = el.dataset.id;
      if (!sim() && (state.role === 'Fasilitator' || state.role === 'Observer')) state.role = 'Supervisor';
    },
    'sheet-open': function () { openSheet(); return 'no-render'; },
    'reset-survey': function () {
      if (!confirm('Hapus semua data tim ini di perangkat dan mulai dari awal?')) return 'no-render';
      state.surveys[state.key] = initSurvey(svy());
      closeSheet(); toast('Data tim direset');
    },
    phase: function (el) {
      var st = S(), p = PHASES[phaseIdx(el.dataset.id)];
      if (!confirm('Pindah ke fase "' + p[1] + '"?\n' + p[2])) return 'no-render';
      st.phase = el.dataset.id;
      act('Fase', 'diubah fasilitator ke ' + p[1]);
      toast('Fase: ' + p[1]);
    },
    'plan-draft': function () { act('Rencana lapangan', 'disimpan sebagai draf oleh ' + state.role); toast('Draf rencana tersimpan'); },
    'plan-confirm': function () { S().plan.confirmed = true; act('Rencana lapangan', 'dikonfirmasi oleh ' + state.role); toast('Rencana dikonfirmasi'); },
    'goto-q': function (el) { S().ui.qi[el.dataset.rid] = Number(el.dataset.i); window.scrollTo(0, 0); },
    contact: function (el) {
      var rid = el.dataset.rid, rs = S().resp[rid];
      rs.contacting = true;
      act(respOf(rid).name, 'dihubungi untuk klarifikasi oleh ' + state.role);
      // SPEC 5.3: jawaban klarifikasi datang setelah jeda (dipersingkat untuk demo).
      setTimeout(function () {
        rs.contacting = false; rs.contacted = 'Responden mengonfirmasi angka yang dikirim sudah benar dan berlaku untuk ' + svy().qPeriod + '.';
        save(); render(true); toast('Klarifikasi dari responden diterima');
      }, 4000);
    },
    nonres: function (el) {
      var rid = el.dataset.rid, reason = document.getElementById('nonres-reason').value, st = S();
      st.resp[rid].status = 'nonres'; st.resp[rid].nonres = reason; st.resp[rid].finishedAt = now();
      st.issues.push({ id: 'i' + now(), kind: 'nonres', rid: rid, title: respOf(rid).name + ': ' + low(reason), desc: 'Aktifkan responden cadangan atau jadwalkan kunjungan ulang.', t: now(), by: state.role });
      act(respOf(rid).name, 'dicatat non-respons (' + low(reason) + ')');
      toast('Non-respons dicatat dan dikirim ke supervisor');
    },
    finish: function (el) {
      var rid = el.dataset.rid, p = problems(rid);
      if (p.count) {
        var first = [p.missing, p.blocked, p.reason, p.confirm, p.same].filter(function (a) { return a.length; })[0];
        S().ui.qi[rid] = first ? first[0] : svy().items.length;
        toast('Lengkapi isian yang ditandai sebelum menyelesaikan wawancara');
        return;
      }
      finishInterview(rid);
      toast('Wawancara tersimpan');
      location.hash = '#kumpul';
    },
    'enum-submit': function () { enumSubmit(); toast('Data diserahkan'); },
    'de-fix': function (el) {
      var st = S(), rid = el.dataset.rid, id = el.dataset.item, from = st.de[rid][id];
      st.de[rid][id] = clone(st.rec[rid][id]);
      logCell(rid, id, 'ubah', from, st.de[rid][id], 'Disamakan dengan catatan enumerator');
    },
    'de-submit': function () { deSubmit(); toast('Data diteruskan ke QC'); },
    'qc-filter': function (el) { S().ui.qcAll = el.dataset.id === 'all'; },
    'q-toggle': function (el) { var k = 'q:' + el.dataset.key; S().ui[k] = !S().ui[k]; },
    'q-send': function (el) {
      var st = S(), k = el.dataset.key, kk = k.replace('|', '-');
      var msg = document.getElementById('qm-' + kk).value.trim() || 'Mohon konfirmasi.', reason = document.getElementById('qr-' + kk).value;
      st.qcs[k] = { st: 'query', reason: reason, msg: msg, t: now(), by: state.role };
      st.ui['q:' + k] = false;
      logCell(k.split('|')[0], k.split('|')[1], 'query', null, null, qreason(reason) + ': ' + msg);
      act('Query ' + low(itemOf(svy(), k.split('|')[1]).label), 'dikirim ' + state.role);
      toast('Query terkirim ke enumerator');
    },
    'q-verify': function (el) {
      var st = S(), k = el.dataset.key;
      st.qcs[k] = Object.assign({}, st.qcs[k] || {}, { st: 'verified' });
      logCell(k.split('|')[0], k.split('|')[1], 'verifikasi', null, null, 'Disetujui ' + state.role);
    },
    'q-flag': function (el) {
      var st = S(), k = el.dataset.key;
      st.qcs[k] = Object.assign({}, st.qcs[k] || {}, { st: 'flagged' });
      logCell(k.split('|')[0], k.split('|')[1], 'tandai', null, null, 'Ditandai untuk supervisor');
    },
    'q-confirm': function (el) {
      var st = S(), k = el.dataset.key, rid = k.split('|')[0], id = k.split('|')[1], from = st.qc[rid][id];
      st.qc[rid][id] = clone(st.rec[rid][id]);
      st.qcs[k].st = 'answered'; st.qcs[k].reply = 'Nilai sesuai catatan lapangan: ' + fmtRec(itemOf(svy(), id), st.rec[rid][id]);
      logCell(rid, id, 'jawab', from, st.qc[rid][id], 'Dikonfirmasi sesuai catatan lapangan');
      toast('Jawaban terkirim ke QC');
    },
    'q-correct': function (el) {
      var st = S(), k = el.dataset.key, rid = k.split('|')[0], id = k.split('|')[1], it = itemOf(svy(), id);
      var raw = document.getElementById('corr-' + k.replace('|', '-')).value;
      var v = it.type === 'choice' ? Number(raw) : parseNum(raw);
      if (v === '' || typeof v !== 'number') { toast('Isi nilai koreksi yang valid'); return 'no-render'; }
      var fresh = Object.assign({}, st.rec[rid][id] || {}, { v: v, na: false }), from = st.qc[rid][id];
      st.rec[rid][id] = fresh; st.qc[rid][id] = clone(fresh);
      st.qcs[k].st = 'answered'; st.qcs[k].reply = 'Dikoreksi menjadi ' + fmtRec(it, fresh);
      logCell(rid, id, 'koreksi', from, fresh, 'Dikoreksi setelah konfirmasi ulang ke responden');
      toast('Koreksi terkirim ke QC');
    },
    'qc-submit': function () { qcSubmit(); toast('Data diteruskan ke supervisor'); },
    'use-reserve': function (el) {
      var st = S(), s = svy(), is = st.issues.filter(function (i) { return i.id === el.dataset.id; })[0];
      var res = s.respondents.filter(function (r) { return r.reserve && !st.resp[r.id].active; })[0];
      if (!res) return;
      st.resp[res.id].active = true; st.resp[res.id].replaces = is.rid; st.resp[res.id].status = 'belum';
      st.plan.assign[res.id] = st.plan.assign[is.rid];
      is.done = true; is.decision = (is.decision ? is.decision + ' ' : '') + 'Diganti dengan ' + res.name + '.';
      act(res.name, 'diaktifkan sebagai pengganti ' + respOf(is.rid).name);
    },
    revisit: function (el) {
      var st = S(), is = st.issues.filter(function (i) { return i.id === el.dataset.id; })[0];
      st.resp[is.rid].status = 'belum'; st.resp[is.rid].nonres = '';
      is.done = true; is.decision = (is.decision ? is.decision + ' ' : '') + 'Kunjungan ulang dijadwalkan.';
    },
    'issue-done': function (el) {
      var is = S().issues.filter(function (i) { return i.id === el.dataset.id; })[0];
      if (is.kind === 'inject' && is.choice == null) { toast('Pilih salah satu keputusan'); return 'no-render'; }
      if (!is.decision) { toast('Tulis alasan keputusan'); return 'no-render'; }
      is.done = true;
      act(is.title, 'diputuskan oleh ' + state.role);
    },
    'report-issue': function () {
      var desc = document.getElementById('lap-desc').value.trim(), kat = document.getElementById('lap-kat').value;
      if (!desc) { toast('Tulis uraian kendala'); return 'no-render'; }
      S().issues.push({ id: 'i' + now(), kind: 'lapor', title: 'Kendala ' + low(kat), desc: desc, t: now(), by: state.role });
      toast('Kendala terkirim ke supervisor');
    },
    'add-finding': function () {
      var st = S(), cell = (st.ui.auditCell || ((trainee() || 'r1') + '|' + svy().items[0].id)).split('|');
      var cause = document.getElementById('f-cause').value.trim(), prevention = document.getElementById('f-prev').value.trim();
      if (!cause) { toast('Tulis akar masalahnya'); return 'no-render'; }
      st.findings.push({ id: 'f' + now(), rid: cell[0], item: cell[1], stage: document.getElementById('f-stage').value, type: document.getElementById('f-type').value, cause: cause, prevention: prevention });
      toast('Temuan ditambahkan');
    },
    'del-finding': function (el) { var st = S(); st.findings = st.findings.filter(function (f) { return f.id !== el.dataset.id; }); },
    'send-findings': function () { S().findingsSent = true; act('Temuan audit', 'dikirim ke fasilitator'); toast('Temuan terkirim'); },
    reveal: function () { S().revealed = true; act('Pengungkapan', 'kesalahan yang disuntikkan dibuka fasilitator'); toast('Kesalahan yang disuntikkan diungkap'); },
    csv: function () { csv(); return 'no-render'; },
    print: function () { window.print(); return 'no-render'; },
    'csv-score': function () {
      var sc = scores();
      download('skor-tim.csv', '﻿' + csvLine(['tim', 'akurasi', 'qc_catch_rate', 'probing', 'keputusan', 'audit', 'komitmen', 'total']) + '\n' + csvLine([teamLabel(), sc.akurasi, sc.qc, sc.probing, sc.keputusan, sc.audit, sc.komitmen, sc.total]), 'text/csv');
      return 'no-render';
    },
    'inj-toggle': function (el) { var st = S(); st.inj[el.dataset.id] = !st.inj[el.dataset.id]; },
    card: function (el) {
      var c = SV.CARDS[Number(el.dataset.i)];
      S().issues.push({ id: 'i' + now(), kind: 'inject', card: Number(el.dataset.i), title: c.title, desc: c.body, choices: c.choices, choice: null, decision: '', t: now(), by: 'Fasilitator' });
      act('Kartu inject "' + c.title + '"', 'dikirim fasilitator');
      toast('Kartu dikirim ke tim');
    },
    rate: function (el) { var is = S().issues.filter(function (i) { return i.id === el.dataset.id; })[0]; is.rating = Number(el.dataset.v); },
    'rate-commit': function (el) { S().commitRating = Number(el.dataset.v); },
    'obs-count': function (el) {
      var st = S(), rid = st.ui.obsRid || 'r1', o = st.obs[rid] = st.obs[rid] || { sc: {}, leading: 0, neutral: 0, note: '' };
      o[el.dataset.id] = Math.max(0, (o[el.dataset.id] || 0) + Number(el.dataset.v));
    },
    demo: function (el) {
      demoRun(el.dataset.id);
      toast('Data contoh dimuat');
      var dest = el.dataset.dest || { interview: '#kumpul/r1', entri: '#entri', qc: '#qc', audit: '#laporan', reveal: '#laporan' }[el.dataset.id];
      if (location.hash === dest) return;
      location.hash = dest;
      return 'no-render';
    }
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var fn = ACTIONS[el.dataset.act];
    if (!fn) return;
    var r = fn(el);
    save();
    if (r !== 'no-render') render(true);
  });

  // ---------- Field input ----------

  view.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.join) {
      var j = state.joinDraft = state.joinDraft || {};
      if (t.dataset.join === 'event') j.event = t.value.trim().toUpperCase();
      else if (t.dataset.join === 'pin') j.pin = t.value.trim();
      else if (t.dataset.join === 'teamcode') {
        j.teamInput = t.value.trim().toUpperCase();
        var found = teamOf(j.teamInput);
        if ((found ? found.code : null) !== (j.team || null)) { j.team = found ? found.code : null; j.member = null; save(); render(true); var el = document.getElementById('j-team'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); return; }
      }
      save(); return;
    }
    var st = state.key && S();
    if (!st) return;
    var f = t.dataset.f;
    if (f === 'v' || f === 'text' || f === 'note') {
      var rid = route().split('/')[1], id = t.dataset.item;
      var row = st.rec[rid] = st.rec[rid] || {}, rec = row[id] = row[id] || {};
      var it = itemOf(svy(), id);
      if (f === 'v') {
        rec.v = parseNum(t.value);
        if (it.units && !rec.u) rec.u = it.units[0];
        if (!rec.per && (it.type === 'price' || it.type === 'number')) rec.per = svy().qPeriod;
      } else if (f === 'text') rec.v = t.value;
      else rec.note = t.value;
      save();
      if (f !== 'note') refreshInterview(rid);
      return;
    }
    if (t.dataset.plan) st.plan[t.dataset.plan] = t.value;
    else if (t.dataset.issue) { var is = st.issues.filter(function (i) { return i.id === t.dataset.issue; })[0]; if (is) is.decision = t.value.trim(); }
    else if (t.dataset.commit) st.commit[t.dataset.commit] = t.value;
    else if (t.hasAttribute('data-obs-note')) { var rid2 = st.ui.obsRid || 'r1'; (st.obs[rid2] = st.obs[rid2] || { sc: {}, leading: 0, neutral: 0, note: '' }).note = t.value; }
    else return;
    save();
  });

  view.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.join === 'member') { state.joinDraft.member = Number(t.value); save(); render(true); return; }
    if (t.dataset.join === 'fteam') { state.joinDraft = Object.assign({}, state.joinDraft, { fteam: t.value }); save(); return; }
    var st = state.key && S();
    if (!st) return;
    var f = t.dataset.f, rid = route().split('/')[1];
    var rowOf = function (id) { var row = st.rec[rid] = st.rec[rid] || {}; return row[id] = row[id] || {}; };
    if (f === 'u' || f === 'na' || f === 'choice' || f === 'per') {
      var rec = rowOf(t.dataset.item);
      if (f === 'u') rec.u = t.value;
      else if (f === 'per') rec.per = t.value;
      else if (f === 'choice') { rec.v = Number(t.value); rec.na = false; }
      else {
        rec.na = t.checked;
        var inp = document.getElementById('v-' + t.dataset.item);
        if (inp) { inp.disabled = t.checked; if (t.checked) inp.value = ''; }
        if (t.checked) rec.v = '';
      }
      save(); refreshInterview(rid); return;
    }
    if (t.dataset.reason) { rowOf(t.dataset.reason).reason = t.value; save(); refreshInterview(rid); return; }
    if (t.dataset.same) { rowOf(t.dataset.same).sameAs = t.value; save(); refreshInterview(rid); return; }
    if (t.dataset.conf) { var r2 = rowOf(t.dataset.item); r2.conf = Object.assign({}, r2.conf, (function () { var o = {}; o[t.dataset.conf] = t.value; return o; })()); save(); refreshInterview(rid); return; }
    if (t.dataset.photo) {
      var file = t.files[0];
      if (file) { var rs = st.resp[rid]; rs.photos = rs.photos || {}; rs.photos[t.dataset.photo] = file.name; toast('Foto bukti dilampirkan'); }
      save(); render(true); return;
    }
    if (t.dataset.qflag) {
      var fl = st.resp[rid].flags;
      if (t.checked) fl.push(t.dataset.qflag); else st.resp[rid].flags = fl.filter(function (x) { return x !== t.dataset.qflag; });
      save(); return;
    }
    if (t.dataset.evidence) { st.resp[t.dataset.evidence].evidence = t.checked; save(); render(true); return; }
    if (t.dataset.choice) { var is = st.issues.filter(function (i) { return i.id === t.dataset.choice; })[0]; is.choice = Number(t.value); save(); return; }
    if (t.dataset.obsSc != null) { var o = st.obs[st.ui.obsRid || 'r1'] = st.obs[st.ui.obsRid || 'r1'] || { sc: {}, leading: 0, neutral: 0, note: '' }; o.sc[t.dataset.obsSc] = Number(t.value); save(); return; }
    if (t.hasAttribute('data-obs-r')) { st.ui.obsRid = t.value; save(); render(true); return; }
    if (t.dataset.check) st.checks[t.dataset.check] = t.checked;
    else if (t.dataset.assign) st.plan.assign[t.dataset.assign] = t.value;
    else if (t.dataset.audit) {
      var cur = (st.ui.auditCell || (trainee() || 'r1') + '|' + svy().items[0].id).split('|');
      if (t.dataset.audit === 'r') cur[0] = t.value; else cur[1] = t.value;
      st.ui.auditCell = cur.join('|');
    } else return;
    save();
    render(true);
  });

  document.getElementById('role').addEventListener('change', function (e) { state.role = e.target.value; save(); render(true); });

  // ---------- Menu sheet ----------

  var sheet = document.getElementById('sheet');
  function openSheet() { sheet.hidden = false; document.getElementById('sheet-close').focus(); }
  function closeSheet() { sheet.hidden = true; }
  document.getElementById('sheet-close').addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
  sheet.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });

  // ---------- Boot ----------

  if (state.key && !state.surveys[state.key]) state.key = null;

  // Presentation links: ?demo=<survei>&tahap=<interview|qc|audit|reveal>&peran=<peran>&q=<nomor>#<layar>
  var qs = new URLSearchParams(location.search);
  if (qs.get('demo') && SV.byId(qs.get('demo'))) {
    var did = qs.get('demo'), team = TEAMS.filter(function (t) { return t.survey === did; })[0];
    state.key = team.code; state.mode = 'simulasi';
    state.session = { team: team.code, name: team.members[1].name };
    state.surveys[team.code] = initSurvey(SV.byId(did));
    if (qs.get('tahap')) demoRun(qs.get('tahap'));
    if (qs.get('fase')) S().phase = qs.get('fase');
    if (qs.get('peran')) state.role = qs.get('peran');
    if (qs.get('q')) S().ui.qi.r1 = Number(qs.get('q')) - 1;
    save();
    history.replaceState(null, '', location.pathname + location.hash);
  }

  var r0 = route().split('/');
  if (r0[0] === 'kumpul' && r0[1]) startInterview(r0[1]);
  render();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* offline mode unavailable */ });
  }
})();
