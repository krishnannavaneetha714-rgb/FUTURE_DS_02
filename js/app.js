(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* ---------- Indian formats ---------- */
const nf = new Intl.NumberFormat("en-IN");                       // 1,00,000 style grouping
const n0 = n => nf.format(Math.round(Number(n))), pc = n => Number(n).toFixed(1) + "%";
const inr = v => { const a = Math.abs(v), s = v < 0 ? "-" : "";
  return a >= 1e7 ? `${s}₹${(a / 1e7).toFixed(2)} crore` : a >= 1e5 ? `${s}₹${(a / 1e5).toFixed(2)} lakh` : `${s}₹${nf.format(Math.round(a))}`; };
const inrFull = v => "₹" + nf.format(Math.round(v));
const fmtDate = iso => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;   // DD/MM/YYYY
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monLabel = ym => MON[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4);

const D = window.CHURN_DATA;
const HAS = /churn/i, SUB = /churn(?:ed|s)?/gi;   // the word "churn" is shown as "DATA" everywhere on screen
const VIEWS = ["home", "overview", "retention", "churn", "segments", "insights"];
const st = { view: "home", mode: "flag", dim: "plan_tier", seg: "tenure_band", trend: "fy", custom: null, charts: {} };
/* Wording comes from the active dataset: the project data speaks of churn, an uploaded file uses its own outcome column name. */
const TGT = () => st.custom ? st.custom.target : "Churn";
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
function L() {
  if (!st.custom) return { all: "Total customers", allNote: "Every account in the study.", yes: "Churned customers", yesNote: "Accounts counted as lost.", no: "Retained customers", noNote: "Accounts still with us.",
    ry: "Churn rate", ryNote: "Churned ÷ total. Lower is better.", rn: "Retention rate", rnNote: "100% minus churn rate. Higher is better.", yesW: "Churned", noW: "Retained", unit: "accounts", rateAxis: "Churn rate (%)", hi: "churn",
    navRet: "Customer Retention", navChurn: "Churn Intelligence", navSeg: "Customer Segmentation", h1Ret: "Customer retention", leadRet: "Who stayed, and how retention looks across groups and over time.",
    h1Churn: "Churn intelligence", leadChurn: "Where churn is higher or lower, and what revenue is attached to it.", lblDim: "Compare churn across ", splitTitle: "Retained and churned accounts", barsTitle: "Retention rate by group",
    h1Seg: "Customer segmentation", leadSeg: "Customers grouped by how long they have been with us, what they pay and how big their team is." };
  const t = TGT();
  return { all: "Total records", allNote: "Every row in the file.", yes: `${t} (yes)`, yesNote: `Rows where ${t} is yes.`, no: `${t} (no)`, noNote: `Rows where ${t} is no.`,
    ry: `${t} rate`, ryNote: "Yes ÷ total.", rn: `Rate without ${t}`, rnNote: "100% minus the rate above.", yesW: `${t}: yes`, noW: `${t}: no`, unit: "records", rateAxis: `${t} rate (%)`, hi: `${t} rate`,
    navRet: "Outcome Split", navChurn: `${t} Analysis`, navSeg: "Segments", h1Ret: "Outcome split", leadRet: `How the rows divide by ${t}, and how that differs across groups.`,
    h1Churn: `${t} analysis`, leadChurn: `Where the ${t} rate is higher or lower across groups.`, lblDim: `Compare ${t} across `, splitTitle: `Rows by ${t}`, barsTitle: `Share without ${t}, by group`,
    h1Seg: "Segments", leadSeg: "Rows grouped by the columns in your file." };
}
const titleOf = v => ({ home: "Home", overview: "Executive Overview", retention: L().navRet, churn: L().navChurn, segments: L().navSeg, insights: "Insights & Actions" }[v]);
function applyLabels() {
  const l = L(), set = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
  ["navRet", "navChurn", "navSeg", "h1Ret", "leadRet", "h1Churn", "leadChurn", "lblDim", "h1Seg", "leadSeg"].forEach(k => set(k, l[k]));
  set("h3Split", l.splitTitle); set("logoSub", st.custom ? st.custom.name : "Customer retention");
  $("#homeDefault").hidden = !!st.custom;
}
if (!D) { $("#banner").innerHTML = '<div class="banner err" role="alert">The analysis data (js/data.js) did not load. Run analysis/analyze.py and reload.</div>'; return; }

function toast(msg, kind) {
  const t = document.createElement("div"); t.className = "toast" + (kind ? " " + kind : ""); t.textContent = msg; $("#toasts").appendChild(t);
  setTimeout(() => t.classList.add("out"), 2800); setTimeout(() => t.remove(), 3300);
}

/* ---------- data access ---------- */
const S = () => st.custom || D;
const evMode = () => !st.custom && st.mode === "events";
const defName = () => st.custom ? "uploaded-file" : evMode() ? "churn events" : "churn flag";
const cnt = r => evMode() ? r.event_accounts : r.churned;
const rt = r => evMode() ? r.event_rate : r.churn_rate;
const arrOf = r => evMode() ? r.arr_events : r.arr_flag;
const churned = () => evMode() ? S().kpi.events : S().kpi.flag;
const pv = dim => { const p = S().p[dim]; return p == null ? null : (evMode() ? p.events : p.flag); };
const badge = p => p == null ? "" : p < 0.05 ? `<span class="b ok">Statistically clear (p=${p.toFixed(3)})</span>` : `<span class="b weak">Could be chance (p=${p.toFixed(2)})</span>`;
const argmax = (a, f) => a.reduce((x, y) => f(y) > f(x) ? y : x), argmin = (a, f) => a.reduce((x, y) => f(y) < f(x) ? y : x);

function dimInsight(dim) {
  const rows = (S().dims[dim] || []).filter(r => r.customers >= 30);
  if (rows.length < 2) return null;
  return { dim, label: S().labels[dim], hi: argmax(rows, rt), lo: argmin(rows, rt), p: pv(dim) };
}
const insights = () => Object.keys(S().dims).map(dimInsight).filter(Boolean).sort((a, b) => (a.p ?? 1) - (b.p ?? 1));
const insightText = i => rt(i.hi) === rt(i.lo)
  ? `<strong>${esc(i.label)}:</strong> every group sits at ${pc(rt(i.hi))}, so this factor makes no visible difference.`
  : `<strong>${esc(i.label)}:</strong> ${esc(i.hi.label)} has the highest ${esc(L().hi)} at ${pc(rt(i.hi))} (${n0(i.hi.customers)} ${L().unit}), against ${pc(rt(i.lo))} for ${esc(i.lo.label)} (${n0(i.lo.customers)} ${L().unit}).`;
const insightCard = (i, k) => `<div class="card ins hov" style="--i:${k}"><p>${insightText(i)}</p>${badge(i.p)}</div>`;
const why = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };
const whyDim = dim => { const i = dimInsight(dim); return i ? `<strong>What this shows.</strong> ${insightText(i).replace(/<\/?strong>/g, "")} ${badge(i.p)}` : "Too few accounts per group to compare."; };

/* ---------- charts ---------- */
const css = v => getComputedStyle(document.body).getPropertyValue(v).trim();
const ax = () => ({ ticks: { color: css("--muted") }, grid: { color: css("--line") } });
function chart(id, cfg) {
  const el = document.getElementById(id); if (!el || !window.Chart) return;
  if (st.charts[id]) st.charts[id].destroy();
  const o = cfg.options = cfg.options || {};
  const dw = x => typeof x === "string" ? x.replace(SUB, "DATA") : x;
  if (cfg.data.labels) cfg.data.labels = cfg.data.labels.map(dw);
  cfg.data.datasets.forEach(d => { d.label = dw(d.label); });
  Object.values(o.scales || {}).forEach(sc => { if (sc.title) sc.title.text = dw(sc.title.text); });
  o.responsive = true; o.maintainAspectRatio = false;
  o.animation = RM ? false : (o.animation || { duration: 800 });
  o.plugins = Object.assign({ legend: { display: cfg.data.datasets.length > 1 || cfg.type === "doughnut", labels: { color: css("--ink") } } }, o.plugins || {});
  st.charts[id] = new Chart(el, cfg);
}

/* ---------- views ---------- */
function countUp(el) {
  const v = +el.dataset.v, f = { p: pc, r: inr, n: n0 }[el.dataset.f];
  if (RM) { el.textContent = f(v); return; }
  const t0 = performance.now(), dur = 1100;
  const tick = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = f(v * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function ring(id, pct, label, sub) {
  $("#" + id).innerHTML = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="52"/><circle class="p" cx="60" cy="60" r="52" data-off="${(326.7 * (1 - pct / 100)).toFixed(1)}"/></svg><span class="num-lg">${pc(pct)}</span><strong>${label}</strong><br><span>${sub}</span>`;
  const p = $("#" + id + " .p"); requestAnimationFrame(() => requestAnimationFrame(() => { p.style.strokeDashoffset = p.dataset.off; }));
}
const fxText = () => `Source amounts are in US dollars. Rupee figures use ₹${D.fx.usd_inr} per US$ (${D.fx.source}, ${fmtDate(D.fx.as_of)}). The rate is set in analysis/analyze.py.`;

function rHomeCustom() {
  const c = st.custom, l = L(); $("#ringEv").hidden = true;
  ring("ringFlag", 100 - c.kpi.flag / c.kpi.customers * 100, l.rn, `${n0(c.kpi.flag)} of ${n0(c.kpi.customers)} ${l.unit}: ${l.yesW.toLowerCase()}`);
  $("#tblInfo").innerHTML = `<tr><th>File</th><th class="n">Value</th></tr><tr><td>Name</td><td class="n">${esc(c.name)}</td></tr><tr><td>Rows analysed</td><td class="n">${n0(c.nrows)}</td></tr><tr><td>Columns</td><td class="n">${n0(c.ncols)}</td></tr><tr><td>Rows skipped</td><td class="n">${n0(c.skipped)}</td></tr>`;
  $("#cleanList").innerHTML = [`Outcome column: “${c.churnCol}”, with “${c.pos}” counted as yes.`, `Group columns: ${Object.keys(c.dims).join(", ") || "none"}.`,
    `${c.skipped} rows were skipped because their column count did not match the header.`, "Blank cells are shown as “(blank)”."].map(t => `<li>${esc(t)}</li>`).join("");
}
function rHome() {
  if (st.custom) return rHomeCustom();
  $("#ringEv").hidden = false;
  const k = D.kpi;
  ring("ringFlag", (k.customers - k.flag) / k.customers * 100, "Retained by churn flag", `${n0(k.flag)} of ${n0(k.customers)} churned`);
  ring("ringEv", (k.customers - k.events) / k.customers * 100, "Retained by churn events", `${n0(k.events)} of ${n0(k.customers)} churned`);
  $("#fxNote").textContent = fxText();
  $("#tblInfo").innerHTML = `<tr><th>Table</th><th class="n">Rows</th></tr>` + Object.entries(D.meta.tables).map(([t, n]) => `<tr><td>${esc(t)}</td><td class="n">${n0(n)}</td></tr>`).join("") +
    `<tr><td colspan="2" class="muted">Signups from ${fmtDate(D.meta.first_signup)} to ${fmtDate(D.meta.ref_date)}.</td></tr>`;
  $("#cleanList").innerHTML = D.meta.cleaning.map(c => `<li>${esc(c)}</li>`).join("");
}

function rOverview() {
  const k = S().kpi, N = k.customers, c = churned(), r = N - c;
  $("#ovLead").textContent = st.custom ? `Results for ${st.custom.name}.` : `${n0(N)} accounts that signed up between ${fmtDate(D.meta.first_signup)} and ${fmtDate(D.meta.ref_date)}. Counting churn by ${defName()}.`;
  const l = L(), cards = [[l.all, N, "n", l.allNote], [l.yes, c, "n", l.yesNote], [l.no, r, "n", l.noNote], [l.ry, c / N * 100, "p", l.ryNote], [l.rn, r / N * 100, "p", l.rnNote]];
  $("#kpis").innerHTML = cards.map(([l, v, f, e], i) => `<div class="kpi" style="--i:${i}"><span class="kl">${l}</span><strong data-v="${v}" data-f="${f}">0</strong><p>${e}</p></div>`).join("");
  $$("#kpis strong").forEach(countUp);
  $("#revCard").hidden = !!st.custom;
  if (!st.custom) {
    const a = evMode() ? D.kpi.arr_events : D.kpi.arr_flag;
    $("#revCard").innerHTML = `<span class="kl" style="font-weight:700;font-size:.86rem">Yearly revenue on churned accounts</span><strong class="num-lg" style="display:block;font-size:2.8rem;color:var(--accent)" data-v="${a}" data-f="r" id="revVal">0</strong>` +
      `<p class="muted" style="margin:0">That is ${pc(a / D.kpi.arr_total * 100)} of the ${inr(D.kpi.arr_total)} a year these accounts pay in total (exact: ${inrFull(a)}). ${fxText()}</p>`;
    countUp($("#revVal"));
  }
  $("#defNote").innerHTML = st.custom ? `${esc(TGT())} is read from the “${esc(st.custom.churnCol)}” column of your file; “${esc(st.custom.pos)}” counts as yes.`
    : evMode() ? `Churned means the account has a record in the churn events table (${n0(D.kpi.events)} accounts; ${n0(D.reasons.reactivations)} of the ${n0(D.reasons.total)} events are reactivations). This is how the Power BI report counts churn.`
    : `Churned means churn_flag = 1 in the accounts table (${n0(D.kpi.flag)} accounts). The churn events table lists ${n0(D.kpi.events)} accounts, so the two records disagree. Switch to “Churn events” to see that view and treat either number as one definition, not the whole truth.`;
  const ins = insights().slice(0, 3);
  $("#ovInsights").innerHTML = ins.length ? ins.map(insightCard).join("") + `<p class="note">Groups with fewer than 30 accounts are left out. Open Insights &amp; Actions for the full list.</p>` : `<div class="empty">No group has enough accounts to compare.</div>`;
}

const retDims = () => (st.custom ? Object.keys(st.custom.dims) : ["tenure_band", "plan_tier", "billing_frequency"]).slice(0, 3);
function rRetention() {
  const k = S().kpi, c = churned(), N = k.customers;
  chart("c-split", { type: "doughnut", data: { labels: [L().noW, L().yesW], datasets: [{ data: [N - c, c], backgroundColor: [css("--accent"), css("--accent2")], borderColor: css("--surface") }] },
    options: { cutout: "66%", animation: RM ? false : { duration: 1100, animateRotate: true }, plugins: { tooltip: { callbacks: { label: x => `${x.label}: ${n0(x.parsed)} ${L().unit} (${pc(x.parsed / N * 100)})` } } } } });
  why("w-split", `<strong>What this shows.</strong> ${st.custom ? `Of ${n0(N)} rows, ${n0(N - c)} (${pc((N - c) / N * 100)}) are “${esc(TGT())}: no” and ${n0(c)} (${pc(c / N * 100)}) are “${esc(TGT())}: yes”.` : `Of ${n0(N)} accounts, ${n0(N - c)} (${pc((N - c) / N * 100)}) are retained and ${n0(c)} (${pc(c / N * 100)}) churned, counting by ${defName()}.`}`);
  $("#bars").innerHTML = `<h3>${esc(L().barsTitle)}</h3>` + retDims().map(d => `<h3 class="g">${esc(S().labels[d])}</h3>` +
    S().dims[d].map(r => `<div class="pb"><span>${esc(r.label)}</span><div class="track"><i data-w="${(100 - rt(r)).toFixed(1)}"></i></div><b>${pc(100 - rt(r))}</b></div>`).join("")).join("");
  requestAnimationFrame(() => requestAnimationFrame(() => $$("#bars i").forEach((e, i) => { e.style.transitionDelay = RM ? "0s" : (i * 45) + "ms"; e.style.width = e.dataset.w + "%"; })));
  $("#trendBox").hidden = !!st.custom;
  $$("#trendMode button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.trend === st.trend)));
  if (st.custom) return;
  const fy = st.trend === "fy", T = fy ? D.trend_fy : D.trend, labels = fy ? T.quarters : T.months.map(monLabel);
  const ds = (label, data, col) => ({ label, data, backgroundColor: col, borderColor: col, borderRadius: 4, tension: .3, pointRadius: 2 });
  chart("c-trend", { type: fy ? "bar" : "line", data: { labels, datasets: [ds("Signups", T.signups, css("--accent")), ds("Churn events", T.churn_events, css("--accent2"))] },
    options: { scales: { x: Object.assign(ax(), { ticks: { color: css("--muted"), maxTicksLimit: 12 } }), y: Object.assign(ax(), { beginAtZero: true }) }, interaction: { mode: "index", intersect: false } } });
  const pk = (a) => a.indexOf(Math.max(...a));
  why("w-trend", `<strong>What this shows.</strong> Most signups came in ${esc(labels[pk(T.signups)])} (${n0(Math.max(...T.signups))}); most churn events were recorded in ${esc(labels[pk(T.churn_events)])} (${n0(Math.max(...T.churn_events))}). ` +
    (fy ? "FY24 means April 2023 to March 2024, and Q1 is April to June." : "Monthly counts move more, so read the trend rather than single months."));
}

function rChurn() {
  const dims = S().dims;
  if (!dims[st.dim]) st.dim = Object.keys(dims)[0];
  $("#dimSel").value = st.dim;
  const rows = dims[st.dim], top = Math.max(...rows.map(rt));
  chart("c-dim", { type: "bar", data: { labels: rows.map(r => r.label), datasets: [{ label: L().rateAxis, data: rows.map(rt), borderRadius: 4, backgroundColor: rows.map(r => rt(r) === top && pv(st.dim) != null && pv(st.dim) < 0.05 ? css("--accent2") : css("--accent")) }] },
    options: { indexAxis: rows.length > 6 ? "y" : "x", scales: { x: ax(), y: ax() }, animation: RM ? false : { duration: 900, delay: c => c.dataIndex * 70 },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => { const r = rows[x.dataIndex]; return `${pc(rt(r))} (${n0(cnt(r))} of ${n0(r.customers)} ${L().unit})`; } } } } } });
  why("w-dim", whyDim(st.dim));
  const money = !st.custom;
  $("#dimTable").innerHTML = `<tr><th>${esc(S().labels[st.dim])}</th><th class="n">${cap(L().unit)}</th><th class="n">${esc(L().yesW)}</th><th class="n">${esc(L().ry)}</th>${money ? '<th class="n">Yearly revenue of churned accounts</th>' : ""}</tr>` +
    rows.map(r => `<tr><td>${esc(r.label)}</td><td class="n">${n0(r.customers)}</td><td class="n">${n0(cnt(r))}</td><td class="n">${pc(rt(r))}</td>${money ? `<td class="n" title="${inrFull(arrOf(r))}">${inr(arrOf(r))}</td>` : ""}</tr>`).join("") +
    `<tr><td colspan="${money ? 5 : 4}">${badge(pv(st.dim))}</td></tr>`;
  $("#reasonBox").hidden = !!st.custom;
  if (st.custom) return;
  const R = D.reasons.by_reason;
  chart("c-reason", { type: "bar", data: { labels: R.map(r => r.label), datasets: [{ label: "Churn events", data: R.map(r => r.n), backgroundColor: css("--accent"), borderRadius: 4 }] },
    options: { scales: { x: ax(), y: ax() }, plugins: { legend: { display: false } }, animation: RM ? false : { duration: 900, delay: c => c.dataIndex * 70 } } });
  why("w-reason", `<strong>What this shows.</strong> “${esc(R[0].label)}” is the most recorded reason (${n0(R[0].n)} of ${n0(D.reasons.total)} events), but the other reasons are close, so no single cause dominates. Reasons come from the events table only.`);
}

const segDims = () => (st.custom ? Object.keys(st.custom.dims) : ["tenure_band", "mrr_band", "seat_band", "billing_frequency"]).slice(0, 4);
function rSeg() {
  const dims = segDims();
  if (!dims.includes(st.seg)) st.seg = dims[0];
  $("#segTabs").innerHTML = dims.map(d => `<button data-seg="${d}" aria-pressed="${d === st.seg}">${esc(S().labels[d])}</button>`).join("");
  const rows = S().dims[st.seg];
  chart("c-seg", { type: "bar", data: { labels: rows.map(r => r.label), datasets: [
    { type: "bar", label: cap(L().unit), data: rows.map(r => r.customers), backgroundColor: css("--soft"), borderRadius: 4, yAxisID: "y" },
    { type: "line", label: L().rateAxis, data: rows.map(rt), borderColor: css("--accent"), backgroundColor: css("--accent"), tension: .25, yAxisID: "y1" }] },
    options: { scales: { x: ax(), y: Object.assign(ax(), { title: { display: true, text: cap(L().unit), color: css("--muted") } }),
      y1: { position: "right", beginAtZero: true, grid: { drawOnChartArea: false }, ticks: { color: css("--muted") }, title: { display: true, text: L().rateAxis, color: css("--muted") } } } } });
  why("w-seg", whyDim(st.seg));
  $("#segCards").innerHTML = rows.map(r => `<div class="card hov"><span class="muted">${esc(r.label)}</span><strong>${pc(rt(r))}</strong><span class="muted">${n0(cnt(r))} of ${n0(r.customers)} ${L().unit}, ${esc(L().yesW.toLowerCase())}</span></div>`).join("");
}

function rInsights() {
  const list = insights(), clear = list.filter(i => i.p != null && i.p < 0.05);
  $("#insLead").textContent = st.custom ? `Groups ranked by the gap in ${TGT()} rate. Groups under 30 rows are left out.` : `Ranked by how unlikely each gap is to be luck. Counting churn by ${defName()}. Groups under 30 accounts are left out.`;
  $("#insList").innerHTML = list.length ? list.map(insightCard).join("") : `<div class="empty">No group has enough accounts to compare.</div>`;
  let extra = "", recs = [];
  if (!st.custom) {
    const s = D.support, m = D.model, r = D.reasons, top = r.by_reason[0], nf0 = r.by_feedback.find(f => f.label === "(no feedback)");
    extra += `<div class="card ins" style="--i:${list.length}"><h3>Support experience</h3><div class="tw"><table><tr><th>Group</th><th class="n">Accounts</th><th class="n">Tickets per account</th><th class="n">Avg satisfaction (out of 5)</th><th class="n">Avg resolution (hrs)</th><th class="n">Escalation rate</th></tr>` +
      s.map(x => `<tr><td>${esc(x.group)}</td><td class="n">${n0(x.accounts)}</td><td class="n">${x.tickets_per_account}</td><td class="n">${x.avg_satisfaction}</td><td class="n">${x.avg_resolution_hrs}</td><td class="n">${pc(x.escalation_rate)}</td></tr>`).join("") + `</table></div></div>`;
    if (m) extra += `<div class="card ins" style="--i:${list.length + 1}"><h3>Can account details predict churn?</h3><p>A ${esc(m.name)} using plan, billing, referral source, industry, country, auto-renew, seats, tenure, revenue and ticket count scored a ROC-AUC of ${m.test_auc} on ${n0(m.n_test)} accounts it had not seen (${m.cv_auc} in 5-fold cross-validation). A score of 0.5 is a coin flip, so this model is only a little better than guessing.</p></div>`;
    recs.push(`Agree one churn definition first. The accounts table flags ${n0(D.kpi.flag)} accounts, the events table lists ${n0(D.kpi.events)}, and only some accounts appear in both. Report one churn rate only after this is settled.`);
    recs.push(`The most recorded reason is “${esc(top.label)}” (${n0(top.n)} of ${n0(r.total)} events). Review those cases first, and make sure the ${n0(nf0 ? nf0.n : 0)} events with no feedback text get one.`);
    recs.push(clear.length ? `Focus retention outreach where the gap is statistically clear: ${clear.map(i => esc(i.label)).join(", ")}.` : `No group differs from chance at the 5% level under ${defName()}, so targeting by group alone is not supported by this data. Collect behaviour signals, such as product usage, that can be tied to each account.`);
    if (m && m.cv_auc < 0.6) recs.push(`Do not use the prediction model to rank accounts for outreach yet (cross-validated ROC-AUC ${m.cv_auc}).`);
  } else recs.push(clear.length ? `Prioritise: ${clear.map(i => esc(i.label)).join(", ")}.` : `Significance tests are not run on uploaded files, so treat the gaps above as leads to check, not conclusions.`);
  $("#insExtra").innerHTML = extra;
  $("#recs").innerHTML = recs.map((t, i) => `<div class="card ins hov" style="--i:${i}"><p style="margin:0">${t}</p></div>`).join("");
}

/* ---------- navigation ---------- */
const RENDER = { home: rHome, overview: rOverview, retention: rRetention, churn: rChurn, segments: rSeg, insights: rInsights };
function show(v) {
  if (!VIEWS.includes(v)) v = "home";
  st.view = v; document.body.dataset.theme = v; document.body.classList.remove("menu-open"); $("#menu").setAttribute("aria-expanded", "false");
  $$(".view").forEach(s => { s.hidden = s.id !== "v-" + v; s.classList.remove("enter"); if (!s.hidden && !RM) { void s.offsetWidth; s.classList.add("enter"); } });
  $$(".nav button").forEach(b => b.dataset.view === v ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  $("#crumb").textContent = "FUTURE_DS_02 / " + titleOf(v);
  document.title = `${titleOf(v)} | FUTURE_DS_02`;
  $("#mode").hidden = !!st.custom; applyLabels();
  $$("#mode button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === st.mode)));
  try { RENDER[v](); } catch (e) { console.error(e); toast("This page could not be drawn. See the browser console.", "err"); }
}
function route() {
  const h = location.hash.slice(1);
  if (h === "method") { show("home"); const m = document.getElementById("method"); if (m) m.scrollIntoView(); return; }
  show(h); try { window.scrollTo(0, 0); } catch (e) { /* not available */ }
}
$$(".nav button").forEach(b => b.addEventListener("click", () => { if (location.hash.slice(1) === b.dataset.view) route(); else location.hash = b.dataset.view; }));
window.addEventListener("hashchange", route);
$("#menu").addEventListener("click", () => { const o = document.body.classList.toggle("menu-open"); $("#menu").setAttribute("aria-expanded", String(o)); });
document.addEventListener("click", e => { if (document.body.classList.contains("menu-open") && !e.target.closest("#side") && !e.target.closest("#menu")) { document.body.classList.remove("menu-open"); $("#menu").setAttribute("aria-expanded", "false"); } });
$$("#mode button").forEach(b => b.addEventListener("click", () => { if (st.mode === b.dataset.mode) return; st.mode = b.dataset.mode; show(st.view);
  toast(`Switched to the ${defName()} definition: ${n0(churned())} of ${n0(S().kpi.customers)} accounts (${pc(churned() / S().kpi.customers * 100)})`); }));
$$("#trendMode button").forEach(b => b.addEventListener("click", () => { st.trend = b.dataset.trend; rRetention(); }));
$("#segTabs").addEventListener("click", e => {
  const b = e.target.closest("button[data-seg]"); if (!b) return;
  st.seg = b.dataset.seg; rSeg();
  const box = $("#segBody"); box.classList.remove("swap"); void box.offsetWidth; box.classList.add("swap");
});
function fillSelect() { $("#dimSel").innerHTML = Object.keys(S().dims).map(k => `<option value="${esc(k)}">${esc(S().labels[k])}</option>`).join(""); }
$("#dimSel").addEventListener("change", e => { st.dim = e.target.value; rChurn(); });

/* ---------- use your own CSV ---------- */
function parseCSV(t) {
  const rows = []; let r = [], f = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { r.push(f); f = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && t[i + 1] === "\n") i++; r.push(f); f = ""; if (r.length > 1 || r[0] !== "") rows.push(r); r = []; }
    else f += c;
  }
  if (f !== "" || r.length) { r.push(f); rows.push(r); }
  return rows;
}
const YES = /^(1|yes|y|true|churned|left|exited|cancell?ed|attrited|positive)$/i, HINT = /churn|attrition|left|exit|cancel|default|target|outcome|status|label|class|survived|fraud|convert/i;
const pretty = h => { const x = h.replace(/[_-]+/g, " ").trim(); return x.charAt(0).toUpperCase() + x.slice(1); };
function buildCustom(rows, name, tcol) {
  if (rows.length < 3) throw new Error("The file needs a header row and at least two data rows.");
  const head = rows[0].map(h => h.trim()), body = rows.slice(1).filter(r => r.length === head.length), N = body.length, skipped = rows.length - 1 - N;
  const col = j => body.map(r => r[j].trim() || "(blank)");
  const bin = head.map((h, j) => [h, j]).filter(([, j]) => { const u = new Set(col(j)); return u.size === 2 && !u.has("(blank)"); });
  if (!bin.length) throw new Error("No two-value (Yes/No style) column was found to analyse. Add a column such as Yes/No or 1/0 and try again.");
  const [th, ti] = bin.find(([h]) => h === tcol) || bin.find(([h]) => HINT.test(h)) || bin[0];
  const tv = col(ti), u2 = [...new Set(tv)].sort(), count = v => tv.filter(x => x === v).length;
  const pos = u2.find(v => YES.test(v)) || (count(u2[0]) <= count(u2[1]) ? u2[0] : u2[1]);
  const flags = tv.map(v => v === pos), ch = flags.filter(Boolean).length;
  const dims = {}, labels = {}, p = {};
  head.forEach((h, j) => {
    if (j === ti) return;
    const vals = col(j), u = [...new Set(vals)];
    if (u.length < 2 || u.length > 12 || u.length > N * 0.2) return;
    dims[h] = u.sort().map(l => { let n = 0, c = 0; vals.forEach((v, i) => { if (v === l) { n++; if (flags[i]) c++; } }); const rate = +(c / n * 100).toFixed(1);
      return { label: l, customers: n, churned: c, churn_rate: rate, event_accounts: c, event_rate: rate }; });
    labels[h] = h; p[h] = null;
  });
  if (!Object.keys(dims).length) throw new Error("No category-style columns (2 to 12 distinct values) were found to group by.");
  return { name, churnCol: th, target: pretty(th), pos, binaries: bin.map(b => b[0]), skipped, nrows: N, ncols: head.length, kpi: { customers: N, flag: ch, events: ch }, dims, labels, p, raw: rows };
}
function useCustom(c) { st.custom = c; st.mode = "flag"; st.dim = Object.keys(c.dims)[0]; st.seg = st.dim; setBanner(); fillSelect(); }
function setBanner() {
  const c = st.custom;
  $("#banner").innerHTML = c ? `<div class="banner"><span>Showing <strong>${esc(c.name)}</strong> (${n0(c.nrows)} rows). Analysing the column <select id="tgt" aria-label="Outcome column">${c.binaries.map(b => `<option ${b === c.churnCol ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>, counting “${esc(c.pos)}” as yes.</span><button id="reset">Back to the project data</button></div>` : "";
  const b = $("#reset"); if (b) b.addEventListener("click", () => { st.custom = null; st.dim = "plan_tier"; st.seg = "tenure_band"; setBanner(); fillSelect(); show(st.view); toast("Back to the project data"); });
  const t = $("#tgt"); if (t) t.addEventListener("change", () => { try { useCustom(buildCustom(c.raw, c.name, t.value)); show(st.view); toast(`Now analysing “${t.value}”`); } catch (err) { toast(err.message, "err"); } });
}
$("#file").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    useCustom(buildCustom(parseCSV(await f.text()), f.name)); location.hash = "overview"; show("overview");
    toast(`Loaded ${f.name}: ${n0(st.custom.nrows)} rows`);
  } catch (err) { $("#banner").innerHTML = `<div class="banner err" role="alert"><span>${esc(err.message)}</span></div>`; toast("The file could not be used", "err"); }
  e.target.value = "";
});
$(".upl").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("#file").click(); } });

if (!window.Chart) $("#banner").innerHTML = '<div class="banner err" role="alert">The chart library could not be loaded, so charts are hidden. Tables and figures still work.</div>';
function dataWord(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) if (HAS.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(SUB, "DATA");
  if (root.nodeType === 1) [root, ...root.querySelectorAll("[aria-label],[title],[placeholder]")].forEach(e => ["aria-label", "title", "placeholder"].forEach(a => {
    const v = e.getAttribute(a); if (v && HAS.test(v)) e.setAttribute(a, v.replace(SUB, "DATA")); }));
}
new MutationObserver(ms => ms.forEach(m => {
  if (m.type === "characterData") { if (HAS.test(m.target.nodeValue)) m.target.nodeValue = m.target.nodeValue.replace(SUB, "DATA"); return; }
  m.addedNodes.forEach(n => { if (n.nodeType === 3) { if (HAS.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(SUB, "DATA"); } else if (n.nodeType === 1) dataWord(n); });
})).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
fillSelect(); route(); dataWord(document.documentElement);
})();
