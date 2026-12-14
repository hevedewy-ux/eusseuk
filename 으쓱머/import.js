"use strict";
/* 주간학습안내·연간시간표 읽기. 결과: [{mon:"YYYY-MM-DD"|null, cells:{요일1~5:{교시:{s,raw}}}}] */
const Imp = (() => {
  const N = t => String(t || "").replace(/[\s·ㆍ・]/g, "");
  const D = "월화수목금";
  let table = {};
  function prep() { table = {}; for (const s of S.cfg.subjects) for (const a of [...s.a, s.n]) if (N(a)) table[N(a)] = s.n; }

  function subject(text) {
    const whole = N(text); if (!whole) return "";
    if (table[whole]) return table[whole];
    const lines = String(text).split("\n").map(l => l.trim()).filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i].replace(/^[\s\d.()\[\]<>【】「」:①-⑳-]+/, "");
      const cand = [N(l), N(l.split(/[(\[<【「:,\d\/~①-⑳]/)[0]), N(l.split(/\s/)[0])];
      for (let j = 0; j < 3; j++) if (table[cand[j]] && (cand[j].length > 1 || (i === 0 && j < 2))) return table[cand[j]];
    }
    return "";
  }
  function dayIx(text) {
    const t = N(text).replace(/20\d\d[.년\/-]/g, "").replace(/\d{1,2}월(?=\d)/g, "").replace(/\d{1,2}일/g, "").replace(/[\d.\/()\[\]\-~:,]/g, "").replace(/[月火水木金]/g, c => D["月火水木金".indexOf(c)]);
    const m = /^([월화수목금])(요일)?$/.exec(t); return m ? D.indexOf(m[1]) + 1 : 0;
  }
  const RX = /(?:(20\d\d)\s*[.년\/-]\s*)?(?<!\d)(1[0-2]|0?[1-9])\s*[.월\/-]\s*(3[01]|[12]\d|0?[1-9])(?!\d)/;
  function date(text) {
    const m = RX.exec(String(text || "")); if (!m) return null;
    const mo = +m[2], y = m[1] ? +m[1] : mo >= 3 ? +S.cfg.year : +S.cfg.year + 1, d = new Date(y, mo - 1, +m[3]);
    return d.getMonth() === mo - 1 ? ymd(d) : null;
  }
  const onlyDate = t => /^(20\d\d[.년\/-])?\d{1,2}[.월\/-]\d{1,2}[.일]?$/.test(N(t)) ? date(t) : null;
  const toMon = s => { if (!s) return null; const w = dow(s); return w === 6 ? addD(s, 2) : w === 0 ? addD(s, 1) : monday(s); };
  function rangeMon(text) {
    const t = String(text || "");
    return /[~∼～–]/.test(t) && RX.test(t) || /\d\s*월\s*\d+\s*일/.test(t) ? toMon(date(t)) : null;
  }
  const period = t => { const m = /^제?([1-9])(?:교시.*|\(?\d{2}:\d\d.*)?$/.exec(N(t)); return m ? +m[1] : 0; };
  const short = t => { const n = N(t); return n && n.length <= 8 && /[가-힣A-Za-z]/.test(n) ? String(t).trim().replace(/\s+/g, " ") : ""; };
  const dash = t => /^[-–—−]$/.test(N(t));
  const uniq = a => a.filter((c, i) => c && a.indexOf(c) === i);

  /* 오름차순 요일 묶음으로 나누기 */
  function groups(items) {
    const out = []; let g = [];
    for (const it of items) { if (g.length && it.d <= g.at(-1).d) { out.push(g); g = []; } g.push(it); }
    out.push(g); return out.filter(g => g.length >= 3);
  }
  function pick(cells) {
    for (const c of cells) { const s = subject(c.text); if (s) return {s, raw: c.text}; }
    if (dash(cells.find(c => N(c.text))?.text)) return {s: "-", raw: ""};
    const u = cells.map(c => short(c.text)).find(Boolean); return u ? {s: "", raw: u} : null;
  }
  const size = w => Object.values(w.cells).reduce((n, d) => n + Object.values(d).filter(x => x.s && x.s !== "-").length, 0);

  /* 표 하나(격자) → 주 목록 */
  function fromGrid(g, ctx) {
    const R = g.length, C = Math.max(...g.map(r => r.length)), weeks = [], heads = [];
    const runs = r => { const o = []; for (let c = 0; c < C; c++) { const x = g[r][c]; if (!x) continue; const l = o.at(-1); if (l && l.x === x) l.c1 = c; else o.push({x, c0: c, c1: c}); } return o; };
    for (let r = 0; r < R; r++) {
      const rs = runs(r); let it = rs.map(q => ({...q, d: dayIx(q.x.text), date: date(q.x.text)})).filter(q => q.d), gs = groups(it);
      if (!gs.length) { it = rs.map(q => ({...q, date: onlyDate(q.x.text)})).filter(q => q.date).map(q => ({...q, d: dow(q.date)})).filter(q => q.d > 0 && q.d < 6); gs = groups(it); }
      if (gs.length) heads.push({r, gs});
    }
    for (let h = 0; h < heads.length; h++) {
      const {r, gs} = heads[h], end = heads[h + 1]?.r ?? R;
      for (let gi = 0; gi < gs.length; gi++) {
        const days = gs[gi], first = days[0].c0, left = gi ? gs[gi - 1].at(-1).c1 + 1 : 0;
        const lead = rr => uniq(g[rr].slice(left, first));
        /* 요일마다 교시 칸이 옆으로 나뉜 연간시간표 */
        let cols = null, from = r + 1;
        for (let q = r + 1; q < Math.min(end, r + 3) && !cols; q++) {
          const m = days.map(d => { const o = []; for (let c = d.c0; c <= d.c1; c++) { const p = period(g[q][c]?.text); if (p && o.at(-1)?.p !== p) o.push({c, p}); } return o; });
          if (m.filter(o => o.length >= 3).length >= 3) { cols = m; from = q + 1; }
        }
        const pcs = [];
        for (let c = left; c < first; c++) { const s = new Set(); for (let q = r + 1; q < end; q++) { const p = period(g[q][c]?.text); if (p) s.add(p); } pcs.push({c, n: s.size}); }
        const pc = pcs.sort((a, b) => b.n - a.n || b.c - a.c)[0];
        if (!cols && !(pc?.n >= 3)) {
          const wide = days.map(d => { let best = 0; for (let q = r + 1; q < end; q++) best = Math.max(best, uniq(g[q].slice(d.c0, d.c1 + 1)).length); return best; });
          if (wide.filter(n => n >= 4).length >= 3) cols = days.map(d => Array.from({length: d.c1 - d.c0 + 1}, (_, i) => ({c: d.c0 + i, p: i + 1})).filter(x => x.p < 9));
        }
        if (cols) {
          const used = new Set();
          for (let q = from; q < end; q++) {
            const ld = lead(q), key = ld.find(x => date(x.text)) || ld[0];
            if (key && used.has(key)) continue;
            const w = {mon: ld.map(x => toMon(date(x.text))).find(Boolean) || null, cells: {}};
            days.forEach((d, i) => cols[i].forEach(({c, p}) => { const v = g[q][c] && pick([g[q][c]]); if (v) (w.cells[d.d] ??= {})[p] = v; }));
            if (size(w) >= 3) { weeks.push(w); if (key) used.add(key); }
          }
          continue;
        }
        /* 교시가 세로로 내려가는 주간학습안내 */
        const blocks = [{from: r + 1, rows: {}}]; let cur = 0, seq = 0;
        for (let q = r + 1; q < end; q++) {
          if (pc?.n >= 3) { const t = g[q][pc.c]?.text; const p = period(t); if (p) { if (p < cur || p < (blocks.at(-1).max || 0)) blocks.push({from: q, rows: {}}); cur = p; blocks.at(-1).max = p; } else if (N(t)) cur = 0; }
          else { const m = days.filter(d => pick(uniq(g[q].slice(d.c0, d.c1 + 1)))?.s).length; cur = m >= 2 && seq < 8 ? ++seq : 0; }
          if (cur) (blocks.at(-1).rows[cur] ??= []).push(q);
        }
        blocks.forEach(({from, rows: rowsOf}, bi) => {
        const stop = blocks[bi + 1]?.from ?? end, w = {mon: null, cells: {}};
        for (const p in rowsOf) for (const d of days) { const v = pick(uniq(rowsOf[p].flatMap(q => g[q].slice(d.c0, d.c1 + 1)))); if (v) (w.cells[d.d] ??= {})[p] = v; }
        if (size(w) < 2) return;
        const near = [r, r - 1, r + 1].filter(q => q >= 0 && q < R);
        if (!bi) for (const d of days) if (!w.mon) { const t = d.date || near.slice(1).map(q => onlyDate(g[q][d.c0]?.text)).find(Boolean); w.mon = toMon(t); }
        if (!w.mon) for (let q = bi ? from : r; q < stop && !w.mon; q++) w.mon = lead(q).map(x => toMon(date(x.text))).find(Boolean) || null;
        if (!w.mon) for (let q = r - 1; q >= (heads[h - 1]?.r ?? 0) && !w.mon && !h && !bi; q--) w.mon = uniq(g[q]).map(x => rangeMon(x.text)).find(Boolean) || null;
        weeks.push(w);
        });
      }
    }
    if (!weeks.length) weeks.push(...turned(g, C, runs));
    if (weeks.length && !weeks[0].mon) weeks[0].mon = ctx;
    return weeks;
  }
  /* 요일이 세로, 교시가 가로인 표 */
  function turned(g, C, runs) {
    const weeks = [];
    for (let r = 0; r < g.length; r++) {
      const ps = runs(r).map(q => ({...q, p: period(q.x.text)})).filter(q => q.p);
      if (ps.length < 4 || ps.some((q, i) => i && q.p <= ps[i - 1].p)) continue;
      let w = null, last = 0, cell = null; const got = {};
      for (let q = r + 1; q < g.length; q++) {
        const ld = uniq(g[q].slice(0, ps[0].c0)), dc = ld.find(x => dayIx(x.text)); if (!dc) continue;
        const d = dayIx(dc.text);
        if (dc !== cell) { if (!w || d <= last) { w = {mon: null, cells: {}}; weeks.push(w); } last = d; cell = dc; }
        w.mon ||= ld.map(x => toMon(date(x.text))).find(Boolean) || null;
        for (const k of ps) { const v = pick(uniq(g[q].slice(k.c0, k.c1 + 1))), o = w.cells[d] ??= {}; if (v && !o[k.p]?.s) o[k.p] = v; }
      }
      if (weeks.length) break;
    }
    return weeks.filter(w => size(w) > 1);
  }

  async function hwpx(buf) {
    await lib("jszip/3.10.1/jszip.min.js");
    let zip; try { zip = await JSZip.loadAsync(buf); } catch { throw new Error("HWPX 파일을 열 수 없습니다. 한글에서 ‘다른 이름으로 저장 > HWPX’로 다시 저장해 주세요."); }
    const names = Object.keys(zip.files).filter(n => /Contents\/section\d+\.xml$/i.test(n)).sort((a, b) => a.match(/(\d+)\.xml/)[1] - b.match(/(\d+)\.xml/)[1]);
    if (!names.length) throw new Error("문서 내용을 찾지 못했습니다. 암호가 걸린 문서라면 암호를 풀고 다시 저장해 주세요.");
    const weeks = []; let ctx = null;
    const kids = (e, n) => [...e.children].filter(c => c.localName === n);
    /* 안쪽 표를 뺀 글자만 */
    const text = e => { let o = ""; for (const c of e.childNodes) { if (c.nodeType === 3) { if (e.localName === "t") o += c.data; } else if (c.localName === "tbl" || c.localName === "secPr") continue; else if (c.localName === "lineBreak") o += "\n"; else if (c.localName === "tab" || c.localName === "fwSpace" || c.localName === "nbSpace") o += " "; else o += text(c) + (c.localName === "p" ? "\n" : ""); } return o; };
    const tbl = t => {
      const g = [];
      kids(t, "tr").forEach((tr, ri) => kids(tr, "tc").forEach((tc, ci) => {
        const a = kids(tc, "cellAddr")[0], sp = kids(tc, "cellSpan")[0], r = +(a?.getAttribute("rowAddr") ?? ri), c = +(a?.getAttribute("colAddr") ?? ci);
        const x = {text: text(tc).trim()}, rs = +(sp?.getAttribute("rowSpan") || 1), cs = +(sp?.getAttribute("colSpan") || 1);
        for (let i = r; i < r + rs && i < 5000; i++) for (let j = c; j < c + cs && j < 500; j++) (g[i] ??= [])[j] = x;
      }));
      return Array.from(g, r => r || []);
    };
    for (const n of names) {
      const doc = new DOMParser().parseFromString(await zip.file(n).async("string"), "application/xml");
      for (const e of doc.getElementsByTagName("*")) {
        if (e.localName === "p") ctx = rangeMon(text(e)) || ctx;
        if (e.localName === "tbl") { const g = tbl(e); if (g.length) { const w = fromGrid(g, ctx); if (w.length) { weeks.push(...w); ctx = null; } } }
      }
    }
    return weeks;
  }

  async function pdf(buf) {
    await lib("pdf.js/3.11.174/pdf.min.js"); await lib("pdf.js/3.11.174/pdf.worker.min.js");
    let doc; try { doc = await pdfjsLib.getDocument({data: buf, isEvalSupported: false}).promise; } catch (e) { throw new Error(e?.name === "PasswordException" ? "암호가 걸린 PDF입니다. 암호를 풀고 다시 넣어 주세요." : "PDF 파일을 열 수 없습니다."); }
    const weeks = [], carry = {}; let chars = 0, ctx = null;
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), vp = pg.getViewport({scale: 1}), tc = await pg.getTextContent(), raw = [];
      for (const it of tc.items) {
        if (!it.str?.trim()) continue;
        const m = pdfjsLib.Util.transform(vp.transform, it.transform), h = Math.hypot(m[2], m[3]) || 8, w = it.width, len = it.str.length;
        chars += len;
        for (const k of it.str.matchAll(/\S+/g)) raw.push({t: k[0], x0: m[4] + w * k.index / len, x1: m[4] + w * (k.index + k[0].length) / len, y: m[5] - h / 2, h});
      }
      const found = fromPage(raw, carry);
      const title = rows(raw).slice(0, 6).map(l => rangeMon(l.map(t => t.t).join(" "))).find(Boolean);
      if (found.length && !found[0].mon) found[0].mon = title || ctx;
      ctx = found.length ? null : title || ctx;
      weeks.push(...found);
    }
    if (chars < 20) throw new Error("글자가 없는 PDF입니다. 스캔하거나 사진으로 만든 PDF는 읽을 수 없으니, 한글에서 PDF로 저장한 파일을 넣어 주세요.");
    return weeks;
  }
  function rows(tok) {
    const out = [];
    for (const t of [...tok].sort((a, b) => a.y - b.y)) { const l = out.at(-1); if (l && Math.abs(t.y - l.y) < t.h * .5) l.push(t); else { const n = [t]; n.y = t.y; out.push(n); } }
    out.forEach(l => l.sort((a, b) => a.x0 - b.x0)); return out;
  }
  const glue = (line, k) => { const o = []; for (const t of line) { const l = o.at(-1); if (l && t.x0 - l.x1 < t.h * k) { l.t += (t.x0 - l.x1 > t.h * .18 ? " " : "") + t.t; l.x1 = t.x1; } else o.push({...t}); } return o; };
  const mid = t => (t.x0 + t.x1) / 2;
  function fromPage(raw, carry) {
    const L = rows(raw), heads = [], weeks = [];
    for (const l of L) for (const k of [.9, .2]) {
      const gs = groups(glue(l, k).map(t => ({d: dayIx(t.t), date: date(t.t), x: mid(t)})).filter(t => t.d));
      if (gs.length) { heads.push({y: l.y, days: gs[0]}); break; }
    }
    if (!heads.length) for (const l of L) {
      const gs = groups(glue(l, .2).map(t => ({date: onlyDate(t.t), x: mid(t)})).filter(t => t.date).map(t => ({...t, d: dow(t.date)})).filter(t => t.d > 0 && t.d < 6));
      if (gs.length) heads.push({y: l.y, days: gs[0]});
    }
    /* 제목 줄 없이 다음 쪽으로 이어진 표 */
    if (!heads.length && carry.days) heads.push({y: -1, days: carry.days.map(d => ({...d, date: null})), cont: true});
    heads.forEach((h, hi) => {
      const end = heads[hi + 1]?.y ?? 1e9, body = L.filter(l => l.y > h.y + 1 && l.y < end - 1), ds = h.days;
      /* 교시 숫자가 가로로 반복되는 연간시간표 */
      const dl = h.cont ? carry.dl : body.slice(0, 3).map(l => glue(l, .2).map(t => ({p: period(t.t), x: mid(t), y: t.y})).filter(t => t.p)).find(a => a.length >= 12);
      carry.days = ds; carry.dl = dl;
      if (dl) {
        const cols = []; let di = 0;
        dl.forEach((t, i) => { if (i && t.p <= dl[i - 1].p) di++; if (ds[di]) cols.push({...t, d: ds[di].d}); });
        const gap = Math.min(...cols.slice(1).map((c, i) => c.x - cols[i].x)), x0 = cols[0].x - gap * .6, side = [];
        for (const l of body) { const t = l.filter(t => t.x1 < x0).map(t => t.t).join(" "), m = toMon(date(t)); if (m) side.push({y: l.y, m}); }
        for (const l of body) {
          if (!h.cont && l.y <= dl[0].y + 1) continue;
          const w = {mon: null, cells: {}};
          for (const t of glue(l, .2)) { if (t.x1 < x0) continue; const c = cols.reduce((a, b) => Math.abs(b.x - mid(t)) < Math.abs(a.x - mid(t)) ? b : a); const v = pick([{text: t.t}]); if (v && Math.abs(c.x - mid(t)) < gap) (w.cells[c.d] ??= {})[c.p] ??= v; }
          if (size(w) < 5) continue;
          const s = side.reduce((a, b) => !a || Math.abs(b.y - l.y) < Math.abs(a.y - l.y) ? b : a, null);
          if (s && Math.abs(s.y - l.y) < 14) w.mon = s.m;
          weeks.push(w);
        }
        return;
      }
      /* 교시가 세로로 내려가는 표: 왼쪽 끝 교시 숫자와 가장 가까운 줄, 가장 가까운 요일 칸으로 나눈다 */
      const ps = []; let lx = null;
      for (const l of body) {
        const t = glue(l, .6).find(t => period(t.t) && t.x1 < ds[0].x - t.h && (lx === null || Math.abs(mid(t) - lx) < 16)); if (!t) continue;
        const p = period(t.t), b = ps.at(-1); lx ??= mid(t); if (p !== b?.p) ps.push({p, y: l.y, x1: t.x1, b: b ? b.b + (p < b.p) : 0});
      }
      if (ps.length < (h.cont ? 1 : 3)) return;
      const edge = Math.max(...ps.map(b => b.x1)), B = [];
      const near = t => ds.reduce((a, b) => Math.abs(b.x - mid(t)) < Math.abs(a.x - mid(t)) ? b : a);
      ps.forEach((b, i) => {
        const prev = ps[i - 1], next = ps[i + 1], y0 = prev ? (prev.y + b.y) / 2 : h.y + 1, y1 = next ? (next.y + b.y) / 2 : b.y + (prev ? (b.y - prev.y) / 2 : 60);
        const w = B[b.b] ??= {mon: null, cells: {}}, text = {};
        for (const l of body) if (l.y > y0 && l.y <= y1) {
          const one = {};
          for (const t of glue(l, .9)) { if (t.x0 <= edge) { const m = !h.days[0].date && toMon(date(t.t)); if (m) w.mon ||= m; continue; } const d = near(t).d; one[d] = (one[d] ? one[d] + " " : "") + t.t; }
          for (const d in one) (text[d] ??= []).push(one[d]);
        }
        for (const d in text) { const t = text[d].join("\n"), s = subject(t) || (dash(text[d][0]) ? "-" : ""), u = s ? t : text[d].map(short).find(Boolean); if (u) (w.cells[d] ??= {})[b.p] = {s, raw: u}; }
      });
      B[0].mon = ds.map(d => toMon(d.date)).find(Boolean) || B[0].mon;
      if (!B[0].mon && !h.cont) { const a = L.filter(l => Math.abs(l.y - h.y) < 24).flatMap(l => glue(l, .2)).find(t => t.x0 > edge && onlyDate(t.t)); B[0].mon = toMon(a && onlyDate(a.t)); }
      if (h.cont && !B[0].mon && ps[0].p > 1) B[0].same = true;
      weeks.push(...B.filter(w => size(w) > 1));
    });
    return weeks;
  }

  /* 날짜 없는 주는 앞 주 다음으로 잇고, 같은 주는 합친다 */
  function finish(list) {
    const out = [];
    for (const w of list) {
      if (w.same && out.length) w.mon = out.at(-1).mon;
      if (!w.mon && out.length) { w.mon = out.at(-1).mon ? addD(out.at(-1).mon, 7) : null; w.guess = true; }
      const same = w.mon && out.find(o => o.mon === w.mon);
      if (same) { for (const d in w.cells) for (const p in w.cells[d]) if (!same.cells[d]?.[p]?.s) (same.cells[d] ??= {})[p] = w.cells[d][p]; }
      else out.push(w);
    }
    return out;
  }
  async function read(file) {
    prep();
    const buf = await file.arrayBuffer(), b = new Uint8Array(buf, 0, Math.min(8, buf.byteLength)), sig = String.fromCharCode(...b.slice(0, 4));
    let w;
    if (sig === "%PDF") w = await pdf(buf);
    else if (sig.startsWith("PK")) w = await hwpx(buf);
    else if (b[0] === 0xD0 && b[1] === 0xCF) throw new Error("예전 HWP 형식입니다. 한글에서 ‘다른 이름으로 저장’을 눌러 HWPX나 PDF로 저장한 뒤 넣어 주세요.");
    else throw new Error("HWPX 또는 PDF 파일만 넣을 수 있습니다.");
    w = finish(w);
    if (!w.length) throw new Error("시간표를 찾지 못했습니다. 월~금 요일과 교시가 적힌 표가 있는 파일인지 확인해 주세요.");
    const name = rangeMon(file.name); if (!w[0].mon && name) w[0].mon = name;
    return w;
  }
  return {read, fromGrid, subject, prep, date, dayIx};
})();
