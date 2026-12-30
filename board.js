/* Catch board: the crew view in the app and the coach view share this. */
(function () {
"use strict";
var DAY = 864e5, C = window.CATCH_CONFIG;
function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
function label(c) { return c.replace("Womens", "Women’s").replace("Mens", "Men’s"); }
function day(s) { var p = s.slice(0, 10).split("-"); return Date.UTC(+p[0], p[1] - 1, +p[2]); }
function monday(t) { return t - ((new Date(t).getUTCDay() + 6) % 7) * DAY; }
function split(s) { s = Math.round(s * 10) / 10; var m = Math.floor(s / 60); return m + ":" + (s - m * 60).toFixed(1).padStart(4, "0"); }
function num(n) { return Math.round(n).toLocaleString("en-GB"); }
function hrs(m) { return Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m"; }
function dt(t) { return new Date(t).toLocaleDateString("en-GB", {day:"numeric", month:"short", timeZone:"UTC"}); }
function sum(a, k) { return a.reduce(function (t, e) { return t + (e[k] || 0); }, 0); }
function names(a) { if (a.length > 6) a = a.slice(0, 5).concat((a.length - 5) + " others"); return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
var NONE = "<small>None</small>";

function mount(el, data, o) {
  o = o || {};
  var st = {crew:"", period:1, tab:"all", sort:null, dir:-1, who:null, ask:false, err:""};
  var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), thisMon = monday(today), start = day(C.planStart), live = today >= start;
  var by = {};
  data.rowers.forEach(function (r) { by[r.id] = {id:r.id, name:r.name, crew:r.crew, test:r.split, log:[]}; });
  data.rows.forEach(function (x) { if (by[x.rower] && day(x.id) <= today) by[x.rower].log.push(Object.assign({date:day(x.id)}, x)); });
  var all = Object.keys(by).map(function (k) { by[k].log.sort(function (a, b) { return a.id < b.id ? -1 : 1; }); return by[k]; });
  function from() { var f = st.period === 1 ? thisMon : st.period === 4 ? thisMon - 21 * DAY : 0; return live && st.period !== 1 ? Math.max(f, start) : f; }
  function weeks() { return live ? Math.round((thisMon - Math.max(from(), start)) / (7 * DAY)) + 1 : 0; }
  function periodName() { return st.period === 1 ? "this week" : st.period === 4 ? "in the last 4 weeks" : live ? "since " + dt(start) : "so far"; }
  function of(n, t) {
    var w = weeks(); if (!w) return String(n);
    var plan = w * C.plan[t], due = (w - 1) * C.plan[t] + Math.floor(C.plan[t] * ((today - thisMon) / DAY) / 7);
    return "<span class='" + (n >= Math.max(1, due * .8) ? "cb-good" : n < due * .5 ? "cb-low" : "") + "'>" + n + "</span><small>/" + plan + "</small>";
  }
  function stats(r) {
    var l = r.log.filter(function (e) { return e.date >= from(); }), T = function (t) { return l.filter(function (e) { return e.t === t; }); };
    var E = T("erg"), S = T("strength"), G = T("gig"), P = E.filter(function (e) { return e.m && e.sec; }), A = P.filter(function (e) { return e.off != null; });
    var top = function (k) { var a = S.filter(function (e) { return e.lift === k && e.top; }); return a.length ? a[a.length - 1].top : null; };
    return {r:r, name:r.name, erg:E.length, strength:S.length, gig:G.length, total:l.length, m:sum(E, "m"),
      avg:P.length ? sum(P, "sec") / sum(P, "m") * 500 : null, off:A.length ? A.reduce(function (t, e) { return t + e.off * e.m; }, 0) / sum(A, "m") : null,
      dl:top("dl"), fs:top("fs"), kg:sum(S, "kg"), gmin:sum(G, "min")};
  }
  function kg(v) { return v ? v + "<small> kg</small>" : NONE; }
  function cols() { return {
    all:[["erg","Ergs",function (r) { return of(r.erg, "erg"); }],["strength","Strength",function (r) { return of(r.strength, "strength"); }],["gig","Gig",function (r) { return of(r.gig, "gig"); }],["total","Total",function (r) { return r.total; }]],
    erg:[["erg","Done",function (r) { return of(r.erg, "erg"); }],["avg","Avg split",function (r) { return r.avg ? split(r.avg) : NONE; }],["off","Off target",function (r) { return r.off == null ? NONE : Math.abs(r.off) < .05 ? "<span class='cb-good'>On it</span>" : (r.off > 0 ? "+" : "−") + Math.abs(r.off).toFixed(1) + "s"; }],["m","Metres",function (r) { return num(r.m); }]],
    strength:[["strength","Done",function (r) { return of(r.strength, "strength"); }],["dl","Deadlift",function (r) { return kg(r.dl); }],["fs","Front squat",function (r) { return kg(r.fs); }],["kg","Total kg",function (r) { return num(r.kg); }]],
    gig:[["gig","Outings",function (r) { return of(r.gig, "gig"); }],["gmin","Time afloat",function (r) { return hrs(r.gmin); }]]}[st.tab]; }
  function head(rs) {
    var n = rs.length, tot = function (k) { return rs.reduce(function (t, r) { return t + r[k]; }, 0); };
    if (st.tab === "all") {
      var miss = rs.filter(function (r) { return !r.r.log.some(function (e) { return e.date >= thisMon; }); }).map(function (r) { return esc(r.name); });
      return [rs.filter(function (r) { return r.total; }).length + " of " + n + " trained " + periodName(), miss.length ? "<b>Nothing logged this week:</b> " + names(miss) : "Everyone has logged a session this week."];
    }
    if (st.tab === "erg") return [num(tot("m") / 1000) + " km on the erg " + periodName(), "Targets come from each rower’s own 30-minute test."];
    if (st.tab === "strength") return [tot("strength") + " strength sessions " + periodName(), "Lifts show the latest top set."];
    return [tot("gig") + " gig row logs " + periodName(), hrs(tot("gmin")) + " of rowing time across the group."];
  }
  var NOTE = {all:"Green is on or near plan, red is under half. Tap a rower for detail or a heading to sort.", erg:"A minus means faster than the target range. On steady pieces that can mean rowing too hard.",
    strength:"Compare each rower with their own earlier numbers, not with each other.", gig:"This counts what rowers log themselves."};
  function opt(v, t, cur) { return "<option value='" + esc(v) + "'" + (String(v) === String(cur) ? " selected" : "") + ">" + esc(t) + "</option>"; }
  function list() {
    var rs = all.filter(function (r) { return !st.crew || r.crew === st.crew; }).map(stats), K = cols(), key = st.sort || (st.tab === "all" ? "total" : K[0][0]);
    rs.sort(function (a, b) { var x = a[key], y = b[key]; if (key === "name") return st.dir * (x < y ? 1 : x > y ? -1 : 0); if (x == null || y == null) return (x == null) - (y == null); return st.dir * (x - y) || (a.name < b.name ? -1 : 1); });
    var h = head(rs);
    el.innerHTML = "<div class='cb-filters'>" + (o.coach ? "<label>Crew<select data-f='crew'>" + opt("", "All crews", st.crew) + C.crews.map(function (c) { return opt(c, label(c), st.crew); }).join("") + "</select></label>" : "") +
      "<label>Period<select data-f='period'>" + opt(1, "This week", st.period) + opt(4, "Last 4 weeks", st.period) + opt(0, live ? "Since " + dt(start) : "Everything", st.period) + "</select></label></div>" +
      "<div class='cb-seg' role='group' aria-label='Session type'>" + [["all","All"],["erg","Ergs"],["strength","Strength"],["gig","Gig rows"]].map(function (t) { return "<button type='button' data-t='" + t[0] + "' aria-pressed='" + (st.tab === t[0]) + "'>" + t[1] + "</button>"; }).join("") + "</div>" +
      (!rs.length ? "<h2 class='cb-h'>No rowers yet</h2><p class='cb-sub'>People appear here once they join in the app.</p>" :
      "<h2 class='cb-h'>" + h[0] + "</h2><p class='cb-sub'>" + h[1] + "</p><div class='cb-scroll'><table class='cb-t'><thead><tr>" + [["name","Rower"]].concat(K).map(function (c) { return "<th scope='col'" + (key === c[0] ? " aria-sort='" + (st.dir < 0 ? "descending" : "ascending") + "'" : "") + "><button type='button' data-s='" + c[0] + "'>" + c[1] + (key === c[0] ? (st.dir < 0 ? " ↓" : " ↑") : "") + "</button></th>"; }).join("") + "</tr></thead><tbody>" +
      rs.map(function (r) { return "<tr><td><button type='button' class='cb-name' data-w='" + r.r.id + "'>" + esc(r.name) + (o.coach ? "<span>" + esc(label(r.r.crew)) + "</span>" : "") + "</button></td>" + K.map(function (c) { return "<td>" + c[2](r) + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</tbody></table></div><p class='cb-note'>" + NOTE[st.tab] + "</p>");
  }
  function line(e) {
    if (e.t === "erg") return ["Erg" + (e.sec ? ", " + Math.round(e.sec / 60) + " min" : ""), e.m && e.sec ? split(e.sec / e.m * 500) + ", " + num(e.m) + " m" : "Logged"];
    if (e.t === "gig") return ["Gig row", e.min ? e.min + " min" : "Rowed"];
    return ["Strength", e.top ? e.top + " kg " + (e.lift === "fs" ? "squat" : "deadlift") : "Logged"];
  }
  function detail() {
    var r = by[st.who], T = [["erg","--accent","Ergs"],["strength","--ink","Strength"],["gig","--done","Gig rows"]], svg = "", max = 1, W = [];
    for (var w = 7; w >= 0; w--) { var a = thisMon - w * 7 * DAY, x = {a:a, t:0}; T.forEach(function (t) { x[t[0]] = r.log.filter(function (e) { return e.t === t[0] && e.date >= a && e.date < a + 7 * DAY; }).length; x.t += x[t[0]]; }); max = Math.max(max, x.t); W.push(x); }
    W.forEach(function (x, i) {
      var y = 128, cx = 6 + i * 44, u = 108 / Math.max(6, max);
      T.forEach(function (t) { var h = x[t[0]] * u; if (h) { y -= h; svg += "<rect x='" + cx + "' y='" + y.toFixed(1) + "' width='32' height='" + (h - 1.5).toFixed(1) + "' style='fill:var(" + t[1] + ")'/>"; } });
      svg += "<text x='" + (cx + 16) + "' y='" + (y - 5).toFixed(1) + "' text-anchor='middle'>" + x.t + "</text><text x='" + (cx + 16) + "' y='146' text-anchor='middle'>" + dt(x.a) + "</text>";
    });
    var rec = r.log.slice(-12).reverse();
    el.innerHTML = "<button type='button' class='cb-btn' data-back='1'>Back to everyone</button><h2 class='cb-h'>" + esc(r.name) + "</h2><p class='cb-sub'>" + esc(label(r.crew)) + ". 30-minute test split: <b>" + (r.test ? split(r.test) : "not set") + "</b></p>" +
      "<h3 class='cb-h3'>Sessions by week</h3><p class='cb-key'>" + T.map(function (t) { return "<span><i style='background:var(" + t[1] + ")'></i>" + t[2] + "</span>"; }).join("") + "</p><svg class='cb-chart' viewBox='0 0 356 152' role='img' aria-label='Sessions in each of the last 8 weeks'>" + svg + "</svg>" +
      "<h3 class='cb-h3'>Recent sessions</h3>" + (rec.length ? "<ul class='cb-log'>" + rec.map(function (e) { var l = line(e); return "<li><span class='d'>" + dt(e.date) + "</span><span>" + l[0] + "</span><span class='r'>" + l[1] + "</span></li>"; }).join("") + "</ul>" : "<p class='cb-sub'>Nothing logged yet.</p>") +
      (o.coach ? "<h3 class='cb-h3'>Manage</h3><div class='cb-filters'><label>Crew<select data-f='move'>" + C.crews.map(function (c) { return opt(c, label(c), r.crew); }).join("") + "</select></label></div>" +
        (st.ask ? "<p class='cb-sub'>Remove " + esc(r.name) + " and their shared sessions? The log on their phone isn’t affected.</p><button type='button' class='cb-btn cb-low' data-rm='yes'>Remove</button> <button type='button' class='cb-btn' data-rm='no'>Keep</button>" : "<button type='button' class='cb-btn' data-rm='ask'>Remove rower</button>") + "<p class='cb-sub cb-low' role='alert'>" + esc(st.err) + "</p>" : "");
  }
  function draw() { st.who == null ? list() : detail(); }
  el.onclick = function (ev) {
    var b = ev.target.closest("button"); if (!b) return; var d = b.dataset, f = null;
    if (d.t) { st.tab = d.t; st.sort = null; st.dir = -1; f = "[data-t='" + d.t + "']"; }
    else if (d.s) { if (st.sort === d.s) st.dir *= -1; else { st.sort = d.s; st.dir = d.s === "avg" ? 1 : -1; } f = "[data-s='" + d.s + "']"; }
    else if (d.w) { st.who = d.w; st.ask = false; st.err = ""; f = "[data-back]"; window.scrollTo(0, 0); }
    else if (d.back) { f = "[data-w='" + st.who + "']"; st.who = null; }
    else if (d.rm === "yes") { b.disabled = true; o.remove(+st.who).then(function () { delete by[st.who]; all = all.filter(function (r) { return String(r.id) !== st.who; }); st.who = null; draw(); }, function (e) { st.err = CatchSync.explain(e); draw(); }); return; }
    else if (d.rm) { st.ask = d.rm === "ask"; }
    else return;
    draw(); if (f) { var n = el.querySelector(f); if (n) n.focus({preventScroll:!d.back}); }
  };
  el.onchange = function (ev) {
    var f = ev.target.dataset.f, v = ev.target.value; if (!f) return;
    if (f === "move") { st.err = ""; o.move(+st.who, v).then(function () { by[st.who].crew = v; draw(); }, function (e) { st.err = CatchSync.explain(e); draw(); }); return; }
    st[f] = f === "period" ? +v : v; draw(); el.querySelector("[data-f='" + f + "']").focus();
  };
  draw();
}
window.CatchBoard = {mount:mount, label:label, esc:esc};
})();
