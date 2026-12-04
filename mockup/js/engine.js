// Mesin validasi: membandingkan jawaban dengan data historis responden yang sama, dengan responden lain
// pada periode yang sama, dan dengan aturan konsistensi instrumen. Hasilnya dipakai enumerator untuk
// probing, data entry dan QC untuk pemeriksaan, serta laporan untuk ringkasan.
(function () {
  'use strict';

  var SV = window.SF_SURVEYS, U = SV.UNITS;

  function isEmpty(rec) {
    return !rec || (!rec.na && (rec.v === '' || rec.v == null));
  }

  // Value converted to the item's base unit (e.g. price per ons -> per kg). null when empty or N/A.
  function norm(item, rec) {
    if (isEmpty(rec) || rec.na) return null;
    if (item.type === 'text') return rec.v;
    var v = Number(rec.v);
    if (isNaN(v)) return NaN;
    if (item.units) {
      var u = U[rec.u || item.units[0]];
      return u ? v * u.f : v;
    }
    return v;
  }

  function nf(n, max) {
    return Number(n).toLocaleString('id-ID', { maximumFractionDigits: max == null ? 1 : max });
  }

  // A normalized value, in the item's base unit.
  function fmt(item, n) {
    if (n == null || isNaN(n)) return '—';
    switch (item.type) {
      case 'price': return 'Rp' + nf(n, 0) + U[item.units[0]].short;
      case 'number': return nf(n) + ' ' + (item.units ? U[item.units[0]].label : item.unit);
      case 'percent': return nf(n) + '%';
      case 'choice': return item.options[n] == null ? '—' : item.options[n];
      default: return String(n);
    }
  }

  // A record as the enumerator entered it (original unit).
  function fmtRec(item, rec) {
    if (!rec || isEmpty(rec)) return '—';
    if (rec.na) return item.na || 'Tidak tahu';
    if (item.type === 'choice') return item.options[rec.v] == null ? '—' : item.options[rec.v];
    if (item.type === 'text') return rec.v;
    if (item.type === 'percent') return nf(rec.v) + '%';
    var unit = item.units ? U[rec.u || item.units[0]] : null;
    if (item.type === 'price') return 'Rp' + nf(rec.v, 0) + ' ' + unit.label;
    return nf(rec.v) + ' ' + (unit ? unit.label : item.unit);
  }

  function pctTxt(p) { return nf(Math.abs(p * 100), 1) + '%'; }
  function signed(p) { return (p >= 0 ? '+' : '−') + pctTxt(p); }

  function median(a) {
    if (!a.length) return null;
    var s = a.slice().sort(function (x, y) { return x - y; }), m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function sd(a) {
    if (a.length < 2) return 0;
    var m = a.reduce(function (x, y) { return x + y; }, 0) / a.length;
    return Math.sqrt(a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / (a.length - 1));
  }

  function changes(h) {
    var out = [];
    for (var i = 1; i < h.length; i++) if (h[i - 1]) out.push(h[i] / h[i - 1] - 1);
    return out;
  }

  function prev(survey, rid, item) {
    var h = SV.history(survey, rid, item);
    return h.length ? h[h.length - 1] : null;
  }

  // Normalized current values of other active respondents in the same dataset.
  function peers(ctx, rid, item) {
    var out = [];
    ctx.survey.respondents.forEach(function (r) {
      if (r.id === rid || !ctx.active(r.id)) return;
      var v = norm(item, ctx.data[r.id] && ctx.data[r.id][item.id]);
      if (v != null && !isNaN(v)) out.push(v);
    });
    return out;
  }

  function low(s) { return s.charAt(0).toLowerCase() + s.slice(1); }

  var PROBES = {
    up: function (s, it) {
      return ['Apa yang membuat ' + low(it.label) + ' naik dibanding ' + s.prevLabel + '?', 'Apakah jenis atau kualitas yang dimaksud sama dengan sebelumnya?'];
    },
    down: function (s, it) {
      return ['Apa yang membuat ' + low(it.label) + ' turun dibanding ' + s.prevLabel + '?', 'Apakah jenis atau kualitas yang dimaksud sama dengan sebelumnya?'];
    },
    unit: function (s, it) {
      return it.type === 'price' ? ['Harga ini ' + U[it.units[0]].label + ', ya? Bukan per ons, per butir, atau per ikat?'] : [];
    },
    tenx: function (s, it) {
      return ['Bisa diulang angkanya, Bapak/Ibu?', it.type === 'price' ? 'Itu harga per kg atau per ons?' : 'Satuannya apa, ya?'];
    },
    peer: function (s, it) {
      return it.type === 'price'
        ? ['Apakah ada perbedaan kualitas atau ukuran dibanding pedagang lain?', 'Apakah ini harga jual normal, bukan harga grosir atau diskon?']
        : ['Apakah ada kondisi khusus di tempat Bapak/Ibu pada periode ini?'];
    },
    jump: function (s) { return ['Apa yang berubah sejak ' + s.prevLabel + ' sehingga penilaian Bapak/Ibu berbeda?']; },
    sticky: function () { return ['Apakah ini harga promosi atau diskon?', 'Apakah tipe dan lokasinya sama dengan periode lalu?']; },
    na: function () { return ['Sejak kapan tidak tersedia?', 'Apakah tersedia dengan kualitas atau merek lain?']; },
    sum: function () { return ['Mari kita hitung ulang bersama agar totalnya 100%.']; }
  };

  // Issues for one answer. Levels: error (likely a mistake), alert (large anomaly), warn (anomaly),
  // info (context only), missing (required but empty).
  function checkItem(ctx, rid, item, rec) {
    var s = ctx.survey, out = [];
    if (item.type === 'text') return out;
    if (isEmpty(rec)) {
      if (item.required) out.push({ level: 'missing', code: 'missing', msg: 'Belum diisi.' });
      return out;
    }
    var p = prev(s, rid, item);
    if (rec.na) {
      if (p != null && item.type !== 'choice') {
        out.push({ level: 'info', code: 'na', msg: 'Ditandai "' + (item.na || 'tidak tahu') + '". ' + cap(s.prevLabel) + ' tercatat ' + fmt(item, p) + '.', probes: PROBES.na(s, item) });
      }
      return out;
    }

    if (item.type === 'choice') {
      var v = Number(rec.v);
      if (s.panel !== false && item.ordinal && p != null && Math.abs(v - p) >= 2) {
        out.push({ level: 'warn', code: 'jump', msg: 'Bergeser tajam dari "' + item.options[p] + '" (' + s.prevLabel + ') menjadi "' + item.options[v] + '".', probes: PROBES.jump(s, item) });
      }
      if (s.panel !== false && item.realizes) {
        var exp = s.items.filter(function (x) { return x.id === item.realizes; })[0];
        var e = prev(s, rid, exp);
        if (exp && e != null && item.score && exp.score && item.score[v] * exp.score[e] < 0) {
          out.push({
            level: 'warn', code: 'expect',
            msg: cap(s.prevLabel) + ' responden memperkirakan "' + exp.options[e] + '", realisasinya "' + item.options[v] + '".',
            probes: [cap(s.prevLabel) + ' Bapak/Ibu memperkirakan "' + low(exp.options[e]) + '". Apa yang membuat kenyataannya berbeda?']
          });
        }
      }
      return out;
    }

    var n = norm(item, rec);
    if (isNaN(n)) return [{ level: 'error', code: 'nan', block: true, msg: 'Bukan angka yang valid.' }];
    if (item.type === 'price' && n === 0) return [{ level: 'error', code: 'zero', block: true, msg: 'Harga tidak boleh 0. Bila komoditas tidak tersedia, tandai "' + (item.na || 'Tidak tersedia') + '" agar isian kosong.' }];
    if (rec.per && rec.per !== s.qPeriod) {
      out.push({ level: 'error', code: 'period', msg: 'Periode referensi "' + rec.per + '", seharusnya "' + s.qPeriod + '".', probes: ['Harga ini untuk ' + s.qPeriod + ' atau ' + s.prevLabel + '?'] });
    }
    var tenx = false;
    if (p) {
      var ratio = n / p;
      if ((ratio >= 7 && ratio <= 13) || (ratio >= 1 / 13 && ratio <= 1 / 7)) {
        tenx = true;
        out.push({
          level: 'error', code: 'tenx',
          msg: 'Sekitar 10× ' + (ratio > 1 ? 'lebih besar' : 'lebih kecil') + ' dari ' + s.prevLabel + ' (' + fmt(item, p) + '). Kemungkinan salah satuan atau kelebihan/kekurangan nol.',
          probes: PROBES.tenx(s, item)
        });
      }
    }
    if (!tenx && (n < item.min || n > item.max)) {
      out.push({ level: 'error', code: 'range', msg: 'Di luar rentang wajar (' + fmt(item, item.min) + ' sampai ' + fmt(item, item.max) + ').', probes: PROBES.tenx(s, item) });
    }

    var changeLevel = null;
    if (p != null && !tenx) {
      var hist = SV.history(s, rid, item);
      if (item.type === 'percent') {
        var d = n - p;
        if (Math.abs(d) >= item.warnPP) {
          changeLevel = Math.abs(d) >= 2 * item.warnPP ? 'alert' : 'warn';
          out.push({ level: changeLevel, code: 'change', msg: (d > 0 ? 'Naik ' : 'Turun ') + nf(Math.abs(d)) + ' poin persen dari ' + s.prevLabel + ' (' + fmt(item, p) + ').', probes: (d > 0 ? PROBES.up : PROBES.down)(s, item) });
        }
      } else if (p) {
        var c = n / p - 1, vol = sd(changes(hist)), code = 'change';
        if (item.up != null || item.down != null) {
          if ((item.up != null && c > item.up) || (item.down != null && c < -item.down)) { changeLevel = 'alert'; code = 'tor'; }
        } else if (Math.abs(c) >= item.alert) changeLevel = 'alert';
        else if (Math.abs(c) >= item.warn) changeLevel = 'warn';
        else if (item.sticky && c <= -0.005) { changeLevel = 'warn'; code = 'sticky'; }
        else if (vol > 0 && Math.abs(c) > 3 * vol && Math.abs(c) >= item.warn / 2) changeLevel = 'warn';
        if (changeLevel) {
          var msg = (c > 0 ? 'Naik ' : 'Turun ') + pctTxt(c) + ' dari ' + s.prevLabel + ' (' + fmt(item, p) + ').';
          if (vol > 0 && Math.abs(c) > 2.5 * vol) msg += ' Fluktuasi normalnya sekitar ±' + pctTxt(vol) + ' per periode.';
          if (code === 'sticky') msg += ' Nilai jenis ini jarang turun.';
          if (code === 'tor') msg += ' Melewati ambang QC TOR (naik >' + pctTxt(item.up) + ' atau turun >' + pctTxt(item.down) + ').';
          if (hist.length >= 13) msg += ' Dibanding periode yang sama tahun lalu: ' + signed(n / hist[hist.length - 12] - 1) + '.';
          var probes = (c > 0 ? PROBES.up : PROBES.down)(s, item).concat(code === 'sticky' ? PROBES.sticky() : PROBES.unit(s, item));
          out.push({ level: changeLevel, code: code, msg: msg, probes: probes });
        } else if (s.reasonAnyChange && Math.abs(c) >= 0.0001) {
          out.push({ level: 'warn', code: 'any', msg: (c > 0 ? 'Naik ' : 'Turun ') + pctTxt(c) + ' dari ' + s.prevLabel + ' (' + fmt(item, p) + '). TOR: setiap perubahan harga wajib disertai alasan.', probes: (c > 0 ? PROBES.up : PROBES.down)(s, item) });
        }
        if (item.type === 'price' && n === p) {
          out.push({ level: 'info', code: 'same', msg: 'Sama dengan ' + s.prevLabel + '. Pastikan responden menyebut angkanya sendiri, lalu catat sama dengan periode kapan.' });
        }
      }
    }

    var pv = peers(ctx, rid, item);
    if (pv.length >= 2 && !tenx) {
      var med = median(pv);
      var dev = item.type === 'percent' ? n - med : (med ? n / med - 1 : 0);
      var tol = item.type === 'percent' ? item.warnPP : Math.max(0.15, (item.warn || 0.1) * 1.5);
      if (Math.abs(dev) >= tol) {
        out.push({
          level: 'warn', code: 'peer',
          msg: 'Berbeda ' + (item.type === 'percent' ? nf(Math.abs(dev)) + ' poin' : pctTxt(dev)) + ' dari median ' + pv.length + ' responden lain (' + fmt(item, med) + ').',
          probes: PROBES.peer(s, item)
        });
      } else if (changeLevel && Math.abs(dev) < tol / 2) {
        out.push({ level: 'info', code: 'peer-ok', msg: 'Sejalan dengan responden lain (median ' + fmt(item, med) + '). Kemungkinan perubahan pasar yang nyata; tetap catat penyebabnya.' });
      }
    }
    return out;
  }

  // Issues from rules spanning several items, keyed by item id.
  function groupIssues(ctx, rid) {
    var out = {}, s = ctx.survey, row = ctx.data[rid] || {};
    (s.groups || []).forEach(function (g) {
      var items = s.items.filter(function (it) { return it.group === g.id; });
      var vals = items.map(function (it) { return norm(it, row[it.id]); });
      if (vals.some(function (v) { return v == null || isNaN(v); })) return;
      var sum = vals.reduce(function (a, b) { return a + b; }, 0);
      if (Math.abs(sum - 100) > 0.5) {
        items.forEach(function (it) {
          (out[it.id] = out[it.id] || []).push({ level: 'error', code: 'sum', block: true, msg: 'Jumlah ' + g.label + ' ' + nf(sum) + '%, seharusnya 100%.', probes: PROBES.sum() });
        });
      }
    });
    return out;
  }

  // All issues for one respondent: { itemId: [issues] }.
  function checkRespondent(ctx, rid) {
    var row = ctx.data[rid] || {}, g = groupIssues(ctx, rid), out = {};
    ctx.survey.items.forEach(function (it) {
      out[it.id] = checkItem(ctx, rid, it, row[it.id]).concat(g[it.id] || []);
    });
    return out;
  }

  // Anomalies the enumerator must explain with a probing result.
  function needsReason(issues) {
    return issues.some(function (i) { return !i.block && (i.level === 'error' || i.level === 'alert' || i.level === 'warn'); });
  }

  // Errors that cannot be explained away and must be corrected (e.g. shares not summing to 100%).
  function blocking(issues) {
    return issues.some(function (i) { return i.block; });
  }

  // Price anomalies need the three sensitivity confirmations (SPEC 5.3).
  function needsConfirm(item, issues) {
    return item.type === 'price' && issues.some(function (i) { return !i.block && (i.level === 'alert' || i.level === 'warn') && ['change', 'peer', 'tor', 'sticky', 'any'].indexOf(i.code) !== -1; });
  }

  function needsSame(issues) {
    return issues.some(function (i) { return i.code === 'same'; });
  }

  function worst(issues) {
    var rank = { error: 4, alert: 3, warn: 2, missing: 1, info: 0 }, best = null;
    issues.forEach(function (i) { if (best == null || rank[i.level] > rank[best]) best = i.level; });
    return best;
  }

  function same(item, a, b) {
    if (isEmpty(a) && isEmpty(b)) return true;
    if (isEmpty(a) !== isEmpty(b)) return false;
    if (!!a.na !== !!b.na) return false;
    if (item.type === 'text') return (a.v || '') === (b.v || '');
    return norm(item, a) === norm(item, b);
  }

  // Report statistics per item over a dataset.
  function summarize(ctx) {
    var s = ctx.survey, rids = s.respondents.filter(function (r) { return ctx.active(r.id) && ctx.data[r.id]; }).map(function (r) { return r.id; });
    return s.items.map(function (it) {
      var row = { item: it, n: 0 };
      if (it.type === 'text') {
        row.texts = rids.map(function (rid) { return ctx.data[rid][it.id] && ctx.data[rid][it.id].v; }).filter(Boolean);
        row.n = row.texts.length;
        return row;
      }
      var now = [], before = [];
      rids.forEach(function (rid) {
        var v = norm(it, ctx.data[rid][it.id]);
        if (v == null || isNaN(v)) return;
        now.push(v);
        var p = prev(s, rid, it);
        if (p != null) before.push(p);
      });
      row.n = now.length;
      if (it.type === 'choice') {
        row.dist = it.options.map(function (_, i) { return now.filter(function (v) { return v === i; }).length; });
        if (it.score) {
          var sb = function (vals) {
            if (!vals.length) return null;
            var pos = vals.filter(function (v) { return it.score[v] > 0; }).length, neg = vals.filter(function (v) { return it.score[v] < 0; }).length;
            return (pos - neg) / vals.length * 100;
          };
          row.sb = sb(now); row.sbPrev = sb(before);
        }
        return row;
      }
      row.med = median(now); row.medPrev = median(before);
      if (row.med != null && row.medPrev) row.change = it.type === 'percent' ? row.med - row.medPrev : row.med / row.medPrev - 1;
      return row;
    });
  }

  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  window.SF_ENGINE = {
    isEmpty: isEmpty, norm: norm, fmt: fmt, fmtRec: fmtRec, nf: nf, pctTxt: pctTxt, signed: signed,
    median: median, prev: prev, peers: peers, checkRespondent: checkRespondent, needsReason: needsReason, blocking: blocking, needsConfirm: needsConfirm, needsSame: needsSame,
    worst: worst, same: same, summarize: summarize, cap: cap
  };
})();
