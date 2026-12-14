"use strict";
const MENU = [["", "home", "오늘"], ["시간표", "day", "일간 시간표"], ["", "month", "월간 시간표"], ["", "year", "연간 시간표"], ["", "progress", "과목별 진도표"], ["", "import", "파일로 채우기"],
  ["과제", "check", "체크리스트"], ["학급 보상", "reward", "으쓱 머쓱"], ["", "shop", "학급 상점"], ["", "history", "부여 내역"], ["", "thermo", "학급 온도계"], ["", "lotto", "로또"], ["관리", "setup", "설정"]];
const U = {luse: "", cfrom: "", cto: "", buyer: "", bwho: "", bkind: "", task: "", taskN: 30, left: false, leftBy: "task", lfrom: "", lto: "", lwho: "", hit: {}, queue: [], many: false, view: "home", day: today(), week: monday(today()), month: today().slice(0, 7), sel: new Set(), kind: "good", pt: 1, brush: null, subj: "", sem: "all", from: "", to: "", who: "", type: "", page: 100, tab: "students", imp: null, pick: ""};
const upto = n => Array.from({length: n}, (_, i) => i + 1);
const per = d => upto(d ? maxOf(d) : Math.max(...Object.values(S.cfg.dmax).map(Number)));
/* 전학 간 학생은 off로 숨긴다. 기록은 그대로 두고 studs()에서만 빠진다 */
const byNo = a => a.sort((x, y) => x.no - y.no), studs = () => byNo(RO().filter(s => !s.off)), hidden = () => byNo(RO().filter(s => s.off));
const act = (a, label, cls = "", data = "", x = "") => `<button type="button" class="b ${cls}" data-act="${a}" data-v="${esc(data)}" ${x}>${label}</button>`;
const opts = (list, cur) => list.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? "selected" : ""}>${esc(t)}</option>`).join("");
const subjOpts = (cur, blank = " ") => { const n = S.cfg.subjects.map(s => s.n), c = customs().filter(x => !n.includes(x)); if (cur && cur !== "-" && !n.includes(cur) && !c.includes(cur)) c.push(cur); return opts([["", blank], ["-", "- 공강"], ...n.map(x => [x, x])], cur || "") + (c.length ? `<optgroup label="직접 입력한 이름">${opts(c.map(x => [x, x]), cur || "")}</optgroup>` : "") + `<option value="+">✎ 직접 입력…</option>`; };
/* 과목 직접 입력 창 */
let subjFn = null;
function askSubj(fn) {
  subjFn = fn; const all = [...S.cfg.subjects.map(s => s.n), ...customs()];
  openDlg(`<form data-form="subj" style="display:grid;gap:12px"><h2>과목 직접 입력</h2><p class="hint">교과전담이라면 ‘5-1 과학’처럼 반과 과목을 함께 적어 보세요. 한 번 적은 이름은 다음부터 과목 목록에서 바로 고를 수 있고, 과목별 진도표에서도 반마다 따로 나옵니다. 이름에 과목 이름이 들어 있으면 그 과목 색으로 보입니다.</p><input id="subjIn" list="subjList" maxlength="30" required placeholder="예: 5-1 과학" aria-label="과목 이름"><datalist id="subjList">${all.map(x => `<option value="${esc(x)}">`).join("")}</datalist><div class="row"><button class="b main">넣기</button>${act("close", "그만두기")}</div></form>`, true, () => { subjFn = null; render(); });
  setTimeout(() => $("#subjIn")?.focus(), 30);
}

/* 시간표 칸 */
function les(d, p) {
  const l = lesson(d, p), k = `${d}|${p}`, n = `${md(d)} ${p}교시`;
  return `<div class="les ${l.s === "-" ? "free" : ""}" data-k="${k}" style="--c:${color(l.s)}"><select data-l="${k}|s" aria-label="${n} 과목">${subjOpts(l.s, "과목 선택")}</select><textarea data-l="${k}|t" placeholder="진도" aria-label="${n} 진도">${esc(l.t)}</textarea><textarea class="m" data-l="${k}|m" placeholder="준비물·쪽수" aria-label="${n} 준비물이나 쪽수">${esc(l.m)}</textarea></div>`;
}
function dayCards(d) {
  const o = offName(d), T = n => S.cfg.periods.find(x => +x.n === n);
  if (dow(d) % 6 === 0) return `<p class="off">주말입니다.</p>`;
  if (o) return `<p class="off">${esc(o)}, 수업이 없는 날입니다.</p>`;
  return `<div class="days" style="--n:${per(d).length}">${per(d).map(p => `<div data-now="${d}|${p}"><header><b>${p}교시</b><span>${T(p) ? esc(T(p).s + "–" + T(p).e) : ""}</span></header>${les(d, p)}</div>`).join("")}</div>`;
}
function weekTable(mon) {
  const ds = [0, 1, 2, 3, 4].map(i => addD(mon, i)), ps = per();
  return `<div class="scroll"><table class="week"><thead><tr><th></th>${ds.map(d => `<th><span class="${d === today() ? "today" : ""}">${DN[dow(d)]} ${md(d)}</span></th>`).join("")}</tr></thead><tbody>${ps.map(p => `<tr><th>${p}</th>${ds.map(d => offName(d) ? p === 1 ? `<td rowspan="${ps.length}" class="offcol"><div>${esc(offName(d))}</div></td>` : "" : p > maxOf(d) ? "<td></td>" : `<td data-now="${d}|${p}">${les(d, p)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const mover = (a, label) => `<div class="row">${act(a, "‹", "sq", -1, 'aria-label="이전"')}${act(a, label, "", 0)}${act(a, "›", "sq", 1, 'aria-label="다음"')}</div>`;

const V = {
  home() {
    const t = today(), noStu = !RO().length, noTT = !Object.keys(S).some(k => k.startsWith("tt-"));
    const start = noStu || noTT ? `<section class="box"><h2>처음 준비하기</h2><div class="row">${noStu ? `<a class="b main" href="#setup" data-act="tab" data-v="students">학생 등록하기</a>` : ""}${noTT ? `<a class="b main" href="#import">시간표 파일 넣기</a><a class="b" href="#setup" data-act="tab" data-v="base">시간표 직접 짜기</a>` : ""}<a class="b" href="#setup" data-act="tab" data-v="periods">시정표 확인하기</a>${Store.demo ? "" : act("demoOn", "예시로 둘러보기")}</div></section>` : "";
    return `${start}<section class="row" style="display:grid;gap:14px"><h1>${longD(t)}</h1>${dayCards(t)}</section>${leftBox()}
    <section style="display:grid;gap:12px"><div class="top"><h2>주간 시간표 ${md(U.week)}–${md(addD(U.week, 4))}</h2>${mover("week", "이번 주")}</div>${weekTable(U.week)}</section>`;
  },
  day() {
    const d = U.day, o = offName(d);
    return `<div class="top"><h1>${longD(d)}</h1><div class="row"><input type="date" id="dayPick" data-u="day" value="${d}" aria-label="날짜">${mover("day", "오늘")}</div></div>${dayCards(d)}
    <div class="row">${dow(d) % 6 === 0 ? "" : o ? act("offClear", "이 날은 수업하기") : `<input id="offName" maxlength="20" placeholder="예: 재량휴업일" aria-label="쉬는 날 이름">${act("offSet", "쉬는 날로 표시")}${act("dayBase", "기초 시간표 넣기")}`}<a class="b" href="#setup" data-act="tab" data-v="days">방학처럼 긴 기간 등록하기</a></div>
    <section style="display:grid;gap:12px"><div class="top"><h2>주간 시간표 ${md(monday(d))}–${md(addD(monday(d), 4))}</h2>${mover("dayWeek", "이번 주")}</div>${weekTable(monday(d))}</section>`;
  },
  month() {
    const [y, m] = U.month.split("-").map(Number), first = U.month + "-01", days = []; let d = monday(first);
    if (dow(first) % 6 === 0) d = addD(d, 7);
    while (d.slice(0, 7) <= U.month) { for (let i = 0; i < 5; i++) days.push(addD(d, i)); d = addD(d, 7); }
    return `<div class="top"><h1>${y}년 ${m}월</h1>${mover("month", "이번 달")}</div><p class="hint">날짜를 누르면 과목과 진도를 입력할 수 있습니다.</p>
    <div class="scroll"><div class="month">${[..."월화수목금"].map(x => `<b>${x}</b>`).join("")}${days.map(d => `<button class="mday ${d.slice(0, 7) !== U.month ? "out" : ""} ${d === today() ? "today" : ""}" data-act="openDay" data-v="${d}" aria-label="${longD(d)}"><strong>${+d.slice(8)}</strong>${offName(d) ? esc(offName(d)) : per(d).map(p => { const l = lesson(d, p); return l.s !== "-" && (l.s || l.t) ? `<span style="--c:${color(l.s)}">${p} ${esc(l.s)}${l.t ? " · " + esc(l.t) : ""}</span>` : ""; }).join("")}</button>`).join("")}</div></div>`;
  },
  year() {
    const wd = [1, 2, 3, 4, 5].map(w => +S.cfg.dmax[w]), W = []; for (let m = monday(yearStart()); m <= yearEnd(); m = addD(m, 7)) W.push(m);
    const cnt = {}; lessons().forEach(l => cnt[l.s] = (cnt[l.s] || 0) + 1);
    return `<div class="top"><h1>${S.cfg.year}학년도 연간 시간표</h1><div class="row">${act("toThis", "이번 주로 가기")}<a class="b" href="#setup" data-act="tab" data-v="days">쉬는 날 등록</a></div></div>
    <p class="hint">칸을 누르면 과목과 진도를 고칩니다. 아래에서 과목을 고른 뒤 칸을 누르면 그 과목이 바로 들어갑니다. 점은 진도를 적은 시간입니다.</p>
    <div class="pal"><button class="chip ${U.brush === null ? "on" : ""}" data-act="brush">칸 열어 고치기</button>${S.cfg.subjects.map(s => `<button class="chip ${U.brush === s.n ? "on" : ""}" style="--c:${color(s.n)}" data-act="brush" data-v="${esc(s.n)}">${esc(s.n)}<small data-cnt="${esc(s.n)}">${cnt[s.n] || ""}</small></button>`).join("")}${customs().map(n => `<button class="chip ${U.brush === n ? "on" : ""}" style="--c:${color(n)}" data-act="brush" data-v="${esc(n)}">${esc(n)}<small data-cnt="${esc(n)}">${cnt[n] || ""}</small></button>`).join("")}<button class="chip ${U.brush === "-" ? "on" : ""}" data-act="brush" data-v="-">- 공강</button><button class="chip ${U.brush === "" ? "on" : ""}" data-act="brush" data-v="" data-erase="1">지우개</button></div>
    <div class="scroll ybox"><table class="year" ${customs().length ? `style="min-width:${66 + wd.reduce((a, b) => a + b, 0) * 46}px"` : ""}><colgroup><col class="w"><col span="${wd.reduce((a, b) => a + b, 0)}"></colgroup><thead><tr><th></th>${[..."월화수목금"].map((x, i) => `<th class="d" colspan="${wd[i]}">${x}</th>`).join("")}</tr><tr><th>주</th>${wd.map(n => upto(n).map(p => `<th class="${p > 1 ? "" : "s"}">${p}</th>`).join("")).join("")}</tr></thead><tbody>${W.map(m => `<tr class="${m === monday(today()) ? "this" : ""}"><th>${md(m)}</th>${yearRow(m, wd)}</tr>`).join("")}</tbody></table></div>`;
  },
  progress() {
    const s2 = S.cfg.sem2, R = U.sem === "1" ? [yearStart(), addD(s2, -1)] : U.sem === "2" ? [s2, yearEnd()] : [yearStart(), yearEnd()];
    const all = lessons(...R), t = today(), by = {};
    for (const l of all) { const b = by[l.s] ??= {n: 0, done: 0, rec: 0}; b.n++; if (l.d <= t) b.done++; if (l.t) b.rec++; }
    const names = [...S.cfg.subjects.map(s => s.n).filter(n => by[n]), ...Object.keys(by).filter(n => !subjOf(n))];
    if (!by[U.subj]) U.subj = names[0] || "";
    const list = all.filter(l => l.s === U.subj);
    return `<div class="top"><h1>과목별 진도표</h1><div class="row"><select id="sem" data-u="sem" aria-label="학기">${opts([["all", "1년 전체"], ["1", "1학기"], ["2", "2학기"]], U.sem)}</select>${act("xlsProgress", "엑셀로 저장", "", "", all.length ? "" : "disabled")}</div></div>
    ${!all.length ? `<p class="empty">이 기간에 등록된 수업이 없습니다. 파일로 채우거나 기초 시간표를 먼저 넣어 주세요.</p>` : `<div class="scroll"><table class="flat"><thead><tr><th>과목</th><th class="n">총 시간</th><th class="n">오늘까지</th><th class="n">남은 시간</th><th class="n">진도 적음</th><th></th></tr></thead><tbody>${names.map(n => { const b = by[n]; return `<tr><td><button class="chip ${n === U.subj ? "on" : ""}" style="--c:${color(n)}" data-act="subj" data-v="${esc(n)}">${esc(n)}</button></td><td class="n"><b>${b.n}</b></td><td class="n">${b.done}</td><td class="n">${b.n - b.done}</td><td class="n">${b.rec}</td><td><span class="bar" style="--c:${color(n)}"><i style="width:${b.done / b.n * 100}%"></i></span></td></tr>`; }).join("")}<tr><td><b>합계</b></td><td class="n"><b>${all.length}</b></td><td class="n">${all.filter(l => l.d <= t).length}</td><td class="n">${all.filter(l => l.d > t).length}</td><td class="n">${all.filter(l => l.t).length}</td><td></td></tr></tbody></table></div>
    <section style="display:grid;gap:12px"><h2>${esc(U.subj)} 진도 ${list.length}시간</h2><div class="plog">${list.map((l, i) => { const k = `${l.d}|${l.p}`; return `<div class="les" data-k="${k}" style="--c:${color(l.s)}"><div class="meta"><b>${i + 1}차시</b>${md(l.d)} (${DN[dow(l.d)]}) ${l.p}교시</div><div style="display:grid;gap:4px"><textarea data-l="${k}|t" placeholder="진도" aria-label="${i + 1}차시 진도">${esc(l.t)}</textarea><textarea class="m" data-l="${k}|m" placeholder="준비물·쪽수" aria-label="${i + 1}차시 준비물이나 쪽수">${esc(l.m)}</textarea></div></div>`; }).join("")}</div></section>`}`;
  },
  import() {
    const I = U.imp;
    if (!I) return `<h1>파일로 시간표 채우기</h1><label class="drop" id="drop"><h2>주간학습안내나 연간시간표를 여기에 놓으세요</h2><p class="hint">HWPX, PDF 파일을 읽어 과목만 가져옵니다. 이미 적어 둔 진도와 준비물은 그대로 둡니다.</p><input type="file" id="file" accept=".hwpx,.pdf,.hwp" aria-label="시간표 파일"></label>${U.impMsg ? `<p class="off" role="alert">${esc(U.impMsg)}</p>` : ""}<p class="hint">넣기 전에 날짜와 과목을 확인하고 고칠 수 있습니다. 파일은 이 화면 안에서만 읽고 따로 올리지 않습니다.</p>`;
    const w = I.weeks[I.i], unk = {}, cnt = {}; let n = 0, mx = 1;
    for (const k of I.weeks) for (const d in k.cells) for (const p in k.cells[d]) { const c = k.cells[d][p]; if (c.s && c.s !== "-") mx = Math.max(mx, +p); if (c.s === "-") continue; if (c.s) { n++; cnt[c.s] = (cnt[c.s] || 0) + 1; } else if (c.raw) unk[c.raw] = (unk[c.raw] || 0) + 1; }
    mx = Math.max(mx, per().length); const over = impOver(I), miss = I.weeks.filter(k => !k.mon).length;
    return `<div class="top"><h1>${I.weeks.length}주, ${n}시간을 찾았습니다. 아직 넣기 전입니다</h1>${act("impCancel", "다른 파일 고르기")}</div><p class="hint">${esc(I.name)}</p>
    <div class="row">${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([s, c]) => `<span class="chip" style="--c:${color(s)}">${esc(s)}<small>${c}</small></span>`).join("")}</div>
    ${Object.keys(unk).length ? `<section class="box"><h3>과목으로 알아보지 못한 글자</h3><p class="hint">과목이면 골라 주세요. 그대로 두면 빈칸이 됩니다.</p><div class="row">${Object.entries(unk).slice(0, 40).map(([r, c]) => `<label class="f"><span>${esc(r)} (${c})</span><select data-unk="${esc(r)}">${opts([["", "빈칸"], ["+", "새 과목으로 추가"], ...S.cfg.subjects.map(s => [s.n, s.n])], "")}</select></label>`).join("")}</div></section>` : ""}
    <section class="box"><div class="top"><div class="row">${act("impMove", "‹", "sq", -1, `aria-label="이전 주" ${I.i ? "" : "disabled"}`)}<h3>${I.i + 1} / ${I.weeks.length}주</h3>${act("impMove", "›", "sq", 1, `aria-label="다음 주" ${I.i < I.weeks.length - 1 ? "" : "disabled"}`)}</div><div class="row"><label class="row">시작하는 월요일 <input type="date" id="impMon" value="${w.mon || ""}"></label>${act("impDrop", "이 주 빼기", "del")}</div></div>
    ${w.mon ? w.guess ? `<p class="minus">파일에 날짜가 없어 앞 주 다음으로 넣었습니다. 날짜를 확인해 주세요.</p>` : "" : `<p class="minus">날짜를 찾지 못했습니다. 시작하는 월요일을 골라 주세요.</p>`}
    <div class="scroll"><table class="pv"><thead><tr><th style="width:36px"></th>${[1, 2, 3, 4, 5].map(d => `<th>${DN[d]} ${w.mon ? md(addD(w.mon, d - 1)) : ""}</th>`).join("")}</tr></thead><tbody>${Array.from({length: mx}, (_, i) => i + 1).map(p => `<tr><th>${p}</th>${[1, 2, 3, 4, 5].map(d => { const c = w.cells[d]?.[p]; return `<td><select data-pv="${d}|${p}" style="--c:${color(c?.s)}" aria-label="${DN[d]}요일 ${p}교시">${subjOpts(c?.s)}</select></td>`; }).join("")}</tr>`).join("")}</tbody></table></div></section>
    ${over.length ? `<section class="box"><p>설정한 교시 수보다 늦은 수업이 파일에 있습니다: ${over.map(([w, n]) => `${DN[w]}요일 ${n}교시`).join(", ")}</p><label class="ck"><input type="checkbox" id="impFit" ${I.fit ? "checked" : ""}>요일별 교시 수를 파일에 맞춰 늘리기</label><p class="hint">체크하지 않으면 그 시간은 시간표에 보이지 않습니다.</p></section>` : ""}
    ${impBar(miss)}`;
  },
  reward() {
    const st = studs(), t = bal(), P = S.cfg.opt.pts;
    for (const i of [...U.sel]) if (!st.some(s => s.id === i)) U.sel.delete(i);
    if (!st.length) return `<h1>으쓱 머쓱${clsTag()}</h1><p class="empty">등록된 학생이 없습니다.</p><div><a class="b main" href="#setup" data-act="tab" data-v="students">학생 등록하기</a></div>`;
    const good = U.kind === "good", n = U.sel.size, Q = U.queue = U.queue.filter(q => st.some(s => s.id === q.sid)), wait = {}; Q.forEach(q => (wait[q.sid] ??= []).push((q.pt > 0 ? "+" : "−") + Math.abs(q.pt)));
    return `<div class="top"><div class="row"><h1>으쓱 머쓱${clsTag()}</h1><div class="row"><div class="seg" role="group" aria-label="주는 방법"><button data-act="many" data-v="" class="${U.many ? "" : "on"}" aria-pressed="${!U.many}">바로 주기</button><button data-act="many" data-v="1" class="${U.many ? "on" : ""}" aria-pressed="${U.many}">모아서 한번에 주기</button></div>${act("selAll", n === st.length ? "선택 풀기" : "모두 선택")}<a class="b" href="#setup" data-act="tab" data-v="reasons">이유 고치기</a><span class="hint">${n ? `${n}명 선택` : "학생을 먼저 누르세요"}</span></div></div><div class="row">${["pts|포인트 보기", "anim|애니메이션", "sound|소리"].map(x => { const [k, l] = x.split("|"); return `<label class="ck"><input type="checkbox" id="opt-${k}" data-opt="${k}" ${S.cfg.opt[k] ? "checked" : ""}>${l}</label>`; }).join("")}</div></div>
    ${strip()}
    <div class="sts ${good ? "" : "x"}">${st.map(s => { const h = U.hit[s.id]; return `<button class="st ${U.sel.has(s.id) ? "on" : ""} ${h ? h > 0 ? "up" : "down" : ""}" data-act="sel" data-v="${esc(s.id)}" aria-pressed="${U.sel.has(s.id)}"><i>${esc(s.no)}번${h ? `<u>${h > 0 ? "으쓱 +" : "머쓱 −"}${Math.abs(h)}</u>` : wait[s.id] ? `<u>${wait[s.id].join(" ")}</u>` : ""}</i><b>${esc(s.name)}</b>${P ? `<em class="${t[s.id] < 0 ? "m" : ""}">${t[s.id] || 0}점</em>` : ""}</button>`; }).join("")}</div>
    <section class="dock ${n || Q.length ? "" : "idle"} ${U.many || Q.length ? "many" : ""}" aria-label="으쓱 머쓱 주기">
    <div class="ctl"><div class="modes"><button class="g ${good ? "on" : ""}" data-act="kind" data-v="good" aria-pressed="${good}">으쓱</button><button class="x ${good ? "" : "on"}" data-act="kind" data-v="bad" aria-pressed="${!good}">머쓱</button></div>
    <div class="pts" role="group" aria-label="점수">${upto(10).map(i => `<button class="${U.pt === i ? "on" : ""}" data-act="pt" data-v="${i}" aria-pressed="${U.pt === i}">${i}</button>`).join("")}</div></div>
    <div class="rs ${good ? "" : "x"}">${S.cfg[U.kind].map((r, i) => r ? `<button data-act="give" data-v="${i}" ${n ? "" : "disabled"}>${esc(r)}</button>` : "").join("")}</div>${U.many || Q.length ? `<div class="go">${act("qGive", `한번에 주기<b>${Q.length}건</b>`, "main", "", Q.length ? "" : "disabled")}${act("qShow", "목록 보기", "", "", Q.length ? "" : "disabled")}</div>` : ""}</section>
    ${U.many || Q.length ? `<section class="queue" aria-label="모은 목록"><h2>모은 목록 ${Q.length}건</h2><div class="qs">${Q.length ? Q.map(q => { const s = st.find(x => x.id === q.sid); return `<div><b>${esc(s.no)}번 ${esc(s.name)}</b><span>${esc(q.r)}</span><select data-q="${q.id}" class="${q.pt > 0 ? "plus" : "minus"}" aria-label="${esc(s.name)} 점수">${opts(upto(10).map(x => [x, (q.pt > 0 ? "+" : "−") + x]), Math.abs(q.pt))}</select><button class="qx" data-act="qDel" data-v="${q.id}" aria-label="${esc(s.name)} ${esc(q.r)} 빼기">빼기</button></div>`; }).join("") : `<p class="hint">학생, 점수, 이유를 차례로 누르면 여기에 쌓입니다. 으쓱과 머쓱을 섞어도 됩니다.</p>`}</div><div class="row">${Q.length ? act("qClear", "비우기") : ""}${act("qGive", "한번에 주기", "main", "", Q.length ? "" : "disabled")}</div></section>` : ""}`;
  },
  check() {
    const L = tasks(), st = studs(), x = L.find(a => a.k === U.task) || L[0]; U.task = x?.k || "";
    if (!RO().length) return `<h1>${clsTag()}체크리스트</h1><p class="empty">학생을 등록하면 과제를 만들고 확인할 수 있습니다.</p><div><a class="b main" href="#setup" data-act="tab" data-v="students">학생 등록하기</a></div>`;
    const count = a => { const m = taskStuds(a, st); return [m.filter(s => a.done[s.id]).length, m.length]; };
    const mine = x ? taskStuds(x, st) : [], n = mine.filter(s => x.done[s.id]).length, extra = x ? st.filter(s => !mine.includes(s)) : [];
    return `<h1>${clsTag()}체크리스트</h1>
    <form class="row newtask" data-form="task"><input id="tkT" maxlength="60" required placeholder="과제 이름, 예: 수학 익힘 40~41쪽" aria-label="과제 이름"><input type="date" id="tkD" required value="${today()}" aria-label="과제 날짜"><button class="b main">과제 추가</button></form>
    ${x ? `<div class="chk"><nav class="tasks" aria-label="과제 목록">${L.slice(0, U.taskN).map(a => { const [d, m] = count(a); return `<button class="${a.k === x.k ? "on" : ""}" data-act="task" data-v="${a.k}" aria-pressed="${a.k === x.k}"><span>${md(a.d)} (${DN[dow(a.d)]})</span><b>${esc(a.t)}</b><em>${m && d === m ? "모두 했어요" : `${d}/${m}명`}</em></button>`; }).join("")}${L.length > U.taskN ? act("taskMore", "지난 과제 더 보기") : ""}</nav>
    <section class="chkm"><div class="row"><input id="tkET" class="tname" value="${esc(x.t)}" maxlength="60" data-task="t" aria-label="과제 이름 고치기"><input type="date" id="tkED" value="${x.d}" data-task="d" aria-label="과제 날짜 고치기">${act("taskDel", "과제 삭제", "del")}</div>
    <div class="top"><p class="cnt"><b>${n}명</b> 했고 <b class="${n < mine.length ? "minus" : ""}">${mine.length - n}명</b> 안 했습니다. <span class="hint">한 학생을 누르세요.</span></p><div class="row">${extra.length ? act("taskJoin", `빠진 학생 ${extra.length}명 넣기`) : ""}${act("taskAll", "모두 했어요", "", "1", n < mine.length ? "" : "disabled")}${act("taskAll", "모두 지우기", "", "", n ? "" : "disabled")}</div></div>
    <div class="sts">${mine.map(s => { const ok = !!x.done[s.id]; return `<button class="st ${ok ? "on" : ""}" data-act="taskOk" data-v="${esc(s.id)}" aria-pressed="${ok}"><i>${esc(s.no)}번</i><b>${esc(s.name)}</b><em class="${ok ? "" : "m"}">${ok ? "했어요" : "안 했어요"}</em></button>`; }).join("")}</div></section></div>` : `<p class="empty">과제를 추가하면 학생마다 했는지 눌러서 표시할 수 있습니다.</p>`}`;
  },
  shop() {
    const H = SH(), st = studs(), t = bal(), give = H.mode === "spend";
    if (!H.on) return `<h1>학급 상점${clsTag()}</h1><p class="empty">학급 상점을 운영하지 않고 있습니다.</p><div><a class="b main" href="#setup" data-act="tab" data-v="shop">설정에서 켜기</a></div>`;
    if (!st.some(s => s.id === U.buyer)) U.buyer = "";
    const s = st.find(x => x.id === U.buyer), b = s ? t[s.id] || 0 : 0, mine = s ? buys().filter(e => e.sid === s.id && e.kind === "buy" && !e.used) : [];
    return `<div class="top"><h1>학급 상점${clsTag()}</h1><a class="b" href="#setup" data-act="tab" data-v="shop">보상 고치기</a></div>${give ? strip() : ""}
    <div class="shop"><section class="sts">${st.map(x => `<button class="st ${x.id === U.buyer ? "on" : ""}" data-act="buyer" data-v="${esc(x.id)}" aria-pressed="${x.id === U.buyer}"><i>${esc(x.no)}번</i><b>${esc(x.name)}</b><em class="${(t[x.id] || 0) < 0 ? "m" : ""}">${t[x.id] || 0}점</em></button>`).join("")}</section>
    <section class="box buyer">${s ? `<h2>${esc(s.no)}번 ${esc(s.name)}</h2><p class="bal">쓸 수 있는 점수 <b>${b}점</b></p>
      ${H.items.length ? `<div class="items">${H.items.map(x => `<button data-act="buy" data-v="${esc(x.id)}" ${b >= x.c ? "" : "disabled"} aria-label="${esc(x.n)} ${+x.c}점에 사기"><b>${esc(x.n)}</b><span>${+x.c}점</span></button>`).join("")}</div>` : `<p class="hint">설정에서 보상을 먼저 만들어 주세요.</p>`}
      ${give ? `<form class="row" data-form="give"><input class="num" type="number" id="gvN" min="1" max="${Math.max(1, b)}" required placeholder="점수" aria-label="기부할 점수" ${b > 0 ? "" : "disabled"}><button class="b" ${b > 0 ? "" : "disabled"}>온도계에 기부</button></form>` : ""}
      ${mine.length ? `<div class="mine"><h3>아직 안 쓴 보상 ${mine.length}개</h3>${mine.map(e => `<div><span>${esc(e.item)} <small class="hint">${md(dayOf(e.ts))}</small></span>${act("useBuy", "사용함", "", e.id)}</div>`).join("")}</div>` : ""}` : `<h2>학생을 고르세요</h2><p class="hint">학생을 누르면 쓸 수 있는 점수와 살 수 있는 보상이 나옵니다.</p>`}</section></div>
    ${buyLog()}`;
  },
  history() {
    const L = filtered(), g = L.filter(e => e.pt > 0), b = L.filter(e => e.pt < 0), sum = a => a.reduce((n, e) => n + e.pt, 0);
    const gone = {}; logs().forEach(e => { if (!RO().some(s => s.id === e.sid)) gone[e.sid] = `${e.no}번 ${e.name} (명단에 없음)`; });
    return `<div class="top"><h1>부여 내역${clsTag()}</h1><div class="row"><label class="ck"><input type="checkbox" id="xMemo" data-opt="xmemo" ${S.cfg.opt.xmemo ? "checked" : ""}>메모도 함께 저장</label>${act("xlsLog", "엑셀로 저장", "main", "", L.length ? "" : "disabled")}</div></div>
    <div class="row" style="align-items:end"><label class="f">시작일<input type="date" id="hFrom" data-u="from" value="${U.from}"></label><label class="f">종료일<input type="date" id="hTo" data-u="to" value="${U.to}"></label><label class="f">학생<select id="hWho" data-u="who">${opts([["", "모든 학생"], ...studs().map(s => [s.id, `${s.no}번 ${s.name}`]), ...hidden().map(s => [s.id, `${s.no}번 ${s.name} (숨김)`]), ...Object.entries(gone)], U.who)}</select></label><label class="f">구분<select id="hType" data-u="type">${opts([["", "모두"], ["g", "으쓱"], ["b", "머쓱"]], U.type)}</select></label>${act("range", "오늘", "", "d")}${act("range", "이번 주", "", "w")}${act("range", "이번 달", "", "m")}${act("range", "전체", "", "a")}</div>
    <p><b>${L.length}건</b>, 으쓱 <span class="plus">+${sum(g)}</span>, 머쓱 <span class="minus">${sum(b)}</span>, 합계 ${sum(L)}점</p>
    ${L.length ? `<div class="scroll"><table class="flat hlog"><thead><tr><th>날짜</th><th>학생</th><th class="n">점수</th><th>이유</th><th>메모</th><th></th></tr></thead><tbody>${L.slice(0, U.page).map(e => `<tr><td>${stamp(e.ts)}</td><td>${esc(e.no)}번 ${esc(e.name)}</td><td class="n ${e.pt > 0 ? "plus" : "minus"}">${e.pt > 0 ? "으쓱 +" : "머쓱 "}${+e.pt}</td><td>${esc(e.r)}</td><td class="memo"><input value="${esc(e.m || "")}" data-memo="${esc(e.id)}|${e.ts}" maxlength="200" placeholder="메모" aria-label="${esc(e.name)} ${esc(e.r)} 메모"></td><td class="n">${act("delLog", "취소", "del", e.id, `aria-label="${esc(e.name)} ${esc(e.r)} 취소"`)}</td></tr>`).join("")}</tbody></table></div>${L.length > U.page ? `<div>${act("more", "더 보기")}</div>` : ""}` : `<p class="empty">조건에 맞는 내역이 없습니다.</p>`}`;
  },
  thermo() {
    const T = TH(), G = [...T.goals].sort((a, b) => a.at - b.at), top = heatTop(), H = 422, pos = [];
    G.forEach((g, i) => pos[i] = Math.max(+g.at / top * H, i ? pos[i - 1] + 32 : 0));
    for (let i = G.length - 1, cap = H; i >= 0; i--, cap = pos[i + 1] - 32) pos[i] = Math.min(pos[i], cap);
    const next = G.find(g => g.at > T.v);
    return `<div class="top"><h1>학급 온도계${clsTag()}</h1><p>${next ? `다음 보상까지 <b>${next.at - T.v}도</b> 남았습니다.` : ""}</p></div>
    <div class="thermo"><div class="tube" role="img" aria-label="현재 ${T.v}도"><div class="glass"><div class="fill" data-fill="height" style="height:${T.v / top * 100}%"></div></div><div class="bulb">${T.v}°</div><div class="neck"></div>${G.slice(0, 13).map((g, i) => `<div class="goal ${g.hit ? "ok" : ""}" style="bottom:${104 + pos[i]}px"><b>${+g.at}°</b><span>${esc(g.r)}${g.hit ? " 달성" : ""}</span></div>`).join("")}</div>
    <section style="display:grid;gap:18px;align-content:start"><div class="box"><h2>온도 바꾸기</h2><div class="row">${[-10, -5, -1].map(n => act("heat", "−" + -n, "", n)).join("")}${[1, 5, 10].map(n => act("heat", "+" + n, "main", n)).join("")}</div><label class="f">학생 점수 반영${modeSel("tmode")}</label><p class="hint">${giveOnly() ? "학급 상점의 ‘기부로만 올리기’가 켜져 있어 으쓱 머쓱은 온도에 반영되지 않고, 학생이 기부한 점수만큼 올라갑니다. 설정 > 학급 상점에서 바꿀 수 있습니다." : "바꾼 다음에 새로 주는 점수부터 적용됩니다."}</p></div>
    <div class="box"><h2>목표와 보상</h2><div class="list">${G.map(g => `<div><input class="num" type="number" min="1" max="100000" value="${+g.at}" data-goal="${esc(g.id)}|at" aria-label="목표 온도"><input value="${esc(g.r)}" maxlength="60" data-goal="${esc(g.id)}|r" placeholder="보상" aria-label="보상 내용">${act("goalDel", "삭제", "del", g.id)}</div>`).join("")}</div>
    <form class="list" data-form="goal"><div><input class="num" type="number" id="gAt" min="1" max="100000" required placeholder="온도" aria-label="새 목표 온도"><input id="gR" maxlength="60" required placeholder="예: 영화 보는 날" aria-label="새 보상 내용"><button class="b main">추가</button></div></form></div>
    <div>${act("heatReset", "온도계 처음부터 시작하기", "del")}</div></section></div>`;
  },
  lotto() {
    const L = LO(), on = L.slots.length === 100, sum = L.prizes.reduce((n, p) => n + (+p.q || 0), 0), CC = ["#ffc72c", "#69b7f2", "#ff7f73", "#b7bec9", "#9ed15a"];
    const left = {}; if (on) L.slots.forEach((n, i) => { if (!L.open[i + 1]) left[n] = (left[n] || 0) + 1; });
    return `<div class="top"><h1>로또${clsTag()}</h1>${on ? `<div class="row"><select id="pick" data-u="pick" aria-label="뽑는 학생">${opts([["", "뽑는 학생 고르기"], ...studs().map(s => [s.id, `${s.no}번 ${s.name}`])], U.pick)}</select>${act("lucky", "아무 번호나 뽑기", "main", "", Object.keys(L.open).length < 100 ? "" : "disabled")}</div>` : ""}</div>
    ${on ? `<div class="balls">${L.slots.map((p, i) => L.open[i + 1] ? `<button class="ball done" disabled>${esc(p)}</button>` : `<button class="ball" style="--c:${CC[Math.floor(i / 20)]}" data-act="ball" data-v="${i + 1}" aria-label="${i + 1}번 뽑기">${i + 1}</button>`).join("")}</div>` : ""}
    <div class="lot ${on ? "" : "new"}">${on ? `<section class="box"><h2>남은 보상</h2><table><tbody>${Object.entries(left).map(([n, c]) => `<tr><td>${esc(n)}</td><td class="n">${c}개</td></tr>`).join("")}</tbody></table></section>` : `<p class="empty">보상과 개수를 정하고 ‘새 판 만들기’를 누르면 번호 100개에 보상이 무작위로 숨겨집니다.</p>`}
    <section class="box"><h2>보상 넣기</h2><div class="list">${L.prizes.map((p, i) => `<div><input value="${esc(p.n)}" maxlength="30" data-prize="${i}|n" aria-label="보상 이름"><input class="num" type="number" min="0" max="100" value="${+p.q}" data-prize="${i}|q" aria-label="개수">${act("prizeDel", "삭제", "del", i)}</div>`).join("")}</div>
    <label class="f">보상이 없는 칸에 쓸 말<input id="none" value="${esc(L.none)}" maxlength="30"></label><p id="psum" class="${sum > 100 ? "minus" : ""}">${prizeSum(sum)}</p><div class="row">${act("prizeAdd", "보상 추가")}${act("newBoard", "새 판 만들기", "main", "", sum > 100 || !sum ? "disabled" : "")}</div></section></div>
    ${drawLog()}`;
  },
  setup() {
    const C = S.cfg, T = {students: "학생", reasons: "으쓱 머쓱 이유", periods: "시정표·교시 수", days: "쉬는 날", subjects: "과목", base: "기초 시간표", shop: "학급 상점", etc: "학급·백업"};
    const body = {
      students: () => `${clsBox()}<div class="grid2"><div class="stk"><section class="box"><h2>${S.cfg.groups.length ? esc(clsName()) + " " : ""}학생 ${studs().length}명</h2>${studs().length ? `<div class="list">${studs().map(s => `<div><input class="num" type="number" min="1" max="999" value="${esc(s.no)}" data-stu="${esc(s.id)}|no" aria-label="번호"><input value="${esc(s.name)}" maxlength="20" data-stu="${esc(s.id)}|name" aria-label="이름">${act("stuHide", "숨기기", "", s.id, `aria-label="${esc(s.name)} 숨기기"`)}${act("stuDel", "삭제", "del", s.id, `aria-label="${esc(s.name)} 삭제"`)}</div>`).join("")}</div><p class="hint">전학 간 학생은 ‘숨기기’를 누르세요. 으쓱 머쓱과 로또의 학생 목록에서 빠지고, 점수와 기록은 그대로 남습니다.</p>` : `<p class="hint">등록된 학생이 없습니다.</p>`}</section>${hidden().length ? `<section class="box"><h2>숨긴 학생 ${hidden().length}명</h2><div class="list">${hidden().map(s => `<div><span>${esc(s.no)}번 ${esc(s.name)}</span>${act("stuShow", "다시 보이기", "", s.id, `aria-label="${esc(s.name)} 다시 보이기"`)}</div>`).join("")}</div></section>` : ""}</div><form class="box" data-form="stu"><h2>학생 추가</h2><label class="f">한 줄에 한 명씩 적어 주세요. 번호를 빼면 순서대로 매깁니다.<textarea id="names" rows="10" required placeholder="1 김가온&#10;2 이나래&#10;3 박도윤"></textarea></label><button class="b main">추가하기</button></form></div>`,
      reasons: () => `<div class="grid2">${[["good", "으쓱 이유"], ["bad", "머쓱 이유"]].map(([k, t]) => `<section class="box"><h2>${t} 15개</h2><div class="list">${Array.from({length: 15}, (_, i) => `<div><span class="n" style="width:24px">${i + 1}</span><input value="${esc(C[k][i])}" maxlength="30" data-reason="${k}|${i}" aria-label="${t} ${i + 1}"></div>`).join("")}</div></section>`).join("")}</div><p class="hint">비워 둔 칸은 단추로 나오지 않습니다.</p>`,
      periods: () => `<section class="box"><h2>시정표</h2><p class="hint">지금 몇 교시인지 이 시각으로 계산합니다. 교시가 아닌 시간은 ‘수업 아님’으로 두세요.</p><div class="list">${C.periods.map((p, i) => `<div style="flex-wrap:wrap"><input value="${esc(p.k)}" maxlength="20" data-per="${i}|k" aria-label="이름" style="flex:1 1 120px"><input type="time" value="${esc(p.s)}" data-per="${i}|s" aria-label="시작"><input type="time" value="${esc(p.e)}" data-per="${i}|e" aria-label="끝"><select data-per="${i}|n" aria-label="교시">${opts([[0, "수업 아님"], ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => [n, n + "교시"])], p.n)}</select>${act("perDel", "삭제", "del", i)}</div>`).join("")}</div><div>${act("perAdd", "시간 추가")}</div></section><section class="box"><h2>요일별 교시 수</h2><p class="hint">일간, 주간, 월간, 연간 시간표에 그 요일의 마지막 교시까지만 보입니다. 줄여도 적어 둔 내용은 지워지지 않고, 다시 늘리면 나타납니다.</p><div class="row">${[1, 2, 3, 4, 5].map(w => `<label class="f">${DN[w]}요일<select id="dmax${w}" data-dmax="${w}">${opts(upto(8).map(n => [n, n + "교시"]), C.dmax[w])}</select></label>`).join("")}</div></section>`,
      days: () => { const one = Object.keys(S).filter(k => k.startsWith("tt-")).sort().flatMap(k => Object.keys(S[k]).sort().filter(d => S[k][d].off)); return `<div class="grid2"><section class="box"><h2>등록한 쉬는 날</h2>${C.breaks.length + one.length ? `<div class="list brk">${[...C.breaks].sort((a, b) => a.from < b.from ? -1 : 1).map(b => `<div><input value="${esc(b.n)}" maxlength="20" data-brk="${esc(b.id)}|n" aria-label="이름"><input type="date" value="${esc(b.from)}" data-brk="${esc(b.id)}|from" aria-label="시작일"><input type="date" value="${esc(b.to)}" data-brk="${esc(b.id)}|to" aria-label="종료일">${act("brkDel", "삭제", "del", b.id)}</div>`).join("")}${one.map(d => `<div><span style="flex:1">${esc(S[ttk(d)][d].off)}, ${longD(d)}</span>${act("oneDel", "삭제", "del", d)}</div>`).join("")}</div>` : `<p class="hint">아직 등록한 날이 없습니다.</p>`}<p class="hint">쉬는 날은 모든 시간표에서 수업이 보이지 않고 과목별 총 시간에서도 빠집니다. 적어 둔 내용은 남아 있어 삭제하면 다시 나타납니다. 양력 공휴일은 따로 등록하지 않아도 됩니다.</p></section>
      <form class="box" data-form="brk"><h2>쉬는 날 추가</h2><label class="f">이름<input id="bkN" maxlength="20" required list="bkL" placeholder="예: 여름방학"><datalist id="bkL">${["여름방학", "겨울방학", "학년말 방학", "재량휴업일", "개교기념일", "설날 연휴", "추석 연휴", "대체공휴일"].map(x => `<option value="${x}">`).join("")}</datalist></label><label class="f">시작일<input type="date" id="bkF" required></label><label class="f">종료일 (하루만 쉬면 비워 두세요)<input type="date" id="bkT"></label><button class="b main">추가하기</button></form></div>`; },
      subjects: () => `<section class="box"><h2>과목</h2><p class="hint">줄임말은 파일에서 과목을 알아볼 때 쓰고, 첫 번째 것이 연간 시간표에 보입니다. 쉼표로 나눠 적으세요.</p><div class="list">${C.subjects.map((s, i) => `<div><input type="color" value="${color(s.n)}" data-sub="${i}|c" aria-label="${esc(s.n)} 색"><input value="${esc(s.n)}" maxlength="20" data-sub="${i}|n" aria-label="과목 이름"><input value="${esc(s.a.join(", "))}" maxlength="80" data-sub="${i}|a" aria-label="${esc(s.n)} 줄임말">${act("subDel", "삭제", "del", i)}</div>`).join("")}</div><div>${act("subAdd", "과목 추가")}</div></section>`,
      base: () => `<section class="box"><h2>기초 시간표</h2><p class="hint">매주 되풀이되는 시간표를 짠 뒤 기간을 정해 한꺼번에 넣습니다. 공휴일과 쉬는 날로 표시한 날은 건너뜁니다. 수업이 없는 교시는 [- 공강]을 고르면 시간표에서 빈자리로 보입니다.</p><div class="scroll"><table class="pv"><thead><tr><th style="width:36px"></th>${[..."월화수목금"].map(x => `<th>${x}</th>`).join("")}</tr></thead><tbody>${per().map(p => `<tr><th>${p}</th>${[1, 2, 3, 4, 5].map(d => p > C.dmax[d] ? "<td></td>" : `<td><select data-base="${d}|${p}" style="--c:${color(C.base[d]?.[p])}" aria-label="${DN[d]}요일 ${p}교시">${subjOpts(C.base[d]?.[p])}</select></td>`).join("")}</tr>`).join("")}</tbody></table></div><div class="row" style="align-items:end"><label class="f">시작일<input type="date" id="bFrom" value="${today()}"></label><label class="f">종료일<input type="date" id="bTo" value="${yearEnd()}"></label><select id="bMode" aria-label="넣는 방법">${opts([["fill", "비어 있는 칸만 채우기"], ["over", "기존 과목 바꾸기"]], "fill")}</select>${act("baseFill", "이 기간에 넣기", "main")}</div></section>`,
      shop: () => { const H = SH(); return `<div class="grid2"><section class="box"><h2>학급 상점</h2><label class="ck"><input type="checkbox" id="shopOn" data-shop="on" ${H.on ? "checked" : ""}>학급 상점 운영하기</label><p class="hint">켜면 왼쪽 메뉴에 ‘학급 상점’이 생깁니다. 학생은 쓸 수 있는 점수만큼 보상을 살 수 있고, 산 만큼 학생 점수가 줄어듭니다. 부여 내역은 그대로 남습니다.</p>
      <h3>보상을 살 때 학급 온도계는</h3><div class="modepick">${[["keep", "깎이지 않음", "온도계는 학생이 받은 점수대로만 움직입니다. 보상을 사도 온도는 그대로입니다."], ["spend", "깎임, 대신 기부할 수 있음", "보상을 산 점수만큼 온도가 내려갑니다. 학생은 자기 점수를 온도계에 기부해 온도를 올릴 수 있습니다."]].map(([v, l, h]) => `<label><input type="radio" name="shopMode" value="${v}" data-shop="mode" ${H.mode === v ? "checked" : ""}><b>${l}</b><span>${h}</span></label>`).join("")}</div>${H.mode === "spend" ? `<label class="ck" style="margin-top:4px"><input type="checkbox" id="shopOnly" data-shop="only" ${H.only ? "checked" : ""}>온도계는 기부로만 올리기</label><p class="hint">켜면 으쓱 머쓱을 받아도 학급 온도계가 오르지 않고, 학생이 기부한 점수만큼만 오릅니다. 보상을 살 때도 온도가 내려가지 않습니다. 이중으로 오르는 것을 막고 싶을 때 켜세요.</p>` : ""}<p class="hint">학급 온도계의 ‘학생 점수 반영’을 ‘반영 안 함’으로 두면 보상을 사도 온도가 내려가지 않습니다. 바꾼 다음 거래부터 적용됩니다.</p></section>
      <section class="box"><h2>보상 ${H.items.length}개 <span class="hint">최대 30개</span></h2>${H.items.length ? `<div class="list">${H.items.map(x => `<div><input value="${esc(x.n)}" maxlength="30" data-item="${esc(x.id)}|n" aria-label="보상 이름"><input class="num" type="number" min="1" max="9999" value="${+x.c}" data-item="${esc(x.id)}|c" aria-label="${esc(x.n)} 점수"><span>점</span>${act("itemDel", "삭제", "del", x.id, `aria-label="${esc(x.n)} 삭제"`)}</div>`).join("")}</div>` : `<p class="hint">아직 보상이 없습니다.</p>`}
      ${H.items.length < 30 ? `<form class="list" data-form="item"><div><input id="itN" maxlength="30" required placeholder="예: 자리 바꾸기권" aria-label="새 보상 이름"><input class="num" type="number" id="itC" min="1" max="9999" required placeholder="점수" aria-label="새 보상 점수"><button class="b main">추가</button></div></form>` : `<p class="hint">보상은 30개까지 만들 수 있습니다.</p>`}</section></div>`; },
      etc: () => `<div class="grid2"><section class="box"><h2>학급</h2><label class="f">학급 이름<input data-cfg="cls" id="clsName" maxlength="20" value="${esc(C.cls)}"></label><label class="f">학년도<input type="number" data-cfg="year" id="yr" min="2020" max="2100" value="${+C.year}"></label><label class="f">2학기 시작일<input type="date" data-cfg="sem2" id="sem2" value="${esc(C.sem2)}"></label></section><section class="box"><h2>백업</h2><p class="hint">${Store.mode === "local" ? "자료는 이 컴퓨터의 이 브라우저에만 저장됩니다. 방문 기록을 지우면 함께 사라질 수 있으니 가끔 백업해 주세요." : "자료는 내 계정에 저장됩니다. 다른 컴퓨터에서도 같은 계정으로 열면 이어집니다."}</p><div>${act("backup", "백업 파일 저장")}</div><label class="f">백업 파일 불러오기<input type="file" id="restore" accept=".json"></label><div>${act("wipe", "모든 자료 지우기", "del")}</div></section></div>`
    };
    return `<h1>설정</h1><div class="row" role="tablist">${Object.entries(T).map(([k, t]) => act("tab", t, U.tab === k ? "on" : "", k)).join("")}</div>${body[U.tab]()}`;
  }
};
/* 읽은 파일이 들어갈 기간 */
function impSpan(I) {
  const m = I.weeks.map(w => w.mon).filter(Boolean).sort(); if (!m.length) return null;
  const a = m[0], b = addD(m.at(-1), 4), full = d => `${d.slice(0, 4)}년 ${md(d)}`;
  return {a, b, text: `${full(a)}부터 ${full(b)}까지`, now: m.includes(monday(today())), out: I.weeks.filter(w => w.mon && (addD(w.mon, 4) < yearStart() || w.mon > yearEnd())).length};
}
function impBar(miss) {
  const I = U.imp, sp = impSpan(I);
  return `<section class="impbar" aria-label="시간표에 넣기"><div><b>${miss ? "첫 주 날짜를 정하면 시간표에 넣을 수 있습니다" : "아래 단추를 눌러야 시간표에 들어갑니다"}</b><span>${miss ? `날짜가 없는 주가 ${miss}개 있습니다. 첫 주 월요일을 고르면 나머지는 한 주씩 이어집니다.` : `${sp.text} 들어갑니다.`}</span>${sp?.out ? `<span class="minus">${sp.out}주는 ${S.cfg.year}학년도 날짜가 아니어서 연간 시간표에 보이지 않습니다. 날짜를 확인해 주세요.</span>` : !miss && !sp.now ? `<span class="minus">이번 주는 파일에 없어서 오늘 화면은 바뀌지 않습니다.</span>` : ""}</div><div class="row">${miss ? `<label class="row">첫 주 월요일 <input type="date" id="impFirst"></label>` : ""}<select id="impMode" aria-label="넣는 방법">${opts([["over", "기존 과목을 파일 내용으로 바꾸기"], ["fill", "비어 있는 칸만 채우기"]], I.mode)}</select>${act("impApply", "시간표에 넣기", "main", "", miss ? "disabled" : "")}</div></section>`;
}
/* 파일을 읽고 넣지 않은 채 다른 시간표로 갔을 때 */
const impLeft = () => U.imp && ["home", "day", "month", "year", "progress"].includes(U.view) ? `<section class="box impleft"><div><h2>읽은 파일이 아직 시간표에 들어가지 않았습니다</h2><p class="hint">${esc(U.imp.name)}</p></div><div class="row">${U.imp.weeks.some(w => !w.mon) ? `<a class="b main" href="#import">날짜 정하러 가기</a>` : `${act("impApply", "지금 시간표에 넣기", "main")}<a class="b" href="#import">내용 확인하기</a>`}${act("impCancel", "넣지 않기")}</div></section>` : "";
function impMon(i, v) {
  const I = U.imp; if (!(v >= "2000")) return;
  I.weeks[i].mon = monday(v); I.weeks[i].guess = false;
  for (i++; i < I.weeks.length && (!I.weeks[i].mon || I.weeks[i].guess); i++) { I.weeks[i].mon = addD(I.weeks[i - 1].mon, 7); I.weeks[i].guess = true; }
}
function impOver(I) { const m = {}; for (const k of I.weeks) for (const w in k.cells) for (const p in k.cells[w]) { const s = k.cells[w][p].s; if (s && s !== "-" && p <= 8 && +p > S.cfg.dmax[w]) m[w] = Math.max(m[w] || 0, +p); } return Object.entries(m); }
const modeSel = id => giveOnly() ? `<select id="${id}" disabled aria-label="학생 점수를 온도에 반영하는 방법" title="설정 > 학급 상점에서 바꿀 수 있습니다"><option>기부로만 올라감</option></select>` : `<select id="${id}" data-tmode aria-label="학생 점수를 온도에 반영하는 방법">${opts([["all", "으쓱·머쓱 반영"], ["good", "으쓱만 반영"], ["off", "반영 안 함"]], heatMode())}</select>`;
function strip() {
  const T = TH(), top = heatTop(), next = T.goals.filter(g => g.at > T.v).sort((a, b) => a.at - b.at)[0];
  return `<section class="tstrip" aria-label="학급 온도계"><a class="tb" href="#thermo" aria-label="현재 ${T.v}도, 학급 온도계 열기">${T.v}°</a><div class="tt"><div class="fill" data-fill="width" style="width:${T.v / top * 100}%"></div>${T.goals.map(g => `<i style="left:${g.at / top * 100}%" title="${+g.at}도 ${esc(g.r)}"></i>`).join("")}</div><p>${next ? `<b>${+next.at}° ${esc(next.r)}</b>까지 ${next.at - T.v}도` : T.goals.length ? "목표를 모두 이뤘습니다" : `<a href="#thermo">목표와 보상 정하기</a>`}</p>${modeSel("smode")}</section>`;
}
/* 오늘 화면: 최근 1주일(오늘 포함 7일) 과제를 안 한 학생. 교실 화면에 띄울 때를 생각해 이름은 펼쳐야 보인다 */
function leftBox() {
  const now = today(); let from = U.cfrom || addD(now, -6), t = U.cto || now; if (from > t) [from, t] = [t, from]; const own = !!(U.cfrom || U.cto), st = studs(), week = tasks().filter(x => x.d >= from && x.d <= t), L = week.map(x => ({x, m: taskStuds(x, st).filter(s => !x.done[s.id])})).filter(a => a.m.length);
  if (!tasks().length || (!week.length && !own)) return "";
  const who = st.map(s => ({s, m: L.filter(a => a.m.includes(s)).map(a => a.x)})).filter(a => a.m.length), day = x => `${md(x.d)} (${DN[dow(x.d)]})`;
  leftBox.d = {from, t, L, who, day};
  const chip = (x, s, label) => `<button class="who" data-act="leftOk" data-v="${x.k}|${esc(s.id)}" aria-label="${esc(s.name)}, ${esc(x.t)} 했어요로 바꾸기">${label}</button>`;
  return `<section class="box left"><div class="top"><h2>${clsTag()}${own ? `${md(from)}~${md(t)}` : "최근 1주일"} ${!week.length ? "과제가 없습니다" : L.length ? `안 한 과제 ${L.length}개, 학생 ${who.length}명` : "과제를 모두 했습니다"}</h2><div class="row"><label class="f lper">시작<input type="date" id="cFrom" data-u="cfrom" value="${from}"></label><label class="f lper">끝<input type="date" id="cTo" data-u="cto" value="${t}"></label>${own ? `<button class="b" data-act="leftWeek">최근 1주일로</button>` : ""}${L.length ? `<button class="b ${U.left ? "" : "main"}" data-act="left" aria-expanded="${U.left}">${U.left ? "접기" : "누가 안 했는지 보기"}</button>` : ""}<a class="b" href="#check">체크리스트 열기</a></div></div>
  ${U.left && L.length ? `<div class="row"><div class="seg" role="group" aria-label="보는 방법"><button data-act="leftBy" data-v="task" class="${U.leftBy === "task" ? "on" : ""}" aria-pressed="${U.leftBy === "task"}">과제별</button><button data-act="leftBy" data-v="who" class="${U.leftBy === "who" ? "on" : ""}" aria-pressed="${U.leftBy === "who"}">학생별</button></div><button class="b" data-act="leftCopy">${U.leftBy === "task" ? "과제별" : "학생별"}로 복사하기</button><span class="hint">${md(from)}부터 ${md(t)}까지입니다. 늦게라도 했으면 ${U.leftBy === "task" ? "이름을" : "과제를"} 누르세요.</span></div>
  <div class="lefts">${U.leftBy === "task" ? L.map(({x, m}) => `<div><p><span>${day(x)}</span><b>${esc(x.t)}</b></p><div class="row">${m.map(s => chip(x, s, `${esc(s.no)}번 ${esc(s.name)}`)).join("")}</div></div>`).join("") : who.map(({s, m}) => `<div><p><b>${esc(s.no)}번 ${esc(s.name)}</b><span>${m.length}개</span></p><div class="row">${m.map(x => chip(x, s, `${day(x)} ${esc(x.t)}`)).join("")}</div></div>`).join("")}</div>` : ""}</section>`;
}
/* 안 한 과제를 붙여넣기 좋은 글로 */
function leftText(by) {
  const {L, who} = leftBox.d, nm = s => `${s.no}번 ${s.name}`;
  return (by === "task" ? L.map(({x, m}) => `■ ${x.t}\n${m.map(nm).join(", ")}`) : who.map(({s, m}) => `■ ${nm(s)}\n${m.map(x => `- ${x.t}`).join("\n")}`)).join("\n\n");
}
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch {}
  const a = document.createElement("textarea"); a.value = txt; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok;
}
function setDone(k, ids, ok) { const x = S[k]; x.done ??= {}; for (const i of ids) ok ? x.done[i] ??= Date.now() : delete x.done[i]; Store.put(k); }
/* 여러 반 */
const clsTag = () => S.cfg.groups.length ? `<span class="clstag">${esc(clsName())}</span>` : "";
const clsPick = () => `<label class="clsp"><span>반</span><select id="clsPick" data-cls aria-label="반 고르기">${opts([["", S.cfg.cls || "우리 반"], ...S.cfg.groups.map(g => [g.id, g.n]), ["+", "＋ 반 추가하기"]], curCls())}</select></label>`;
function switchCls(id) {
  S.cfg.cur = id; Store.put("cfg"); if (typeof dropCards === "function") dropCards(); closeDlg();
  Object.assign(U, {sel: new Set(), pick: "", buyer: "", who: "", lwho: "", bwho: "", task: "", queue: [], hit: {}, v: undefined});
  render(); toast(`${clsName()}(으)로 바꿨습니다.`);
}
function clsBox() {
  const G = S.cfg.groups, cur = curCls();
  const row = (id, name, input) => `<div>${input}${id === cur ? `<span class="clstag">지금 보는 반</span>` : act("clsGo", "이 반 보기", "", id)}${id ? act("clsDel", "삭제", "del", id, `aria-label="${esc(name)} 삭제"`) : ""}</div>`;
  return `<section class="box" style="margin-bottom:24px"><div class="top"><h2>반 ${G.length + 1}개</h2>${act("clsNew", "반 추가", "main")}</div><p class="hint">교과전담처럼 여러 반을 맡으면 반을 추가하세요. 반마다 학생 명단, 으쓱 머쓱, 부여 내역, 학급 온도계, 로또, 학급 상점, 체크리스트가 따로 저장됩니다. 시간표와 으쓱 머쓱 이유는 모든 반이 함께 씁니다. 메뉴 맨 위의 ‘반’에서 언제든 바꿀 수 있습니다.</p>
  <div class="list">${row("", S.cfg.cls || "우리 반", `<input value="${esc(S.cfg.cls || "우리 반")}" maxlength="20" data-cfg="cls" aria-label="처음 반 이름">`)}${G.map(g => row(g.id, g.n, `<input value="${esc(g.n)}" maxlength="20" data-grp="${esc(g.id)}" aria-label="${esc(g.n)} 반 이름">`)).join("")}</div></section>`;
}
/* 상점 내역 */
function buyLog() {
  const all = buys(), names = {}; for (const s of studs()) names[s.id] = `${s.no}번 ${s.name}`; for (const e of all) names[e.sid] ??= `${e.no}번 ${e.name} (${RO().some(s => s.id === e.sid) ? "숨김" : "명단에 없음"})`;
  const L = all.filter(e => (!U.bwho || e.sid === U.bwho) && (!U.bkind || (U.bkind === "give" ? e.kind === "give" : e.kind === "buy" && !!e.used === (U.bkind === "used"))));
  const buy = L.filter(e => e.kind === "buy"), sum = a => a.reduce((n, e) => n + e.cost, 0);
  return `<section class="box draws"><h2>상점 내역</h2><div class="row" style="align-items:end"><label class="f">학생<select id="bWho" data-u="bwho">${opts([["", "모든 학생"], ...Object.entries(names)], U.bwho)}</select></label><label class="f">구분<select id="bKind" data-u="bkind">${opts([["", "모두"], ["new", "아직 안 쓴 보상"], ["used", "사용한 보상"], ...(SH().mode === "spend" || all.some(e => e.kind === "give") ? [["give", "온도계 기부"]] : [])], U.bkind)}</select></label></div>
  <p class="sum">${buy.length ? `보상 <b>${buy.length}개</b>, ${sum(buy)}점. 아직 안 쓴 보상 <b>${buy.filter(e => !e.used).length}개</b>` : "보상 0개"}${L.some(e => e.kind === "give") ? `, 기부 ${sum(L.filter(e => e.kind === "give"))}점` : ""}</p>
  ${L.length ? `<div class="hist" tabindex="0" aria-label="상점 내역"><table><thead><tr><th>날짜와 시간</th><th>학생</th><th>내용</th><th class="n">점수</th><th>사용</th><th></th></tr></thead><tbody>${L.slice(0, 500).map(e => `<tr><td>${drawAt(e.ts)}</td><td>${esc(names[e.sid])}</td><td>${e.kind === "give" ? "학급 온도계 기부" : esc(e.item)}</td><td class="n minus">−${e.cost}</td><td>${e.kind === "give" ? "" : e.used ? `<button class="b" data-act="useBuy" data-v="${e.id}" aria-label="${esc(e.item)} 사용 표시 지우기">${md(dayOf(e.used))} 사용함 ✓</button>` : act("useBuy", "사용함", "", e.id, `aria-label="${esc(e.item)} 사용함으로 표시"`)}</td><td class="n">${act("unBuy", e.kind === "give" ? "기부 취소" : "구입 취소", "del", e.id)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="hint">조건에 맞는 내역이 없습니다.</p>`}</section>`;
}
/* 구입과 기부를 기록하고 5초 취소 창을 띄운다 */
function trade(s, kind, item, cost) {
  const ts = Date.now(), k = buyk(ts), id = uid(), e = {ts, sid: s.id, no: s.no, name: s.name, kind, item, cost};
  if (kind === "give") e.th = bump(cost); else if (SH().mode === "spend" && TH().link && !giveOnly()) e.th = bump(-cost);
  (S[k] ??= {})[id] = e; Store.put(k); if (e.th) Store.put(ck("thermo"));
  const hit = kind === "give" ? reach() : [];
  SND[kind === "give" ? "good" : "win"]?.(); render();
  const card = cancelCard(kind === "give" ? `${s.name} 온도계에 ${cost}점 기부` : `${s.name} ${item} 구입`, `−${cost}점${e.th ? `, 온도 ${e.th > 0 ? "+" : "−"}${Math.abs(e.th)}도` : ""}`, back), timer = celebrate(hit, 600, back);
  function back() { clearTimeout(timer); removeBuy({id, ...e}); card.finish(); render(); }
}
/* 뽑은 기록 조회 */
const dayOf = ts => ymd(new Date(ts)), inTerm = e => (!U.lfrom || dayOf(e.ts) >= U.lfrom) && (!U.lto || dayOf(e.ts) <= U.lto);
function drawView() {
  const all = draws(), term = all.filter(inTerm), names = {}, cnt = {};
  for (const s of studs()) { names[s.id] = `${s.no}번 ${s.name}`; cnt[s.id] = {n: 0, win: 0}; }
  for (const e of all) names[e.who] ??= e.who === "-" ? "이름 없음" : `${e.name} (${RO().some(s => s.id === e.who) ? "숨김" : "명단에 없음"})`;
  for (const e of term) { const c = cnt[e.who] ??= {n: 0, win: 0}; c.n++; if (!e.none) c.win++; c.last = Math.max(c.last || 0, e.ts); }
  if (U.lwho && !names[U.lwho]) U.lwho = "";
  return {all, names, rows: Object.entries(cnt).filter(([k]) => !U.lwho || k === U.lwho), list: term.filter(e => (!U.lwho || e.who === U.lwho) && (!U.luse || (!e.none && (U.luse === "used") === !!e.used)))};
}
function drawLog() {
  const {all, names, rows, list} = drawView(), win = list.filter(e => !e.none).length;
  if (!all.length) return `<section class="box"><h2>뽑은 기록</h2><p class="hint">번호를 뽑으면 누가 언제 무엇을 받았는지 여기에 쌓입니다. 새 판을 만들어도 남습니다.</p></section>`;
  return `<section class="box draws"><div class="top"><h2>뽑은 기록</h2>${act("xlsDraw", "엑셀로 저장", "", "", list.length ? "" : "disabled")}</div>
    <div class="row" style="align-items:end"><label class="f">시작일<input type="date" id="lFrom" data-u="lfrom" value="${U.lfrom}"></label><label class="f">종료일<input type="date" id="lTo" data-u="lto" value="${U.lto}"></label><label class="f">학생<select id="lWho" data-u="lwho">${opts([["", "모든 학생"], ...Object.entries(names)], U.lwho)}</select></label><label class="f">사용<select id="lUse" data-u="luse">${opts([["", "모두"], ["new", "아직 안 쓴 보상"], ["used", "사용한 보상"]], U.luse)}</select></label>${act("lrange", "오늘", "", "d")}${act("lrange", "이번 주", "", "w")}${act("lrange", "이번 달", "", "m")}${act("lrange", "전체", "", "a")}</div>
    <p class="sum">${U.lwho ? `${esc(names[U.lwho])}, ` : ""}<b>${list.length}번</b> 뽑아 보상을 <b>${win}번</b> 받았습니다. 아직 안 쓴 보상 <b>${list.filter(e => !e.none && !e.used).length}개</b></p>
    <div class="dcols"><div><h3>학생별 횟수</h3><div class="hist" tabindex="0" aria-label="학생별 횟수"><table><thead><tr><th>학생</th><th class="n">뽑은 횟수</th><th class="n">보상 받음</th></tr></thead><tbody>${rows.map(([k, c]) => `<tr><td>${esc(names[k])}</td><td class="n"><b>${c.n}번</b></td><td class="n">${c.win}번</td></tr>`).join("")}</tbody></table></div></div>
    <div><h3>뽑은 내용</h3>${list.length ? `<div class="hist" tabindex="0" aria-label="뽑은 내용"><table><thead><tr><th>날짜와 시간</th><th>학생</th><th class="n">번호</th><th>보상</th><th>사용</th></tr></thead><tbody>${list.slice(0, 500).map(e => `<tr><td>${drawAt(e.ts)}</td><td>${esc(e.name)}</td><td class="n">${e.n}번</td><td class="${e.none ? "no" : ""}">${esc(e.prize)}</td><td>${e.none ? "" : e.used ? `<span class="usedok">${md(dayOf(e.used))} 사용 ✓</span> ${act("lused", "취소", "del", e.key, `aria-label="${esc(e.name)} ${esc(e.prize)} 사용 표시 취소"`)}` : act("lused", "사용함", "", e.key, `aria-label="${esc(e.name)} ${esc(e.prize)} 사용함으로 표시"`)}</td></tr>`).join("")}</tbody></table></div>${list.length > 500 ? `<p class="hint">최근 500건만 보입니다. 기간을 줄이거나 엑셀로 저장하면 모두 볼 수 있습니다.</p>` : ""}` : `<p class="hint">조건에 맞는 기록이 없습니다.</p>`}</div></div></section>`;
}
const drawAt = ts => { const d = new Date(ts); return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. (${DN[d.getDay()]}) ${two(d.getHours())}:${two(d.getMinutes())}`; };
const prizeSum = n => n > 100 ? `보상이 ${n}개입니다. 100개를 넘을 수 없습니다.` : `보상 ${n}개, 보상이 없는 칸 ${100 - n}개`;
const stamp = ts => { const d = new Date(ts); return `${ymd(d)} ${two(d.getHours())}:${two(d.getMinutes())}`; };
/* 이어진 쉬는 날은 한 칸으로 합친다 */
function yearRow(m, wd) {
  let h = "";
  for (let i = 0; i < 5; i++) {
    const d = addD(m, i), o = offName(d);
    if (!o) { h += upto(wd[i]).map(p => `<td class="${p > 1 ? "" : "s"}">${yc(d, p)}</td>`).join(""); continue; }
    let n = wd[i]; while (i < 4 && offName(addD(m, i + 1)) === o) n += wd[++i];
    h += `<td class="s" colspan="${n}"><div class="yoff" title="${esc(o)}">${esc(o)}</div></td>`;
  }
  return h;
}
function yc(d, p) { const l = lesson(d, p), f = l.s === "-", s = subjOf(l.s); return `<button class="yc ${f ? "free" : l.s ? (s ? "" : "x") : "e"} ${l.t && !f ? "t" : ""}" style="--c:${color(l.s)}" data-act="yc" data-v="${d}|${p}" title="${md(d)} ${p}교시 ${f ? "공강" : esc(l.s)}${l.t && !f ? ": " + esc(l.t) : ""}">${f ? "" : s ? esc(s.a[0] || s.n.slice(0, 1)) : l.s ? `<span>${esc(l.s)}</span>` : ""}</button>`; }
function filtered() {
  return logs().filter(e => { const d = ymd(new Date(e.ts)); return (!U.from || d >= U.from) && (!U.to || d <= U.to) && (!U.who || e.sid === U.who) && (!U.type || (U.type === "g") === e.pt > 0); });
}

/* 화면 그리기 */
let stale = false;
const typing = () => document.activeElement?.matches("main input,main textarea,main select,dialog input,dialog textarea,dialog select");
function render() {
  stale = false; customCache = null;
  if (!Store.ready) return;
  $("#cls").textContent = clsName(); $("#demo").hidden = !Store.demo;
  $("#nav").innerHTML = clsPick() + MENU.filter(([, k]) => k !== "shop" || SH().on).map(([g, k, t]) => (g ? `<b>${g}</b>` : "") + `<a href="#${k}" class="${k === U.view ? "on" : ""}" ${k === U.view ? 'aria-current="page"' : ""}>${t}</a>`).join("");
  const id = document.activeElement?.id;
  $("#main").innerHTML = impLeft() + V[U.view]();
  /* 온도가 바뀌었으면 이전 높이에서 움직이게 한다 */
  const v = TH().v;
  if (S.cfg.opt.anim && U.v !== undefined && U.v !== v) $$("[data-fill]").forEach(f => { const k = f.dataset.fill, to = f.style[k]; f.style[k] = Math.min(100, U.v / heatTop() * 100) + "%"; f.offsetHeight; f.style[k] = to; });
  U.v = v;
  if (id && $("#main #" + CSS.escape(id))) document.getElementById(id).focus({preventScroll: true});
  fitAll();
  tick();
}
/* 진도·준비물 칸: 글이 칸보다 많으면 칸을 늘려 모두 보이게 한다 */
function fit(el) { el.style.height = ""; if (el.scrollHeight > el.clientHeight + 1) el.style.height = el.scrollHeight + "px"; }
function fitAll() { $$("textarea[data-l]").forEach(fit); }
document.addEventListener("input", e => { if (e.target.matches?.("textarea[data-l]")) fit(e.target); });
addEventListener("resize", () => { clearTimeout(fit.t); fit.t = setTimeout(fitAll, 150); });
function route() { const h = location.hash.slice(1); U.view = V[h] ? h : "home"; closeDlg(); U.page = 100; render(); scrollTo(0, 0); if (U.view === "year") A.toThis(); $("#nav .on")?.scrollIntoView({block: "nearest", inline: "center"}); }
let lastDay = today();
function tick() {
  if (!Store.ready) return;
  const n = new Date(), hm = two(n.getHours()) + ":" + two(n.getMinutes()), t = ymd(n), m = x => { const [a, b] = x.split(":"); return a * 60 + +b; }, now = m(hm);
  if (t !== lastDay) { if (U.week === monday(lastDay)) U.week = monday(t); if (U.day === lastDay) U.day = t; lastDay = t; if (!typing()) return render(); stale = true; }
  $("#clock").textContent = hm;
  const P = S.cfg.periods.filter(p => p.s && p.e && p.s < p.e && +p.n <= maxOf(t)).sort((a, b) => a.s < b.s ? -1 : 1), cur = P.find(p => p.s <= hm && hm < p.e), nx = P.find(p => p.s > hm), sub = p => { const s = +p.n ? lesson(t, +p.n).s || "" : ""; return s === "-" ? "공강" : s; };
  let main, side = "";
  if (dow(t) % 6 === 0) main = "주말입니다";
  else if (offName(t)) main = offName(t);
  else if (cur) { main = `지금 ${cur.k} ${sub(cur)}`; side = `${m(cur.e) - now}분 남음`; }
  else if (nx) { main = nx === P[0] ? "수업 시작 전" : "쉬는 시간"; side = `${m(nx.s) - now}분 뒤 ${nx.k} ${sub(nx)}`; }
  else main = P.length ? "오늘 일과가 끝났습니다" : "시정표를 입력해 주세요";
  $("#now").innerHTML = `${esc(main)}${side ? `<small>${esc(side)}</small>` : ""}`;
  const key = cur && +cur.n && dow(t) % 6 && !offName(t) ? `${t}|${cur.n}` : "";
  $$("[data-now]").forEach(e => e.classList.toggle("cur", e.dataset.now === key));
}
setInterval(tick, 5000);

/* 알림과 대화상자 */
let tt = 0, undo = null;
function toast(msg, fn) { undo = fn || null; const t = $("#toast"); t.hidden = false; t.innerHTML = `<span>${esc(msg)}</span>${fn ? `<button data-act="undo">되돌리기</button>` : ""}`; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, fn ? 8000 : 4000); }
const dlg = $("#dlg"); let onClose = null;
function openDlg(html, small, close) { onClose = close || null; dlg.className = small ? "s" : ""; dlg.innerHTML = `<div>${html}</div>`; if (!dlg.open) dlg.showModal(); }
function closeDlg() { if (dlg.open) dlg.close(); }
dlg.addEventListener("close", () => { const f = onClose; onClose = null; f?.(); });
dlg.addEventListener("click", e => { if (e.target === dlg) closeDlg(); });
let yes = null;
function ask(title, text, label, fn) { yes = fn; openDlg(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row">${act("yes", label, "main")}${act("close", "그만두기")}</div>`, true); }

/* 소리와 애니메이션 */
let ac = null;
function beep(notes, type = "triangle") {
  if (!S.cfg.opt.sound) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    for (const [f, at, len, to] of notes) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .05); }
  } catch {}
}
const SND = {good: () => beep([[523, 0, .16], [659, .1, .16], [784, .2, .16], [1047, .3, .45]]), bad: () => beep([[330, 0, .3, 290], [262, .3, .6, 165]], "sine"), win: () => beep([[523, 0, .2], [523, .18, .12], [523, .3, .12], [784, .42, .4], [659, .75, .2], [1047, .95, .8]]), roll: () => beep(Array.from({length: 12}, (_, i) => [300 + i * 45, i * .08, .07]), "square")};
function confetti() { if (!S.cfg.opt.anim) return; const c = S.cfg.subjects.map(s => color(s.n)); const h = document.createElement("div"); h.innerHTML = Array.from({length: 46}, (_, i) => `<i class="bit" style="left:${Math.random() * 100}%;background:${c[i % c.length] || "#fc3"};--dx:${Math.random() * 160 - 80}px;animation-delay:${Math.random() * .5}s"></i>`).join(""); $("#fx").append(h); setTimeout(() => h.remove(), 2700); }
function kid(good) {
  return `<svg viewBox="0 0 210 180"><g class="sh"><path d="M28 180q2-52 50-56h54q48 4 50 56z" fill="${good ? "#ffffff" : "#f3c9c4"}"/><path d="M60 180v-22M150 180v-22" stroke="#2a2112" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/></g><g class="hd"><rect x="92" y="104" width="26" height="28" rx="10" fill="#f2c195"/><circle cx="105" cy="68" r="49" fill="#ffd9b0"/><path d="M55 66C52 6 158 6 155 66c-14-5-22-15-26-25-16 14-46 22-74 25z" fill="#3a2716"/>${good ? `<path d="M78 72q8-10 16 0M116 72q8-10 16 0" stroke="#2a2112" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M84 88q21 26 42 0z" fill="#b5341a"/>` : `<circle cx="84" cy="76" r="4.5" fill="#2a2112"/><circle cx="120" cy="76" r="4.5" fill="#2a2112"/><path d="M88 98q7-7 14 0t14 0" stroke="#2a2112" stroke-width="5" fill="none" stroke-linecap="round"/>`}<circle cx="72" cy="88" r="8" fill="#ff8f78" opacity=".6"/><circle cx="138" cy="88" r="8" fill="#ff8f78" opacity=".6"/></g>${good ? "" : `<path class="sw" d="M166 34q14 20 0 26-14-6 0-26z" fill="#9fdcff"/>`}</svg>`;
}
function popup(good, pt, who, why) {
  SND[good ? "good" : "bad"](); if (!S.cfg.opt.anim) return;
  $$("#fx .pop").forEach(e => e.remove());
  const d = document.createElement("div"); d.className = "pop " + (good ? "good" : "bad"); d.style.setProperty("--fxc", good ? "#1560cf" : "#b83c1c");
  d.innerHTML = `${kid(good)}<b>${good ? "으쓱! +" : "머쓱… −"}${pt}</b><strong>${esc(who)}</strong><span>${esc(why)}</span>`; $("#fx").append(d); setTimeout(() => d.remove(), 1750); if (good) confetti();
}
/* items: [{sid, pt, r}] 한 번에 기록하고, 되돌리기도 한 번에 한다 */
function award(items) {
  const ts = Date.now(), k = logk(ts), made = [], by = Object.fromEntries(RO().map(s => [s.id, s]));
  for (const {sid, pt, r} of items) { const s = by[sid]; if (!s) continue; const id = uid(), e = {ts, sid, no: s.no, name: s.name, pt, r}; if (heats(pt)) e.th = bump(pt); (S[k] ??= {})[id] = e; made.push({id, ...e}); }
  if (!made.length) return render();
  Store.put(k); const hit = made.some(e => e.th) ? reach() : [], a = made[0], same = made.every(e => e.pt === a.pt && e.r === a.r);
  /* 받은 학생 칸을 잠시 색으로 채워 보여 준다 */
  const mark = U.hit = {}; made.forEach(e => mark[e.sid] = (mark[e.sid] || 0) + e.pt);
  setTimeout(() => { if (U.hit !== mark) return; U.hit = {}; if (U.view === 'reward' && !typing()) render(); }, 5000);
  render();
  const who = made.length > 1 ? `${a.name} 외 ${made.length - 1}명` : a.name, g = made.filter(e => e.pt > 0).length;
  if (same) popup(a.pt > 0, Math.abs(a.pt), made.length > 6 ? who : made.map(e => e.name).join(", "), a.r); else popupMany(made);
  const card = cancelCard(same ? `${who} ${a.pt > 0 ? "으쓱 +" : "머쓱 −"}${Math.abs(a.pt)}` : `으쓱 ${g}건, 머쓱 ${made.length - g}건`, same ? a.r : made.map(e => e.name).join(", "), back), timer = celebrate(hit, same ? 1600 : 2900, back);
  function back() {
    clearTimeout(timer); $("#fx").innerHTML = ""; if (U.hit === mark) U.hit = {};
    removeLogs(made); card.finish(); render();
  }
}
/* 점수를 준 뒤 5초 동안 뜨는 취소 창. 잇달아 주면 창도 따로 쌓인다 */
const cards = new Map();
function cancelCard(title, text, back) {
  const id = uid(), el = document.createElement("div"); let left = 5;
  el.className = "cx"; el.innerHTML = `<div><b>${esc(title)}</b><span>${esc(text)}</span></div><button data-act="cancel" data-v="${id}">취소하기 <i aria-hidden="true">5</i></button><u></u>`;
  $("#cancel").append(el);
  const drop = () => { clearInterval(t); cards.delete(id); el.remove(); };
  const t = setInterval(() => { if (--left <= 0) drop(); else $("i", el).textContent = left; }, 1000);
  const card = {back, drop, finish() { if (!cards.has(id)) return; clearInterval(t); cards.delete(id); el.className = "cx done"; el.innerHTML = `<div><b>취소했습니다</b><span>${esc(title)}</span></div>`; setTimeout(() => el.remove(), 1500); }};
  cards.set(id, card); return card;
}
const dropCards = () => [...cards.values()].forEach(c => c.drop());
function popupMany(made) {
  const g = made.filter(e => e.pt > 0), b = made.filter(e => e.pt < 0);
  if (g.length) SND.good(); if (b.length) setTimeout(SND.bad, g.length ? 800 : 0); if (!S.cfg.opt.anim) return;
  $$("#fx .pop").forEach(e => e.remove());
  const d = document.createElement("div"); d.className = "pop many";
  d.innerHTML = `<div class="duo">${g.length ? `<div class="good">${kid(true)}<b>으쓱!</b></div>` : ""}${b.length ? `<div class="bad">${kid(false)}<b>머쓱…</b></div>` : ""}</div><ul>${made.slice(0, 6).map(e => `<li><strong>${esc(e.name)}</strong><span>${esc(e.r)}</span><em class="${e.pt > 0 ? "plus" : "minus"}">${e.pt > 0 ? "+" : "−"}${Math.abs(e.pt)}</em></li>`).join("")}</ul>${made.length > 6 ? `<p>외 ${made.length - 6}건</p>` : ""}`;
  $("#fx").append(d); setTimeout(() => d.remove(), 3050); if (g.length) confetti();
}
let winBack = null;
function celebrate(hit, delay = 0, back = null) {
  if (!hit.length) return;
  return setTimeout(() => { winBack = back; SND.win(); confetti(); openDlg(`<div class="win" style="display:grid;gap:14px"><h2>축하합니다! 목표 온도 ${hit.map(g => +g.at + "도").join(", ")} 달성</h2><p class="big">${hit.map(g => esc(g.r)).join("<br>")}</p><p>우리 반이 함께 얻은 보상입니다.</p><div class="row">${act("close", "닫기", "main")}${back ? act("winCancel", "잘못 줬어요, 점수 취소", "del") : ""}</div></div>`, true); }, S.cfg.opt.anim ? delay : 0);
}

function addBreak(n, from, to) {
  S.cfg.breaks.push({id: uid(), n, from, to}); Store.put("cfg");
  for (const k of Object.keys(S)) if (k.startsWith("tt-")) for (const d in S[k]) if (d >= from && d <= to && S[k][d].off === "") { delete S[k][d].off; Store.put(k); }
}
function fillRange(from, to, get, mode, weeksOnly) {
  const back = {}; let n = 0;
  for (let d = from; d <= to; d = addD(d, 1)) {
    const w = dow(d); if (w % 6 === 0) continue; if (!weeksOnly && offName(d)) continue;
    const src = get(d, w); if (!src || !Object.values(src).some(Boolean)) continue;
    const k = ttk(d); if (!(k in back)) back[k] = S[k] ? clone(S[k]) : null;
    for (let p = 1; p <= 8; p++) { const s = src[p] || "", old = lesson(d, p).s || ""; if (mode === "over" ? s !== old : s && !old) { setLesson(d, p, {s}); if (s && s !== "-") n++; } }
  }
  return {n, undo: quiet => { for (const k in back) { back[k] ? S[k] = back[k] : delete S[k]; Store.put(k); } if (!quiet) render(); }};
}
async function readFile(f) {
  if (!f) return; if (Store.demo) A.demoOff(); U.impMsg = "파일을 읽는 중입니다."; render();
  try { U.imp = {weeks: await Imp.read(f), i: 0, name: f.name, mode: "over"}; U.impMsg = ""; } catch (e) { console.error(e); U.impMsg = /[가-힣]/.test(e?.message) ? e.message : "파일을 읽는 중 문제가 생겼습니다. 다른 형식(HWPX 또는 PDF)으로 저장해 다시 넣어 주세요."; }
  render();
}
async function tryFile(fn) { try { if (await fn()) toast("파일을 저장했습니다."); } catch (e) { toast(e.message); } }
function openBall(n) {
  const L = LO(); if (L.open[n] || !L.slots[n - 1]) return;
  const s = RO().find(x => x.id === U.pick), prize = L.slots[n - 1], none = L.blank ? L.blank[n - 1] : false;
  L.open[n] = {ts: Date.now(), sid: s?.id || "", name: s ? `${s.no}번 ${s.name}` : ""}; Store.put(ck("lotto"));
  const show = () => { if (!none) { SND.win(); confetti(); } else SND.bad(); openDlg(`<div class="win" style="display:grid;gap:14px"><h2>${n}번${s ? `, ${esc(s.name)}` : ""}</h2><p class="big">${esc(prize)}</p>${act("close", "닫기", "main")}</div>`, true, () => { U.pick = ""; render(); }); };
  if (!S.cfg.opt.anim) return show();
  SND.roll(); openDlg(`<div class="win" style="display:grid;gap:14px"><h2>${n}번을 여는 중</h2><p class="big" id="roll">?</p></div>`, true);
  const names = [...new Set(L.slots)]; let i = 0; const t = setInterval(() => { const r = $("#roll"); if (r) r.textContent = names[i++ % names.length]; if (i > 11 || !r) { clearInterval(t); show(); } }, 90);
}

/* 단추 */
const A = {
  week(v) { U.week = +v ? addD(U.week, 7 * v) : monday(today()); render(); },
  day(v) { if (+v) do U.day = addD(U.day, +v); while (dow(U.day) % 6 === 0); else U.day = today(); render(); },
  month(v) { const [y, m] = U.month.split("-"); U.month = +v ? ymd(new Date(y, m - 1 + +v, 1)).slice(0, 7) : today().slice(0, 7); render(); },
  openDay(v) { openDlg(`<div class="top"><h2>${longD(v)}</h2>${act("close", "닫기", "main")}</div>${dayCards(v)}`, false, render); },
  dayWeek(v) { U.day = +v ? addD(U.day, 7 * v) : today(); render(); },
  offSet() { addBreak($("#offName").value.trim() || "쉬는 날", U.day, U.day); render(); },
  offClear() { const d = U.day, n = S.cfg.breaks.length; S.cfg.breaks = S.cfg.breaks.filter(b => !(b.from === d && b.to === d)); if (n !== S.cfg.breaks.length) Store.put("cfg"); setOff(d, ""); render(); },
  brkDel(v) { const old = [...S.cfg.breaks], b = old.find(x => x.id === v); S.cfg.breaks = old.filter(x => x !== b); Store.put("cfg"); render(); toast(`${b.n}을(를) 삭제했습니다.`, () => { S.cfg.breaks = old; Store.put("cfg"); render(); }); },
  oneDel(v) { delete S[ttk(v)][v].off; Store.put(ttk(v)); render(); },
  dayBase() { const r = fillRange(U.day, U.day, (d, w) => S.cfg.base[w], "fill"); render(); toast(r.n ? `${r.n}시간을 넣었습니다.` : "넣을 과목이 없습니다. 설정에서 기초 시간표를 먼저 짜 주세요.", r.n ? r.undo : null); },
  brush(v, e) { U.brush = v || e.dataset.erase ? v || "" : null; $$(".pal .chip").forEach(c => c.classList.toggle("on", c === e)); },
  yc(v, e) {
    const [d, p] = v.split("|"), redraw = () => { const td = $(`.yc[data-v="${v}"]`)?.parentNode; if (td) td.innerHTML = yc(d, +p); const c = {}; lessons().forEach(l => c[l.s] = (c[l.s] || 0) + 1); $$("[data-cnt]").forEach(x => x.textContent = c[x.dataset.cnt] || ""); };
    if (U.brush !== null) { setLesson(d, p, {s: U.brush}); return redraw(); }
    openDlg(`<div class="top"><h2>${longD(d)} ${p}교시</h2>${act("close", "닫기", "main")}</div><div class="days" style="grid-template-columns:1fr">${les(d, p)}</div>`, true, redraw);
  },
  toThis() { $(".year .this")?.scrollIntoView({block: "center"}); },
  subj(v) { U.subj = v; render(); },
  impCancel() { U.imp = null; render(); },
  impMove(v) { U.imp.i = Math.max(0, Math.min(U.imp.weeks.length - 1, U.imp.i + +v)); render(); },
  impDrop() { const I = U.imp; I.weeks.splice(I.i, 1); if (!I.weeks.length) U.imp = null; else I.i = Math.min(I.i, I.weeks.length - 1); render(); },
  impApply() {
    const I = U.imp, sp = impSpan(I), mode = I.mode, all = [], oldMax = {...S.cfg.dmax}; let n = 0;
    if (I.fit) { for (const [w, p] of impOver(I)) S.cfg.dmax[w] = p; Store.put("cfg"); }
    for (const w of I.weeks) {
      const r = fillRange(w.mon, addD(w.mon, 4), (d, x) => { const o = {}; for (const p in w.cells[x] || {}) o[p] = w.cells[x][p].s; return o; }, mode, true);
      n += r.n; all.unshift(r.undo);
    }
    /* 네 시간표가 모두 방금 넣은 기간을 보여 주게 한다 */
    U.day = sp.now ? today() : sp.a; U.week = monday(U.day); U.month = (sp.now ? today() : addD(sp.a, 4)).slice(0, 7);
    const c = I.weeks.length, to = c > 1 ? "year" : "home"; U.imp = null; if (U.view === to) render(); else location.hash = to;
    toast(`${sp.text} ${c}주 시간표를 넣었습니다. 바뀐 시간은 ${n}시간입니다.`, () => { all.forEach(f => f(true)); if (I.fit) { S.cfg.dmax = oldMax; Store.put("cfg"); } render(); });
  },
  sel(v) { U.sel.has(v) ? U.sel.delete(v) : U.sel.add(v); render(); },
  selAll() { const s = studs(); U.sel = U.sel.size === s.length ? new Set() : new Set(s.map(x => x.id)); render(); },
  kind(v) { U.kind = v; render(); },
  pt(v) { U.pt = +v; render(); },
  many(v) { U.many = !!v; render(); },
  give(v) {
    const r = S.cfg[U.kind][v], pt = U.kind === "good" ? U.pt : -U.pt, items = studs().filter(s => U.sel.has(s.id)).map(s => ({id: uid(), sid: s.id, pt, r}));
    if (!items.length) return;
    U.sel.clear();
    if (U.many) { U.queue.push(...items); return render(); }
    award(items);
  },
  cancel(v) { cards.get(v)?.back(); },
  winCancel() { const f = winBack; winBack = null; closeDlg(); f?.(); toast("점수를 취소했습니다."); },
  qShow() { $(".queue").scrollIntoView({block: "end", behavior: "smooth"}); },
  left() { U.left = !U.left; render(); },
  leftBy(v) { U.leftBy = v; render(); },
  leftCopy() {
    if (!leftBox.d) return; const txt = leftText(U.leftBy), kind = U.leftBy === "task" ? "과제별" : "학생별";
    copyText(txt).then(ok => {
      if (ok) return toast(`${kind} 목록을 복사했습니다. 원하는 곳에 붙여넣기 하세요.`);
      openDlg(`<div style="display:grid;gap:12px"><h2>${kind} 목록</h2><p class="hint">이 화면에서는 자동 복사가 막혀 있습니다. 아래 글이 모두 골라져 있으니 Ctrl+C(맥은 ⌘+C)로 복사하세요.</p><textarea id="cpTxt" rows="14" readonly>${esc(txt)}</textarea><div class="row">${act("close", "닫기", "main")}</div></div>`, true);
      setTimeout(() => { const a = $("#cpTxt"); a?.focus(); a?.select(); }, 30);
    });
  },
  leftWeek() { U.cfrom = U.cto = ""; render(); },
  leftOk(v) { const [k, id] = v.split("|"), s = RO().find(x => x.id === id), t = S[k].t; setDone(k, [id], true); render(); toast(`${s.name}, ${t} 했어요로 바꿨습니다.`, () => { if (S[k]) { setDone(k, [id], false); render(); } }); },
  task(v) { U.task = v; render(); },
  taskMore() { U.taskN += 50; render(); },
  taskOk(v) { setDone(U.task, [v], !S[U.task].done?.[v]); render(); },
  taskAll(v) { const k = U.task, old = clone(S[k].done || {}); setDone(k, taskStuds(tasks().find(x => x.k === k), studs()).map(s => s.id), !!v); render(); toast(v ? "모두 했어요로 바꿨습니다." : "표시를 모두 지웠습니다.", () => { if (S[k]) { S[k].done = old; Store.put(k); render(); } }); },
  taskJoin() { const x = S[U.task]; x.who = [...new Set([...(x.who || []), ...studs().map(s => s.id)])]; Store.put(U.task); render(); },
  taskDel() { const k = U.task, x = S[k]; delete S[k]; Store.put(k); U.task = ""; render(); toast(`${x.t} 과제를 삭제했습니다.`, () => { S[k] = x; Store.put(k); U.task = k; render(); }); },
  buyer(v) { U.buyer = U.buyer === v ? "" : v; render(); },
  buy(v) { const s = studs().find(x => x.id === U.buyer), x = SH().items.find(i => i.id === v); if (!s || !x) return; if ((bal()[s.id] || 0) < x.c) return toast("점수가 모자랍니다."); trade(s, "buy", x.n, +x.c); },
  useBuy(v) { const e = buys().find(x => x.id === v); if (!e) return; const r = S[buyk(e.ts)][v]; r.used ? delete r.used : r.used = Date.now(); Store.put(buyk(e.ts)); render(); },
  unBuy(v) { const e = buys().find(x => x.id === v); if (!e) return; ask(e.kind === "give" ? "기부를 취소할까요?" : "구입을 취소할까요?", `${e.name} 학생에게 ${e.cost}점을 돌려줍니다.${e.th ? ` 학급 온도계도 ${Math.abs(e.th)}도 ${e.th > 0 ? "내려갑니다" : "올라갑니다"}.` : ""}`, "취소하고 돌려주기", () => { removeBuy(e); render(); toast(`${e.name} 학생에게 ${e.cost}점을 돌려줬습니다.`); }); },
  itemDel(v) { const H = SH(), i = H.items.findIndex(x => x.id === v), x = H.items[i]; H.items.splice(i, 1); Store.put("cfg"); render(); toast(`${x.n} 보상을 지웠습니다. 이미 산 기록은 남아 있습니다.`, () => { H.items.splice(i, 0, x); Store.put("cfg"); render(); }); },
  clsNew() { openDlg(`<form data-form="cls" style="display:grid;gap:12px"><h2>반 추가</h2><p class="hint">반을 추가하면 그 반의 학생 명단, 으쓱 머쓱 점수와 내역, 학급 온도계, 로또, 학급 상점, 체크리스트가 따로 생깁니다. 시간표는 모든 반이 함께 씁니다.</p><input id="clsIn" maxlength="20" required placeholder="예: 5-3" aria-label="반 이름"><div class="row"><button class="b main">추가하고 명단 넣기</button>${act("close", "그만두기")}</div></form>`, true, () => render()); setTimeout(() => $("#clsIn")?.focus(), 30); },
  clsGo(v) { switchCls(v); },
  clsDel(v) {
    const g = S.cfg.groups.find(x => x.id === v); if (!g) return;
    ask(`‘${g.n}’을(를) 지울까요?`, "이 반의 학생 명단, 으쓱 머쓱 점수와 내역, 학급 온도계, 로또, 학급 상점, 체크리스트가 모두 지워지고 되돌릴 수 없습니다. 필요하면 먼저 설정 > 학급·백업에서 백업 파일을 받아 두세요.", "반 지우기", () => {
      for (const k of Object.keys(S)) if (k.startsWith(`c${v}-`)) { delete S[k]; Store.put(k); }
      S.cfg.groups = S.cfg.groups.filter(x => x.id !== v); delete S.cfg.rosters?.[v]; delete S.cfg.shops?.[v]; if (S.cfg.cur === v) S.cfg.cur = "";
      Store.put("cfg"); switchCls(S.cfg.cur || ""); toast(`‘${g.n}’을(를) 지웠습니다.`);
    });
  },
  qDel(v) { U.queue = U.queue.filter(q => q.id !== v); render(); },
  qClear() { const old = U.queue; U.queue = []; render(); toast("목록을 비웠습니다.", () => { U.queue = [...old, ...U.queue]; render(); }); },
  qGive() { const q = U.queue; if (!q.length) return; U.queue = []; award(q); },  range(v) { const t = today(); U.to = v === "a" ? "" : t; U.from = {d: t, w: monday(t), m: t.slice(0, 8) + "01", a: ""}[v]; render(); },
  lrange(v) { const t = today(); U.lto = v === "a" ? "" : t; U.lfrom = {d: t, w: monday(t), m: t.slice(0, 8) + "01", a: ""}[v]; render(); },
  xlsDraw() {
    const {names, rows, list} = drawView();
    tryFile(() => saveExcel(`로또기록_${U.lfrom || "처음"}_${U.lto || today()}.xlsx`, [
      ["뽑은 기록", [["날짜", "시간", "학생", "번호", "보상", "사용"], ...list.map(e => { const d = new Date(e.ts); return [ymd(d), `${two(d.getHours())}:${two(d.getMinutes())}`, e.name, e.n, e.prize, e.none ? "" : e.used ? `${dayOf(e.used)} 사용` : "안 씀"]; })], [12, 8, 16, 8, 20, 14]],
      ["학생별 횟수", [["학생", "뽑은 횟수", "보상 받은 횟수"], ...rows.map(([k, c]) => [names[k], c.n, c.win])], [20, 12, 16]]]));
  },
  more() { U.page += 200; render(); },
  delLog(v) { const e = logs().find(x => x.id === v); if (!e) return; removeLogs([e]); render(); toast(`${e.name}의 기록을 취소했습니다.`, () => { const {id, ...x} = e; if (x.th) { x.th = bump(x.th); reach(); } (S[logk(x.ts)] ??= {})[id] = x; Store.put(logk(x.ts)); render(); }); },
  xlsLog() {
    const L = filtered(), T = {}; for (const s of studs()) if (!U.who || U.who === s.id) T[s.id] = [s.no, s.name, 0, 0, 0];
    for (const e of L) { const t = T[e.sid] ??= [e.no, e.name, 0, 0, 0]; t[e.pt > 0 ? 2 : 3] += e.pt; t[4] += e.pt; }
    const M = !!S.cfg.opt.xmemo;
    tryFile(() => saveExcel(`으쓱머쓱_${U.from || "처음"}_${U.to || today()}.xlsx`, [["부여 내역", [["날짜", "시각", "번호", "이름", "구분", "점수", "이유", ...(M ? ["메모"] : [])], ...L.map(e => [...stamp(e.ts).split(" "), +e.no, e.name, e.pt > 0 ? "으쓱" : "머쓱", e.pt, e.r, ...(M ? [e.m || ""] : [])])], [12, 8, 6, 12, 8, 8, 34, ...(M ? [44] : [])]], ["학생별 합계", [["번호", "이름", "으쓱", "머쓱", "합계"], ...Object.values(T).sort((a, b) => a[0] - b[0])], [6, 12, 8, 8, 8]]]));
  },
  xlsProgress() {
    const s2 = S.cfg.sem2, L = U.sem === "1" ? lessons(yearStart(), addD(s2, -1)) : U.sem === "2" ? lessons(s2) : lessons(), by = {}; for (const l of L) (by[l.s] ??= []).push(l);
    const rows = Object.entries(by).flatMap(([s, a]) => a.map((l, i) => [s, i + 1, l.d, DN[dow(l.d)], +l.p, l.t || "", l.m || ""]));
    tryFile(() => saveExcel(`진도표_${S.cfg.year}학년도.xlsx`, [["과목별 시간", [["과목", "총 시간", "진도 적음"], ...Object.entries(by).map(([s, a]) => [s, a.length, a.filter(l => l.t).length])], [16, 10, 10]], ["진도표", [["과목", "차시", "날짜", "요일", "교시", "진도", "준비물·쪽수"], ...rows], [14, 6, 12, 6, 6, 60, 30]]]));
  },
  heat(v) { const old = clone(TH()); if (!bump(+v)) return; SND[v > 0 ? "good" : "bad"](); const hit = reach(); render(); celebrate(hit); if (!hit.length) toast(`온도를 ${v > 0 ? "+" : "−"}${Math.abs(v)} 바꿨습니다.`, () => { S[ck("thermo")] = old; Store.put(ck("thermo")); render(); }); },
  heatReset() { ask("온도계를 처음부터 시작할까요?", "온도가 0도로 돌아가고 달성 표시가 지워집니다. 목표와 학생 포인트는 그대로입니다.", "처음부터 시작", () => { TH().v = 0; TH().goals.forEach(g => delete g.hit); Store.put(ck("thermo")); render(); }); },
  goalDel(v) { const old = clone(TH().goals); TH().goals = TH().goals.filter(g => g.id !== v); Store.put(ck("thermo")); render(); toast("목표를 삭제했습니다.", () => { TH().goals = old; Store.put(ck("thermo")); render(); }); },
  prizeAdd() { LO().prizes.push({n: "", q: 1}); Store.put(ck("lotto")); render(); $$("[data-prize$='|n']").at(-1).focus(); },
  prizeDel(v) { LO().prizes.splice(+v, 1); Store.put(ck("lotto")); render(); },
  newBoard() {
    const make = () => {
      keepDraws(); const L = LO(), a = L.prizes.flatMap(p => Array.from({length: +p.q || 0}, () => ({n: p.n || "보상", b: false}))); while (a.length < 100) a.push({n: L.none || "다음 기회에", b: true});
      const rnd = crypto.getRandomValues(new Uint32Array(100)); for (let i = 99; i > 0; i--) { const j = rnd[i] % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
      L.slots = a.map(x => x.n); L.blank = a.map(x => x.b); L.open = {}; Store.put(ck("lotto")); render(); toast("번호 100개에 보상을 숨겼습니다.");
    };
    Object.keys(LO().open).length ? ask("새 판을 만들까요?", "번호 100개가 새로 채워집니다. 지금까지 뽑은 기록은 그대로 남습니다.", "새 판 만들기", make) : make();
  },
  ball(v) { openBall(+v); },
  lused(v) { const M = LO().used ??= {}; if (M[v]) { const old = M[v]; delete M[v]; Store.put(ck("lotto")); render(); toast("사용 표시를 취소했습니다.", () => { M[v] = old; Store.put(ck("lotto")); render(); }); } else { M[v] = Date.now(); Store.put(ck("lotto")); render(); } },
  lucky() { const f = LO().slots.map((_, i) => i + 1).filter(n => !LO().open[n]); if (f.length) openBall(f[Math.floor(Math.random() * f.length)]); },
  tab(v) { U.tab = v; if (U.view === "setup") render(); },
  stuHide(v) {
    const s = RO().find(x => x.id === v); s.off = true; U.sel.delete(v); if (U.pick === v) U.pick = "";
    Store.put("cfg"); render(); toast(`${s.name} 학생을 숨겼습니다. 점수와 기록은 그대로 남아 있습니다.`, () => A.stuShow(v));
  },
  stuShow(v) {
    const C = S.cfg, s = RO().find(x => x.id === v); if (!s) return; const old = s.no;
    if (studs().some(x => x.no === old)) s.no = Math.max(...C.students.map(x => x.no)) + 1;
    delete s.off; Store.put("cfg"); render(); toast(s.no === old ? `${s.name} 학생이 다시 보입니다.` : `${old}번을 다른 학생이 쓰고 있어 ${s.name} 학생을 ${s.no}번으로 되돌렸습니다.`);
  },
  stuDel(v) { const i = RO().findIndex(s => s.id === v), s = RO()[i]; RO().splice(i, 1); Store.put("cfg"); render(); toast(`${s.name} 학생을 명단에서 뺐습니다. 부여 내역은 남아 있습니다.`, () => { RO().push(s); Store.put("cfg"); render(); }); },
  perAdd() { const l = S.cfg.periods.at(-1); S.cfg.periods.push({k: "새 시간", s: l?.e || "09:00", e: l?.e || "09:40", n: 0}); Store.put("cfg"); render(); },
  perDel(v) { S.cfg.periods.splice(+v, 1); Store.put("cfg"); render(); },
  subAdd() { let n = "새 과목", i = 2; while (subjOf(n)) n = "새 과목 " + i++; S.cfg.subjects.push({n, c: "#6b8fb5", a: []}); Store.put("cfg"); render(); $$("[data-sub$='|n']").at(-1).select(); },
  subDel(v) { const s = S.cfg.subjects.splice(+v, 1)[0]; Store.put("cfg"); render(); toast(`${s.n}을(를) 목록에서 뺐습니다. 이미 넣은 시간표는 그대로입니다.`, () => { S.cfg.subjects.splice(+v, 0, s); Store.put("cfg"); render(); }); },
  baseFill() {
    const a = $("#bFrom").value, b = $("#bTo").value, m = $("#bMode").value; if (!a || !b || a > b) return toast("시작일과 종료일을 확인해 주세요."); if (pd(b) - pd(a) > 4e10) return toast("기간은 1년 안으로 정해 주세요.");
    const r = fillRange(a, b, (d, w) => S.cfg.base[w], m); render(); toast(r.n ? `${r.n}시간을 넣었습니다.` : "넣을 과목이 없습니다. 위 표에서 과목을 먼저 골라 주세요.", r.n ? r.undo : null);
  },
  backup() { tryFile(() => saveFile(`학급백업_${today()}.json`, new Blob([JSON.stringify({app: "hakgeup", v: 1, docs: S})], {type: "application/json"}))); },
  wipe() { ask("모든 자료를 지울까요?", "학생, 포인트, 시간표, 진도가 모두 지워지며 되돌릴 수 없습니다. 먼저 백업 파일을 저장해 두세요.", "모두 지우기", () => { dropCards(); Store.replaceAll({}); U.sel.clear(); render(); }); },
  demoOn() { dropCards(); Store.flush(); Store.real = S; Store.demo = true; S = sample(); U.sel.clear(); U.queue = []; U.hit = {}; render(); },
  demoOff() { dropCards(); S = Store.real; Store.demo = false; U.imp = null; U.queue = []; U.hit = {}; U.sel.clear(); undo = null; $("#toast").hidden = true; Store.flush(); render(); },
  undo() { const f = undo; undo = null; $("#toast").hidden = true; f?.(); },
  yes() { const f = yes; yes = null; closeDlg(); f?.(); },
  close() { closeDlg(); }
};
document.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b && !b.disabled && (Store.ready || b.dataset.act === "close")) A[b.dataset.act](b.dataset.v, b); });

/* 입력 */
document.addEventListener("input", e => {
  const t = e.target, d = t.dataset;
  if (d.l) {
    const [day, p, f] = d.l.split("|");
    if (f === "s" && t.value === "+") { t.value = lesson(day, +p).s || ""; return askSubj(v => setLesson(day, p, {s: v})); }
    setLesson(day, p, {[f]: t.value});
    $$(`[data-l="${d.l}"]`).forEach(x => { if (x !== t) { x.value = t.value; if (x.tagName === "TEXTAREA") fit(x); } });
    if (f === "s") { $$(`.les[data-k="${day}|${p}"]`).forEach(x => { x.style.setProperty("--c", color(t.value)); x.classList.toggle("free", t.value === "-"); }); tick(); }
  } else if (d.memo) { const [id, ts] = d.memo.split("|"), k = logk(+ts), e = S[k]?.[id]; if (!e) return; if (t.value.trim()) e.m = t.value; else delete e.m; Store.put(k); }
  else if (d.prize) { const [i, f] = d.prize.split("|"), P = LO().prizes[i]; P[f] = f === "q" ? Math.max(0, Math.min(100, Math.floor(+t.value) || 0)) : t.value; Store.put(ck("lotto")); const s = LO().prizes.reduce((n, p) => n + p.q, 0); $("#psum").textContent = prizeSum(s); $("#psum").className = s > 100 ? "minus" : ""; $("[data-act=newBoard]").disabled = s > 100 || !s; }
  else if (t.id === "none") { LO().none = t.value; Store.put(ck("lotto")); }
  else if (d.reason) { const [k, i] = d.reason.split("|"); while (S.cfg[k].length < 15) S.cfg[k].push(""); S.cfg[k][i] = t.value.trim(); Store.put("cfg"); }
});
document.addEventListener("change", e => {
  const t = e.target, d = t.dataset, C = S.cfg;
  if (d.cls !== undefined) { if (t.value === "+") { t.value = curCls(); return A.clsNew(); } return switchCls(t.value); }
  if (d.grp) { const g = C.groups.find(x => x.id === d.grp); if (g && t.value.trim()) g.n = t.value.trim(); Store.put("cfg"); return render(); }
  if (d.u) { if (d.u === "day" && !t.value) return; U[d.u] = t.value; U.page = 100; if (d.u !== "pick") render(); }
  else if (d.q) { const q = U.queue.find(x => x.id === d.q); q.pt = Math.sign(q.pt) * +t.value; render(); }
  else if (d.opt) { C.opt[d.opt] = t.checked; Store.put("cfg"); render(); }
  else if (d.tmode !== undefined) { TH().link = t.value !== "off"; TH().only = t.value === "good"; Store.put(ck("thermo")); }
  else if (d.goal) { const [id, f] = d.goal.split("|"), g = TH().goals.find(x => x.id === id); if (f === "at") { const v = Math.floor(+t.value); if (v > 0) { g.at = v; if (TH().v < v) delete g.hit; } } else g.r = t.value.trim() || g.r; const hit = reach(); render(); celebrate(hit); }
  else if (d.stu) { const [id, f] = d.stu.split("|"), s = RO().find(x => x.id === id), v = f === "no" ? Math.floor(+t.value) : t.value.trim(); if (!v || v < 0) return render(); if (f === "no" && studs().some(x => x !== s && x.no === v)) { toast(`${v}번은 이미 있습니다.`); return render(); } s[f] = v; Store.put("cfg"); if (f === "no") render(); }
  else if (d.per) { const [i, f] = d.per.split("|"); C.periods[i][f] = f === "n" ? +t.value : t.value; Store.put("cfg"); tick(); if (C.periods[i].s >= C.periods[i].e) toast("끝나는 시각이 시작 시각보다 늦어야 합니다."); }
  else if (d.sub) {
    const [i, f] = d.sub.split("|"), s = C.subjects[i];
    if (f === "a") s.a = t.value.split(",").map(x => x.trim()).filter(Boolean); else if (f === "c") s.c = t.value;
    else { const v = t.value.trim(); if (!v || subjOf(v)) { if (v !== s.n) toast(v ? "같은 이름의 과목이 있습니다." : "과목 이름을 적어 주세요."); t.value = s.n; return; } const old = s.n; s.n = v; for (const k in S) if (k.startsWith("tt-")) { let ch = false; for (const x of Object.values(S[k])) for (const l of Object.values(x.p || {})) if (l.s === old) { l.s = v; ch = true; } if (ch) Store.put(k); } for (const b of Object.values(C.base)) for (const p in b) if (b[p] === old) b[p] = v; }
    Store.put("cfg");
  }
  else if (d.base) { const [w, p] = d.base.split("|"); if (t.value === "+") { t.value = C.base[w]?.[p] || ""; return askSubj(v => { (C.base[w] ??= {})[p] = v; customCache = null; Store.put("cfg"); }); } (C.base[w] ??= {})[p] = t.value; t.style.setProperty("--c", color(t.value)); Store.put("cfg"); }
  else if (d.dmax) { C.dmax[d.dmax] = +t.value; Store.put("cfg"); render(); }
  else if (d.brk) { const [id, f] = d.brk.split("|"), b = C.breaks.find(x => x.id === id), v = t.value.trim(), nb = {...b, [f]: v}; if (!v || nb.from > nb.to) { toast(v ? "종료일이 시작일보다 빠릅니다." : "빈칸으로 둘 수 없습니다."); return render(); } Object.assign(b, nb); Store.put("cfg"); tick(); }
  else if (d.cfg) { let v = t.value.trim(); if (d.cfg === "year") { v = Math.floor(+v); if (!(v >= 2020 && v <= 2100)) return render(); C.sem2 = v + C.sem2.slice(4); } if (!v) return render(); C[d.cfg] = v; Store.put("cfg"); render(); }
  else if (d.task) { const v = t.value.trim(); if (v && (d.task === "t" || v >= "2000")) { S[U.task][d.task] = v; Store.put(U.task); } render(); }
  else if (d.shop) { const H = SH(); if (d.shop === "on") H.on = t.checked; else if (d.shop === "only") H.only = t.checked; else if (t.checked) H.mode = t.value; Store.put("cfg"); render(); }
  else if (d.item) { const [id, f] = d.item.split("|"), x = SH().items.find(i => i.id === id); if (f === "c") { const v = Math.floor(+t.value); if (v >= 1 && v <= 9999) x.c = v; } else x.n = t.value.trim() || x.n; Store.put("cfg"); render(); }
  else if (d.pv) { const [w, p] = d.pv.split("|"); (U.imp.weeks[U.imp.i].cells[w] ??= {})[p] = {s: t.value, raw: ""}; render(); }
  else if (d.unk !== undefined) { let v = t.value; if (!v) return; if (v === "+") { v = d.unk.slice(0, 20); if (!subjOf(v)) { C.subjects.push({n: v, c: "#6b8fb5", a: []}); Store.put("cfg"); } } for (const w of U.imp.weeks) for (const x of Object.values(w.cells)) for (const c of Object.values(x)) if (!c.s && c.raw === d.unk) c.s = v; render(); }
  else if (t.id === "impMon") { impMon(U.imp.i, t.value); render(); }
  else if (t.id === "impFirst") { impMon(U.imp.weeks.findIndex(w => !w.mon), t.value); render(); }
  else if (t.id === "impFit") U.imp.fit = t.checked;
  else if (t.id === "impMode") U.imp.mode = t.value;
  else if (t.id === "file") readFile(t.files[0]);
  else if (t.id === "restore" && t.files[0]) t.files[0].text().then(x => { const j = JSON.parse(x); if (j?.app !== "hakgeup" || !isObj(j.docs) || !Array.isArray(j.docs.cfg?.students)) throw 0; ask("백업 파일로 바꿀까요?", "지금 있는 자료가 모두 백업 파일 내용으로 바뀝니다.", "바꾸기", () => { dropCards(); Store.replaceAll(j.docs); render(); toast("백업 파일을 불러왔습니다."); }); }).catch(() => toast("이 프로그램에서 만든 백업 파일이 아닙니다."));
});
document.addEventListener("submit", e => {
  const f = e.target.dataset.form; if (!f) return; e.preventDefault();
  if (f === "goal") { TH().goals.push({id: uid(), at: Math.floor(+$("#gAt").value), r: $("#gR").value.trim() || "보상"}); const hit = reach(); render(); celebrate(hit); }
  if (f === "task") {
    const t = $("#tkT").value.trim(), d = $("#tkD").value, st = studs(); if (!t || !d) return; if (!st.length) return toast("명단에 보이는 학생이 없습니다.");
    const k = ck("chk-") + uid(); S[k] = {t, d, ts: Date.now(), who: st.map(s => s.id), done: {}}; Store.put(k); U.task = k; render();
  }
  if (f === "subj") { const v = $("#subjIn").value.trim(); if (!v || v === "+") return; subjFn?.(v); customCache = null; closeDlg(); }
  if (f === "cls") { const n = $("#clsIn").value.trim(); if (!n) return; const id = uid(); S.cfg.groups.push({id, n}); (S.cfg.rosters ??= {})[id] = []; closeDlg(); U.tab = "students"; switchCls(id); if (U.view !== "setup") location.hash = "setup"; return; }
  if (f === "item") { const H = SH(), n = $("#itN").value.trim(), c = Math.floor(+$("#itC").value); if (!n || !(c >= 1 && c <= 9999)) return; if (H.items.length >= 30) return toast("보상은 30개까지 만들 수 있습니다."); H.items.push({id: uid(), n, c}); Store.put("cfg"); render(); $("#itN")?.focus(); }
  if (f === "give") { const s = studs().find(x => x.id === U.buyer), n = Math.floor(+$("#gvN").value); if (!s || !(n >= 1)) return; if (n > (bal()[s.id] || 0)) return toast("가진 점수보다 많이 기부할 수 없습니다."); trade(s, "give", "", n); }
  if (f === "brk") {
    const n = $("#bkN").value.trim(), a = $("#bkF").value, b = $("#bkT").value || a; if (!n || !a) return; if (b < a) return toast("종료일이 시작일보다 빠릅니다.");
    addBreak(n, a, b); render(); toast(`${n}을(를) 등록했습니다.`);
  }
  if (f === "stu") {
    const C = S.cfg, used = new Set(studs().map(s => s.no)); let next = Math.max(0, ...C.students.map(s => s.no)) + 1, n = 0; const dup = [];
    for (const line of $("#names").value.split("\n")) { const m = /^\s*(?:(\d{1,3})\s*(?:번|[.,)\t])?\s*)?(.*?)\s*$/.exec(line); if (!m[2]) continue; if (!m[1]) while (used.has(next)) next++; const no = m[1] ? +m[1] : next; if (used.has(no)) { dup.push(line.trim()); continue; } used.add(no); next = no + 1; RO().push({id: uid(), no, name: m[2].slice(0, 20)}); n++; }
    Store.put("cfg"); render(); if (dup.length) $("#names").value = dup.join("\n"); toast(`${n}명을 추가했습니다.${dup.length ? ` 번호가 겹치는 ${dup.length}명은 입력란에 남겨 두었습니다.` : ""}`);
  }
});
document.addEventListener("dragover", e => { if (U.view === "import") { e.preventDefault(); $("#drop")?.classList.add("over"); } });
document.addEventListener("dragleave", e => { if (!e.relatedTarget) $("#drop")?.classList.remove("over"); });
document.addEventListener("drop", e => { if (U.view === "import") { e.preventDefault(); readFile(e.dataTransfer.files[0]); } });
document.addEventListener("focusout", () => setTimeout(() => { if (stale && !typing() && !dlg.open) render(); }, 50));

/* 둘러보기용 예시 */
function sample() {
  const s = defaults(), B = ["국어 수학 영어 사회 체육 창체", "수학 국어 과학 과학 음악", "국어 영어 수학 체육 도덕", "국어 사회 수학 미술 미술 실과", "과학 국어 수학 영어 체육"], now = Date.now();
  s.cfg.cls = "예시 5학년 1반";
  s.cfg.students = "김가온 이나래 박도윤 최라온 정마루 한보름 윤새별 오아람 서이든 신지우 임찬솔 조하늘 강태양 문푸름 배한결 노은별".split(" ").map((name, i) => ({id: "s" + i, no: i + 1, name}));
  B.forEach((r, i) => s.cfg.base[i + 1] = Object.fromEntries(r.split(" ").map((x, j) => [j + 1, x])));
  s.cfg.dmax = {1: 6, 2: 5, 3: 5, 4: 6, 5: 5};
  s.cfg.breaks = [["대체공휴일", "-03-02", "-03-02"], ["재량휴업일", "-05-04", "-05-04"], ["여름방학", "-07-23", "-08-16"], ["추석 연휴", "-09-24", "-09-25"]].map(([n, a, b], i) => ({id: "b" + i, n, from: s.cfg.year + a, to: s.cfg.year + b})); s.cfg.breaks.push({id: "bw", n: "겨울방학", from: (s.cfg.year + 1) + "-01-09", to: (s.cfg.year + 1) + "-02-28"});
  const keep = S; S = s; const was = Store.demo; Store.demo = true;
  fillRange(s.cfg.year + "-03-02", s.cfg.year + "-07-22", (d, w) => s.cfg.base[w], "fill"); fillRange(s.cfg.sem2, (s.cfg.year + 1) + "-01-08", (d, w) => s.cfg.base[w], "fill");
  const T = {국어: ["인물의 마음을 생각하며 이야기 읽기", "국어 212~217쪽"], 수학: ["평균을 구하는 여러 방법 알아보기", "수학 120~123쪽, 자"], 사회: ["조선 후기 사람들의 생활 모습", "사회 88~91쪽"], 과학: ["산성 용액과 염기성 용액 분류하기", "실험 관찰 54쪽"], 영어: ["묻고 답하기 놀이", "영어 130쪽"], 체육: ["배구형 게임 규칙 익히기", "체육복"], 미술: ["겨울 풍경 판화 찍기", "판화지, 앞치마"], 음악: ["장구 장단 치며 노래하기", "음악 70쪽"]};
  for (let i = -7; i < 5; i++) { const d = addD(today(), i); for (let p = 1; p < 7; p++) { const x = T[lesson(d, p).s]; if (x) setLesson(d, p, {t: x[0], m: x[1]}); } }
  for (let i = 0; i < 70; i++) { const st = s.cfg.students[i * 7 % 16], g = i % 5 !== 0, ts = now - i * 47e5, pt = (g ? 1 : -1) * (1 + i % 3); (s[logk(ts)] ??= {})["d" + i] = {ts, sid: st.id, no: st.no, name: st.name, pt, r: s.cfg[g ? "good" : "bad"][i * 4 % 15]}; }
  s.thermo = {v: 64, link: true, goals: [{id: "a", at: 30, r: "자유 시간 20분", hit: 1}, {id: "b", at: 70, r: "영화 보는 날"}, {id: "c", at: 100, r: "과자 파티"}]};
  [["수학 익힘 98~99쪽", 0, [2, 7, 11]], ["일기 쓰기", -1, [2, 5]], ["독서 기록장", -3, [9]], ["가정통신문 회신", -6, []]].forEach(([t, n, no], i) => { const who = s.cfg.students.map(x => x.id); s["chk-d" + i] = {t, d: addD(today(), n), ts: now - i, who, done: Object.fromEntries(who.filter((_, j) => !no.includes(j)).map(x => [x, now]))}; });
  s.cfg.shop = {on: true, mode: "spend", items: [["자리 바꾸기권", 5], ["급식 먼저 먹기", 3], ["숙제 면제권", 8], ["선생님과 점심", 10], ["음악 고르기", 2]].map(([n, c], i) => ({id: "i" + i, n, c}))};
  [[0, 0, 1], [3, 1, 2], [5, 4, 0]].forEach(([st, it, d], i) => { const x = s.cfg.shop.items[it], ts = now - d * 864e5 - i, p = s.cfg.students[st]; (s[buyk(ts)] ??= {})["b" + i] = {ts, sid: p.id, no: p.no, name: p.name, kind: "buy", item: x.n, cost: x.c, ...(i === 1 ? {used: now} : {})}; });
  S = keep; Store.demo = was; return s;
}

addEventListener("hashchange", route);
Store.start(route, () => { if (typing() || dlg.open) stale = true; else render(); });
