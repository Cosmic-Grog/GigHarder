/* Catch sync: shares a short summary of each session. Notes, heart rate and effort never leave the phone. */
(function () {
"use strict";
var C = window.CATCH_CONFIG || {}, KEY = "catch-sync-v1", S = {me:null, sent:{}, skip:false}, busy = false, again = null, timer = null, listeners = [];
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
function keep() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function on() { return /^https?:\/\//.test(C.url || "") && !/^PASTE/.test(C.key || "PASTE"); }
function rpc(name, args) {
  var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 15000);
  return fetch(C.url.replace(/\/+$/, "") + "/rest/v1/rpc/" + name, {method:"POST", signal:ctl.signal,
    headers:{"content-type":"application/json", apikey:C.key}, body:JSON.stringify(args)}).then(function (r) {
    return r.text().then(function (x) {
      var b = null; try { b = x ? JSON.parse(x) : null; } catch (e) {}
      if (!r.ok) throw {code:(b && b.message) || "http_" + r.status};
      return b;
    });
  }, function () { throw {code:"offline"}; }).finally(function () { clearTimeout(t); });
}
var MSG = {bad_code:"That code isn’t right. Check it with your captain.", name_taken:"Someone with that name is already in this crew. If that’s you, use your phone-switch code or ask the coach to remove the old entry.",
  offline:"Can’t connect right now. Check your signal and try again.", unknown_rower:"That code isn’t linked to a rower.", full:"Sign-ups are full. Ask your captain."};
function explain(e) { return MSG[e && e.code] || "That didn’t work. Try again in a minute."; }
var status = "";
function set(s) { status = s; listeners.forEach(function (f) { f(s); }); }
function push(rows, split) {
  if (!on() || !S.me) return Promise.resolve();
  if (busy) { again = [rows, split]; return Promise.resolve(); }
  var next = {}, out = [], gone = [];
  rows.forEach(function (r) { var j = JSON.stringify(r); next[r.id] = j; if (S.sent[r.id] !== j) out.push(r); });
  Object.keys(S.sent).forEach(function (id) { if (!next[id]) gone.push(id); });
  if (!out.length && !gone.length && S.me.split === split) { set("Shared"); return Promise.resolve(); }
  busy = true; set("Sharing…");
  var token = S.me.token;
  return rpc("catch_sync", {p_token:token, p_rows:out, p_gone:gone, p_split:split}).then(function (m) {
    if (!S.me || S.me.token !== token) return;
    S.sent = next; S.me = Object.assign({token:token}, m); keep(); set("Shared");
  }, function (e) {
    if (e.code === "unknown_rower") { S.me = null; S.sent = {}; keep(); set("removed"); }
    else set(e.code === "offline" ? "Waiting for signal" : "Not shared yet");
  }).then(function () { busy = false; if (again) { var a = again; again = null; return push(a[0], a[1]); } });
}
/* Picks up a crew change or removal made by the coach. */
function refresh() {
  if (!on() || !S.me) return Promise.resolve();
  var token = S.me.token;
  return rpc("catch_me", {p_token:token}).then(function (m) { if (S.me && S.me.token === token) { S.me = Object.assign({token:token}, m); keep(); } }, function (e) {
    if (e.code === "unknown_rower" && S.me && S.me.token === token) { S.me = null; S.sent = {}; S.skip = false; keep(); set("removed"); }
    throw e;
  });
}
window.CatchSync = {
  on:on, rpc:rpc, explain:explain,
  me:function () { return S.me; }, skipped:function () { return S.skip; }, skip:function () { S.skip = true; keep(); },
  status:function () { return status; }, listen:function (f) { listeners.push(f); },
  soon:function (get) { clearTimeout(timer); timer = setTimeout(function () { var g = get(); push(g.rows, g.split); }, 1200); },
  join:function (f) {
    return rpc("catch_join", {p_code:f.code, p_first:f.first, p_initial:f.initial, p_crew:f.crew, p_split:f.split}).then(function (r) {
      S.me = {token:r.token, id:r.id, first:f.first, initial:f.initial.toUpperCase(), crew:f.crew, split:f.split}; S.sent = {}; keep();
    });
  },
  relink:function (token) { token = token.trim(); return rpc("catch_me", {p_token:token}).then(function (m) { S.me = Object.assign({token:token}, m); S.sent = {}; keep(); return S.me; }); },
  leave:function () { return rpc("catch_leave", {p_token:S.me.token}).then(function () { S.me = null; S.sent = {}; S.skip = true; keep(); }); },
  refresh:refresh,
  crew:function () { var t = S.me.token; return refresh().then(function () { return rpc("catch_crew", {p_token:t}); }); }
};
})();
