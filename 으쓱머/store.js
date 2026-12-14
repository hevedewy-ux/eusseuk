"use strict";
/* 자료 구조와 저장. 문서(doc) 단위로 저장한다:
   cfg 설정·학생 / thermo 온도계 / lotto 로또 / draw-판 지난 판에서 뽑은 기록 / chk-과제 체크리스트 / buy-YYYY-MM 학급 상점 구입·기부 / log-YYYY-MM-k 부여 내역(열흘 단위) / tt-YYYY-MM 시간표·진도 */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const clone = o => JSON.parse(JSON.stringify(o));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const two = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const dow = s => pd(s).getDay();
const monday = s => addD(s, -((dow(s) + 6) % 7));
const DN = "일월화수목금토";
const today = () => ymd(new Date());
const md = s => +s.slice(5, 7) + "/" + +s.slice(8, 10);
const longD = s => `${+s.slice(5, 7)}월 ${+s.slice(8, 10)}일 ${DN[dow(s)]}요일`;

const HOL = {"01-01": "신정", "03-01": "삼일절", "05-05": "어린이날", "06-06": "현충일", "08-15": "광복절", "10-03": "개천절", "10-09": "한글날", "12-25": "성탄절"};

function defaults() {
  const n = new Date(), year = n.getMonth() >= 2 ? n.getFullYear() : n.getFullYear() - 1;
  const sub = (n, c, ...a) => ({n, c, a});
  return {
    cfg: {
      cls: "우리 반", year, sem2: year + "-08-17", dmax: {1: 6, 2: 6, 3: 6, 4: 6, 5: 6}, breaks: [], students: [],
      good: ["발표를 열심히 했어요", "친구를 도와줬어요", "숙제를 잘 해왔어요", "수업에 집중했어요", "인사를 잘했어요", "청소를 열심히 했어요", "고운 말을 썼어요", "질서를 잘 지켰어요", "급식을 골고루 먹었어요", "책을 열심히 읽었어요", "정리 정돈을 잘했어요", "모둠 활동에 협력했어요", "약속을 잘 지켰어요", "맡은 역할을 다했어요", "끝까지 노력했어요"],
      bad: ["수업 시간에 떠들었어요", "친구를 놀렸어요", "숙제를 안 해왔어요", "복도에서 뛰었어요", "나쁜 말을 썼어요", "지각했어요", "준비물을 안 챙겼어요", "자리를 정리 안 했어요", "친구와 다퉜어요", "청소를 안 했어요", "수업 중 돌아다녔어요", "차례를 안 지켰어요", "규칙을 어겼어요", "수업 중 딴짓했어요", "물건을 함부로 썼어요"],
      opt: {anim: true, sound: true, pts: true},
      periods: [["아침 활동", "08:40", "09:00", 0], ["1교시", "09:00", "09:40", 1], ["2교시", "09:50", "10:30", 2], ["3교시", "10:40", "11:20", 3], ["4교시", "11:30", "12:10", 4], ["점심시간", "12:10", "13:00", 0], ["5교시", "13:00", "13:40", 5], ["6교시", "13:50", "14:30", 6]].map(([k, s, e, n]) => ({k, s, e, n})),
      subjects: [sub("국어", "#f2545b", "국"), sub("수학", "#2f80ed", "수"), sub("사회", "#e39b17", "사"), sub("과학", "#1fa97a", "과"), sub("영어", "#8d5bd6", "영"), sub("도덕", "#a98467", "도"), sub("실과", "#5c8f2d", "실"), sub("음악", "#ec5fa6", "음"), sub("미술", "#f9813a", "미"), sub("체육", "#12a5c4", "체"),
        sub("바른 생활", "#c9b21c", "바", "바생"), sub("슬기로운 생활", "#59b36a", "슬", "슬생"), sub("즐거운 생활", "#e0719a", "즐", "즐생"), sub("통합", "#73b843", "통", "통합교과"),
        sub("창체", "#7d8ca3", "창", "창의적체험활동", "창의적 체험활동"), sub("자율", "#8f99d6", "자", "자율활동", "자율자치활동", "자치"), sub("동아리", "#b07cc6", "동", "동아리활동"), sub("진로", "#4d9fa8", "진", "진로활동"), sub("봉사", "#b8925a", "봉", "봉사활동"), sub("안전", "#d0683f", "안", "안전한생활", "안전교육")],
      base: {},
      shop: {on: false, mode: "keep", only: false, items: []},
      groups: [], rosters: {}, shops: {}, cur: ""
    },
    thermo: {v: 0, link: true, only: false, goals: [], step: 1},
    lotto: {prizes: [{n: "젤리", q: 20}, {n: "사탕", q: 10}, {n: "음악 선택권", q: 15}, {n: "과자", q: 20}], none: "다음 기회에", slots: [], open: {}}
  };
}
const KEY = /^((c[a-z0-9]+-)?(thermo|lotto|log-\d{4}-\d\d-[012]|draw-[a-z0-9]+|chk-[a-z0-9]+|buy-\d{4}-\d\d)|cfg|tt-\d{4}-\d\d)$/;
/* 여러 반: 학급 보상과 체크리스트 자료는 반마다 따로 둔다.
   처음 반은 예전 이름 그대로 쓰고, 추가한 반은 문서 이름 앞에 c<반 id>- 를 붙인다. 시간표와 이유 목록은 모든 반이 함께 쓴다 */
const curCls = () => { const c = S.cfg.cur; return c && (S.cfg.groups || []).some(g => g.id === c) ? c : ""; };
const ck = k => curCls() ? `c${curCls()}-${k}` : k;
const TH = () => S[ck("thermo")] ??= clone(defaults().thermo);
const LO = () => S[ck("lotto")] ??= clone(defaults().lotto);
const RO = () => curCls() ? ((S.cfg.rosters ??= {})[curCls()] ??= []) : S.cfg.students;
const SH = () => curCls() ? ((S.cfg.shops ??= {})[curCls()] ??= clone(defaults().cfg.shop)) : S.cfg.shop;
const clsName = () => curCls() ? S.cfg.groups.find(g => g.id === curCls()).n : S.cfg.cls || "우리 반";
const PRE = "hakgeup:";
let S = defaults();
const isObj = o => o && typeof o === "object" && !Array.isArray(o);
function adopt(docs) {
  const d = defaults();
  for (const k in docs) if (KEY.test(k) && isObj(docs[k])) d[k] = k in d ? {...d[k], ...clone(docs[k])} : clone(docs[k]);
  d.cfg.opt = {...defaults().cfg.opt, ...d.cfg.opt};
  /* 예전 자료: 교시 수가 모든 요일에 하나였다 */
  if (isObj(docs.cfg) && !isObj(docs.cfg.dmax)) for (const w in d.cfg.dmax) d.cfg.dmax[w] = +docs.cfg.max || 6;
  return d;
}

const Store = {
  mode: "", ready: false, demo: false, col: null, downloads: null, dirty: new Set(), busy: new Set(), timer: 0, known: new Set(),
  say(t) { $("#saved").textContent = t; },
  put(k) {
    if (this.demo) return;
    this.dirty.add(k); this.say("저장 중");
    clearTimeout(this.timer); this.timer = setTimeout(() => this.flush(), 500);
  },
  flush() {
    if (!this.ready) return;
    const src = this.demo ? this.real : S;
    for (const k of [...this.dirty]) {
      if (this.busy.has(k)) continue;
      this.dirty.delete(k);
      if (this.mode === "local") {
        try { k in src ? localStorage.setItem(PRE + k, JSON.stringify(src[k])) : localStorage.removeItem(PRE + k); }
        catch { this.dirty.add(k); return this.fail("이 브라우저에 저장하지 못했습니다. 설정에서 백업 파일을 받아 두세요."); }
        continue;
      }
      this.busy.add(k);
      const ref = this.col.doc(k), job = k in src ? ref.set(clone(src[k])) : ref.delete();
      job.then(() => { this.busy.delete(k); this.known.add(k); if (!this.dirty.size) this.warn(""); this.dirty.size ? setTimeout(() => this.flush(), 300) : this.done(); },
        e => {
          this.busy.delete(k); this.dirty.add(k);
          const soft = ["unavailable", "resource_exhausted"].includes(e?.code);
          this.fail(soft ? "저장이 늦어지고 있습니다. 다시 시도하는 중이니 창을 닫지 마세요." : "저장하지 못했습니다. 설정에서 백업 파일을 받은 뒤 새로고침해 주세요.");
          if (soft) setTimeout(() => this.flush(), 3000 + Math.random() * 3000);
        });
    }
    this.done();
  },
  done() { if (!this.dirty.size && !this.busy.size) this.say(this.mode === "local" ? "이 컴퓨터에 저장됨" : "내 계정에 저장됨"); },
  fail(m) { this.say("저장 안 됨"); this.warn(m); },
  warn(m) { const w = $("#warn"); w.hidden = !m; w.textContent = m; },
  start(done, changed) {
    const local = () => {
      if (this.ready) return;
      this.mode = "local"; const docs = {};
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(PRE)) try { docs[k.slice(PRE.length)] = JSON.parse(localStorage.getItem(k)); } catch {} } } catch {}
      S = adopt(docs); this.ready = true; this.done(); done();
    };
    if (!window.claude?.use) return local();
    this.say("불러오는 중");
    claude.use("downloads").then(d => this.downloads = d, () => {});
    const slow = setTimeout(() => this.warn("저장된 자료를 아직 불러오지 못했습니다. 연결을 기다리는 중입니다."), 10000);
    Promise.all([claude.use("db"), claude.use("user")]).then(async ([db, user]) => {
      const id = db && user && await user.id();
      if (!id) { clearTimeout(slow); local(); return this.warn("계정 저장소를 쓸 수 없어 이 브라우저에만 저장합니다."); }
      this.mode = "cloud"; this.col = db.collection("data/users/" + id);
      let tries = 0;
      const sub = () => this.col.onSnapshot(snap => {
        if (snap.metadata.fromCache) return;
        clearTimeout(slow); tries = 0;
        const docs = {}; for (const d of snap.docs) docs[d.id] = d;
        if (!this.ready) {
          const raw = {}; for (const k in docs) { raw[k] = docs[k].data(); this.known.add(k); }
          S = adopt(raw); this.ready = true; this.warn(""); this.done(); return done();
        }
        const T = this.demo ? this.real : S; let diff = false;
        for (const k of new Set([...this.known, ...Object.keys(docs)])) {
          if (!KEY.test(k) || this.dirty.has(k) || this.busy.has(k) || docs[k]?.metadata.hasPendingWrites) continue;
          if (docs[k]) { const v = adopt({[k]: docs[k].data()})[k]; this.known.add(k); if (stable(v) !== stable(T[k])) { T[k] = v; diff = true; } }
          else { this.known.delete(k); const d = defaults(); if (k in d) T[k] = d[k]; else delete T[k]; diff = true; }
        }
        if (diff && !this.demo) changed();
      }, e => {
        clearTimeout(slow);
        if (e?.code === "unavailable" && tries++ < 5) return setTimeout(sub, 4000);
        this.warn("저장소 연결이 끊겼습니다. 새로고침해 주세요.");
      });
      sub();
    }).catch(() => { clearTimeout(slow); this.warn("저장소에 연결하지 못했습니다. 새로고침해 주세요."); });
  },
  replaceAll(docs) { const old = Object.keys(S); S = adopt(docs); for (const k of new Set([...old, ...Object.keys(S)])) this.put(k); }
};
const stable = o => JSON.stringify(o, (k, v) => isObj(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
addEventListener("pagehide", () => Store.flush());
document.addEventListener("visibilitychange", () => { if (document.hidden) Store.flush(); });

/* 시간표 */
const ttk = d => "tt-" + d.slice(0, 7);
const dayOfTT = d => S[ttk(d)]?.[d];
const lesson = (d, p) => dayOfTT(d)?.p?.[p] || {};
const breakOf = d => S.cfg.breaks.find(b => b.from <= d && d <= b.to);
/* 하루 단위 표시(off)가 먼저, 다음이 등록한 기간, 마지막이 공휴일. off가 ""이면 수업하는 날 */
const offName = d => { const o = dayOfTT(d)?.off; return o === undefined ? breakOf(d)?.n || HOL[d.slice(5)] || "" : o; };
const maxOf = d => +S.cfg.dmax[dow(d)] || 0;
function dayW(d) { const m = S[ttk(d)] ??= {}; const x = m[d] ??= {}; x.p ??= {}; return x; }
function setLesson(d, p, patch) {
  customCache = null;
  const day = dayW(d), l = {...day.p[p], ...patch};
  for (const k in l) if (!l[k]) delete l[k];
  Object.keys(l).length ? day.p[p] = l : delete day.p[p];
  Store.put(ttk(d));
}
function setOff(d, v) { const day = dayW(d); if (v === "" && !HOL[d.slice(5)] && !breakOf(d)) delete day.off; else day.off = v; Store.put(ttk(d)); }
const yearStart = () => S.cfg.year + "-03-01", yearEnd = () => addD((+S.cfg.year + 1) + "-03-01", -1);
function lessons(from = yearStart(), to = yearEnd(), subj) {
  const out = [];
  for (const k of Object.keys(S).filter(k => k.startsWith("tt-")).sort())
    for (const d of Object.keys(S[k]).sort()) if (d >= from && d <= to && !offName(d))
      for (const p of Object.keys(S[k][d].p || {}).sort((a, b) => a - b)) { const l = S[k][d].p[p]; if (l.s && l.s !== "-" && p <= maxOf(d) && (!subj || l.s === subj)) out.push({d, p, ...l}); }
  return out;
}
const subjOf = n => S.cfg.subjects.find(s => s.n === n);
/* 목록에 없는 이름(교과전담 '5-1 과학' 같은)은 이름에 든 과목의 색을 쓴다 */
const subjLike = n => subjOf(n) || (n && n !== "-" ? S.cfg.subjects.filter(s => s.n && n.includes(s.n)).sort((a, b) => b.n.length - a.n.length)[0] : undefined);
const color = n => { const s = subjLike(n); return /^#[0-9a-f]{6}$/i.test(s?.c) ? s.c : n && n !== "-" ? "#8a8a8a" : "#c4c5c9"; };
/* 직접 입력해서 쓰고 있는 과목 이름들 */
let customCache = null;
function customs() {
  if (customCache) return customCache;
  const set = new Set();
  for (const k of Object.keys(S)) if (k.startsWith("tt-")) for (const d in S[k]) for (const p in S[k][d].p || {}) set.add(S[k][d].p[p].s);
  for (const w in S.cfg.base || {}) for (const p in S.cfg.base[w]) set.add(S.cfg.base[w][p]);
  return customCache = [...set].filter(n => n && n !== "-" && !subjOf(n)).sort((a, b) => a.localeCompare(b, "ko", {numeric: true}));
}

/* 으쓱 머쓱 */
const logk = ts => { const d = new Date(ts); return ck(`log-${d.getFullYear()}-${two(d.getMonth() + 1)}-${Math.min(2, Math.floor((d.getDate() - 1) / 10))}`); };
const logs = () => Object.keys(S).filter(k => k.startsWith(ck("log-"))).flatMap(k => Object.entries(S[k]).map(([id, e]) => ({id, ...e}))).sort((a, b) => b.ts - a.ts);
function totals() { const t = {}; for (const e of logs()) t[e.sid] = (t[e.sid] || 0) + e.pt; return t; }
/* 학급 상점: kind buy 구입, give 온도계 기부. th는 온도계에 실제로 반영된 값 */
const buyk = ts => { const d = new Date(ts); return ck(`buy-${d.getFullYear()}-${two(d.getMonth() + 1)}`); };
const buys = () => Object.keys(S).filter(k => k.startsWith(ck("buy-"))).flatMap(k => Object.entries(S[k]).map(([id, e]) => ({id, ...e}))).sort((a, b) => b.ts - a.ts);
/* 쓸 수 있는 점수 = 받은 점수 - 상점에서 쓴 점수 */
function bal() { const t = totals(); for (const e of buys()) t[e.sid] = (t[e.sid] || 0) - e.cost; return t; }
function removeBuy(e) {
  const k = buyk(e.ts); if (!S[k]?.[e.id]) return; delete S[k][e.id]; Store.put(k);
  if (e.th) { bump(-e.th); TH().goals.forEach(g => { if (g.hit >= e.ts && TH().v < g.at) delete g.hit; }); Store.put(ck("thermo")); }
}
function bump(n) { const T = TH(), old = T.v; T.v = Math.max(0, old + n); return T.v - old; }
/* 학생 점수를 온도에 반영하는 방법: all 모두, good 으쓱만, off 반영 안 함 */
/* 학급 상점 기부 방식에서 '기부로만 올리기'를 켜면 으쓱 머쓱은 온도계에 반영하지 않는다 */
const giveOnly = () => { const H = SH(); return !!(H && H.on && H.mode === "spend" && H.only); };
const heatMode = () => giveOnly() ? "give" : !TH().link ? "off" : TH().only ? "good" : "all";
const heats = pt => !giveOnly() && TH().link && (pt > 0 || !TH().only);
const heatTop = () => Math.max(100, TH().v, ...TH().goals.map(g => +g.at));
function reach() {
  const T = TH(), hit = T.goals.filter(g => !g.hit && g.at > 0 && T.v >= g.at);
  hit.forEach(g => g.hit = Date.now()); Store.put(ck("thermo")); return hit;
}
function removeLogs(list) {
  /* 준 순서의 거꾸로 되돌려야 0도 아래로 막힌 만큼이 맞는다 */
  for (const e of [...list].reverse()) {
    const k = logk(e.ts); if (!S[k]?.[e.id]) continue;
    delete S[k][e.id]; Store.put(k);
    if (e.th) { bump(-e.th); TH().goals.forEach(g => { if (g.hit >= e.ts && TH().v < g.at) delete g.hit; }); Store.put(ck("thermo")); }
  }
}

/* 로또에서 뽑은 기록: 지금 판과 지난 판 모두. 예전 기록에는 sid가 없어 번호와 이름으로 찾는다 */
const openNow = () => { const L = LO(), o = {}; for (const n in L.open) o[n] = {...L.open[n], prize: L.slots[n - 1] || "", none: !!L.blank?.[n - 1]}; return o; };
function draws() {
  const seen = new Set(), out = [], C = RO();
  for (const m of [openNow(), ...Object.keys(S).filter(k => k.startsWith(ck("draw-"))).map(k => S[k])]) for (const n in m) {
    const o = m[n], id = o.ts + "|" + n; if (seen.has(id)) continue; seen.add(id);
    const s = o.sid ? C.find(x => x.id === o.sid) : C.find(x => `${x.no}번 ${x.name}` === o.name);
    out.push({key: id, used: LO().used?.[id], n: +n, ts: o.ts, prize: o.prize, none: o.none, who: s?.id || o.sid || (o.name ? "?" + o.name : "-"), name: s ? `${s.no}번 ${s.name}` : o.name || "이름 없음"});
  }
  return out.sort((a, b) => b.ts - a.ts);
}
function keepDraws() { if (!Object.keys(LO().open).length) return; const k = ck("draw-") + uid(); S[k] = openNow(); Store.put(k); }

/* 체크리스트: 과제 하나가 문서 하나. who는 만들 때 있던 학생, done은 한 학생 */
const tasks = () => Object.keys(S).filter(k => k.startsWith(ck("chk-"))).map(k => ({k, ...S[k], who: S[k].who || [], done: S[k].done || {}})).sort((a, b) => b.d.localeCompare(a.d) || b.ts - a.ts);
const taskStuds = (x, all) => all.filter(s => x.who.includes(s.id) || x.done[s.id]);

const libs = {};
const lib = u => libs[u] ??= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/" + u; s.onload = ok; s.onerror = () => { delete libs[u]; s.remove(); no(new Error("필요한 구성 요소를 내려받지 못했습니다. 인터넷 연결을 확인해 주세요.")); }; document.head.append(s); });
async function saveFile(filename, blob) {
  if (Store.mode === "cloud" || window.claude?.use) {
    if (!Store.downloads) throw new Error("이 화면에서는 파일을 저장할 수 없습니다. 웹 브라우저에서 열어 주세요.");
    try { await Store.downloads.save({filename, data: blob}); return true; }
    catch (e) { if (e?.code === "declined") return false; throw new Error("파일을 저장하지 못했습니다. 잠시 뒤 다시 눌러 주세요."); }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
async function saveExcel(filename, sheets) {
  await lib("xlsx/0.18.5/xlsx.full.min.js");
  const wb = XLSX.utils.book_new();
  for (const [name, rows, w] of sheets) { const ws = XLSX.utils.aoa_to_sheet(rows); ws["!cols"] = w.map(wch => ({wch})); ws["!autofilter"] = {ref: ws["!ref"]}; XLSX.utils.book_append_sheet(wb, ws, name); }
  return saveFile(filename, new Blob([XLSX.write(wb, {bookType: "xlsx", type: "array"})]));
}
