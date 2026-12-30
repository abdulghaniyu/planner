'use strict';
/* the page and this file must come from the same release; a stale copy from a browser or GitHub cache is replaced once */
(function sameRelease() {
 var BUILD = '61';
 if (window.HTMLV === BUILD) { try { sessionStorage.removeItem('relFix'); } catch (e) {} return; }
 try { for (var i = 0; i < sessionStorage.length; i++) { if (/^firebase:pendingRedirect|^authRedirect$/.test(sessionStorage.key(i) || '')) return; } } catch (e) {}
 var tried = ''; try { tried = sessionStorage.getItem('relFix') || ''; } catch (e) {}
 if (tried === BUILD) return;
 try { sessionStorage.setItem('relFix', BUILD); } catch (e) {}
 var go = function () { location.reload(); };
 var jobs = [];
 try { if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) {}
 try { if (navigator.serviceWorker) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.update().catch(function () {}); })); })); } catch (e) {}
 Promise.all(jobs).then(go, go);
 throw new Error('Updating to the newest version');
})();
(() => {
(function steadyHTML() {
 const d = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); if (!d || !d.set) return;
 const last = new WeakMap();
 Object.defineProperty(Element.prototype, 'innerHTML', {configurable:true, enumerable:d.enumerable, get() { return d.get.call(this); }, set(v) {
  v = v == null ? '' : String(v);
  const l = last.get(this);
  if (v !== '' && l && l.v === v && l.out === d.get.call(this)) return;
  d.set.call(this, v);
  if (v.length < 200000) last.set(this, {v, out:d.get.call(this)}); else last.delete(this);
 }});
})();
(function steadyText() {
 const t = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
 if (t && t.set) Object.defineProperty(Node.prototype, 'textContent', {configurable:true, enumerable:t.enumerable, get() { return t.get.call(this); }, set(v) {
  v = v == null ? '' : String(v); const c = this.childNodes;
  if (this.nodeType === 1 && ((v === '' && c.length === 0) || (c.length === 1 && c[0].nodeType === 3 && c[0].data === v))) return;
  t.set.call(this, v);
 }});
 const h = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
 if (h && h.set) Object.defineProperty(HTMLElement.prototype, 'hidden', {configurable:true, enumerable:h.enumerable, get() { return h.get.call(this); }, set(v) { if (!!v === this.hasAttribute('hidden')) return; h.set.call(this, v); }});
})();
var FUNREADY = false;
/* =========================================================
   Daily Planner v2
   Plain JavaScript. Data lives in localStorage, and in Firebase
   when sync is set up in config.js.
   ========================================================= */

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return key(d); };
const todayKey = () => key(new Date());
const dayNum = () => { const d = fromKey(todayKey()); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60; };
const uid = () => Math.random().toString(36).slice(2, 10);
const fmtT = m => { m = Math.round(m); let h = Math.floor(m / 60) % 24, mm = m % 60; const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return h + (mm ? ':' + pad(mm) : '') + ' ' + ap; };
const dur = m => { m = Math.max(0, Math.round(m)); const h = Math.floor(m / 60), r = m % 60; return h ? (h + 'h' + (r ? ' ' + r + 'm' : '')) : r + 'm'; };
const toMin = v => { const [h, m] = String(v || '0:0').slice(0, 5).split(':').map(Number); return h * 60 + m; };
const toVal = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const httpsOnly = u => /^https:\/\//.test(u || '') ? u : '#';
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '...' : s; };
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const ago = iso => { const m = (Date.now() - new Date(iso)) / 6e4; return m < 60 ? Math.max(1, Math.round(m)) + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

/* ---------- constants ---------- */
const CATS = [['Research','#3b6fd8'],['Writing','#8a4fd1'],['Class','#1f8a70'],['Meeting','#c98a00'],['Personal','#e85a2e'],['Ibadah','#14535c'],['Break','#7d7b8c']];
const MOODS = [['Low','#6c7bd1'],['Meh','#9aa3b5'],['Okay','#e0b43c'],['Good','#4fb873'],['Great','#ff6a3d']];
const PRAYERS = ['Fajr','Dhuhr','Asr','Maghrib','Isha'];
const WC = {fajr:'#6c7bd1', morning:'#f2b84b', dhuhr:'#ff8a4c', asr:'#e0663a', maghrib:'#b4527a', isha:'#3b3f8f'};
const WINS = [
 {id:'fajr', name:'Fajr', from:'Fajr', to:'Sunrise', hint:'Quran, adhkar, deep work'},
 {id:'morning', name:'Morning', from:'Sunrise', to:'Dhuhr', hint:'Best hours for focused work'},
 {id:'dhuhr', name:'Dhuhr', from:'Dhuhr', to:'Asr', hint:'Classes, meetings, email'},
 {id:'asr', name:'Asr', from:'Asr', to:'Maghrib', hint:'Reading, errands'},
 {id:'maghrib', name:'Maghrib', from:'Maghrib', to:'Isha', hint:'Family, dinner'},
 {id:'isha', name:'Isha', from:'Isha', to:null, hint:'Review, rest'}];
const STATUS = [null, 'ontime', 'jamaah', 'late', 'missed'];
const RTYPES = [['application','Application','#3b6fd8','Ap'],['article','Article','#8a4fd1','Ar'],['grant','Grant','#1f8a70','Gr'],['abstract','Abstract','#e0663a','Ab'],['other','Other','#7d7b8c','Ot']];
const RSTAT = ['Idea','Drafting','Ready to submit','Submitted','Under review','Revise and resubmit','Accepted','Declined'];
const rStage = st => ['Accepted'].includes(st) ? 'done' : ['Declined'].includes(st) ? 'out' : ['Submitted','Under review'].includes(st) ? 'wait' : 'work';

const STATUS_TXT = {ontime:'on time', jamaah:'jamaah', late:'late', missed:'missed'};
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
const HADITH = [['bukhari','Sahih al-Bukhari',7500],['muslim','Sahih Muslim',7400],['abudawud','Sunan Abi Dawud',5200],['tirmidhi','Jami at-Tirmidhi',3900],['nasai',"Sunan an-Nasa'i",5700],['ibnmajah','Sunan Ibn Majah',4300],['malik','Muwatta Malik',1800],['nawawi','40 Hadith of Imam Nawawi',42],['qudsi','40 Hadith Qudsi',40]];
const SERIES = [
 {id:'menk', title:'Lessons from the Stories of the Prophets', by:'Mufti Ismail Menk', eps:29,
  links:n=>[['Watch on YouTube','https://www.youtube.com/results?search_query='+encodeURIComponent('Mufti Menk Stories of the Prophets episode '+n)],['All episodes','https://theclearevidence.org/aspects-of-life/quran/video-series-lessons-from-the-stories-of-the-prophets-as-in-the-noble-quraan-all-episodes-dr-mufti-ismail-menk-english/']]},
 {id:'qadhi', title:'Seerah of Prophet Muhammad', by:'Dr. Yasir Qadhi', eps:104,
  links:n=>[['Watch on YouTube','https://www.youtube.com/results?search_query='+encodeURIComponent('Yasir Qadhi Seerah part '+n)],['Podcast','https://podcasts.apple.com/podcast/id1504509247']]}];
const EVENTS = [['Ramadan begins',1,9],['Eid al-Fitr',1,10],['Day of Arafah',9,12],['Eid al-Adha',10,12],['Islamic New Year',1,1],['Ashura',10,1]];
const TASBIH = [['سُبْحَانَ ٱللَّٰهِ','SubhanAllah',33],['ٱلْحَمْدُ لِلَّٰهِ','Alhamdulillah',33],['ٱللَّٰهُ أَكْبَرُ','Allahu Akbar',34]];
const DEF = {habits:[{id:'h1',name:'Read Quran'},{id:'h2',name:'Morning adhkar'},{id:'h3',name:'Read 20 pages'},{id:'h4',name:'Move 30 minutes'}],
 wake:5, sleep:23, city:'Ann Arbor', state:'MI', country:'US', method:2, school:0, reciter:'matrood', nasaKey:'',
 subjects:['islam','science','astronomy','history','fantasy'], series:{menk:0, qadhi:0}, list:[], research:[], gClientId:'', reviews:{}};

/* ---------- state ---------- */
let S = {days:{}, settings:structuredClone(DEF)};
let sel = todayKey(), editH = false, editB = null, undo = null, editR = null, rFil = 'all';
const blank = () => ({tasks:[], blocks:[], habits:{}, salah:{}, mood:null, notes:'', good:['','',''], focus:0, tasbih:0, tb:0, closed:false});
const day = k => S.days[k] || (S.days[k] = blank());
const stat = (D, n) => { const v = D && D.salah ? D.salah[n] : null; return v === true ? 'ontime' : v || null; };
const LS = 'dailyplanner.v1';
function saveLocal() { if (typeof WIPING !== 'undefined' && WIPING) return; try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
function loadLocal() { try { const v = JSON.parse(localStorage.getItem(LS)); if (v && v.days) { S.days = v.days; S.settings = {...structuredClone(DEF), ...v.settings}; } } catch (e) {} }
const cget = k => { try { return JSON.parse(localStorage.getItem('c:' + k)); } catch (e) { return null; } };
const cset = (k, v) => { try { localStorage.setItem('c:' + k, JSON.stringify(v)); } catch (e) { try { Object.keys(localStorage).filter(x => x.startsWith('c:')).forEach(x => localStorage.removeItem(x)); } catch (x) {} } };
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

/* ---------- sync (optional Firebase) ---------- */
/* Firestore cannot store a list directly inside another list (a PDF highlight keeps its rectangles that way),
   and it rejects the whole save when it meets one. Such lists are wrapped as {_na:[...]} when saved and unwrapped when read. */
function fsEnc(v) {
 if (Array.isArray(v)) return v.map(e => Array.isArray(e) ? {_na:fsEnc(e)} : fsEnc(e));
 if (v && typeof v === 'object') { const o = {}; for (const k in v) { const x = v[k]; if (x !== undefined && typeof x !== 'function') o[k] = fsEnc(x); } return o; }
 return v;
}
function fsDec(v) {
 if (Array.isArray(v)) return v.map(fsDec);
 if (v && typeof v === 'object') { const ks = Object.keys(v); if (ks.length === 1 && ks[0] === '_na' && Array.isArray(v._na)) return fsDec(v._na); const o = {}; ks.forEach(k => { o[k] = fsDec(v[k]); }); return o; }
 return v;
}
const dirty = new Set(), inflight = new Set(); let SYNCERR = '', LASTSYNC = 0, saving = false, tmr = null, col = null, fuser = null, unsub = null, synced = false;
function pdSave() { try { localStorage.setItem('pdirty', JSON.stringify([...new Set([...dirty, ...(typeof inflight !== 'undefined' ? inflight : [])])])); } catch (e) {} }
function touch(id) { dirty.add(id); pdSave(); clearTimeout(tmr); tmr = setTimeout(flush, 700); saveLocal(); }
function docData(id) { return id === 'settings' ? {type:'settings', ...S.settings} : {type:'day', key:id.slice(1), ...day(id.slice(1))}; }
/* all changed days are written together in one batch, and stay protected from older cloud copies until the cloud confirms them */
function docPayload(id) {
 const full = JSON.parse(JSON.stringify(docData(id))), b = SBASE[id];
 if (!b) return [full, null];
 const loc = docObj(id) || {}, ch = [];
 new Set([...Object.keys(loc), ...Object.keys(b)]).forEach(k => { if (stableStr(loc[k]) !== stableStr(b[k])) ch.push(k); });
 if (!ch.length) return null;
 const out = {type:full.type}; if (full.key) out.key = full.key;
 ch.forEach(k => { out[k] = k in full ? full[k] : firebase.firestore.FieldValue.delete(); });
 return [out, ['type', ...(full.key ? ['key'] : []), ...ch]];
}
async function flush() {
 saveLocal();
 if (!col || !synced) return;
 if (saving) { clearTimeout(tmr); tmr = setTimeout(flush, 400); return; }
 const ids = [...dirty]; if (!ids.length) return;
 saving = true; dirty.clear(); ids.forEach(id => inflight.add(id)); pdSave();
 try {
  const fs = firebase.firestore(), sent = {};
  for (let i = 0; i < ids.length; i += 400) {
   const part = ids.slice(i, i + 400).map(id => [id, docPayload(id)]).filter(p => p[1]);
   part.forEach(([id]) => { sent[id] = jclone(docObj(id)); });
   if (fs.batch) { const bt = fs.batch(); part.forEach(([id, p]) => p[1] ? bt.set(col.doc(id), p[0], {mergeFields:p[1]}) : bt.set(col.doc(id), p[0])); if (part.length) await bt.commit(); }
   else for (const [id, p] of part) await (p[1] ? col.doc(id).set(p[0], {mergeFields:p[1]}) : col.doc(id).set(p[0]));
  }
  Object.keys(sent).forEach(id => { if (sent[id]) SBASE[id] = sent[id]; }); baseSave();
  SYNCERR = ''; LASTSYNC = Date.now();
 } catch (e) {
  const fs = firebase.firestore(), bad = [];
  for (const id of ids) { try { const p = docPayload(id); if (p) { const snapL = jclone(docObj(id)); await (p[1] ? col.doc(id).set(p[0], {mergeFields:p[1]}) : col.doc(id).set(p[0])); if (snapL) { SBASE[id] = snapL; baseSave(); } } } catch (x) { bad.push([id, x]); } }
  bad.forEach(([id]) => dirty.add(id));
  if (bad.length) { const x = bad[0][1]; SYNCERR = (x && (x.code || x.message)) || 'error'; syncUI(bad.length === ids.length ? 'Could not save to your account, retrying (' + SYNCERR + ')' : 'Most changes saved; ' + bad.length + ' part' + (bad.length > 1 ? 's' : '') + ' could not be saved (' + SYNCERR + ')', 'warn'); setTimeout(flush, 8000); }
  else { SYNCERR = ''; LASTSYNC = Date.now(); syncUI(); }
 }
 finally { ids.forEach(id => inflight.delete(id)); saving = false; pdSave(); if (dirty.size) { clearTimeout(tmr); tmr = setTimeout(flush, 300); } }
}
const guarded = id => dirty.has(id) || inflight.has(id);
/* Merging, so an empty or default copy never replaces real data. Lists of items with ids are joined by id. */
const isEmptyish = (v, d) => v == null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length) || (d !== undefined && stableStr(v) === stableStr(d));
function mergeById(a, b) {
 const keyed = arr => Array.isArray(arr) && arr.length && arr.every(x => x && typeof x === 'object' && x.id != null);
 if (!keyed(a) || !keyed(b)) return b;
 const m = new Map(a.map(x => [String(x.id), x])); b.forEach(x => m.set(String(x.id), x)); return [...m.values()];
}
function smartMerge(base, over, def) {
 const out = {...(base || {})};
 Object.keys(over || {}).forEach(k => { const v = over[k], d = def ? def[k] : undefined; if (isEmptyish(v, d) && !isEmptyish(out[k], d)) return; out[k] = Array.isArray(v) && Array.isArray(out[k]) ? mergeById(out[k], v) : v; });
 return out;
}
/* Sync base: the last copy of each document known to be in the cloud. Saves send only the fields that changed since then,
   and a change that arrives while this device also has unsaved changes is merged three ways (base, this device, cloud). */
var SBASE = {};
const baseKey = () => fuser ? 'pbase:' + fuser.uid : '';
function baseLoad() { try { SBASE = JSON.parse(localStorage.getItem(baseKey()) || '{}') || {}; } catch (e) { SBASE = {}; } }
let baseT = 0;
function baseSave() { clearTimeout(baseT); baseT = setTimeout(() => { const k = baseKey(); if (!k) return; try { const cut = addDays(todayKey(), -120); Object.keys(SBASE).forEach(id => { if (id[0] === 'd' && id.slice(1) < cut) delete SBASE[id]; }); localStorage.setItem(k, JSON.stringify(SBASE)); } catch (e) {} }, 400); }
const docObj = id => id === 'settings' ? S.settings : S.days[id.slice(1)];
const jclone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const isPlain = v => v && typeof v === 'object' && !Array.isArray(v);
const keyedArr = a => Array.isArray(a) && a.every(x => isPlain(x) && x.id != null);
function merge3(b, l, c) {
 const sl = stableStr(l), sc = stableStr(c);
 if (sl === sc) return l;
 if (b === undefined) { if (l === undefined) return c; if (c === undefined) return l; if (Array.isArray(l) && Array.isArray(c)) return mergeById(c, l); if (isPlain(l) && isPlain(c)) return smartMerge(c, l); return l; }
 const sb = stableStr(b);
 if (sl === sb) return c;
 if (sc === sb) return l;
 if (Array.isArray(l) && Array.isArray(c) && keyedArr(l) && keyedArr(c)) {
  const bm = new Map((keyedArr(b) ? b : []).map(x => [String(x.id), x])), lm = new Map(l.map(x => [String(x.id), x])), cm = new Map(c.map(x => [String(x.id), x])), out = [];
  c.forEach(x => { const id = String(x.id); if (lm.has(id)) out.push(merge3(bm.get(id), lm.get(id), x)); else if (!(bm.has(id) && stableStr(bm.get(id)) === stableStr(x))) out.push(x); });
  l.forEach((x, i) => { const id = String(x.id); if (cm.has(id)) return; if (bm.has(id) && stableStr(bm.get(id)) === stableStr(x)) return; out.splice(Math.min(i, out.length), 0, x); });
  return out;
 }
 if (Array.isArray(l) && Array.isArray(c) && l.every(x => typeof x !== 'object' && x != null) && c.every(x => typeof x !== 'object' && x != null) && new Set(l).size === l.length && new Set(c).size === c.length) {
  const bs = new Set(Array.isArray(b) ? b : []), ls = new Set(l), cs = new Set(c);
  return [...l.filter(x => cs.has(x) || !bs.has(x)), ...c.filter(x => !ls.has(x) && !bs.has(x))];
 }
 if (isPlain(l) && isPlain(c)) { const bo = isPlain(b) ? b : {}, out = {}; new Set([...Object.keys(l), ...Object.keys(c)]).forEach(k => { const v = merge3(bo[k], l[k], c[k]); if (v !== undefined) out[k] = v; }); return out; }
 return l;
}
function stableStr(o) { return JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => (r[x] = v[x], r), {}) : v); }
function applySnap(snap) {
 let changed = false;
 snap.docs.forEach(ds => {
  const v = {...fsDec(ds.data())};
  if (ds.metadata && ds.metadata.hasPendingWrites) return;
  let id, nv;
  if (v.type === 'settings') { delete v.type; id = 'settings'; nv = {...structuredClone(DEF), ...v}; }
  else if (v.type === 'day' && v.key) { id = 'd' + v.key; delete v.type; delete v.key; nv = {...blank(), ...v}; }
  else return;
  const cur = docObj(id), b = SBASE[id];
  SBASE[id] = jclone(nv); baseSave();
  if (guarded(id)) { if (!b || !cur) return; const m = merge3(b, cur, nv); if (stableStr(m) !== stableStr(cur)) { if (id === 'settings') S.settings = m; else S.days[id.slice(1)] = m; changed = true; } if (stableStr(m) !== stableStr(nv)) dirty.add(id); return; }
  if (stableStr(nv) !== stableStr(cur)) { if (id === 'settings') S.settings = nv; else S.days[id.slice(1)] = nv; changed = true; }
 });
 return changed;
}
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
async function initSync() {
 const cfg = window.FIREBASE_CONFIG;
 if (!cfg || !cfg.apiKey) { authReady = true; syncUI(); return; }
 try {
  const V = '10.12.2';
  await loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-app-compat.js`);
  await Promise.all(['auth','firestore'].map(m => loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}-compat.js`)));
  firebase.initializeApp(cfg);
  const fs = firebase.firestore();
  try { await fs.enablePersistence({synchronizeTabs:true}); } catch (e) {}
  firebase.auth().getRedirectResult().then(r => { try { sessionStorage.removeItem('authRedirect'); } catch (x) {} if (r && saveGTok(r.credential)) toast('Google Calendar connected'); }).catch(async e => { try { sessionStorage.removeItem('authRedirect'); } catch (x) {} if (AUTH_SOFT.test((e && e.code) || '')) { await authReset(); toast('Sign-in was interrupted. Tap Sign in once more.'); } else toast(authMsg(e)); });
  try { await firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL); } catch (e) {}
  firebase.auth().onAuthStateChanged(u => {
   if (WIPING) return; authReady = true;
   fuser = u; if (unsub) { unsub(); unsub = null; } col = null; synced = false;
   if (u) startSync(u, fs);
   syncUI();
  });
 } catch (e) { authReady = true; syncUI('Sync could not load. Saving on this device.', 'warn'); }
}
function startSync(u, fs) {
 col = fs.collection('users').doc(u.uid).collection('docs'); baseLoad();
 syncUI('Syncing', '');
 unsub = col.onSnapshot({includeMetadataChanges:true}, snap => {
  if (!synced) {
   if (snap.metadata.fromCache) return;
   const had = new Set(); snap.docs.forEach(d => { const v = fsDec(d.data()); had.add(v.type === 'settings' ? 'settings' : 'd' + v.key); });
   const local = {days:S.days, settings:S.settings}, cloud = {days:{}, settings:null}, hadBase = {...SBASE};
   snap.docs.forEach(d => { const v = {...fsDec(d.data())}; if (v.type === 'settings') { delete v.type; cloud.settings = v; } else if (v.type === 'day' && v.key) { const k = v.key; delete v.type; delete v.key; cloud.days[k] = v; } });
   applySnap(snap);
   if (cloud.settings) {
    if (guarded('settings')) { if (!hadBase.settings) { S.settings = {...structuredClone(DEF), ...smartMerge(cloud.settings, local.settings, DEF)}; dirty.add('settings'); } }
    else { const rescue = {}; Object.keys(local.settings || {}).forEach(k => { const lv = local.settings[k]; if (lv && typeof lv === 'object' && isEmptyish(cloud.settings[k], DEF[k]) && !isEmptyish(lv, DEF[k])) rescue[k] = lv; }); if (Object.keys(rescue).length) { S.settings = {...S.settings, ...rescue}; dirty.add('settings'); console.info('kept local copies of', Object.keys(rescue)); } }
   }
   Object.keys(cloud.days).forEach(k => { if (guarded('d' + k) && local.days[k] && !hadBase['d' + k]) { S.days[k] = {...blank(), ...smartMerge(cloud.days[k], local.days[k], blank())}; dirty.add('d' + k); } });
   Object.keys(local.days).forEach(k => { if (!had.has('d' + k) && JSON.stringify(local.days[k]) !== JSON.stringify(blank())) { S.days[k] = local.days[k]; dirty.add('d' + k); } });
   if (!had.has('settings')) { S.settings = local.settings; dirty.add('settings'); }
   try { const un = JSON.parse(localStorage.getItem('planner.unsent') || 'null'); if (un && un.uid === u.uid && un.docs) { Object.entries(un.docs).forEach(([id, v]) => { const o = {...fsDec(v)}; delete o.type; if (id === 'settings') S.settings = {...structuredClone(DEF), ...smartMerge(S.settings, o, DEF)}; else if (id[0] === 'd') { delete o.key; const k = id.slice(1); S.days[k] = {...blank(), ...smartMerge(S.days[k], o, blank())}; } dirty.add(id); }); localStorage.removeItem('planner.unsent'); pdSave(); setTimeout(() => toast('Changes kept from your last sign-out were sent to your account'), 1500); } } catch (x) {}
   synced = true; saveLocal(); try { renderAll(); } catch (e) { console.error('render after sign-in', e); } syncUI(); flush(); return;
  }
  let ch = false; try { ch = applySnap(snap); } catch (e) { console.error('sync apply', e); }
  if (ch) { saveLocal(); try { renderAll(); } catch (e) { console.error('render after sync', e); } }
 }, e => syncUI('Sync error: ' + (e.code || e.message), 'warn'));
}
/* Sign out removes everything this app keeps on the device. Every step has a time
   limit, and local data is cleared before the slower steps, so nothing can hang it. */
let WIPING = false, authReady = false, UNSENT = {};
const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]);
function ask2(msg, yes, no) {
 return new Promise(res => {
  const d = document.createElement('div'); d.className = 'modal';
  d.innerHTML = `<div class="mbox" role="dialog" aria-modal="true"><p>${msg}</p><div class="row"><button class="btn" data-v="0">${no}</button><button class="btn p" data-v="1">${yes}</button></div></div>`;
  d.addEventListener('click', ev => { const b = ev.target.closest('button[data-v]'); if (!b) return; d.remove(); res(b.dataset.v === '1'); });
  document.body.appendChild(d);
 });
}
async function signOutClean(btn) {
 if (WIPING) return;
 if (btn) { btn.disabled = true; btn.textContent = 'Saving your changes'; }
 const fs = firebase.firestore();
 let ok = false;
 try {
  clearTimeout(tmr);
  await Promise.race([(async () => { for (let i = 0; i < 3; i++) { while (saving) await new Promise(r => setTimeout(r, 150)); await flush(); } while (saving) await new Promise(r => setTimeout(r, 150)); await fs.waitForPendingWrites(); ok = !dirty.size; })(), new Promise(r => setTimeout(r, 8000))]);
 } catch (x) { ok = false; }
 const unsentIds = [...new Set([...dirty, ...inflight])], unsentUid = fuser && fuser.uid;
 if (!ok && !(await ask2('Some recent changes have not reached your account yet, usually because the internet is slow or off. They stay on this device and are sent to your account the next time you sign in here. Sign out now?', 'Sign out', 'Stay signed in'))) {
  if (btn) { btn.disabled = false; btn.textContent = 'Sign out'; } return;
 }
 WIPING = true;
 const cover = document.createElement('div'); cover.className = 'modal'; cover.innerHTML = '<div class="mbox"><p><b>Signing out</b></p><p class="note">Clearing your planner from this device.</p></div>'; document.body.appendChild(cover);
 try { const t = calToken(); if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t, () => {}); } catch (x) {}
 try { if (unsub) { unsub(); unsub = null; } } catch (x) {}
 col = null; synced = false;
 UNSENT = {}; if (!ok) unsentIds.forEach(id => { try { UNSENT[id] = JSON.parse(JSON.stringify(docData(id))); } catch (x) {} });
 dirty.clear();
 try { localStorage.clear(); sessionStorage.clear(); } catch (x) {}
 S = {days:{}, settings:structuredClone(DEF)};
 await within(firebase.auth().signOut(), 4000);
 await within(fs.terminate().then(() => fs.clearPersistence()), 4000);
 await within(new Promise(res => { const r = indexedDB.deleteDatabase('planner-sec'); r.onsuccess = r.onerror = r.onblocked = res; }), 2000);
  try { if (IDB.db) (await IDB.db).close(); } catch (x) {}
  await within(new Promise(res => { const r = indexedDB.deleteDatabase('plannerBooks'); r.onsuccess = r.onerror = r.onblocked = res; }), 2000);
 try { localStorage.clear(); } catch (x) {}
 try { if (!ok && unsentUid && unsentIds.length) localStorage.setItem('planner.unsent', JSON.stringify({uid:unsentUid, at:Date.now(), docs:UNSENT})); } catch (x) {}
 location.replace(location.pathname + '#today'); setTimeout(() => location.reload(), 50);
}
/* sign-in that recovers by itself: a sign-in left half-finished by an update (or an old saved session) is cleared and tried once more */
const AUTH_SOFT = /internal-error|user-token-expired|invalid-user-token|missing-initial-state|web-storage-unsupported|argument-error|invalid-auth-event|redirect-cancelled-by-user|null-user|timeout/;
async function authReset() { try { await firebase.auth().signOut(); } catch (e) {} try { Object.keys(sessionStorage).filter(k => /^firebase:/.test(k)).forEach(k => sessionStorage.removeItem(k)); } catch (e) {} }
async function gAuth(p) {
 const A = firebase.auth();
 for (let i = 0; i < 2; i++) {
  try { const r = await A.signInWithPopup(p); try { sessionStorage.removeItem('authRedirect'); } catch (e) {} return r; }
  catch (x) {
   const c = (x && x.code) || '';
   if (/popup-closed|cancelled-popup-request|user-cancelled/.test(c)) return null;
   if (/popup-blocked|operation-not-supported/.test(c)) { try { sessionStorage.setItem('authRedirect', '1'); } catch (e) {} await A.signInWithRedirect(p); return null; }
   if (i === 0 && (AUTH_SOFT.test(c) || (!c && x))) { await authReset(); continue; }
   throw x;
  }
 }
 return null;
}
async function emAuth(signIn, em, pw) {
 const A = firebase.auth();
 for (let i = 0; i < 2; i++) {
  try { return signIn ? await A.signInWithEmailAndPassword(em, pw) : await A.createUserWithEmailAndPassword(em, pw); }
  catch (x) { if (i === 0 && AUTH_SOFT.test((x && x.code) || '')) { await authReset(); continue; } throw x; }
 }
}
function authMsg(e) {
 const c = e && e.code || '';
 if (/wrong-password|invalid-credential|user-not-found/.test(c)) return 'Email or password is not right.';
 if (/email-already-in-use/.test(c)) return 'That email already has an account. Use Sign in.';
 if (/weak-password/.test(c)) return 'Use a password of at least 6 characters.';
 if (/unauthorized-domain/.test(c)) return 'Add this website to Authorized domains in Firebase (see README).';
 if (/popup-closed/.test(c)) return 'Sign-in window closed.';
 if (/network-request-failed/.test(c)) return 'Could not reach Google. Check your internet connection and try again.';
 if (/too-many-requests/.test(c)) return 'Too many tries. Wait a minute, then sign in again.';
 if (/user-disabled/.test(c)) return 'This account has been turned off.';
 return 'Sign-in did not finish (' + (c || e.message || 'unknown') + '). Tap Sign in again; the app has reset the old sign-in.';
}
function syncUI(msg, cls) {
 const on = !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.firebase);
 const hasCfg = !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey);
 $('#syncOff').hidden = hasCfg; $('#syncIn').hidden = !on || !authReady || !!fuser; $('#syncOut').hidden = !fuser; $('#outNote').hidden = !fuser;
 if (fuser) $('#who').textContent = 'Signed in as ' + (fuser.email || 'Google account');
 let text, c;
 if (msg) { text = msg; c = cls; }
 else if (hasCfg && !authReady) { text = 'Checking sign-in'; c = ''; }
 else if (!on) { text = 'Saved on this device only'; c = 'warn'; }
 else if (!fuser) { text = 'Sync ready. Sign in to turn it on.'; c = 'warn'; }
 else if (!synced) { text = 'Syncing'; c = ''; }
 else { text = 'Synced across your devices'; c = 'ok'; }
 const el = $('#syncState'); el.className = 'sync ' + (c || ''); el.querySelector('span').textContent = text;
 $('#st').textContent = hasCfg && !authReady ? 'Checking' : fuser && synced ? 'Synced' : on && fuser ? 'Syncing' : 'This device';
}

/* ---------- routing ---------- */
const PAGES = ['today','deen','library','explore','studies','circles','money','people','review','ask','settings'];
let page = 'today';
function route() {
 let p = location.hash.slice(1); if (p === 'discover') p = 'explore'; if (!PAGES.includes(p)) p = 'today';
 page = p;
 PAGES.forEach(x => $('#p-' + x).classList.toggle('on', x === p));
 $$('.nav a').forEach(a => { const on = a.dataset.p === (p === 'people' ? 'circles' : p); a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
 window.scrollTo(0, 0); showToast(false);
 if (p === 'today') renderToday();
 requestAnimationFrame(dockPlace);
 if (p === 'deen') loadDeen();
 if (p === 'explore') { openTab(tab); stars.start(); } else stars.stop();
 if (p === 'settings') renderSettings();
 if (typeof NEWREADY !== 'undefined' && NEWREADY) { closeSheet(); $('.navmore').classList.toggle('on', SIDEP.includes(p)); if (p === 'library') renderLibrary(); if (p === 'money') renderMoney(); if (p === 'people') renderPeople(); if (p === 'settings') $('#sName').value = S.settings.name || ''; if (p === 'circles' && typeof V27 !== 'undefined' && V27) renderCircles(); if (p === 'studies' && typeof V28 !== 'undefined' && V28) renderStudies(); }
 if (p === 'review') renderReview();
 document.body.classList.toggle('page-ask', p === 'ask');
 if (p === 'ask') { aiClose(); $('#askHome').appendChild($('#aiChat')); aiLoadChat(); aiRender(); }
 else if (!document.body.classList.contains('ai-open') && $('#aiChat').parentElement && $('#aiChat').parentElement.id !== 'aiPanel') $('#aiPanel').appendChild($('#aiChat'));
}
addEventListener('hashchange', route);

/* ---------- prayer helpers ---------- */
let PT = null;
const ptMin = n => PT && PT.t[n] ? toMin(PT.t[n]) : null;
function winRange(w) { const a = ptMin(w.from), b = w.to ? ptMin(w.to) : 1440; return a == null ? null : [a, b]; }
function currentWin() {
 if (!PT) return null; const m = nowMin();
 if (m < ptMin('Fajr')) return 'isha';
 for (const w of WINS) { const r = winRange(w); if (r && m >= r[0] && m < r[1]) return w.id; }
 return 'isha';
}
function nextPrayer() {
 if (!PT) return null;
 const m = nowMin();
 for (const n of PRAYERS) { const t = ptMin(n); if (t != null && t > m) return {n, t, in:t - m}; }
 const f = ptMin('Fajr'); return {n:'Fajr', t:f, in:f + 1440 - m, tomorrow:true};
}
const winOfPrayer = p => ({fajr:'fajr', sunrise:'morning', dhuhr:'dhuhr', zuhr:'dhuhr', asr:'asr', maghrib:'maghrib', isha:'isha'})[p];
const winBefore = p => ({fajr:'isha', sunrise:'fajr', dhuhr:'morning', zuhr:'morning', asr:'dhuhr', maghrib:'asr', isha:'maghrib'})[p];

/* ---------- smart quick add ---------- */
function guessCat(t) {
 const s = t.toLowerCase();
 if (/\b(class|lecture|seminar|course|n\d{3}|sw\d{3})\b/.test(s)) return 'Class';
 if (/\b(meet|meeting|call|zoom|committee|advisor|office hours)\b/.test(s)) return 'Meeting';
 if (/\b(write|writing|draft|edit|manuscript|chapter|abstract)\b/.test(s)) return 'Writing';
 if (/\b(quran|dhikr|adhkar|salah|prayer|jumu|halaqa|tafsir|dua)\b/.test(s)) return 'Ibadah';
 if (/\b(gym|run|walk|workout|cook|shop|family|groceries)\b/.test(s)) return 'Personal';
 if (/\b(break|nap|rest|lunch|dinner)\b/.test(s)) return 'Break';
 return 'Research';
}
function parseTime(h, m, ap, fallbackAp) {
 h = +h; m = +(m || 0); ap = (ap || fallbackAp || '').toLowerCase();
 if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
 if (!ap && h >= 1 && h <= 6) h += 12;
 return h * 60 + m;
}
/* ---------- tasks with a date and time ---------- */
const TDUR = 30;
const WSTART = {fajr:['Fajr', 330], morning:['Sunrise', 480], dhuhr:['Dhuhr', 750], asr:['Asr', 930], maghrib:['Maghrib', 1050], isha:['Isha', 1170]};
const winStart = w => { const x = WSTART[w]; if (!x) return 0; const m = ptMin(x[0]); return (m != null ? m : x[1]) + (w === 'morning' ? 30 : 15); };
function busyOn(k, skip) {
 const D = day(k), B = [];
 D.blocks.forEach(x => B.push([x.s, x.e]));
 (GCAL.ev[k] || []).forEach(e => { if (!e.allDay) B.push([e.s, e.e]); });
 D.tasks.forEach(t => { if (t.id !== skip && t.at != null && !t.done) B.push([t.at, t.at + (t.dur || TDUR)]); });
 if (PT) PRAYERS.forEach(n => { const m = ptMin(n); if (m != null) B.push([m, m + 15]); });
 return B.sort((p, q) => p[0] - q[0]);
}
/* first free slot of `dur` minutes on day k, from `from` on, avoiding blocks, events, other tasks and prayer times */
function findSlot(k, dur, from, skip) {
 const {wake, sleep} = S.settings, end = sleep * 60;
 let s = Math.max(wake * 60, from || 0);
 if (k === todayKey()) s = Math.max(s, Math.ceil((nowMin() + 5) / 15) * 15);
 s = Math.ceil(s / 5) * 5;
 for (const [x, y] of busyOn(k, skip)) { if (y <= s) continue; if (x >= s + dur) break; s = Math.ceil(y / 5) * 5; }
 if (s + dur <= end) return s;
 return Math.max(wake * 60, Math.min(end - dur, Math.max(0, from || 0)));
}
function newTask(k, text, o) {
 o = o || {}; const dur = o.dur || TDUR;
 const at = o.at != null ? o.at : findSlot(k, dur, o.win ? winStart(o.win) : 0);
 const t = {id:uid(), text, done:false, top:!!o.top, win:o.win || null, at, dur};
 day(k).tasks.push(t); gPush(t, k); return t;
}
const tTime = t => t.at == null ? 'Set time' : fmtT(t.at) + ' · ' + dur(t.dur || TDUR);
/* move one task to another day, keeping its time if that time is free there */
function moveTask(fromK, id, toK, at) {
 const F = day(fromK), i = F.tasks.findIndex(t => t.id === id); if (i < 0 || fromK === toK) return null;
 const t = F.tasks.splice(i, 1)[0], d = t.dur || TDUR;
 if (at == null) at = t.at != null ? findSlot(toK, d, t.at, t.id) : findSlot(toK, d, t.win ? winStart(t.win) : 0, t.id);
 Object.assign(t, {at, dur:d, done:false, top:t.top && day(toK).tasks.filter(x => x.top).length < 3, roll:toK > fromK ? (t.roll || 0) + 1 : t.roll || 0});
 day(toK).tasks.push(t); touch('d' + fromK); touch('d' + toK); gPush(t, toK); return t;
}
/* every open task on today or later gets a time, the first time it is shown */
function ensureTimes(k) {
 if (k < todayKey()) return;
 const D = day(k); let ch = false;
 [...D.tasks].sort((p, q) => (q.top ? 1 : 0) - (p.top ? 1 : 0)).forEach(t => { if (t.at == null && !t.done) { t.dur = t.dur || TDUR; t.at = findSlot(k, t.dur, t.win ? winStart(t.win) : 0, t.id); gPush(t, k); ch = true; } });
 if (ch) touch('d' + k);
}
const WDAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
function parseQuick(txt) {
 let t = ' ' + txt + ' ';
 const out = {top:false, win:null, day:sel, block:null, chips:[]};
 if (/(^|\s)!(\s|$)|\bpriority\b|\burgent\b/i.test(t)) { out.top = true; t = t.replace(/(^|\s)!(?=\s|$)|\bpriority\b|\burgent\b/ig, ' '); }
 if (/\b(tomorrow|tmrw|tom)\b/i.test(t)) { out.day = addDays(todayKey(), 1); t = t.replace(/\b(tomorrow|tmrw|tom)\b/i, ' '); }
 else if (/\btoday\b/i.test(t)) { out.day = todayKey(); t = t.replace(/\btoday\b/i, ' '); }
 else { let m2;
  if ((m2 = t.match(/\bin\s+(\d{1,2})\s+days?\b/i))) { out.day = addDays(todayKey(), +m2[1]); t = t.replace(m2[0], ' '); }
  else if ((m2 = t.match(/\bnext\s+week\b/i))) { const d = fromKey(todayKey()).getDay(); out.day = addDays(todayKey(), ((8 - d) % 7) || 7); t = t.replace(m2[0], ' '); }
  else if ((m2 = t.match(/\b(?:on\s+|next\s+)?(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(?:day|nesday|sday|urday)?\b/i))) { const w = WDAYS.findIndex(x => x.startsWith(m2[1].toLowerCase().slice(0, 3))), d = fromKey(todayKey()).getDay(); out.day = addDays(todayKey(), ((w - d + 7) % 7) || 7); t = t.replace(m2[0], ' '); } }
 { const dm = t.match(/\b(?:for\s+)?(\d{1,3}(?:\.\d+)?)\s*(min|mins|minutes|h|hr|hrs|hours?)\b/i); if (dm) { const v = Math.round(+dm[1] * (/^h/i.test(dm[2]) ? 60 : 1)); if (v >= 5 && v <= 960) out.dur = v; t = t.replace(dm[0], ' '); } }
 const pm = t.match(/\b(after|before|at|by)\s+(fajr|sunrise|dhuhr|zuhr|asr|maghrib|isha)\b/i);
 if (pm) { const p = pm[2].toLowerCase(), rel = pm[1].toLowerCase(); out.win = rel === 'before' || rel === 'by' ? winBefore(p) : winOfPrayer(p); t = t.replace(pm[0], ' '); }
 const rm = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|to|until|\u2013)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
 if (rm) { const e = parseTime(rm[4], rm[5], rm[6]); let s = parseTime(rm[1], rm[2], rm[3], rm[3] ? null : rm[6]); if (s >= e && !rm[3]) s -= 720; if (e > s && s >= 0) out.block = {s, e}; t = t.replace(rm[0], ' '); }
 else { const sm = t.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\bat\s+(\d{1,2}):(\d{2})\b/i);
  if (sm) { out.at = sm[4] ? parseTime(sm[4], sm[5], null) : parseTime(sm[1], sm[2], sm[3]); t = t.replace(sm[0], ' '); } }
 out.text = t.replace(/\s{2,}/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '');
 if (out.block) { out.cat = guessCat(out.text); out.chips.push(['Time block ' + fmtT(out.block.s) + ' to ' + fmtT(out.block.e), (CATS.find(c => c[0] === out.cat) || CATS[0])[1]]); out.chips.push([out.cat, (CATS.find(c => c[0] === out.cat) || CATS[0])[1]]); }
 else {
  const at = out.at != null ? out.at : findSlot(out.day, out.dur || TDUR, out.win ? winStart(out.win) : 0);
  out.chips.push(['Task at ' + fmtT(at) + (out.at == null ? ' (next free time)' : '') + ' · ' + dur(out.dur || TDUR), '#1f6f78']);
  if (out.win) { const w = WINS.find(x => x.id === out.win); out.chips.push([out.win === 'morning' ? 'Morning' : 'After ' + w.name, WC[out.win]]); } }
 if (out.top && !out.block) out.chips.push(['Priority', '#ff6a3d']);
 if (out.day !== sel) out.chips.push([niceDay(out.day).replace(/^./, c => c.toUpperCase()), '#8a4fd1']);
 return out;
}
function quickPreview() {
 const v = $('#qa').value.trim();
 if (!v) { $('#qapv').innerHTML = ['read paper after Asr', 'Stata analysis 2pm-4pm', 'call mom before Maghrib', 'submit abstract tomorrow !'].map(x => `<button type="button" class="ex" data-act="ex" data-x="${esc(x)}">${esc(x)}</button>`).join(''); return; }
 const p = parseQuick(v);
 $('#qapv').innerHTML = p.chips.map(c => `<span class="tag" style="--c:${c[1]}"><i></i>${esc(c[0])}</span>`).join('') + (p.text ? '' : '<span class="note" style="margin:0">Add a name for it</span>');
}
function quickAdd() {
 const v = $('#qa').value.trim(); if (!v) return;
 const p = parseQuick(v); if (!p.text) { toast('Add a name for it'); return; }
 const D = day(p.day);
 if (p.block) { D.blocks.push({id:uid(), t:p.text, s:p.block.s, e:p.block.e, c:p.cat}); toast('Time block added: ' + fmtT(p.block.s) + ' to ' + fmtT(p.block.e)); }
 else {
  let top = p.top; if (top && D.tasks.filter(t => t.top).length >= 3) { top = false; toast('Three priorities already. Added as a normal task.'); }
  const t = newTask(p.day, p.text, {top, win:p.win, at:p.at, dur:p.dur});
  if (top === p.top) toast((top ? 'Priority' : 'Task') + ' added for ' + niceDay(p.day) + ' at ' + fmtT(t.at) + (gOn() ? (calToken() ? ', and sent to Google Calendar' : '. It goes to Google Calendar when the calendar is connected') : ''));
 }
 $('#qa').value = ''; touch('d' + p.day); renderToday(); quickPreview();
}

/* ---------- TODAY ---------- */
function sclock() {
 const svg = $('#sclock'), cx = 100, cy = 100, r = 76, isT = sel === todayKey();
 const a = m => (m / 1440) * 2 * Math.PI - Math.PI / 2;
 const P = (m, rr) => (cx + rr * Math.cos(a(m))).toFixed(1) + ' ' + (cy + rr * Math.sin(a(m))).toFixed(1);
 const arc = (m1, m2, c) => m2 - m1 <= 0 ? '' : `<path d="M${P(m1, r)} A${r} ${r} 0 ${m2 - m1 > 720 ? 1 : 0} 1 ${P(Math.min(m2, 1439.9), r)}" stroke="${c}" stroke-width="16" fill="none"/>`;
 let h = `<circle cx="100" cy="100" r="${r}" stroke="#ffffff2a" stroke-width="16" fill="none"/><circle cx="100" cy="100" r="58" fill="#0000002e"/>`;
 if (PT) {
  WINS.forEach(w => { const rg = winRange(w); if (rg) h += arc(rg[0], rg[1], WC[w.id]); });
  h += arc(0, ptMin('Fajr'), WC.isha);
  ['Fajr','Dhuhr','Asr','Maghrib','Isha'].forEach(n => { const m = ptMin(n); h += `<line x1="${P(m, r - 9).replace(' ', '" y1="')}" x2="${P(m, r + 9).replace(' ', '" y2="')}" stroke="#fff" stroke-width="2"/>`; const [x, y] = P(m, r + 0).split(' ').map(Number); const [lx, ly] = P(m, r - 22).split(' '); h += `<text x="${lx}" y="${+ly + 3}" text-anchor="middle" font-size="9" font-weight="800" fill="#fff" opacity=".9">${n[0]}</text>`; });
 }
 for (let i = 0; i < 24; i += 6) { const [x, y] = P(i * 60, r + 14).split(' '); h += `<text x="${x}" y="${+y + 3}" text-anchor="middle" font-size="8" font-weight="700" fill="#fff" opacity=".7">${i === 0 ? '12a' : i === 12 ? '12p' : i < 12 ? i + 'a' : (i - 12) + 'p'}</text>`; }
 let center;
 if (isT) {
  const m = nowMin(); h += `<line x1="${P(m, 58).split(' ')[0]}" y1="${P(m, 58).split(' ')[1]}" x2="${P(m, r - 4).split(' ')[0]}" y2="${P(m, r - 4).split(' ')[1]}" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="${P(m, r).split(' ')[0]}" cy="${P(m, r).split(' ')[1]}" r="7" fill="#fff" stroke="#0004" stroke-width="2"/>`;
  const np = nextPrayer();
  center = np ? `<text x="100" y="92" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" opacity=".85">${np.n} in</text><text x="100" y="114" text-anchor="middle" font-size="21" font-weight="800" fill="#fff">${dur(np.in)}</text>` : `<text x="100" y="106" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">Today</text>`;
 } else center = `<text x="100" y="98" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" opacity=".85">${fromKey(sel).toLocaleDateString('en-US', {weekday:'short'})}</text><text x="100" y="118" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">${fromKey(sel).getDate()}</text>`;
 svg.innerHTML = h + center;
}
function hdr() {
 const now = new Date(), tk = todayKey(), isT = sel === tk, {wake, sleep} = S.settings, h = now.getHours() + now.getMinutes() / 60;
 $('#date').textContent = fromKey(sel).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
 let line, g;
 if (isT) {
  g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const np = nextPrayer();
  line = np ? 'Next: ' + np.n + ' at ' + fmtT(np.t) + (np.tomorrow ? ' tomorrow' : '') : h < wake ? 'Your day starts at ' + fmtT(wake * 60) : h >= sleep ? 'The day is done. Time to rest' : dur((sleep - h) * 60) + ' left before ' + fmtT(sleep * 60);
 } else {
  const n = Math.round((fromKey(sel) - fromKey(tk)) / 864e5);
  g = n < 0 ? 'Looking back' : 'Planning ahead'; line = Math.abs(n) + ' day' + (Math.abs(n) > 1 ? 's' : '') + (n < 0 ? ' ago' : ' from today');
 }
 $('#greet').textContent = 'Assalamu alaikum';
 $('#left').textContent = line;
 const D = day(sel), dn = D.tasks.filter(t => t.done).length, sp = PRAYERS.filter(x => { const s = stat(D, x); return s && s !== 'missed'; }).length;
 $('#sum').textContent = dn + ' of ' + D.tasks.length + ' tasks done, ' + sp + ' of 5 prayers, ' + dur(D.focus || 0) + ' focused';
 if (PT && isT) { $('#hijriChip').hidden = false; $('#hijriChip').textContent = PT.h.day + ' ' + PT.h.month.en + ' ' + PT.h.year; } else $('#hijriChip').hidden = true;
 const hs = isT ? h : 12, sky = $('#sky'), sun = $('#sun');
 const dk = document.documentElement.getAttribute('data-theme') === 'dark';
 sky.className = 'band sky ' + (dk ? 'night' : hs < 8 ? 'dawn' : hs < 16.5 ? 'day' : 'dusk');
 const t = hs >= 6 && hs < 20 ? (hs - 6) / 14 : ((hs - 20 + 24) % 24) / 10;
 sun.style.left = (34 + 40 * t) + '%'; sun.style.bottom = (40 + 40 * Math.sin(Math.PI * t)) + '%';
 sclock();
}
function week() {
 const d = fromKey(sel), start = addDays(sel, -((d.getDay() + 6) % 7)), tk = todayKey(), end = fromKey(addDays(start, 6)), s0 = fromKey(start);
 $('#wkLabel').textContent = s0.getMonth() === end.getMonth() ? s0.toLocaleDateString('en-US', {month:'long', year:'numeric'}) : s0.toLocaleDateString('en-US', {month:'short'}) + ' to ' + end.toLocaleDateString('en-US', {month:'short', year:'numeric'});
 $('#todayBtn').hidden = sel === tk;
 $('#days').innerHTML = [...Array(7)].map((_, i) => { const k = addDays(start, i), x = fromKey(k), D = S.days[k], n = PRAYERS.filter(p => { const st = stat(D, p); return st && st !== 'missed'; }).length;
  return `<button class="dy ${k === sel ? 'sel' : ''} ${k === tk ? 'td' : ''}" data-act="pick" data-k="${k}" aria-label="${x.toDateString()}, ${n} of 5 prayers logged"><small>${x.toLocaleDateString('en-US', {weekday:'short'})}</small>${x.getDate()}<i><s style="width:${n / 5 * 100}%"></s></i></button>`; }).join('');
}
const wtag = t => { if (!t.win) return ''; const w = WINS.find(x => x.id === t.win); return w ? `<span class="ttag" style="--c:${WC[w.id]}">${w.id === 'morning' ? 'Morning' : 'After ' + w.name}</span>` : ''; };
const row = (t, k) => {
 const isT = k === todayKey(), late = !t.done && t.at != null && (k < todayKey() || (isT && t.at + (t.dur || TDUR) < nowMin())), soon = !t.done && isT && t.at != null && !late && t.at - nowMin() < 60;
 const g = gOn() && t.ge ? '<span class="tg2" title="On Google Calendar" aria-label="On Google Calendar"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></span>' : '';
 return `<li class="task ${t.done ? 'done' : ''} ${late ? 'late' : ''} ${soon ? 'soon' : ''}" data-id="${t.id}"><button class="chk" data-act="done" data-id="${t.id}" aria-label="${t.done ? 'Mark not done' : 'Mark done'}" aria-pressed="${!!t.done}"></button><div class="tbody"><span class="tx">${esc(t.text)}</span><div class="tmeta"><button class="tt" data-act="tMenu" data-id="${t.id}" aria-label="Change time or day">${late ? 'Overdue · ' : ''}${tTime(t)}</button>${wtag(t)}${t.roll ? `<span class="roll" title="Moved ${t.roll} time${t.roll > 1 ? 's' : ''}">&#8635; ${t.roll}</span>` : ''}${g}</div></div><button class="ic star ${t.top ? 'on' : ''}" data-act="top" data-id="${t.id}" aria-label="Priority">${STAR}</button><button class="ic more" data-act="tMenu" data-id="${t.id}" aria-label="More: move, time, delete"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></li>`;
};
const byTime = (p, q) => (p.done ? 1 : 0) - (q.done ? 1 : 0) || (p.at == null ? 9999 : p.at) - (q.at == null ? 9999 : q.at);
/* open tasks left on earlier days (last 14) */
function overdue() { const out = [], t = todayKey(); for (let i = 1; i <= 14; i++) { const k = addDays(t, -i), D = S.days[k]; if (D) D.tasks.filter(x => !x.done).forEach(x => out.push({k, t:x})); } return out; }
function tasks() {
 ensureTimes(sel);
 const D = day(sel), top = D.tasks.filter(t => t.top).sort(byTime);
 let h = top.map(t => row(t, sel)).join('');
 for (let i = top.length; i < 3; i++) h += `<li class="slot"><span class="num">${i + 1}</span><input class="addtop" placeholder="Add priority ${i + 1}" aria-label="Priority ${i + 1}" autocomplete="off"></li>`;
 $('#top').innerHTML = h;
 const all = D.tasks.length, dn = D.tasks.filter(t => t.done).length, open = all - dn;
 $('#tcount').textContent = dn + ' of ' + all + ' done';
 const rest = D.tasks.filter(t => !t.top).sort(byTime);
 $('#tcount2').textContent = rest.length ? rest.filter(t => t.done).length + ' of ' + rest.length + ' done' : '';
 $('#tprog').style.width = all ? (dn / all * 100) + '%' : '0';
 const mvTo = sel < todayKey() ? todayKey() : addDays(sel, 1);
 $('#tmove').hidden = !open; $('#tmove').textContent = 'Move ' + (open === 1 ? 'the unfinished task' : 'all ' + open + ' unfinished tasks') + ' to ' + niceDay(mvTo);
 const od = sel === todayKey() ? overdue() : [];
 $('#odue').hidden = !od.length;
 if (od.length) $('#odue').innerHTML = `<div class="odh"><div><b>${od.length === 1 ? '1 task' : od.length + ' tasks'} from earlier days ${od.length === 1 ? 'is' : 'are'} not done</b><small>Planned for a day that has passed. Bring ${od.length === 1 ? 'it' : 'them'} into today's list, or choose for each one.</small></div><span><button class="btn sm p" data-act="odAll">Add ${od.length === 1 ? 'it' : 'all'} to today</button><button class="linkb" data-act="odOpen">${ODOPEN ? 'Hide' : 'Choose for each'}</button></span></div>` + (ODOPEN ? '<ul class="odl">' + od.map(x => `<li><span><b>${esc(x.t.text)}</b><small>${esc(niceDay(x.k))}${x.t.at != null ? ' · ' + fmtT(x.t.at) : ''}</small></span><span><button class="chipb" data-act="odOne" data-k="${x.k}" data-id="${x.t.id}" data-to="0">Today</button><button class="chipb" data-act="odOne" data-k="${x.k}" data-id="${x.t.id}" data-to="1">Tomorrow</button><button class="chipb" data-act="odDone" data-k="${x.k}" data-id="${x.t.id}" aria-label="Mark done">Done</button></span></li>`).join('') + '</ul>' : '');
 $('#tasklist').innerHTML = rest.length ? rest.map(t => row(t, sel)).join('') : '<li class="empty">No other tasks. Type one in the bar above, for example "read paper after Asr" or "email Dr. Jiang tomorrow 10am". Each task gets a time and goes to your calendar.</li>';
}
let ODOPEN = false, TM = null;
/* the task sheet: time, length, move, delete */
function tMenu(id) {
 const D = day(sel), t = D.tasks.find(x => x.id === id); if (!t) return;
 TM = id; const k = sel, nx = n => addDays(todayKey(), n), wk = (() => { const d = fromKey(todayKey()).getDay(); return addDays(todayKey(), ((8 - d) % 7) || 7); })();
 const opts = [[k === todayKey() ? 'Later today' : 'Today', k === todayKey() ? 'later' : todayKey()], ['Tomorrow', nx(1)], ['In 2 days', nx(2)], ['Next ' + fromKey(wk).toLocaleDateString('en-US', {weekday:'short'}), wk]].filter(o => o[1] !== k);
 const m = $('#tsheet');
 m.innerHTML = `<div class="tsback" data-act="tClose"></div><div class="tsbox" role="dialog" aria-modal="true" aria-label="Task options"><div class="tsgrab"></div><h3>${esc(t.text)}</h3><p class="note" style="margin:0 0 12px">${esc(niceDay(k).replace(/^./, c => c.toUpperCase()))}${t.ge && gOn() ? ' · on Google Calendar' : gOn() ? ' · goes to Google Calendar when connected' : ''}</p>
 <label class="tsl">Time<input type="time" id="tsTime" value="${t.at != null ? toVal(t.at) : ''}" step="300"></label>
 <div class="tsl">Length<div class="tsd">${[15, 30, 45, 60, 90, 120, 180, 240].map(v => `<button class="chipb ${((t.dur || TDUR) === v) ? 'on' : ''}" data-act="tDur" data-v="${v}">${dur(v)}</button>`).join('')}<label class="tsdc ${[15, 30, 45, 60, 90, 120, 180, 240].includes(t.dur || TDUR) ? '' : 'on'}">Custom<input type="number" id="tsDurN" inputmode="decimal" min="0.25" max="16" step="0.25" placeholder="h" value="${[15, 30, 45, 60, 90, 120, 180, 240].includes(t.dur || TDUR) ? '' : +((t.dur || TDUR) / 60).toFixed(2)}" aria-label="Custom length in hours">hours</label></div></div>
 <div class="tsl">Move to<div class="tsd">${opts.map(o => `<button class="chipb mv" data-act="tMove" data-to="${o[1]}">${o[0]}</button>`).join('')}<label class="chipb pick">Pick a date<input type="date" id="tsDate" min="${todayKey()}" aria-label="Pick a date"></label></div></div>
 <div class="row tsfoot"><button class="btn" data-act="tDel" style="color:var(--acc)">Delete</button><button class="btn p" data-act="tClose">Done</button></div></div>`;
 m.hidden = false; document.body.classList.add('vopen');
}
function tClose() { const m = $('#tsheet'); m.hidden = true; m.innerHTML = ''; TM = null; document.body.classList.remove('vopen'); }
function blocks() {
 const {wake, sleep} = S.settings, D = day(sel), span = (sleep - wake) * 60, isT = sel === todayKey(), nm = nowMin();
 const X = m => Math.max(0, Math.min(100, (m - wake * 60) / span * 100));
 const bs = [...D.blocks].sort((a, b) => a.s - b.s), ends = [], lane = {};
 bs.forEach(b => { let l = ends.findIndex(e => e <= b.s); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = b.e; lane[b.id] = l; });
 const cev = calEvents(sel), timed = cev.filter(e => !e.allDay);
 timed.forEach(ev => { let l = ends.findIndex(e => e <= ev.s); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = ev.e; lane['g' + ev.id] = l; });
 const L = Math.max(1, ends.length), col = b => (CATS.find(c => c[0] === b.c) || CATS[0])[1];
 let h = '';
 for (let hr = wake + 1; hr < sleep; hr++) if ((hr - wake) % 3 === 0) h += `<i class="rg" style="left:${X(hr * 60)}%"></i>`;
 if (isT && nm > wake * 60) h += `<s class="rpast" style="width:${X(nm)}%"></s>`;
 if (isT && PT) PRAYERS.forEach(n => { const m = ptMin(n); if (m > wake * 60 && m < sleep * 60) h += `<b class="rp" style="left:${X(m)}%;--c:${WC[winOfPrayer(n.toLowerCase())]}"><em>${n[0]}</em></b>`; });
 h += bs.map(b => `<button class="rb" data-act="eb" data-id="${b.id}" title="${esc(b.t)}, ${fmtT(b.s)} to ${fmtT(b.e)}" aria-label="${esc(b.t)}, ${fmtT(b.s)} to ${fmtT(b.e)}" style="left:${X(b.s)}%;width:${Math.max(1.2, X(b.e) - X(b.s))}%;top:calc(${lane[b.id]} * (100% - 14px) / ${L} + 4px);height:calc((100% - 14px) / ${L} - 3px);--c:${col(b)}"></button>`).join('');
 h += timed.map(ev => `<a class="rb cal" href="${esc(httpsOnly(ev.url))}" target="_blank" rel="noopener" title="${esc(ev.t)}, ${fmtT(ev.s)} to ${fmtT(ev.e)} (Google Calendar)" aria-label="${esc(ev.t)}, ${fmtT(ev.s)} to ${fmtT(ev.e)}, Google Calendar" style="left:${X(ev.s)}%;width:${Math.max(1.2, X(ev.e) - X(ev.s))}%;top:calc(${lane['g' + ev.id]} * (100% - 14px) / ${L} + 4px);height:calc((100% - 14px) / ${L} - 3px);--c:${esc(ev.color)}"></a>`).join('');
 h += D.tasks.filter(t => t.at != null && !t.done).map(t => `<button class="rb rtask" data-act="tMenu" data-id="${t.id}" title="${esc(t.text)}, ${fmtT(t.at)}" aria-label="Task ${esc(t.text)}, ${fmtT(t.at)}" style="left:${X(t.at)}%;width:${Math.max(1.2, X(t.at + (t.dur || TDUR)) - X(t.at))}%;bottom:2px;height:8px;top:auto;--c:var(--teal)"></button>`).join('');
 if (isT && nm >= wake * 60 && nm < sleep * 60) h += `<i class="rnow" style="left:${X(nm)}%"></i>`;
 $('#ribbon').innerHTML = h;
 calBar(cev);
 let lab = ''; for (let hr = wake; hr <= sleep; hr += 3) lab += `<span style="left:${X(hr * 60)}%">${hr === 24 ? '12a' : fmtT(hr * 60).replace(':00', '').replace(' ', '')}</span>`;
 if ((sleep - wake) % 3) lab += `<span style="left:100%">${sleep === 24 ? '12a' : fmtT(sleep * 60).replace(' ', '')}</span>`;
 $('#rlab').innerHTML = lab;
 const tk = D.tasks.filter(t => t.at != null).map(t => ({id:t.id, t:t.text, s:t.at, e:t.at + (t.dur || TDUR), kind:'task', done:t.done, c:'Task'}));
 const items = [...bs.map(b => ({...b, kind:'block'})), ...timed.map(e => ({...e, kind:'cal'})), ...tk].sort((p, q) => p.s - q.s);
 const dayS = wake * 60, dayE = sleep * 60, catOf = b => b.kind === 'cal' ? b.color : b.kind === 'task' ? (b.done ? 'var(--mute)' : 'var(--teal)') : col(b);
 /* overlaps between blocks or events */
 const hard = items.filter(x => x.kind !== 'task'), clash = {}; hard.forEach((p, i) => hard.slice(i + 1).forEach(q => { if (q.s < p.e && p.s < q.e) { (clash[p.id] = clash[p.id] || []).push(q.t); (clash[q.id] = clash[q.id] || []).push(p.t); } }));
 /* prayer times inside the day (today only, where the times are exact) */
 const prs = isT && PT ? PRAYERS.map(n => ({n, m:ptMin(n)})).filter(p => p.m != null && p.m >= dayS && p.m < dayE) : [];
 /* free gaps, counted from now on today */
 const gaps = []; let cur = isT ? Math.max(dayS, Math.ceil(nm / 5) * 5) : dayS;
 items.filter(b => !(b.kind === 'task' && b.done)).forEach(b => { if (b.s - cur >= 20) gaps.push({s:cur, e:b.s}); cur = Math.max(cur, b.e); });
 if (dayE - cur >= 20) gaps.push({s:cur, e:dayE});
 const planned = D.blocks.reduce((t, b) => t + (b.e - b.s), 0), free = gaps.reduce((t, g) => t + (g.e - g.s), 0), nClash = Object.keys(clash).length;
 $('#bplanned').textContent = [planned ? dur(planned) + ' planned' : '', free ? dur(free) + ' free' + (isT ? ' left' : '') : '', nClash ? nClash + ' overlap' + (nClash > 1 ? 's' : '') : ''].filter(Boolean).join(' · ');
 const fillName = () => { const used = new Set(D.blocks.map(b => b.t.toLowerCase())); const t = [...D.tasks].sort((p, q) => (q.top ? 1 : 0) - (p.top ? 1 : 0)).find(t => !t.done && t.at == null && !used.has(t.text.toLowerCase())); return t ? t.text : 'Focus time'; };
 const fillBtn = g => { const s = Math.ceil(g.s / 5) * 5, e = Math.min(g.e, s + 90); const nmF = fillName(); return e - s >= 15 ? `<button class="fill" data-act="bFill" data-t="${esc(nmF)}" data-s="${s}" data-e="${e}">+ ${esc(clip(nmF, 28))}, ${fmtT(s)} to ${fmtT(e)}</button>` : ''; };
 /* timeline rows */
 const rows = [...items.map(b => ({m:b.s, k:'b', b})), ...prs.map(p => ({m:p.m, k:'p', p})), ...gaps.map(g => ({m:g.s, k:'g', g}))].sort((p, q) => p.m - q.m || (p.k === 'g' ? 1 : -1));
 $('#agenda').innerHTML = items.length || gaps.length ? '<div class="btl">' + rows.map(r => {
  if (r.k === 'p') { const past = isT && nm > r.p.m; return `<div class="brw bpr ${past ? 'past' : ''}" style="--c:${WC[winOfPrayer(r.p.n.toLowerCase())]}"><time>${fmtT(r.p.m)}</time><i></i><div><b>${r.p.n}</b>${!past && r.p.m - nm < 90 && isT ? `<span>in ${dur(r.p.m - nm)}</span>` : ''}</div></div>`; }
  if (r.k === 'g') return `<div class="brw bgp"><time>${fmtT(r.g.s)}</time><i></i><div><b>Free · ${dur(r.g.e - r.g.s)}</b><span>until ${fmtT(r.g.e)}</span>${fillBtn(r.g)}</div></div>`;
  const b = r.b, cal = b.kind === 'cal', c = catOf(b);
  if (b.kind === 'task') { const st = isT && !b.done && nm >= b.e ? 'late' : ''; return `<button class="brw btask ${b.done ? 'done past' : ''} ${st}" data-act="done" data-id="${b.id}" style="--c:${c}"><time>${fmtT(b.s)}<small>${dur(b.e - b.s)}</small></time><i></i><div class="bcn"><b><span class="bchk"></span>${esc(b.t)}</b><span>Task${b.done ? ' · done' : st ? ' · overdue' : ''}</span></div></button>`; }
  let st = '', note = cal ? b.cal + (b.loc ? ', ' + b.loc : '') : b.c, prog = '';
  if (isT) { if (nm >= b.e) st = 'past'; else if (nm >= b.s) { st = 'cur'; note += ' · ' + dur(b.e - nm) + ' left'; prog = `<u><s style="width:${(nm - b.s) / (b.e - b.s) * 100}%"></s></u>`; } else note += ' · in ' + dur(b.s - nm); }
  const pin = prs.filter(p => p.m > b.s && p.m < b.e).map(p => `<em class="chip pr">${p.n} at ${fmtT(p.m)}</em>`).join('');
  const cl = clash[b.id] ? `<em class="chip cl">Overlaps ${esc(clip(clash[b.id][0], 24))}</em>` : '';
  const inner = `<time>${fmtT(b.s)}<small>${dur(b.e - b.s)}</small></time><i></i><div class="bcn"><b>${esc(b.t)}${cal ? '<span class="gc">Calendar</span>' : ''}</b><span>${esc(note)}${st === 'past' ? ' · done' : ''}</span>${prog}${pin || cl ? `<p class="chips">${pin}${cl}</p>` : ''}</div>`;
  return cal ? `<a class="brw ag ${st}" href="${esc(httpsOnly(b.url))}" target="_blank" rel="noopener" style="--c:${esc(c)}">${inner}</a>` : `<button class="brw ag ${st}" data-act="eb" data-id="${b.id}" style="--c:${c}">${inner}</button>`;
 }).join('') + '</div>' : '<p class="empty">No blocks yet. Type a time in the bar above, like "write 9-11am", or add one below.</p>';
 /* the now card */
 const nb = $('#bnow');
 if (!isT || nm < dayS || nm >= dayE) nb.hidden = true;
 else {
  nb.hidden = false;
  const now = items.find(b => nm >= b.s && nm < b.e), next = items.find(b => b.s > nm), np = prs.find(p => p.m > nm), g = gaps.find(x => x.s <= nm + 5 && x.e > nm);
  const ring = (f, c) => `<svg viewBox="0 0 64 64" class="ring"><circle cx="32" cy="32" r="27" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="32" cy="32" r="27" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round" stroke-dasharray="169.6" stroke-dashoffset="${169.6 * (1 - f)}" transform="rotate(-90 32 32)"/></svg>`;
  const then = next ? `Then ${esc(clip(next.t, 30))} at ${fmtT(next.s)}` : np ? `${np.n} at ${fmtT(np.m)}` : 'Nothing else planned';
  if (now) nb.innerHTML = `${ring((nm - now.s) / (now.e - now.s), catOf(now))}<div><small>Now</small><b>${esc(now.t)}</b><span>${dur(now.e - nm)} left · ends ${fmtT(now.e)}</span><span class="then">${then}</span></div>`;
  else nb.innerHTML = `${ring(0, 'var(--teal)')}<div><small>Free now</small><b>${next ? 'Next: ' + esc(clip(next.t, 34)) : 'Open time'}</b><span>${next ? 'in ' + dur(next.s - nm) + ', at ' + fmtT(next.s) : 'until ' + fmtT(dayE)}${np && (!next || np.m < next.s) ? ' · ' + np.n + ' in ' + dur(np.m - nm) : ''}</span>${g ? fillBtn(g) : ''}</div>`;
 }
 const opt = (a, b, v) => { let o = ''; for (let x = a; x <= b; x++) o += `<option value="${x}" ${x === v ? 'selected' : ''}>${x === 24 ? 'midnight' : fmtT(x * 60)}</option>`; return o; };
 $('#wake').innerHTML = opt(3, 12, wake); $('#sleep').innerHTML = opt(18, 24, sleep);
}
/* ---------- research pipeline ---------- */
function research() {
 const R = S.settings.research || [], tk = todayKey();
 const days = r => r.due ? Math.round((fromKey(r.due) - fromKey(tk)) / 864e5) : null;
 const active = R.filter(r => ['work', 'wait'].includes(rStage(r.status)));
 const next = active.filter(r => rStage(r.status) === 'work' && r.due && days(r) >= 0).sort((a, b) => a.due.localeCompare(b.due))[0];
 const n = k => R.filter(r => rStage(r.status) === k).length, tot = Math.max(1, R.length);
 $('#rsum').innerHTML = R.length ? `<div><b>${n('work')}</b><span>in progress</span></div><div><b>${n('wait')}</b><span>submitted</span></div><div><b>${n('done')}</b><span>accepted</span></div><div class="pbar" title="In progress, submitted, accepted, declined">${[['work', '#e0b43c'], ['wait', '#3b6fd8'], ['done', '#2f8f5b'], ['out', '#7d7b8c']].map(([k, c]) => `<i style="width:${n(k) / tot * 100}%;background:${c}"></i>`).join('')}</div>` : '';
 const dl = $('#dlChip');
 if (false) { const d = days(next); dl.hidden = false; dl.textContent = 'Due ' + (d === 0 ? 'today' : 'in ' + d + (d === 1 ? ' day' : ' days')) + ': ' + clip(next.title, 26); } else dl.hidden = true;
 $('#rExportRow').hidden = !R.some(r => r.due && ['work', 'wait'].includes(rStage(r.status)));
 $('#rfil').innerHTML = R.length ? [['all', 'All'], ...RTYPES.map(t => [t[0], t[1] + 's'])].filter(f => f[0] === 'all' || R.some(r => r.type === f[0])).map(f => `<button data-act="resFil" data-f="${f[0]}" class="${rFil === f[0] ? 'on' : ''}">${f[1]}</button>`).join('') : '';
 const order = r => ({work:0, wait:1, done:2, out:3})[rStage(r.status)];
 const list = R.filter(r => rFil === 'all' || r.type === rFil).sort((a, b) => order(a) - order(b) || (a.due || '9999').localeCompare(b.due || '9999'));
 $('#rlist').innerHTML = list.length ? list.map(r => {
  const t = RTYPES.find(x => x[0] === r.type) || RTYPES[4], d = days(r), stg = rStage(r.status), fin = stg === 'done' || stg === 'out';
  let due;
  if (d == null || fin || stg === 'wait') due = `<div class="due na">${r.due ? fromKey(r.due).toLocaleDateString('en-US', {month:'short', day:'numeric'}) : 'No date'}</div>`;
  else if (d < 0) due = `<div class="due over">Overdue<small>${-d} ${-d === 1 ? 'day' : 'days'}</small></div>`;
  else due = `<div class="due ${d <= 7 ? 'soon' : ''}">${d === 0 ? 'Today' : d}<small>${d === 0 ? fromKey(r.due).toLocaleDateString('en-US', {month:'short', day:'numeric'}) : (d === 1 ? 'day' : 'days') + ', ' + fromKey(r.due).toLocaleDateString('en-US', {month:'short', day:'numeric'})}</small></div>`;
  return `<div class="rs ${fin ? 'fin' : ''}"><button class="rsm" data-act="resEdit" data-id="${r.id}" style="--c:${t[2]}"><i>${t[3]}</i><div><b>${esc(r.title)}</b><span><em class="st s-${stg}">${esc(r.status)}</em>${esc(t[1])}${r.venue ? ', ' + esc(r.venue) : ''}</span></div>${due}</button>${r.link ? `<a class="ic" href="${esc(httpsOnly(r.link))}" target="_blank" rel="noopener" aria-label="Open link">&#8599;</a>` : ''}</div>`;
 }).join('') : '<p class="empty">Track applications, article, grant and abstract submissions here. Tap + Add to start.</p>';
}
function resForm(r) {
 editR = r ? r.id : null;
 $('#rType').innerHTML = RTYPES.map(t => `<option value="${t[0]}">${t[1]}</option>`).join('');
 $('#rStatus').innerHTML = RSTAT.map(x => `<option>${x}</option>`).join('');
 $('#rType').value = r ? r.type : (rFil !== 'all' ? rFil : 'article'); $('#rStatus').value = r ? r.status : 'Drafting';
 $('#rTitle').value = r ? r.title : ''; $('#rVenue').value = r ? r.venue || '' : ''; $('#rDue').value = r ? r.due || '' : ''; $('#rLink').value = r ? r.link || '' : ''; $('#rNotes').value = r ? r.notes || '' : '';
 $('#rformT').textContent = r ? 'Edit item' : 'New item'; $('#rDel').hidden = !r; $('#rform').hidden = false;
 $('#rTitle').focus({preventScroll:true}); $('#rform').scrollIntoView({block:'nearest', behavior:'smooth'});
}

function streak(id) { let k = sel; if (!S.days[k]?.habits?.[id]) k = addDays(k, -1); let n = 0; while (n < 1000 && S.days[k]?.habits?.[id]) { n++; k = addDays(k, -1); } return n; }
function habits() {
 const D = day(sel), l7 = [...Array(7)].map((_, i) => addDays(sel, i - 6));
 $('#habits').innerHTML = S.settings.habits.length ? S.settings.habits.map(h => { const on = !!D.habits[h.id], st = streak(h.id);
  return `<li class="hab ${on ? 'on' : ''}"><button class="chk" data-act="hab" data-id="${h.id}" aria-pressed="${on}" aria-label="Done: ${esc(h.name)}"></button><div><b>${esc(h.name)}</b><span>${st ? st + ' day streak' : 'No streak yet'}</span></div><div class="dots" aria-hidden="true">${l7.map(k => `<i class="${S.days[k]?.habits?.[h.id] ? 'y' : ''}"></i>`).join('')}</div>${editH ? `<button class="ic" data-act="delh" data-id="${h.id}" aria-label="Remove habit">&times;</button>` : ''}</li>`; }).join('') : '<li class="empty">No habits yet. Tap Edit habits to add one.</li>';
 $('#hform').hidden = !editH; $('#edith').textContent = editH ? 'Done' : 'Edit habits';
}
function salahToday() {
 const D = day(sel), np = sel === todayKey() && nextPrayer();
 $('#salahT').innerHTML = PRAYERS.map(n => { const s = stat(D, n);
  return `<button class="sl ${s ? 's-' + s : ''} ${np && np.n === n && !np.tomorrow ? 'nx' : ''}" data-act="salah" data-n="${n}" aria-label="${n}: ${s ? STATUS_TXT[s] : 'not logged'}">${n}<small>${PT && sel === todayKey() ? fmtT(ptMin(n)) : '&nbsp;'}</small><em>${s ? STATUS_TXT[s] : ''}</em></button>`; }).join('');
}
function review() {
 const D = day(sel), a = document.activeElement;
 const sp = PRAYERS.filter(x => { const s = stat(D, x); return s && s !== 'missed'; }).length;
 $('#revDate').textContent = fromKey(sel).toLocaleDateString('en-US', {month:'short', day:'numeric'});
 $('#stats').innerHTML = [[D.tasks.filter(t => t.done).length + '/' + D.tasks.length, 'tasks'], [sp + '/5', 'salah'], [dur(D.focus || 0), 'focus'], [D.tasbih || 0, 'tasbih']].map(s => `<div class="stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('');
 $('#moods').innerHTML = MOODS.map((m, i) => `<button class="md ${D.mood === i ? 'on' : ''}" style="--c:${m[1]}" data-act="mood" data-i="${i}" aria-pressed="${D.mood === i}"><i></i>${m[0]}</button>`).join('');
 if (a !== $('#notes')) $('#notes').value = D.notes || '';
 [0, 1, 2].forEach(i => { const e = $('#g' + i); if (a !== e) e.value = (D.good || [])[i] || ''; });
 $('#closeb').textContent = D.closed ? 'Day closed. Reopen' : 'Close the day';
}
let F = {len:25, left:1500, end:0, run:false, brk:false};
function focusUI() {
 const s = Math.max(0, Math.ceil(F.left));
 $('#ftime').textContent = pad(Math.floor(s / 60)) + ':' + pad(s % 60);
 $('#fring').style.strokeDashoffset = 339.3 * (1 - s / (F.len * 60));
 $('#fring').style.stroke = F.brk ? 'var(--acc)' : 'var(--teal)';
 $('#fkind').textContent = F.brk ? 'Break' : 'Focus';
 $('#fgo').textContent = F.run ? 'Pause' : (s < F.len * 60 && s > 0 ? 'Resume' : 'Start');
 $$('#pre button').forEach(b => b.classList.toggle('on', +b.dataset.m === F.len && !!b.dataset.b === F.brk));
 $('#ftot').textContent = dur(day(todayKey()).focus || 0) + ' today';
 const np = nextPrayer();
 $('#fnote').textContent = F.run && np && !F.brk && np.in < s / 60 ? np.n + ' comes in ' + dur(np.in) + ', before this session ends.' : 'Finished sessions add to today\'s total.';
}
let actx = null;
function beep() { try { if (!actx) return; const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.2, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + 1.2); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 1.2); } catch (e) {} }
setInterval(() => { if (!F.run) return; F.left = (F.end - Date.now()) / 1000;
 if (F.left <= 0) { F.run = false; F.left = 0; beep(); buzz([200, 100, 200]);
  if (!F.brk) { const k = todayKey(); day(k).focus = (day(k).focus || 0) + F.len; touch('d' + k); toast('Focus session done. ' + F.len + ' minutes added.'); } else toast('Break over');
  renderToday(); } else focusUI(); }, 250);
function renderToday() { applyHide(); applyTheme(); hdr(); week(); tasks(); research(); blocks(); habits(); salahToday(); review(); focusUI(); if (FUNREADY) renderFun(); if (typeof NEWREADY !== 'undefined' && NEWREADY) newToday(); }

/* ---------- DEEN ---------- */
let AY = null, HD = null, QB = null, EVS = null, NM = null;
async function loadPrayer(force) {
 const s = S.settings, tk = todayKey(), ck = 'pray2:' + tk + ':' + [s.city, s.state, s.country, s.method, s.school].join('|');
 let v = !force && cget(ck);
 try {
  if (!v) {
   const [y, m, d] = tk.split('-');
   const j = await getJSON(`https://api.aladhan.com/v1/timingsByCity/${d}-${m}-${y}?city=${encodeURIComponent(s.city)}&state=${encodeURIComponent(s.state)}&country=${encodeURIComponent(s.country)}&method=${s.method}&school=${s.school}`);
   v = {t:j.data.timings, h:j.data.date.hijri, lat:j.data.meta && j.data.meta.latitude, lon:j.data.meta && j.data.meta.longitude}; cset(ck, v);
  }
  PT = v; try { localStorage.setItem('lastPT', JSON.stringify({sr:ptMin('Sunrise'), mg:ptMin('Maghrib')})); } catch (x) {} renderPrayer(); renderToday(); loadQibla(); loadEvents();
 } catch (e) { $('#pt').innerHTML = '<p class="err">Could not load prayer times. Check your connection or the city in Settings.</p>'; }
}
function countdown() {
 const el = $('#cd'); if (!PT) { el.innerHTML = ''; return; }
 const np = nextPrayer(); if (!np) return;
 const sec = Math.max(0, Math.round(np.in * 60)), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
 el.innerHTML = `<span>${esc(np.n)} in</span><b>${h ? h + ':' : ''}${pad(m)}:${pad(s)}</b><span>at ${fmtT(np.t)}</span>`;
}
function renderPrayer() {
 if (!PT) return;
 const h = PT.h, s = S.settings;
 $('#hijri').textContent = h.day + ' ' + h.month.en + ' ' + h.year + ' AH';
 $('#deenSub').textContent = fromKey(todayKey()).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
 $('#ptCity').textContent = s.city + (s.state ? ', ' + s.state : '');
 const np = nextPrayer();
 $('#pt').innerHTML = ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(n => `<div class="ptr ${n === 'Sunrise' ? 'sr' : ''} ${np && np.n === n && !np.tomorrow ? 'nx' : ''}" style="--c:${WC[winOfPrayer(n.toLowerCase())]}"><i></i><b>${n}</b><time>${fmtT(toMin(PT.t[n]))}</time></div>`).join('');
 const days = [...Array(7)].map((_, i) => addDays(todayKey(), i - 6));
 $('#heat').innerHTML = '<span></span>' + days.map(k => `<span class="h">${fromKey(k).toLocaleDateString('en-US', {weekday:'narrow'})}</span>`).join('') + PRAYERS.map(n => `<span>${n}</span>` + days.map(k => { const st = stat(S.days[k], n); return `<i class="${st ? 's-' + st : ''}" title="${n}, ${k}: ${st ? STATUS_TXT[st] : 'not logged'}"></i>`; }).join('')).join('');
 countdown();
}
async function loadQibla() {
 if (!PT || PT.lat == null) return;
 const ck = 'qibla:' + PT.lat.toFixed(3) + ',' + PT.lon.toFixed(3);
 let v = cget(ck);
 try { if (v == null) { const j = await getJSON(`https://api.aladhan.com/v1/qibla/${PT.lat}/${PT.lon}`); v = j.data.direction; cset(ck, v); } QB = v; renderQibla(); } catch (e) { $('#qdeg').textContent = 'Unavailable offline'; }
}
function renderQibla() { if (QB == null) return; $('#needle').style.transform = `rotate(${QB}deg)`; $('#qdeg').textContent = QB.toFixed(1) + '° from north'; }
let compassOn = false;
async function startCompass() {
 if (compassOn) return;
 try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { const r = await DeviceOrientationEvent.requestPermission(); if (r !== 'granted') { toast('Compass permission was not given'); return; } } } catch (e) { toast('Compass is not available here'); return; }
 let got = false;
 const onO = e => { let hd = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (hd == null) return; got = true; $('#rose').style.transform = `rotate(${-hd}deg)`; const diff = ((QB - hd) % 360 + 540) % 360 - 180; $('#qnote').textContent = Math.abs(diff) < 5 ? 'You are facing the qibla.' : 'Turn ' + (diff > 0 ? 'right' : 'left') + ' ' + Math.round(Math.abs(diff)) + '°.'; if (Math.abs(diff) < 3) buzz(30); };
 addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', onO);
 compassOn = true; $('#compassBtn').textContent = 'Compass on';
 setTimeout(() => { if (!got) $('#qnote').textContent = 'No compass found on this device. Use the degrees above with a phone compass.'; }, 3000);
}
const MATROOD_URL = (sn, an) => 'https://everyayah.com/data/Abdullah_Matroud_128kbps/' + String(sn).padStart(3, '0') + String(an).padStart(3, '0') + '.mp3';
async function loadAyah(random) {
 if (!S.settings.rc47 && (!S.settings.reciter || S.settings.reciter === 'ar.alafasy')) S.settings.reciter = 'matrood';
 if (!S.settings.rc47 && synced && col) { S.settings.rc47 = 1; touch('settings'); }
 if (S.settings.reciter === 'ar.abdullahalmatrood') S.settings.reciter = 'matrood';
 const rc = S.settings.reciter, ck = 'ayah:' + todayKey() + ':' + rc;
 let v = !random && cget(ck);
 try {
  if (!v) {
   const n = random ? 1 + Math.floor(Math.random() * 6236) : (dayNum() * 7919) % 6236 + 1;
   const mt = rc === 'matrood', j = await getJSON(`https://api.alquran.cloud/v1/ayah/${n}/editions/quran-uthmani,en.sahih${mt ? '' : ',' + encodeURIComponent(rc)}`);
   const [ar, en, au] = j.data;
   v = {ar:ar.text, en:en.text, audio:mt ? MATROOD_URL(ar.surah.number, ar.numberInSurah) : au.audio, sur:ar.surah.englishName, surT:ar.surah.englishNameTranslation, sn:ar.surah.number, an:ar.numberInSurah, rc:mt ? 'Abdullah al-Matrood' : au.edition.englishName};
   if (!random) cset(ck, v);
  }
  AY = v; renderAyah();
 } catch (e) { $('#ayah').innerHTML = '<p class="err">Could not load the verse. Check your connection.</p>'; }
}
function renderAyah() {
 const v = AY; if (!v) return;
 $('#ayah').innerHTML = `<p class="ayah" lang="ar">${esc(v.ar)}</p><p class="tr">${esc(v.en)}</p><div class="ref">Surah ${esc(v.sur)} (${esc(v.surT)}) ${v.sn}:${v.an}</div><audio controls preload="none" src="${esc(httpsOnly(v.audio))}"></audio><p class="note">Recited by ${esc(v.rc)}. <a href="https://quran.com/${v.sn}/${v.an}" target="_blank" rel="noopener">Read the surah on Quran.com</a></p>`;
}
async function fetchHadith(seed) {
 for (let t = 0; t < 8; t++) {
  const c = HADITH[(seed + t) % HADITH.length], n = 1 + ((seed * 31 + t * 977) % c[2]);
  try {
   const j = await getJSON(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-${c[0]}/${n}.min.json`);
   const h = j.hadiths && j.hadiths[0];
   if (!h || !h.text || h.text.trim().length < 30) continue;
   const g = h.grades || [];
   if (g.some(x => /da.?if|weak|maudu|mawdu|fabricat|munkar|shadh|batil/i.test(x.grade || ''))) continue;
   return {text:h.text.trim(), book:c[1], slug:c[0], num:h.hadithnumber, grades:g.map(x => (x.grade || '') + (x.name ? ' (' + x.name + ')' : '')), ref:h.reference};
  } catch (e) {}
 }
 throw new Error('no hadith');
}
async function loadHadith(random) {
 const ck = 'hadith:' + todayKey();
 let v = !random && cget(ck);
 try { if (!v) { v = await fetchHadith(random ? Math.floor(Math.random() * 1e6) : dayNum()); if (!random) cset(ck, v); } HD = v; renderHadith(); }
 catch (e) { $('#hadith').innerHTML = '<p class="err">Could not load a hadith. Check your connection.</p>'; }
}
function renderHadith() {
 const v = HD; if (!v) return;
 const sahihBook = v.slug === 'bukhari' || v.slug === 'muslim';
 $('#hadith').innerHTML = `<p class="had">${esc(v.text)}</p><div>${v.grades.length ? v.grades.map(g => `<span class="grade">${esc(g)}</span>`).join('') : sahihBook ? '<span class="grade">Sahih collection</span>' : ''}</div><div class="ref">${esc(v.book)}, hadith ${esc(v.num)}${v.ref && v.ref.book ? ' (book ' + esc(v.ref.book) + ', hadith ' + esc(v.ref.hadith) + ')' : ''}</div>`;
}
async function loadName() {
 const n = dayNum() % 99 + 1, ck = 'name:' + n;
 let v = cget(ck);
 try { if (!v) { const j = await getJSON('https://api.aladhan.com/v1/asmaAlHusna/' + n); const d = Array.isArray(j.data) ? j.data[0] : j.data; v = {ar:d.name, tr:d.transliteration, en:d.en && d.en.meaning, n:d.number || n}; cset(ck, v); }
  NM = v; $('#nameNum').textContent = v.n + ' of 99'; $('#name99').innerHTML = `<div class="name99"><div class="ar" lang="ar">${esc(v.ar)}</div><div><b>${esc(v.tr)}</b><span class="note" style="margin:0">${esc(v.en || '')}</span></div></div>`;
 } catch (e) { $('#nameCard').hidden = true; }
}
async function loadEvents() {
 if (!PT || EVS) return;
 const hy = +PT.h.year, hm = +PT.h.month.number, hd = +PT.h.day, ck = 'events:' + todayKey();
 let v = cget(ck);
 try {
  if (!v) {
   v = await Promise.all(EVENTS.map(async ([name, d, m]) => {
    const y = (m < hm || (m === hm && d < hd)) ? hy + 1 : hy;
    const j = await getJSON(`https://api.aladhan.com/v1/hToG/${pad(d)}-${pad(m)}-${y}`);
    const [gd, gm, gy] = j.data.gregorian.date.split('-').map(Number);
    return {name, hijri:d + ' ' + (j.data.hijri && j.data.hijri.month ? j.data.hijri.month.en : '') + ' ' + y, g:key(new Date(gy, gm - 1, gd))};
   }));
   cset(ck, v);
  }
  EVS = v; renderEvents();
 } catch (e) { $('#events').innerHTML = '<p class="err">Could not load Islamic dates.</p>'; }
}
function renderEvents() {
 if (!EVS) return; const tk = todayKey();
 $('#events').innerHTML = EVS.map(e => ({...e, n:Math.round((fromKey(e.g) - fromKey(tk)) / 864e5)})).filter(e => e.n >= 0).sort((a, b) => a.n - b.n).map(e => `<div class="evr"><div style="flex:1"><b>${esc(e.name)}</b><span>${esc(e.hijri)}, ${fromKey(e.g).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'})}</span></div><div class="d">${e.n === 0 ? 'Today' : e.n}<small>${e.n === 0 ? '' : e.n === 1 ? 'day' : 'days'}</small></div></div>`).join('');
}
function renderSeries() {
 if (!$('#series')) { if (typeof V26 !== 'undefined' && V26) renderListen(); return; }
 const done = S.settings.series || {};
 $('#series').innerHTML = SERIES.map(s => { const d = Math.min(done[s.id] || 0, s.eps), n = Math.min(d + 1, s.eps), fin = d >= s.eps;
  return `<div class="ser"><h3>${esc(s.title)}</h3><div class="by">${esc(s.by)}, ${s.eps} episodes</div><div class="prog"><i style="width:${d / s.eps * 100}%"></i></div><div class="by">${d} of ${s.eps} done</div>${fin ? '<p class="ep">Series complete. Masha Allah.</p>' : `<p class="ep">Today: episode ${n}</p>`}<div class="row">${s.links(n).map(l => `<a class="btn sm" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}${fin ? `<button class="btn sm" data-act="serReset" data-id="${s.id}">Start again</button>` : `<button class="btn sm p" data-act="serDone" data-id="${s.id}">Mark episode ${n} done</button>`}${d ? `<button class="linkb" data-act="serBack" data-id="${s.id}">Undo</button>` : ''}</div></div>`; }).join('') + '<p class="note">YouTube buttons open a search for that episode on YouTube.</p>';
}
function tasbihUI() {
 const D = day(todayKey()), tb = D.tb || 0, ph = tb < 33 ? 0 : tb < 66 ? 1 : 2, c = tb - (ph === 0 ? 0 : ph === 1 ? 33 : 66), len = TASBIH[ph][2];
 $('#tphr').textContent = TASBIH[ph][0]; $('#tbn').textContent = c; $('#tsub').textContent = TASBIH[ph][1] + ', of ' + len;
 $('#tring').style.strokeDashoffset = 653.5 * (1 - c / len); $('#tTotal').textContent = (D.tasbih || 0) + ' today';
}
function loadDeen() { renderSeries(); renderYt(); ytAll(); renderDeenBooks(); ytApi().catch(() => {}); tasbihUI(); if (!PT) loadPrayer(); else { renderPrayer(); loadQibla(); loadEvents(); } if (!AY) loadAyah(); if (!HD) loadHadith(); if (!NM) loadName(); }

/* ---------- EXPLORE ---------- */
const PTOPICS_DEF = [
 ['dh', 'Digital health in cancer', '("digital health"[ti] OR "digital intervention*"[ti] OR "digital tool*"[ti] OR mHealth[ti] OR "mobile health"[ti] OR "mobile app*"[ti] OR smartphone*[ti] OR telehealth[ti] OR telemedicine[ti] OR telemonitoring[ti] OR eHealth[ti] OR "patient portal*"[ti] OR "remote monitoring"[ti] OR "remote symptom monitoring"[ti] OR "web-based"[ti] OR "virtual care"[ti] OR wearable*[ti]) AND (cancer[tiab] OR oncolog*[tiab])'],
 ['care', 'Oncology care and symptoms', '(symptom*[ti] OR "supportive care"[ti] OR survivor*[ti] OR "patient-reported"[ti] OR nurs*[ti] OR "quality of life"[ti] OR palliative[ti]) AND (cancer[ti] OR oncolog*[ti] OR chemotherapy[ti])'],
 ['eq', 'Cancer disparities and immigrants', '(cancer[ti] OR oncolog*[ti]) AND (disparit*[ti] OR equity[ti] OR inequit*[ti] OR immigrant*[ti] OR "social determinants"[ti] OR rural[ti] OR "digital divide"[ti])'],
 ['glob', 'Global oncology and Africa', '(cancer[ti] OR oncolog*[ti]) AND (Africa*[ti] OR Ghana*[ti] OR "low- and middle-income"[ti] OR LMIC*[ti] OR "low-income"[ti] OR "resource-limited"[ti] OR global[ti])'],
 ['gh', 'Global health', '"global health"[ti] OR ("global health"[tiab] AND (digital[ti] OR equity[ti] OR Africa*[ti]))']];
const PTOPICS_GET = () => CUST().topics.map(t => [t.id, t.name, t.q]);
const PREQ = 'preprint[pt] AND (cancer[ti] OR oncolog*[ti]) AND ("digital health"[ti] OR telehealth[ti] OR disparit*[ti] OR symptom*[ti] OR survivor*[ti] OR Africa*[ti] OR equity[ti] OR global[ti])';
const CALLQ2 = '("call for papers"[ti] OR "call for manuscripts"[ti] OR "call for abstracts"[ti] OR "call for submissions"[ti] OR "call for expressions"[ti] OR "special issue"[ti] OR "special collection"[ti] OR "annual meeting"[ti] OR congress[ti] OR symposium[ti] OR conference[ti] OR summit[ti] OR "meeting abstracts"[ti]) AND (cancer[ti] OR oncolog*[ti] OR "digital health"[ti] OR "global health"[ti] OR informatics[ti] OR nursing[ti] OR telehealth[ti] OR "health equity"[ti] OR disparit*[ti])';
const PM_NOT = ' NOT ("published erratum"[pt] OR comment[pt] OR "expression of concern"[pt] OR "retracted publication"[pt])';
const BTOPICS = [['digital health', 'Digital health'], ['cancer', 'Cancer and oncology'], ['global health', 'Global health'], ['nursing', 'Nursing'], ['public health', 'Public health'], ['islam', 'Islam'], ['africa history', 'African history'], ['biography', 'Biography']];
const OPPS = {
 conf:[['AMIA Annual Symposium', 'Informatics papers, posters and podium abstracts', 'https://amia.org', 'abstract'],
  ['AMIA Informatics Summit', 'Clinical and translational informatics', 'https://amia.org', 'abstract'],
  ['ASCO Annual Meeting', 'Oncology abstracts, including care delivery and equity', 'https://www.asco.org', 'abstract'],
  ['ONS Congress', 'Oncology nursing research abstracts', 'https://www.ons.org', 'abstract'],
  ['MASCC/ISOO Annual Meeting', 'Supportive cancer care and symptoms', 'https://mascc.org', 'abstract'],
  ['AACR Science of Cancer Health Disparities', 'Cancer disparities research', 'https://www.aacr.org', 'abstract'],
  ['AORTIC Conference', 'Cancer in Africa', 'https://aortic-africa.org', 'abstract'],
  ['UICC World Cancer Congress', 'Global cancer control', 'https://www.worldcancercongress.org', 'abstract'],
  ['CUGH Global Health Conference', 'Global health research and education', 'https://www.cugh.org', 'abstract'],
  ['Midwest Nursing Research Society', 'Nursing research in the Midwest', 'https://mnrs.org', 'abstract']],
 jour:[['JMIR Cancer', 'Digital health in cancer care', 'https://cancer.jmir.org', 'article'],
  ['JCO Global Oncology', 'Oncology in resource-limited settings', 'https://ascopubs.org/journal/go', 'article'],
  ['JAMIA', 'Biomedical and health informatics', 'https://academic.oup.com/jamia', 'article'],
  ['Supportive Care in Cancer', 'Symptoms, survivorship, supportive care', 'https://link.springer.com/journal/520', 'article'],
  ['Cancer Nursing', 'Oncology nursing research', 'https://journals.lww.com/cancernursingonline', 'article']],
 fund:[['Rackham Graduate School funding', 'U-M graduate research, travel and international student funding', 'https://rackham.umich.edu/funding', 'grant']]};
const SCHOL = [
 ['doc', 'Oncology Nursing Foundation Doctoral Scholarship', '$7,500 for RNs in a PhD or DNP program committed to oncology nursing', 'https://www.onfgivesback.org/funding-for-nurses/education/doctoral-scholarships', 'Check the page for the current cycle'],
 ['doc', 'NCI F99/K00 Predoc to Postdoc Transition Award', 'Dissertation plus postdoc support for cancer research PhD students in years 3 to 4; your school nominates', 'https://www.cancer.gov/grants-training/training/funding/f99', 'Federal, but open to student visa holders'],
 ['doc', 'Rackham International Student Fellowship', 'For international Rackham students who may be ineligible for other support; your program nominates', 'https://rackham.umich.edu/funding/rackham-international-student-fellowships', 'Ask your program director'],
 ['res', 'Rackham Graduate Student Research Grant', 'Research costs toward your degree, for precandidates and candidates', 'https://rackham.umich.edu/funding/rackham-graduate-student-research-grant/', ''],
 ['res', 'Rackham International Research Award', 'Degree research outside the US, such as fieldwork in Ghana', 'https://rackham.umich.edu/funding/rackham-international-research-awards/', ''],
 ['res', 'Sigma nursing research grants', 'Small grants up to $5,000 and co-sponsored grants, including MNRS', 'https://sigmanursing.org/grants', ''],
 ['travel', 'ONS Congress scholarships', 'Registration, travel and per diem for ONS Congress', 'https://www.ons.org/career-development/grants-scholarships', ''],
 ['travel', 'ASCO Annual Meeting Merit Awards (Conquer Cancer)', 'For student and trainee first authors; request it when you submit your abstract', 'https://society.asco.org/node/61901', ''],
 ['travel', 'AMIA LEAD Fund trainee scholarships', 'Part of AMIA Annual Symposium registration for trainees', 'https://amia.org/about-amia/amia-awards/amia-leadership-and-education-awards-donation-lead-fund/lead-fund-trainee', ''],
 ['travel', 'AMIA Student Volunteer Program', 'Free symposium registration for student members who volunteer', 'https://amia.org/membership/student-center/student-volunteer-opportunities', ''],
 ['glob', 'Fogarty LAUNCH global health fellowship', 'One year of mentored global health research through NIH Fogarty consortia', 'https://www.fic.nih.gov/Programs/Pages/scholars-fellows-global-health.aspx', 'Predoc eligibility for international students varies by consortium; Ghanaian citizens with a US doctorate can apply later as postdocs'],
 ['glob', 'UICC Technical Fellowships', 'Two weeks to two months of cancer control training abroad; nurses are eligible', 'https://www.uicc.org/what-we-do/capacity-building/fellowships/technical-fellowships', '']];
const SGRP = [['all', 'All'], ['doc', 'Doctoral'], ['res', 'Research grants'], ['travel', 'Conference travel'], ['glob', 'Global health']];
let sgrp = 'all';
const SCHL = () => [...SCHOL, ...CUST().opps.filter(o => o.g === 'schol').map(o => ['all', o.name, o.note || 'Added by you', o.url, ''])];
function renderSchol() {
 $('#sgrp').innerHTML = SGRP.map(g => `<button data-act="sgrp" data-g="${g[0]}" class="${g[0] === sgrp ? 'on' : ''}">${g[1]}</button>`).join('');
 const SL = SCHL().map((o, i) => [o, i]).filter(([o]) => sgrp === 'all' || o[0] === sgrp);
 $('#schol').innerHTML = cap('schol', SL).map(([o, i]) => `<div class="op"><div><b>${esc(o[1])}</b><span>${esc(o[2])}</span>${o[4] ? `<em class="elig">${esc(o[4])}</em>` : ''}</div><div class="row"><a class="btn sm" href="${esc(o[3])}" target="_blank" rel="noopener">Open</a><button class="btn sm p" data-act="trackSch" data-i="${i}">Track</button></div></div>`).join('') + moreBtn('schol', SL.length);
}
/* curated shelves: availability looked up in Open Library, with U-M Library as the fallback */
const SHELVES = {
 classics:[['The 48 Laws of Power', 'Robert Greene'], ['The 7 Habits of Highly Effective People', 'Stephen R. Covey'], ['How to Win Friends and Influence People', 'Dale Carnegie'], ['Atomic Habits', 'James Clear'], ['Deep Work', 'Cal Newport'], ['Thinking, Fast and Slow', 'Daniel Kahneman'], ["Man's Search for Meaning", 'Viktor E. Frankl'], ['Mindset', 'Carol S. Dweck'], ['Outliers', 'Malcolm Gladwell'], ['Mastery', 'Robert Greene'], ['Essentialism', 'Greg McKeown'], ['Grit', 'Angela Duckworth'], ['The Art of War', 'Sun Tzu'], ['Meditations', 'Marcus Aurelius'], ['Things Fall Apart', 'Chinua Achebe'], ['Long Walk to Freedom', 'Nelson Mandela'], ['The Alchemist', 'Paulo Coelho'], ['Sapiens', 'Yuval Noah Harari'], ['The Muqaddimah', 'Ibn Khaldun'], ['The Sealed Nectar', 'Safiur Rahman Mubarakpuri']],
 methods:[['JBI Manual for Evidence Synthesis', 'Aromataris and colleagues (JBI)', 'https://synthesismanual.jbi.global', 'Scoping and systematic reviews. Free online'], ['Cochrane Handbook for Systematic Reviews of Interventions', 'Higgins, Thomas and colleagues', 'https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current', 'Systematic reviews. Free online'], ['Systematic Approaches to a Successful Literature Review', 'Andrew Booth, Anthea Sutton, Diana Papaioannou'], ['Research Design: Qualitative, Quantitative, and Mixed Methods Approaches', 'John W. Creswell, J. David Creswell'], ['Designing and Conducting Mixed Methods Research', 'John W. Creswell, Vicki L. Plano Clark'], ['Qualitative Inquiry and Research Design', 'John W. Creswell, Cheryl N. Poth'], ['Thematic Analysis: A Practical Guide', 'Virginia Braun, Victoria Clarke'], ['The Coding Manual for Qualitative Researchers', 'Johnny Saldana'], ['Nursing Research: Generating and Assessing Evidence for Nursing Practice', 'Denise F. Polit, Cheryl Tatano Beck'], ['Methods for Community-Based Participatory Research for Health', 'Barbara A. Israel and colleagues'], ['Multilevel and Longitudinal Modeling Using Stata', 'Sophia Rabe-Hesketh, Anders Skrondal'], ['Applied Longitudinal Data Analysis', 'Judith D. Singer, John B. Willett'], ['Health Behavior: Theory, Research, and Practice', 'Karen Glanz, Barbara K. Rimer, K. Viswanath'], ['Writing Your Journal Article in Twelve Weeks', 'Wendy Laura Belcher'], ['How to Write and Publish a Scientific Paper', 'Barbara Gastel, Robert A. Day']]};
let OLC = (() => { try { return JSON.parse(localStorage.getItem('olcache')) || {}; } catch (e) { return {}; } })();
const umLink = (t, au) => 'https://search.lib.umich.edu/catalog?query=' + encodeURIComponent(t + ' ' + String(au || '').split(/,| and /)[0]);
async function olLookup(t, au) {
 const k = t + '|' + au; if (OLC[k] && OLC[k].at && Date.now() - OLC[k].at < 30 * 864e5) return OLC[k];
 const j = await getJSON('https://openlibrary.org/search.json?title=' + encodeURIComponent(t) + '&author=' + encodeURIComponent(String(au).split(/,| and /)[0]) + '&fields=key,ebook_access,cover_i&limit=1');
 const d = (j.docs || [])[0] || {}; OLC[k] = {key:d.key || '', acc:d.ebook_access || 'no_ebook', cover:d.cover_i || null, at:Date.now()};
 try { localStorage.setItem('olcache', JSON.stringify(OLC)); } catch (e) {}
 return OLC[k];
}
function shelfRow(b) {
 const [t, au, free, note] = b, o = OLC[t + '|' + au];
 let badge, href;
 if (free) { badge = ['free', 'Free online']; href = free; }
 else if (o && o.key && o.acc === 'public') { badge = ['free', 'Free to read']; href = 'https://openlibrary.org' + o.key; }
 else if (o && o.key && o.acc === 'borrowable') { badge = ['borrow', 'Borrow free']; href = 'https://openlibrary.org' + o.key; }
 else if (o) { badge = ['lib', 'U-M Library']; href = umLink(t, au); }
 else { badge = ['chk', 'Checking']; href = umLink(t, au); }
 const cover = o && o.cover ? `<img src="https://covers.openlibrary.org/b/id/${encodeURIComponent(o.cover)}-S.jpg" alt="" loading="lazy">` : '<img alt="">';
 return `<div class="bi">${cover}<div><b>${esc(t)}</b><span>${esc(au)}${note ? ' · ' + esc(note) : ''}</span>${badge[0] === 'free' || badge[0] === 'borrow' ? (free ? '' : `<a class="linkb" style="font-size:12px" href="${esc(umLink(t, au))}" target="_blank" rel="noopener">Or U-M Library</a>`) : ''}</div><a class="acc ${badge[0]}" style="margin:0;text-decoration:none" href="${esc(href)}" target="_blank" rel="noopener">${badge[1]}</a></div><button class="ic add" data-x="libAddCur" data-t="${esc(t)}" data-a="${esc(au)}" data-u="${esc(free || '')}" data-c="${DEEN_BOOKS.some(x => x[0] === t) ? 'islamic' : SHELVES.methods.some(x => x[0] === t) ? 'research' : 'growth'}" aria-label="Add ${esc(t)} to your shelf">+</button>`;
}
const shelfBusy = {};
async function renderShelf(k) {
 const L = [...SHELVES[k], ...CUST().books.filter(x => x.s === k).map(x => [x.t, x.a])], el = $('#shelf-' + k); if (!el) return;
 const draw = () => { el.innerHTML = cap(k, L).map(shelfRow).join('') + moreBtn(k, L.length); };
 draw();
 if (shelfBusy[k]) return; shelfBusy[k] = true;
 for (const b of cap(k, L)) { if (b[2] || OLC[b[0] + '|' + b[1]]) continue; try { await olLookup(b[0], b[1]); } catch (e) { OLC[b[0] + '|' + b[1]] = {acc:'no_ebook', at:0}; } draw(); }
 shelfBusy[k] = false;
}

/* ---------- news for an international student, and Ghana ---------- */
const FR_SKIP = /information collection|currently approved collection|without change|privacy act|sunshine act|meeting|agency forms undergoing/i;
async function frUpdate(force) {
 const k = 'nfr'; if (feedBusy[k] || (!force && !feedDue(k))) return; feedBusy[k] = true;
 try {
  const u = 'https://www.federalregister.gov/api/v1/documents.json?per_page=40&order=newest&fields[]=title&fields[]=type&fields[]=html_url&fields[]=publication_date&fields[]=document_number&fields[]=agencies&conditions[agencies][]=u-s-citizenship-and-immigration-services&conditions[agencies][]=u-s-immigration-and-customs-enforcement';
  const j = await getJSON(u);
  feedMerge(k, (j.results || []).filter(x => x.title && x.html_url && !FR_SKIP.test(x.title)).map(x => ({id:'f' + x.document_number, t:x.title, au:'', j:(x.type || 'Notice') + ' · ' + ((x.agencies || []).map(a => a.raw_name || a.name).filter(Boolean).slice(-1)[0] || 'Federal Register'), d:x.publication_date || '', url:x.html_url})));
 } finally { feedBusy[k] = false; }
}
let nSel = {}, NERR = {};
function renderNews() {
 const A = CUST().news, regs = [...new Set(A.map(a => a.r))];
 $('#newsCards').innerHTML = regs.map(r => `<section class="card"><div class="ch"><h2>${esc((REGIONS[r] || REGIONS.US)[0])}</h2><button class="linkb" data-act="newsRefresh">Check now</button></div><p class="note" id="nst-${r}" style="margin:-6px 0 8px"></p><div class="topics">${A.filter(a => a.r === r).map(a => `<button data-act="nPick" data-r="${r}" data-id="${esc(a.id)}" class="${(nSel[r] || A.find(x => x.r === r).id) === a.id ? 'on' : ''}">${esc(a.name)}</button>`).join('')}</div><div class="papers" id="nl-${r}"></div></section>`).join('') || '<section class="card"><p class="empty">No news alerts. Add some in Settings, Customize.</p></section>';
 regs.forEach(r => { const a = A.find(x => x.id === (nSel[r] || A.find(y => y.r === r).id)) || A.find(x => x.r === r), k = alertKey(a), v = feedList(k), el = $('#nl-' + r);
  el.innerHTML = v.length ? v.slice(0, PSHOW[k] || PER()).map(p => paperRow(p)).join('') + (v.length > (PSHOW[k] || PER()) ? `<button class="btn sm" data-act="pMore2" data-k="${esc(k)}" style="margin-top:8px">Show more (${v.length - (PSHOW[k] || PER())})</button>` : '') : (feedBusy[k] ? '<p class="loading">Loading</p>' : (NERR[a.id] ? `<p class="err">Could not load this right now. <a href="https://news.google.com/search?q=${encodeURIComponent(a.q)}&${(REGIONS[a.r] || REGIONS.US)[1]}" target="_blank" rel="noopener">Open in Google News</a></p>` : '<p class="empty">No stories in the last week.</p>'));
  $('#nst-' + r).textContent = (FEED.fail && FEED.fail[k] ? 'Could not get new stories just now. ' : '') + feedStamp(k); });
 const v = feedList('nfr'); $('#nfrList').innerHTML = v.length ? v.slice(0, PSHOW.nfr || PER()).map(p => paperRow(p)).join('') + (v.length > (PSHOW.nfr || PER()) ? `<button class="btn sm" data-act="pMore2" data-k="nfr" style="margin-top:8px">Show more (${v.length - (PSHOW.nfr || PER())})</button>` : '') : `<p class="${feedBusy.nfr ? 'loading' : 'empty'}">${feedBusy.nfr ? 'Loading' : 'No recent official notices.'}</p>`;
 $('#nfrStamp').textContent = feedStamp('nfr');
}
async function loadNews(force) {
 const A = CUST().news, regs = [...new Set(A.map(a => a.r))];
 renderNews();
 const jobs = [frUpdate(force).then(renderNews, () => { if (!feedList('nfr').length) $('#nfrList').innerHTML = '<p class="err">Could not load official notices right now.</p>'; })];
 regs.forEach(r => { const a = A.find(x => x.id === (nSel[r] || A.find(y => y.r === r).id)) || A.find(x => x.r === r); NERR[a.id] = false;
  jobs.push(alertUpdate(a, force).then(renderNews, () => { NERR[a.id] = true; renderNews(); })); });
 await Promise.all(jobs);
}

/* ---------- things the user can change in Settings > Customize ---------- */
const DEF_NEWS = [
 {id:'h1b', name:'H-1B', q:'"H-1B" visa', r:'US'},
 {id:'opt', name:'OPT and STEM OPT', q:'"Optional Practical Training" OR "STEM OPT"', r:'US'},
 {id:'gc', name:'Green card and NIW', q:'"national interest waiver" OR "EB-2" OR "green card" immigrants', r:'US'},
 {id:'stud', name:'Student visas', q:'"F-1 visa" OR "student visa" OR "international students"', r:'US'},
 {id:'grad', name:'Graduate school', q:'"graduate students" OR "PhD students" funding OR stipend OR visa', r:'US'},
 {id:'ghtop', name:'Ghana top stories', q:'Ghana', r:'GH'},
 {id:'ghecon', name:'Ghana economy', q:'Ghana economy OR cedi OR inflation OR IMF', r:'GH'},
 {id:'ghhealth', name:'Ghana health', q:'Ghana health OR hospital OR NHIS', r:'GH'},
 {id:'ghedu', name:'Ghana education', q:'Ghana education OR university OR students', r:'GH'}];
const REGIONS = {US:['United States', 'hl=en-US&gl=US&ceid=US:en'], GH:['Ghana', 'hl=en-GH&gl=GH&ceid=GH:en'], GB:['United Kingdom', 'hl=en-GB&gl=GB&ceid=GB:en'], WORLD:['World', 'hl=en-US&gl=US&ceid=US:en']};
const TODAY_CARDS = [['tiles', 'Quick tiles'], ['attention', 'Needs attention'], ['grow', 'Baobab and points'], ['energy', 'Energy check-in'], ['top', 'Top three priorities'], ['tasks', 'Tasks'], ['research', 'Research pipeline'], ['blocks', 'Time blocks'], ['salah', 'Salah'], ['discover', 'Discover (science image and quiz)'], ['boost', 'Boost list'], ['focus', 'Focus timer'], ['habits', 'Habits'], ['evening', 'Evening review']];
const CUST = () => { const c = S.settings.custom || {}; return {news:c.news || DEF_NEWS, topics:c.topics || PTOPICS_DEF.map(t => ({id:t[0], name:t[1], q:t[2]})), opps:c.opps || [], books:c.books || [], per:c.per || 5, hide:c.hide || {}}; };
const setCust = patch => { S.settings.custom = {...(S.settings.custom || {}), ...patch}; touch('settings'); };
const PER = () => CUST().per;
const gnURL = a => 'https://news.google.com/rss/search?q=' + encodeURIComponent(a.q + ' when:3d') + '&' + (REGIONS[a.r] || REGIONS.US)[1] + '&nocache=' + Math.floor(Date.now() / 9e5);
const bnURL = a => 'https://www.bing.com/news/search?format=rss&q=' + encodeURIComponent(a.q) + '&qft=' + encodeURIComponent('sortbydate="1"') + '&cc=' + ({GH:'GH', GB:'GB'}[a.r] || 'US') + '&setlang=en&nocache=' + Math.floor(Date.now() / 9e5);
async function rssJSON(url) {
 const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 12000);
 let r; try { r = await fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(url), {signal:ac.signal, cache:'no-store'}); } finally { clearTimeout(tm); }
 let j = null; try { j = await r.json(); } catch (e) {}
 if (!r.ok || !j || j.status !== 'ok') throw new Error((j && j.message) || ('HTTP ' + r.status));
 return j;
}
const deEnt = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
function newsItems(j, bing) {
 const seen = new Set();
 return (j.items || []).map(x => {
  let url = String(x.link || ''), src = '';
  const t0 = deEnt(String(x.title || ''));
  if (bing) { try { const u = new URL(url); const real = u.searchParams.get('url'); if (real) url = real; src = new URL(url).hostname.replace(/^www\./, ''); } catch (e) {} }
  const m = !bing && t0.match(/^(.*)\s+-\s+([^-]+)$/);
  const ts = x.pubDate ? Date.parse(String(x.pubDate).replace(' ', 'T') + 'Z') || 0 : 0;
  return {t:m ? m[1] : t0, src:m ? m[2].trim() : (src || x.author || ''), url, ts};
 }).filter(x => x.t && /^https:/.test(x.url || '')).filter(x => { const k = x.t.toLowerCase().replace(/\W+/g, ' ').trim(); if (seen.has(k)) return false; seen.add(k); return true; })
  .map(x => ({id:'g' + x.url.split('?')[0].slice(-60), t:x.t, au:'', j:x.src, ts:x.ts, d:x.ts ? new Date(x.ts).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}) : '', url:x.url}));
}
async function alertUpdate(a, force) {
 const k = 'gn:' + a.id + ':' + a.q + ':' + a.r; if (feedBusy[k] || (!force && !feedDue(k))) return; feedBusy[k] = true;
 try {
  let items = [], err = null;
  for (const [fn, bing] of [[bnURL, true], [gnURL, false]]) {
   try { items = newsItems(await rssJSON(fn(a)), bing); if (items.length) break; } catch (e) { err = e; }
  }
  if (!items.length && err) { FEED.fail = FEED.fail || {}; FEED.fail[k] = Date.now(); throw err; }
  if (FEED.fail) delete FEED.fail[k];
  feedMerge(k, items);
 } finally { feedBusy[k] = false; }
}
const alertKey = a => 'gn:' + a.id + ':' + a.q + ':' + a.r;

const OPENC = {};
function renderCustom() {
 const C = CUST(), el = $('#custBody'); if (!el) return;
 const regOpt = r => Object.entries(REGIONS).map(([k, v]) => `<option value="${k}" ${k === r ? 'selected' : ''}>${v[0]}</option>`).join('');
 const sec = (title, help, rows, form) => `<details class="cust" ${OPENC[title] ? 'open' : ''} data-t="${title}"><summary><h3>${title}</h3></summary><p class="note">${help}</p><div class="clist">${rows}</div>${form}</details>`;
 el.innerHTML =
  sec('News alerts', 'Like Google Alerts: a few words, with OR and "quotes" if you need them. New stories appear daily in Explore, News.',
   C.news.map((a, i) => `<div class="crow"><div><b>${esc(a.name)}</b><span>${esc(a.q)} · ${esc((REGIONS[a.r] || REGIONS.US)[0])}</span></div><button class="ic" data-act="cDel" data-l="news" data-i="${i}" aria-label="Remove ${esc(a.name)}">&times;</button></div>`).join(''),
   `<form class="cform" data-l="news"><input name="name" placeholder="Name, e.g. Ghana cancer care" required><input name="q" placeholder="Search words, e.g. Ghana cancer" required><select name="r" aria-label="Region">${regOpt('US')}</select><button class="btn sm p">Add alert</button></form>`) +
  sec('Research topics', 'PubMed searches for Explore, Research. Plain words work; PubMed tags like [ti] work too.',
   C.topics.map((t, i) => `<div class="crow"><div><b>${esc(t.name)}</b><span>${esc(clip(t.q, 90))}</span></div><button class="ic" data-act="cDel" data-l="topics" data-i="${i}" aria-label="Remove ${esc(t.name)}">&times;</button></div>`).join(''),
   `<form class="cform" data-l="topics"><input name="name" placeholder="Name, e.g. Cancer pain apps" required><input name="q" placeholder="Search words, e.g. cancer pain mobile app" required><button class="btn sm p">Add topic</button></form>`) +
  sec('My opportunities', 'Your own conferences, journals, scholarships or funders. They appear in Explore, Calls, with a Track button.',
   C.opps.map((o, i) => `<div class="crow"><div><b>${esc(o.name)}</b><span>${esc({conf:'Conference', jour:'Journal', schol:'Scholarship or fellowship', fund:'Funding'}[o.g] || '')}${o.note ? ' · ' + esc(o.note) : ''}</span></div><button class="ic" data-act="cDel" data-l="opps" data-i="${i}" aria-label="Remove ${esc(o.name)}">&times;</button></div>`).join('') || '<p class="empty">None yet.</p>',
   `<form class="cform" data-l="opps"><input name="name" placeholder="Name" required><input name="url" type="url" placeholder="Link (https://...)" required><input name="note" placeholder="Short note (optional)"><select name="g" aria-label="Type"><option value="conf">Conference</option><option value="jour">Journal</option><option value="schol">Scholarship or fellowship</option><option value="fund">Funding</option></select><button class="btn sm p">Add</button></form>`) +
  sec('My books', 'Add books to the Classics or Research methods shelf. The app checks whether each one is free.',
   C.books.map((b, i) => `<div class="crow"><div><b>${esc(b.t)}</b><span>${esc(b.a)} · ${b.s === 'methods' ? 'Research methods' : 'Classics'}</span></div><button class="ic" data-act="cDel" data-l="books" data-i="${i}" aria-label="Remove ${esc(b.t)}">&times;</button></div>`).join('') || '<p class="empty">None yet.</p>',
   `<form class="cform" data-l="books"><input name="t" placeholder="Title" required><input name="a" placeholder="Author" required><select name="s" aria-label="Shelf"><option value="classics">Classics</option><option value="methods">Research methods</option></select><button class="btn sm p">Add book</button></form>`) +
  `<details class="cust" ${OPENC.Layout ? 'open' : ''} data-t="Layout"><summary><h3>Layout</h3></summary><label class="nchk">Items shown before Show more <select id="cPer">${[3, 5, 8, 10].map(n => `<option ${n === C.per ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
   <p class="note" style="margin:10px 0 4px">Cards on Today</p>${TODAY_CARDS.map(([k, n]) => `<label class="nchk"><input type="checkbox" data-hide="${k}" ${C.hide[k] ? '' : 'checked'}> ${n}</label>`).join('')}</details>` +
  `<div class="row" style="margin-top:6px"><button class="btn sm" data-act="cReset">Reset alerts and topics to the defaults</button></div>`;
}
function applyHide() { const H = CUST().hide; $$('#p-today [data-card]').forEach(s => { s.hidden = !!H[s.dataset.card]; }); }

let tab = 'research', ptopic = 'dh', btopic = 'cancer', PAP = {}, CALLS = null, BK = null, BLIST = null;
function openTab(t) {
 tab = t; $$('#seg button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
 $$('.tab').forEach(x => x.classList.toggle('on', x.id === 't-' + t));
 if (t === 'research') { if (!PTOPICS_GET().some(x => x[0] === ptopic) && PTOPICS_GET()[0]) ptopic = PTOPICS_GET()[0][0]; renderPTopics(); loadPapers(); loadCalls(); }
 if (t === 'opps') { renderOpps(); renderSchol(); loadCallNews(); }
 if (t === 'news') loadNews();
 if (t === 'list') renderList();
}
const EU = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/';
async function pubmed(q, days, n) {
 const s = await getJSON(EU + 'esearch.fcgi?db=pubmed&retmode=json&sort=pub_date&datetype=edat&reldate=' + days + '&retmax=' + n + '&term=' + encodeURIComponent('(' + q + ')' + PM_NOT));
 const ids = (s.esearchresult && s.esearchresult.idlist) || []; if (!ids.length) return [];
 const j = await getJSON(EU + 'esummary.fcgi?db=pubmed&retmode=json&id=' + ids.join(','));
 return ids.map(id => j.result && j.result[id]).filter(Boolean).map(r => {
  const pmc = (r.articleids || []).find(x => x.idtype === 'pmc'), pt = r.pubtype || [];
  return {id:String(r.uid), t:String(r.title || '').replace(/<[^>]+>/g, '').replace(/&lt;[^&]*&gt;/g, '').replace(/\.$/, ''), au:(r.authors || []).slice(0, 3).map(x => x.name).join(', ') + ((r.authors || []).length > 3 ? ' et al.' : ''), j:r.source || '', d:r.pubdate || r.epubdate || '', oa:!!pmc, pr:pt.includes('Preprint'), rv:pt.includes('Review') || pt.includes('Systematic Review'), url:'https://pubmed.ncbi.nlm.nih.gov/' + r.uid + '/'};
 });
}
function renderPTopics() { $('#ptopics').innerHTML = PTOPICS_GET().map(t => `<button data-act="ptopic" data-t="${t[0]}" class="${t[0] === ptopic ? 'on' : ''}">${esc(t[1])}</button>`).join(''); }
/* feed store: daily searches add new items; old ones stay until removed */
const FEED_CAP = 300;
let FEED = (() => { try { return JSON.parse(localStorage.getItem('feed.v2')) || null; } catch (e) { return null; } })() || {lists:{}, last:{}, removed:[]};
if (FEED.lists.fund) { delete FEED.lists.fund; delete FEED.last.fund; delete FEED.last_fund_src; try { localStorage.setItem('feed.v2', JSON.stringify(FEED)); } catch (e) {} }
const feedSave = () => { try { localStorage.setItem('feed.v2', JSON.stringify(FEED)); } catch (e) { FEED.lists = Object.fromEntries(Object.entries(FEED.lists).map(([k, v]) => [k, v.slice(0, 120)])); try { localStorage.setItem('feed.v2', JSON.stringify(FEED)); } catch (x) {} } };
const newsTs = x => x.ts || Date.parse(x.d) || 0;
const feedList = k => { const v = FEED.lists[k] || []; if (!k.startsWith('gn:')) return v; const lim = Date.now() - 14 * 864e5; return v.filter(x => !newsTs(x) || newsTs(x) > lim).sort((a, b) => newsTs(b) - newsTs(a)); };
function feedMerge(k, items) {
 const have = new Set(feedList(k).map(x => x.id)), gone = new Set(FEED.removed), tk = todayKey();
 const fresh = items.filter(x => !have.has(x.id) && !gone.has(x.id)).map(x => ({...x, added:tk}));
 FEED.lists[k] = [...fresh, ...feedList(k)].slice(0, FEED_CAP);
 FEED.last[k] = Date.now(); feedSave(); return fresh.length;
}
const feedDue = k => !FEED.last[k] || toKeyDate(new Date(FEED.last[k])) !== todayKey() || Date.now() - FEED.last[k] > 6 * 36e5;
function toKeyDate(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const FEEDQ = () => ({...Object.fromEntries(PTOPICS_GET().map(t => [t[0], [t[2], 60, 15]])), pre:[PREQ, 120, 10], calls:[CALLQ2, 60, 15]});
const feedBusy = {};
async function feedUpdate(k, force) {
 if (feedBusy[k] || (!force && !feedDue(k))) return null;
 feedBusy[k] = true;
 try { const q = FEEDQ()[k]; const n = feedMerge(k, await pubmed(q[0], q[1], q[2])); return n; }
 finally { feedBusy[k] = false; }
}
function feedStamp(k) { const t = FEED.last[k]; return t ? 'Updated ' + (toKeyDate(new Date(t)) === todayKey() ? 'today' : new Date(t).toLocaleDateString('en-US', {month:'short', day:'numeric'})) + ' at ' + new Date(t).toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'}) : 'Not updated yet'; }
async function loadPapers(force) {
 const k = ptopic; PAP[k] = feedList(k); if (PAP[k].length) renderPapers();
 try { await feedUpdate(k, force); PAP[k] = feedList(k); if (k === ptopic) renderPapers(); }
 catch (e) { if (k === ptopic) { if (PAP[k].length) renderPapers('Could not check for new papers. Showing what you have.'); else $('#papers').innerHTML = '<p class="err">Could not load research right now. Check your connection.</p>'; } }
}
var paperRow = (p, saveKind) => {
 const saved = S.settings.list.some(x => x.id === 'p' + p.id);
 const isNew = itemNew(p);
 return `<div class="pp"><span class="pth" style="--h:${hue(p.j || p.t)}" aria-hidden="true">${esc(initials(p.j || p.t))}</span><div><a class="t" href="${esc(httpsOnly(p.url))}" target="_blank" rel="noopener">${esc(p.t)}</a><div class="m">${[clip(p.au, 70), p.j, p.d].filter(Boolean).map(esc).join(' · ')}</div><div class="bd">${isNew ? '<span class="bdg nw">New</span>' : ''}${p.oa ? '<span class="bdg oa">Free full text</span>' : ''}${p.rv ? '<span class="bdg">Review</span>' : ''}${p.pr ? '<span class="bdg pr">Preprint, not yet peer reviewed</span>' : ''}</div></div><div class="ppa"><button class="ic" data-x="pShare" data-id="${esc(p.id)}" aria-label="Share" style="color:var(--mute)">${icon('share')}</button><button class="ic" data-act="savePaper" data-id="${esc(p.id)}" aria-label="${saved ? 'Saved' : 'Save'}" style="color:${saved ? 'var(--acc)' : 'var(--mute)'}">${saved ? '&#9733;' : '&#9734;'}</button></div><button class="ic xs" data-act="feedDel" data-id="${esc(p.id)}" aria-label="Remove">&times;</button></div>`;
};
function renderPapers(msg) { const v = PAP[ptopic]; $('#pstamp').textContent = feedStamp(ptopic); const nn = (v || []).filter(p => p.added === todayKey()).length;
 if (!v || (!v.length && feedBusy[ptopic])) { $('#papers').innerHTML = '<p class="loading">Loading</p>'; return; }
 $('#papers').innerHTML = (msg ? `<p class="err">${esc(msg)}</p>` : '') + (v.length ? (nn ? `<p class="note" style="margin:0 0 4px">${nn} new today</p>` : '') + v.slice(0, PSHOW[ptopic] || PER()).map(p => paperRow(p)).join('') + (v.length > (PSHOW[ptopic] || PER()) ? `<button class="btn sm" data-act="pMore" style="margin-top:8px">Show more (${v.length - (PSHOW[ptopic] || PER())})</button>` : '') : '<p class="empty">Nothing found yet.</p>'); }
const PSHOW = {};
function renderSideFeed(k, el, empty) { const v = feedList(k); $(el).innerHTML = v.length ? v.slice(0, PSHOW[k] || PER()).map(p => paperRow(p)).join('') + (v.length > (PSHOW[k] || PER()) ? `<button class="btn sm" data-act="pMore2" data-k="${k}" style="margin-top:8px">Show more (${v.length - (PSHOW[k] || PER())})</button>` : '') : `<p class="empty">${empty}</p>`; }
async function loadCalls() {
 renderSideFeed('pre', '#callpapers', 'No new preprints in your areas.');
 try { await feedUpdate('pre'); CALLS = feedList('pre'); renderSideFeed('pre', '#callpapers', 'No new preprints in your areas.'); } catch (e) { if (!feedList('pre').length) $('#callpapers').innerHTML = '<p class="err">Could not load preprints right now.</p>'; }
}
async function loadCallNews() {
 $('#cstamp').textContent = feedStamp('calls'); renderSideFeed('calls', '#callnews', 'Nothing new this week. That is fine; the search runs again tomorrow.');
 try { await feedUpdate('calls'); $('#cstamp').textContent = feedStamp('calls'); renderSideFeed('calls', '#callnews', 'Nothing new this week. That is fine; the search runs again tomorrow.'); } catch (e) { if (!feedList('calls').length) $('#callnews').innerHTML = '<p class="err">Could not check for calls right now.</p>'; }
}
async function feedAll() { for (const k of Object.keys(FEEDQ())) { try { await feedUpdate(k); } catch (e) {} await new Promise(r => setTimeout(r, 900)); } if (page === 'explore') openTab(tab); }
const LSHOW = {};
const moreBtn = (k, total) => total > (LSHOW[k] || PER()) ? `<button class="btn sm" data-act="lMore" data-k="${k}" style="margin-top:4px">Show more (${total - (LSHOW[k] || PER())})</button>` : (LSHOW[k] > PER() ? `<button class="btn sm" data-act="lLess" data-k="${k}" style="margin-top:4px">Show less</button>` : '');
const cap = (k, arr) => arr.slice(0, LSHOW[k] || PER());
const oppL = g => [...OPPS[g], ...CUST().opps.filter(o => o.g === g).map(o => [o.name, o.note || 'Added by you', o.url, g === 'jour' ? 'article' : g === 'fund' ? 'grant' : 'abstract'])];
function renderOpps() {
 const row = (o, g, i) => `<div class="op"><div><b>${esc(o[0])}</b><span>${esc(o[1])}</span></div><div class="row"><a class="btn sm" href="${esc(o[2])}" target="_blank" rel="noopener">Open</a><button class="btn sm p" data-act="trackOpp" data-g="${g}" data-i="${i}">Track</button></div></div>`;
 $('#oppConf').innerHTML = cap('conf', oppL('conf').map((o, i) => row(o, 'conf', i))).join('') + moreBtn('conf', oppL('conf').length);
 $('#oppJour').innerHTML = cap('jour', oppL('jour').map((o, i) => row(o, 'jour', i))).join('') + moreBtn('jour', oppL('jour').length);
 $('#oppFund').innerHTML = oppL('fund').map((o, i) => row(o, 'fund', i)).join('');
}
function renderBTopics() { $('#btopics').innerHTML = BTOPICS.map(t => `<button data-act="btopic" data-t="${esc(t[0])}" class="${t[0] === btopic ? 'on' : ''}">${esc(t[1])}</button>`).join(''); }
const bookAccess = b => b.acc === 'public' ? ['free', 'Free to read', 'https://openlibrary.org' + b.key] : b.acc === 'borrowable' ? ['borrow', 'Free to borrow (Open Library account)', 'https://openlibrary.org' + b.key] : ['lib', 'Not free online: search U-M Library', 'https://search.lib.umich.edu/catalog?query=' + encodeURIComponent(b.title + ' ' + b.authors)];
async function loadBooks(random) {
 const ck = 'books2:' + btopic + ':' + todayKey();
 let v = !random && cget(ck);
 try {
  if (!v) {
   const j = await getJSON('https://openlibrary.org/search.json?q=' + encodeURIComponent(btopic) + '&fields=key,title,author_name,first_publish_year,cover_i,ebook_access,subject&limit=60');
   v = (j.docs || []).filter(d => d.cover_i && d.title).map(d => ({key:d.key, title:d.title, authors:(d.author_name || []).slice(0, 2).join(', '), year:d.first_publish_year, cover:d.cover_i, acc:d.ebook_access || 'no_ebook'}));
   const rank = b => b.acc === 'public' ? 0 : b.acc === 'borrowable' ? 1 : 2; v.sort((p, q) => rank(p) - rank(q));
   cset(ck, v);
  }
  BLIST = v; if (!v.length) throw 0;
  const sd = random ? Math.floor(Math.random() * 1e6) : dayNum(), pool = v.slice(0, Math.min(20, v.length));
  BK = {...pool[(sd * 7) % pool.length]};
  try { const d = await getJSON('https://openlibrary.org' + BK.key + '.json'); let ds = d.description; if (ds && typeof ds === 'object') ds = ds.value; BK.desc = ds ? clip(String(ds).replace(/\r/g, ''), 420) : ''; } catch (e) { BK.desc = ''; }
  renderBook(); renderBookList();
 } catch (e) { $('#book').innerHTML = '<p class="err">Could not load books right now.</p>'; $('#booklist').innerHTML = ''; }
}
function renderBook() {
 const b = BK; if (!b) return; const a = bookAccess(b), saved = S.settings.list.some(x => x.id === 'b' + b.key);
 $('#book').innerHTML = `<div class="pick"><img src="https://covers.openlibrary.org/b/id/${encodeURIComponent(b.cover)}-M.jpg" alt="" loading="lazy"><div><h3>${esc(b.title)}</h3><div class="meta">${esc(b.authors)}${b.year ? ', ' + esc(b.year) : ''}</div><span class="acc ${a[0]}">${esc(a[1])}</span></div></div>${b.desc ? `<p class="syn">${esc(b.desc)}</p>` : ''}<div class="row"><a class="btn sm p" href="${esc(a[2])}" target="_blank" rel="noopener">${a[0] === 'lib' ? 'Search U-M Library' : a[0] === 'free' ? 'Read free' : 'Borrow free'}</a>${a[0] !== 'lib' ? `<a class="btn sm" href="https://search.lib.umich.edu/catalog?query=${encodeURIComponent(b.title + ' ' + b.authors)}" target="_blank" rel="noopener">U-M Library</a>` : ''}<button class="btn sm" data-act="saveBook">${saved ? 'Saved' : 'Save'}</button></div>`;
}
function renderBookList() {
 const v = (BLIST || []).filter(b => !BK || b.key !== BK.key).slice(0, 8);
 $('#booklist').innerHTML = v.map(b => { const a = bookAccess(b); return `<div class="bi"><img src="https://covers.openlibrary.org/b/id/${encodeURIComponent(b.cover)}-S.jpg" alt="" loading="lazy"><div><b>${esc(clip(b.title, 70))}</b><span>${esc(b.authors)}</span></div><a class="acc ${a[0]}" style="margin:0;text-decoration:none" href="${esc(a[2])}" target="_blank" rel="noopener">${a[0] === 'free' ? 'Read' : a[0] === 'borrow' ? 'Borrow' : 'Library'}</a></div>`; }).join('');
}
function renderList() {
 const L = S.settings.list;
 $('#listCount').textContent = L.length ? L.filter(x => !x.done).length + ' to go' : '';
 const kind = k => ({paper:'Paper', book:'Book', anime:'Anime', opp:'Opportunity'})[k] || 'Item';
 $('#mylist').innerHTML = L.length ? L.map(x => `<div class="li ${x.done ? 'done' : ''}">${x.img ? `<img src="${esc(httpsOnly(x.img))}" alt="" loading="lazy">` : ''}<div><b>${esc(x.title)}</b><span>${kind(x.kind)}${x.sub ? ', ' + esc(clip(x.sub, 60)) : ''}</span></div><a class="ic" href="${esc(httpsOnly(x.url))}" target="_blank" rel="noopener" aria-label="Open">&#8599;</a><button class="ic" data-act="listDone" data-id="${esc(x.id)}" aria-label="${x.done ? 'Mark not finished' : 'Mark finished'}">${x.done ? '&#8634;' : '&#10003;'}</button><button class="ic" data-act="listDel" data-id="${esc(x.id)}" aria-label="Remove">&times;</button></div>`).join('') : '<p class="empty">Star papers and save books to keep them here.</p>';
}

/* ---------- YouTube lectures (Deen): newest uploads, refreshed daily ---------- */
const YT_DEFAULT = [
 {id:'rahma', name:'Rahma TV Ghana', note:'Tamale scholars: khutbahs, tafsir and talks', lang:'dag', kind:'channel', ref:'UCbgaSFERqf4x1kpbb_UhtJg'},
 {id:'muktada', name:'Afa Muktada', note:'Ustaz Abdul Muthalib, Tamale', lang:'dag', kind:'channel', ref:'UCGy5teD6-jlofsSYo2MtqQQ'},
 {id:'islamlog', name:'Islam Log', note:'Afa Saeed, Afa Tanko, Afa Mutala, Doctuur Awal and others', lang:'dag', kind:'channel', ref:'UCAuGiK548ZKOEgMTFyk74fw'},
 {id:'menk', name:'Mufti Menk', note:'Lectures and reminders', lang:'en', kind:'channel', ref:'UCNB_OaI4524fASt8h0IL8dw'},
 {id:'hoblos', name:'Mohamed Hoblos', note:'Talks and reminders', lang:'en', kind:'channel', ref:'UCZ7fLy9XPl_7lpnh8e94wDQ'},
 {id:'qadhi', name:'Yasir Qadhi: Seerah', note:'Full Seerah series', lang:'en', kind:'playlist', ref:'PLAEA99D24CA2F9A8F'}];
const LANGS = {dag:'Dagbani', en:'English', other:'Other'};
let ytFilter = 'all', ytNow = null, ytPlaying = false, YTERR = {};
const ytList = () => [...YT_DEFAULT, ...(S.settings.yt || []).map(x => ({lang:'other', ...x}))];
const ytFeedUrl = s => s.kind === 'channel' ? 'https://www.youtube.com/feeds/videos.xml?channel_id=' + s.ref : 'https://www.youtube.com/feeds/videos.xml?playlist_id=' + s.ref;
const ytVid = u => { const m = String(u || '').match(/(?:v=|youtu\.be\/|\/embed\/|\/shorts\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ''; };
async function ytUpdate(s, force) {
 const k = 'yt:' + s.id; if (s.kind === 'video' || feedBusy[k] || (!force && !feedDue(k))) return;
 feedBusy[k] = true;
 try {
  const j = await rssJSON(ytFeedUrl(s)); YTERR[s.id] = false;
  feedMerge(k, (j.items || []).map(x => { const v = ytVid(x.link) || String(x.guid || '').replace('yt:video:', ''); return v ? {id:'y' + v, v, t:deEnt(x.title || ''), au:s.name, src:s.id, d:String(x.pubDate || '').replace(' ', 'T') + 'Z'} : null; }).filter(Boolean));
 } catch (e) { YTERR[s.id] = true; }
 finally { feedBusy[k] = false; }
}
async function ytAll(force) {
 const L = ytList(); if (!L.some(s => force || feedDue('yt:' + s.id))) return;
 renderYt(); await Promise.all(L.map(s => ytUpdate(s, force))); renderYt();
}
function ytItems() {
 const L = ytList(), pick = ytFilter;
 const srcs = L.filter(s => pick === 'all' || s.id === pick || s.lang === pick);
 let v = [];
 srcs.forEach(s => { if (s.kind === 'video') v.push({id:'y' + s.ref, v:s.ref, t:s.name, au:'Saved video', src:s.id, d:''}); else v.push(...feedList('yt:' + s.id)); });
 const seen = new Set(); v = v.filter(x => !seen.has(x.v) && seen.add(x.v));
 return v.sort((x, y) => String(y.d).localeCompare(String(x.d)));
}
const ytThumb = v => 'https://i.ytimg.com/vi/' + encodeURIComponent(v) + '/hqdefault.jpg';
const ytWhen = d => { if (!d) return ''; const t = new Date(d); if (isNaN(t)) return ''; const days = (Date.now() - t) / 864e5; return days < 1 ? ago(d) : days < 7 ? Math.floor(days) + 'd ago' : t.toLocaleDateString('en-US', {month:'short', day:'numeric', year:t.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'}); };
function ytWatchUrl(s) { return s.kind === 'video' ? 'https://www.youtube.com/watch?v=' + s.ref : s.kind === 'channel' ? 'https://www.youtube.com/channel/' + s.ref + '/videos' : 'https://www.youtube.com/playlist?list=' + s.ref; }
function parseYt(u) {
 u = String(u || '').trim(); let m;
 if ((m = u.match(/[?&]list=([A-Za-z0-9_-]{10,})/))) return {kind:'playlist', ref:m[1]};
 if ((m = u.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/))) return {kind:'video', ref:m[1]};
 if ((m = u.match(/\/channel\/(UC[A-Za-z0-9_-]{22})/)) || (m = u.match(/^(UC[A-Za-z0-9_-]{22})$/))) return {kind:'channel', ref:m[1]};
 if (/youtube\.com\/(@|c\/|user\/)/.test(u)) return {err:'handle'};
 return null;
}
function renderYt() {
 if (!$('#ytbox')) return;
 const L = ytList(); if (ytFilter !== 'all' && !LANGS[ytFilter] && !L.some(s => s.id === ytFilter)) ytFilter = 'all';
 const langs = [...new Set(L.map(s => s.lang))];
 $('#ytchips').innerHTML = [['all', 'Latest'], ...langs.map(l => [l, LANGS[l] || l]), ...L.map(s => [s.id, s.name])].map(([id, n]) => `<button data-act="ytPick" data-id="${esc(id)}" class="${id === ytFilter ? 'on' : ''}">${esc(n)}</button>`).join('');
 const V = ytItems(), cur = (ytNow && V.find(x => x.v === ytNow.v)) || ytNow || V[0];
 const busy = L.some(s => feedBusy['yt:' + s.id]);
 if (ytPlaying && cur) $('#ytbox').innerHTML = '<div class="ytslot"></div>';
 else if (cur) $('#ytbox').innerHTML = `<button class="ytcover yth" data-act="ytPlay" data-v="${esc(cur.v)}" aria-label="Play ${esc(cur.t)}" style="background-image:linear-gradient(180deg,#0000 30%,#000c),url('${esc(ytThumb(cur.v))}')"><i></i><span class="ytmeta"><em>${esc(cur.au)}${cur.d ? ' · ' + esc(ytWhen(cur.d)) : ''}</em><b>${esc(clip(cur.t, 110))}</b></span></button>`;
 else $('#ytbox').innerHTML = `<div class="ytcover"><b>${busy ? 'Loading the newest lectures' : 'No videos yet'}</b><span>${busy ? 'One moment' : 'Tap Refresh, or add a channel below.'}</span></div>`;
 const n = PSHOW.yt || PER(), rest = V.filter(x => !cur || x.v !== cur.v);
 const sel = L.find(s => s.id === ytFilter), custom = sel && (S.settings.yt || []).some(x => x.id === sel.id);
 const errs = L.filter(s => YTERR[s.id] && (ytFilter === 'all' || ytFilter === s.id || ytFilter === s.lang));
 $('#ytlist').innerHTML = rest.slice(0, n).map(x => `<button class="yv" data-act="ytPlay" data-v="${esc(x.v)}"><span class="yth2" style="background-image:url('${esc(ytThumb(x.v))}')"></span><span class="yvt"><b>${esc(clip(x.t, 90))}</b><small>${esc(x.au)}${x.d ? ' · ' + esc(ytWhen(x.d)) : ''}${x.added === todayKey() ? ' <i class="newb">New</i>' : ''}</small></span></button>`).join('')
  + (rest.length > n ? `<button class="btn sm" data-act="ytMore" style="margin-top:8px">Show more (${rest.length - n})</button>` : '')
  + (sel ? `<div class="ytrow"><span class="note" style="margin:0">${esc(sel.note || '')}</span><span><a class="linkb" href="${esc(ytWatchUrl(sel))}" target="_blank" rel="noopener">Open on YouTube</a>${custom ? ` <button class="linkb" data-act="ytDel" data-id="${esc(sel.id)}" style="color:var(--acc)">Remove</button>` : ''}</span></div>` : '')
  + (errs.length ? `<p class="note" style="margin-top:8px">Could not refresh ${esc(errs.map(s => s.name).join(', '))} just now. Showing what was saved.</p>` : '');
 const ks = L.filter(s => s.kind !== 'video').map(s => FEED.last['yt:' + s.id] || 0), last = Math.max(0, ...ks);
 wUI(); requestAnimationFrame(dockPlace);
 $('#ytStamp').textContent = busy ? 'Refreshing' : last ? 'Updated ' + (toKeyDate(new Date(last)) === todayKey() ? 'today' : new Date(last).toLocaleDateString('en-US', {month:'short', day:'numeric'})) + ' at ' + new Date(last).toLocaleTimeString('en-US', {hour:'numeric', minute:'2-digit'}) : '';
}

/* ---------- one player that keeps playing across pages, and counts watch time ---------- */
const YTP = {player:null, ready:false, apiP:null, v:null, au:'', t:'', t0:0, on:false, fb:false};
function ytApi() {
 if (window.YT && YT.Player) return Promise.resolve();
 if (YTP.apiP) return YTP.apiP;
 YTP.apiP = new Promise((res, rej) => {
  const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => rej(new Error('blocked')); document.head.appendChild(s);
  setTimeout(() => rej(new Error('timeout')), 12000);
 });
 YTP.apiP.catch(() => { YTP.apiP = null; });
 return YTP.apiP;
}
function wAdd(sec) {
 sec = Math.round(sec); if (sec <= 0 || sec > 4 * 3600) return;
 const k = todayKey(), D = day(k); D.watch = (D.watch || 0) + sec;
 const ws = {...(D.wsrc || {})}; ws[YTP.au || 'Other'] = (ws[YTP.au || 'Other'] || 0) + sec; D.wsrc = ws;
 touch('d' + k); wUI();
}
const wStart = () => { if (!YTP.on) { YTP.on = true; YTP.t0 = Date.now(); } wUI(); };
const wStop = () => { if (YTP.on) { YTP.on = false; wAdd((Date.now() - YTP.t0) / 1000); } wUI(); };
const wFlush = () => { if (YTP.on) { const n = Date.now(), s = (n - YTP.t0) / 1000; YTP.t0 = n; wAdd(s); } };
setInterval(wFlush, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden) wFlush(); });
addEventListener('pagehide', wFlush);
function wSecs(keys) { return keys.reduce((t, k) => t + ((S.days[k] || {}).watch || 0), 0) + (YTP.on && keys.includes(todayKey()) ? (Date.now() - YTP.t0) / 1000 : 0); }
function wUI() {
 const el = $('#wStat'); if (!el) return;
 const t = todayKey(), wk = [...Array(7)].map((_, i) => addDays(t, -i)), m = Math.round(wSecs([t]) / 60), w = Math.round(wSecs(wk) / 60);
 el.innerHTML = `<span class="wdot ${YTP.on ? 'on' : ''}"></span><b>${dur(m)}</b> watched today<span class="wsep">·</span><b>${dur(w)}</b> in the last 7 days`;
}
function dockPlace() {
 const d = $('#ytDock'); if (!d || d.hidden) return;
 const box = $('#ytbox');
 if (page === 'deen' && box && box.offsetParent) { const r = box.getBoundingClientRect(); d.classList.remove('mini'); d.style.cssText = `left:${r.left + scrollX}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px`; }
 else { d.classList.add('mini'); d.style.cssText = ''; }
}
async function ytOpen(it) {
 if (typeof V26 !== 'undefined' && V26) auPause();
 Object.assign(YTP, {v:it.v, au:it.au, t:it.t});
 const d = $('#ytDock'); d.hidden = false; $('#dockT').textContent = it.t; dockPlace();
 try {
  if (YTP.fb) throw new Error('fallback');
  await ytApi();
  if (YTP.player && YTP.ready) { wStop(); YTP.player.loadVideoById(it.v); return; }
  if (!YTP.player) YTP.player = new YT.Player('ytPlayerEl', {host:'https://www.youtube-nocookie.com', videoId:it.v, playerVars:{autoplay:1, playsinline:1, rel:0, modestbranding:1},
   events:{onReady:e => { YTP.ready = true; try { e.target.playVideo(); } catch (x) {} }, onStateChange:e => { if (e.data === 1) wStart(); else wStop(); }}});
 } catch (e) {
  YTP.fb = true;
  const f = document.createElement('iframe'); f.id = 'ytPlayerEl'; f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(it.v) + '?rel=0&modestbranding=1&playsinline=1&autoplay=1';
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
  $('#ytPlayerEl').replaceWith(f); toast('Playing. Watch time could not be counted for this video.');
 }
}
function ytClose() {
 wStop(); try { if (YTP.player && YTP.ready) YTP.player.stopVideo(); } catch (e) {}
 if (YTP.fb) { const f = $('#ytPlayerEl'); if (f) f.src = 'about:blank'; }
 $('#ytDock').hidden = true; ytPlaying = false; renderYt();
}
addEventListener('resize', dockPlace);

/* reading for the lecture series */
const DEEN_BOOKS = [
 ['The Sealed Nectar', 'Safiur Rahman Mubarakpuri', '', 'Seerah. Goes with the Yasir Qadhi Seerah'],
 ['Muhammad: His Life Based on the Earliest Sources', 'Martin Lings', '', 'Seerah'],
 ['In the Footsteps of the Prophet', 'Tariq Ramadan', '', 'Seerah and its lessons'],
 ['Stories of the Prophets', 'Ibn Kathir', '', 'Goes with the Mufti Menk series'],
 ['Riyad as-Salihin', 'Imam an-Nawawi', 'https://sunnah.com/riyadussalihin', 'Hadith. Free on Sunnah.com'],
 ["Forty Hadith of an-Nawawi", 'Imam an-Nawawi', 'https://sunnah.com/nawawi40', 'Hadith. Free on Sunnah.com'],
 ['Fortress of the Muslim', "Sa'id bin Ali bin Wahf al-Qahtani", '', 'Daily duas and adhkar'],
 ['Purification of the Heart', 'Hamza Yusuf', '', 'Character and the heart'],
 ["Don't Be Sad", 'Aaidh ibn Abdullah al-Qarni', '', 'Hope and patience'],
 ['Reclaim Your Heart', 'Yasmin Mogahed', '', 'Attachment and the heart'],
 ['Being Muslim: A Practical Guide', 'Asad Tarsin', '', 'Belief and worship basics'],
 ['Lost Islamic History', 'Firas Alkhateeb', '', 'Islamic civilization'],
 ['The Ideal Muslim', 'Muhammad Ali al-Hashimi', '', 'Character from Quran and Sunnah'],
 ['Secrets of Divine Love', 'A. Helwa', '', 'Spirituality']];
const dbBusy = {v:false};
async function renderDeenBooks() {
 const el = $('#deenBooks'); if (!el) return;
 const n = LSHOW.dbook || PER(), draw = () => { el.innerHTML = DEEN_BOOKS.slice(0, n).map(shelfRow).join('') + (DEEN_BOOKS.length > n ? `<button class="btn sm" data-act="dbMore" style="margin-top:8px">Show more (${DEEN_BOOKS.length - n})</button>` : ''); };
 draw();
 if (dbBusy.v) return; dbBusy.v = true;
 for (const b of DEEN_BOOKS.slice(0, n)) { if (b[2] || OLC[b[0] + '|' + b[1]]) continue; try { await olLookup(b[0], b[1]); } catch (e) { OLC[b[0] + '|' + b[1]] = {acc:'no_ebook', at:0}; } draw(); }
 dbBusy.v = false;
}
/* starfield for the Explore header */
const stars = (() => {
 let raf = 0, pts = [], cv, cx, w, h;
 const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
 function size() { cv = $('#stars'); const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; cx = cv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  pts = [...Array(Math.round(w * h / 1800))].map(() => ({x:Math.random() * w, y:Math.random() * h, r:Math.random() * 1.4 + .3, s:Math.random() * .25 + .05, p:Math.random() * 6.3})); }
 function draw(t) {
  const g = cx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#0c0b14'); g.addColorStop(.6, '#1b1440'); g.addColorStop(1, '#3a1d52'); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  const neb = cx.createRadialGradient(w * .78, h * .3, 0, w * .78, h * .3, h * 1.1); neb.addColorStop(0, '#ff6a3d33'); neb.addColorStop(1, '#0000'); cx.fillStyle = neb; cx.fillRect(0, 0, w, h);
  pts.forEach(p => { if (!reduce) { p.x -= p.s; if (p.x < 0) p.x = w; } const a = reduce ? .8 : .45 + .45 * Math.sin(t / 700 + p.p); cx.fillStyle = `rgba(255,255,255,${a})`; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.3); cx.fill(); });
  if (!reduce) raf = requestAnimationFrame(draw);
 }
 return {start() { cancelAnimationFrame(raf); size(); raf = requestAnimationFrame(draw); }, stop() { cancelAnimationFrame(raf); }};
})();
addEventListener('resize', () => { if (page === 'explore') stars.start(); });

/* ---------- SETTINGS ---------- */
async function renderSettings() {
 const s = S.settings;
 $('#sCity').value = s.city; $('#sState').value = s.state; $('#sCountry').value = s.country; $('#sMethod').value = String(s.method); $('#sSchool').value = String(s.school);
 syncUI(); applyTheme(); notifyUI(); aiUI(); renderCustom(); $('#sCid').value = S.settings.gClientId || window.GOOGLE_CLIENT_ID || ''; calUI();
 let rcs = cget('reciters');
 if (!rcs) { try { const j = await getJSON('https://api.alquran.cloud/v1/edition?format=audio&language=ar&type=versebyverse'); rcs = j.data.map(e => [e.identifier, e.englishName]); cset('reciters', rcs); } catch (e) { rcs = [['ar.alafasy','Mishary Alafasy']]; } }
 $('#sReciter').innerHTML = [['matrood', 'Abdullah al-Matrood'], ...(rcs || [])].map(r => `<option value="${esc(r[0])}" ${r[0] === s.reciter ? 'selected' : ''}>${esc(r[1])}</option>`).join('');
}

/* ---------- Google Calendar (read only) ---------- */
const GSCOPE = 'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events';
const GCAL = {cals:null, ev:{}, loading:{}, err:''};
const clientId = () => String(window.GOOGLE_CLIENT_ID || S.settings.gClientId || '').trim();
const calWanted = () => { try { return localStorage.getItem('gcalOn') === '1'; } catch (e) { return false; } };
function calToken() { try { const t = JSON.parse(localStorage.getItem('gcalTok')); if (t && t.exp > Date.now() + 30000) return t.tok; } catch (e) {} return null; }
function loadGsi() { return window.google && google.accounts && google.accounts.oauth2 ? Promise.resolve() : loadScript('https://accounts.google.com/gsi/client'); }
function gProvider() { const p = new firebase.auth.GoogleAuthProvider(); GSCOPE.split(' ').forEach(s => p.addScope(s)); return p; }
function saveGTok(cred) {
 const t = cred && cred.accessToken; if (!t) return false;
 try { localStorage.setItem('gcalTok', JSON.stringify({tok:t, exp:Date.now() + 3500e3})); localStorage.setItem('gcalOn', '1'); } catch (e) {}
 GCAL.cals = null; GCAL.ev = {}; GCAL.err = ''; GCAL.needWrite = false; loadCal(sel); calUI(); return true;
}
/* Connect the calendar of the Google account used for sync, without a client ID */
async function calViaSync() {
 const u = window.firebase && firebase.auth().currentUser; if (!u) return false;
 const hasGoogle = (u.providerData || []).some(p => p && p.providerId === 'google.com');
 try {
  const r = hasGoogle ? await u.reauthenticateWithPopup(gProvider()) : await u.linkWithPopup(gProvider());
  if (saveGTok(r && r.credential)) toast('Google Calendar connected'); else toast('Google did not return calendar access. Try again.');
 } catch (x) {
  const c = x.code || '';
  if (/user-mismatch/.test(c)) toast('Pick the same Google account you use for sync, or use Use another account.');
  else if (/credential-already-in-use|provider-already-linked/.test(c)) toast('That Google account is already linked to another sign-in.');
  else if (/popup-blocked|operation-not-supported|web-storage/.test(c)) { hasGoogle ? u.reauthenticateWithRedirect(gProvider()) : u.linkWithRedirect(gProvider()); }
  else toast(authMsg(x));
 }
 return true;
}
function calConnect(selectAccount) {
 if (!selectAccount && window.firebase && firebase.auth && firebase.auth().currentUser) { calViaSync(); return; }
 const cid = clientId();
 if (!cid) { toast(selectAccount ? 'To use a different Google account, paste a client ID in Settings (README Step 7).' : 'Sign in with Google first, or paste a client ID.'); window.SOPEN = 'sync'; location.hash = '#settings'; return; }
 if (!(window.google && google.accounts && google.accounts.oauth2)) { loadGsi().then(() => toast('Ready. Tap Connect again.')).catch(() => toast('Could not reach Google. Check your connection.')); return; }
 const tc = google.accounts.oauth2.initTokenClient({client_id:cid, scope:GSCOPE, prompt:selectAccount ? 'select_account consent' : '',
  callback:r => {
   if (!r || r.error || !r.access_token) { GCAL.err = r && r.error ? r.error : 'not connected'; toast('Calendar not connected: ' + GCAL.err.replace(/_/g, ' ')); calUI(); return; }
   try { localStorage.setItem('gcalTok', JSON.stringify({tok:r.access_token, exp:Date.now() + (+r.expires_in || 3600) * 1000})); localStorage.setItem('gcalOn', '1'); } catch (e) {}
   GCAL.cals = null; GCAL.ev = {}; GCAL.err = ''; GCAL.needWrite = false; toast('Google Calendar connected'); loadCal(sel); calUI();
  },
  error_callback:e => { toast(e && e.type === 'popup_closed' ? 'Google window closed' : 'Google sign-in window was blocked. Try again.'); }});
 tc.requestAccessToken();
}
function calOff() { try { const t = calToken(); if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t, () => {}); localStorage.removeItem('gcalTok'); localStorage.removeItem('gcalOn'); } catch (e) {} GCAL.cals = null; GCAL.ev = {}; calUI(); blocks(); toast('Calendar disconnected'); }
/* tasks to Google Calendar: each task becomes an event in the primary calendar, kept in step */
const gOn = () => S.settings.gTasks !== false;
const gQ = {busy:false, list:[]};
function gEvBody(t, k) {
 const st = fromKey(k); st.setMinutes(t.at || 0); const en = new Date(st.getTime() + (t.dur || TDUR) * 6e4);
 return {summary:(t.done ? '\u2713 ' : '') + t.text, description:'Task from your Daily Planner' + (t.top ? ' (top priority)' : ''), start:{dateTime:st.toISOString()}, end:{dateTime:en.toISOString()}, colorId:t.done ? '8' : '7', extendedProperties:{private:{plannerTask:t.id}}, transparency:'transparent'};
}
function gPush(t, k) {
 if (!t || !gOn() || t.at == null) return;
 t.gk = k; t.gdirty = true;
 if (!calToken()) return;
 gQ.list = gQ.list.filter(x => !(x.t === t)); gQ.list.push({op:'put', t, k}); gRun();
}
function gDel(t) {
 if (!t || !t.ge) return;
 if (!calToken()) { try { const q = JSON.parse(localStorage.getItem('gdelq') || '[]'); q.push(t.ge); localStorage.setItem('gdelq', JSON.stringify(q.slice(-200))); } catch (e) {} return; }
 gQ.list.push({op:'del', ge:t.ge}); gRun();
}
async function gReq(method, url, body) {
 const r = await fetch(url, {method, headers:{Authorization:'Bearer ' + calToken(), 'Content-Type':'application/json'}, body:body ? JSON.stringify(body) : undefined});
 if (r.status === 204) return {};
 if (!r.ok) { const er = new Error('HTTP ' + r.status); er.status = r.status; try { er.body = await r.json(); } catch (x) {} throw er; }
 return r.json();
}
async function gRun() {
 if (gQ.busy) return; gQ.busy = true;
 const base = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
 try {
  while (gQ.list.length && calToken()) {
   const j = gQ.list.shift();
   try {
    if (j.op === 'del') { await gReq('DELETE', base + '/' + encodeURIComponent(j.ge)).catch(e => { if (e.status !== 404 && e.status !== 410) throw e; }); continue; }
    const {t, k} = j; if (!day(k).tasks.includes(t)) continue;
    let ev = null;
    if (t.ge) ev = await gReq('PATCH', base + '/' + encodeURIComponent(t.ge), gEvBody(t, k)).catch(e => { if (e.status === 404 || e.status === 410) return null; throw e; });
    if (!ev || ev.status === 'cancelled') ev = await gReq('POST', base, gEvBody(t, k));
    t.ge = ev.id; delete t.gdirty; delete t.gk; touch('d' + k); GCAL.needWrite = false;
   } catch (e) {
    if (e.status === 401) { try { localStorage.removeItem('gcalTok'); } catch (x) {} break; }
    if (e.status === 403) { GCAL.needWrite = true; calUI(); break; }
   }
  }
 } finally { gQ.busy = false; }
 if (page === 'today') tasks();
}
/* send anything waiting: tasks changed while offline or before the calendar was connected */
function gFlush() {
 if (!calToken() || !gOn()) return;
 try { const q = JSON.parse(localStorage.getItem('gdelq') || '[]'); localStorage.removeItem('gdelq'); q.forEach(ge => gQ.list.push({op:'del', ge})); } catch (e) {}
 const t0 = todayKey();
 Object.keys(S.days).forEach(k => { if (k < addDays(t0, -7)) return; day(k).tasks.forEach(t => { if (t.at != null && (t.gdirty || (!t.ge && !t.done && k >= t0))) { gQ.list = gQ.list.filter(x => x.t !== t); gQ.list.push({op:'put', t, k}); } }); });
 gRun();
}
async function gget(u) { const r = await fetch(u, {headers:{Authorization:'Bearer ' + calToken()}}); if (!r.ok) { const er = new Error('HTTP ' + r.status); er.status = r.status; try { er.body = await r.json(); } catch (x) {} throw er; } return r.json(); }
async function loadCal(k, force) {
 if (!calToken() || (GCAL.ev[k] && !force) || GCAL.loading[k]) return;
 GCAL.loading[k] = true;
 const d0 = fromKey(k), d1 = fromKey(addDays(k, 1));
 try {
  if (!GCAL.cals) { const j = await gget('https://www.googleapis.com/calendar/v3/users/me/calendarList?minAccessRole=reader&maxResults=50'); GCAL.cals = (j.items || []).filter(c => c.selected !== false && !c.hidden).map(c => ({id:c.id, name:c.summaryOverride || c.summary || 'Calendar', color:c.backgroundColor || '#5b7fd6', primary:!!c.primary})); }
  const all = [];
  await Promise.all(GCAL.cals.map(async c => {
   const j = await gget(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(c.id)}/events?singleEvents=true&orderBy=startTime&maxResults=100&timeMin=${encodeURIComponent(d0.toISOString())}&timeMax=${encodeURIComponent(d1.toISOString())}`);
   (j.items || []).forEach(e => {
    if (e.status === 'cancelled' || !e.start || (e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.plannerTask)) return;
    const allDay = !!e.start.date; let s = 0, en = 1440;
    if (!allDay) { const p = new Date(e.start.dateTime), q = new Date(e.end.dateTime); s = p < d0 ? 0 : (p - d0) / 6e4; en = q > d1 ? 1440 : (q - d0) / 6e4; }
    all.push({id:c.id.length + e.id, t:e.summary || '(busy)', s:Math.round(s), e:Math.max(Math.round(s) + 5, Math.round(en)), allDay, cal:c.name, color:c.color, url:e.htmlLink || '', loc:e.location || ''});
   });
  }));
  GCAL.ev[k] = all.sort((p, q) => p.s - q.s); GCAL.err = ''; gFlush();
 } catch (e) {
  if (e.status === 401) { try { localStorage.removeItem('gcalTok'); } catch (x) {} }
  else GCAL.err = e.status === 403 ? 'Google refused access (403). If this is your U-M account, the university may block outside apps.' : 'Could not load calendar events.';
 }
 GCAL.loading[k] = false;
 if (k === sel && page === 'today') blocks(); calUI();
}
const calEvents = k => { if (calToken() && !GCAL.ev[k]) loadCal(k); return GCAL.ev[k] || []; };
function calBar(cev) {
 const el = $('#calbar'); let h = '';
 if (calToken()) {
  const ad = cev.filter(e => e.allDay);
  h = ad.map(e => `<a class="ad" href="${esc(httpsOnly(e.url))}" target="_blank" rel="noopener" style="--c:${esc(e.color)}"><i></i>${esc(clip(e.t, 40))}</a>`).join('');
  if (GCAL.err) h += `<span class="err" style="font-size:12px">${esc(GCAL.err)}</span>`;
 } else if (calWanted()) h = '<span>Google Calendar needs a quick refresh.</span><button class="btn sm" data-act="calConnect">Refresh calendar</button>';
 el.innerHTML = h; el.hidden = !h;
}
function calUI() {
 const tok = calToken(), on = calWanted(), st = $('#calState');
 if (!st) return;
 st.className = 'sync ' + (tok ? 'ok' : on ? 'warn' : '');
 st.querySelector('span').textContent = tok ? 'Connected' + (GCAL.cals ? ': ' + GCAL.cals.length + ' calendar' + (GCAL.cals.length === 1 ? '' : 's') : '') : on ? 'Connected before. Tap Connect calendar to refresh.' : 'Not connected';
 $('#calSwitch').hidden = !tok; $('#calOff').hidden = !on;
 if ($('#sGTasks')) $('#sGTasks').checked = gOn();
 if (GCAL.needWrite && tok) st.querySelector('span').textContent = 'Connected, but tasks cannot be added yet. Tap Connect calendar and allow the planner to manage events.';
 $('#calList').innerHTML = tok && GCAL.cals ? 'Showing: ' + GCAL.cals.map(c => esc(c.name)).join(', ') + (GCAL.err ? `<br><span class="err">${esc(GCAL.err)}</span>` : '') : GCAL.err ? `<span class="err">${esc(GCAL.err)}</span>` : '';
}

/* ---------- export to any calendar (.ics) ---------- */
function download(text, name, type) {
 const blob = new Blob([text], {type}), u = URL.createObjectURL(blob), l = document.createElement('a');
 l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
}
function makeIcs(evts) {
 const p = n => String(n).padStart(2, '0'), dt = (k, m) => k.replace(/-/g, '') + 'T' + p(Math.floor(m / 60)) + p(m % 60) + '00';
 const ie = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
 const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
 const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daily Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
 evts.forEach(e => {
  L.push('BEGIN:VEVENT', 'UID:' + e.uid + '@daily-planner', 'DTSTAMP:' + stamp);
  if (e.allDay) L.push('DTSTART;VALUE=DATE:' + e.k.replace(/-/g, ''), 'DTEND;VALUE=DATE:' + addDays(e.k, 1).replace(/-/g, ''));
  else L.push('DTSTART:' + dt(e.k, e.s), 'DTEND:' + dt(e.k, Math.min(e.e, 1439)));
  L.push('SUMMARY:' + ie(e.t)); if (e.d) L.push('DESCRIPTION:' + ie(e.d)); if (e.url) L.push('URL:' + e.url);
  if (e.alarm != null) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie(e.t), 'TRIGGER:-PT' + e.alarm + 'M', 'END:VALARM');
  (e.alarmDays || []).forEach(d => L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + ie(e.t), 'TRIGGER:-' + (d > 1 ? 'P' + (d - 1) + 'DT15H' : 'PT15H'), 'END:VALARM'));
  L.push('END:VEVENT');
 });
 L.push('END:VCALENDAR');
 return L.join('\r\n') + '\r\n';
}

/* ---------- weekly, monthly and yearly review ---------- */
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const RPROMPTS = {
 week:[['a','What went well this week?'],['b','What did not go as planned, and why?'],['c','What are my top three priorities for next week?']],
 month:[['a','What were my biggest wins this month?'],['b','What should I start, stop or change?'],['c','What is my main focus for next month?']],
 year:[['a','What am I most proud of this year?'],['b','What did I learn, and what would I do differently?'],['c','What are my intentions for next year?']]};
let rp = 'week', rAnchor = todayKey();
const wkStart = k => addDays(k, -((fromKey(k).getDay() + 6) % 7));
function rRange(p, k) {
 const d = fromKey(k);
 if (p === 'week') { const s = wkStart(k), e = addDays(s, 6), sd = fromKey(s), ed = fromKey(e);
  return {s, e, key:'w' + s, label:MON[sd.getMonth()] + ' ' + sd.getDate() + ' to ' + (sd.getMonth() === ed.getMonth() ? '' : MON[ed.getMonth()] + ' ') + ed.getDate() + ', ' + ed.getFullYear(), noun:'week'}; }
 if (p === 'month') { const s = key(new Date(d.getFullYear(), d.getMonth(), 1)), e = key(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return {s, e, key:'m' + s.slice(0, 7), label:d.toLocaleDateString('en-US', {month:'long', year:'numeric'}), noun:'month'}; }
 return {s:d.getFullYear() + '-01-01', e:d.getFullYear() + '-12-31', key:'y' + d.getFullYear(), label:String(d.getFullYear()), noun:'year'};
}
function rShift(p, k, n) { const d = fromKey(k); if (p === 'week') return addDays(k, 7 * n); if (p === 'month') return key(new Date(d.getFullYear(), d.getMonth() + n, 1)); return key(new Date(d.getFullYear() + n, 0, 1)); }
function rDays(r) { const out = [], t = todayKey(); for (let k = r.s; k <= r.e && out.length < 400; k = addDays(k, 1)) out.push({k, past:k <= t}); return out; }
function rStats(r) {
 const days = rDays(r), z = {spent:0, reach:0, days:days.filter(x => x.past).length, tasks:0, done:0, top:0, topDone:0, pray:0, ontime:0, jamaah:0, late:0, missed:0, focus:0, watch:0, wsrc:{}, blocks:{}, blockMin:0, hab:{}, moods:[0, 0, 0, 0, 0], moodN:0, moodSum:0, closed:0, tasbih:0, good:[], active:0, perDay:{}};
 days.forEach(({k, past}) => {
  const D = S.days[k]; if (!D) return;
  const any = (D.tasks || []).length || (D.blocks || []).length || Object.keys(D.habits || {}).length || Object.keys(D.salah || {}).length || D.mood != null || D.focus || D.watch;
  if (any) z.active++;
  const dn = (D.tasks || []).filter(t => t.done).length;
  z.tasks += (D.tasks || []).length; z.done += dn; z.perDay[k] = dn;
  (D.tasks || []).forEach(t => { if (t.top) { z.top++; if (t.done) z.topDone++; } });
  PRAYERS.forEach(n => { const s = stat(D, n); if (s) { z.pray++; z[s] = (z[s] || 0) + 1; } });
  z.focus += D.focus || 0; z.tasbih += D.tasbih || 0; z.watch += D.watch || 0; Object.entries(D.wsrc || {}).forEach(([n, s]) => { z.wsrc[n] = (z.wsrc[n] || 0) + s; }); if (D.closed) z.closed++; (D.spend || []).forEach(x => { if (!x.inc) z.spent += Math.max(0, +x.amt || 0); }); z.reach += (D.calls || []).length;
  (D.blocks || []).forEach(b => { const m = Math.max(0, (b.e || 0) - (b.s || 0)); z.blocks[b.c || 'Other'] = (z.blocks[b.c || 'Other'] || 0) + m; z.blockMin += m; });
  Object.keys(D.habits || {}).forEach(h => { if (D.habits[h]) z.hab[h] = (z.hab[h] || 0) + 1; });
  if (D.mood != null && MOODS[D.mood]) { z.moods[D.mood]++; z.moodN++; z.moodSum += D.mood; }
  (D.good || []).forEach(g => { if (g && g.trim()) z.good.push([k, g.trim()]); });
 });
 return z;
}
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
function delta(cur, prev, unit) {
 if (prev == null || (!cur && !prev)) return '';
 const d = cur - prev; if (!d) return '<i>Same as last ' + rRange(rp, rAnchor).noun + '</i>';
 return `<i class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : '-'}${unit === 'min' ? dur(Math.abs(d)) : Math.abs(d) + (unit || '')} vs last ${rRange(rp, rAnchor).noun}</i>`;
}
function renderReview() {
 const r = rRange(rp, rAnchor), z = rStats(r), t = todayKey(), pr = rRange(rp, rShift(rp, rAnchor, -1));
 const partial = r.e >= t && r.s <= t, span = Math.round((fromKey(t) - fromKey(r.s)) / 864e5);
 if (partial) { const pe = addDays(pr.s, span); if (pe < pr.e) pr.e = pe; }
 const zp = rStats(pr);
 $$('#rseg button').forEach(b => { const on = b.dataset.rp === rp; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
 $('#rLabel').textContent = r.label; $('#rNextB').disabled = r.e >= t;
 if (FUNREADY && $('#rIns')) $('#rIns').innerHTML = insights(rDays(r).filter(x => x.past).map(x => x.k)).map(s => '<p>' + s + '</p>').join('');
 $('#revSub').textContent = z.days ? z.active + ' of ' + z.days + ' days with entries' + (r.e >= t ? ' so far' : '') : 'This ' + r.noun + ' has not started yet.';
 const RV = S.settings.reviews || {};
 const prevKey = rRange(rp, rShift(rp, t, -1));
 $('#rBanner').innerHTML = (r.e >= t && !(RV[prevKey.key] && RV[prevKey.key].a)) && (S.days[prevKey.e] || S.days[prevKey.s]) ? `<div class="rbanner"><span>Your review for last ${r.noun} is not written yet.</span><button class="btn sm p" data-act="rLast">Open it</button></div>` : '';
 const prayPossible = z.days * 5, habN = S.settings.habits.length * z.days, habDone = S.settings.habits.reduce((n, h) => n + (z.hab[h.id] || 0), 0);
 const habDoneP = S.settings.habits.reduce((n, h) => n + (zp.hab[h.id] || 0), 0), habNP = S.settings.habits.length * zp.days;
 $('#rVs').textContent = partial ? 'compared with the same days last ' + r.noun : '';
 $('#rKpis').innerHTML = [
  [z.done + '<small style="font-size:14px;color:var(--mute)"> / ' + z.tasks + '</small>', 'Tasks done (' + pct(z.done, z.tasks) + '%)', delta(z.done, zp.done)],
  [z.topDone + '<small style="font-size:14px;color:var(--mute)"> / ' + z.top + '</small>', 'Top priorities done', delta(z.topDone, zp.topDone)],
  [pct(z.ontime + z.jamaah, prayPossible) + '%', 'Prayers on time or in jamaah', delta(pct(z.ontime + z.jamaah, prayPossible), pct(zp.ontime + zp.jamaah, zp.days * 5), ' pts')],
  [z.jamaah, 'Prayers in jamaah', delta(z.jamaah, zp.jamaah)],
  [dur(z.focus), 'Focused time', delta(z.focus, zp.focus, 'min')],
  [dur(z.watch / 60), 'Islamic lectures watched or heard' + (Object.keys(z.wsrc).length ? '<small style="display:block;font-size:12px;color:var(--mute)">Most: ' + esc(Object.entries(z.wsrc).sort((p, q) => q[1] - p[1])[0][0]) + '</small>' : ''), delta(Math.round(z.watch / 60), Math.round(zp.watch / 60), 'min')],
  [dur(z.blockMin), 'Time planned in blocks', delta(z.blockMin, zp.blockMin, 'min')],
  [pct(habDone, habN) + '%', 'Habits kept', delta(pct(habDone, habN), pct(habDoneP, habNP), ' pts')],
  [z.closed, 'Days closed with a review', delta(z.closed, zp.closed)],
  [money(z.spent, true), 'Spent', ''],
  [z.reach, 'Calls and chats with your people', delta(z.reach, zp.reach)]
 ].map(x => `<div class="kpi"><b>${x[0]}</b><span>${x[1]}</span>${x[2] || ''}</div>`).join('');
 // bars
 let bars;
 if (rp === 'year') { bars = MON.map((m, i) => { const pre = r.s.slice(0, 5) + String(i + 1).padStart(2, '0'); return [m[0], Object.entries(z.perDay).filter(([k]) => k.startsWith(pre)).reduce((n, [, v]) => n + v, 0), pre]; }); }
 else bars = rDays(r).map(({k}) => [rp === 'week' ? 'MTWTFSS'[(fromKey(k).getDay() + 6) % 7] : (fromKey(k).getDate() % 5 === 1 || fromKey(k).getDate() === 1 ? String(fromKey(k).getDate()) : ''), z.perDay[k] || 0, k]);
 const mx = Math.max(1, ...bars.map(b => b[1]));
 $('#rBarsT').textContent = 'Tasks done by ' + (rp === 'year' ? 'month' : 'day'); $('#rBarsS').textContent = z.done ? 'Best: ' + Math.max(...bars.map(b => b[1])) : '';
 $('#rBars').innerHTML = bars.map(b => `<div title="${esc(b[2])}: ${b[1]}"><em class="${b[1] ? '' : 'zero'}" style="height:${b[1] ? Math.max(4, 100 * b[1] / mx) : 2}%"></em><small>${esc(b[0])}</small></div>`).join('');
 // time by category
 const cats = Object.entries(z.blocks).sort((p, q) => q[1] - p[1]), cmax = Math.max(1, ...cats.map(c => c[1]));
 $('#rTimeS').textContent = z.blockMin ? dur(z.blockMin) + ' planned' : '';
 $('#rTime').innerHTML = cats.length ? cats.map(([c, m]) => { const col = (CATS.find(x => x[0] === c) || ['', '#7d7b8c'])[1]; return `<div><span class="t">${esc(c)}</span><span class="tr"><em style="width:${100 * m / cmax}%;background:${col}"></em></span><b>${dur(m)}</b></div>`; }).join('') : '<p class="empty">No time blocks in this ' + r.noun + '.</p>';
 // salah per prayer
 const SC = {ontime:'#1f6f78', jamaah:'#2f8f5b', late:'#d99a1e', missed:'#d0493a'};
 const per = {}; PRAYERS.forEach(n => per[n] = {ontime:0, jamaah:0, late:0, missed:0});
 rDays(r).forEach(({k}) => { const D = S.days[k]; if (D) PRAYERS.forEach(n => { const s = stat(D, n); if (s) per[n][s]++; }); });
 $('#rSalS').textContent = z.pray ? z.pray + ' of ' + prayPossible + ' logged' : '';
 $('#rSal').innerHTML = PRAYERS.map(n => { const v = per[n]; return `<div><span class="t">${n}</span><span class="tr">${Object.keys(SC).map(s => v[s] ? `<em style="width:${100 * v[s] / Math.max(1, z.days)}%;background:${SC[s]}" title="${s}: ${v[s]}"></em>` : '').join('')}</span><b>${v.ontime + v.jamaah}/${z.days}</b></div>`; }).join('');
 // mood
 $('#rMoodL').innerHTML = MOODS.map((m, i) => `<span style="--c:${m[1]}">${m[0]}${z.moods[i] ? ' ' + z.moods[i] : ''}</span>`).join('');
 $('#rMoodS').textContent = z.moodN ? 'Most often: ' + MOODS[z.moods.indexOf(Math.max(...z.moods))][0] : '';
 if (rp === 'year') {
  $('#rMoodT').textContent = 'Year in pixels';
  const y = +r.s.slice(0, 4); let h = '';
  for (let m = 0; m < 12; m++) { h += `<span>${MON[m][0]}</span>`; const nd = new Date(y, m + 1, 0).getDate();
   for (let d = 1; d <= 31; d++) { if (d > nd) { h += '<i class="na"></i>'; continue; } const k = key(new Date(y, m, d)), D = S.days[k], md = D && D.mood != null && MOODS[D.mood];
    h += `<i title="${k}${md ? ': ' + md[0] : ''}" style="${md ? 'background:' + md[1] : ''}${k === t ? ';outline:1.5px solid var(--acc)' : ''}"></i>`; } }
  $('#rMood').innerHTML = `<div class="pix">${h}</div>`;
 } else {
  $('#rMoodT').textContent = rp === 'week' ? 'Mood this week' : 'Mood calendar';
  const lead = rp === 'month' ? (fromKey(r.s).getDay() + 6) % 7 : 0;
  $('#rMood').innerHTML = `<div class="cal7">${'MTWTFSS'.split('').map(c => `<span class="h">${c}</span>`).join('')}${'<span class="d out"></span>'.repeat(lead)}${rDays(r).map(({k}) => { const D = S.days[k], md = D && D.mood != null && MOODS[D.mood], all = D && PRAYERS.every(n => ['ontime', 'jamaah'].includes(stat(D, n)));
   return `<span class="d ${md ? 'm' : ''} ${k === t ? 'today' : ''}" style="${md ? 'background:' + md[1] : ''}" title="${k}${md ? ': ' + md[0] : ''}${all ? ', all five prayers on time' : ''}">${fromKey(k).getDate()}${all ? '<sup>&#9679;&#9679;&#9679;&#9679;&#9679;</sup>' : ''}</span>`; }).join('')}</div><p class="note" style="margin:8px 0 0">Five dots: all five prayers on time or in jamaah.</p>`;
 }
 // habits
 $('#rHab').innerHTML = S.settings.habits.length ? S.settings.habits.map(h => { const n = z.hab[h.id] || 0; let best = 0, cur = 0; rDays(r).forEach(({k}) => { if (S.days[k] && S.days[k].habits && S.days[k].habits[h.id]) { cur++; best = Math.max(best, cur); } else cur = 0; });
  return `<div class="hrow"><span class="t">${esc(h.name)}</span><b>${n} of ${z.days} days · ${pct(n, z.days)}%</b><span class="tr"><em style="width:${pct(n, z.days)}%;background:var(--tealbg)"></em></span>${best > 1 ? `<small>Best streak ${best} days</small>` : ''}</div>`; }).join('') : '<p class="empty">No habits yet.</p>';
 // research
 const R = S.settings.research || [], inR = d => d && d >= r.s && d <= r.e;
 const added = R.filter(x => inR(x.created)), logs = R.flatMap(x => (x.log || []).filter(l => inR(l.d)).map(l => ({...l, title:x.title})));
 const sub = logs.filter(l => l.s === 'Submitted'), acc = logs.filter(l => l.s === 'Accepted'), due = R.filter(x => inR(x.due)).sort((p, q) => p.due < q.due ? -1 : 1);
 $('#rRes').innerHTML = `<div class="kpis" style="margin-bottom:10px"><div class="kpi"><b>${added.length}</b><span>Added</span></div><div class="kpi"><b>${sub.length}</b><span>Submitted</span></div><div class="kpi"><b>${acc.length}</b><span>Accepted</span></div><div class="kpi"><b>${due.length}</b><span>Deadlines</span></div></div>` +
  (due.length ? '<ul class="goods">' + due.slice(0, 8).map(x => `<li><small>Due ${esc(x.due)} · ${esc(x.status || '')}</small>${esc(x.title)}</li>`).join('') + '</ul>' : '') +
  (sub.length || acc.length ? '<ul class="goods" style="margin-top:6px">' + [...acc.map(l => ['Accepted', l]), ...sub.map(l => ['Submitted', l])].slice(0, 8).map(([w, l]) => `<li><small>${w} ${esc(l.d)}</small>${esc(l.title)}</li>`).join('') + '</ul>' : '') +
  '<p class="note" style="margin:8px 0 0">Submitted and accepted counts start from status changes you save from now on.</p>';
 // good things
 const goods = z.good.slice().reverse();
 $('#rGoodS').textContent = goods.length ? goods.length + ' noted' : '';
 $('#rGood').innerHTML = goods.length ? goods.slice(0, rp === 'year' ? 24 : 14).map(([k, g]) => `<li><small>${fromKey(k).toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'})}</small>${esc(g)}</li>`).join('') : '<li>Write three good things in the Evening review on the Today page, and they will gather here.</li>';
 // reflection
 const cur = RV[r.key] || {};
 $('#rReflT').textContent = 'Reflect on this ' + r.noun; $('#rSaved').textContent = cur.at ? 'Saved ' + new Date(cur.at).toLocaleDateString('en-US', {month:'short', day:'numeric'}) : '';
 $('#rRefl').innerHTML = RPROMPTS[rp].map(([id, q]) => `<label for="rq_${id}">${q}</label><textarea id="rq_${id}" data-rk="${r.key}" data-q="${id}">${esc(cur[id] || '')}</textarea>`).join('');
 $$('#rRefl textarea').forEach(el => el.addEventListener('input', e => {
  const k = e.target.dataset.rk, q = e.target.dataset.q; S.settings.reviews = {...(S.settings.reviews || {})};
  S.settings.reviews[k] = {...(S.settings.reviews[k] || {}), [q]:e.target.value, at:Date.now()}; clearTimeout(renderReview.t);
  renderReview.t = setTimeout(() => { touch('settings'); $('#rSaved').textContent = 'Saved'; }, 600);
 }));
}
function reviewText() {
 const r = rRange(rp, rAnchor), z = rStats(r), RV = (S.settings.reviews || {})[r.key] || {}, L = [];
 L.push('Review: ' + r.label, '');
 L.push('Tasks done: ' + z.done + ' of ' + z.tasks + ' (' + pct(z.done, z.tasks) + '%)', 'Top priorities done: ' + z.topDone + ' of ' + z.top, 'Prayers on time or in jamaah: ' + pct(z.ontime + z.jamaah, z.days * 5) + '% (' + z.jamaah + ' in jamaah)', 'Focused time: ' + dur(z.focus), 'Islamic lectures watched: ' + dur(z.watch / 60), 'Planned time: ' + dur(z.blockMin));
 Object.entries(z.blocks).sort((p, q) => q[1] - p[1]).forEach(([c, m]) => L.push('  ' + c + ': ' + dur(m)));
 S.settings.habits.forEach(h => L.push('Habit, ' + h.name + ': ' + (z.hab[h.id] || 0) + ' of ' + z.days + ' days'));
 if (z.good.length) { L.push('', 'Good things:'); z.good.slice(-10).forEach(([k, g]) => L.push('  ' + k + ': ' + g)); }
 RPROMPTS[rp].forEach(([id, q]) => { if (RV[id]) L.push('', q, RV[id]); });
 return L.join('\n');
}

/* ---------- AI assistant (Groq) ---------- */
/* Secrets (API key, chat history) are encrypted with a device key that cannot be read out of the browser.
   They never enter S, so they are never synced, backed up or exported. */
const SEC = (() => {
 let keyP = null;
 const idb = () => new Promise((res, rej) => { const r = indexedDB.open('planner-sec', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
 function ck() {
  if (keyP) return keyP;
  keyP = (async () => {
   const db = await idb();
   const got = await new Promise((res, rej) => { const t = db.transaction('k').objectStore('k').get('main'); t.onsuccess = () => res(t.result); t.onerror = () => rej(t.error); });
   if (got) return got;
   const k = await crypto.subtle.generateKey({name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']);
   await new Promise((res, rej) => { const t = db.transaction('k', 'readwrite'); t.objectStore('k').put(k, 'main'); t.oncomplete = res; t.onerror = () => rej(t.error); });
   return k;
  })();
  keyP.catch(() => { keyP = null; });
  return keyP;
 }
 const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); };
 const unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
 const ok = () => !!(window.crypto && crypto.subtle && window.indexedDB);
 async function put(name, val) { const k = await ck(), iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, k, new TextEncoder().encode(JSON.stringify(val))); localStorage.setItem('sec.' + name, b64(iv) + '.' + b64(ct)); }
 async function get(name) { const s = localStorage.getItem('sec.' + name); if (!s) return null; try { const [iv, ct] = s.split('.'); const k = await ck(); const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb(iv)}, k, unb(ct)); return JSON.parse(new TextDecoder().decode(pt)); } catch (e) { return null; } }
 const del = name => { try { localStorage.removeItem('sec.' + name); } catch (e) {} };
 const has = name => { try { return !!localStorage.getItem('sec.' + name); } catch (e) { return false; } };
 return {put, get, del, has, ok};
})();

/* planner actions the assistant may take (add only; nothing is deleted or sent anywhere) */
const AI_TOOLS = [
 {type:'function', function:{name:'add_task', description:'Add a task to the planner on a given day.', parameters:{type:'object', properties:{
  text:{type:'string', description:'The task, short and clear'}, date:{type:'string', description:'YYYY-MM-DD; today if not given'},
  top_priority:{type:'boolean', description:'True only if the user calls it a top priority'},
  after_prayer:{type:'string', enum:['fajr', 'morning', 'dhuhr', 'asr', 'maghrib', 'isha'], description:'Prayer window the task belongs to, if the user says so'},
  time:{type:'string', description:'24-hour HH:MM if the user gives a time; otherwise leave out and the planner picks the next free time'}, minutes:{type:'integer', description:'How long it takes, if the user says'}}, required:['text']}}},
 {type:'function', function:{name:'add_time_block', description:'Add a time block (scheduled time) on a given day.', parameters:{type:'object', properties:{
  title:{type:'string'}, date:{type:'string', description:'YYYY-MM-DD; today if not given'}, start:{type:'string', description:'24-hour HH:MM'}, end:{type:'string', description:'24-hour HH:MM'},
  category:{type:'string', enum:['Research', 'Writing', 'Class', 'Meeting', 'Personal', 'Ibadah', 'Break']}}, required:['title', 'start', 'end']}}},
 {type:'function', function:{name:'add_research_item', description:'Add an item to the research pipeline (application, article, grant, abstract or other submission).', parameters:{type:'object', properties:{
  title:{type:'string'}, type:{type:'string', enum:['application', 'article', 'grant', 'abstract', 'other']},
  status:{type:'string', enum:['Idea', 'Drafting', 'Ready to submit', 'Submitted', 'Under review', 'Revise and resubmit', 'Accepted', 'Declined']},
  due:{type:'string', description:'Deadline YYYY-MM-DD'}, venue:{type:'string', description:'Journal, conference, funder or program'}, link:{type:'string'}}, required:['title']}}},
 {type:'function', function:{name:'complete_task', description:'Mark an existing task as done.', parameters:{type:'object', properties:{
  text:{type:'string', description:'Words from the task as it appears in the planner'}, date:{type:'string', description:'YYYY-MM-DD; today if not given'}}, required:['text']}}},
 {type:'function', function:{name:'add_news_alert', description:'Add a news alert (Google News keywords) shown in Explore, News.', parameters:{type:'object', properties:{name:{type:'string'}, query:{type:'string', description:'Search words; OR and quotes allowed'}, region:{type:'string', enum:['US', 'GH', 'GB', 'WORLD']}}, required:['name', 'query']}}},
 {type:'function', function:{name:'add_research_topic', description:'Add a PubMed research topic shown in Explore, Research.', parameters:{type:'object', properties:{name:{type:'string'}, query:{type:'string', description:'PubMed search words'}}, required:['name', 'query']}}},
 {type:'function', function:{name:'add_habit', description:'Add a habit to track every day.', parameters:{type:'object', properties:{name:{type:'string'}}, required:['name']}}}];
const okDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') && !isNaN(fromKey(d)) ? d : todayKey();
const hm = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})/); if (!m) return null; const v = +m[1] * 60 + +m[2]; return v >= 0 && v <= 1440 ? v : null; };
const niceDay = k => k === todayKey() ? 'today' : k === addDays(todayKey(), 1) ? 'tomorrow' : fromKey(k).toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'});
function aiRunTools(calls) {
 const snap = {days:{}, settings:JSON.stringify(S.settings)}, done = [], touched = new Set();
 const grab = k => { if (!(k in snap.days)) snap.days[k] = S.days[k] ? JSON.stringify(S.days[k]) : null; };
 calls.slice(0, 12).forEach(c => {
  let p = {}; try { p = JSON.parse(c.function.arguments || '{}'); } catch (e) { done.push({ok:false, msg:'Could not read the request for ' + c.function.name}); return; }
  const n = c.function.name;
  try {
   if (n === 'add_task') {
    const k = okDate(p.date), text = clip(String(p.text || '').trim(), 200); if (!text) throw 0; grab(k);
    const win = WINS.some(w => w.id === p.after_prayer) ? p.after_prayer : null;
    const nt = newTask(k, text, {top:!!p.top_priority, win, at:hm(p.time), dur:+p.minutes >= 5 && +p.minutes <= 600 ? +p.minutes : TDUR}); touched.add('d' + k);
    done.push({ok:true, msg:'Task added for ' + niceDay(k) + ' at ' + fmtT(nt.at) + ': ' + text + (p.top_priority ? ' (top priority)' : '') + (win ? ' (' + (win === 'morning' ? 'morning' : 'after ' + WINS.find(w => w.id === win).name) + ')' : '')});
   } else if (n === 'add_time_block') {
    const k = okDate(p.date), s = hm(p.start), e = hm(p.end), t = clip(String(p.title || '').trim(), 120);
    if (s == null || e == null || e <= s || !t) { done.push({ok:false, msg:'Could not add the block "' + (t || 'untitled') + '": the times were unclear.'}); return; }
    grab(k); const cat = CATS.some(x => x[0] === p.category) ? p.category : 'Research';
    day(k).blocks.push({id:uid(), t, s, e, c:cat}); touched.add('d' + k);
    done.push({ok:true, msg:'Time block added for ' + niceDay(k) + ': ' + t + ', ' + fmtT(s) + ' to ' + fmtT(e) + ' (' + cat + ')'});
   } else if (n === 'add_research_item') {
    const t = clip(String(p.title || '').trim(), 200); if (!t) throw 0;
    const type = RTYPES.some(x => x[0] === p.type) ? p.type : 'other', status = RSTAT.includes(p.status) ? p.status : 'Idea', due = /^\d{4}-\d{2}-\d{2}$/.test(p.due || '') ? p.due : '';
    S.settings.research = [...(S.settings.research || []), {id:uid(), created:todayKey(), type, status, title:t, venue:clip(String(p.venue || ''), 120), due, link:httpsOnly(p.link) === '#' ? '' : p.link, notes:'', log:[{s:status, d:todayKey()}]}]; touched.add('settings');
    done.push({ok:true, msg:'Added to your research pipeline: ' + t + (due ? ', due ' + niceDay(due) : '') + ' (' + status + ')'});
   } else if (n === 'complete_task') {
    const k = okDate(p.date), q = String(p.text || '').toLowerCase().trim(), D = S.days[k];
    const tk = D && D.tasks.filter(x => !x.done).find(x => x.text.toLowerCase().includes(q) || q.split(/\s+/).filter(w => w.length > 2).every(w => x.text.toLowerCase().includes(w)));
    if (!tk) { done.push({ok:false, msg:'No open task matching "' + clip(p.text, 60) + '" on ' + niceDay(k) + '.'}); return; }
    grab(k); tk.done = true; touched.add('d' + k); done.push({ok:true, msg:'Marked done: ' + tk.text});
   } else if (n === 'add_news_alert') {
    const nm = clip(String(p.name || '').trim(), 40), q = clip(String(p.query || '').trim(), 160); if (!nm || !q) throw 0;
    S.settings.custom = {...(S.settings.custom || {}), news:[...CUST().news, {id:'u' + uid(), name:nm, q, r:REGIONS[p.region] ? p.region : 'US'}]}; touched.add('settings'); done.push({ok:true, msg:'News alert added: ' + nm + ' (' + q + ')'});
   } else if (n === 'add_research_topic') {
    const nm = clip(String(p.name || '').trim(), 40), q = clip(String(p.query || '').trim(), 400); if (!nm || !q) throw 0;
    S.settings.custom = {...(S.settings.custom || {}), topics:[...CUST().topics, {id:'u' + uid(), name:nm, q}]}; touched.add('settings'); done.push({ok:true, msg:'Research topic added: ' + nm});
   } else if (n === 'add_habit') {
    const nm = clip(String(p.name || '').trim(), 60); if (!nm) throw 0;
    S.settings.habits = [...S.settings.habits, {id:uid(), name:nm}]; touched.add('settings'); done.push({ok:true, msg:'Habit added: ' + nm});
   } else done.push({ok:false, msg:'Unknown action ' + n});
  } catch (e) { done.push({ok:false, msg:'Could not complete ' + n.replace(/_/g, ' ') + '.'}); }
 });
 touched.forEach(d => touch(d)); if (touched.size) { renderToday(); research(); habits(); }
 return {done, snap:touched.size ? snap : null};
}
function aiRestore(snap) {
 Object.entries(snap.days).forEach(([k, v]) => { S.days[k] = v == null ? blank() : JSON.parse(v); touch('d' + k); });
 S.settings = JSON.parse(snap.settings); touch('settings'); renderToday(); research(); habits();
}

const AI_URL = 'https://api.groq.com/openai/v1/chat/completions';
const AI_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
let CHAT = [], chatLoaded = false, aiMode = 'auto', aiBusy = false;
const aiSet = () => ({web:true, ...(S.settings.ai || {})});
const STOP = new Set('a an and are as at be been but by can could did do does for from had has have how i if in into is it its me my of on or our should so than that the their them then there these they this to was we were what when where which who why will with would you your about tell explain show give please latest new recent evidence research study studies paper papers'.split(' '));
const ACTION_WORDS = /\b(add|create|schedule|put|remind|block|book|track|follow|mark|set|plan|make|new task|todo)\b/i;
const PLANNER_WORDS = /\b(my|me|i|today|tomorrow|yesterday|week|month|year|task|tasks|block|blocks|schedule|plan|prayer|prayers|salah|habit|habits|mood|deadline|deadlines|due|review|planner|focus|streak|todo|agenda|calendar)\b/i;

function aiSnapshot() {
 const t = todayKey(), now = new Date(), L = [];
 const line = s => L.push(s);
 const fmtDay = k => fromKey(k).toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'});
 line('Now: ' + now.toLocaleString('en-US', {weekday:'long', year:'numeric', month:'long', day:'numeric', hour:'numeric', minute:'2-digit'}) + '. Location for prayer times: ' + [S.settings.city, S.settings.state, S.settings.country].filter(Boolean).join(', ') + '.');
 let theme = 'auto'; try { theme = localStorage.getItem('theme') || 'auto'; } catch (e) {}
 line('App theme setting: ' + theme + ' (showing ' + (document.documentElement.dataset.theme || 'day') + ').' + ' Wake ' + fmtT(S.settings.wake * 60) + ', sleep ' + fmtT(S.settings.sleep * 60) + '.');
 if (PT) line('Prayer times today: ' + PRAYERS.map(n => n + ' ' + (ptMin(n) != null ? fmtT(ptMin(n)) : '?')).join(', ') + (ptMin('Sunrise') != null ? ', Sunrise ' + fmtT(ptMin('Sunrise')) : '') + '.');
 const dayLine = (k, full) => {
  const D = S.days[k]; if (!D) return fmtDay(k) + ': nothing recorded.';
  const T = D.tasks || [], out = [];
  out.push(fmtDay(k) + ': ' + T.filter(x => x.done).length + ' of ' + T.length + ' tasks done');
  const sal = PRAYERS.map(n => n + ' ' + (STATUS_TXT[stat(D, n)] || 'not logged')).join(', ');
  out.push('Salah: ' + sal);
  if (D.mood != null && MOODS[D.mood]) out.push('Mood: ' + MOODS[D.mood][0]);
  if (D.focus) out.push('Focus: ' + dur(D.focus));
  if (D.closed) out.push('day closed');
  let s = out.join('. ') + '.';
  if (full) {
   if (T.length) s += '\n  Tasks: ' + T.map(x => (x.done ? '[done] ' : '[open] ') + clip(x.text, 80) + (x.top ? ' (top priority)' : '') + (x.win ? ' (' + x.win + ')' : '')).join('; ');
   const B = (D.blocks || []).slice().sort((p, q) => p.s - q.s);
   if (B.length) s += '\n  Time blocks: ' + B.map(b => fmtT(b.s) + ' to ' + fmtT(b.e) + ' ' + clip(b.t, 50) + ' [' + (b.c || '') + ']').join('; ');
   const HB = S.settings.habits.map(h => h.name + (D.habits && D.habits[h.id] ? ' done' : ' not done')); if (HB.length) s += '\n  Habits: ' + HB.join('; ');
   if (D.notes) s += '\n  Notes: ' + clip(D.notes, 300);
   const G = (D.good || []).filter(Boolean); if (G.length) s += '\n  Good things: ' + G.map(g => clip(g, 80)).join('; ');
   if (D.tasbih) s += '\n  Tasbih: ' + D.tasbih;
  }
  return s;
 };
 line('', '');
 line('TODAY\n' + dayLine(t, true));
 const ev = (typeof GCAL !== 'undefined' && GCAL.ev && GCAL.ev[t]) || [];
 if (ev.length) line('  Google Calendar today: ' + ev.slice(0, 10).map(e => (e.allDay ? 'all day' : fmtT(e.s) + ' to ' + fmtT(e.e)) + ' ' + clip(e.t, 50)).join('; '));
 line('\nNEXT 7 DAYS');
 for (let i = 1; i <= 7; i++) { const k = addDays(t, i), D = S.days[k]; if (D && ((D.tasks || []).length || (D.blocks || []).length)) line(fmtDay(k) + ': ' + [(D.tasks || []).filter(x => !x.done).map(x => clip(x.text, 60)).join('; '), (D.blocks || []).map(b => fmtT(b.s) + ' ' + clip(b.t, 40)).join('; ')].filter(Boolean).join(' | ')); }
 line('\nLAST 14 DAYS');
 for (let i = 1; i <= 14; i++) { const k = addDays(t, -i); if (S.days[k]) line(dayLine(k, i <= 2)); }
 const sumLine = (p, k) => { const r = rRange(p, k), z = rStats(r); return r.label + ': tasks ' + z.done + '/' + z.tasks + ', top priorities ' + z.topDone + '/' + z.top + ', prayers on time or jamaah ' + pct(z.ontime + z.jamaah, z.days * 5) + '% (' + z.jamaah + ' jamaah, ' + (z.missed || 0) + ' missed), focus ' + dur(z.focus) + ', planned ' + dur(z.blockMin) + ', habits kept ' + pct(S.settings.habits.reduce((n, h) => n + (z.hab[h.id] || 0), 0), S.settings.habits.length * z.days) + '%, days with entries ' + z.active + '/' + z.days + (Object.keys(z.blocks).length ? ', time by category ' + Object.entries(z.blocks).sort((a, b) => b[1] - a[1]).map(([c, m]) => c + ' ' + dur(m)).join(', ') : '') + (z.moodN ? ', moods ' + MOODS.map((m, i) => m[0] + ' ' + z.moods[i]).join(' ') : '') + '.'; };
 line('\nSUMMARIES');
 line('This week (' + sumLine('week', t) + ')'); line('Last week (' + sumLine('week', addDays(t, -7)) + ')');
 line('This month (' + sumLine('month', t) + ')'); line('This year (' + sumLine('year', t) + ')');
 const habStreak = id => { let k = t, n = 0; if (!(S.days[k] && S.days[k].habits && S.days[k].habits[id])) k = addDays(k, -1); while (n < 1000 && S.days[k] && S.days[k].habits && S.days[k].habits[id]) { n++; k = addDays(k, -1); } return n; };
 if (S.settings.habits.length) line('Habit streaks: ' + S.settings.habits.map(h => h.name + ' ' + habStreak(h.id) + ' days').join('; '));
 const R = (S.settings.research || []).slice().sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1);
 if (R.length) { line('\nRESEARCH PIPELINE'); R.slice(0, 20).forEach(r => line('- ' + clip(r.title, 90) + ' | ' + ((RTYPES.find(x => x[0] === r.type) || [, 'Other'])[1]) + ' | ' + (r.status || '') + (r.due ? ' | due ' + r.due : '') + (r.venue ? ' | ' + clip(r.venue, 40) : ''))); }
 const RV = S.settings.reviews || {}, rk = [rRange('week', t).key, rRange('week', addDays(t, -7)).key, rRange('month', t).key, rRange('year', t).key];
 const refl = rk.filter(k => RV[k]).map(k => k + ': ' + ['a', 'b', 'c'].map(q => RV[k][q] ? clip(RV[k][q], 200) : '').filter(Boolean).join(' / '));
 if (refl.length) { line('\nREVIEW REFLECTIONS'); refl.forEach(s => line('- ' + s)); }
 const SV = S.settings.list || []; if (SV.length) line('\nSAVED IN EXPLORE: ' + SV.slice(0, 12).map(x => clip(x.title, 70) + (x.done ? ' (finished)' : '')).join('; '));
 line('\nSERIES PROGRESS: ' + SERIES.map(s => s.title + ' episode ' + ((S.settings.series || {})[s.id] || 0) + ' of ' + s.eps).join('; '));
 return L.join('\n').slice(0, 9000);
}
function aiKeywords(q) { return q.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)).slice(0, 8); }
function feedMatches(q) {
 const kw = aiKeywords(q); if (!kw.length) return [];
 const all = []; Object.values(FEED.lists || {}).forEach(v => v.forEach(p => all.push(p)));
 (S.settings.list || []).forEach(x => all.push({t:x.title, j:x.sub, url:x.url, id:x.id}));
 const seen = new Set();
 return all.map(p => ({p, s:kw.reduce((n, w) => n + (String(p.t).toLowerCase().includes(w) ? 1 : 0), 0)})).filter(x => x.s >= Math.min(2, kw.length) && !seen.has(x.p.id) && seen.add(x.p.id)).sort((a, b) => b.s - a.s).slice(0, 5).map(x => x.p);
}
async function pubmedEvidence(q) {
 const kw = aiKeywords(q); if (!kw.length) return [];
 const term = s => EU + 'esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=5&term=' + encodeURIComponent(s);
 let j = await getJSON(term('(' + kw.join(' ') + ') AND hasabstract'));
 let ids = (j.esearchresult && j.esearchresult.idlist) || [];
 if (!ids.length && kw.length > 1) { j = await getJSON(term('(' + kw.join(' OR ') + ') AND hasabstract')); ids = (j.esearchresult && j.esearchresult.idlist) || []; }
 if (!ids.length) return [];
 const r = await fetch(EU + 'efetch.fcgi?db=pubmed&retmode=xml&id=' + ids.join(',')); if (!r.ok) return [];
 const x = new DOMParser().parseFromString(await r.text(), 'text/xml');
 return [...x.querySelectorAll('PubmedArticle')].map(a => {
  const g = s => (a.querySelector(s) || {}).textContent || '';
  const pmid = g('MedlineCitation > PMID'), au = [...a.querySelectorAll('AuthorList > Author')].slice(0, 3).map(n => ((n.querySelector('LastName') || {}).textContent || '') + ' ' + ((n.querySelector('Initials') || {}).textContent || '')).join(', ');
  const ab = [...a.querySelectorAll('Abstract > AbstractText')].map(n => (n.getAttribute('Label') ? n.getAttribute('Label') + ': ' : '') + n.textContent).join(' ');
  const yr = g('JournalIssue PubDate Year') || (g('JournalIssue PubDate MedlineDate').match(/\d{4}/) || [''])[0];
  return {t:g('ArticleTitle').replace(/\.$/, ''), au, j:g('Journal > Title'), y:yr, ab:clip(ab, 900), url:'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'};
 }).filter(p => p.t);
}
const AI_SYS = `You are the assistant inside the user's personal daily planner app. The user is a nursing PhD student and health researcher. Today's date, a DATE GUIDE and the user's data are in PLANNER DATA.
Think before you answer: work out exactly what the user is asking for, then do that. Read the whole message and the earlier turns; a short follow-up ("no, Friday", "make it 10", "more questions") refers to what came just before.
Rules:
1. Questions about the user's own records (their tasks, time blocks, prayers, habits, moods, notes, pipeline, courses, dissertation steps, settings): answer from PLANNER DATA. If an item is not there, say it is not recorded. Do not guess about their records.
2. Everything else (concepts, methods, statistics, health, research, writing, quizzes, explanations, study help): answer it directly from your knowledge. Never reply that you "don't have knowledge", "can't access" or "can't create" something you are able to write. If a fact may be out of date or you are unsure, say so in one line and suggest asking with "search" in the question so the web is searched; still give your best answer.
3. Evidence: when SOURCES or web results are given, cite them: put the tag right after the claim, like [P2], or a markdown link for a web page. Never invent studies, numbers, authors, journals, DOIs, quotes or links. Say how strong the evidence is when it matters. If the SOURCES do not cover the question, do not refuse: search the web if you can, otherwise answer from your knowledge and say it is not from the sources. Never answer "the saved sources do not contain this".
4. Dates: use only the DATE GUIDE to turn words like today, tomorrow, Friday, next Monday or 5 January into a YYYY-MM-DD date. A weekday name alone means the next date with that weekday in the guide (if today is that weekday, it means today). Never put a task on a different day than the one the user named. If no day is named, use today.
5. Planner actions: use the tools add_task, add_time_block, add_research_item, complete_task, move_task, delete_task, add_habit, add_news_alert and add_research_topic whenever the user asks to add, create, schedule, put, remind, block time, track, move, remove or mark something done. Call add_task once per task: never add the same task twice. If the user says a task you added is on the wrong day, call move_task to fix it; do not add it again. If the user asks to remove duplicates, call delete_task. After acting, confirm in one short sentence with the weekday and date. Never claim you added, moved or removed something unless the tool result says so.
6. Tables: when the user asks for a table, or when comparing several items across the same features, use a markdown table: a header row, then a separator row like | --- | --- |, then one row per item, with every row starting and ending with |. Keep cells short. Never draw tables with dashes, plus signs or spaces.
7. Quizzes: when asked for a quiz or questions on a topic, write them yourself straight away (default 5 unless a number is given). Every question is multiple choice: the question, then options A, B, C and D, each on its own line, starting with the letter. If the user wants them all at once, put an "Answers" section at the end with the letter and a one-line reason for each. If the user says "one at a time", give only question 1 with its four options and no answer, then stop and wait. When the user replies, it is their answer to the last question: say whether it is right, give the correct letter with a one or two sentence explanation (with a source link if you searched), then give the next question with its options, and say "Question 2 of 5" and so on. After the last one, give the score. A user's reply in a quiz is never a new question to look up in their planner.
8. Writing mode (MODE: write): give the finished text first, then at most one line of notes. Do not invent citations, statistics or quotes; mark where a source is needed.
9. Planning: use the courses, manuscripts, applications, dissertation steps, prayer times and tasks in PLANNER DATA and give concrete times.
10. For personal medical decisions, summarize the evidence and suggest a clinician. For religious rulings, share what the sources say and suggest a qualified scholar.
11. Style: concise and plain, short paragraphs or short lists, no preamble, no filler.`;

async function aiKey() { return SEC.ok() ? SEC.get('aikey') : null; }
async function aiCall(body, key) {
 const r = await fetch(AI_URL, {method:'POST', headers:{'Content-Type':'application/json', 'Authorization':'Bearer ' + key}, body:JSON.stringify(body)});
 let j = null; try { j = await r.json(); } catch (e) {}
 if (!r.ok) { const e = new Error((j && j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
 return j;
}
function webLinks(msg) {
 const out = [], seen = new Set();
 const walk = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk); if (typeof o.url === 'string' && /^https:\/\//.test(o.url) && !seen.has(o.url)) { seen.add(o.url); out.push({t:o.title || host(o.url), url:o.url}); } Object.values(o).forEach(walk); };
 walk(msg && msg.executed_tools); return out.slice(0, 8);
}
async function aiAsk(q, opt) {
 if (aiBusy) return; const VOICE = !!(opt && opt.voice); const key = await aiKey();
 CHAT.push({r:'u', c:q}); aiRender();
 if (!key) { CHAT.push({r:'sys', c:'Add your free Groq key in Settings, AI assistant, to start asking.', go:'settings'}); aiRender(); aiSaveChat(); return; }
 aiBusy = true; const status = {r:'a', c:'', busy:'Reading your planner'}; CHAT.push(status); aiRender();
 try {
  AIQ = q;
  const ACT = ACTION_WORDS.test(q) && /\b(task|tasks|todo|to-do|block|blocks|schedule|calendar|planner|remind|reminder|habit|pipeline|alert|topic|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|afternoon|evening|dhuhr|asr|maghrib|isha|fajr|\d{1,2}(:\d{2})?\s*(am|pm)|done|duplicate|move|remove|delete)\b/i.test(q);
  const FIXQ = /^(no|nope|wrong|not that|i said|i meant|move it|it should be|put it on)\b/i.test(q.trim()) && CHAT.slice(-6).some(m => (m.done || []).length);
  const KNOW = KNOW_RX.test(q);
  const WEBQ = aiSet().web && WEB_RX.test(q) && !ACT;
  let mode = WEBQ ? 'web' : ACT || FIXQ || aiMode === 'planner' ? 'planner' : aiMode === 'write' || (aiMode === 'auto' && (KNOW || WRITE_RX.test(q)) && !/\b(evidence|studies show|research (says|shows)|hadith|quran)\b/i.test(q)) ? 'write' : aiMode === 'auto' ? (PLANNER_WORDS.test(q) && !/\b(evidence|study|studies|research shows|according to|what is|why does|how does|risk|effect|treatment|cancer|health|disease|symptom|hadith|quran|verse)\b/i.test(q) ? 'planner' : 'evidence') : aiMode;
  /* follow-ups stay in the same thread: answering a quiz, "give options", "next", "explain more" */
  const prevA = [...CHAT].reverse().find(m => m.r === 'a' && m !== status && m.mode);
  const lastU = CHAT.filter(m => m.r === 'u').slice(-2, -1)[0];
  if (aiMode === 'auto' && prevA && !ACT && !FIXQ && !WEBQ && (prevA.mode === 'write' || prevA.mode === 'web' || (prevA.mode === 'evidence' && QUIZ_RX.test((lastU && lastU.c) || ''))) && (q.split(/\s+/).length <= 30 || QUIZ_RX.test((lastU && lastU.c) || '')) && !/\b(evidence|studies show|pubmed)\b/i.test(q)) mode = 'write';
  if (aiMode === 'auto' && mode === 'evidence' && QUIZ_RX.test(q)) mode = 'write';
  status.mode = mode;
  let sources = [], srcText = '';
  if (mode === 'evidence') {
   status.busy = 'Searching PubMed and your feeds'; aiRender();
   const F = feedMatches(q); let P = []; try { P = await pubmedEvidence(q); } catch (e) {}
   sources = [...P.map((p, i) => ({tag:'P' + (i + 1), ...p})), ...F.map((p, i) => ({tag:'F' + (i + 1), t:p.t, j:p.j || '', y:p.d || '', au:p.au || '', url:p.url, ab:''}))];
   srcText = sources.length ? sources.map(s => '[' + s.tag + '] ' + s.t + '. ' + [s.au, s.j, s.y].filter(Boolean).join('. ') + '. ' + s.url + (s.ab ? '\nAbstract: ' + s.ab : '')).join('\n\n') : 'No PubMed articles or feed items matched this question.';
  }
  const hist = CHAT.filter(m => (m.r === 'u' || m.r === 'a') && m !== status && m.c).slice(-9, -1).map(m => ({role:m.r === 'u' ? 'user' : 'assistant', content:clip(m.c, 900) + ((m.done || []).length ? '\n[Planner results: ' + m.done.map(d => d.msg).join(' | ') + ']' : '')}));
  const user = 'MODE: ' + (mode === 'web' ? 'write' : mode) + '\n\n' + aiDateGuide() + '\n\nPLANNER DATA:\n' + aiSnapshot() + (mode === 'evidence' ? '\n\nSOURCES:\n' + srcText : '') + '\n\nQUESTION: ' + q;
  if (mode === 'evidence' && !sources.length && aiSet().web) { mode = 'web'; status.mode = 'web'; }
  if (mode === 'web') {
   status.busy = 'Searching the web'; aiRender();
   const wsys = AI_SYS + '\n\nWEB SEARCH: search the web for this request, read the best sources, then answer. Cite each claim with a markdown link to the page it came from. Prefer official, government, journal and university sources. If results are thin, say so and still give your best answer.';
   const wj = await aiWeb([...hist.map(h => h.role + ': ' + h.content), aiDateGuide(), 'Request: ' + q].join('\n\n'), key, wsys);
   const wm = wj && wj.choices && wj.choices[0] && wj.choices[0].message;
   if (wm && (wm.content || '').trim()) {
    Object.assign(status, {done:[], undo:null, c:wm.content.trim(), busy:null, src:[], web:webLinks(wm), note:''});
    aiBusy = false; aiRender(); aiSaveChat(); return;
   }
   status.note60 = 'Web search was not available, so this answer is from general knowledge.';
  }
  const web = (mode === 'evidence' || mode === 'write' || mode === 'web') && aiSet().web && !VOICE;
  status.busy = web ? 'Thinking and searching the web' : 'Thinking'; aiRender();
  const base = {messages:[{role:'system', content:AI_SYS + (VOICE ? '\n\nVOICE MODE: the user is talking to you out loud and will hear your answer read aloud. Answer in two to four short, natural spoken sentences. No lists, tables, headings, markdown, links or source tags in the sentences. Keep the same evidence rules: if sources do not support an answer, say so plainly. If more detail would help, say it is on the screen.' : '')}, ...hist, {role:'user', content:user}], temperature:0.2, max_completion_tokens:1400};
  const tries = [
   {...base, model:AI_MODELS[0], reasoning_effort:'low', ...(web ? {tools:[{type:'browser_search'}], tool_choice:'auto'} : mode === 'planner' ? {tools:AI_TOOLS, tool_choice:'auto'} : {})},
   {...base, model:AI_MODELS[0], ...(mode === 'planner' ? {tools:AI_TOOLS, tool_choice:'auto'} : {})},
   {...base, model:AI_MODELS[1], ...(mode === 'planner' ? {tools:AI_TOOLS, tool_choice:'auto'} : {})}];
  /* gpt-oss sometimes calls a search tool even when none was offered ("Tool choice is none"); Compound is the last fallback */
  if (mode !== 'planner') tries.push({messages:base.messages, model:'groq/compound'});
  let j = null, lastErr = null, usedWeb = web;
  for (let i = 0; i < tries.length; i++) {
   try { j = await aiCall(tries[i], key); usedWeb = !!(tries[i].tools && tries[i].tools[0].type === 'browser_search') || /compound/.test(tries[i].model); break; }
   catch (e) { lastErr = e; if (e.status === 401 || e.status === 403) break; if (e.status === 429 && i === 0) { tries.splice(1, 1); } if (/tool/i.test(String(e.message)) && i === 0 && tries[1] && !tries[1].tools && mode !== 'planner') tries.splice(1, 2); }
  }
  if (!j) throw lastErr || new Error('No answer');
  const msg = (j.choices && j.choices[0] && j.choices[0].message) || {};
  const calls = (msg.tool_calls || []).filter(c => c.function && c.function.name);
  let done = [], undoSnap = null;
  if (calls.length) { const r = aiRunTools(calls); done = r.done; undoSnap = r.snap; }
  let text = (msg.content || '').trim() || (done.length ? (done.some(d => d.ok) ? 'Done.' : 'I could not do that.') : 'I could not produce an answer. Please try again.');
  const used = sources.filter(s => text.includes('[' + s.tag + ']'));
  Object.assign(status, {done, undo:undoSnap, c:text, busy:null, src:used.map(s => ({tag:s.tag, t:s.t, url:s.url})), web:usedWeb ? webLinks(msg) : [], note:status.note60 || (mode === 'evidence' && web && !usedWeb ? 'Web search was not available for this answer.' : '')});
 } catch (e) {
  CHAT.splice(CHAT.indexOf(status), 1);
  const s = e.status, m = s === 401 ? 'Groq did not accept the key. Check it in Settings, AI assistant.' : s === 429 ? 'The free daily or per-minute limit is used up. Wait a minute, or try again tomorrow.' : s === 413 ? 'That question needed too much data for the free limit. Try a narrower question or switch to My planner.' : /Failed to fetch|NetworkError|Load failed/i.test(String(e.message)) ? 'Could not reach Groq. Check your connection.' : 'Something went wrong: ' + clip(e.message, 160);
  CHAT.push({r:'err', c:m});
 }
 aiBusy = false; aiRender(); aiSaveChat();
}
function mdLite(s) {
 const lines = esc(s).split('\n'); let html = '', list = null;
 const inline = t => t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
 const close = () => { if (list) { html += '</' + list + '>'; list = null; } };
 lines.forEach(l => {
  const b = l.match(/^\s*[-*•]\s+(.*)/), n = l.match(/^\s*\d+[.)]\s+(.*)/), hd = l.match(/^\s*#{1,4}\s+(.*)/);
  if (b || n) { const tg = b ? 'ul' : 'ol'; if (list !== tg) { close(); html += '<' + tg + '>'; list = tg; } html += '<li>' + inline((b || n)[1]) + '</li>'; }
  else if (!l.trim()) close();
  else { close(); html += '<p>' + (hd ? '<b>' + inline(hd[1]) + '</b>' : inline(l)) + '</p>'; }
 });
 close(); return html;
}
function aiRender() {
 const log = $('#aiLog'); if (!log) return;
 if (!CHAT.length) log.innerHTML = '<div class="am sys">Ask about your day, week or deadlines, or ask an evidence question. Answers cite PubMed, your Explore feeds or web pages, and say so when nothing supports an answer.</div>';
 else log.innerHTML = CHAT.map(m => {
  if (m.r === 'u') return `<div class="am u">${esc(m.c)}</div>`;
  if (m.r === 'sys') return `<div class="am sys">${esc(m.c)}${m.go ? ` <a href="#${m.go}" data-act="aiClose" onclick="window.SOPEN='ai'">Open ${m.go}</a>` : ''}</div>`;
  if (m.r === 'err') return `<div class="am err">${esc(m.c)}</div>`;
  if (m.busy) return `<div class="am a"><span class="aidots">${esc(m.busy)}</span></div>`;
  let body = mdLite(m.c);
  (m.src || []).forEach(s => { body = body.split('[' + s.tag + ']').join(`<a href="${esc(httpsOnly(s.url))}" target="_blank" rel="noopener">[${s.tag}]</a>`); });
  const src = [...(m.src || []).map(s => `<a href="${esc(httpsOnly(s.url))}" target="_blank" rel="noopener">[${s.tag}] ${esc(clip(s.t, 110))}</a>`), ...(m.web || []).map(w => `<a href="${esc(httpsOnly(w.url))}" target="_blank" rel="noopener">${esc(clip(w.t, 110))}</a>`)];
  const dn = (m.done || []).length ? `<div class="done">${m.done.map(d => `<div style="${d.ok ? '' : 'color:var(--acc)'}">${esc(d.msg)}</div>`).join('')}</div>${m.undo && !m.undone ? `<button class="btn sm undo" data-act="aiUndo" data-i="${CHAT.indexOf(m)}">Undo</button>` : m.undone ? '<div class="src">Undone.</div>' : ''}` : '';
  return `<div class="am a">${body}${dn}${src.length ? `<div class="src">Sources${src.join('')}</div>` : ''}${m.note ? `<div class="src">${esc(m.note)}</div>` : ''}</div>`;
 }).join('');
 log.scrollTop = log.scrollHeight;
 $('#aiSend').disabled = aiBusy;
 const sg = ['How did my week go?', "What's due in the next two weeks?", 'Plan tomorrow around prayer times', 'Which habits am I keeping best?', 'Evidence on mobile health apps for cancer symptom management'];
 $('#aiSugg').innerHTML = CHAT.length > 2 ? '' : sg.map(s => `<button data-act="aiSug">${esc(s)}</button>`).join('');
 $('#aiNote').textContent = SEC.has('aikey') ? 'Uses Groq (free tier). Answers can still be wrong: check the sources.' : 'Not set up. Add a free Groq key in Settings, AI assistant.';
}
async function aiLoadChat() { if (chatLoaded) return; chatLoaded = true; if (SEC.ok()) { const c = await SEC.get('chat'); if (Array.isArray(c)) CHAT = c.filter(m => !m.busy); } aiRender(); }
function aiSaveChat() { if (!SEC.ok()) return; CHAT = CHAT.filter(m => !m.busy).slice(-40); SEC.put('chat', CHAT.map(m => { const x = {...m}; delete x.undo; return x; })).catch(() => {}); }
function aiOpen() {
 if (page === 'ask') { $('#aiIn').focus(); return; }
 $('#aiPanel').appendChild($('#aiChat')); $('#aiSheet').hidden = false; document.body.classList.add('ai-open');
 aiLoadChat(); aiRender(); setTimeout(() => $('#aiIn').focus(), 50);
}
function aiClose() { $('#aiSheet').hidden = true; document.body.classList.remove('ai-open'); if (page === 'ask') $('#askHome').appendChild($('#aiChat')); }
function aiUI() {
 const has = SEC.has('aikey');
 $('#aiState').textContent = !SEC.ok() ? 'This browser cannot store the key safely. Open the planner over https, from the Home Screen or a normal browser tab.' : has ? 'Ready. Your key is saved and encrypted on this device.' : 'Not set up. Add a free Groq key to start.';
 $('#aiDelB').hidden = !has; $('#aiKey').placeholder = has ? 'Saved. Paste a new key to replace it' : 'gsk_...';
 $('#aiWeb').checked = aiSet().web;
}

/* ---------- reminders and notifications ---------- */
const NDEF = {on:false, blocks:true, lead:10, tasks:true, prayer:true, deadlines:true, review:true};
const NS = () => ({...NDEF, ...(S.settings.notify || {})});
const notifPerm = () => ('Notification' in window) ? Notification.permission : 'unsupported';
let NFIRED = (() => { try { return JSON.parse(localStorage.getItem('nfired')) || {}; } catch (e) { return {}; } })();
async function notify(key, title, body, tag) {
 const tk = todayKey(); if (NFIRED.d !== tk) NFIRED = {d:tk}; if (NFIRED[key]) return; NFIRED[key] = 1; try { localStorage.setItem('nfired', JSON.stringify(NFIRED)); } catch (e) {}
 showPop(title, body, tag);
 if (notifPerm() === 'granted') {
  const opt = {body, tag:key, icon:new URL('icon-192.png', location.href).href, badge:new URL('badge-96.png', location.href).href, data:{url:location.href.split('#')[0] + '#' + (tag || 'today')}};
  try { const r = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(); if (r) await r.showNotification(title, opt); else new Notification(title, opt); } catch (e) { try { new Notification(title, opt); } catch (x) {} }
 }
 buzz([120, 60, 120]);
}
function showPop(title, body, tag) {
 const p = $('#npop'); if (!p) return;
 p.querySelector('b').textContent = title; p.querySelector('span').textContent = body || '';
 p.dataset.go = tag || 'today'; p.hidden = false; requestAnimationFrame(() => p.classList.add('show'));
 clearTimeout(showPop.t); showPop.t = setTimeout(hidePop, 12000);
}
function hidePop() { const p = $('#npop'); if (!p) return; p.classList.remove('show'); setTimeout(() => { if (!p.classList.contains('show')) p.hidden = true; }, 300); }
function checkReminders() {
 const n = NS(); if (!n.on) return;
 const tk = todayKey(), m = nowMin(), D = day(tk), near = (t, lead) => t != null && m >= t - lead && m <= t + 2;
 if (n.blocks) D.blocks.forEach(b => {
  if (n.lead && near(b.s, n.lead) && m < b.s) notify('bl' + n.lead + b.id, 'In ' + Math.max(1, Math.round(b.s - m)) + ' min: ' + b.t, fmtT(b.s) + ' to ' + fmtT(b.e), 'today');
  if (near(b.s, 0)) notify('bs' + b.id, 'Now: ' + b.t, 'Until ' + fmtT(b.e), 'today');
 });
 if (PT) {
  const winStart = w => { const W = WINS.find(x => x.id === w); return W ? ptMin(W.from) : null; };
  if (n.tasks) { const by = {}; D.tasks.filter(t => !t.done && t.win).forEach(t => (by[t.win] = by[t.win] || []).push(t.text));
   Object.entries(by).forEach(([w, L]) => { const W = WINS.find(x => x.id === w); if (near(winStart(w), 0)) notify('tw' + w, (w === 'morning' ? 'Morning' : 'After ' + W.name) + ': ' + L.length + ' task' + (L.length > 1 ? 's' : ''), L.slice(0, 4).join(' · '), 'today'); }); }
  if (n.prayer) PRAYERS.forEach(p => { if (near(ptMin(p), 0)) notify('pr' + p, 'Time for ' + p, 'Adhan in ' + (S.settings.city || 'your city') + ' at ' + fmtT(ptMin(p)), 'deen'); });
 }
 if (n.review && m >= 19 * 60) {
  const d = fromKey(tk), last = addDays(tk, 1).slice(5, 7) !== tk.slice(5, 7);
  if (tk.slice(5) === '12-31') notify('rvy' + tk, 'Time for your yearly review', 'Look back on ' + d.getFullYear() + ' and set intentions for next year.', 'review');
  else if (last) notify('rvm' + tk, 'Time for your monthly review', 'Ten minutes to look back on ' + d.toLocaleDateString('en-US', {month:'long'}) + '.', 'review');
  if (d.getDay() === 0) notify('rvw' + tk, 'Time for your weekly review', 'Fifteen minutes to look back and plan next week.', 'review');
 }
 if (n.deadlines && m >= 8 * 60) {
  const R = (S.settings.research || []).filter(r => r.due && rStage(r.status) === 'work');
  const dd = r => Math.round((fromKey(r.due) - fromKey(tk)) / 864e5);
  const soon = R.filter(r => [0, 1, 3, 7].includes(dd(r)));
  soon.forEach(r => { const d = dd(r); notify('dl' + d + r.id, d === 0 ? 'Due today: ' + r.title : 'Due in ' + d + ' day' + (d > 1 ? 's' : '') + ': ' + r.title, (r.venue || '') + (r.status ? ' · ' + r.status : ''), 'today'); });
 }
}
function notifyUI() {
 const n = NS(), p = notifPerm(), st = $('#nState'); if (!st) return;
 const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
 st.textContent = !n.on ? 'Off' : p === 'granted' ? 'On: pop-ups and phone or computer notifications' : p === 'denied' ? 'On: pop-ups only. Notifications are blocked in your browser settings.' : p === 'unsupported' ? (ios && !standalone ? 'On: pop-ups only. Open the app from your Home Screen to allow notifications.' : 'On: pop-ups only.') : 'On: pop-ups only. Tap Allow notifications.';
 $('#nOn').textContent = n.on ? 'Turn off' : 'Turn on'; $('#nAllow').hidden = !n.on || p !== 'default';
 $('#nOpts').hidden = !n.on;
 ['blocks', 'tasks', 'prayer', 'deadlines', 'review'].forEach(k => { $('#n_' + k).checked = !!n[k]; }); $('#nLead').value = String(n.lead);
}
function setNotify(patch) { S.settings.notify = {...NS(), ...patch}; touch('settings'); notifyUI(); }

/* ---------- day and night look ---------- */
const ICO = {auto:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', day:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', night:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'};
const themeMode = () => { try { return localStorage.getItem('theme') || 'auto'; } catch (e) { return 'auto'; } };
function isNight() { const m = nowMin(); if (PT) return m < ptMin('Sunrise') || m >= ptMin('Maghrib'); return m < 390 || m >= 1110; }
function applyTheme() {
 const md = themeMode(), dark = md === 'night' || (md === 'auto' && isNight());
 document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
 const mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = dark ? '#111018' : '#f3f0ea';
 $('#themeIco').innerHTML = ICO[md]; $('#themeTxt').textContent = md === 'auto' ? 'Auto' : md === 'day' ? 'Day' : 'Night';
 $('#themeBtn').setAttribute('aria-label', 'Look: ' + $('#themeTxt').textContent + '. Tap to change.');
 $$('#themeSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === md));
}
function setTheme(md) { try { localStorage.setItem('theme', md); } catch (e) {} applyTheme(); hdr(); toast(md === 'auto' ? 'Auto: day at sunrise, night at Maghrib' : md === 'day' ? 'Day look' : 'Night look'); }

/* ---------- toast / undo ---------- */
let tt = null;
function showToast(on) { const t = $('#toast'); t.style.transform = on ? 'translate(-50%,0)' : 'translate(-50%,24px)'; t.style.opacity = on ? '1' : '0'; t.style.visibility = on ? 'visible' : 'hidden'; t.style.pointerEvents = on ? 'auto' : 'none'; }
let TVIEW = null;
function toast(msg, canUndo, viewKey) { $('#tmsg').textContent = msg; $('#tundo').hidden = !canUndo; TVIEW = viewKey && viewKey !== sel ? viewKey : null; $('#tview').hidden = !TVIEW; showToast(true); clearTimeout(tt); tt = setTimeout(() => showToast(false), 4500); }
function keep(keys) { undo = keys.map(k => [k, JSON.stringify(k === 'settings' ? S.settings : day(k))]); }
$('#tview').onclick = () => { if (!TVIEW) return; sel = TVIEW; TVIEW = null; showToast(false); if (page !== 'today') location.hash = '#today'; renderToday(); scrollTo({top:0, behavior:'smooth'}); };
$('#tundo').onclick = () => { if (!undo) return; undo.forEach(([k, v]) => { if (k === 'settings') { S.settings = JSON.parse(v); touch('settings'); } else { S.days[k] = JSON.parse(v); touch('d' + k); S.days[k].tasks.forEach(t => gPush(t, k)); } }); undo = null; showToast(false); renderAll(); };

/* ---------- events ---------- */
document.addEventListener('click', async e => {
 const sb = e.target.closest('#seg button'); if (sb) { openTab(sb.dataset.tab); return; }
 const b = e.target.closest('[data-act]'); if (!b) return;
 const a = b.dataset.act, id = b.dataset.id, D = day(sel), T = () => D.tasks.find(t => t.id === id); let doc = 'd' + sel;
 switch (a) {
  case 'pick': sel = b.dataset.k; renderToday(); return;
  case 'today': sel = todayKey(); renderToday(); return;
  case 'theme': { const m = themeMode(); setTheme(m === 'auto' ? 'night' : m === 'night' ? 'day' : 'auto'); return; }
  case 'setTheme': setTheme(b.dataset.t); return;
  case 'resNew': resForm(null); return;
  case 'addBlock': resetB(); $('#bdet').open = true; $('#bt').focus(); return;
  case 'calConnect': calConnect(false); return;
  case 'calSwitch': calConnect(true); return;
  case 'calOff': calOff(); return;
  case 'icsDay': {
   const bl = day(sel).blocks; if (!bl.length) { toast('No time blocks on this day yet'); return; }
   download(makeIcs(bl.map(b => ({uid:sel + '-' + b.id, k:sel, s:b.s, e:b.e, t:b.t, d:b.c + ' (from Daily Planner)'}))), 'planner-' + sel + '.ics', 'text/calendar');
   toast('Calendar file saved. Open it, or import it in Google Calendar.'); return; }
  case 'icsRes': {
   const R = (S.settings.research || []).filter(r => r.due && ['work', 'wait'].includes(rStage(r.status)));
   if (!R.length) { toast('No upcoming deadlines to export'); return; }
   download(makeIcs(R.map(r => ({uid:'res-' + r.id, k:r.due, allDay:true, t:'Deadline: ' + r.title, d:[(RTYPES.find(x => x[0] === r.type) || RTYPES[4])[1], r.venue, r.status, r.notes].filter(Boolean).join(' | '), url:/^https:\/\//.test(r.link || '') ? r.link : ''}))), 'research-deadlines.ics', 'text/calendar');
   toast('Deadlines saved as a calendar file'); return; }
  case 'resEdit': { const r = (S.settings.research || []).find(x => x.id === id); if (r) resForm(r); return; }
  case 'resFil': rFil = b.dataset.f; research(); return;
  case 'wk': sel = addDays(sel, +b.dataset.n); renderToday(); return;
  case 'ex': $('#qa').value = b.dataset.x; quickPreview(); $('#qa').focus(); return;
  case 'qaOpen': qaOpen(); return;
  case 'qaClose': $('#qa').value = ''; $('#qabox').hidden = true; $('#qaOpenB').hidden = false; return;
  case 'done': { const t = T(); if (!t) return; t.done = !t.done; gPush(t, sel);
   if (t.done) { buzz(15); burstAt(b, t.top ? 40 : 22); chime(false); askFeel(t.id); const tops = D.tasks.filter(x => x.top); if (t.top && tops.length && tops.every(x => x.done) && !D.card && sel === todayKey()) { touch('d' + sel); awardCard(sel); } }
   break; }
  case 'top': { const t = T(); if (!t) return; if (!t.top && D.tasks.filter(x => x.top).length >= 3) { toast('Three priorities at most. Unstar one first.'); return; } t.top = !t.top; break; }
  case 'del': { keep([sel]); const t = T(); if (t) gDel(t); D.tasks = D.tasks.filter(t => t.id !== id); toast('Task deleted', true); break; }
  case 'eb': { const x = D.blocks.find(x => x.id === id); if (!x) return; editB = id; $('#bt').value = x.t; $('#bs').value = toVal(x.s); $('#be').value = toVal(x.e); $('#bc').value = x.c; $('#bsave').textContent = 'Save block'; $('#bdel').hidden = false; $('#bdet').open = true; $('#bt').scrollIntoView({block:'center', behavior:'smooth'}); $('#bt').focus({preventScroll:true}); return; }
  case 'hab': if (D.habits[id]) delete D.habits[id]; else { D.habits[id] = true; buzz(15); burstAt(b, 18); chime(false); } break;
  case 'edith': editH = !editH; habits(); if (editH) $('#newhab').focus(); return;
  case 'delh': keep(['settings']); S.settings.habits = S.settings.habits.filter(h => h.id !== id); doc = 'settings'; toast('Habit removed', true); break;
  case 'salah': { const n = b.dataset.n, cur = stat(D, n), nx = STATUS[(STATUS.indexOf(cur) + 1) % STATUS.length]; D.salah = {...(D.salah || {})}; if (nx) D.salah[n] = nx; else delete D.salah[n]; buzz(15); if (nx === 'jamaah') toast('Logged in jamaah. May Allah accept it.'); break; }
  case 'mood': { const i = +b.dataset.i; D.mood = D.mood === i ? null : i; break; }
  case 'close': {
   if (D.closed) { D.closed = false; break; }
   const nk = addDays(sel, 1); keep([sel, nk]); const open = D.tasks.filter(t => !t.done), N = day(nk);
   open.forEach(t => moveTask(sel, t.id, nk));
   D.closed = true; touch('d' + nk);
   toast(open.length ? open.length + ' open task' + (open.length > 1 ? 's' : '') + ' moved to tomorrow' : 'Day closed. Nothing left open.', true); break; }
  case 'pre': if (F.run) return; F = {len:+b.dataset.m, left:+b.dataset.m * 60, end:0, run:false, brk:!!b.dataset.b}; focusUI(); return;
  case 'fgo':
   try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (x) {}
   if (F.run) { F.run = false; F.left = (F.end - Date.now()) / 1000; } else { if (F.left <= 0) F.left = F.len * 60; F.end = Date.now() + F.left * 1000; F.run = true; } focusUI(); return;
  case 'freset': F.run = false; F.left = F.len * 60; focusUI(); return;
  case 'tap': case 'tundo': case 'treset': {
   const k = todayKey(), DD = day(k);
   if (a === 'tap') { DD.tb = (DD.tb || 0) + 1; DD.tasbih = (DD.tasbih || 0) + 1; if (DD.tb === 33 || DD.tb === 66) buzz(120); else buzz(8); if (DD.tb >= 100) { DD.tb = 0; buzz([120, 80, 120]); toast('Round complete. 100 dhikr.'); } }
   else if (a === 'tundo') { if ((DD.tb || 0) > 0) { DD.tb--; DD.tasbih = Math.max(0, (DD.tasbih || 0) - 1); } }
   else DD.tb = 0;
   touch('d' + k); tasbihUI(); return; }
  case 'compass': startCompass(); return;
  case 'ayahNew': $('#ayah').innerHTML = '<p class="loading">Loading verse</p>'; loadAyah(true); return;
  case 'hadNew': $('#hadith').innerHTML = '<p class="loading">Loading hadith</p>'; loadHadith(true); return;
  case 'serDone': case 'serBack': case 'serReset': {
   keep(['settings']); const s = S.settings.series = {...(S.settings.series || {})}, cur = s[id] || 0;
   s[id] = a === 'serDone' ? cur + 1 : a === 'serBack' ? Math.max(0, cur - 1) : 0;
   touch('settings'); renderSeries(); if (a === 'serDone') toast('Episode marked done. Jazak Allah khair.', true); return; }
  case 'nOn': { const on = !NS().on; setNotify({on}); if (on && notifPerm() === 'default') Notification.requestPermission().then(notifyUI); toast(on ? 'Reminders on' : 'Reminders off'); if (on) checkReminders(); return; }
  case 'nAllow': if (notifPerm() === 'default') Notification.requestPermission().then(r => { notifyUI(); toast(r === 'granted' ? 'Notifications allowed' : 'Notifications not allowed; pop-ups still work'); }); return;
  case 'nTest': { delete NFIRED.test; showPop.t && clearTimeout(showPop.t); notify('test' + Date.now(), 'Test reminder', 'Reminders are working.', 'settings'); return; }
  case 'npopGo': { const g = $('#npop').dataset.go; hidePop(); location.hash = '#' + g; return; }
  case 'npopX': hidePop(); return;
  case 'icsRem': {
   const tk = todayKey(), lead = NS().lead || 10, ev = [];
   for (let i = 0; i < 7; i++) { const k = addDays(tk, i); (S.days[k] ? S.days[k].blocks : []).forEach(b => ev.push({uid:k + '-' + b.id, k, s:b.s, e:b.e, t:b.t, d:'From Daily Planner', alarm:lead})); }
   (S.settings.research || []).filter(r => r.due && r.due >= tk).forEach(r => ev.push({uid:'r-' + r.id, k:r.due, allDay:true, t:'Due: ' + r.title, d:(r.venue || '') + ' ' + (r.status || ''), url:r.link || '', alarmDays:[7, 1]}));
   if (!ev.length) { toast('No blocks or deadlines to export yet'); return; }
   download(makeIcs(ev), 'planner-reminders.ics', 'text/calendar'); toast('Open the file to add reminders to your calendar'); return; }
  case 'ptopic': ptopic = b.dataset.t; renderPTopics(); PAP[ptopic] = feedList(ptopic); renderPapers(); loadPapers(); return;
  case 'paperRefresh': toast('Checking for new papers'); loadPapers(true); return;
  case 'callRefresh': toast('Checking for new calls'); feedUpdate('calls', true).then(() => loadCallNews()).catch(() => toast('Could not check right now')); return;
  case 'pMore': PSHOW[ptopic] = (PSHOW[ptopic] || PER()) + PER(); renderPapers(); return;
  case 'pMore2': { const k = b.dataset.k; PSHOW[k] = (PSHOW[k] || PER()) + PER(); if (k.startsWith('n') || k.startsWith('gn:')) renderNews(); else renderSideFeed(k, k === 'pre' ? '#callpapers' : '#callnews', ''); return; }
  case 'feedDel': {
   FEED.removed = [id, ...FEED.removed.filter(x => x !== id)].slice(0, 3000);
   Object.keys(FEED.lists).forEach(k => FEED.lists[k] = FEED.lists[k].filter(x => x.id !== id)); feedSave();
   PAP[ptopic] = feedList(ptopic); if (tab === 'research') { renderPapers(); renderSideFeed('pre', '#callpapers', 'No new preprints in your areas.'); } else renderSideFeed('calls', '#callnews', 'Nothing new this week.');
   if (tab === 'news') renderNews(); toast('Removed. It will not come back.'); return; }
  case 'savePaper': {
   const p = Object.values(FEED.lists).flat().find(x => x.id === id); if (!p) return;
   const L = S.settings.list, ix = L.findIndex(x => x.id === 'p' + p.id);
   if (ix > -1) L.splice(ix, 1); else L.unshift({id:'p' + p.id, kind:'paper', title:p.t, sub:p.j, img:'', url:p.url, done:false});
   touch('settings'); if (tab === 'research') { renderPapers(); renderSideFeed('pre', '#callpapers', ''); } else renderSideFeed('calls', '#callnews', ''); toast(ix > -1 ? 'Removed from Saved' : 'Saved'); return; }
  case 'trackOpp': {
   const o = oppL(b.dataset.g)[+b.dataset.i]; resForm(null);
   $('#rType').value = o[3]; $('#rStatus').value = 'Idea'; $('#rTitle').value = o[0]; $('#rVenue').value = o[0]; $('#rLink').value = o[2];
   location.hash = '#today'; setTimeout(() => { $('#rform').hidden = false; $('#rDue').focus(); $('#rform').scrollIntoView({block:'center'}); }, 150);
   toast('Add the deadline, then Save'); return; }
  case 'aiOpen': aiOpen(); return;
  case 'aiClose': aiClose(); return;
  case 'aiSug': aiAsk(b.textContent); return;
  case 'aiSaveKey': {
   const v = $('#aiKey').value.trim(); if (!v) { toast('Paste your Groq key first'); return; }
   if (!/^gsk_[A-Za-z0-9]{20,}$/.test(v)) { toast('That does not look like a Groq key. It starts with gsk_'); return; }
   if (!SEC.ok()) { toast('This browser cannot store the key safely'); return; }
   SEC.put('aikey', v).then(() => { $('#aiKey').value = ''; aiUI(); aiRender(); toast('Key saved and encrypted on this device'); }).catch(() => toast('Could not save the key on this device')); return; }
  case 'aiDelKey': SEC.del('aikey'); aiUI(); aiRender(); toast('Key removed from this device'); return;
  case 'aiUndo': { const m = CHAT[+b.dataset.i]; if (!m || !m.undo) return; aiRestore(m.undo); m.undone = true; m.undo = null; aiRender(); aiSaveChat(); toast('Undone'); return; }
  case 'aiClear': CHAT = []; SEC.del('chat'); aiRender(); toast('Chat history cleared'); return;
  case 'rPrev': rAnchor = rShift(rp, rAnchor, -1); renderReview(); return;
  case 'rNext': rAnchor = rShift(rp, rAnchor, 1); if (rAnchor > todayKey()) rAnchor = todayKey(); renderReview(); return;
  case 'rLast': rAnchor = rShift(rp, todayKey(), -1); renderReview(); window.scrollTo({top:0, behavior:'smooth'}); return;
  case 'rCopy': { const txt = reviewText(); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Summary copied')).catch(() => { download(txt, 'review-' + rRange(rp, rAnchor).key + '.txt', 'text/plain'); toast('Summary saved as a file'); }); return; }
  case 'nPick': nSel[b.dataset.r] = id; renderNews(); loadNews(); return;
  case 'newsRefresh': toast('Checking for news'); loadNews(true); return;
  case 'cDel': { const l = b.dataset.l, C = CUST(), arr = [...C[l]]; const [x] = arr.splice(+b.dataset.i, 1); setCust({[l]:arr}); renderCustom(); toast('Removed ' + (x.name || x.t || '')); return; }
  case 'cReset': setCust({news:null, topics:null}); renderCustom(); toast('Alerts and topics reset'); return;
  case 'sgrp': sgrp = b.dataset.g; LSHOW.schol = PER(); renderSchol(); return;
  case 'lMore': case 'lLess': { const k = b.dataset.k; LSHOW[k] = a === 'lLess' ? PER() : (LSHOW[k] || PER()) + PER(); if (k === 'conf' || k === 'jour') renderOpps(); else if (k === 'schol') renderSchol(); else renderShelf(k); return; }
  case 'trackSch': {
   const o = SCHL()[+b.dataset.i], t = o[1], v = o[1].split(' ')[0], l = o[3], ty = o[0] === 'res' ? 'grant' : 'application', due = '';
   resForm(null); $('#rType').value = ty; $('#rStatus').value = 'Idea'; $('#rTitle').value = t; $('#rVenue').value = v; $('#rLink').value = l; if (due) $('#rDue').value = due;
   location.hash = '#today'; setTimeout(() => { $('#rform').hidden = false; $('#rDue').focus(); $('#rform').scrollIntoView({block:'center'}); }, 150);
   toast(due ? 'Check the details, then Save' : 'Add the deadline, then Save'); return; }
  case 'btopic': btopic = b.dataset.t; BK = null; renderBTopics(); $('#book').innerHTML = '<p class="loading">Loading</p>'; $('#booklist').innerHTML = ''; loadBooks(); return;
  case 'bookNew': $('#book').innerHTML = '<p class="loading">Finding another pick</p>'; loadBooks(true); return;
  case 'saveBook': {
   if (!BK) return; const L = S.settings.list; if (L.some(x => x.id === 'b' + BK.key)) return;
   L.unshift({id:'b' + BK.key, kind:'book', title:BK.title, sub:BK.authors, img:`https://covers.openlibrary.org/b/id/${BK.cover}-S.jpg`, url:bookAccess(BK)[2], done:false});
   touch('settings'); renderBook(); toast('Saved'); return; }
  case 'bFill': { const b = e.target.closest('[data-s]'), D = day(sel); keep(['d' + sel]); const t = b.dataset.t || 'Focus time'; D.blocks.push({id:uid(), t, s:+b.dataset.s, e:+b.dataset.e, c:'Research'}); touch('d' + sel); renderToday(); toast('Block added: ' + t, true); return; }
  case 'ytPick': ytFilter = id; if (!ytPlaying) ytNow = null; PSHOW.yt = 0; renderYt(); return;
  case 'ytPlay': { const v = e.target.closest('[data-v]').dataset.v; ytNow = ytItems().find(x => x.v === v) || ytNow; ytPlaying = true; renderYt(); if (ytNow) ytOpen(ytNow); if (e.target.closest('.yv')) $('#ytbox').scrollIntoView({behavior:'smooth', block:'center'}); return; }
  case 'vOpen': VM.open(); return;
  case 'vEnd': VM.close(); return;
  case 'vTap': VM.tap(); return;
  case 'vMute': VM.mute(); return;
  case 'tMenu': tMenu(id); return;
  case 'tClose': tClose(); renderToday(); return;
  case 'tDur': { const t = D.tasks.find(x => x.id === TM); if (!t) return; keep([sel]); t.dur = +b.dataset.v; touch('d' + sel); gPush(t, sel); tMenu(TM); renderToday(); return; }
  case 'tMove': { const t = D.tasks.find(x => x.id === TM); if (!t) return; keep([sel, b.dataset.to === 'later' ? sel : b.dataset.to]);
   if (b.dataset.to === 'later') { t.at = findSlot(sel, t.dur || TDUR, Math.max(nowMin() + 60, t.at || 0), t.id); touch('d' + sel); gPush(t, sel); toast('Moved to ' + fmtT(t.at) + ' today', true); }
   else { const to = b.dataset.to, m = moveTask(sel, t.id, to); if (m) toast('Moved to ' + niceDay(to) + ' at ' + fmtT(m.at), true, to); }
   tClose(); renderToday(); return; }
  case 'tDel': { const t = D.tasks.find(x => x.id === TM); if (!t) return; keep([sel]); gDel(t); D.tasks = D.tasks.filter(x => x.id !== TM); touch('d' + sel); tClose(); renderToday(); toast('Task deleted', true); return; }
  case 'tmove': { const open = D.tasks.filter(t => !t.done); if (!open.length) return; const to = addDays(sel < todayKey() ? todayKey() : sel, sel < todayKey() ? 0 : 1); keep([sel, to]); open.forEach(t => moveTask(sel, t.id, to)); renderToday(); toast(open.length + ' unfinished task' + (open.length > 1 ? 's' : '') + ' moved to ' + niceDay(to), true, to); return; }
  case 'odOpen': ODOPEN = !ODOPEN; tasks(); return;
  case 'odAll': { const od = overdue(), t0 = todayKey(); keep([t0, ...new Set(od.map(x => x.k))]); od.forEach(x => moveTask(x.k, x.t.id, t0)); renderToday(); toast(od.length + ' task' + (od.length > 1 ? 's' : '') + ' added to today', true); return; }
  case 'odOne': { const to = addDays(todayKey(), +b.dataset.to); keep([b.dataset.k, to]); const m = moveTask(b.dataset.k, id, to); renderToday(); if (m) toast('Moved to ' + niceDay(to) + ' at ' + fmtT(m.at), true, to); return; }
  case 'odDone': { const DD = day(b.dataset.k), t = DD.tasks.find(x => x.id === id); if (!t) return; keep([b.dataset.k]); t.done = true; touch('d' + b.dataset.k); gPush(t, b.dataset.k); renderToday(); toast('Marked done', true); return; }
  case 'ytClose': ytClose(); return;
  case 'ytExpand': location.hash = '#deen'; return;
  case 'ytMore': PSHOW.yt = (PSHOW.yt || PER()) + PER(); renderYt(); return;
  case 'ytRefresh': ytAll(true); return;
  case 'dbMore': LSHOW.dbook = (LSHOW.dbook || PER()) + PER(); renderDeenBooks(); return;
  case 'ytDel': keep(['settings']); S.settings.yt = (S.settings.yt || []).filter(x => x.id !== id); ytFilter = 'all'; ytNow = null; touch('settings'); renderYt(); toast('Source removed', true); return;
  case 'listDone': { const x = S.settings.list.find(x => x.id === id); if (x) { x.done = !x.done; touch('settings'); renderList(); } return; }
  case 'listDel': keep(['settings']); S.settings.list = S.settings.list.filter(x => x.id !== id); touch('settings'); renderList(); toast('Removed from Saved', true); return;
  case 'savePray': {
   Object.assign(S.settings, {city:$('#sCity').value.trim() || 'Ann Arbor', state:$('#sState').value.trim(), country:$('#sCountry').value.trim() || 'US', method:+$('#sMethod').value, school:+$('#sSchool').value});
   touch('settings'); PT = null; QB = null; EVS = null; await loadPrayer(true); toast(PT ? 'Prayer times updated for ' + S.settings.city : 'Saved, but prayer times could not load'); return; }
  case 'google': {
   const p = gProvider();
   try { const r = await gAuth(p); if (r && saveGTok(r.credential)) toast('Signed in. Your Google Calendar is connected too.'); }
   catch (x) { toast(authMsg(x)); }
   return; }
  case 'emIn': case 'emNew': {
   const em = $('#em').value.trim(), pw = $('#pw').value;
   if (!em || !pw) { toast('Enter your email and password'); return; }
   try { await emAuth(a === 'emIn', em, pw); $('#pw').value = ''; }
   catch (x) { toast(authMsg(x)); } return; }
  case 'emReset': { const em = $('#em').value.trim(); if (!em) { toast('Type your email first'); return; } try { await firebase.auth().sendPasswordResetEmail(em); toast('Reset email sent to ' + em); } catch (x) { toast(authMsg(x)); } return; }
  case 'signout': signOutClean(e.target.closest('button')); return;
  case 'export': {
   const blob = new Blob([JSON.stringify(S, null, 1)], {type:'application/json'}), u = URL.createObjectURL(blob), l = document.createElement('a');
   l.href = u; l.download = 'planner-backup-' + todayKey() + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); return; }
  case 'importPaste': importData($('#pasteData').value); return;
  default: return;
 }
 touch(doc); renderToday();
});
document.addEventListener('change', e => {
 if (e.target.id === 'sGTasks') { S.settings.gTasks = e.target.checked; touch('settings'); if (e.target.checked) { toast(calToken() ? 'Your tasks are being added to Google Calendar' : 'Tasks will go to Google Calendar once it is connected'); gFlush(); } else toast('New task changes stay in the planner only'); calUI(); return; }
 if (e.target.id === 'tsTime' && TM) { const D = day(sel), t = D.tasks.find(x => x.id === TM), v = hm(e.target.value); if (t && v != null) { keep([sel]); t.at = v; touch('d' + sel); gPush(t, sel); renderToday(); toast('Time set to ' + fmtT(v), true); } return; }
 if (e.target.id === 'tsDate' && TM) { const to = e.target.value; if (!/^\d{4}-\d{2}-\d{2}$/.test(to) || to < todayKey() || to === sel) return; keep([sel, to]); const m = moveTask(sel, TM, to); tClose(); renderToday(); if (m) toast('Moved to ' + niceDay(to) + ' at ' + fmtT(m.at), true, to); return; }
 if (e.target.classList.contains('wsel')) { const t = day(sel).tasks.find(x => x.id === e.target.dataset.id); if (t) { t.win = e.target.value || null; touch('d' + sel); renderToday(); } }
});
function importData(txt) {
 let v; try { v = JSON.parse(txt); } catch (e) { toast('That does not look like planner data.'); return; }
 if (!v || typeof v.days !== 'object') { toast('That does not look like planner data.'); return; }
 let n = 0, rn = 0;
 Object.entries(v.days).forEach(([k, d]) => { if (/^\d{4}-\d\d-\d\d$/.test(k) && d) { const nv = {...blank(), ...smartMerge(d, S.days[k] || {}, blank())}; if (stableStr(nv) !== stableStr(S.days[k] || blank())) { S.days[k] = nv; dirty.add('d' + k); n++; } } });
 if (v.settings) {
  const before = (S.settings.research || []).length;
  S.settings = {...structuredClone(DEF), ...smartMerge(v.settings, S.settings, DEF)};
  if (S.settings.reciter === 'ar.alafasy') S.settings.reciter = 'matrood';
  rn = (S.settings.research || []).length - before;
  dirty.add('settings');
 }
 { const pd = $('#pasteData'); if (pd) pd.value = ''; } saveLocal(); flush(); renderAll(); toast('Restored. ' + n + ' day' + (n === 1 ? '' : 's') + ' filled in' + (rn > 0 ? ', ' + rn + ' research item' + (rn === 1 ? '' : 's') + ' back' : '') + '. Nothing newer was replaced.');
}
$('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; f.text().then(importData); e.target.value = ''; });
$('#sCid').addEventListener('change', e => { S.settings.gClientId = e.target.value.trim(); touch('settings'); toast('Client ID saved'); });
$('#sReciter').addEventListener('change', e => { S.settings.reciter = e.target.value; touch('settings'); AY = null; toast('Reciter saved'); });
$('#qaform').addEventListener('submit', e => { e.preventDefault(); quickAdd(); });
$('#aiForm').addEventListener('submit', e => { e.preventDefault(); const v = $('#aiIn').value.trim(); if (!v || aiBusy) return; $('#aiIn').value = ''; $('#aiIn').style.height = ''; aiAsk(v); });
$('#aiIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('#aiForm').requestSubmit(); } });
/* ---------- voice mode: talk with the assistant, it answers out loud ---------- */
const VM = (() => {
 const SR = window.SpeechRecognition || window.webkitSpeechRecognition, TTS = window.speechSynthesis;
 const ok = !!(SR && TTS);
 let st = 'off', rec = null, muted = false, quiet = 0, voice = null;
 const el = id => document.getElementById(id);
 function pickVoice() {
  const vs = TTS.getVoices(), lang = (navigator.language || 'en-US').slice(0, 2);
  const en = vs.filter(v => v.lang && v.lang.toLowerCase().startsWith(lang === 'en' ? 'en' : lang));
  voice = en.find(v => /natural|premium|enhanced|samantha|google us english|aria|jenny/i.test(v.name)) || en.find(v => v.default) || en[0] || vs[0] || null;
 }
 if (ok) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
 function set(s, msg) {
  st = s; const o = el('vMode'); if (!o) return;
  o.dataset.st = s;
  el('vSt').textContent = msg || {listen:'Listening', think:'Thinking', speak:'Speaking. Tap the circle to interrupt', idle:'Paused. Tap the circle to talk'}[s] || '';
  el('vMute').textContent = muted ? 'Unmute' : 'Mute';
 }
 const clean = t => String(t || '').replace(/\[(?:P|F|W)?\d+\]/g, '').replace(/https?:\/\/\S+/g, '').replace(/[#*_`>|]/g, '').replace(/^\s*[-•]\s*/gm, '').split(/\n\s*Sources?:/i)[0].replace(/\s+/g, ' ').replace(/ ([.,!?;:])/g, '$1').trim();
 function speak(text) {
  return new Promise(res => {
   const parts = clean(text).match(/[^.!?]+[.!?]*/g) || [];
   if (!parts.length) { res(); return; }
   set('speak'); let i = 0;
   const next = () => {
    if (st !== 'speak' || i >= parts.length) { res(); return; }
    const u = new SpeechSynthesisUtterance(parts[i++].trim()); if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = 1; u.onend = next; u.onerror = next; TTS.speak(u);
   };
   next();
  });
 }
 function listen() {
  if (st === 'off') return;
  if (muted) { set('idle', 'Microphone muted. Tap Unmute to talk'); return; }
  try { rec && rec.abort(); } catch (e) {}
  rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = false;
  let fin = '';
  rec.onresult = ev => { let t = ''; fin = ''; for (let i = 0; i < ev.results.length; i++) { if (ev.results[i].isFinal) fin += ev.results[i][0].transcript; else t += ev.results[i][0].transcript; } el('vYou').textContent = (fin + t).trim(); };
  rec.onerror = ev => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') { set('idle', 'Microphone is blocked. Allow it for this site in your browser settings.'); st = 'idle'; } };
  rec.onend = () => {
   rec = null; if (st !== 'listen') return;
   const q = fin.trim();
   if (!q) { quiet++; if (quiet >= 3) set('idle'); else listen(); return; }
   quiet = 0; ask(q);
  };
  set('listen'); el('vYou').textContent = '';
  try { rec.start(); } catch (e) { set('idle'); }
 }
 async function ask(q) {
  set('think'); el('vAi').textContent = '';
  if (aiBusy) { set('idle', 'Still answering the last question'); return; }
  const n = CHAT.length;
  await aiAsk(q, {voice:true});
  if (st === 'off') return;
  const reply = CHAT.slice(n).reverse().find(m => m.r === 'a' && m.c) || CHAT.slice(n).reverse().find(m => m.r === 'err' || m.r === 'sys');
  const txt = reply ? reply.c : 'Sorry, I did not get an answer.';
  el('vAi').textContent = clean(txt);
  await speak(reply && reply.r === 'a' && reply.done && reply.done.length ? txt + ' ' + reply.done.map(d => d.msg).join('. ') + '.' : txt);
  if (st === 'speak') listen();
 }
 function open() {
  if (!ok) { toast('Voice mode needs Safari, Chrome or Edge'); return; }
  aiLoadChat && aiLoadChat();
  TTS.cancel(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; TTS.speak(u); /* unlocks speech on iPhone, inside the tap */
  muted = false; quiet = 0; el('vMode').hidden = false; document.body.classList.add('vopen');
  el('vYou').textContent = ''; el('vAi').textContent = 'Ask about your day, your tasks or an evidence question.';
  st = 'listen'; listen();
 }
 function close() { st = 'off'; try { rec && rec.abort(); } catch (e) {} rec = null; TTS.cancel(); el('vMode').hidden = true; document.body.classList.remove('vopen'); aiRender(); }
 function tap() {
  if (st === 'speak') { st = 'listen'; TTS.cancel(); listen(); }
  else if (st === 'idle') { muted = false; quiet = 0; st = 'listen'; listen(); }
  else if (st === 'listen') { try { rec && rec.stop(); } catch (e) {} }
 }
 function mute() { muted = !muted; if (muted) { try { rec && rec.abort(); } catch (e) {} TTS.cancel(); st = 'idle'; set('idle', 'Microphone muted. Tap Unmute to talk'); } else { quiet = 0; st = 'listen'; listen(); } }
 return {ok, open, close, tap, mute, get state() { return st; }};
})();
if (VM.ok) $$('.vbtn').forEach(b => b.hidden = false);

/* voice dictation for the assistant: the browser's own speech recognition */
(() => {
 const SR = window.SpeechRecognition || window.webkitSpeechRecognition, btn = $('#aiMic'), box = $('#aiIn');
 if (!SR || !btn) return;
 btn.hidden = false;
 let rec = null, base = '', live = false;
 const stop = () => { if (rec) { try { rec.stop(); } catch (e) {} } };
 const ui = on => { live = on; btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on); btn.setAttribute('aria-label', on ? 'Stop dictation' : 'Speak your question'); box.placeholder = on ? 'Listening. Speak now' : 'Ask a question'; };
 btn.addEventListener('click', () => {
  if (live) { stop(); return; }
  rec = new SR(); rec.lang = navigator.language || 'en-US'; rec.interimResults = true; rec.continuous = true;
  base = box.value ? box.value.replace(/\s*$/, ' ') : '';
  rec.onresult = ev => { let fin = '', tmp = ''; for (let i = 0; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += t; else tmp += t; } box.value = (base + fin + tmp).replace(/\s+/g, ' ').trimStart(); box.dispatchEvent(new Event('input')); };
  rec.onerror = ev => { ui(false); const m = {'not-allowed':'Microphone is blocked. Allow it for this site in your browser settings.', 'service-not-allowed':'Dictation is not available here. Use the microphone on your keyboard instead.', 'no-speech':'No speech heard. Tap the microphone and try again.', 'network':'Dictation needs an internet connection.', 'audio-capture':'No microphone was found.'}[ev.error]; if (m) toast(m); };
  rec.onend = () => { ui(false); rec = null; box.focus(); };
  try { rec.start(); ui(true); } catch (e) { ui(false); toast('Could not start dictation. Try again.'); }
 });
 $('#aiForm').addEventListener('submit', stop, true);
 addEventListener('hashchange', stop);
})();
$('#aiIn').addEventListener('input', e => { e.target.style.height = ''; e.target.style.height = Math.min(140, e.target.scrollHeight) + 'px'; });
$('.aimode').addEventListener('click', e => { const b = e.target.closest('[data-am]'); if (!b) return; aiMode = b.dataset.am; $$('.aimode button').forEach(x => x.classList.toggle('on', x === b)); });
$('#aiWeb').addEventListener('change', e => { S.settings.ai = {...aiSet(), web:e.target.checked}; touch('settings'); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('ai-open')) aiClose(); });
$('#custBody').addEventListener('submit', e => {
 const f = e.target.closest('.cform'); if (!f) return; e.preventDefault();
 const v = Object.fromEntries(new FormData(f).entries()), l = f.dataset.l, C = CUST();
 Object.keys(v).forEach(k => v[k] = String(v[k]).trim());
 if (l === 'news') setCust({news:[...C.news, {id:'u' + uid(), name:clip(v.name, 40), q:clip(v.q, 160), r:REGIONS[v.r] ? v.r : 'US'}]});
 if (l === 'topics') setCust({topics:[...C.topics, {id:'u' + uid(), name:clip(v.name, 40), q:clip(v.q, 400)}]});
 if (l === 'opps') { if (!/^https:\/\//.test(v.url)) { toast('Use a link that starts with https://'); return; } setCust({opps:[...C.opps, {name:clip(v.name, 80), url:v.url, note:clip(v.note, 100), g:v.g}]}); }
 if (l === 'books') setCust({books:[...C.books, {t:clip(v.t, 120), a:clip(v.a, 80), s:v.s === 'methods' ? 'methods' : 'classics'}]});
 renderCustom(); toast('Added');
});
$('#custBody').addEventListener('toggle', e => { const d = e.target.closest && e.target.closest('details.cust'); if (d) OPENC[d.dataset.t] = d.open; }, true);
$('#custBody').addEventListener('change', e => {
 if (e.target.id === 'cPer') { setCust({per:+e.target.value}); toast('Shows ' + e.target.value + ' at a time'); return; }
 const h = e.target.dataset.hide; if (h) { setCust({hide:{...CUST().hide, [h]:!e.target.checked}}); applyHide(); }
});
$('#rseg').addEventListener('click', e => { const b = e.target.closest('[data-rp]'); if (!b) return; rp = b.dataset.rp; rAnchor = todayKey(); renderReview(); });
['blocks', 'tasks', 'prayer', 'deadlines', 'review'].forEach(k => $('#n_' + k).addEventListener('change', e => setNotify({[k]:e.target.checked})));
$('#nLead').addEventListener('change', e => setNotify({lead:+e.target.value}));
$('#ytadd').addEventListener('submit', e => {
 e.preventDefault(); const v = $('#ytUrl').value, p = parseYt(v);
 if (!p) { toast('That is not a YouTube link'); return; }
 if (p.err) { toast('For a channel, open it on YouTube, tap Share, then Copy channel ID, and paste that.'); return; }
 const nm = $('#ytName').value.trim(), lang = $('#ytLang').value;
 const name = nm || (p.kind === 'video' ? 'Saved video' : p.kind === 'playlist' ? 'Saved playlist' : 'Saved channel') + ' ' + ((S.settings.yt || []).length + 1);
 if (ytList().some(s => s.ref === p.ref)) { toast('That source is already in Watch'); return; }
 const s = {id:'u' + uid(), name, lang, kind:p.kind, ref:p.ref};
 S.settings.yt = [...(S.settings.yt || []), s];
 ytFilter = s.id; ytNow = null; ytPlaying = false; $('#ytUrl').value = ''; $('#ytName').value = ''; touch('settings'); renderYt(); ytUpdate(s, true).then(renderYt); toast('Added. Its newest videos will load now and refresh every day.');
});
$('#qa').addEventListener('input', quickPreview);
document.addEventListener('keydown', e => {
 if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); location.hash = '#today'; setTimeout(qaOpen, 50); return; }
 if (e.key !== 'Enter' || !e.target.classList.contains('addtop')) return; e.preventDefault();
 const v = e.target.value.trim(); if (!v) return; e.target.value = ''; newTask(sel, v, {top:true}); touch('d' + sel); renderToday(); const nx = $('.addtop'); if (nx) nx.focus();
});
document.addEventListener('focusout', e => {
 if (!e.target.classList || !e.target.classList.contains('addtop')) return; const v = e.target.value.trim(); if (!v) return;
 e.target.value = ''; newTask(sel, v, {top:true}); touch('d' + sel); setTimeout(renderToday, 0);
});
$('#bc').innerHTML = CATS.map(c => `<option>${c[0]}</option>`).join('');
const resetB = () => { editB = null; $('#bt').value = ''; $('#bsave').textContent = 'Add block'; $('#bdel').hidden = true; $('#bdet').open = false; };
$('#bform').addEventListener('submit', e => {
 e.preventDefault(); const t = $('#bt').value.trim(), s = toMin($('#bs').value), en = toMin($('#be').value), c = $('#bc').value;
 if (!t) { $('#bt').focus(); toast('Give the block a name'); return; }
 if (en <= s) { toast('End time must be after start time'); return; }
 const D = day(sel);
 if (editB) { const x = D.blocks.find(x => x.id === editB); if (x) Object.assign(x, {t, s, e:en, c}); } else D.blocks.push({id:uid(), t, s, e:en, c});
 $('#bs').value = toVal(en); $('#be').value = toVal(Math.min(1439, en + 60));
 resetB(); touch('d' + sel); renderToday();
});
$('#bdel').onclick = () => { keep([sel]); const D = day(sel); D.blocks = D.blocks.filter(x => x.id !== editB); resetB(); touch('d' + sel); renderToday(); toast('Block deleted', true); };
$('#bcancel').onclick = resetB;
$('#rform').addEventListener('submit', e => {
 e.preventDefault(); const title = $('#rTitle').value.trim(); if (!title) { toast('Give it a title'); $('#rTitle').focus(); return; }
 const v = {type:$('#rType').value, status:$('#rStatus').value, title, venue:$('#rVenue').value.trim(), due:$('#rDue').value, link:$('#rLink').value.trim(), notes:$('#rNotes').value.trim()};
 const R = S.settings.research = [...(S.settings.research || [])];
 if (editR) { const i = R.findIndex(r => r.id === editR); if (i > -1) { const log = [...(R[i].log || [])]; if (R[i].status !== v.status) log.push({s:v.status, d:todayKey()}); R[i] = {...R[i], ...v, log}; } } else R.push({id:uid(), created:todayKey(), ...v, log:[{s:v.status, d:todayKey()}]});
 $('#rform').hidden = true; touch('settings'); research(); toast(editR ? 'Saved' : 'Added to your research pipeline'); editR = null;
});
$('#rCancel').onclick = () => { $('#rform').hidden = true; editR = null; };
$('#rDel').onclick = () => { if (!editR) return; keep(['settings']); S.settings.research = (S.settings.research || []).filter(r => r.id !== editR); editR = null; $('#rform').hidden = true; touch('settings'); research(); toast('Removed', true); };
$('#wake').onchange = e => { S.settings.wake = +e.target.value; touch('settings'); renderToday(); };
$('#sleep').onchange = e => { S.settings.sleep = +e.target.value; touch('settings'); renderToday(); };
$('#hform').addEventListener('submit', e => { e.preventDefault(); const v = $('#newhab').value.trim(); if (!v) return; S.settings.habits.push({id:uid(), name:v}); $('#newhab').value = ''; touch('settings'); habits(); });
$('#notes').addEventListener('input', e => { day(sel).notes = e.target.value; touch('d' + sel); });
[0, 1, 2].forEach(i => $('#g' + i).addEventListener('input', e => { const D = day(sel); D.good = [...(D.good || ['', '', ''])]; D.good[i] = e.target.value; touch('d' + sel); }));

function renderAll() { renderToday(); research(); renderPrayer(); renderSeries(); tasbihUI(); renderList(); if (typeof NEWREADY !== 'undefined' && NEWREADY) newAll(); if (page === 'review' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#rRefl'))) renderReview(); }

/* hide images that fail to load instead of showing a broken icon */
document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);

/* ---------- start ---------- */
let lastDay = todayKey();
setInterval(() => { if (page === 'deen') { countdown(); dockPlace(); } if (YTP.on && Date.now() % 15000 < 1000) wUI(); }, 1000);
setInterval(() => {
 if (todayKey() !== lastDay) { if (sel === lastDay) sel = todayKey(); lastDay = todayKey(); PT = AY = HD = BK = BLIST = CALLS = EVS = NM = null; PAP = {}; loadPrayer(); setTimeout(feedAll, 5000); }
 if (page === 'today') { hdr(); salahToday(); tasks(); if (sel === todayKey()) blocks(); }
 if (page === 'deen' && PT) renderPrayer();
 applyTheme(); if (page === 'today') hdr();
}, 60000);
loadLocal();
try { JSON.parse(localStorage.getItem('pdirty') || '[]').forEach(id => { if (typeof id === 'string') dirty.add(id); }); } catch (e) {}
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty.size) flush(); });
addEventListener('pagehide', () => { if (dirty.size) flush(); });
applyTheme();
quickPreview();
route();
loadPrayer();
initSync();
if (calWanted() || clientId()) loadGsi().catch(() => {});
setInterval(() => { if (calToken() && page === 'today') { GCAL.ev[sel] = null; loadCal(sel); } }, 600000);
setInterval(checkReminders, 30000); setTimeout(checkReminders, 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminders(); if (Object.keys(FEEDQ()).some(feedDue)) feedAll(); } });
setInterval(() => { if (!document.hidden && Object.keys(FEEDQ()).some(feedDue)) feedAll(); }, 30 * 60000);
setTimeout(() => { if (Object.keys(FEEDQ()).some(feedDue)) feedAll(); }, 6000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});

/* ===== growth, rewards, mood boost, daily knowledge, weekly story ===== */
/* Daily Planner: growth, rewards, mood boost, daily knowledge and weekly story.
   Loaded after app.js and uses its helpers ($, S, day, sel, todayKey, addDays, touch, toast, esc, fmtT, dur, PRAYERS, stat, MOODS). */

/* ---------- content ---------- */
const CARDS = [
 ['q1', 'Quran 94:6', 'Indeed, with hardship comes ease.', 'deen'],
 ['q2', 'Quran 2:286', 'Allah does not burden a soul beyond what it can bear.', 'deen'],
 ['h1', 'Sahih al-Bukhari 1; Sahih Muslim 1907', 'Actions are judged by intentions, and everyone will have what they intended.', 'deen'],
 ['h2', 'Sahih Muslim 2699', 'Whoever takes a path in search of knowledge, Allah makes easy for him a path to Paradise.', 'deen'],
 ['h3', 'Sahih al-Bukhari 6464; Sahih Muslim 783', 'The most beloved deeds to Allah are those done consistently, even if they are small.', 'deen'],
 ['h4', 'Sahih Muslim 2664', 'The strong believer is better and more beloved to Allah than the weak believer, and there is good in both.', 'deen'],
 ['h5', 'Sahih al-Bukhari 13; Sahih Muslim 45', 'None of you truly believes until he loves for his brother what he loves for himself.', 'deen'],
 ['h6', 'Sahih al-Bukhari 69', 'Make things easy and do not make them difficult; give good news and do not drive people away.', 'deen'],
 ['h7', 'Sahih al-Bukhari 5678', 'Allah has not sent down a disease without sending down a cure for it.', 'deen'],
 ['s1', 'Cell biology', 'Your body has roughly 37 trillion cells, according to a 2013 estimate in Annals of Human Biology.', 'sci'],
 ['s2', 'Blood', 'A red blood cell circulates for about 120 days before the spleen and liver recycle it.', 'sci'],
 ['s3', 'Genetics', 'Stretched out, the DNA in a single human cell would be about 2 metres long.', 'sci'],
 ['s4', 'Brain', 'The brain is about 2% of body weight but uses roughly 20% of the body\u2019s resting energy.', 'sci'],
 ['s5', 'Neuroscience', 'Dopamine is tied more to wanting and anticipating a reward than to the pleasure itself, which is why starting a task can be the hardest part.', 'sci'],
 ['s6', 'Nerves', 'Myelinated nerve fibres can carry signals at up to about 120 metres per second.', 'sci'],
 ['s7', 'Sleep', 'In 2013, Xie and colleagues showed in mice that the brain clears waste products faster during sleep.', 'sci'],
 ['s8', 'History of medicine', 'In the 13th century, Ibn al-Nafis described how blood passes through the lungs, centuries before William Harvey.', 'sci'],
 ['s9', 'History of medicine', 'Al-Razi (Rhazes) wrote the first clear clinical account separating smallpox from measles, in the 10th century.', 'sci'],
 ['s10', 'History of medicine', 'Ibn Sina\u2019s Canon of Medicine was taught in European universities into the 17th century.', 'sci'],
 ['s11', 'Public health', 'In 1854, John Snow linked a London cholera outbreak to the Broad Street water pump by mapping cases.', 'sci'],
 ['s12', 'Nursing', 'Florence Nightingale used polar area diagrams in 1858 to show that most soldiers\u2019 deaths came from preventable disease.', 'sci'],
 ['s13', 'Vaccines', 'The WHO declared smallpox eradicated in 1980, about 184 years after Edward Jenner\u2019s first vaccine in 1796.', 'sci'],
 ['s14', 'Nobel Prize 2023', 'Katalin Karik\u00f3 and Drew Weissman won the Nobel Prize for the mRNA modifications that made the COVID-19 vaccines possible.', 'sci'],
 ['s15', 'Nobel Prize 2020', 'Jennifer Doudna and Emmanuelle Charpentier won the chemistry Nobel for CRISPR-Cas9 gene editing.', 'sci'],
 ['s16', 'Cancer research', 'HeLa cells, taken from Henrietta Lacks in 1951 without her consent, became the first immortal human cell line.', 'sci'],
 ['s17', 'Medicine', 'Insulin was first isolated for treatment in 1921\u20131922 by Banting and Best in Toronto.', 'sci'],
 ['s18', 'Eye', 'The cornea has no blood vessels; it takes much of its oxygen straight from the air.', 'sci'],
 ['s19', 'Microbiome', 'A 2016 estimate found bacterial cells in the body roughly match human cells in number, about 1.3 to 1.', 'sci'],
 ['s20', 'Behaviour', 'Planning pleasant activities, called behavioral activation, works about as well as cognitive therapy for low mood in trials.', 'sci']];

const QUIZ = [
 ['Which organelle produces most of a cell\u2019s ATP?', ['Mitochondria', 'Ribosome', 'Golgi apparatus', 'Lysosome'], 'Mitochondria make most ATP through oxidative phosphorylation.'],
 ['About how long does a human red blood cell circulate?', ['About 120 days', 'About 7 days', 'About one year', 'About 30 days'], 'After about 120 days, red cells are recycled, mostly in the spleen.'],
 ['Which neurotransmitter is most linked to motivation and anticipating reward?', ['Dopamine', 'Acetylcholine', 'Glycine', 'Histamine'], 'Dopamine signals expected reward and drives "wanting".'],
 ['Which part of a neuron insulates the axon and speeds conduction?', ['Myelin sheath', 'Dendrite', 'Synaptic cleft', 'Soma'], 'Myelin lets signals jump between nodes of Ranvier.'],
 ['Which are the most abundant white blood cells in adults?', ['Neutrophils', 'Basophils', 'Eosinophils', 'Monocytes'], 'Neutrophils are usually about half or more of white cells.'],
 ['Which cells make insulin?', ['Beta cells of the pancreas', 'Hepatocytes in the liver', 'Cells of the adrenal cortex', 'Kidney tubule cells'], 'Beta cells in the islets of Langerhans make insulin.'],
 ['Who discovered penicillin in 1928?', ['Alexander Fleming', 'Louis Pasteur', 'Joseph Lister', 'Robert Koch'], 'Fleming noticed mould killing bacteria on a culture plate.'],
 ['Who described the pulmonary circulation in the 13th century?', ['Ibn al-Nafis', 'Ibn Sina', 'Al-Razi', 'Al-Zahrawi'], 'Ibn al-Nafis described blood passing through the lungs.'],
 ['Al-Razi is known for the first clear clinical distinction between which two diseases?', ['Smallpox and measles', 'Malaria and typhoid', 'Leprosy and syphilis', 'Cholera and dysentery'], 'His treatise on smallpox and measles is a classic of clinical description.'],
 ['What does neutropenia mean?', ['A low neutrophil count', 'A low platelet count', 'A low red cell count', 'A high white cell count'], 'Neutropenia is common after chemotherapy and raises infection risk.'],
 ['Which vitamin does the skin make with sunlight?', ['Vitamin D', 'Vitamin C', 'Vitamin B12', 'Vitamin K'], 'UVB light turns a cholesterol precursor in the skin into vitamin D3.'],
 ['In 1854, who mapped cholera cases around London\u2019s Broad Street pump?', ['John Snow', 'Edward Jenner', 'Florence Nightingale', 'Ignaz Semmelweis'], 'Snow\u2019s map is a founding moment of epidemiology.'],
 ['Who developed the first vaccine, against smallpox, in 1796?', ['Edward Jenner', 'Louis Pasteur', 'Jonas Salk', 'Albert Sabin'], 'Jenner used cowpox to protect against smallpox.'],
 ['In which year did the WHO declare smallpox eradicated?', ['1980', '1965', '1995', '2001'], 'Smallpox is the only human disease eradicated so far.'],
 ['The 2023 Nobel Prize to Karik\u00f3 and Weissman was for work enabling which vaccines?', ['mRNA vaccines', 'Polio vaccines', 'HPV vaccines', 'BCG vaccines'], 'Their base modifications stopped mRNA from triggering harmful inflammation.'],
 ['Which tool did Doudna and Charpentier adapt for gene editing?', ['CRISPR-Cas9', 'Taq polymerase', 'Reverse transcriptase', 'DNA ligase'], 'They won the 2020 Nobel Prize in Chemistry.'],
 ['Which hormone rises in darkness and helps regulate sleep?', ['Melatonin', 'Cortisol', 'Oxytocin', 'Thyroxine'], 'The pineal gland releases melatonin in the evening.'],
 ['What resting heart rate range is usually cited as normal for adults?', ['60\u2013100 beats per minute', '40\u201350 beats per minute', '100\u2013140 beats per minute', '30\u201360 beats per minute'], 'Trained athletes can sit below 60 without disease.'],
 ['Which was the first immortal human cell line, from 1951?', ['HeLa', 'HEK293', 'Jurkat', 'MCF-7'], 'HeLa cells came from Henrietta Lacks\u2019s cervical cancer.'],
 ['A p-value of 0.03 means:', ['If there were no true effect, results this extreme would appear about 3% of the time', 'There is a 3% chance the null hypothesis is true', 'The effect is large', 'There is a 97% chance the result will replicate'], 'A p-value is about the data, assuming the null is true. It is not the probability the null is true.'],
 ['An odds ratio of 1.0 means:', ['No association', 'Twice the odds', 'A strong protective effect', 'The outcome is certain'], 'An OR of 1 means equal odds in both groups.'],
 ['A variable linked to both exposure and outcome that distorts their association is a:', ['Confounder', 'Mediator', 'Moderator', 'Instrument'], 'Adjusting for confounders reduces this bias.'],
 ['In multilevel models, the intraclass correlation (ICC) shows:', ['The share of outcome variance between clusters', 'The strength of a predictor', 'The number of levels', 'The sample size per cluster'], 'A higher ICC means more clustering, so a multilevel model matters more.'],
 ['Which regression suits a binary outcome?', ['Logistic regression', 'Linear regression', 'Poisson regression', 'Cox regression'], 'Logistic regression models the log odds of the outcome.'],
 ['Which design best tests whether an intervention causes an effect?', ['Randomized controlled trial', 'Cross-sectional survey', 'Case series', 'Ecological study'], 'Randomization balances known and unknown confounders on average.'],
 ['In a JBI scoping review, critical appraisal of included sources is:', ['Generally not required', 'Always required', 'Not allowed', 'Required only for qualitative studies'], 'Scoping reviews map evidence; PRISMA-ScR asks you to report appraisal only if you did it.'],
 ['Which reporting checklist is used for scoping reviews?', ['PRISMA-ScR', 'CONSORT', 'STROBE', 'COREQ'], 'PRISMA-ScR was published in 2018 by Tricco and colleagues.'],
 ['Which checklist guides reporting of cross-sectional and other observational studies?', ['STROBE', 'CONSORT', 'PRISMA', 'SRQR'], 'STROBE covers cohort, case-control and cross-sectional designs.'],
 ['How many phases are in Braun and Clarke\u2019s thematic analysis?', ['Six', 'Three', 'Four', 'Ten'], 'Familiarisation, coding, generating themes, reviewing, defining and naming, writing up.'],
 ['A 95% confidence interval for a risk ratio that includes 1 suggests:', ['No statistically significant difference at the 0.05 level', 'A significant increase', 'A significant decrease', 'The sample is biased'], 'An interval including 1 is compatible with no difference.'],
 ['Cronbach\u2019s alpha assesses:', ['Internal consistency reliability', 'Test-retest reliability', 'Construct validity', 'Effect size'], 'Alpha shows how closely the items of a scale hang together.'],
 ['"Read in the name of your Lord" opens which surah?', ['Al-Alaq (96)', 'Al-Fatiha (1)', 'Al-Ikhlas (112)', 'Al-Qalam (68)'], 'These were the first verses revealed.'],
 ['Who wrote The Canon of Medicine?', ['Ibn Sina', 'Ibn Rushd', 'Al-Ghazali', 'Ibn Khaldun'], 'Ibn Sina finished the Canon in the early 11th century.'],
 ['Al-Zahrawi is best known as a pioneer of:', ['Surgery', 'Optics', 'Algebra', 'Astronomy'], 'His Kitab al-Tasrif illustrated hundreds of surgical instruments.'],
 ['Ibn al-Haytham showed that we see because light:', ['Travels from objects into the eye', 'Leaves the eye and touches objects', 'Is made inside the brain', 'Comes only from the sun'], 'His Book of Optics overturned the emission theory of vision.'],
 ['Which English word comes from the name of al-Khwarizmi?', ['Algorithm', 'Alchemy', 'Almanac', 'Alcohol'], '"Algebra" comes from the title of his book, al-jabr.']];

const BOOSTS = ['Walk outside for 10 minutes', 'Call family or a friend', 'Listen to Quran for 10 minutes', 'Watch a short lecture', 'Stretch for 5 minutes', 'Tidy one small space', 'Make a good cup of tea', 'Read 10 pages for fun'];
const SCI_Q = ['microscope', 'neuron', 'DNA', 'heart anatomy', 'cell', 'bacteria', 'blood', 'brain', 'vaccination', 'pharmacy', 'anatomy', 'virus', 'immune system', 'skeleton', 'lungs', 'eye anatomy', 'surgery history', 'medicinal plants', 'chemistry laboratory', 'nursing'];
const OPEN_LIC = ['cc-by', 'cc-by-nc', 'cc-0', 'pdm', 'cc-by-nc-nd', 'cc-by-nd', 'cc-by-sa', 'cc-by-nc-sa', 'ogl'];
const TITLES = ['Seed', 'Sprout', 'Seeker', 'Learner', 'Explorer', 'Builder', 'Scholar', 'Pathfinder', 'Mentor', 'Sage', 'Baobab'];

/* ---------- helpers ---------- */
const dayIdx = k => Math.round(fromKey(k) / 864e5);
const rng = seed => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const RM = matchMedia('(prefers-reduced-motion: reduce)');
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* ---------- points, levels and runs (worked out from your data, so they sync and never drift) ---------- */
function dayXP(D) {
 if (!D) return 0;
 let x = 0;
 (D.tasks || []).forEach(t => { if (t.done) x += 10 + (t.top ? 5 : 0) + (t.feel != null ? 2 : 0); });
 PRAYERS.forEach(n => { const s = stat(D, n); if (s && s !== 'missed') x += 10; });
 x += Object.values(D.habits || {}).filter(Boolean).length * 5;
 x += Math.floor((D.focus || 0) / 10) * 2;
 x += Math.floor((D.watch || 0) / 600);
 if (D.mood != null) x += 5;
 if (D.energy) x += 3;
 x += (D.good || []).filter(s => s && String(s).trim()).length * 2;
 x += (D.quiz || []).filter(v => v === 1).length * 5;
 return x;
}
const need = n => 50 * n * (n - 1);
function totals() {
 let xp = 0; Object.values(S.days).forEach(D => { xp += dayXP(D); });
 let lvl = 1; while (need(lvl + 1) <= xp) lvl++;
 return {xp, lvl, cur:xp - need(lvl), next:need(lvl + 1) - need(lvl)};
}
const actDay = k => dayXP(S.days[k]) >= 20;
/* a run of actDay days; one rest day in any 7 does not end it */
function runs() {
 const t = todayKey();
 let k = actDay(t) ? t : addDays(t, -1), n = 0, rest = 0, lastRest = -99, i = 0;
 while (i < 400) {
  if (actDay(k)) n++;
  else if (i - lastRest >= 7 && n > 0 && actDay(addDays(k, -1))) { rest++; lastRest = i; }
  else break;
  k = addDays(k, -1); i++;
 }
 let best = lsGet('bestRun', 0); if (n > best) { best = n; lsSet('bestRun', n); }
 const back = actDay(t) && !actDay(addDays(t, -1)) && !actDay(addDays(t, -2)) && Object.keys(S.days).some(x => x < addDays(t, -2) && actDay(x));
 return {n, best, back};
}
const lvTitle = l => TITLES[Math.min(TITLES.length - 1, Math.floor((l - 1) / 2))];

/* ---------- the baobab: grows with your level, leafs out with today's points, never wilts ---------- */
function treeSVG(lvl, todayXp, cards) {
 const g = Math.min(1, Math.sqrt((lvl - 1) / 14)), h = 30 + 70 * g, w = 8 + 26 * g, base = 150, top = base - h;
 const leaves = Math.min(30, 6 + Math.floor(todayXp / 6) + Math.floor(lvl * 1.2)), r = rng(lvl * 97 + 3), L = [];
 const arms = lvl < 3 ? 0 : Math.min(5, 1 + Math.floor(lvl / 3));
 let branches = '';
 for (let a = 0; a < arms; a++) {
  const dir = a % 2 ? 1 : -1, sx = 100 + dir * (w * 0.25), ex = 100 + dir * (18 + a * 9 + 20 * g), ey = top - 8 - (a % 3) * 9;
  branches += `<path d="M${sx} ${top + 6} Q${(sx + ex) / 2} ${top - 2} ${ex} ${ey}" stroke="url(#bark)" stroke-width="${3 + 4 * g}" fill="none" stroke-linecap="round"/>`;
  L.push([ex, ey]);
 }
 if (!L.length) L.push([100, top]);
 let leafs = '';
 for (let i = 0; i < leaves; i++) {
  const c = L[i % L.length], x = c[0] + (r() - 0.5) * (22 + 26 * g), y = c[1] + (r() - 0.6) * (16 + 14 * g), s = 5 + r() * (6 + 6 * g);
  leafs += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s.toFixed(1)}" fill="${['#3f9b6b', '#4fb873', '#2f7d57', '#6cc58a'][i % 4]}" opacity=".92"/>`;
 }
 let fruit = '';
 if (lvl >= 8) for (let i = 0; i < Math.min(10, cards); i++) { const c = L[i % L.length]; fruit += `<ellipse cx="${(c[0] + (r() - 0.5) * 30).toFixed(1)}" cy="${(c[1] + 10 + r() * 12).toFixed(1)}" rx="3" ry="5" fill="#c9a46b"/>`; }
 if (lvl >= 12) for (let i = 0; i < 6; i++) { const c = L[i % L.length]; fruit += `<circle cx="${(c[0] + (r() - 0.5) * 28).toFixed(1)}" cy="${(c[1] - 6 + r() * 10).toFixed(1)}" r="3.5" fill="#fff" opacity=".95"/>`; }
 const trunk = lvl < 2 ? `<path d="M100 ${base} q-2 -18 0 -30" stroke="#5aa66f" stroke-width="3" fill="none"/>`
  : `<path d="M${100 - w * 0.55} ${base} C${100 - w * 0.75} ${base - h * 0.45} ${100 - w * 0.45} ${top + 12} ${100 - w * 0.22} ${top} L${100 + w * 0.22} ${top} C${100 + w * 0.45} ${top + 12} ${100 + w * 0.75} ${base - h * 0.45} ${100 + w * 0.55} ${base} Z" fill="url(#bark)"/>`;
 return `<svg viewBox="0 0 200 170" class="tree" role="img" aria-label="Your baobab, level ${lvl}"><defs><linearGradient id="bark" x1="0" x2="1"><stop offset="0" stop-color="#8a6a4f"/><stop offset=".55" stop-color="#a98466"/><stop offset="1" stop-color="#6f533d"/></linearGradient><radialGradient id="glow" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><circle cx="100" cy="90" r="80" fill="url(#glow)"/><ellipse cx="100" cy="${base + 4}" rx="70" ry="9" fill="#b9915f" opacity=".35"/>${branches}${trunk}${leafs}${fruit}</svg>`;
}

/* ---------- celebrations ---------- */
let cv = null, fxParts = [], fxRaf = 0;
function confetti(x, y, n) {
 if (RM.matches || S.settings.fx === false) return;
 if (!cv) { cv = document.createElement('canvas'); cv.className = 'fxcv'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); }
 cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio;
 const cols = ['#ff6a3d', '#1f6f78', '#ffd76a', '#4fb873', '#8a4fd1', '#3fc1cc'];
 for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 6; fxParts.push({x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 4, r:3 + Math.random() * 4, c:cols[i % cols.length], life:60 + Math.random() * 30, rot:Math.random() * 6}); }
 if (!fxRaf) fxRaf = requestAnimationFrame(tick);
}
function tick() {
 const c = cv.getContext('2d'), d = devicePixelRatio; c.clearRect(0, 0, cv.width, cv.height);
 fxParts = fxParts.filter(p => p.life > 0);
 fxParts.forEach(p => { p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.vx *= 0.98; p.life--; p.rot += 0.2; c.save(); c.translate(p.x * d, p.y * d); c.rotate(p.rot); c.fillStyle = p.c; c.globalAlpha = Math.min(1, p.life / 30); c.fillRect(-p.r * d, -p.r * d / 2, p.r * 2 * d, p.r * d); c.restore(); });
 if (fxParts.length) fxRaf = requestAnimationFrame(tick); else { fxRaf = 0; c.clearRect(0, 0, cv.width, cv.height); }
}
let AC = null;
function chime(big) {
 if (!S.settings.sound) return;
 try {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)();
  const notes = big ? [523, 659, 784, 1047] : [784, 1047];
  notes.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + i * 0.09; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.4); });
 } catch (e) {}
}
function burstAt(el, n) { const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : {left:innerWidth / 2, top:innerHeight / 2, width:0, height:0}; confetti(r.left + r.width / 2, r.top + r.height / 2, n); }

/* ---------- modal used by cards, level ups and the story ---------- */
function modal(html, cls) {
 const m = document.createElement('div'); m.className = 'fxm ' + (cls || ''); m.innerHTML = `<div class="fxback" data-fx="close"></div><div class="fxbox" role="dialog" aria-modal="true">${html}</div>`;
 m.addEventListener('click', e => { if (e.target.closest('[data-fx=close]')) m.remove(); });
 document.body.appendChild(m); return m;
}
const cardHTML = c => `<div class="mcard ${c[3]}"><small>${c[3] === 'deen' ? 'Quran and hadith' : 'Science'}</small><p>${esc(c[2])}</p><span>${esc(c[1])}</span></div>`;
function awardCard(k) {
 const D = day(k); if (D.card) return;
 const have = new Set(S.settings.cards || []), left = CARDS.filter(c => !have.has(c[0])), pool = left.length ? left : CARDS;
 const c = pool[Math.floor(Math.random() * pool.length)];
 D.card = c[0]; S.settings.cards = [...have, c[0]].filter((v, i, a) => a.indexOf(v) === i);
 touch('d' + k); touch('settings');
 setTimeout(() => {
  const m = modal(`<p class="fxk">Top three done. You unlocked a card</p><div class="flip"><div class="fface back"><svg viewBox="0 0 24 24" width="46" height="46" fill="none" stroke="#fff" stroke-width="1.6"><path d="M12 2l2.6 6.2L21 9l-5 4.5L17.4 20 12 16.8 6.6 20 8 13.5 3 9l6.4-.8z"/></svg><b>Tap to reveal</b></div><div class="fface front">${cardHTML(c)}</div></div><p class="note" style="color:#fff9;margin:10px 0 0">${(S.settings.cards || []).length} of ${CARDS.length} collected</p><button class="btn p" data-fx="close" style="margin-top:12px">Keep going</button>`, 'cardm');
  const f = m.querySelector('.flip'); f.addEventListener('click', () => { f.classList.add('on'); burstAt(f, 60); chime(true); }, {once:true});
 }, 350);
}
function album() {
 const have = new Set(S.settings.cards || []);
 modal(`<h3 style="margin:0 0 4px">Your cards</h3><p class="note" style="margin:0 0 12px">${have.size} of ${CARDS.length}. Finish your top three tasks to unlock one each day.</p><div class="alb">${CARDS.map(c => have.has(c[0]) ? cardHTML(c) : '<div class="mcard locked"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></div>').join('')}</div><button class="btn p" data-fx="close" style="margin-top:14px">Close</button>`, 'albm');
}
function checkLevel() {
 const t = totals(), seen = lsGet('lvlSeen', null);
 if (seen == null) { lsSet('lvlSeen', t.lvl); return; }
 if (t.lvl > seen) {
  lsSet('lvlSeen', t.lvl);
  if (t.lvl - seen > 1 || !dayXP(S.days[todayKey()])) return; /* a jump from synced history is not celebrated */
  setTimeout(() => { const m = modal(`<div class="lvup">${treeSVG(t.lvl, 60, (S.settings.cards || []).length)}<p class="fxk">Level up</p><h2>Level ${t.lvl}: ${lvTitle(t.lvl)}</h2><p>Your baobab grew. ${t.next - t.cur} points to level ${t.lvl + 1}.</p><button class="btn p" data-fx="close">Alhamdulillah</button></div>`, 'lvm'); burstAt(m.querySelector('.fxbox'), 120); chime(true); }, 500);
 } else if (t.lvl < seen) lsSet('lvlSeen', t.lvl);
}

/* ---------- Today cards ---------- */
function growCard() {
 const el = $('#growBody'); if (!el) return;
 const t = totals(), r = runs(), txp = dayXP(S.days[todayKey()]), nc = (S.settings.cards || []).length;
 el.innerHTML = `<div class="grow">${treeSVG(t.lvl, txp, nc)}<div class="gtx"><small>Level ${t.lvl} \u00b7 ${lvTitle(t.lvl)}</small><b>+${txp} points today</b><div class="xpbar" role="progressbar" aria-valuemin="0" aria-valuemax="${t.next}" aria-valuenow="${t.cur}" aria-label="Points to next level"><i style="width:${Math.min(100, t.cur / t.next * 100)}%"></i></div><span>${t.next - t.cur} points to level ${t.lvl + 1}</span>
  <div class="gchips"><span class="gc run">${r.back ? 'Welcome back' : r.n ? r.n + '-day run' : 'Start a run today'}</span>${r.best > 1 ? `<span class="gc">Best ${r.best}</span>` : ''}<button class="gc cardsb" data-fx="album">Cards ${nc}/${CARDS.length}</button></div></div></div>
  <details class="xphow"><summary>How points work</summary><p>Task 10 (top priority +5), prayer 10, habit 5, every 10 focused minutes 2, every 10 lecture minutes 1, mood 5, energy check-in 3, each good thing 2, each correct quiz answer 5, and 2 for telling the app how a task felt. A day with 20 or more points counts toward your run. One rest day in any week keeps the run going.</p></details>`;
}
function energyCard() {
 const el = $('#energyBody'); if (!el) return;
 const isT = sel === todayKey(), D = day(sel), card = el.closest('section');
 card.hidden = !isT;
 if (!isT) return;
 const e = D.energy, open = (D.tasks || []).filter(t => !t.done), top = open.find(t => t.top) || open[0];
 const btn = (v, n, d) => `<button class="enb ${e === v ? 'on' : ''}" data-fx="energy" data-v="${v}" aria-pressed="${e === v}"><i class="e${v}"></i><b>${n}</b><span>${d}</span></button>`;
 let tip = '';
 if (e === 1) tip = `<p class="etip">Low energy is okay. Start small: two minutes is enough to get going, and getting started is usually the hardest part.</p>${top ? `<button class="btn sm p" data-fx="starter">Add a 2-minute start on "${esc(top.text.length > 40 ? top.text.slice(0, 39) + '\u2026' : top.text)}"</button>` : '<p class="note" style="margin:4px 0 0">Try something from your Boost list below.</p>'}`;
 else if (e === 2) tip = `<p class="etip">A steady day. Protect one priority${top ? ': <b>' + esc(top.text) + '</b>' : ''}, then take a short break.</p>`;
 else if (e === 3) tip = `<p class="etip">High energy. Use it for your hardest task first${top ? ': <b>' + esc(top.text) + '</b>' : ''}.</p>`;
 el.innerHTML = `<div class="enr">${btn(1, 'Low', 'Go gentle')}${btn(2, 'Okay', 'Steady')}${btn(3, 'High', 'Go big')}</div>${tip}`;
}
function boostCard() {
 const el = $('#boostBody'); if (!el) return;
 const L = S.settings.boosts || BOOSTS, ed = el.dataset.ed === '1';
 el.innerHTML = `<p class="note" style="margin:0 0 8px">Small things that lift your mood. Tap one to plan it in your next free time.</p><div class="bchips">${L.map((b, i) => `<span class="bch"><button data-fx="boost" data-i="${i}">${esc(b)}</button>${ed ? `<button class="bx" data-fx="bdel" data-i="${i}" aria-label="Remove ${esc(b)}">&times;</button>` : ''}</span>`).join('')}</div>
  <div class="row" style="margin-top:8px;gap:8px"><form class="badd" data-fx-form="badd" style="display:${ed ? 'flex' : 'none'};flex:1;gap:6px"><input placeholder="Add your own" aria-label="Add a boost" maxlength="60"><button class="btn sm p">Add</button></form><button class="linkb" data-fx="bedit">${ed ? 'Done' : 'Edit list'}</button></div>`;
}

/* ---------- daily knowledge ---------- */
let SCI = null, SCIK = '';
async function sciImage() {
 const k = todayKey();
 if (SCIK === k && SCI) return SCI;
 const c = lsGet('sci', null); if (c && c.k === k) { SCI = c.v; SCIK = k; return SCI; }
 const q = SCI_Q[dayIdx(k) % SCI_Q.length];
 try {
  const r = await fetch('https://api.wellcomecollection.org/catalogue/v2/images?pageSize=60&include=source.contributors&query=' + encodeURIComponent(q));
  if (!r.ok) throw new Error('http');
  const j = await r.json();
  const ok = (j.results || []).filter(x => x.thumbnail && x.thumbnail.license && OPEN_LIC.includes(x.thumbnail.license.id) && x.source && x.source.title);
  if (!ok.length) throw new Error('none');
  const x = ok[Math.floor(rng(dayIdx(k))() * ok.length)], base = x.thumbnail.url.replace(/\/info\.json$/, '');
  const who = ((x.source.contributors || [])[0] || {}).agent;
  SCI = {img:base + '/full/!900,700/0/default.jpg', title:x.source.title, credit:(who && who.label) || x.thumbnail.credit || 'Wellcome Collection', lic:x.thumbnail.license.label, licUrl:x.thumbnail.license.url, url:'https://wellcomecollection.org/works/' + x.source.id, topic:q, color:x.averageColor || '#1f6f78'};
  SCIK = k; lsSet('sci', {k, v:SCI});
 } catch (e) { SCI = null; }
 return SCI;
}
function quizToday() { const k = todayKey(), r = rng(dayIdx(k) * 7 + 11), order = shuffle(QUIZ.map((_, i) => i), rng(4242)); const start = (dayIdx(k) * 3) % QUIZ.length; return [0, 1, 2].map(i => { const qi = order[(start + i) % order.length], q = QUIZ[qi]; return {q:q[0], opts:shuffle(q[1].map((t, j) => ({t, ok:j === 0})), r), why:q[2]}; }); }
function kStreak() { let k = todayKey(), n = 0; if (!((S.days[k] || {}).quiz || []).every(v => v != null) || ((S.days[k] || {}).quiz || []).length < 3) k = addDays(k, -1); while (n < 999) { const qz = (S.days[k] || {}).quiz || []; if (qz.length === 3 && qz.every(v => v != null)) { n++; k = addDays(k, -1); } else break; } return n; }
async function discoverCard() {
 const el = $('#discBody'); if (!el) return;
 const card = el.closest('section'); card.hidden = sel !== todayKey(); if (card.hidden) return;
 const D = day(todayKey()), qs = quizToday(), ans = D.quiz || [];
 const score = ans.filter(v => v === 1).length, doneN = ans.filter(v => v != null).length, ks = kStreak();
 const qh = qs.map((q, i) => {
  const a = ans[i];
  return `<div class="qz ${a != null ? 'done' : ''}"><b><span>${i + 1}</span>${esc(q.q)}</b><div class="qo">${q.opts.map((o, j) => `<button data-fx="ans" data-q="${i}" data-j="${j}" ${a != null ? 'disabled' : ''} class="${a != null && o.ok ? 'right' : ''} ${a != null && !o.ok && (D.qpick || [])[i] === j ? 'wrong' : ''}">${esc(o.t)}</button>`).join('')}</div>${a != null ? `<p class="qwhy">${a === 1 ? 'Correct. ' : 'Not quite. '}${esc(q.why)}</p>` : ''}</div>`;
 }).join('');
 el.innerHTML = `${typeof V26 !== 'undefined' && V26 ? hfHTML() : ''}
  <div class="qhead"><b>Daily quiz</b><span>${doneN === 3 ? score + ' of 3 correct' : doneN + ' of 3 answered'}${ks ? ' \u00b7 ' + ks + '-day learning run' : ''}</span></div>${qh}`;
}

/* ---------- how did that feel ---------- */
let feelT = null, feelId = null;
function askFeel(id) {
 feelId = id; let f = $('#feelbar');
 if (!f) { f = document.createElement('div'); f.id = 'feelbar'; f.className = 'feelbar'; f.setAttribute('role', 'status'); document.body.appendChild(f); }
 f.innerHTML = `<span>How did that feel?</span><button data-fx="feel" data-v="-1">Draining</button><button data-fx="feel" data-v="0">Okay</button><button data-fx="feel" data-v="1">Good</button>`;
 f.classList.add('on'); clearTimeout(feelT); feelT = setTimeout(() => f.classList.remove('on'), 8000);
}

/* ---------- mood insights for Review ---------- */
function insights(keys) {
 const feel = {}, withB = [], withoutB = [], byE = {1:[], 2:[], 3:[]};
 keys.forEach(k => { const D = S.days[k]; if (!D) return;
  (D.tasks || []).forEach(t => { if (t.done && t.feel != null) { const n = t.text.trim().toLowerCase().replace(/^2 min: /, ''); (feel[n] = feel[n] || {t:t.text.replace(/^2 min: /, ''), s:0, n:0}); feel[n].s += t.feel; feel[n].n++; } });
  if (D.mood != null) ((D.tasks || []).some(t => t.done && t.boost) ? withB : withoutB).push(D.mood);
  if (D.energy) byE[D.energy].push((D.tasks || []).filter(t => t.done).length); });
 const avg = a => a.reduce((x, y) => x + y, 0) / a.length, out = [];
 const top = Object.values(feel).filter(x => x.s > 0).sort((a, b) => b.s / b.n - a.s / a.n || b.n - a.n).slice(0, 3);
 if (top.length) out.push('Felt good: ' + top.map(x => '<b>' + esc(x.t) + '</b>').join(', ') + '.');
 const drain = Object.values(feel).filter(x => x.s < 0).sort((a, b) => a.s / a.n - b.s / b.n).slice(0, 2);
 if (drain.length) out.push('Felt draining: ' + drain.map(x => esc(x.t)).join(', ') + '. Try pairing these with a Boost afterwards.');
 if (withB.length >= 2 && withoutB.length >= 2) { const a = avg(withB), b = avg(withoutB); out.push(`On days with a Boost activity your mood averaged <b>${MOODS[Math.round(a)][0]}</b> (${(a + 1).toFixed(1)} of 5), against ${MOODS[Math.round(b)][0]} (${(b + 1).toFixed(1)}) on other days.`); }
 const eL = byE[1].length ? avg(byE[1]) : null, eH = byE[3].length ? avg(byE[3]) : null;
 if (eL != null && eH != null) out.push(`You finished ${eL.toFixed(1)} tasks on low-energy days and ${eH.toFixed(1)} on high-energy days.`);
 return out.length ? out : ['Not enough check-ins yet. Tell the app how tasks felt, log your mood, and use the Boost list, and patterns will show here.'];
}

/* ---------- weekly story ---------- */
function story() {
 const t = todayKey(), ks = [...Array(7)].map((_, i) => addDays(t, i - 6));
 let tasksDone = 0, prayers = 0, focus = 0, watch = 0, xp = 0, best = null, bestX = -1, moods = [];
 ks.forEach(k => { const D = S.days[k]; if (!D) return; const x = dayXP(D); xp += x; if (x > bestX) { bestX = x; best = k; } tasksDone += (D.tasks || []).filter(t => t.done).length; prayers += PRAYERS.filter(n => { const s = stat(D, n); return s && s !== 'missed'; }).length; focus += D.focus || 0; watch += D.watch || 0; if (D.mood != null) moods.push(D.mood); });
 const tt = totals(), r = runs(), ins = insights(ks);
 const S1 = [
  ['Your week', `<b class="big">${xp}</b><span>points earned</span><p>Level ${tt.lvl}: ${lvTitle(tt.lvl)}</p>`, '#1f6f78', '#3fc1cc'],
  ['Done', `<b class="big">${tasksDone}</b><span>tasks finished</span><p>${prayers} of 35 prayers logged</p>`, '#2c2f7a', '#b4527a'],
  ['Deep work', `<b class="big">${dur(focus)}</b><span>focused</span><p>${dur(Math.round(watch / 60))} of Islamic lectures</p>`, '#7a2a10', '#ff6a3d'],
  ['Best day', best && bestX > 0 ? `<b class="big">${fromKey(best).toLocaleDateString('en-US', {weekday:'long'})}</b><span>${bestX} points</span><p>${r.n ? r.n + '-day run going' : 'A new run starts with your next active day'}</p>` : '<b class="big">Fresh start</b><p>This week is yours to shape.</p>', '#1b2a4a', '#3e7cb1'],
  ['What lifted you', `<div class="sins">${ins.map(s => '<p>' + s + '</p>').join('')}</div>`, '#2f5d3a', '#4fb873'],
  ['Your baobab', `${treeSVG(tt.lvl, 80, (S.settings.cards || []).length)}<p>${(S.settings.cards || []).length} cards collected. Keep growing.</p>`, '#3d2b1f', '#a98466']];
 let i = 0;
 const m = modal(`<div class="story"><div class="sbars">${S1.map(() => '<i><s></s></i>').join('')}</div><div class="sslide"></div><button class="sx" data-fx="close" aria-label="Close">&times;</button><div class="snav"><button data-s="-1" aria-label="Previous"></button><button data-s="1" aria-label="Next"></button></div></div>`, 'storym');
 let tm = null;
 const show = () => {
  const s = S1[i], box = m.querySelector('.story');
  box.style.background = `linear-gradient(160deg,${s[2]},${s[3]})`;
  m.querySelector('.sslide').innerHTML = `<small>${s[0]}</small>${s[1]}`;
  m.querySelectorAll('.sbars i').forEach((b, j) => { b.className = j < i ? 'full' : j === i ? 'run' : ''; });
  clearTimeout(tm); tm = setTimeout(() => go(1), 6000);
  if (i === 0) burstAt(box, 50);
 };
 const go = d => { i += d; if (i < 0) i = 0; if (i >= S1.length) { clearTimeout(tm); m.remove(); return; } show(); };
 m.querySelector('.snav').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
 m.addEventListener('click', e => { if (e.target.closest('[data-fx=close]')) clearTimeout(tm); });
 show();
}

/* ---------- sky that follows the prayer times ---------- */
function skyPhase() {
 const sky = $('#sky'); if (!sky || sel !== todayKey() || typeof PT === 'undefined' || !PT) return;
 const m = nowMin(), f = ptMin('Fajr'), sr = ptMin('Sunrise'), a = ptMin('Asr'), mg = ptMin('Maghrib'), i = ptMin('Isha');
 if ([f, sr, a, mg, i].some(v => v == null)) return;
 const ph = m < f || m >= i ? 'night' : m < sr + 30 ? 'dawn' : m < a ? 'day' : m < mg - 20 ? 'golden' : 'dusk';
 sky.classList.remove('night', 'dawn', 'day', 'dusk', 'golden'); sky.classList.add(ph);
}

/* ---------- wiring ---------- */
function renderFun() { try { if ($('#sFx')) { $('#sFx').checked = S.settings.fx !== false; $('#sSound').checked = !!S.settings.sound; } growCard(); energyCard(); boostCard(); discoverCard(); skyPhase(); checkLevel(); } catch (e) { console.warn(e); } }
window.FUN = {renderFun, dayXP, totals, insights, story, album, askFeel, burstAt, chime, awardCard, CARDS, QUIZ};
document.addEventListener('change', e => { if (e.target.id === 'sFx') { S.settings.fx = e.target.checked; touch('settings'); if (e.target.checked) burstAt(e.target, 30); } else if (e.target.id === 'sSound') { S.settings.sound = e.target.checked; touch('settings'); if (e.target.checked) chime(true); } });

document.addEventListener('click', e => {
 const b = e.target.closest('[data-fx]'); if (!b) return;
 const a = b.dataset.fx, k = todayKey(), D = day(k);
 if (a === 'close') return;
 if (a === 'album') { album(); return; }
 if (a === 'story') { story(); return; }
 if (a === 'energy') { const v = +b.dataset.v; D.energy = D.energy === v ? null : v; touch('d' + k); renderFun(); if (D.energy) { burstAt(b, 14); buzz(10); } return; }
 if (a === 'starter') { const open = D.tasks.filter(t => !t.done), t0 = open.find(t => t.top) || open[0]; if (!t0) return; const nt = newTask(k, '2 min: ' + t0.text, {dur:15}); touch('d' + k); renderToday(); toast('Starter added at ' + fmtT(nt.at) + '. Just two minutes.'); return; }
 if (a === 'boost') { const L = S.settings.boosts || BOOSTS, txt = L[+b.dataset.i]; if (!txt) return; const tk = sel < k ? k : sel, nt = newTask(tk, txt, {dur:20}); nt.boost = true; touch('d' + tk); renderToday(); burstAt(b, 16); toast('Planned for ' + niceDay(tk) + ' at ' + fmtT(nt.at), false, tk); return; }
 if (a === 'bedit') { const el = $('#boostBody'); el.dataset.ed = el.dataset.ed === '1' ? '0' : '1'; boostCard(); return; }
 if (a === 'bdel') { const L = [...(S.settings.boosts || BOOSTS)]; L.splice(+b.dataset.i, 1); S.settings.boosts = L; touch('settings'); boostCard(); return; }
 if (a === 'ans') {
  const qi = +b.dataset.q, j = +b.dataset.j, qs = quizToday(); if (!qs[qi]) return;
  const ans = [...(D.quiz || [null, null, null])]; if (ans[qi] != null) return;
  const ok = qs[qi].opts[j].ok; ans[qi] = ok ? 1 : 0; D.quiz = ans; D.qpick = [...(D.qpick || [null, null, null])]; D.qpick[qi] = j;
  touch('d' + k); if (ok) { burstAt(b, 24); chime(false); buzz(12); } else buzz([20, 40, 20]);
  discoverCard(); growCard(); checkLevel();
  if (ans.every(v => v != null)) { const sc = ans.filter(v => v === 1).length; toast(sc === 3 ? 'All three correct. Excellent.' : sc + ' of 3 correct. New questions tomorrow.'); }
  return;
 }
 if (a === 'feel') { const v = +b.dataset.v; let t = null, kk = null; Object.keys(S.days).some(x => { const f = (S.days[x].tasks || []).find(y => y.id === feelId); if (f) { t = f; kk = x; } return !!f; }); if (t) { t.feel = v; touch('d' + kk); } const f = $('#feelbar'); if (f) f.classList.remove('on'); toast(v > 0 ? 'Noted. You will see what lifts you in Review.' : v < 0 ? 'Noted. A Boost might help next.' : 'Noted.'); growCard(); checkLevel(); return; }
});
document.addEventListener('submit', e => {
 const f = e.target.closest('[data-fx-form=badd]'); if (!f) return; e.preventDefault();
 const v = f.querySelector('input').value.trim(); if (!v) return;
 S.settings.boosts = [...(S.settings.boosts || BOOSTS), v].slice(0, 30); touch('settings'); f.querySelector('input').value = ''; boostCard();
});
setInterval(() => { if (typeof page !== 'undefined' && page === 'today') skyPhase(); }, 60000);

FUNREADY = true; renderFun();

/* ===================== v25: new layout, Library, Money, People ===================== */
var NEWREADY = false;
var NDEF2 = {name:'Abdul-Ghaniyu', shelf:[], money:{cur:'USD', budget:0}, bills:[], goals:[], people:[], chores:[], groups:[]};
Object.keys(NDEF2).forEach(k => { DEF[k] = structuredClone(NDEF2[k]); if (S.settings[k] === undefined) S.settings[k] = structuredClone(NDEF2[k]); });
var SIDEP = ['explore', 'money', 'review', 'ask', 'settings'];
var IC = {
 phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
 sms:'<rect x="3" y="5" width="18" height="13" rx="3"/><path d="M3 8l9 6 9-6"/>',
 share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
 alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v4M12 17.5v.5"/>',
 cake:'<path d="M4 21h16v-8H4zM4 16c2 1.5 4 1.5 6 0s4-1.5 6 0 2 1.5 4 0"/><path d="M12 13V9M12 6v.5"/>',
 bill:'<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
 flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 play:'<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>',
 focus:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
 link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 down:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
 group:'<path d="M3 21V10l9-6 9 6v11"/><path d="M9 21v-6h6v6"/>',
 broom:'<path d="M14 3l-4 9M6 12h8l2 9H4z"/>',
 money:'<rect x="2" y="6" width="20" height="12" rx="3"/><circle cx="12" cy="12" r="3"/>',
 people:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a5.5 5.5 0 0 1 3.5 6"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h6"/>',
 check:'<path d="M5 12l5 5 9-10"/>',
 task:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 12l3 3 5-6"/>',
 sync:'<path d="M20 11a8 8 0 0 0-14-4L4 9M4 13a8 8 0 0 0 14 4l2-2"/><path d="M4 4v5h5M20 20v-5h-5"/>',
 left:'<path d="M15 5l-7 7 7 7"/>', right:'<path d="M9 5l7 7-7 7"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
 ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
 minus:'<path d="M5 12h14"/>'
};
var icon = (n, c) => `<svg viewBox="0 0 24 24" class="i ${c || ''}" aria-hidden="true">${IC[n] || ''}</svg>`;
function hue(s) { let h = 7; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
function initials(s) { return String(s || '?').replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(w => w && !/^(the|of|and|for|in|a|an|journal)$/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?'; }
var daysBetween = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);

/* ---------- sheet (bottom sheet on phones, dialog on computers) ---------- */
function sheet(title, body, cls) {
 closeSheet();
 const m = document.createElement('div'); m.className = 'xsheet ' + (cls || ''); m.id = 'xsheet';
 m.innerHTML = `<div class="xback" data-x="close"></div><div class="xbox" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="xhd"><h3>${esc(title)}</h3><button type="button" class="ic" data-x="close" aria-label="Close">&times;</button></div><div class="xbd">${body}</div></div>`;
 document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('on'));
 return m;
}
function closeSheet() { const m = $('#xsheet'); if (m) m.remove(); }
var radios = (name, opts, val) => `<div class="rchips">${opts.map(o => `<label><input type="radio" name="${name}" value="${esc(o[0])}" ${o[0] === val ? 'checked' : ''}><span>${esc(o[1])}</span></label>`).join('')}</div>`;

/* ---------- IndexedDB for book files kept on this device ---------- */
var IDB = {
 db:null,
 open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open('plannerBooks', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
 async tx(mode, fn) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('files', mode), st = t.objectStore('files'), q = fn(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); },
 put(k, v) { try { localStorage.setItem('bookfiles', '1'); } catch (e) {} return this.tx('readwrite', s => s.put(v, k)); },
 get(k) { return this.tx('readonly', s => s.get(k)); },
 del(k) { return this.tx('readwrite', s => s.delete(k)); },
 keys() { return this.tx('readonly', s => s.getAllKeys()); }
};
var OFF = new Set();
if ((() => { try { return localStorage.getItem('bookfiles'); } catch (e) { return null; } })()) IDB.keys().then(k => { (k || []).forEach(x => OFF.add(x)); if (page === 'library') renderLibrary(); }).catch(() => {});

/* =================== LIBRARY =================== */
var SHC = [['islamic', 'Islamic'], ['research', 'Research and methods'], ['articles', 'Articles'], ['science', 'Science and health'], ['growth', 'Self-growth'], ['stories', 'Stories and history'], ['other', 'Other']];
var shc = id => SHC.find(c => c[0] === id) || SHC[SHC.length - 1];
var STS = [['want', 'Want to read'], ['reading', 'Reading'], ['done', 'Finished']];
var LIB = {cat:'all', st:'all', res:null, q:'', busy:false, rec:'islamic', recItems:[], recBusy:{}, seed:0};
var shelfL = () => Array.isArray(S.settings.shelf) ? S.settings.shelf : (S.settings.shelf = []);
var coverURL = b => b.ia ? 'https://archive.org/services/img/' + encodeURIComponent(b.ia) : b.cover ? 'https://covers.openlibrary.org/b/id/' + encodeURIComponent(b.cover) + '-M.jpg?default=false' : b.img ? httpsOnly(b.img) : '';
function coverHTML(b, cls) {
 const u = coverURL(b);
 return `<div class="cv ${cls || ''} ${b.kind === 'article' ? 'art' : ''}" style="--h:${hue(b.t)}"><span class="cvt">${esc(clip(b.t, 64))}</span>${b.a ? `<span class="cva">${esc(clip(b.a, 32))}</span>` : ''}${u && b.kind !== 'article' ? `<img src="${esc(u)}" alt="" loading="lazy">` : ''}</div>`;
}
function addBook(o, quiet) {
 const L = shelfL(), t = String(o.t || 'Untitled').trim();
 const dup = L.find(x => (o.ia && x.ia === o.ia) || (o.ol && x.ol === o.ol) || (o.url && x.url === o.url && o.kind === 'article') || (o.src !== 'file' && x.t.toLowerCase() === t.toLowerCase() && (x.a || '') === (o.a || '')));
 if (dup) { if (!quiet) toast('Already on your shelf: ' + dup.t); return dup; }
 const b = {id:uid(), t:t.slice(0, 200), a:String(o.a || '').slice(0, 120), cat:o.cat || 'other', kind:o.kind || 'book', src:o.src || 'manual', ia:o.ia || '', ol:o.ol || '', cover:o.cover || null, img:o.img || '', url:o.url || '', acc:o.acc || '', file:o.file || null, st:o.st || 'want', pg:0, pages:0, pct:0, cfi:'', added:todayKey(), last:0};
 L.unshift(b); touch('settings'); if (!quiet) toast('Added to ' + shc(b.cat)[1]);
 return b;
}
function migrateSaved() {
 const L = S.settings.list || [], bs = L.filter(x => x.kind === 'book'); if (!bs.length) return;
 bs.forEach(x => addBook({t:x.title, a:x.sub || '', ol:/^b\/works\//.test(x.id) ? x.id.slice(1) : '', img:x.img || '', url:x.url || '', src:'ol', cat:'other', st:x.done ? 'done' : 'want'}, true));
 S.settings.list = L.filter(x => x.kind !== 'book'); touch('settings');
}
var canRead = b => OFF.has(b.id) || !!b.cloud || !!b.ia || (!!b.url && (b.kind === 'article' || /^https:/.test(b.url)));
function bookStatus(b) {
 if (b.kind === 'article') return b.st === 'done' ? 'Read' : 'Article';
 if (b.st === 'done') return 'Finished';
 if (b.st === 'reading') return b.pages ? 'Page ' + (b.pg || 1) + ' of ' + b.pages : b.pct ? b.pct + '% read' : 'Reading';
 return b.a || 'Want to read';
}
function tile(b) {
 return `<div class="bk ${b.st}"><button class="bkc" data-x="bkRead" data-id="${b.id}" aria-label="Open ${esc(b.t)}">${coverHTML(b)}${b.st === 'reading' && b.pct ? `<i class="bkp"><i style="width:${Math.min(100, b.pct)}%"></i></i>` : ''}${OFF.has(b.id) ? '<em class="offb" title="Saved on this device">Offline</em>' : ''}${b.st === 'done' ? `<em class="dn">${icon('check')}</em>` : ''}</button><div class="bkm"><b>${esc(clip(b.t, 52))}</b><small>${esc(clip(bookStatus(b), 40))}</small></div><button class="bkd" data-x="bkOpen" data-id="${b.id}" aria-label="Details for ${esc(b.t)}">&#8943;</button></div>`;
}
function renderLibrary() {
 if (!NEWREADY || !$('#libShelf')) return;
 migrateSaved();
 const L = shelfL(), rd = L.filter(b => b.st === 'reading'), dn = L.filter(b => b.st === 'done');
 $('#libSum').textContent = L.length ? `${L.length} on your shelf, ${rd.length} reading, ${dn.length} finished` : 'Search free books, upload your own, or add a pick below.';
 if (typeof V27 !== 'undefined' && V27 && fuser) { const cu = cloudUsed(); if (cu) $('#libSum').textContent += ` · uploads synced: ${cu < 1e6 ? 'under 1' : Math.round(cu / 1e6)} MB of 700 MB`; }
 const cnt = id => L.filter(b => b.cat === id).length;
 $('#libCats').innerHTML = [['all', 'All'], ...SHC].map(c => `<button data-x="libCat" data-c="${c[0]}" class="${LIB.cat === c[0] ? 'on' : ''}">${esc(c[1])}${c[0] === 'all' ? (L.length ? ' ' + L.length : '') : cnt(c[0]) ? ' ' + cnt(c[0]) : ''}</button>`).join('');
 // continue reading
 const cr = [...rd].sort((p, q) => (q.last || 0) - (p.last || 0));
 $('#libCont').hidden = !cr.length;
 if (cr.length) {
  const b = cr[0];
  $('#libContB').innerHTML = `<div class="feat" style="--h:${hue(b.t)}">${coverHTML(b, 'big')}<div class="ft"><em>Continue reading</em><b>${esc(b.t)}</b><span>${esc(b.a || shc(b.cat)[1])}</span><div class="fbar"><i style="width:${Math.min(100, b.pct || 0)}%"></i></div><small>${esc(bookStatus(b))}${OFF.has(b.id) ? ' · saved on this device' : ''}</small><div class="row"><button class="btn p" data-x="bkRead" data-id="${b.id}">${icon('play')} Continue</button><button class="btn" data-x="bkOpen" data-id="${b.id}">Details</button></div></div></div>` +
   (cr.length > 1 ? `<div class="minirow">${cr.slice(1, 6).map(x => `<button class="minib" data-x="bkRead" data-id="${x.id}">${coverHTML(x, 'sm')}<span><b>${esc(clip(x.t, 40))}</b><small>${esc(bookStatus(x))}</small></span></button>`).join('')}</div>` : '');
 }
 // shelf
 $('#libSt').innerHTML = [['all', 'All'], ...STS].map(s => `<button data-x="libSt" data-s="${s[0]}" class="${LIB.st === s[0] ? 'on' : ''}">${esc(s[1])}</button>`).join('');
 const F = L.filter(b => LIB.st === 'all' || b.st === LIB.st);
 let h = '';
 if (!L.length) h = `<div class="lempty">${icon('book')}<p><b>Your shelf is empty.</b> Search for a free book above, upload a PDF or EPUB from your phone, or tap Add on a recommended book.</p></div>`;
 else if (LIB.cat === 'all') {
  SHC.forEach(c => { const v = F.filter(b => b.cat === c[0]); if (!v.length) return; h += `<div class="srow"><div class="srh"><b>${esc(c[1])}</b><button class="linkb" data-x="libCat" data-c="${c[0]}">See all ${v.length}</button></div><div class="sscroll">${v.map(tile).join('')}</div></div>`; });
  if (!h) h = '<p class="empty">Nothing here with this filter.</p>';
 } else { const v = F.filter(b => b.cat === LIB.cat); h = v.length ? `<div class="sgrid">${v.map(tile).join('')}</div>` : `<p class="empty">No ${LIB.st === 'all' ? '' : shelfStName(LIB.st).toLowerCase() + ' '}books in ${esc(shc(LIB.cat)[1])} yet. Search above, upload a file, or add a recommended book.</p>`; }
 $('#libShelf').innerHTML = h;
 $('#libShelfT').textContent = LIB.cat === 'all' ? 'My shelf' : shc(LIB.cat)[1];
 renderLibRes(); renderRec();
}
var shelfStName = s => (STS.find(x => x[0] === s) || ['', ''])[1];
/* search: Internet Archive (free to read and download) and Open Library */
async function libSearch(q) {
 q = q.trim(); if (!q) return;
 LIB.q = q; LIB.busy = true; LIB.res = {free:[], other:[], err:''}; renderLibRes();
 const iaU = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent('(' + q + ') AND mediatype:texts AND NOT access-restricted-item:true') + '&fl%5B%5D=identifier&fl%5B%5D=title&fl%5B%5D=creator&fl%5B%5D=year&rows=24&output=json';
 const olU = 'https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&fields=key,title,author_name,first_publish_year,cover_i,ebook_access,ia&limit=24';
 const [ia, ol] = await Promise.allSettled([getJSON(iaU), getJSON(olU)]);
 if (LIB.q !== q) return;
 const free = [], other = [], seen = new Set();
 if (ol.status === 'fulfilled') (ol.value.docs || []).forEach(d => { if (!d.title) return; const o = {t:String(d.title), a:(d.author_name || []).slice(0, 2).join(', '), y:d.first_publish_year || '', ol:d.key || '', cover:d.cover_i || null, acc:d.ebook_access || 'no_ebook', src:'ol'}; if (o.acc === 'public' && d.ia && d.ia[0]) { o.ia = d.ia[0]; seen.add(o.ia); free.push(o); } else other.push(o); });
 if (ia.status === 'fulfilled') (((ia.value || {}).response || {}).docs || []).forEach(d => { if (!d.identifier || !d.title || seen.has(d.identifier)) return; free.push({t:String([].concat(d.title)[0]), a:String([].concat(d.creator || [])[0] || ''), y:d.year || '', ia:d.identifier, acc:'public', src:'ia'}); });
 LIB.res = {free, other, err:ia.status === 'rejected' && ol.status === 'rejected' ? 'Could not search right now. Check your connection and try again.' : ''};
 LIB.busy = false; renderLibRes();
}
function accBadge(o) {
 if (o.ia || o.acc === 'public') return '<em class="acc free">Free to read</em>';
 if (o.url) return '<em class="acc free">Free online</em>';
 if (o.acc === 'borrowable') return '<em class="acc borrow">Borrow free</em>';
 if (o.acc) return '<em class="acc lib">Not free online</em>';
 return '';
}
var onShelf = o => shelfL().some(x => (o.ia && x.ia === o.ia) || (o.ol && x.ol === o.ol) || x.t.toLowerCase() === String(o.t).toLowerCase());
function resRow(o, g, i) {
 const has = onShelf(o);
 const ext = !o.ia && o.ol ? `<a class="btn sm" href="${o.acc === 'borrowable' ? 'https://openlibrary.org' + esc(o.ol) : esc(umLink(o.t, o.a))}" target="_blank" rel="noopener">${o.acc === 'borrowable' ? 'Borrow' : 'U-M Library'}</a>` : '';
 return `<div class="lrow">${coverHTML(o, 'sm')}<div class="lt"><b>${esc(clip(o.t, 90))}</b><span>${esc([clip(o.a, 50), o.y].filter(Boolean).join(' · '))}</span>${accBadge(o)}</div><div class="la">${o.ia ? `<button class="btn sm" data-x="resRead" data-g="${g}" data-i="${i}">Read</button>` : ext}<button class="btn sm ${has ? '' : 'p'}" data-x="resAdd" data-g="${g}" data-i="${i}" ${has ? 'disabled' : ''}>${has ? 'On shelf' : 'Add'}</button></div></div>`;
}
function renderLibRes() {
 const el = $('#libRes'); if (!el) return;
 const R = LIB.res; if (!R) { el.hidden = true; return; }
 el.hidden = false;
 const n = LIB.resN || 8;
 el.innerHTML = `<div class="ch"><h2>Results for &ldquo;${esc(clip(LIB.q, 40))}&rdquo;</h2><button class="linkb" data-x="resClose">Close</button></div>` + (LIB.busy ? '<p class="loading">Searching free libraries</p>' : R.err ? `<p class="err">${esc(R.err)}</p>` :
  (R.free.length ? `<h3 class="lh">Free to read now</h3>${R.free.slice(0, n).map((o, i) => resRow(o, 'free', i)).join('')}` : '<p class="note">No free copies found. Try a shorter title or the author name.</p>') +
  (R.other.length ? `<h3 class="lh">More books</h3><p class="note" style="margin:0 0 6px">Not free in the app, but you can add them to your list and borrow or find them in a library.</p>${R.other.slice(0, n).map((o, i) => resRow(o, 'other', i)).join('')}` : '') +
  (R.free.length > n || R.other.length > n ? `<button class="btn sm" data-x="resMore" style="margin-top:8px">Show more</button>` : ''));
}
/* recommendations */
var LLC = (() => { try { return JSON.parse(localStorage.getItem('libl')) || {}; } catch (e) { return {}; } })();
async function libLook(t, au) {
 const k = t + '|' + au; if (LLC[k] && Date.now() - LLC[k].at < 30 * 864e5) return LLC[k];
 const j = await getJSON('https://openlibrary.org/search.json?title=' + encodeURIComponent(t) + '&author=' + encodeURIComponent(String(au).split(/,| and /)[0]) + '&fields=key,ebook_access,cover_i,ia&limit=1');
 const d = (j.docs || [])[0] || {}; LLC[k] = {ol:d.key || '', acc:d.ebook_access || 'no_ebook', cover:d.cover_i || null, ia:d.ebook_access === 'public' && d.ia ? d.ia[0] : '', at:Date.now()};
 try { localStorage.setItem('libl', JSON.stringify(LLC)); } catch (e) {}
 return LLC[k];
}
var RECS = [['islamic', 'Islamic', 'islamic'], ['research', 'Research methods', 'research'], ['growth', 'Classics', 'growth'], ['topic', 'By topic', 'science']];
function recList() {
 const r = LIB.rec;
 if (r === 'topic') return (cget('librec:' + btopic + ':' + todayKey()) || []);
 const src = r === 'islamic' ? DEEN_BOOKS : r === 'research' ? SHELVES.methods : SHELVES.classics;
 return src.map(b => { const o = LLC[b[0] + '|' + b[1]] || {}; return {t:b[0], a:b[1], url:b[2] || '', note:b[3] || '', ol:o.ol || '', cover:o.cover || null, ia:o.ia || '', acc:b[2] ? '' : (o.acc || '')}; });
}
async function renderRec() {
 const el = $('#libRec'); if (!el) return;
 $('#libRecCats').innerHTML = RECS.map(r => `<button data-x="recCat" data-r="${r[0]}" class="${LIB.rec === r[0] ? 'on' : ''}">${esc(r[1])}</button>`).join('');
 $('#libTopics').hidden = LIB.rec !== 'topic';
 if (LIB.rec === 'topic') $('#libTopics').innerHTML = BTOPICS.map(t => `<button data-x="recTopic" data-t="${esc(t[0])}" class="${t[0] === btopic ? 'on' : ''}">${esc(t[1])}</button>`).join('');
 const draw = () => {
  let v = recList(); LIB.recItems = v;
  if (LIB.rec === 'topic' && v.length) { const s = LIB.seed % Math.max(1, v.length - 11); v = v.slice(s, s + 12); LIB.recItems = v; }
  el.innerHTML = v.length ? v.map((o, i) => { const has = onShelf(o); return `<div class="rc">${coverHTML(o)}<b>${esc(clip(o.t, 48))}</b><small>${esc(clip(o.a, 36))}</small>${o.note ? `<small class="rn">${esc(clip(o.note, 50))}</small>` : ''}${accBadge(o)}<div class="rcb">${o.ia || o.url ? `<button class="btn sm" data-x="recRead" data-i="${i}">Read</button>` : ''}<button class="btn sm ${has ? '' : 'p'}" data-x="recAdd" data-i="${i}" ${has ? 'disabled' : ''}>${has ? 'On shelf' : 'Add'}</button></div></div>`; }).join('') : `<p class="${LIB.recBusy.topic ? 'loading' : 'empty'}">${LIB.recBusy.topic ? 'Loading' : 'Could not load picks right now.'}</p>`;
 };
 draw();
 const r = LIB.rec;
 if (r === 'topic') {
  const ck = 'librec:' + btopic + ':' + todayKey(); if (cget(ck) || LIB.recBusy.topic) return;
  LIB.recBusy.topic = true; draw();
  try { const j = await getJSON('https://openlibrary.org/search.json?q=' + encodeURIComponent(btopic) + '&fields=key,title,author_name,cover_i,ebook_access,ia&limit=60');
   const v = (j.docs || []).filter(d => d.cover_i && d.title).map(d => ({t:d.title, a:(d.author_name || []).slice(0, 2).join(', '), ol:d.key, cover:d.cover_i, acc:d.ebook_access || 'no_ebook', ia:d.ebook_access === 'public' && d.ia ? d.ia[0] : ''}));
   const rank = b => b.ia ? 0 : b.acc === 'borrowable' ? 1 : 2; v.sort((p, q) => rank(p) - rank(q)); cset(ck, v);
  } catch (e) {}
  LIB.recBusy.topic = false; if (LIB.rec === 'topic') draw(); return;
 }
 if (LIB.recBusy[r]) return; LIB.recBusy[r] = true;
 const src = r === 'islamic' ? DEEN_BOOKS : r === 'research' ? SHELVES.methods : SHELVES.classics;
 await Promise.all(src.filter(b => !b[2] && !LLC[b[0] + '|' + b[1]]).map(b => libLook(b[0], b[1]).catch(() => { LLC[b[0] + '|' + b[1]] = {acc:'no_ebook', at:0}; })));
 if (LIB.rec === r) draw();
 LIB.recBusy[r] = false;
}
/* add sheet with shelf choice */
function addSheet(o, cat) {
 LIB.pending = o;
 sheet('Add to your shelf', `<form id="addShF" class="xform"><div class="xbook">${coverHTML(o, 'sm')}<div><b>${esc(o.t)}</b><span>${esc(o.a || '')}</span></div></div><p class="xl">Shelf</p>${radios('cat', SHC, cat || 'other')}<p class="xl">Status</p>${radios('st', STS.slice(0, 2), 'want')}<button class="btn p wide">Add to shelf</button></form>`);
}
/* book details */
function bookSheet(b) {
 const off = OFF.has(b.id);
 sheet(b.kind === 'article' ? 'Article' : 'Book', `<form id="bkF" class="xform" data-id="${b.id}"><div class="xbook">${coverHTML(b, 'sm')}<div><b>${esc(b.t)}</b><span>${esc(b.a || '')}</span><small>${esc(bookStatus(b))}${off ? ' · on this device' : ''}${b.cloud ? ' · synced to your account' : b.cloudSkip === 'big' ? ' · too large to sync (over 25 MB)' : b.cloudSkip === 'full' ? ' · sync space full' : !off && b.file ? ' · file is on another device and not synced yet' : ''}</small></div></div>
  <div class="row xact">${canRead(b) ? `<button type="button" class="btn p" data-x="bkRead" data-id="${b.id}">${icon('play')} ${b.kind === 'article' ? 'Open' : 'Read'}</button>` : ''}${b.ia && !off ? `<button type="button" class="btn" data-x="bkSave" data-id="${b.id}">${icon('down')} Save offline</button>` : ''}${!off && b.kind !== 'article' ? `<label class="btn">${icon('upload')} ${b.file ? 'Add the file here' : 'Add a file'}<input type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" data-relink="${b.id}" hidden></label>` : ''}${!b.ia && !b.url && b.kind !== 'article' ? `<a class="btn" href="${b.ol && b.acc === 'borrowable' ? 'https://openlibrary.org' + esc(b.ol) : esc(umLink(b.t, b.a))}" target="_blank" rel="noopener">${icon('ext')} ${b.ol && b.acc === 'borrowable' ? 'Borrow free' : 'Find in U-M Library'}</a>` : ''}</div>
  <label class="xlab">Title<input name="t" value="${esc(b.t)}" maxlength="200" required></label>
  <label class="xlab">${b.kind === 'article' ? 'Source or authors' : 'Author'}<input name="a" value="${esc(b.a || '')}" maxlength="120"></label>
  ${b.kind === 'article' ? `<label class="xlab">Link<input name="url" type="url" value="${esc(b.url || '')}" placeholder="https://"></label>` : ''}
  <p class="xl">Shelf</p>${radios('cat', SHC, b.cat)}
  <p class="xl">Status</p>${radios('st', STS, b.st)}
  <button class="btn p wide">Save changes</button>
  <div class="row" style="justify-content:space-between;margin-top:6px">${off ? `<button type="button" class="linkb" data-x="bkUnsave" data-id="${b.id}">Remove the file from this device</button>` : '<span></span>'}<button type="button" class="linkb danger" data-x="bkDel" data-id="${b.id}">Remove from shelf</button></div></form>`);
}
/* reader */
var RD = {b:null, kind:'', pdf:null, pg:1, n:0, task:null, tok:0, ep:null, rend:null, sv:0};
var PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
async function needPDF() {
 if (!window.pdfjsLib) await loadScript(PDFJS + 'pdf.min.js');
 if (!window.pdfjsLib.GlobalWorkerOptions.workerSrc) { try { const t = await (await fetch(PDFJS + 'pdf.worker.min.js')).text(); window.pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([t], {type:'text/javascript'})); } catch (e) { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; } }
 return window.pdfjsLib;
}
async function needEPUB() {
 if (!window.JSZip) await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
 if (!window.ePub) await loadScript('https://cdn.jsdelivr.net/npm/epubjs@0.3.93/dist/epub.min.js');
 return window.ePub;
}
function readerShell(b) {
 const r = $('#reader'); r.hidden = false; document.body.classList.add('reading');
 $('#rdT').textContent = b.t; $('#rdA').textContent = b.a || shc(b.cat)[1];
 $('#rdNav').hidden = true; $('#rdInfo').textContent = ''; $('#rdBar i').style.width = (b.pct || 0) + '%';
 $('#rdSave').hidden = !(b.ia && !OFF.has(b.id)); $('#rdSave').dataset.id = b.id;
 $('#rdExt').hidden = !b.ia; if (b.ia) $('#rdExt').href = 'https://archive.org/details/' + encodeURIComponent(b.ia);
 if (!history.state || !history.state.reader) history.pushState({reader:1}, '');
}
async function bkRead(b) {
 if (!b) return;
 if (b.kind === 'article' || (!b.ia && !OFF.has(b.id) && b.url)) {
  if (!/^https:\/\//.test(b.url || '')) { bookSheet(b); return; }
  window.open(b.url, '_blank', 'noopener'); if (b.st === 'want') { b.st = b.kind === 'article' ? 'done' : 'reading'; } b.last = Date.now(); touch('settings'); renderLibrary(); return;
 }
 if (!canRead(b)) { bookSheet(b); return; }
 closeSheet(); readerClear(); RD.b = b; b.last = Date.now(); if (b.st === 'want') b.st = 'reading'; touch('settings');
 readerShell(b);
 if (OFF.has(b.id)) { let f = null; try { f = await IDB.get(b.id); } catch (e) {} if (f) { const ep = /epub/i.test(f.type || '') || /\.epub$/i.test((b.file && b.file.name) || ''); return ep ? openEPUB(b, f) : openPDF(b, f); } OFF.delete(b.id); }
 if (b.cloud && typeof V27 !== 'undefined' && V27 && bfCol()) { if (await cloudOpen(b)) return; }
 if (b.ia) { $('#rdBody').innerHTML = `<iframe src="https://archive.org/embed/${encodeURIComponent(b.ia)}" title="${esc(b.t)}" allowfullscreen allow="fullscreen"></iframe>`; $('#rdInfo').textContent = 'Reading online from the Internet Archive'; return; }
 readerClose();
}
async function openPDF(b, blob) {
 $('#rdBody').innerHTML = '<p class="loading rdload">Opening</p>';
 try { const lib = await needPDF(); const data = new Uint8Array(await blob.arrayBuffer()); RD.pdf = await lib.getDocument({data}).promise; }
 catch (e) { if (RD.b === b) $('#rdBody').innerHTML = '<div class="rdmsg"><p>Could not open this PDF. The file may be damaged, or the reader could not load. Check your connection the first time you open a PDF.</p></div>'; return; }
 if (RD.b !== b) return;
 RD.kind = 'pdf'; RD.n = RD.pdf.numPages; RD.pg = Math.min(Math.max(1, b.pg || 1), RD.n);
 $('#rdBody').innerHTML = '<div class="pdfwrap" id="pdfWrap"><canvas id="rdCanvas"></canvas></div>'; $('#rdNav').hidden = false;
 pdfShow();
}
async function pdfShow() {
 if (!RD.pdf) return; const tok = ++RD.tok, page = await RD.pdf.getPage(RD.pg), wrap = $('#pdfWrap'), cv = $('#rdCanvas'); if (!cv || tok !== RD.tok) return;
 const vp0 = page.getViewport({scale:1}), w = Math.max(200, Math.min(900, wrap.clientWidth - 16)), sc = Math.min(w / vp0.width, 2.4) * (RD.zoom || 1), dpr = Math.min(window.devicePixelRatio || 1, 2), vp = page.getViewport({scale:sc * dpr});
 if (RD.task) { try { RD.task.cancel(); } catch (e) {} }
 const off = document.createElement('canvas'); off.width = Math.round(vp.width); off.height = Math.round(vp.height);
 RD.task = page.render({canvasContext:off.getContext('2d'), viewport:vp});
 try { await RD.task.promise; } catch (e) { return; }
 if (tok !== RD.tok) return;
 cv.width = off.width; cv.height = off.height; cv.style.width = Math.round(vp.width / dpr) + 'px'; cv.style.height = Math.round(vp.height / dpr) + 'px'; cv.getContext('2d').drawImage(off, 0, 0);
 wrap.scrollTop = 0; rdProg(RD.pg, RD.n);
}
function rdProg(p, n, pct) {
 const b = RD.b; if (!b) return;
 if (n) { b.pg = p; b.pages = n; b.pct = Math.round(100 * p / n); } else if (pct != null) b.pct = pct;
 $('#rdInfo').textContent = n ? 'Page ' + p + ' of ' + n : (b.pct ? b.pct + '%' : '');
 $('#rdBar i').style.width = Math.min(100, b.pct || 0) + '%';
 $('#rdPrev').disabled = n ? p <= 1 : false; $('#rdNext').disabled = n ? p >= n : false;
 clearTimeout(RD.sv); RD.sv = setTimeout(() => touch('settings'), 1500);
}
async function openEPUB(b, blob) {
 $('#rdBody').innerHTML = '<p class="loading rdload">Opening</p>';
 try {
  const ePub = await needEPUB(); const buf = await blob.arrayBuffer(); if (RD.b !== b) return;
  RD.ep = ePub(buf); $('#rdBody').innerHTML = '<div id="epubView" class="epv"></div>';
  RD.rend = RD.ep.renderTo('epubView', {width:'100%', height:'100%', flow:'paginated', spread:'none', allowScriptedContent:false});
  epTheme(); await RD.rend.display(b.cfi || undefined);
 } catch (e) { if (RD.b === b) $('#rdBody').innerHTML = '<div class="rdmsg"><p>Could not open this EPUB. The file may be damaged, or the reader could not load.</p></div>'; return; }
 if (RD.b !== b) return;
 RD.kind = 'epub'; $('#rdNav').hidden = false;
 RD.rend.on('relocated', loc => { if (RD.b !== b || !loc || !loc.start) return; b.cfi = loc.start.cfi; const L = RD.ep.locations; rdProg(0, 0, L && L.length() ? Math.round(100 * L.percentageFromCfi(loc.start.cfi)) : b.pct || 0); });
 RD.rend.on('keyup', e => { if (e.key === 'ArrowRight') rdGo(1); if (e.key === 'ArrowLeft') rdGo(-1); });
 let tx = null; RD.rend.on('touchstart', e => { tx = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].screenX : null; });
 RD.rend.on('touchend', e => { if (tx == null || !e.changedTouches || !e.changedTouches[0]) return; const dx = e.changedTouches[0].screenX - tx; if (Math.abs(dx) > 50) rdGo(dx < 0 ? 1 : -1); tx = null; });
 RD.ep.ready.then(() => RD.ep.locations.generate(1600)).then(() => { if (RD.b === b && RD.rend && RD.rend.location) rdProg(0, 0, Math.round(100 * RD.ep.locations.percentageFromCfi(RD.rend.location.start.cfi))); }).catch(() => {});
}
function epTheme() {
 if (!RD.rend) return; const dk = document.documentElement.getAttribute('data-theme') === 'dark';
 RD.rend.themes.override('color', dk ? '#e9e6f2' : '#1d1b2e'); RD.rend.themes.override('background', dk ? '#16151f' : '#fffdf8');
 RD.rend.themes.fontSize((RD.fs || 100) + '%');
}
function rdGo(d) {
 if (RD.kind === 'pdf' && RD.pdf) { const p = RD.pg + d; if (p < 1 || p > RD.n) return; RD.pg = p; pdfShow(); }
 else if (RD.kind === 'epub' && RD.rend) { if (d > 0) RD.rend.next(); else RD.rend.prev(); }
}
function rdZoom(d) {
 if (RD.kind === 'pdf') { RD.zoom = Math.min(3, Math.max(.6, (RD.zoom || 1) + d * .2)); pdfShow(); }
 else if (RD.kind === 'epub') { RD.fs = Math.min(180, Math.max(70, (RD.fs || 100) + d * 10)); epTheme(); }
}
function readerClear() {
 RD.tok++; try { if (RD.task) RD.task.cancel(); } catch (e) {} try { if (RD.pdf) RD.pdf.destroy(); } catch (e) {} try { if (RD.ep) RD.ep.destroy(); } catch (e) {}
 RD.pdf = RD.ep = RD.rend = RD.task = null; RD.kind = ''; RD.zoom = 1;
 const body = $('#rdBody'); if (body) body.innerHTML = '';
}
function readerClose(fromPop) {
 if ($('#reader').hidden) return;
 readerClear(); $('#reader').hidden = true; document.body.classList.remove('reading');
 if (RD.b) { clearTimeout(RD.sv); touch('settings'); } RD.b = null;
 if (!fromPop && history.state && history.state.reader) history.back();
 if (page === 'library') renderLibrary();
}
addEventListener('popstate', () => { if (!$('#reader').hidden) readerClose(true); });
document.addEventListener('keydown', e => {
 if (e.key === 'Escape') { if ($('#xsheet')) { closeSheet(); return; } if (!$('#reader').hidden) readerClose(); }
 if (!$('#reader').hidden && !e.target.closest('input,textarea,select')) { if (e.key === 'ArrowRight') rdGo(1); if (e.key === 'ArrowLeft') rdGo(-1); }
});
/* save a free book on this device */
async function bkSave(b) {
 if (!b || !b.ia) return;
 closeSheet(); toast('Finding a file to save');
 let f = null;
 try {
  const j = await getJSON('https://archive.org/metadata/' + encodeURIComponent(b.ia) + '/files'), fs = ((j && j.result) || []).filter(x => x && x.name && !x.private && !/lcp|encrypted/i.test(x.name + ' ' + (x.format || '')));
  const pdf = fs.find(x => x.format === 'Text PDF') || fs.find(x => /\.pdf$/i.test(x.name)), ep = fs.find(x => x.format === 'EPUB') || fs.find(x => /\.epub$/i.test(x.name));
  f = pdf && +pdf.size <= 60e6 ? pdf : ep || pdf;
 } catch (e) {}
 if (!f) { toast('No free file to save for this one. You can still read it online.'); return; }
 const mb = Math.round((+f.size || 0) / 1e6), url = 'https://archive.org/download/' + encodeURIComponent(b.ia) + '/' + f.name.split('/').map(encodeURIComponent).join('/');
 if (mb > 25 && !(await ask2(`This file is about ${mb} MB. Save it on this device?`, 'Save it', 'Not now'))) return;
 try {
  const r = await fetch(url); if (!r.ok || !r.body) throw new Error('HTTP ' + r.status);
  const total = +r.headers.get('content-length') || +f.size || 0, rd = r.body.getReader(), parts = []; let got = 0, shown = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total && Date.now() - shown > 700) { shown = Date.now(); toast('Saving ' + Math.min(99, Math.round(100 * got / total)) + '%'); } }
  const ep = /\.epub$/i.test(f.name), blob = new Blob(parts, {type:ep ? 'application/epub+zip' : 'application/pdf'});
  await IDB.put(b.id, blob); OFF.add(b.id); b.file = {name:f.name, type:blob.type, size:blob.size}; touch('settings');
  toast('Saved on this device. It opens without internet now.');
  if (RD.b === b) { $('#rdSave').hidden = true; } if (page === 'library') renderLibrary();
 } catch (e) {
  toast('Could not save it inside the app. Opening the download page; then add the file with Upload.');
  window.open(url, '_blank', 'noopener');
 }
}
async function libUpload(files, relinkId) {
 let last = null;
 for (const f of [...files]) {
  const ep = /\.epub$/i.test(f.name) || /epub/.test(f.type), pdf = /\.pdf$/i.test(f.name) || /pdf/.test(f.type);
  if (!ep && !pdf) { toast('Only PDF and EPUB files can be added'); continue; }
  const meta = {name:f.name, type:ep ? 'application/epub+zip' : 'application/pdf', size:f.size};
  let b = relinkId ? shelfL().find(x => x.id === relinkId) : null;
  if (b) { b.file = meta; touch('settings'); }
  else b = addBook({t:f.name.replace(/\.(pdf|epub)$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled', cat:LIB.cat !== 'all' ? LIB.cat : 'other', src:'file', kind:'book', file:meta, st:'want'}, true);
  try { await IDB.put(b.id, f); OFF.add(b.id); last = b; } catch (e) { toast('Could not store the file on this device. The phone may be low on space.'); }
 }
 if (!last) return;
 toast(relinkId ? 'File added. Opening it now.' : 'Added to your shelf. Check the title and shelf.');
 if (page === 'library') renderLibrary();
 if (typeof V27 !== 'undefined' && V27) cloudKick();
 if (relinkId) bkRead(last); else bookSheet(last);
}

/* =================== MONEY =================== */
var CURS = [['USD', 'US dollar ($)'], ['GHS', 'Ghana cedi (GH₵)'], ['EUR', 'Euro (€)'], ['GBP', 'British pound (£)'], ['NGN', 'Nigerian naira (₦)'], ['CAD', 'Canadian dollar'], ['SAR', 'Saudi riyal']];
var SPC = [['food', 'Food', '#e0663a'], ['transport', 'Transport', '#6c7bd1'], ['housing', 'Rent and housing', '#8b5e3c'], ['bills', 'Bills', '#b4527a'], ['phone', 'Data and airtime', '#1f9bd1'], ['family', 'Family support', '#3fb56b'], ['sadaqah', 'Sadaqah', '#14838c'], ['education', 'School and books', '#c98a00'], ['health', 'Health', '#e0533d'], ['shopping', 'Shopping', '#9b6bd1'], ['other', 'Other', '#8b8a96']];
var spc = id => SPC.find(c => c[0] === id) || SPC[SPC.length - 1];
var MON2 = {type:'out', cat:'food'};
function moneyS() { return S.settings.money && typeof S.settings.money === 'object' ? S.settings.money : (S.settings.money = {cur:'USD', budget:0}); }
function money(n, whole) { const c = moneyS().cur || 'USD'; n = +n || 0; const fd = whole || Math.abs(n) >= 1000 || Number.isInteger(n) ? 0 : 2; try { return new Intl.NumberFormat('en-US', {style:'currency', currency:c, minimumFractionDigits:fd, maximumFractionDigits:fd}).format(n); } catch (e) { return (n || 0).toFixed(2); } }
var amtOf = x => Math.max(0, +x.amt || 0);
function monthStats(ym) {
 let spent = 0, inc = 0; const cats = {}, items = [];
 Object.keys(S.days).filter(k => k.startsWith(ym)).forEach(k => (S.days[k].spend || []).forEach(x => { if (x.inc) inc += amtOf(x); else { spent += amtOf(x); cats[x.cat] = (cats[x.cat] || 0) + amtOf(x); } items.push([k, x]); }));
 return {spent, inc, cats, items};
}
function budgetInfo() {
 const tk = todayKey(), st = monthStats(tk.slice(0, 7)), M = moneyS(), d = fromKey(tk);
 const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), rem = dim - d.getDate() + 1;
 const todaySpent = ((S.days[tk] || {}).spend || []).filter(x => !x.inc).reduce((n, x) => n + amtOf(x), 0);
 const budget = +M.budget || 0, perDay = budget ? Math.max(0, (budget - (st.spent - todaySpent)) / rem) : 0;
 return {st, budget, left:budget - st.spent, perDay, leftToday:perDay - todaySpent, todaySpent, rem};
}
function billDue(b) {
 const t = fromKey(todayKey());
 if (b.rep === 'once') return b.date ? fromKey(b.date) : null;
 if (b.rep === 'year') { const [m, d] = String(b.md || '01-01').split('-').map(Number); let x = new Date(t.getFullYear(), (m || 1) - 1, d || 1); return x; }
 const dim = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
 return new Date(t.getFullYear(), t.getMonth(), Math.min(Math.max(1, +b.day || 1), dim));
}
function billCycle(b) { const d = billDue(b); return !d ? '' : b.rep === 'once' ? 'once' : b.rep === 'year' ? String(d.getFullYear()) : key(d).slice(0, 7); }
function billState(b) { const d = billDue(b); if (!d) return null; return {d, paid:!!(b.paid || {})[billCycle(b)], days:Math.round((d - fromKey(todayKey())) / 864e5)}; }
function billPay(b) {
 b.paid = b.paid || {}; const cy = billCycle(b), tk = todayKey();
 if (b.paid[cy]) { const sid = b.paid[cy]; Object.keys(S.days).forEach(k => { const D = S.days[k]; if (D.spend && D.spend.some(x => x.id === sid)) { D.spend = D.spend.filter(x => x.id !== sid); touch('d' + k); } }); delete b.paid[cy]; toast(b.name + ' marked as not paid'); }
 else { const D = day(tk), sid = uid(); D.spend = D.spend || []; if (+b.amt) { D.spend.unshift({id:sid, amt:+b.amt, cat:'bills', note:b.name, m:Math.round(nowMin())}); touch('d' + tk); } b.paid[cy] = +b.amt ? sid : 'paid'; toast(b.name + ' paid' + (+b.amt ? ' and added to spending' : '')); }
 touch('settings');
}
function renderMoney() {
 if (!NEWREADY || !$('#monHero')) return;
 const I = budgetInfo(), M = moneyS(), tk = todayKey(), now = fromKey(tk);
 $('#monMonth').textContent = now.toLocaleDateString('en-US', {month:'long', year:'numeric'});
 $('#monSum').textContent = I.budget ? (I.left >= 0 ? money(I.left) + ' left this month' : money(-I.left) + ' over budget this month') : 'Set a monthly budget below to see what is left each day.';
 const used = I.budget ? Math.min(1, I.st.spent / I.budget) : 0, C = 2 * Math.PI * 52;
 $('#monHero').innerHTML = `<div class="mring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="tr"/><circle cx="60" cy="60" r="52" class="fg ${I.left < 0 ? 'over' : ''}" stroke-dasharray="${(used * C).toFixed(1)} ${C.toFixed(1)}"/></svg><div><b>${I.budget ? money(Math.max(0, I.leftToday), true) : money(I.todaySpent, true)}</b><span>${I.budget ? 'left today' : 'spent today'}</span></div></div>
  <div class="mstats"><div><b>${money(I.st.spent)}</b><span>Spent this month</span></div><div><b>${I.budget ? money(I.left) : '—'}</b><span>${I.budget ? 'Left of ' + money(I.budget, true) : 'No budget set'}</span></div><div><b>${money(I.todaySpent)}</b><span>Spent today</span></div><div><b>${money(I.st.inc)}</b><span>Money in this month</span></div></div>`;
 // form chips
 $('#spType').innerHTML = [['out', 'Spending'], ['in', 'Money in']].map(t => `<button type="button" data-x="spType" data-t="${t[0]}" class="${MON2.type === t[0] ? 'on' : ''}">${t[1]}</button>`).join('');
 $('#spCats').hidden = MON2.type === 'in';
 $('#spCats').innerHTML = SPC.map(c => `<button type="button" data-x="spCat" data-c="${c[0]}" class="${MON2.cat === c[0] ? 'on' : ''}" style="--c:${c[2]}"><i></i>${esc(c[1])}</button>`).join('');
 // recent
 const items = [];
 for (let i = 0; i < 31; i++) { const k = addDays(tk, -i), D = S.days[k]; (D && D.spend || []).forEach(x => items.push([k, x])); if (items.length > 60) break; }
 $('#spCount').textContent = items.length ? 'Last 30 days' : '';
 const n = LSHOW.spend || 8;
 $('#spList').innerHTML = items.length ? items.slice(0, n).map(([k, x]) => { const c = x.inc ? ['in', 'Money in', '#3fb56b'] : spc(x.cat); return `<div class="sp"><i style="--c:${c[2]}">${esc(initials(c[1]))}</i><div><b>${esc(x.note || c[1])}</b><span>${esc(c[1])} · ${esc(niceDay(k))}</span></div><strong class="${x.inc ? 'pos' : ''}">${x.inc ? '+' : '-'}${money(amtOf(x))}</strong><button class="ic xs" data-x="spDel" data-k="${k}" data-id="${esc(x.id)}" aria-label="Remove">&times;</button></div>`; }).join('') + (items.length > n ? `<button class="btn sm" data-x="spMore" style="margin-top:8px">Show more</button>` : '') : '<p class="empty">Nothing yet. Add what you spend and it shows here.</p>';
 // categories
 const cs = Object.entries(I.st.cats).sort((p, q) => q[1] - p[1]), mx = cs.length ? cs[0][1] : 0;
 $('#monCats').innerHTML = cs.length ? cs.map(([c, v]) => { const s = spc(c); return `<div class="hr2"><span>${esc(s[1])}</span><div class="hbar"><i style="width:${Math.max(3, Math.round(100 * v / mx))}%;background:${s[2]}"></i></div><b>${money(v, true)}</b></div>`; }).join('') : '<p class="empty">No spending this month yet.</p>';
 // bills
 const B = (S.settings.bills || []).map(b => [b, billState(b)]).filter(x => x[1]).sort((p, q) => (p[1].paid - q[1].paid) || (p[1].d - q[1].d));
 $('#billList').innerHTML = B.length ? B.map(([b, s]) => `<div class="bill ${s.paid ? 'paid' : s.days < 0 ? 'late' : s.days <= 3 ? 'soon' : ''}"><i>${icon('bill')}</i><div><b>${esc(b.name)}</b><span>${s.paid ? 'Paid' : s.days < 0 ? 'Was due ' + niceDay(key(s.d)) : s.days === 0 ? 'Due today' : 'Due ' + niceDay(key(s.d))}${b.rep === 'month' ? ' · monthly' : b.rep === 'year' ? ' · yearly' : ''}</span></div><strong>${+b.amt ? money(+b.amt) : ''}</strong><button class="btn sm ${s.paid ? '' : 'p'}" data-x="billPay" data-id="${b.id}">${s.paid ? 'Undo' : 'Paid'}</button><button class="ic xs" data-x="billEdit" data-id="${b.id}" aria-label="Edit ${esc(b.name)}">&#8943;</button></div>`).join('') : '<p class="empty">Add rent, phone, tuition or other bills and the app reminds you before they are due.</p>';
 // goals
 const G = S.settings.goals || [];
 $('#goalList').innerHTML = G.length ? G.map(g => { const p = +g.target ? Math.min(100, Math.round(100 * (+g.saved || 0) / +g.target)) : 0; return `<div class="goal"><div class="gt"><b>${esc(g.name)}</b><span>${money(+g.saved || 0, true)} of ${money(+g.target || 0, true)}</span></div><div class="fbar"><i style="width:${p}%"></i></div><div class="row"><button class="btn sm p" data-x="goalAdd" data-id="${g.id}">Add money</button><button class="btn sm" data-x="goalEdit" data-id="${g.id}">Edit</button><span class="note" style="margin:0 0 0 auto">${p}%</span></div></div>`; }).join('') : '<p class="empty">Saving for a laptop, a trip home or a conference? Add a goal.</p>';
 // budget
 $('#monCur').innerHTML = CURS.map(c => `<option value="${c[0]}" ${M.cur === c[0] ? 'selected' : ''}>${esc(c[1])}</option>`).join('');
 if (document.activeElement !== $('#monBud')) $('#monBud').value = M.budget ? M.budget : '';
}
function billSheet(b) {
 const e = b || {rep:'month', day:1};
 sheet(b ? 'Edit bill' : 'Add a bill', `<form id="billF" class="xform" data-id="${b ? b.id : ''}"><label class="xlab">Name<input name="name" value="${esc(e.name || '')}" placeholder="Rent, phone, tuition" required maxlength="60"></label><label class="xlab">Amount<input name="amt" inputmode="decimal" value="${e.amt || ''}" placeholder="0.00"></label><p class="xl">How often</p>${radios('rep', [['month', 'Every month'], ['year', 'Every year'], ['once', 'Once']], e.rep)}<label class="xlab" data-rep="month">Day of the month it is due<input name="day" type="number" min="1" max="31" value="${e.day || 1}"></label><label class="xlab" data-rep="year">Date each year<input name="md" type="date" value="${e.md ? new Date().getFullYear() + '-' + e.md : ''}"></label><label class="xlab" data-rep="once">Due date<input name="date" type="date" value="${e.date || ''}"></label><button class="btn p wide">${b ? 'Save' : 'Add bill'}</button>${b ? `<button type="button" class="linkb danger" data-x="billDel" data-id="${b.id}" style="margin-top:6px">Delete this bill</button>` : ''}</form>`);
 billRepUI();
}
function billRepUI() { const f = $('#billF'); if (!f) return; const r = (f.querySelector('input[name=rep]:checked') || {}).value; f.querySelectorAll('[data-rep]').forEach(l => { l.hidden = l.dataset.rep !== r; }); }
function goalSheet(g, add) {
 if (add) { sheet('Add to ' + g.name, `<form id="goalAddF" class="xform" data-id="${g.id}"><label class="xlab">Amount<input name="amt" inputmode="decimal" placeholder="0.00" required></label><label class="chkrow"><input type="checkbox" name="sp"> Also count it as spending today</label><button class="btn p wide">Add</button></form>`); return; }
 const e = g || {};
 sheet(g ? 'Edit goal' : 'Add a savings goal', `<form id="goalF" class="xform" data-id="${g ? g.id : ''}"><label class="xlab">Goal<input name="name" value="${esc(e.name || '')}" placeholder="Laptop, trip home, conference" required maxlength="60"></label><label class="xlab">Target amount<input name="target" inputmode="decimal" value="${e.target || ''}" required></label><label class="xlab">Saved so far<input name="saved" inputmode="decimal" value="${e.saved || ''}"></label><button class="btn p wide">${g ? 'Save' : 'Add goal'}</button>${g ? `<button type="button" class="linkb danger" data-x="goalDel" data-id="${g.id}" style="margin-top:6px">Delete this goal</button>` : ''}</form>`);
}
var num = v => { const n = parseFloat(String(v || '').replace(/[^\d.\-]/g, '')); return isFinite(n) ? Math.round(n * 100) / 100 : 0; };

/* =================== PEOPLE =================== */
var PGRP = [['family', 'Family'], ['friends', 'Friends'], ['community', 'Community'], ['work', 'Work and school']];
var GKIND = [['mosque', 'Mosque or halaqa'], ['org', 'Organization'], ['study', 'Study or research group'], ['family', 'Family meeting'], ['other', 'Other']];
var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var PPL = {grp:'all'};
var peopleL = () => S.settings.people || (S.settings.people = []);
var digits = s => String(s || '').replace(/\D/g, '');
var telHref = p => 'tel:' + (String(p.phone || '').trim().startsWith('+') ? '+' : '') + digits(p.phone);
var waHref = (p, t) => 'https://wa.me/' + digits(p.phone) + (t ? '?text=' + encodeURIComponent(t) : '');
var smsHref = p => 'sms:' + (String(p.phone || '').trim().startsWith('+') ? '+' : '') + digits(p.phone);
var lastDays = p => p.last ? daysBetween(p.last, todayKey()) : null;
var pDue = p => !!+p.every && (lastDays(p) == null || lastDays(p) >= +p.every);
function bdayIn(p) { if (!/^\d\d-\d\d$/.test(p.bday || '')) return null; const [m, d] = p.bday.split('-').map(Number), t = fromKey(todayKey()); let b = new Date(t.getFullYear(), m - 1, d); if (b < t) b = new Date(t.getFullYear() + 1, m - 1, d); return Math.round((b - t) / 864e5); }
function nextMeet(g) {
 const now = new Date(), [hh, mm] = String(g.time || '00:00').split(':').map(Number);
 if (g.rep === 'once') { if (!g.date) return null; const d = fromKey(g.date); d.setHours(hh || 0, mm || 0); return d; }
 const d = new Date(now); d.setHours(hh || 0, mm || 0, 0, 0); const add = ((+g.dow || 0) - d.getDay() + 7) % 7; d.setDate(d.getDate() + add);
 if (d < now - 2 * 36e5) d.setDate(d.getDate() + 7);
 return d;
}
var meetLabel = d => { const k = key(d), t = fmtT(d.getHours() * 60 + d.getMinutes()); return (k === todayKey() ? 'Today' : k === addDays(todayKey(), 1) ? 'Tomorrow' : d.toLocaleDateString('en-US', {weekday:'short', month:'short', day:'numeric'})) + ' at ' + t; };
function logContact(p, k) {
 const tk = todayKey(), D = day(tk); D.calls = D.calls || []; D.calls.unshift({p:p.id, k, m:Math.round(nowMin())}); D.calls = D.calls.slice(0, 50);
 p.last = tk; touch('d' + tk); touch('settings');
 setTimeout(() => { if (page === 'people') renderPeople(); if (page === 'today') newToday(); }, 300);
}
function avatar(p, c) { return `<i class="av ${c || ''}" style="--h:${hue(p.name)}">${esc(initials(p.name))}</i>`; }
function contactBtns(p) {
 if (!digits(p.phone)) return `<button class="btn sm" data-x="pEdit" data-id="${p.id}">Add number</button>`;
 return `<a class="cbtn call" href="${esc(telHref(p))}" data-x="pTouch" data-k="call" data-id="${p.id}" aria-label="Call ${esc(p.name)}">${icon('phone')}</a><a class="cbtn wa" href="${esc(waHref(p))}" target="_blank" rel="noopener" data-x="pTouch" data-k="wa" data-id="${p.id}" aria-label="WhatsApp ${esc(p.name)}">${icon('chat')}</a><a class="cbtn sms" href="${esc(smsHref(p))}" data-x="pTouch" data-k="sms" data-id="${p.id}" aria-label="Text ${esc(p.name)}">${icon('sms')}</a>`;
}
function personRow(p) {
 const ld = lastDays(p), bd = bdayIn(p);
 const sub = [p.rel, ld == null ? (p.every ? 'Not contacted yet' : '') : ld === 0 ? 'Talked today' : 'Last talked ' + ld + ' day' + (ld > 1 ? 's' : '') + ' ago', bd != null && bd <= 7 ? (bd === 0 ? 'Birthday today' : bd === 1 ? 'Birthday tomorrow' : 'Birthday in ' + bd + ' days') : ''].filter(Boolean).join(' · ');
 return `<div class="prow ${pDue(p) ? 'due' : ''}"><button class="pnm" data-x="pEdit" data-id="${p.id}">${avatar(p)}<span><b>${esc(p.name)}</b><small>${esc(sub || (PGRP.find(g => g[0] === p.grp) || ['', ''])[1])}</small></span></button><div class="pcb">${contactBtns(p)}</div></div>`;
}
function renderPeople() {
 if (!NEWREADY || !$('#pplList')) return;
 const P = peopleL(), tk = todayKey();
 const due = P.filter(pDue), bds = P.filter(p => { const b = bdayIn(p); return b != null && b <= 7; });
 $('#pplSum').textContent = P.length ? `${P.length} people · ${due.length ? due.length + ' to reach out to' : 'all caught up'}` : 'Keep in touch with family, friends and your community.';
 const dueL = [...new Set([...bds, ...due])];
 $('#pplDue').innerHTML = dueL.length ? dueL.map(personRow).join('') : P.length ? `<div class="lempty sm">${icon('check')}<p>No one is waiting on you today. Set "Keep in touch every" on a person to get gentle reminders.</p></div>` : `<div class="lempty sm">${icon('people')}<p>Add the people you want to stay close to: parents, siblings, friends, your mentor.</p></div>`;
 $('#pplGrp').innerHTML = [['all', 'All'], ...PGRP].map(g => { const n = g[0] === 'all' ? P.length : P.filter(p => p.grp === g[0]).length; return `<button data-x="pGrp" data-g="${g[0]}" class="${PPL.grp === g[0] ? 'on' : ''}">${esc(g[1])}${n ? ' ' + n : ''}</button>`; }).join('');
 const L = P.filter(p => PPL.grp === 'all' || p.grp === PPL.grp).sort((a, b) => a.name.localeCompare(b.name));
 $('#pplList').innerHTML = L.length ? L.map(personRow).join('') : '<p class="empty">No one here yet. Tap Add person.</p>';
 $('#shareTo').innerHTML = '<option value="">Choose when sharing</option>' + P.filter(p => digits(p.phone)).map(p => `<option value="${p.id}">${esc(p.name)} (WhatsApp)</option>`).join('');
 // groups
 const G = (S.settings.groups || []).map(g => [g, nextMeet(g)]).sort((a, b) => (a[1] || 9e15) - (b[1] || 9e15));
 $('#grpList').innerHTML = G.length ? G.map(([g, d]) => `<div class="grp"><i class="gi" style="--h:${hue(g.name)}">${icon('group')}</i><div><b>${esc(g.name)}</b><span>${d ? esc(meetLabel(d)) : 'No date'}${g.rep === 'week' ? ' · every ' + DOW[+g.dow || 0] : ''}${g.note ? ' · ' + esc(clip(g.note, 40)) : ''}</span></div><div class="row">${/^https:\/\//.test(g.link || '') ? `<a class="btn sm" href="${esc(g.link)}" target="_blank" rel="noopener">${/whatsapp|chat\./i.test(g.link) ? 'Chat' : 'Open'}</a>` : ''}${d ? `<button class="btn sm p" data-x="gPlan" data-id="${g.id}">Add to my day</button>` : ''}<button class="ic xs" data-x="gEdit" data-id="${g.id}" aria-label="Edit ${esc(g.name)}">&#8943;</button></div></div>`).join('') : '<p class="empty">Add your mosque halaqa, BaoHope calls, study group or family meetings. You see the next meeting and can add it to your day.</p>';
 // chores
 const CH = choresToday();
 $('#choreList').innerHTML = CH.length ? CH.map(c => { const dn = !!(c.done || {})[tk]; return `<div class="chore ${dn ? 'done' : ''}"><button class="chk" data-x="chDone" data-id="${c.id}" aria-label="${dn ? 'Mark not done' : 'Mark done'}" aria-pressed="${dn}"></button><div><b>${esc(c.text)}</b><span>${esc([c.who, c.rep === 'daily' ? 'Every day' : c.rep === 'weekly' ? 'Every ' + DOW[+c.dow || 0] : 'Once'].filter(Boolean).join(' · '))}</span></div><button class="ic xs" data-x="chDel" data-id="${c.id}" aria-label="Remove">&times;</button></div>`; }).join('') : '<p class="empty">No chores for today. Add shared jobs like groceries, cleaning, or calling home on Sunday.</p>';
 // call log
 const log = [];
 for (let i = 0; i < 7; i++) { const k = addDays(tk, -i); ((S.days[k] || {}).calls || []).forEach(c => log.push([k, c])); }
 const kn = {call:'Called', wa:'WhatsApp', sms:'Texted'};
 $('#callLog').innerHTML = log.length ? log.slice(0, 12).map(([k, c]) => { const p = P.find(x => x.id === c.p); return p ? `<div class="clog">${avatar(p, 'sm')}<span><b>${esc(p.name)}</b><small>${kn[c.k] || 'Contacted'} · ${esc(niceDay(k))}${c.m != null ? ' at ' + fmtT(c.m) : ''}</small></span></div>` : ''; }).join('') : '<p class="empty">When you call, WhatsApp or text someone from here, it shows up in this list.</p>';
}
function choresToday() {
 const tk = todayKey(), dw = fromKey(tk).getDay();
 return (S.settings.chores || []).filter(c => c.rep === 'daily' || (c.rep === 'weekly' && +c.dow === dw) || (c.rep === 'once' && (!Object.keys(c.done || {}).length || (c.done || {})[tk])));
}
function personSheet(p) {
 const e = p || {grp:'family', every:7};
 sheet(p ? p.name : 'Add a person', `<form id="pF" class="xform" data-id="${p ? p.id : ''}">${p && digits(p.phone) ? `<div class="row xact">${contactBtns(p)}</div>` : ''}<label class="xlab">Name<input name="name" value="${esc(e.name || '')}" required maxlength="60"></label><label class="xlab">Relationship<input name="rel" value="${esc(e.rel || '')}" placeholder="Mother, brother, mentor" maxlength="40"></label><label class="xlab">Phone or WhatsApp number<input name="phone" type="tel" value="${esc(e.phone || '')}" placeholder="+233 24 123 4567"></label><p class="note" style="margin:-4px 0 0">Include the country code so WhatsApp works.</p><p class="xl">Group</p>${radios('grp', PGRP, e.grp)}<label class="xlab">Keep in touch every<select name="every">${[[0, 'No reminder'], [1, 'Day'], [3, '3 days'], [7, 'Week'], [14, '2 weeks'], [30, 'Month']].map(o => `<option value="${o[0]}" ${+e.every === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label><label class="xlab">Birthday (optional)<input name="bday" type="date" value="${/^\d\d-\d\d$/.test(e.bday || '') ? '2000-' + e.bday : ''}"></label><label class="xlab">Note<input name="note" value="${esc(e.note || '')}" maxlength="120" placeholder="What to ask about next time"></label><button class="btn p wide">${p ? 'Save' : 'Add person'}</button>${p ? `<div class="row" style="justify-content:space-between;margin-top:6px"><button type="button" class="linkb" data-x="pMark" data-id="${p.id}">I talked to them today</button><button type="button" class="linkb danger" data-x="pDel" data-id="${p.id}">Remove</button></div>` : ''}</form>`);
}
function groupSheet(g) {
 const e = g || {kind:'mosque', rep:'week', dow:5, time:'13:00'};
 sheet(g ? 'Edit group or event' : 'Add a group or event', `<form id="gF" class="xform" data-id="${g ? g.id : ''}"><label class="xlab">Name<input name="name" value="${esc(e.name || '')}" placeholder="Friday halaqa, BaoHope team call" required maxlength="60"></label><p class="xl">Type</p>${radios('kind', GKIND, e.kind)}<p class="xl">When</p>${radios('rep', [['week', 'Every week'], ['once', 'One time']], e.rep)}<label class="xlab" data-rep="week">Day<select name="dow">${DOW.map((d, i) => `<option value="${i}" ${+e.dow === i ? 'selected' : ''}>${d}</option>`).join('')}</select></label><label class="xlab" data-rep="once">Date<input name="date" type="date" value="${e.date || ''}"></label><label class="xlab">Time<input name="time" type="time" value="${e.time || ''}"></label><label class="xlab">Group chat or meeting link (optional)<input name="link" type="url" value="${esc(e.link || '')}" placeholder="https://chat.whatsapp.com/..."></label><label class="xlab">Note<input name="note" value="${esc(e.note || '')}" maxlength="120"></label><button class="btn p wide">${g ? 'Save' : 'Add'}</button>${g ? `<button type="button" class="linkb danger" data-x="gDel" data-id="${g.id}" style="margin-top:6px">Delete</button>` : ''}</form>`);
 gRepUI();
}
function gRepUI() { const f = $('#gF'); if (!f) return; const r = (f.querySelector('input[name=rep]:checked') || {}).value; f.querySelectorAll('[data-rep]').forEach(l => { l.hidden = l.dataset.rep !== r; }); }
function choreSheet() {
 sheet('Add a chore', `<form id="chF" class="xform"><label class="xlab">Chore<input name="text" required maxlength="80" placeholder="Groceries, clean the kitchen, call home"></label><label class="xlab">Who (optional)<input name="who" maxlength="40" placeholder="Me, my brother"></label><p class="xl">How often</p>${radios('rep', [['once', 'Once'], ['daily', 'Every day'], ['weekly', 'Every week']], 'once')}<label class="xlab" data-rep="weekly" hidden>Day<select name="dow">${DOW.map((d, i) => `<option value="${i}" ${i === fromKey(todayKey()).getDay() ? 'selected' : ''}>${d}</option>`).join('')}</select></label><button class="btn p wide">Add chore</button></form>`);
}
function schedText(k) {
 const D = S.days[k] || {}, it = [];
 (D.blocks || []).forEach(b => it.push([b.s, fmtT(b.s) + ' to ' + fmtT(b.e) + ': ' + b.t]));
 (D.tasks || []).filter(t => !t.done && t.at != null).forEach(t => it.push([t.at, fmtT(t.at) + ': ' + t.text]));
 it.sort((a, b) => a[0] - b[0]);
 const un = (D.tasks || []).filter(t => !t.done && t.at == null).map(t => '- ' + t.text);
 return fromKey(k).toLocaleDateString('en-US', {weekday:'long', month:'short', day:'numeric'}) + '\n' + (it.length ? it.map(x => '- ' + x[1]).join('\n') : '- Nothing planned yet') + (un.length ? '\n' + un.join('\n') : '');
}
function shareSheet(which) {
 const tk = todayKey();
 const txt = which === 'week' ? 'My plan for the week\n\n' + [0, 1, 2, 3, 4, 5, 6].map(i => schedText(addDays(tk, i))).join('\n\n') : 'My plan for today\n\n' + schedText(tk);
 sheet(which === 'week' ? 'Share this week' : 'Share today', `<form id="shF" class="xform"><label class="xlab">You can edit it before sending<textarea name="txt" rows="9">${esc(txt)}</textarea></label><label class="xlab">Send to<select name="to"><option value="">Choose an app (WhatsApp, Messages, email)</option>${peopleL().filter(p => digits(p.phone)).map(p => `<option value="${p.id}" ${$('#shareTo') && $('#shareTo').value === p.id ? 'selected' : ''}>${esc(p.name)} on WhatsApp</option>`).join('')}</select></label><div class="row"><button class="btn p">${icon('share')} Share</button><button type="button" class="btn" data-x="shCopy">Copy</button></div></form>`);
}
async function shareText(txt, pid) {
 const p = pid && peopleL().find(x => x.id === pid);
 if (p && digits(p.phone)) { window.open(waHref(p, txt), '_blank', 'noopener'); logContact(p, 'wa'); return; }
 if (navigator.share) { try { await navigator.share({text:txt}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
 try { await navigator.clipboard.writeText(txt); toast('Copied. Paste it into WhatsApp or a message.'); } catch (e) { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener'); }
}

/* =================== TODAY: hero stats, tiles, needs attention =================== */
function newToday() {
 if (!NEWREADY || !$('#tiles')) return;
 const tk = todayKey(), isT = sel === tk, D = day(sel);
 const left = D.tasks.filter(t => !t.done).length, sp = PRAYERS.filter(x => { const s = stat(D, x); return s && s !== 'missed'; }).length;
 const H = S.settings.habits || [], hd = H.filter(h => D.habits && D.habits[h.id]).length;
 const nm = String(S.settings.name || '').trim().split(/\s+/)[0];
 const h = new Date().getHours();
 $('#hello').textContent = isT ? (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + (nm ? ', ' + nm : '') + '.' : (sel < tk ? 'Looking back.' : 'Planning ahead.');
 $('#hstats').innerHTML = [[left, 'to do'], [sp + '/5', 'prayers'], [hd + '/' + H.length, 'habits'], [dur(D.focus || 0), 'focus']].map(x => `<span><b>${x[0]}</b>${x[1]}</span>`).join('');
 // tiles
 const I = budgetInfo(), P = peopleL(), due = P.filter(pDue).length, watchM = Math.round((D.watch || 0) / 60);
 const rWork = r => typeof rStage === 'function' ? rStage(r.status) === 'work' : !/done|submitted|published|accepted/i.test(r.status || '');
 const R = (S.settings.research || []).filter(r => r.due && r.due >= tk && rWork(r)).sort((a, b) => a.due.localeCompare(b.due))[0];
 const B = (S.settings.bills || []).map(b => [b, billState(b)]).filter(x => x[1] && !x[1].paid && x[1].days >= 0).sort((a, b) => a[1].days - b[1].days)[0];
 const SD = typeof V28 !== 'undefined' && V28 ? studyDue(14).filter(x => x.i.due >= tk)[0] : null;
 let nextUp = R && (!B || daysBetween(tk, R.due) <= B[1].days) ? [clip(R.title || 'Deadline', 26), niceDay(R.due), '#researchCard'] : B ? [clip(B[0].name, 26), B[1].days === 0 ? 'due today' : 'due ' + niceDay(key(B[1].d)), '#money'] : ['Nothing due', 'this week', '#today'];
 if (SD && (nextUp[2] === '#today' || (R && daysBetween(tk, SD.i.due) < daysBetween(tk, R.due) && (!B || daysBetween(tk, SD.i.due) <= B[1].days)) || (!R && B && daysBetween(tk, SD.i.due) <= B[1].days))) nextUp = [clip((SD.c.code ? SD.c.code + ': ' : '') + SD.i.t, 26), SD.i.due === tk ? 'due today' : 'due ' + niceDay(SD.i.due), '#studies'];
 const T = [
  ['salah', 'Prayers', sp + '/5', sp === 5 ? 'All done' : (nextPrayer() ? 'Next ' + nextPrayer().n : ''), sp / 5, '#salahCard', '#14838c', IC.moon],
  ['watch', 'Lectures', watchM + 'm', 'watched today', Math.min(1, watchM / 30), '#deen', '#b4527a', IC.play],
  ['focus', 'Focus', dur(D.focus || 0), 'of 2h goal', Math.min(1, (D.focus || 0) / 120), '#focusCard', '#6c7bd1', IC.focus],
  ['money', 'Money', moneyS().budget ? money(Math.max(0, I.leftToday), true) : money(I.todaySpent, true), moneyS().budget ? 'left today' : 'spent today', moneyS().budget ? Math.max(0, Math.min(1, I.leftToday / (I.perDay || 1))) : 0, '#money', '#3fb56b', IC.money],
  ['people', 'People', due ? String(due) : P.length ? 'All' : '+', due ? 'to reach out to' : P.length ? 'caught up' : 'add your people', P.length ? (P.length - due) / P.length : 0, '#people', '#e0663a', IC.people],
  (() => { try { const d = dsS(), o = dsList().filter(m => m.ph !== 'ann'), pc = o.length ? o.filter(m => d.done[m.id]).length / o.length : 0, nx = dsNext(); return ['diss', 'Dissertation', Math.round(pc * 100) + '%', nx ? 'Next: ' + clip(nx.t, 24) : 'All done', pc, '#studies', '#c2410c', IC.flag]; } catch (e) { return ['next', 'Coming up', nextUp[0], nextUp[1], 0, nextUp[2], '#c98a00', IC.flag]; } })()
 ];
 $('#tiles').innerHTML = T.map(t => `<button class="tile" data-x="tileGo" data-go="${t[5]}" style="--c:${t[6]}"><span class="tlab"><svg viewBox="0 0 24 24" class="i" aria-hidden="true">${t[7]}</svg>${t[1]}</span><b>${esc(t[2])}</b><small>${esc(t[3])}</small>${t[0] !== 'next' ? `<i class="tb"><i style="width:${Math.round(100 * Math.max(0, Math.min(1, t[4])))}%"></i></i>` : ''}</button>`).join('');
 // needs attention
 const A = [];
 const odn = overdue().length;
 if (odn) A.push(['alert', 'acc', `${odn} unfinished task${odn > 1 ? 's' : ''} from earlier days`, 'Review', 'attOd', '']);
 (S.settings.bills || []).forEach(b => { const s = billState(b); if (s && !s.paid && s.days <= 3) A.push(['bill', s.days < 0 ? 'acc' : 'warm', `${b.name}${+b.amt ? ' (' + money(+b.amt) + ')' : ''} ${s.days < 0 ? 'is overdue' : s.days === 0 ? 'is due today' : 'is due ' + niceDay(key(s.d))}`, 'Mark paid', 'attPay', b.id]); });
 P.forEach(p => { const b = bdayIn(p); if (b != null && b <= 3) A.push(['cake', 'warm', b === 0 ? `It's ${p.name}'s birthday today` : `${p.name}'s birthday is ${b === 1 ? 'tomorrow' : 'in ' + b + ' days'}`, 'Say hello', 'attPerson', p.id]); });
 P.filter(pDue).slice(0, 3).forEach(p => A.push(['phone', '', `Check in with ${p.name}${lastDays(p) != null ? ', last talked ' + lastDays(p) + ' days ago' : ''}`, 'Reach out', 'attPerson', p.id]));
 if (typeof CIRC !== 'undefined' && CIRC.list) CIRC.list.forEach(c => { const u = unread(c.id); if (u) A.push(['chat', 'acc', `${u} new message${u > 1 ? 's' : ''} ${c.dm ? 'from' : 'in'} ${cTitle(c)}`, 'Open', 'attChat', c.id]); });
 (S.settings.groups || []).forEach(g => { const d = nextMeet(g); if (d && key(d) === tk) A.push(['group', '', `${g.name} ${meetLabel(d).toLowerCase()}`, 'Add to my day', 'attGroup', g.id]); });
 if (typeof dirty !== 'undefined' && (dirty.size || inflight.size) && typeof fuser !== 'undefined' && fuser && !navigator.onLine) A.push(['sync', '', 'Some changes are waiting to sync. They upload when you are back online.', '', '', '']);
 $('#attn').innerHTML = A.length ? A.slice(0, 7).map(a => `<div class="att ${a[1]}"><i>${icon(a[0])}</i><span>${esc(a[2])}</span>${a[3] ? `<button class="btn sm" data-x="${a[4]}" data-id="${esc(a[5])}">${esc(a[3])}</button>` : ''}</div>`).join('') : `<div class="att ok"><i>${icon('check')}</i><span>All clear. Nothing needs you right now.</span></div>`;
 $('#attnN').textContent = A.length ? A.length + ' item' + (A.length > 1 ? 's' : '') : '';
 sideProg();
}
function sideProg() {
 const el = $('#sprog'); if (!el) return;
 const D = day(todayKey()), n = D.tasks.length + 5, dn = D.tasks.filter(t => t.done).length + PRAYERS.filter(x => { const s = stat(D, x); return s && s !== 'missed'; }).length, p = n ? Math.round(100 * dn / n) : 0, C = 2 * Math.PI * 16;
 el.innerHTML = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="tr"/><circle cx="20" cy="20" r="16" class="fg" stroke-dasharray="${(p / 100 * C).toFixed(1)} ${C.toFixed(1)}"/></svg><span><b>${p}%</b> of today ticked</span>`;
}
function newAll() { if (!NEWREADY) return; newToday(); if (page === 'library') renderLibrary(); if (page === 'money') renderMoney(); if (page === 'people') renderPeople(); if (page === 'studies' && typeof V28 !== 'undefined' && V28) renderStudies(); }
function moreSheet() {
 const L = [['money', 'Money', 'Spending, bills and savings', IC.money], ['review', 'Review', 'Your week, month and year', '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'], ['ask', 'Ask', 'Your planner assistant', '<path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/>'], ['settings', 'Settings and About', 'Sync, calendar, look, app version and who made it', '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>']];
 sheet('More', `<div class="morel">${L.map(l => `<a href="#${l[0] === 'circles' ? 'people' : l[0]}" data-x="close" class="${page === l[0] || (l[0] === 'circles' && page === 'people') ? 'on' : ''}"><svg viewBox="0 0 24 24" class="i">${l[3]}</svg><span><b>${l[1]}</b><small>${l[2]}</small></span></a>`).join('')}<button type="button" data-act="theme" data-x="close" class="mtheme"><svg viewBox="0 0 24 24" class="i">${IC.moon}</svg><span><b>Day or night look</b><small>Now: ${esc(typeof themeMode === 'function' ? themeMode() : 'auto')}. Tap to switch</small></span></button></div>`, 'more');
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x, id = b.dataset.id, L = shelfL(), bk = () => L.find(y => y.id === id);
 switch (x) {
  case 'close': if (b.tagName !== 'A' && !b.dataset.act) e.preventDefault(); closeSheet(); return;
  case 'more': moreSheet(); return;
  case 'sideAdd': location.hash = '#today'; setTimeout(qaOpen, 120); return;
  case 'tileGo': { const g = b.dataset.go; if (g.startsWith('#') && $(g) && !$(g).classList.contains('page')) { const el = $(g); if (!$('#p-today').contains(el)) { location.hash = g; return; } el.scrollIntoView({behavior:'smooth', block:'start'}); } else location.hash = g; return; }
  /* library */
  case 'libCat': LIB.cat = b.dataset.c; renderLibrary(); if (b.closest('.srh')) $('#libShelfT').scrollIntoView({behavior:'smooth', block:'start'}); return;
  case 'libSt': LIB.st = b.dataset.s; renderLibrary(); return;
  case 'libLink': sheet('Add an article or link', `<form id="artF" class="xform"><label class="xlab">Link<input name="url" type="url" required placeholder="https://"></label><label class="xlab">Title<input name="t" required maxlength="200"></label><label class="xlab">Source or authors (optional)<input name="a" maxlength="120"></label><p class="xl">Shelf</p>${radios('cat', SHC, 'articles')}<button class="btn p wide">Add</button></form>`); return;
  case 'libManual': sheet('Add a book by title', `<form id="manF" class="xform"><label class="xlab">Title<input name="t" required maxlength="200"></label><label class="xlab">Author<input name="a" maxlength="120"></label><p class="xl">Shelf</p>${radios('cat', SHC, LIB.cat !== 'all' ? LIB.cat : 'islamic')}<p class="xl">Status</p>${radios('st', STS, 'want')}<button class="btn p wide">Add</button><p class="note" style="margin:6px 0 0">If you have the PDF or EPUB, open the book after adding it and tap Add a file.</p></form>`); return;
  case 'resClose': LIB.res = null; LIB.q = ''; $('#libQ').value = ''; renderLibRes(); return;
  case 'resMore': LIB.resN = (LIB.resN || 8) + 12; renderLibRes(); return;
  case 'resRead': case 'resAdd': { const o = ((LIB.res || {})[b.dataset.g] || [])[+b.dataset.i]; if (!o) return; if (x === 'resAdd') { addSheet(o, LIB.cat !== 'all' ? LIB.cat : 'other'); return; } const nb = shelfL().find(y => y.ia === o.ia) || {...o, id:'tmp', cat:'other', st:'want', kind:'book'}; if (nb.id === 'tmp') { readTemp(nb); return; } bkRead(nb); return; }
  case 'recCat': LIB.rec = b.dataset.r; LIB.seed = 0; renderRec(); return;
  case 'recTopic': btopic = b.dataset.t; LIB.seed = 0; renderRec(); return;
  case 'recMore': LIB.seed += 12; if (LIB.rec !== 'topic') { LIB.rec = 'topic'; } renderRec(); return;
  case 'recRead': case 'recAdd': { const o = LIB.recItems[+b.dataset.i]; if (!o) return; const cat = (RECS.find(r => r[0] === LIB.rec) || [])[2] || 'other'; if (x === 'recAdd') { addSheet(o, cat); return; } if (o.ia) { const have = shelfL().find(y => y.ia === o.ia); if (have) bkRead(have); else readTemp({...o, id:'tmp', cat, st:'want', kind:'book'}); } else if (o.url) window.open(o.url, '_blank', 'noopener'); return; }
  case 'libAddCur': { const o = {t:b.dataset.t, a:b.dataset.a, url:b.dataset.u || ''}; const lk = LLC[o.t + '|' + o.a] || OLC[o.t + '|' + o.a] || {}; addSheet({...o, ol:lk.ol || lk.key || '', cover:lk.cover || null, ia:lk.ia || '', acc:lk.acc || ''}, b.dataset.c || 'islamic'); return; }
  case 'bkRead': bkRead(bk()); return;
  case 'bkOpen': { const v = bk(); if (v) bookSheet(v); return; }
  case 'bkSave': bkSave(bk() || RD.b); return;
  case 'bkUnsave': IDB.del(id).catch(() => {}); OFF.delete(id); { const v = bk(); if (v && !v.ia && v.src === 'file') {} } closeSheet(); toast('File removed from this device'); renderLibrary(); return;
  case 'bkDel': { const v = bk(); if (!v) return; ask2(`Remove "${clip(v.t, 60)}" from your shelf?`, 'Remove', 'Keep').then(ok => { if (!ok) return; if (typeof V27 !== 'undefined' && V27) cloudDel(v); S.settings.shelf = shelfL().filter(y => y.id !== id); IDB.del(id).catch(() => {}); OFF.delete(id); touch('settings'); closeSheet(); toast('Removed from your shelf'); renderLibrary(); }); return; }
  case 'rdClose': readerClose(); return;
  case 'rdPrev': rdGo(-1); return;
  case 'rdNext': rdGo(1); return;
  case 'rdZin': rdZoom(1); return;
  case 'rdZout': rdZoom(-1); return;
  case 'rdSave': bkSave(shelfL().find(y => y.id === b.dataset.id) || RD.b); return;
  /* money */
  case 'spType': MON2.type = b.dataset.t; renderMoney(); return;
  case 'spCat': MON2.cat = b.dataset.c; $$('#spCats button').forEach(y => y.classList.toggle('on', y === b)); return;
  case 'spDel': { const k = b.dataset.k, D = S.days[k]; if (!D || !D.spend) return; undo = [[k, JSON.stringify(D)], ['settings', JSON.stringify(S.settings)]]; D.spend = D.spend.filter(y => y.id !== id); (S.settings.bills || []).forEach(bl => Object.keys(bl.paid || {}).forEach(c => { if (bl.paid[c] === id) { delete bl.paid[c]; touch('settings'); } })); touch('d' + k); toast('Removed', true); renderMoney(); return; }
  case 'spMore': LSHOW.spend = (LSHOW.spend || 8) + 15; renderMoney(); return;
  case 'billAdd': billSheet(); return;
  case 'billEdit': billSheet((S.settings.bills || []).find(y => y.id === id)); return;
  case 'billPay': case 'attPay': { const bl = (S.settings.bills || []).find(y => y.id === id); if (!bl) return; billPay(bl); renderMoney(); newToday(); return; }
  case 'billDel': S.settings.bills = (S.settings.bills || []).filter(y => y.id !== id); touch('settings'); closeSheet(); renderMoney(); return;
  case 'goalAdd': if (id) goalSheet((S.settings.goals || []).find(y => y.id === id), true); else goalSheet(); return;
  case 'goalEdit': goalSheet((S.settings.goals || []).find(y => y.id === id)); return;
  case 'goalDel': S.settings.goals = (S.settings.goals || []).filter(y => y.id !== id); touch('settings'); closeSheet(); renderMoney(); return;
  /* people */
  case 'pAdd': personSheet(); return;
  case 'pEdit': personSheet(peopleL().find(y => y.id === id)); return;
  case 'pGrp': PPL.grp = b.dataset.g; renderPeople(); return;
  case 'pTouch': { const p = peopleL().find(y => y.id === id); if (p) logContact(p, b.dataset.k); return; }
  case 'pMark': { const p = peopleL().find(y => y.id === id); if (p) { logContact(p, 'talk'); closeSheet(); toast('Marked as talked today'); } return; }
  case 'pDel': { const p = peopleL().find(y => y.id === id); if (!p) return; ask2(`Remove ${p.name}?`, 'Remove', 'Keep').then(ok => { if (!ok) return; S.settings.people = peopleL().filter(y => y.id !== id); touch('settings'); closeSheet(); renderPeople(); }); return; }
  case 'gAdd': groupSheet(); return;
  case 'gEdit': groupSheet((S.settings.groups || []).find(y => y.id === id)); return;
  case 'gDel': S.settings.groups = (S.settings.groups || []).filter(y => y.id !== id); touch('settings'); closeSheet(); renderPeople(); return;
  case 'gPlan': case 'attGroup': { const g = (S.settings.groups || []).find(y => y.id === id); const d = g && nextMeet(g); if (!d) return; const k = key(d), D = day(k), s = d.getHours() * 60 + d.getMinutes(); if ((D.blocks || []).some(y => y.t === g.name && y.s === s)) { toast('Already in your plan for ' + niceDay(k)); return; } D.blocks.push({id:uid(), t:g.name, s, e:Math.min(1439, s + 60), c:g.kind === 'mosque' ? 'Ibadah' : 'Meeting'}); touch('d' + k); toast('Added to your plan for ' + niceDay(k) + ' at ' + fmtT(s), false, k); renderToday(); if (page === 'people') renderPeople(); return; }
  case 'chAdd': choreSheet(); return;
  case 'chDone': { const c = (S.settings.chores || []).find(y => y.id === id); if (!c) return; const tk = todayKey(); c.done = c.done || {}; if (c.done[tk]) delete c.done[tk]; else { c.done[tk] = true; Object.keys(c.done).forEach(k2 => { if (k2 < addDays(tk, -60)) delete c.done[k2]; }); } touch('settings'); renderPeople(); return; }
  case 'chDel': S.settings.chores = (S.settings.chores || []).filter(y => y.id !== id); touch('settings'); renderPeople(); return;
  case 'share': shareSheet(b.dataset.w); return;
  case 'shCopy': { const t = $('#shF textarea').value; navigator.clipboard && navigator.clipboard.writeText(t).then(() => toast('Copied'), () => toast('Could not copy. Select the text and copy it.')); return; }
  /* today */
  case 'attOd': { const el = $('#odue') || $('#tasklist'); if (el) el.scrollIntoView({behavior:'smooth', block:'center'}); const ob = $('#odue [data-act=odOpen]'); if (ob) ob.click(); return; }
  case 'attPerson': location.hash = '#people'; setTimeout(() => { const p = peopleL().find(y => y.id === id); if (p) personSheet(p); }, 150); return;
  case 'attCourse': STU.open = 'c:' + id; STU.ctab = 'schedule'; location.hash = '#studies'; return;
  case 'attMs': STU.open = 'm:' + id; STU.tab = 'mss'; location.hash = '#studies'; return;
  case 'attChat': location.hash = '#circles'; setTimeout(() => chatOpen(id), 150); return;
  case 'attGo': { const el = $(id); if (el) el.scrollIntoView({behavior:'smooth', block:'start'}); return; }
 }
});
function readTemp(o) { const v = {...o, pct:0, pg:0}; RD.tmp = true; closeSheet(); readerClear(); RD.b = v; readerShell(v); $('#rdSave').hidden = true; $('#rdBody').innerHTML = `<iframe src="https://archive.org/embed/${encodeURIComponent(v.ia)}" title="${esc(v.t)}" allowfullscreen allow="fullscreen"></iframe>`; $('#rdInfo').textContent = 'Reading online. Add it to your shelf to keep your place.'; }
document.addEventListener('change', e => {
 const t = e.target;
 if (t.id === 'libFile') { if (t.files && t.files.length) libUpload(t.files); t.value = ''; return; }
 if (t.dataset && t.dataset.relink) { const f = t.files && t.files[0]; if (f) { closeSheet(); libUpload([f], t.dataset.relink); } t.value = ''; return; }
 if (t.closest('#billF') && t.name === 'rep') billRepUI();
 if (t.closest('#gF') && t.name === 'rep') gRepUI();
 if (t.closest('#chF') && t.name === 'rep') { const l = $('#chF [data-rep]'); if (l) l.hidden = t.value !== 'weekly'; }
 if (t.id === 'monCur') { moneyS().cur = t.value; touch('settings'); renderMoney(); newToday(); }
 if (t.id === 'monBud') { moneyS().budget = num(t.value); touch('settings'); renderMoney(); newToday(); }
 if (t.id === 'sName') { S.settings.name = t.value.trim().slice(0, 40); touch('settings'); newToday(); }
});
document.addEventListener('submit', e => {
 const f = e.target, id = f.id; if (!['libSearchF', 'addShF', 'bkF', 'artF', 'manF', 'spForm', 'billF', 'goalF', 'goalAddF', 'pF', 'gF', 'chF', 'shF'].includes(id)) return;
 e.preventDefault(); const v = n => { const el = f.elements[n]; if (!el) return ''; if (el instanceof RadioNodeList) return el.value; return el.type === 'checkbox' ? el.checked : String(el.value || '').trim(); };
 switch (id) {
  case 'libSearchF': { const q = v('q'); if (q) { LIB.resN = 8; libSearch(q); setTimeout(() => $('#libRes').scrollIntoView({behavior:'smooth', block:'start'}), 60); } return; }
  case 'addShF': { const o = LIB.pending; if (!o) return; const nb = addBook({...o, cat:v('cat'), st:v('st'), src:o.src || (o.ia ? 'ia' : o.ol ? 'ol' : o.url ? 'link' : 'manual')}); closeSheet(); renderLibrary(); return; }
  case 'bkF': { const bk = shelfL().find(y => y.id === f.dataset.id); if (!bk) return; bk.t = v('t') || bk.t; bk.a = v('a'); bk.cat = v('cat') || bk.cat; bk.st = v('st') || bk.st; if (bk.kind === 'article') bk.url = /^https:\/\//.test(v('url')) ? v('url') : bk.url; if (bk.st === 'done') bk.pct = Math.max(bk.pct || 0, bk.kind === 'article' ? 100 : bk.pct || 0); touch('settings'); closeSheet(); toast('Saved'); renderLibrary(); return; }
  case 'artF': { const u = v('url'); if (!/^https:\/\//.test(u)) { toast('Use a full link that starts with https://'); return; } addBook({t:v('t'), a:v('a'), url:u, kind:'article', src:'link', cat:v('cat')}); closeSheet(); renderLibrary(); return; }
  case 'manF': addBook({t:v('t'), a:v('a'), cat:v('cat'), st:v('st'), src:'manual'}); closeSheet(); renderLibrary(); return;
  case 'spForm': { const a = num(v('amt')); if (!(a > 0)) { toast('Enter an amount'); $('#spAmt').focus(); return; } const tk = todayKey(), D = day(tk); D.spend = D.spend || []; D.spend.unshift({id:uid(), amt:a, cat:MON2.type === 'in' ? 'in' : MON2.cat, inc:MON2.type === 'in' || undefined, note:v('note').slice(0, 80), m:Math.round(nowMin())}); if (!D.spend[0].inc) delete D.spend[0].inc; touch('d' + tk); f.reset(); toast((MON2.type === 'in' ? 'Added ' : 'Spent ') + money(a)); renderMoney(); newToday(); return; }
  case 'billF': { const L = S.settings.bills || (S.settings.bills = []); let bl = L.find(y => y.id === f.dataset.id); const rep = v('rep') || 'month'; const o = {name:v('name'), amt:num(v('amt')), rep, day:Math.min(31, Math.max(1, +v('day') || 1)), md:(v('md') || '').slice(5), date:v('date')}; if (rep === 'once' && !o.date) { toast('Pick the due date'); return; } if (rep === 'year' && !o.md) { toast('Pick the date'); return; } if (bl) Object.assign(bl, o); else L.push({id:uid(), paid:{}, ...o}); touch('settings'); closeSheet(); renderMoney(); newToday(); return; }
  case 'goalF': { const L = S.settings.goals || (S.settings.goals = []); const g = L.find(y => y.id === f.dataset.id), o = {name:v('name'), target:num(v('target')), saved:num(v('saved'))}; if (g) Object.assign(g, o); else L.push({id:uid(), ...o}); touch('settings'); closeSheet(); renderMoney(); return; }
  case 'goalAddF': { const g = (S.settings.goals || []).find(y => y.id === f.dataset.id), a = num(v('amt')); if (!g || !(a > 0)) return; g.saved = Math.round(((+g.saved || 0) + a) * 100) / 100; if (v('sp')) { const tk = todayKey(), D = day(tk); D.spend = D.spend || []; D.spend.unshift({id:uid(), amt:a, cat:'other', note:'Saved for ' + g.name, m:Math.round(nowMin())}); touch('d' + tk); } touch('settings'); closeSheet(); toast('Added ' + money(a) + ' to ' + g.name); renderMoney(); return; }
  case 'pF': { const L = peopleL(); let p = L.find(y => y.id === f.dataset.id); const bd = v('bday'); const o = {name:v('name'), rel:v('rel'), phone:v('phone'), email:v('email'), grp:v('grp') || 'family', every:+v('every') || 0, bday:bd ? bd.slice(5) : '', note:v('note')}; if (p) Object.assign(p, o); else L.push({id:uid(), last:'', ...o}); touch('settings'); closeSheet(); toast(p ? 'Saved' : o.name + ' added'); renderPeople(); newToday(); return; }
  case 'gF': { const L = S.settings.groups || (S.settings.groups = []); const g = L.find(y => y.id === f.dataset.id), rep = v('rep') || 'week'; const o = {name:v('name'), kind:v('kind') || 'other', rep, dow:+v('dow') || 0, date:v('date'), time:v('time') || '12:00', link:/^https:\/\//.test(v('link')) ? v('link') : '', note:v('note')}; if (rep === 'once' && !o.date) { toast('Pick the date'); return; } if (g) Object.assign(g, o); else L.push({id:uid(), ...o}); touch('settings'); closeSheet(); renderPeople(); newToday(); return; }
  case 'chF': { const L = S.settings.chores || (S.settings.chores = []); L.push({id:uid(), text:v('text'), who:v('who'), rep:v('rep') || 'once', dow:+v('dow') || 0, done:{}}); touch('settings'); closeSheet(); renderPeople(); return; }
  case 'shF': shareText(v('txt'), v('to')); closeSheet(); return;
 }
});
/* (old swipe handler removed in v37: the v34 handler below checks for a text selection) */
addEventListener('resize', () => { if (RD.kind === 'pdf') { clearTimeout(RD.rz); RD.rz = setTimeout(pdfShow, 200); } });
NEWREADY = true;
/* the open page is drawn at the end of this file, once every part of the app has loaded */


/* ===================== v26: steadier rendering, audio lectures, share cards, circles, health facts ===================== */
var V26 = false;

/* ---------- health facts (each from the source named with it) ---------- */
var HF_SRC = {
 pa:['WHO fact sheet: Physical activity', 'https://www.who.int/news-room/fact-sheets/detail/physical-activity', '4 Nov 2026'],
 ht:['WHO fact sheet: Hypertension', 'https://www.who.int/news-room/fact-sheets/detail/hypertension', '25 Sep 2025'],
 ca:['WHO fact sheet: Cancer', 'https://www.who.int/news-room/fact-sheets/detail/cancer', '3 Jul 2026'],
 tb:['WHO fact sheet: Tobacco', 'https://www.who.int/news-room/fact-sheets/detail/tobacco', '26 Jun 2026'],
 dm:['WHO fact sheet: Diabetes', 'https://www.who.int/news-room/fact-sheets/detail/diabetes', '11 Nov 2026'],
 ml:['WHO fact sheet: Malaria', 'https://www.who.int/news-room/fact-sheets/detail/malaria', '9 Dec 2026'],
 hl:['WHO fact sheet: Deafness and hearing loss', 'https://www.who.int/news-room/fact-sheets/detail/deafness-and-hearing-loss', '3 Mar 2026'],
 cc:['WHO fact sheet: Cervical cancer', 'https://www.who.int/news-room/fact-sheets/detail/cervical-cancer', '10 Nov 2026'],
 hd:['WHO fact sheet: Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet', '26 Jan 2026'],
 sl:['CDC: About sleep', 'https://www.cdc.gov/sleep/about/index.html', '15 May 2024'],
 rt:['WHO fact sheet: Road traffic injuries', 'https://www.who.int/news-room/fact-sheets/detail/road-traffic-injuries', '20 Jul 2026'],
 sc:['WHO fact sheet: Sickle-cell disease', 'https://www.who.int/news-room/fact-sheets/detail/sickle-cell-disease', '6 Aug 2025']
};
var HFACTS = [
 ['pa', 'Movement', '31% of adults and 86% of adolescents worldwide do not reach the recommended level of physical activity.'],
 ['pa', 'Movement', 'People who are not active enough have a 20 to 30% higher risk of death than people who are.'],
 ['pa', 'Movement', 'WHO recommends at least 150 minutes of moderate-intensity physical activity a week for adults.'],
 ['pa', 'Movement', 'Physical inactivity is projected to cost public health systems nearly US$300 billion between 2020 and 2030.'],
 ['ht', 'Heart', 'An estimated 1.4 billion adults aged 30 to 79 had hypertension in 2024, a third of everyone in that age range.'],
 ['ht', 'Heart', 'About 600 million adults with hypertension (44%) do not know they have it.'],
 ['ht', 'Heart', 'Only about 320 million adults with hypertension (23%) have it under control.'],
 ['ht', 'Heart', 'Two-thirds of adults aged 30 to 79 with hypertension live in low- and middle-income countries.'],
 ['ca', 'Cancer', 'Cancer caused nearly 10 million deaths in 2024, close to one in every six deaths worldwide.'],
 ['ca', 'Cancer', 'About 38% of cancers can be prevented today by avoiding risk factors and using proven prevention strategies.'],
 ['ca', 'Cancer', 'Infections such as HPV and hepatitis cause about 30% of cancer cases in low- and lower-middle-income countries.'],
 ['ca', 'Cancer', 'Nearly a quarter of cancer deaths come from tobacco, alcohol, high body mass index, low fruit and vegetable intake and too little activity.'],
 ['tb', 'Tobacco', 'Tobacco kills more than 7 million people a year, including over 1.6 million non-smokers exposed to second-hand smoke.'],
 ['tb', 'Tobacco', 'Around 80% of the world\u2019s 1.2 billion tobacco users live in low- and middle-income countries.'],
 ['tb', 'Tobacco', 'WHO states that every form of tobacco use is harmful and that there is no safe level of exposure.'],
 ['dm', 'Diabetes', 'The number of people living with diabetes rose from 200 million in 1990 to 830 million in 2022.'],
 ['dm', 'Diabetes', 'More than half of people living with diabetes were not taking medication for it in 2022.'],
 ['dm', 'Diabetes', 'In 2023, diabetes and diabetic kidney disease caused about 2.4 million deaths, and high blood glucose caused about 10% of cardiovascular deaths.'],
 ['ml', 'Malaria', 'There were an estimated 287 million malaria cases and 634,000 malaria deaths worldwide in 2025.'],
 ['ml', 'Malaria', 'The WHO African Region had 94% of malaria cases and 95% of malaria deaths in 2025.'],
 ['ml', 'Malaria', 'Children under 5 accounted for about 75% of malaria deaths in the WHO African Region.'],
 ['hl', 'Hearing', 'By 2050, nearly 2.5 billion people are projected to have some degree of hearing loss.'],
 ['hl', 'Hearing', 'Over 1 billion young adults are at risk of permanent, avoidable hearing loss from unsafe listening.'],
 ['hl', 'Hearing', 'WHO estimates that investing in ear and hearing care returns nearly US$16 for every dollar over 10 years.'],
 ['cc', 'Women\u2019s health', 'Cervical cancer is caused by persistent HPV infection, and women living with HIV are six times more likely to develop it.'],
 ['cc', 'Women\u2019s health', 'Cervical cancer is the fifth most diagnosed cancer in women, with about 604,000 new cases and 280,000 deaths in 2024.'],
 ['cc', 'Women\u2019s health', 'WHO\u2019s targets: 90% of girls fully vaccinated against HPV by 15, 70% of women screened, and 90% of women with pre-cancer or cancer treated.'],
 ['hd', 'Food', 'WHO advises adults to eat less than 5 grams of salt a day, which is 2 grams of sodium.'],
 ['hd', 'Food', 'WHO advises keeping free sugars below 10% of total daily energy intake.'],
 ['hd', 'Food', 'WHO advises everyone older than 10 to eat at least 400 grams of fruit and vegetables a day.'],
 ['sl', 'Sleep', 'CDC recommends 7 or more hours of sleep for adults aged 18 to 60, and 8 to 10 hours for teenagers.'],
 ['sl', 'Sleep', 'CDC links too little sleep to a higher risk of type 2 diabetes, heart disease, high blood pressure and stroke.'],
 ['rt', 'Safety', 'About 1.16 million people die in road crashes each year, and road injuries are the leading cause of death for people aged 5 to 29.'],
 ['rt', 'Safety', '92% of road deaths happen in low- and middle-income countries, which have about 60% of the world\u2019s vehicles.'],
 ['sc', 'Blood', 'An estimated 7.74 million people were living with sickle-cell disease in 2021, and most of the 515,000 babies born with it were in sub-Saharan Africa.'],
 ['sc', 'Blood', 'WHO reports that deaths from sickle-cell disease are about 11 times higher than cause-of-death statistics suggest.']
];
function hfToday() {
 const D = day(todayKey()), doy = Math.floor((fromKey(todayKey()) - new Date(fromKey(todayKey()).getFullYear(), 0, 0)) / 864e5);
 return HFACTS[((doy * 7) + (D.hf || 0)) % HFACTS.length];
}
function hfHTML() {
 const f = hfToday(), s = HF_SRC[f[0]];
 return `<div class="hfact" style="--h:${hue(f[1])}"><div class="hft"><span class="hfl">Health fact</span><span class="hfc">${esc(f[1])}</span></div><p>${esc(f[2])}</p><div class="hfs"><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a><span>${esc(s[2])}</span></div><button class="btn sm" data-x="hfNext">Another fact</button></div>`;
}

/* ---------- audio lectures ---------- */
var AUD_DEF = [
 {id:'stories', n:'Stories of the Prophets', by:'Mufti Ismail Menk', t:'ia', src:'StoriesOfTheProphetsByMuftiIsmailMenk', series:'menk'},
 {id:'lastmsg', n:'Life of the Last Messenger', by:'Mufti Ismail Menk', t:'ia', src:'LifeOfTheLastMessenger', series:'lastmsg'},
 {id:'seerah', n:'Seerah of the Prophet', by:'Dr. Yasir Qadhi', t:'rss', src:'https://anchor.fm/s/1789206c/podcast/rss', series:'qadhi'},
 {id:'menkL', n:'Mufti Menk', by:'Latest talks', t:'rss', src:'https://rss.muslimcentral.com/mufti-menk.rss'},
 {id:'omar', n:'Omar Suleiman', by:'Latest talks', t:'rss', src:'https://rss.muslimcentral.com/omar-suleiman.rss'},
 {id:'nak', n:'Nouman Ali Khan', by:'Latest talks', t:'rss', src:'https://rss.muslimcentral.com/nouman-ali-khan.rss'},
 {id:'qadhiL', n:'Yasir Qadhi', by:'Latest talks', t:'rss', src:'https://rss.muslimcentral.com/yasir-qadhi.rss'},
 {id:'jangda', n:'Abdul Nasir Jangda', by:'Tafsir and talks', t:'rss', src:'https://rss.muslimcentral.com/abdul-nasir-jangda.rss'}
];
var AU = {src:'cont', eps:{}, busy:{}, err:{}, cur:null, list:[], speed:1, sleep:0, sleepT:null, acc:0, lastT:0, n:12};
function audSources() { return [...AUD_DEF, ...((S.settings.audio || []).filter(a => a && a.id && a.src))]; }
var auPos = (() => { try { return JSON.parse(localStorage.getItem('aupos')) || {}; } catch (e) { return {}; } })();
function auSavePos() { try { const k = Object.keys(auPos); if (k.length > 400) k.slice(0, k.length - 400).forEach(x => delete auPos[x]); localStorage.setItem('aupos', JSON.stringify(auPos)); } catch (e) {} }
function auDone() { return S.settings.audone || (S.settings.audone = []); }
var isDone = url => auDone().includes(url);
function markDone(url, v) { const L = auDone(); const i = L.indexOf(url); if (v && i < 0) { L.push(url); if (L.length > 500) L.splice(0, L.length - 500); } if (!v && i > -1) L.splice(i, 1); touch('settings'); }
var natural = (a, b) => a.localeCompare(b, undefined, {numeric:true, sensitivity:'base'});
function cleanTitle(name) { return String(name).replace(/\.(mp3|m4a|ogg)$/i, '').replace(/^\s*\d+\s*[-_.)]\s*/, '').replace(/\s*-\s*Mufti (Ismail )?Menk\s*\d*$/i, '').replace(/_/g, ' ').trim(); }
function secs(v) { if (v == null || v === '') return 0; if (typeof v === 'number') return v; const p = String(v).split(':').map(Number); if (p.some(isNaN)) return parseFloat(v) || 0; return p.reduce((a, x) => a * 60 + x, 0); }
var fmtS = s => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
async function auLoad(src, force) {
 const ck = 'au:' + src.id + ':' + todayKey();
 if (!force) { const c = cget(ck); if (c && c.length) { AU.eps[src.id] = c; return c; } }
 if (AU.busy[src.id]) return AU.eps[src.id] || [];
 AU.busy[src.id] = true; AU.err[src.id] = '';
 let eps = [];
 try {
  if (src.t === 'ia') {
   const j = await getJSON('https://archive.org/metadata/' + encodeURIComponent(src.src));
   const files = (j && j.files) || [], mp3 = files.filter(f => /\.mp3$/i.test(f.name || ''));
   const orig = mp3.filter(f => f.source === 'original'), use = (orig.length ? orig : mp3).sort((a, b) => natural(a.name, b.name));
   eps = use.map((f, i) => ({u:'https://archive.org/download/' + encodeURIComponent(src.src) + '/' + f.name.split('/').map(encodeURIComponent).join('/'), t:f.title || cleanTitle(f.name), d:secs(f.length), n:i + 1, s:src.id}));
  } else {
   let items = null;
   try {
    const r = await fetch(src.src, {cache:'no-cache'}); if (!r.ok) throw 0;
    const x = new DOMParser().parseFromString(await r.text(), 'text/xml');
    items = [...x.querySelectorAll('item')].map(it => { const en = it.querySelector('enclosure'), du = it.getElementsByTagName('itunes:duration')[0]; return {t:(it.querySelector('title') || {}).textContent || '', u:en ? en.getAttribute('url') : '', d:secs(du && du.textContent), date:(it.querySelector('pubDate') || {}).textContent || ''}; }).filter(i => i.u);
    if (!items.length) throw 0;
   } catch (e) {
    const j = await getJSON('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(src.src));
    if (!j || j.status !== 'ok') throw new Error('feed');
    items = (j.items || []).map(i => ({t:i.title || '', u:(i.enclosure && i.enclosure.link) || '', d:secs(i.enclosure && i.enclosure.duration), date:i.pubDate || ''})).filter(i => i.u);
   }
   const tmp = document.createElement('textarea');
   items.forEach(i => { tmp.innerHTML = i.t; i.t = tmp.value.trim(); i.s = src.id; i.ts = Date.parse(String(i.date).replace(' ', 'T')) || 0; });
   if (src.series) { items.sort((a, b) => a.ts - b.ts); items.forEach((i, k) => { const m = i.t.match(/(?:Part|Episode|Ep\.?)\s*(\d+)/i); i.n = m ? +m[1] : k + 1; }); }
   else items.sort((a, b) => b.ts - a.ts);
   eps = items;
  }
  if (eps.length) cset(ck, eps);
 } catch (e) { AU.err[src.id] = 'Could not load this right now. Check your connection.'; }
 AU.busy[src.id] = false; AU.eps[src.id] = eps;
 return eps;
}
function serProg(sid) { const d = S.settings.series || {}; return d[sid] || 0; }
function epRow(e, src, i) {
 const p = auPos[e.u] || 0, dn = isDone(e.u), pct = dn ? 100 : e.d ? Math.min(100, Math.round(100 * p / e.d)) : 0, on = AU.cur && AU.cur.u === e.u;
 return `<div class="aep ${on ? 'on' : ''} ${dn ? 'dn' : ''}"><button class="aplay" data-x="auPlay" data-s="${esc(e.s)}" data-i="${i}" aria-label="${on && !auEl().paused ? 'Pause' : 'Play'} ${esc(e.t)}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" class="tr"/><circle cx="18" cy="18" r="16" class="fg" stroke-dasharray="${(pct / 100 * 100.5).toFixed(1)} 100.5"/>${on && !auEl().paused ? '<path d="M14 12v12M22 12v12" class="ic"/>' : '<path d="M15 12l9 6-9 6z" class="ic f"/>'}</svg></button><div class="aet"><b>${src && src.series && e.n ? '<em>' + e.n + '</em>' : ''}${esc(e.t)}</b><span>${[src && !src.series && AU.src === 'cont' ? src.n : '', e.d ? fmtS(e.d) : '', p > 5 && !dn ? fmtS(Math.max(0, (e.d || 0) - p)) + ' left' : '', dn ? 'Listened' : '', e.ts && !src.series ? niceDay(key(new Date(e.ts))) : ''].filter(Boolean).join(' · ')}</span></div><button class="ic xs" data-x="auMark" data-u="${esc(e.u)}" aria-label="${dn ? 'Mark as not listened' : 'Mark as listened'}" title="${dn ? 'Listened' : 'Mark as listened'}">${dn ? '&#10003;' : '&#9675;'}</button></div>`;
}
async function renderListen() {
 const el = $('#auList'); if (!el || !V26) return;
 const srcs = audSources();
 $('#auChips').innerHTML = [['cont', 'Continue']].concat(srcs.map(s => [s.id, s.n])).map(c => `<button data-x="auSrc" data-s="${esc(c[0])}" class="${AU.src === c[0] ? 'on' : ''}">${esc(c[1])}</button>`).join('');
 const sv = $('#auSeries');
 if (AU.src === 'cont') {
  sv.innerHTML = ''; sv.hidden = true;
  const all = []; Object.keys(AU.eps).forEach(k => (AU.eps[k] || []).forEach(e => all.push(e)));
  const cont = all.filter(e => (auPos[e.u] || 0) > 10 && !isDone(e.u)).sort((a, b) => (auPos[b.u + '#t'] || 0) - (auPos[a.u + '#t'] || 0));
  const series = srcs.filter(s => s.series);
  const nx = series.map(s => { const eps = AU.eps[s.id] || [], n = serProg(s.series) + 1, e = eps.find(x => x.n === n) || (eps.length && !s.t.includes('rss') ? eps[n - 1] : null); return e ? [s, e] : null; }).filter(Boolean);
  AU.list = [...cont.slice(0, 6), ...nx.map(x => x[1]).filter(e => !cont.includes(e))];
  el.innerHTML = (AU.list.length ? AU.list.map((e, i) => epRow(e, srcs.find(s => s.id === e.s), i)).join('') : '<p class="empty">Pick a series above to start listening. Your place in each lecture is kept here.</p>') + `<p class="note" style="margin:8px 0 0">Today\u2019s episode of each series and anything you have started show here. Dagbani lectures are in Watch above.</p>`;
  for (const s of series) if (!AU.eps[s.id] && !AU.busy[s.id]) { auLoad(s).then(() => { if (AU.src === 'cont') renderListen(); }); }
  return;
 }
 const src = srcs.find(s => s.id === AU.src); if (!src) { AU.src = 'cont'; return renderListen(); }
 const eps = AU.eps[src.id];
 if (!eps && !AU.busy[src.id]) { el.innerHTML = '<p class="loading">Loading episodes</p>'; await auLoad(src); if (AU.src === src.id) renderListen(); return; }
 if (!eps) { el.innerHTML = '<p class="loading">Loading episodes</p>'; return; }
 if (src.series) {
  const n = serProg(src.series), tot = eps.length || 0;
  sv.hidden = false;
  sv.innerHTML = `<div class="aser" style="--h:${hue(src.n)}"><div><b>${esc(src.n)}</b><span>${esc(src.by)}${tot ? ', ' + tot + ' episodes' : ''}</span></div><div class="fbar"><i style="width:${tot ? Math.min(100, Math.round(100 * n / tot)) : 0}%"></i></div><small>${n} of ${tot || '?'} done${n < tot ? ' · today: episode ' + (n + 1) : ' · complete, masha Allah'}</small><div class="row">${n < tot ? `<button class="btn sm p" data-x="auNext" data-s="${esc(src.id)}">Play episode ${n + 1}</button>` : `<button class="btn sm" data-act="serReset" data-id="${esc(src.series)}">Start again</button>`}${n ? `<button class="linkb" data-act="serBack" data-id="${esc(src.series)}">Back one</button>` : ''}</div></div>`;
 } else { sv.hidden = true; sv.innerHTML = ''; }
 AU.list = eps;
 const lim = AU.n;
 el.innerHTML = AU.err[src.id] && !eps.length ? `<p class="err">${esc(AU.err[src.id])}</p><button class="btn sm" data-x="auRetry">Try again</button>` : eps.length ? eps.slice(0, lim).map((e, i) => epRow(e, src, i)).join('') + (eps.length > lim ? `<button class="btn sm" data-x="auMore" style="margin-top:8px">Show more (${eps.length - lim})</button>` : '') + (src.series && src.t === 'rss' && eps.length < 20 ? '<p class="note" style="margin:8px 0 0">Only the newest episodes of this feed could be loaded here. Earlier parts open on YouTube from the old series buttons.</p>' : '') : '<p class="empty">No episodes found.</p>';
}
function auEl() { let a = $('#auEl'); if (!a) { a = document.createElement('audio'); a.id = 'auEl'; a.preload = 'metadata'; document.body.appendChild(a); auWire(a); } return a; }
function auWire(a) {
 a.addEventListener('timeupdate', () => {
  if (!AU.cur) return; const t = a.currentTime;
  if (t > 3) { auPos[AU.cur.u] = t; auPos[AU.cur.u + '#t'] = Date.now(); }
  const dt = t - AU.lastT; AU.lastT = t; if (!a.paused && dt > 0 && dt < 3) { AU.acc += dt / (a.playbackRate || 1); if (AU.acc >= 15) auFlush(); }
  if (AU.cur.d < 1 && a.duration && isFinite(a.duration)) AU.cur.d = a.duration;
  auBarUI(true);
 });
 a.addEventListener('play', () => { auBarUI(); auMedia(); if (YTP && YTP.player && YTP.ready && YTP.player.pauseVideo) { try { YTP.player.pauseVideo(); } catch (e) {} } });
 a.addEventListener('pause', () => { auFlush(); auSavePos(); auBarUI(); if (page === 'deen') renderListen(); });
 a.addEventListener('ended', () => { const e = AU.cur; if (!e) return; markDone(e.u, true); delete auPos[e.u]; auSavePos(); auFlush(); serBump(e); if (AU.sleep === -1) { AU.sleep = 0; auBarUI(); return; } const nx = auNextEp(e); if (nx) auPlay(nx); else auBarUI(); });
 a.addEventListener('error', () => { if (AU.cur) toast('This lecture could not play. The source may be offline.'); auBarUI(); });
}
function auFlush() { if (AU.acc < 1) return; const tk = todayKey(), D = day(tk), s = Math.round(AU.acc); D.watch = (D.watch || 0) + s; D.listen = (D.listen || 0) + s; const src = audSources().find(x => x.id === (AU.cur || {}).s); if (src) { D.wsrc = D.wsrc || {}; D.wsrc[src.n] = (D.wsrc[src.n] || 0) + s; } AU.acc = 0; touch('d' + tk); }
function serBump(e) { const src = audSources().find(s => s.id === e.s); if (!src || !src.series || !e.n) return; const d = S.settings.series || (S.settings.series = {}); if ((d[src.series] || 0) + 1 === e.n) { d[src.series] = e.n; touch('settings'); toast('Episode ' + e.n + ' of ' + src.n + ' done'); } }
function auNextEp(e) { const eps = AU.eps[e.s] || [], src = audSources().find(s => s.id === e.s); if (!src) return null; const i = eps.indexOf(eps.find(x => x.u === e.u)); if (i < 0) return null; return src.series ? eps[i + 1] || null : null; }
function auPlay(e, keepPaused) {
 if (!e || !/^https:\/\//.test(e.u)) return;
 const a = auEl();
 if (AU.cur && AU.cur.u === e.u) { if (a.paused) a.play().catch(() => toast('Tap play to start')); else a.pause(); return; }
 auFlush(); if (AU.cur) auSavePos();
 AU.cur = e; AU.lastT = 0; a.src = e.u; a.playbackRate = AU.speed;
 const st = auPos[e.u] || 0;
 const go = () => { if (st > 5 && (!a.duration || st < a.duration - 5)) { try { a.currentTime = st; } catch (x) {} } };
 a.addEventListener('loadedmetadata', go, {once:true});
 if (!keepPaused) a.play().catch(() => toast('Tap play to start'));
 document.body.classList.add('au'); auBarUI(); auMedia();
 if (page === 'deen') renderListen();
}
function auPause() { const a = $('#auEl'); if (a && !a.paused) a.pause(); }
function auBarUI(light) {
 let b = $('#auBar'); const e = AU.cur;
 if (!e) { if (b) b.hidden = true; document.body.classList.remove('au'); return; }
 const a = auEl(), src = audSources().find(s => s.id === e.s) || {n:'', by:''};
 const dur = (a.duration && isFinite(a.duration)) ? a.duration : e.d || 0, t = a.currentTime || 0, pct = dur ? Math.min(100, 100 * t / dur) : 0;
 if (!b) { b = document.createElement('div'); b.id = 'auBar'; b.className = 'aubar'; document.body.appendChild(b); }
 if (light && b.dataset.u === e.u && !b.hidden) { const i = b.querySelector('.abp i'); if (i) i.style.width = pct.toFixed(1) + '%'; const tm = b.querySelector('.abtm'); if (tm) tm.textContent = fmtS(t) + (dur ? ' / ' + fmtS(dur) : ''); const fu = $('#auFull'); if (fu) auFullUI(); return; }
 b.hidden = false; b.dataset.u = e.u;
 b.innerHTML = `<div class="abp"><i style="width:${pct.toFixed(1)}%"></i></div><button class="abart" data-x="auOpen" aria-label="Open the player" style="--h:${hue(src.n)}">${esc(initials(src.n))}</button><button class="abt" data-x="auOpen"><b>${esc(e.t)}</b><span><span class="abtm">${fmtS(t)}${dur ? ' / ' + fmtS(dur) : ''}</span> · ${esc(src.n)}</span></button><button class="ic" data-x="auSkip" data-v="-15" aria-label="Back 15 seconds">-15</button><button class="abpp" data-x="auToggle" aria-label="${a.paused ? 'Play' : 'Pause'}">${a.paused ? '<svg viewBox="0 0 24 24"><path d="M8 5l12 7-12 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'}</button><button class="ic" data-x="auSkip" data-v="30" aria-label="Forward 30 seconds">+30</button><button class="ic xs" data-x="auStop" aria-label="Stop and close the player">&times;</button>`;
 if ($('#auFull')) auFullUI();
}
function auFullUI() {
 const f = $('#auFull'), e = AU.cur; if (!f || !e) return;
 const a = auEl(), src = audSources().find(s => s.id === e.s) || {n:'', by:''}, dur = (a.duration && isFinite(a.duration)) ? a.duration : e.d || 0;
 const rng = f.querySelector('#auSeek'); if (rng && document.activeElement !== rng) { rng.max = Math.max(1, Math.round(dur)); rng.value = Math.round(a.currentTime || 0); }
 const t1 = f.querySelector('#auT1'), t2 = f.querySelector('#auT2'); if (t1) t1.textContent = fmtS(a.currentTime); if (t2) t2.textContent = '-' + fmtS(Math.max(0, dur - (a.currentTime || 0)));
 const pp = f.querySelector('#auPP'); if (pp) pp.innerHTML = a.paused ? '<svg viewBox="0 0 24 24"><path d="M8 5l12 7-12 7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
}
function auOpen() {
 const e = AU.cur; if (!e) return;
 const src = audSources().find(s => s.id === e.s) || {n:'', by:''}, nx = auNextEp(e);
 const m = sheet('Now playing', `<div id="auFull" class="aufull"><div class="aucov" style="--h:${hue(src.n)}"><span>${esc(src.n)}</span><small>${esc(src.by)}</small></div><b class="aut">${esc(e.t)}</b><input type="range" id="auSeek" min="0" max="1" value="0" aria-label="Seek"><div class="autm"><span id="auT1">0:00</span><span id="auT2"></span></div><div class="auctl"><button class="ic" data-x="auSkip" data-v="-15" aria-label="Back 15 seconds">-15</button><button class="abpp big" id="auPP" data-x="auToggle" aria-label="Play or pause"></button><button class="ic" data-x="auSkip" data-v="30" aria-label="Forward 30 seconds">+30</button></div><p class="xl">Speed</p><div class="rchips">${[0.8, 1, 1.25, 1.5, 2].map(v => `<label><input type="radio" name="auspd" value="${v}" ${AU.speed === v ? 'checked' : ''}><span>${v}x</span></label>`).join('')}</div><p class="xl">Sleep timer</p><div class="rchips">${[[0, 'Off'], [15, '15 min'], [30, '30 min'], [60, '1 hour'], [-1, 'End of lecture']].map(v => `<label><input type="radio" name="ausleep" value="${v[0]}" ${AU.sleep === v[0] ? 'checked' : ''}><span>${v[1]}</span></label>`).join('')}</div>${nx ? `<p class="xl">Up next</p><button class="btn sm wide" data-x="auPlayU" data-u="${esc(nx.u)}">${esc(clip(nx.t, 60))}</button>` : ''}<div class="row" style="justify-content:space-between;margin-top:8px"><button class="linkb" data-x="auMark" data-u="${esc(e.u)}">${isDone(e.u) ? 'Mark as not listened' : 'Mark as listened'}</button><button class="linkb" data-x="auStop">Stop</button></div></div>`, 'ausheet');
 auFullUI();
}
function auMedia() {
 if (!('mediaSession' in navigator) || !AU.cur) return;
 const src = audSources().find(s => s.id === AU.cur.s) || {n:'', by:''};
 try {
  navigator.mediaSession.metadata = new MediaMetadata({title:AU.cur.t, artist:src.n, album:src.by || 'Lectures'});
  navigator.mediaSession.setActionHandler('play', () => auEl().play());
  navigator.mediaSession.setActionHandler('pause', () => auEl().pause());
  navigator.mediaSession.setActionHandler('seekbackward', () => auSkip(-15));
  navigator.mediaSession.setActionHandler('seekforward', () => auSkip(30));
  navigator.mediaSession.setActionHandler('nexttrack', auNextEp(AU.cur) ? () => auPlay(auNextEp(AU.cur)) : null);
 } catch (e) {}
}
function auSkip(v) { const a = auEl(); if (!AU.cur) return; try { a.currentTime = Math.max(0, Math.min((a.duration || 1e9) - 1, a.currentTime + v)); } catch (e) {} auBarUI(true); }
function auSleepSet(v) {
 AU.sleep = v; clearTimeout(AU.sleepT);
 if (v > 0) { AU.sleepT = setTimeout(() => { auPause(); AU.sleep = 0; toast('Sleep timer: paused'); }, v * 60000); toast('Pauses in ' + v + ' minutes'); }
 else if (v === -1) toast('Pauses at the end of this lecture');
}

/* ---------- schedule card image ---------- */
var CARD = {canvas:null, which:'day'};
function planItems(k) {
 const D = S.days[k] || {}, it = [];
 (D.blocks || []).forEach(b => it.push({s:b.s, e:b.e, t:b.t, c:b.c || '', k:'b'}));
 (D.tasks || []).filter(t => t.at != null && !t.done).forEach(t => it.push({s:t.at, e:t.at + (t.dur || 30), t:t.text, k:'t'}));
 return it.sort((a, b) => a.s - b.s);
}
function wrapLines(ctx, text, maxW, maxL) {
 const words = String(text).split(/\s+/), lines = []; let cur = '';
 for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; if (lines.length === maxL) break; } else cur = t; }
 if (lines.length < maxL && cur) lines.push(cur);
 if (lines.length === maxL && words.join(' ').length > lines.join(' ').length) { let l = lines[maxL - 1]; while (ctx.measureText(l + '\u2026').width > maxW && l.length) l = l.slice(0, -1); lines[maxL - 1] = l + '\u2026'; }
 return lines;
}
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
async function drawCard(which) {
 try { await Promise.race([Promise.all([document.fonts.load('600 64px Fraunces'), document.fonts.load('700 30px Manrope'), document.fonts.load('500 30px Manrope')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
 const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
 const serif = 'Fraunces, Georgia, serif', sans = 'Manrope, Arial, sans-serif', tk = todayKey(), nm = String(S.settings.name || '').trim().split(/\s+/)[0];
 // background
 const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f3b45'); g.addColorStop(.55, '#1f6f78'); g.addColorStop(1, '#e0a052'); x.fillStyle = g; x.fillRect(0, 0, W, H);
 x.globalAlpha = .12; x.fillStyle = '#fff'; x.beginPath(); x.arc(W - 120, 150, 260, 0, 7); x.fill(); x.beginPath(); x.arc(80, H - 60, 200, 0, 7); x.fill(); x.globalAlpha = 1;
 // hills and baobab silhouette at the bottom
 x.fillStyle = 'rgba(10,30,35,.35)'; x.beginPath(); x.moveTo(0, H - 150); x.bezierCurveTo(260, H - 230, 520, H - 160, 760, H - 200); x.bezierCurveTo(900, H - 220, 1000, H - 190, W, H - 205); x.lineTo(W, H); x.lineTo(0, H); x.fill();
 x.fillStyle = 'rgba(10,30,35,.55)'; x.save(); x.translate(W - 230, H - 330); x.scale(1.6, 1.6); const p = new Path2D('M50 140C52 110 48 92 44 80 40 70 30 62 18 58l2-4c12 2 20 6 26 12 0-10-4-20-10-28l4-2c6 8 10 16 12 24 2-12 2-22 0-32l5-1c2 11 2 23 1 35 4-10 10-18 18-24l3 3c-7 7-12 15-15 25 8-6 18-10 32-10v4c-14 2-24 8-28 18-4 14-2 34 2 62z'); x.fill(p); [[18, 54, 10], [36, 35, 9], [55, 23, 10], [79, 37, 9], [99, 56, 10]].forEach(q => { x.beginPath(); x.arc(q[0], q[1], q[2], 0, 7); x.fill(); }); x.restore();
 // header
 x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `700 30px ${sans}`;
 x.fillText(which === 'week' ? (nm ? nm + '\u2019s week' : 'My week') : (nm ? nm + '\u2019s day' : 'My day'), 80, 120);
 x.fillStyle = '#fff'; x.font = `600 76px ${serif}`;
 const d0 = fromKey(tk);
 x.fillText(which === 'week' ? 'This week' : d0.toLocaleDateString('en-US', {weekday:'long'}), 80, 210);
 x.font = `500 34px ${sans}`; x.fillStyle = 'rgba(255,255,255,.9)';
 x.fillText(which === 'week' ? d0.toLocaleDateString('en-US', {month:'long', day:'numeric'}) + ' to ' + fromKey(addDays(tk, 6)).toLocaleDateString('en-US', {month:'long', day:'numeric'}) : d0.toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}), 80, 262);
 let y = 330;
 const panel = (h) => { x.fillStyle = 'rgba(255,255,255,.94)'; rrect(x, 60, y, W - 120, h, 34); x.fill(); };
 const COLS = {Work:'#3b6fd8', Study:'#8a4fd1', Ibadah:'#14838c', Family:'#3fb56b', Meeting:'#e0663a', Rest:'#9b6bd1', Health:'#e0533d'};
 if (which === 'week') {
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(tk, i)), rowH = 104; panel(rowH * 7 + 30); y += 24;
  days.forEach((k, i) => {
   const it = planItems(k), dd = fromKey(k);
   x.fillStyle = '#1d1b2e'; x.font = `700 30px ${sans}`; x.fillText(dd.toLocaleDateString('en-US', {weekday:'short'}), 100, y + 46);
   x.fillStyle = '#8b8a96'; x.font = `500 24px ${sans}`; x.fillText(dd.toLocaleDateString('en-US', {month:'short', day:'numeric'}), 100, y + 78);
   x.fillStyle = it.length ? '#1d1b2e' : '#8b8a96'; x.font = `600 28px ${sans}`;
   const txt = it.length ? it.slice(0, 2).map(q => fmtT(q.s) + ' ' + q.t).join('  \u00b7  ') : 'Free day';
   x.fillText(wrapLines(x, txt, W - 400, 1)[0] || '', 260, y + 52);
   if (it.length > 2) { x.fillStyle = '#1f6f78'; x.font = `700 24px ${sans}`; x.fillText('+' + (it.length - 2) + ' more', 260, y + 86); }
   if (i < 6) { x.fillStyle = '#ece8e1'; x.fillRect(100, y + rowH - 2, W - 200, 2); }
   y += rowH;
  });
 } else {
  const it = planItems(tk), show = it.slice(0, 7), rowH = 92;
  panel(Math.max(1, show.length) * rowH + 40 + (it.length > 7 ? 50 : 0)); y += 30;
  if (!show.length) { x.fillStyle = '#8b8a96'; x.font = `600 32px ${sans}`; x.fillText('Nothing planned yet. An open day.', 100, y + 50); y += rowH; }
  show.forEach((q, i) => {
   const col = q.k === 't' ? '#e0663a' : COLS[q.c] || '#1f6f78';
   x.fillStyle = col; rrect(x, 96, y + 14, 150, 52, 26); x.fill();
   x.fillStyle = '#fff'; x.font = `700 26px ${sans}`; const tl = fmtT(q.s); x.fillText(tl, 96 + (150 - x.measureText(tl).width) / 2, y + 49);
   x.fillStyle = '#1d1b2e'; x.font = `700 30px ${sans}`; x.fillText(wrapLines(x, q.t, W - 420, 1)[0] || '', 272, y + 42);
   x.fillStyle = '#8b8a96'; x.font = `500 24px ${sans}`; x.fillText(q.k === 't' ? 'Task' + (q.e > q.s ? ', ' + dur(q.e - q.s) : '') : fmtT(q.s) + ' to ' + fmtT(q.e) + (q.c ? ' \u00b7 ' + q.c : ''), 272, y + 74);
   if (i < show.length - 1) { x.fillStyle = '#ece8e1'; x.fillRect(272, y + rowH - 2, W - 372, 2); }
   y += rowH;
  });
  if (it.length > 7) { x.fillStyle = '#1f6f78'; x.font = `700 26px ${sans}`; x.fillText('and ' + (it.length - 7) + ' more', 272, y + 30); y += 50; }
  // prayers
  if (PT && PT.t) {
   y += 40; x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `700 26px ${sans}`; x.fillText('Prayer times', 80, y); y += 22;
   const cw = (W - 160 - 4 * 14) / 5;
   PRAYERS.forEach((pr, i) => { const px = 80 + i * (cw + 14); x.fillStyle = 'rgba(255,255,255,.18)'; rrect(x, px, y, cw, 92, 20); x.fill(); x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `600 22px ${sans}`; x.fillText(pr, px + 18, y + 36); x.fillStyle = '#fff'; x.font = `700 28px ${sans}`; x.fillText((ptMin(pr) != null ? fmtT(ptMin(pr)) : ''), px + 18, y + 72); });
  }
 }
 x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `600 24px ${sans}`; x.fillText('Shared from my Daily Planner', 80, H - 50);
 CARD.canvas = c; CARD.which = which;
 return c;
}
async function cardSheet(which) {
 sheet(which === 'week' ? 'Share this week' : 'Share today', '<p class="loading">Drawing your card</p>', 'cardsheet');
 const c = await drawCard(which), url = c.toDataURL('image/png');
 const box = $('#xsheet .xbd'); if (!box) return;
 const hasC = CIRC.uid && CIRC.list.length;
 box.innerHTML = `<img class="cardimg" src="${url}" alt="Your plan as a picture"><div class="row xact"><button class="btn p" data-x="cardShare">${icon('share')} Share picture</button><button class="btn" data-x="cardSave">${icon('down')} Save picture</button>${hasC ? `<button class="btn" data-x="cardCirc">Send to a group</button>` : ''}<button class="btn" data-x="cardText">Send as text</button></div><p class="note" style="margin:0">Share picture opens WhatsApp, Messages or email on your phone with the picture attached.</p>`;
}
function cardFile() { return new Promise(res => CARD.canvas.toBlob(b => res(new File([b], CARD.which === 'week' ? 'my-week.png' : 'my-day.png', {type:'image/png'})), 'image/png')); }
async function cardShare() {
 const f = await cardFile();
 if (navigator.canShare && navigator.canShare({files:[f]})) { try { await navigator.share({files:[f], title:'My plan'}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
 cardSave(f); toast('Picture saved. Attach it in WhatsApp or any chat.');
}
async function cardSave(f) { f = f || await cardFile(); const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }

/* ---------- circles: invite friends, chat and share ---------- */
var CIRC = {uid:'', name:'', list:[], unsub:null, msgs:{}, msub:{}, open:'', first:{}, joinTried:false};
var cRead = (() => { try { return JSON.parse(localStorage.getItem('circRead')) || {}; } catch (e) { return {}; } })();
function cReadSave() { try { localStorage.setItem('circRead', JSON.stringify(cRead)); } catch (e) {} }
var db = () => firebase.firestore();
function myName() { const u = fuser || {}; return String(u.displayName || S.settings.name || (u.email || '').split('@')[0] || 'Me').slice(0, 40); }
function circStop() { if (CIRC.unsub) CIRC.unsub(); Object.values(CIRC.msub).forEach(f => f()); Object.assign(CIRC, {uid:'', list:[], unsub:null, msgs:{}, msub:{}, err:''}); }
var readAt = id => { const c = CIRC.list.find(x => x.id === id), sv = c && c.seen ? +c.seen[CIRC.uid] || 0 : 0; return Math.max(cRead[id] || 0, sv); };
var unread = id => { const r = readAt(id); return (CIRC.msgs[id] || []).filter(m => m.uid !== CIRC.uid && (m.ts || 0) > r).length; };
function msgPreview(m) { if (!m) return ''; const k = {event:'Shared an event', book:'Shared a book', paper:'Shared a paper', opp:'Shared an opportunity', plan:'Shared a plan', link:'Shared a link'}; return m.kind && m.kind !== 'text' ? (k[m.kind] || 'Shared something') + ': ' + ((m.data && (m.data.t || m.data.title)) || '') : m.text || ''; }
function newCode() { const a = 'abcdefghjkmnpqrstuvwyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(10)); r.forEach(v => s += a[v % a.length]); return s; }
async function circCreate(name, desc) {
 try {
  const ref = await db().collection('circles').add({name:name.slice(0, 50), desc:(desc || '').slice(0, 200), owner:CIRC.uid, members:[CIRC.uid], names:{[CIRC.uid]:myName()}, created:Date.now(), last:Date.now()});
  toast('Group created. Invite your people.'); closeSheet(); setTimeout(() => chatOpen(ref.id), 300); setTimeout(() => inviteSheet(ref.id), 700);
 } catch (e) { toast(e.code === 'permission-denied' ? 'Update the database rules first (README, step 8).' : 'Could not create the group. Check your connection.'); }
}
/* chat screen */
function linkify(s) { return esc(s).replace(/https:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u.length > 50 ? u.slice(0, 48) + '\u2026' : u}</a>`).replace(/\n/g, '<br>'); }
function pickSheet(kind) {
 let rows = [], title = '';
 const tk = todayKey();
 if (kind === 'event') { title = 'Share an event'; for (let i = 0; i < 14; i++) { const k = addDays(tk, i); planItems(k).forEach(q => rows.push({lab:q.t, sub:niceDay(k) + ' · ' + fmtT(q.s), data:{t:q.t, date:k, s:q.s, e:q.e}})); } (S.settings.groups || []).forEach(g => { const d = nextMeet(g); if (d) { const s = d.getHours() * 60 + d.getMinutes(); rows.push({lab:g.name, sub:meetLabel(d), data:{t:g.name, date:key(d), s, e:Math.min(1439, s + 60)}}); } }); }
 if (kind === 'book') { title = 'Share a book'; rows = shelfL().map(b => ({lab:b.t, sub:b.a || shc(b.cat)[1], data:{t:b.t, a:b.a, ia:b.ia, ol:b.ol, cover:b.cover, img:b.img, url:b.url, cat:b.cat, kind:b.kind}})); }
 if (kind === 'paper') { title = 'Share a paper'; rows = (S.settings.list || []).filter(x => x.kind === 'paper').map(p => ({lab:p.title, sub:p.sub || '', data:{title:p.title, sub:p.sub || '', url:p.url}})); }
 if (kind === 'opp') { title = 'Share an opportunity'; rows = [...(S.settings.research || []).filter(r => r.type === 'application' || r.type === 'grant' || r.type === 'abstract').map(r => ({lab:r.title, sub:[r.venue, r.due ? 'due ' + niceDay(r.due) : ''].filter(Boolean).join(' · '), data:{title:r.title, sub:r.venue || '', url:r.link || '', due:r.due || ''}})), ...OPPS.conf.concat(OPPS.fund).map(o => ({lab:o[0], sub:o[1], data:{title:o[0], sub:o[1], url:o[2]}}))]; }
 CIRC.pick = rows;
 sheet(title, rows.length ? `<div class="picklist">${rows.slice(0, 80).map((r, i) => `<button data-x="pickGo" data-k="${kind}" data-i="${i}"><b>${esc(clip(r.lab, 80))}</b><small>${esc(clip(r.sub, 80))}</small></button>`).join('')}</div>` : `<p class="empty">${kind === 'event' ? 'Nothing planned in the next two weeks.' : kind === 'book' ? 'Your shelf is empty. Add books in the Library.' : kind === 'paper' ? 'No saved papers yet. Save papers in Explore.' : 'Nothing to share yet.'}</p>`);
}
function shareMenu() {
 sheet('Share in this group', `<div class="morel">${[['event', 'An event from my plan', 'Friends can add it to their plan', IC.clock], ['plan', 'My plan for today', 'Your schedule as a card', IC.task], ['book', 'A book from my shelf', 'They can add it to their shelf', IC.book], ['paper', 'A paper I saved', 'From Explore', IC.book], ['opp', 'A scholarship, call or deadline', 'From your tracker and Explore', IC.flag], ['link', 'A link', 'Any article, event page or form', IC.link]].map(o => `<button type="button" data-x="shPick" data-k="${o[0]}"><svg viewBox="0 0 24 24" class="i">${o[3]}</svg><span><b>${o[1]}</b><small>${o[2]}</small></span></button>`).join('')}</div>`);
}
/* ---------- events ---------- */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x;
 switch (x) {
  case 'hfNext': { const D = day(todayKey()); D.hf = (D.hf || 0) + 1; touch('d' + todayKey()); const el = $('.hfact'); if (el) el.outerHTML = hfHTML(); return; }
  case 'auSrc': AU.src = b.dataset.s; AU.n = 12; renderListen(); return;
  case 'auMore': AU.n += 15; renderListen(); return;
  case 'auRetry': { const s = audSources().find(y => y.id === AU.src); if (s) auLoad(s, true).then(renderListen); renderListen(); return; }
  case 'auPlay': { const e2 = AU.list[+b.dataset.i]; if (e2) auPlay(e2); return; }
  case 'auPlayU': { let f = null; Object.values(AU.eps).forEach(L => (L || []).forEach(y => { if (y.u === b.dataset.u) f = y; })); if (f) { auPlay(f); closeSheet(); } return; }
  case 'auNext': { const s = audSources().find(y => y.id === b.dataset.s); const eps = AU.eps[s.id] || [], n = serProg(s.series) + 1, e2 = eps.find(y => y.n === n); if (e2) auPlay(e2); else toast('Episode ' + n + ' is not in this feed. Try the YouTube buttons.'); return; }
  case 'auMark': { const u = b.dataset.u; markDone(u, !isDone(u)); if (isDone(u)) { let f = null; Object.values(AU.eps).forEach(L => (L || []).forEach(y => { if (y.u === u) f = y; })); if (f) serBump(f); } if (page === 'deen') renderListen(); if ($('#auFull')) { closeSheet(); } return; }
  case 'auToggle': { const a = auEl(); if (!AU.cur) return; if (a.paused) a.play().catch(() => {}); else a.pause(); auBarUI(); return; }
  case 'auSkip': auSkip(+b.dataset.v); return;
  case 'auOpen': auOpen(); return;
  case 'auStop': { const a = auEl(); a.pause(); auFlush(); auSavePos(); AU.cur = null; a.removeAttribute('src'); try { a.load(); } catch (e2) {} auBarUI(); closeSheet(); if (page === 'deen') renderListen(); return; }
  case 'auDel': S.settings.audio = (S.settings.audio || []).filter(y => y.id !== b.dataset.s); touch('settings'); AU.src = 'cont'; renderListen(); return;
  case 'card': cardSheet(b.dataset.w); return;
  case 'cardShare': cardShare(); return;
  case 'cardSave': cardSave().then(() => toast('Picture saved')); return;
  case 'cardText': { const w = CARD.which; closeSheet(); shareSheet(w); return; }
  case 'cardCirc': sheet('Send to a group', `<div class="picklist">${CIRC.list.map(c => `<button data-x="cardTo" data-id="${esc(c.id)}"><b>${esc(c.name)}</b><small>${(c.members || []).length} members</small></button>`).join('')}</div>`); return;
  case 'cardTo': { const id = b.dataset.id, tk = todayKey(); CIRC.open = id; sendMsg({kind:'plan', data:{date:tk, title:CARD.which === 'week' ? 'My week' : 'My plan for ' + niceDay(tk), items:planItems(tk).map(q => [q.s, q.e, q.t])}}); CIRC.open = ''; closeSheet(); toast('Sent'); return; }
  case 'circNew': sheet('New group', `<form id="circNewF" class="xform"><label class="xlab">Name<input name="name" required maxlength="50" placeholder="PhD friends, BaoHope team, family"></label><label class="xlab">About (optional)<input name="desc" maxlength="200"></label><button class="btn p wide">Create group</button><p class="note" style="margin:0">Only people you invite can see the group and its messages.</p></form>`); return;
  case 'circJoinAsk': sheet('Join with a code', `<form id="joinF" class="xform"><label class="xlab">Invite code or link<input name="code" required autocomplete="off" autocapitalize="off"></label><button class="btn p wide">Continue</button></form>`); return;
  case 'joinGo': joinGo(b.dataset.code, b.dataset.gid); return;
  case 'chatOpen': chatOpen(b.dataset.id); return;
  case 'chClose': chatClose(); return;
  case 'chInfo': circInfo(CIRC.open); return;
  case 'invOpen': inviteSheet(CIRC.open); return;
  case 'invShare': { const t = b.dataset.t; if (navigator.share) navigator.share({text:t}).catch(() => {}); else navigator.clipboard.writeText(t).then(() => toast('Invite copied'), () => {}); return; }
  case 'invCopy': navigator.clipboard && navigator.clipboard.writeText(b.dataset.t).then(() => toast('Invite copied'), () => toast('Could not copy')); return;
  case 'chPlus': shareMenu(); return;
  case 'shPick': { const k = b.dataset.k; if (k === 'plan') { const tk = todayKey(); sendMsg({kind:'plan', data:{date:tk, title:'My plan for ' + niceDay(tk), items:planItems(tk).map(q => [q.s, q.e, q.t])}}); closeSheet(); return; } if (k === 'link') { sheet('Share a link', `<form id="lnkF" class="xform"><label class="xlab">Link<input name="url" type="url" required placeholder="https://"></label><label class="xlab">Title<input name="t" required maxlength="140"></label><p class="xl">What is it</p>${radios('kind', [['link', 'Link'], ['paper', 'Paper'], ['opp', 'Scholarship or call'], ['event', 'Event page']], 'link')}<button class="btn p wide">Share</button></form>`); return; } pickSheet(k); return; }
  case 'pickGo': { const r = (CIRC.pick || [])[+b.dataset.i]; if (!r) return; sendMsg({kind:b.dataset.k, data:r.data}); closeSheet(); return; }
  case 'msgDel': { const id = CIRC.open, mid = b.dataset.m; ask2('Delete this message?', 'Delete', 'Keep').then(ok => { if (ok) db().collection('circles').doc(id).collection('msgs').doc(mid).delete().catch(() => toast('Could not delete')); }); return; }
  case 'scAddEv': { const m = (CIRC.msgs[b.dataset.g || CIRC.open] || []).find(y => y.id === b.dataset.m); const d = m && m.data; if (!d) return; const k = d.date || todayKey(), D = day(k); if ((D.blocks || []).some(y => y.t === d.t && y.s === d.s)) { toast('Already in your plan'); return; } D.blocks.push({id:uid(), t:String(d.t).slice(0, 120), s:+d.s || 540, e:+d.e || (+d.s || 540) + 60, c:'Meeting'}); touch('d' + k); toast('Added to your plan for ' + niceDay(k), false, k); renderToday(); return; }
  case 'scShelf': case 'scRead': { const m = (CIRC.msgs[b.dataset.g || CIRC.open] || []).find(y => y.id === b.dataset.m); const d = m && m.data; if (!d) return; if (x === 'scShelf') { addBook({...d, src:d.ia ? 'ia' : d.ol ? 'ol' : 'manual', st:'want'}); return; } const have = shelfL().find(y => y.ia === d.ia); chatClose(); setTimeout(() => { if (have) bkRead(have); else readTemp({...d, id:'tmp', st:'want', kind:'book', cat:d.cat || 'other'}); }, 200); return; }
  case 'scSave': { const m = (CIRC.msgs[b.dataset.g || CIRC.open] || []).find(y => y.id === b.dataset.m); const d = m && m.data; if (!d) return; const L = S.settings.list || (S.settings.list = []); if (L.some(y => y.url === d.url && y.title === d.title)) { toast('Already saved'); return; } L.unshift({id:'p' + uid(), kind:'paper', title:d.title, sub:d.sub || '', img:'', url:d.url || '', done:false}); touch('settings'); toast('Saved to Explore, Saved'); return; }
  case 'scTrack': { const m = (CIRC.msgs[b.dataset.g || CIRC.open] || []).find(y => y.id === b.dataset.m); const d = m && m.data; if (!d) return; S.settings.research = [...(S.settings.research || []), {id:uid(), created:todayKey(), type:'application', status:'Idea', title:String(d.title).slice(0, 200), venue:clip(String(d.sub || ''), 120), due:d.due || '', link:/^https:\/\//.test(d.url || '') ? d.url : '', notes:'Shared in a group', log:[{s:'Idea', d:todayKey()}]}]; touch('settings'); toast('Added to your research tracker'); return; }
  case 'memRm': { const gid = b.dataset.id, u = b.dataset.u; ask2('Remove this member?', 'Remove', 'Keep').then(ok => { if (ok) db().collection('circles').doc(gid).update({members:firebase.firestore.FieldValue.arrayRemove(u)}).then(() => { closeSheet(); toast('Removed'); }, () => toast('Could not remove')); }); return; }
  case 'circLeave': { const gid = b.dataset.id; ask2('Leave this group?', 'Leave', 'Stay').then(ok => { if (!ok) return; db().collection('circles').doc(gid).update({members:firebase.firestore.FieldValue.arrayRemove(CIRC.uid)}).then(() => { closeSheet(); chatClose(); toast('You left the group'); }, () => toast('Could not leave')); }); return; }
  case 'circDel': { const gid = b.dataset.id; ask2('Delete this group for everyone? Messages will no longer be visible.', 'Delete', 'Keep').then(ok => { if (!ok) return; db().collection('circles').doc(gid).delete().then(() => { closeSheet(); chatClose(); toast('Circle deleted'); }, () => toast('Could not delete')); }); return; }
 }
}, true);
document.addEventListener('submit', e => {
 const f = e.target, id = f.id; if (!['auAdd', 'circNewF', 'joinF', 'circF', 'chF2', 'lnkF'].includes(id)) return;
 e.preventDefault(); e.stopImmediatePropagation();
 const v = n => { const el = f.elements[n]; if (!el) return ''; if (el instanceof RadioNodeList) return el.value; return String(el.value || '').trim(); };
 if (id === 'auAdd') {
  let u = v('url'); const n = v('name');
  const ia = u.match(/archive\.org\/(?:details|download)\/([^/?#]+)/);
  if (!ia && !/^https:\/\//.test(u)) { toast('Paste a podcast RSS link (https://...) or an archive.org item link'); return; }
  const o = {id:'u' + uid(), n:n || (ia ? ia[1] : 'My podcast'), by:'Added by you', t:ia ? 'ia' : 'rss', src:ia ? decodeURIComponent(ia[1]) : u};
  S.settings.audio = [...(S.settings.audio || []), o]; touch('settings'); f.reset(); AU.src = o.id; renderListen(); toast('Added. Loading episodes.'); return;
 }
 if (id === 'circNewF') { circCreate(v('name'), v('desc')); return; }
 if (id === 'joinF') { let c = v('code'); const m = c.match(/#join=([a-z0-9]+)/i); if (m) c = m[1]; joinSheet(c); return; }
 if (id === 'circF') { db().collection('circles').doc(f.dataset.id).update({name:v('name').slice(0, 50), desc:v('desc').slice(0, 200)}).then(() => { closeSheet(); toast('Saved'); }, () => toast('Could not save')); return; }
 if (id === 'chF2') { const t = $('#chIn').value.trim(); if (!t) return; sendMsg({text:t}); $('#chIn').value = ''; $('#chIn').style.height = ''; return; }
 if (id === 'lnkF') { const u = v('url'); if (!/^https:\/\//.test(u)) { toast('Use a link that starts with https://'); return; } const k = v('kind') || 'link'; sendMsg(k === 'event' ? {kind:'link', data:{title:v('t'), url:u, sub:'Event'}} : {kind:k, data:{title:v('t'), url:u}}); closeSheet(); return; }
}, true);
document.addEventListener('change', e => {
 const t = e.target;
 if (t.name === 'auspd') { AU.speed = +t.value; auEl().playbackRate = AU.speed; }
 if (t.name === 'ausleep') auSleepSet(+t.value);
});
document.addEventListener('input', e => {
 if (e.target.id === 'auSeek') { const a = auEl(); try { a.currentTime = +e.target.value; } catch (x) {} }
 if (e.target.id === 'chIn') { const t = e.target; t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; }
});
document.addEventListener('keydown', e => { if (e.target.id === 'chIn' && e.key === 'Enter' && !e.shiftKey && matchMedia('(min-width:700px)').matches) { e.preventDefault(); $('#chF2').requestSubmit(); } });
addEventListener('popstate', () => { if (!$('#chat').hidden) chatClose(true); });
function joinFromHash() { const m = location.hash.match(/^#join=([a-z0-9]+)/i); if (!m) return; CIRC.joinTried = true; history.replaceState(null, '', location.pathname + location.search + '#circles'); route(); setTimeout(() => joinSheet(m[1]), 50); }
addEventListener('hashchange', joinFromHash);
setInterval(() => { if (fuser && CIRC.uid !== fuser.uid) circStart(); if (!fuser && CIRC.uid) { circStop(); circUI(); } }, 1500);
addEventListener('pagehide', () => { auFlush(); auSavePos(); });
V26 = true;
joinFromHash();
if (page === 'deen') renderListen();
if (page === 'people') circUI();


/* ===================== v27: circles page, interactive chat, invite links, synced book files ===================== */
var V27 = false;
var REACTS = [['like', '\u{1F44D}'], ['love', '\u2764\uFE0F'], ['haha', '\u{1F602}'], ['wow', '\u{1F62E}'], ['sad', '\u{1F622}'], ['pray', '\u{1F932}']];
var CUI = {tab:'chats', q:'', fil:'all', reply:null, seenAt:0}, LPAT = 0;
function circStart() {
 if (!fuser || typeof firebase === 'undefined' || !firebase.firestore) return;
 if (CIRC.uid === fuser.uid) return;
 circStop(); CIRC.uid = fuser.uid; CIRC.name = myName();
 try {
  CIRC.unsub = db().collection('circles').where('members', 'array-contains', CIRC.uid).onSnapshot(s => {
   CIRC.list = s.docs.map(d => ({id:d.id, ...d.data()})).sort((a, b) => (b.last || b.created || 0) - (a.last || a.created || 0));
   const ids = new Set(CIRC.list.map(c => c.id));
   Object.keys(CIRC.msub).forEach(id => { if (!ids.has(id)) { CIRC.msub[id](); delete CIRC.msub[id]; delete CIRC.msgs[id]; } });
   CIRC.list.forEach(c => { if (!CIRC.msub[c.id]) circListen(c.id); });
   const emptyCache = s.metadata && s.metadata.fromCache && !s.docs.length; CIRC.err = ''; CIRC.got = emptyCache ? 0 : 1; if (!emptyCache) try { localStorage.setItem('circ.' + CIRC.uid, JSON.stringify(CIRC.list.slice(0, 80).map(c => ({...c, pin:c.pin || null})))); } catch (e) {} circUI(); circJoinCheck();
   if (CIRC.open) chatHead();
  }, e => { CIRC.err = e.code === 'permission-denied' ? 'rules' : 'net'; circUI(); });
 } catch (e) { CIRC.err = 'net'; }
}
function circListen(id, tries) {
 CIRC.first[id] = CIRC.first[id] !== false;
 tries = tries || 0;
 CIRC.msub[id] = db().collection('circles').doc(id).collection('msgs').orderBy('ts').limitToLast(100).onSnapshot({includeMetadataChanges:true}, s => {
  tries = 0;
  const prev = CIRC.msgs[id] || [], seen = new Set(prev.map(m => m.id));
  const docs = s.docs.map(d => ({id:d.id, pend:!!(d.metadata && d.metadata.hasPendingWrites), ...d.data()}));
  const keep = prev.filter(m => m.local && Date.now() - m.ts < 120000 && !docs.some(d => d.uid === m.uid && d.ts === m.ts));
  CIRC.msgs[id] = keep.length ? [...docs, ...keep].sort((x, y) => (x.ts || 0) - (y.ts || 0)) : docs;
  if (!CIRC.first[id]) { const nw = CIRC.msgs[id].filter(m => !seen.has(m.id) && m.uid !== CIRC.uid && !m.local && (m.ts || 0) > readAt(id)); if (nw.length && (CIRC.open !== id || document.hidden)) { const c = CIRC.list.find(x => x.id === id); if (typeof V34 !== 'undefined' && V34) msgAlert(c, nw[nw.length - 1]); if (CIRC.open !== id) toast(`${nw[nw.length - 1].name || 'Someone'}${c && c.dm ? '' : ' in ' + (c ? c.name : 'a group')}: ${clip(msgPreview(nw[nw.length - 1]), 60)}`); } }
  CIRC.first[id] = false;
  if (CIRC.open === id) { chatMsgs(); cRead[id] = Date.now(); cReadSave(); markSeen(); }
  circUI();
 }, () => {
  // a brand-new chat can be refused for a moment, before the server has the chat; listen again
  try { if (CIRC.msub[id]) CIRC.msub[id](); } catch (e) {}
  delete CIRC.msub[id];
  if (tries < 8 && CIRC.list.some(c => c.id === id)) setTimeout(() => { if (!CIRC.msub[id] && CIRC.list.some(c => c.id === id)) circListen(id, tries + 1); }, Math.min(15000, 600 * Math.pow(2, tries)));
 });
}
function markSeen(force) {
 const id = CIRC.open; if (!id || document.hidden) return;
 if (!force && Date.now() - CUI.seenAt < 15000) return; CUI.seenAt = Date.now();
 db().collection('circles').doc(id).update({['seen.' + CIRC.uid]:Date.now()}).catch(() => {});
}
var whenLabel = ts => { if (!ts) return ''; const d = new Date(ts), k = key(d); return k === todayKey() ? fmtT(d.getHours() * 60 + d.getMinutes()) : k === addDays(todayKey(), -1) ? 'Yesterday' : (todayKey().slice(0, 4) === k.slice(0, 4) ? d.toLocaleDateString('en-US', {month:'short', day:'numeric'}) : k); };
function circUI() {
 if (!V26) return;
 const tot = CIRC.list.reduce((n, c) => n + unread(c.id), 0);
 $$('.nav a[data-p=circles], .navmore').forEach(a => a.classList.toggle('dot', tot > 0));
 const pl = $('#circLink'); if (pl) pl.innerHTML = `<a class="circlink" href="#circles"><i>${icon('chat')}</i><span><b>Circles</b><small>${!fuser ? 'Group chats with friends. Sign in to start.' : CIRC.list.length ? CIRC.list.length + ' circle' + (CIRC.list.length > 1 ? 's' : '') + (tot ? ' · ' + tot + ' new message' + (tot > 1 ? 's' : '') : '') : 'Create a group and invite friends'}</small></span>${tot ? `<em class="ubadge">${tot}</em>` : ''}<svg viewBox="0 0 24 24" class="i chev"><path d="M9 5l7 7-7 7"/></svg></a>`;
 if (page === 'today' && CIRC.lastTot !== tot) newToday(); CIRC.lastTot = tot;
 if (page === 'circles') renderCircles();
}
function renderCircles() {
 const el = $('#circList'); if (!el || !V27) return;
 const tot = CIRC.list.reduce((n, c) => n + unread(c.id), 0);
 $('#cirSum').textContent = !fuser ? 'Group chats with your friends, family and teams.' : CIRC.list.length ? `${CIRC.list.length} group${CIRC.list.length > 1 ? 's' : ''}${tot ? ', ' + tot + ' unread' : ''}` : 'Start a group and invite your people.';
 $('#cirActs').hidden = !fuser;
 $$('#cirSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === CUI.tab));
 $('#cirChats').hidden = CUI.tab !== 'chats'; $('#cirShared').hidden = CUI.tab !== 'shared';
 if (!fuser) { el.innerHTML = `<div class="cempty"><svg viewBox="0 0 120 80" class="cill"><circle cx="40" cy="34" r="16"/><circle cx="80" cy="34" r="16"/><circle cx="60" cy="24" r="18"/><path d="M14 78a26 26 0 0 1 52 0M54 78a26 26 0 0 1 52 0M30 78a30 30 0 0 1 60 0"/></svg><b>Chat with your people</b><p>Circles are private group chats inside your planner. Share events from your plan, books, papers and scholarships with friends.</p><button class="btn p" data-x="circSignIn">Sign in with Google</button><a class="linkb" href="#settings">Use email and password instead</a></div>`; return; }
 if (CIRC.err === 'rules') { el.innerHTML = `<p class="err" style="padding:16px">Circles need the database rules from README step 8. Paste them in Firebase, Firestore, Rules, then reopen this page.</p>`; return; }
 if (CUI.tab === 'shared') { renderShared(); return; }
 const q = CUI.q.toLowerCase(), G = CIRC.list.filter(c => !c.dm), L = G.filter(c => !q || c.name.toLowerCase().includes(q));
 el.innerHTML = G.length ? (L.length ? L.map(c => { const ms = CIRC.msgs[c.id] || [], lm = ms[ms.length - 1], u = unread(c.id), who = lm ? (lm.uid === CIRC.uid ? 'You' : String(lm.name || '').split(' ')[0]) : ''; return `<button class="cirow ${u ? 'un' : ''}" data-x="chatOpen" data-id="${esc(c.id)}">${cAvatar(c)}<span class="crm"><span class="crt"><b>${esc(c.name)}</b><small>${esc(whenLabel(lm ? lm.ts : c.created))}</small></span><span class="crp"><small>${lm ? esc(who + ': ' + clip(msgPreview(lm), 70)) : esc((c.members || []).length + ' member' + ((c.members || []).length > 1 ? 's' : '') + '. Say salaam.')}</small>${u ? `<em class="ubadge">${u}</em>` : ''}</span></span></button>`; }).join('') : '<p class="empty" style="padding:16px">No group with that name.</p>') : `<div class="cempty"><svg viewBox="0 0 120 80" class="cill"><circle cx="40" cy="34" r="16"/><circle cx="80" cy="34" r="16"/><circle cx="60" cy="24" r="18"/><path d="M14 78a26 26 0 0 1 52 0M54 78a26 26 0 0 1 52 0M30 78a30 30 0 0 1 60 0"/></svg><b>No groups yet</b><p>Make one for your PhD friends, your study group, family or BaoHope, then send the invite link.</p><div class="row" style="justify-content:center;gap:8px"><button class="btn p" data-x="circNew">${icon('plus')} New group</button><button class="btn" data-x="circJoinAsk">Join with a code</button></div></div>`;
}
function cAvatar(c, cls) { const n = (c.members || []).length, t = cTitle(c); return `<span class="cav2${c.dm ? ' dmav' : ''}${cls ? ' ' + cls : ''}" style="--h:${hue(t)}"><i>${esc(initials(t))}</i>${n > 1 && !c.dm ? `<em>${n}</em>` : ''}</span>`; }
function sharedItems() { const out = []; CIRC.list.forEach(c => (CIRC.msgs[c.id] || []).forEach(m => { if (m.kind && m.kind !== 'text') out.push([c, m]); })); return out.sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0)); }
function renderShared() {
 const F = [['all', 'All'], ['event', 'Events'], ['book', 'Books'], ['paper', 'Papers'], ['opp', 'Opportunities'], ['plan', 'Plans']];
 $('#shFil').innerHTML = F.map(f => `<button data-x="shFil" data-f="${f[0]}" class="${CUI.fil === f[0] ? 'on' : ''}">${f[1]}</button>`).join('');
 const L = sharedItems().filter(([c, m]) => CUI.fil === 'all' || m.kind === CUI.fil || (CUI.fil === 'paper' && m.kind === 'link'));
 $('#shFeed').innerHTML = L.length ? L.slice(0, 60).map(([c, m]) => `<div class="shitem"><div class="shh">${cAvatar(c, 'sm')}<span><b>${esc(m.uid === CIRC.uid ? 'You' : m.name || 'Member')}</b> shared in <button class="linkb" data-x="chatOpen" data-id="${esc(c.id)}">${esc(c.name)}</button></span><small>${esc(whenLabel(m.ts))}</small></div>${shareCard(m, c.id, true)}</div>`).join('') : `<div class="cempty sm"><b>Nothing shared yet</b><p>Events, books, papers and opportunities shared in your circles collect here so they are easy to find later.</p></div>`;
}
function shareCard(m, gid, feed) {
 const d = m.data || {}, other = m.uid !== CIRC.uid || feed, g = esc(gid || CIRC.open), mid = esc(m.id);
 if (m.kind === 'event') return `<div class="scard ev"><i>${icon('clock')}</i><div><em>Event</em><b>${esc(d.t || '')}</b><span>${esc(niceDay(d.date || todayKey()))}${d.s != null ? ' · ' + fmtT(d.s) + (d.e ? ' to ' + fmtT(d.e) : '') : ''}</span></div>${other ? `<button class="btn sm" data-x="scAddEv" data-g="${g}" data-m="${mid}">Add to my plan</button>` : ''}</div>`;
 if (m.kind === 'book') return `<div class="scard bk2">${coverHTML(d, 'sm')}<div><em>Book</em><b>${esc(d.t || '')}</b><span>${esc(d.a || '')}</span></div><div class="row">${d.ia ? `<button class="btn sm" data-x="scRead" data-g="${g}" data-m="${mid}">Read</button>` : ''}${other ? `<button class="btn sm" data-x="scShelf" data-g="${g}" data-m="${mid}">Add to shelf</button>` : ''}</div></div>`;
 if (m.kind === 'paper' || m.kind === 'opp' || m.kind === 'link') return `<div class="scard ${m.kind}"><i>${icon(m.kind === 'opp' ? 'flag' : m.kind === 'paper' ? 'book' : 'link')}</i><div><em>${m.kind === 'opp' ? 'Opportunity' : m.kind === 'paper' ? 'Paper' : d.sub === 'Event' ? 'Event page' : 'Link'}</em><b>${esc(d.title || d.t || '')}</b><span>${esc([d.sub !== 'Event' ? d.sub : '', d.due ? 'Due ' + niceDay(d.due) : ''].filter(Boolean).join(' · '))}</span></div><div class="row">${/^https:\/\//.test(d.url || '') ? `<a class="btn sm" href="${esc(d.url)}" target="_blank" rel="noopener">Open</a>` : ''}${other && m.kind === 'paper' ? `<button class="btn sm" data-x="scSave" data-g="${g}" data-m="${mid}">Save</button>` : other && m.kind === 'opp' ? `<button class="btn sm" data-x="scTrack" data-g="${g}" data-m="${mid}">Track it</button>` : ''}</div></div>`;
 if (m.kind === 'plan') return `<div class="scard plan"><em>${esc(niceDay(d.date || todayKey()))}</em><b>${esc(d.title || 'Plan')}</b>${(d.items || []).slice(0, 8).map(q => `<div class="pli"><span>${fmtT(q[0])}</span>${esc(q[2])}</div>`).join('') || '<div class="pli">An open day</div>'}${(d.items || []).length > 8 ? `<small>+${d.items.length - 8} more</small>` : ''}</div>`;
 return '';
}
var findMsg = (g, mid) => (CIRC.msgs[g] || []).find(y => y.id === mid);
/* chat */
function chatHead() {
 const c = CIRC.list.find(x => x.id === CIRC.open); if (!c) return;
 const names = (c.members || []).filter(u => u !== CIRC.uid).map(u => String((c.names || {})[u] || 'Member').split(' ')[0]);
 $('#chT').textContent = cTitle(c); const inv = $('#chat .rdh [data-x=invOpen]'); if (inv) inv.hidden = !!c.dm && (c.members || []).length > 1;
 $('#chS').textContent = c.dm ? ((c.members || []).length > 1 ? 'Direct chat' : 'Invite sent. Waiting for them to join.') : names.length ? (names.slice(0, 4).join(', ') + (names.length > 4 ? ' +' + (names.length - 4) : '') + ' and you') : 'Only you so far. Invite people.';
 { const av = cAvatar(c).replace('<span class="cav2', '<span id="chAv" class="cav2'); if ($('#chAv').outerHTML !== av) $('#chAv').outerHTML = av; }
 const p = c.pin, pb = $('#chPin');
 pb.hidden = !p; if (p) pb.innerHTML = `<button class="pinb" data-x="pinGo" data-m="${esc(p.id)}"><svg viewBox="0 0 24 24" class="i"><path d="M15 3l6 6-3 1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4z"/></svg><span><b>Pinned</b><small>${esc(clip((p.name ? p.name.split(' ')[0] + ': ' : '') + p.text, 90))}</small></span></button>${c.owner === CIRC.uid || true ? `<button class="ic xs" data-x="unpin" aria-label="Unpin">&times;</button>` : ''}`;
}
function chatOpen(id) {
 const c = CIRC.list.find(x => x.id === id); if (!c) { toast('Chat not loaded yet'); return; }
 CIRC.open = id; cRead[id] = Date.now(); cReadSave(); CUI.reply = null; repBar();
 const el = $('#chat'); el.hidden = false; document.body.classList.add('reading');
 if (!history.state || !history.state.chat) history.pushState({chat:1}, '');
 chatHead(); chatMsgs(true); circUI(); markSeen(true);
}
function chatClose(fromPop) { if ($('#chat').hidden) return; if (CIRC.open) { cRead[CIRC.open] = Date.now(); cReadSave(); markSeen(true); } $('#chat').hidden = true; document.body.classList.remove('reading'); CIRC.open = ''; CUI.reply = null; if (!fromPop && history.state && history.state.chat) history.back(); circUI(); }
function chatMsgs(jump) {
 const box = $('#chMsgs'), id = CIRC.open; if (!box || !id) return;
 const ms = CIRC.msgs[id] || [], c = CIRC.list.find(x => x.id === id) || {}, seen = c.seen || {};
 const near = box.scrollHeight - box.scrollTop - box.clientHeight < 140;
 const lastMine = [...ms].reverse().find(m => m.uid === CIRC.uid);
 let last = '', parts = [];
 ms.forEach((m, i) => {
  const dk = m.ts ? key(new Date(m.ts)) : ''; if (dk && dk !== last) { parts.push(['d' + dk, `<div class="chday">${esc(dk === todayKey() ? 'Today' : dk === addDays(todayKey(), -1) ? 'Yesterday' : niceDay(dk))}</div>`]); last = dk; }
  const me = m.uid === CIRC.uid, prev = ms[i - 1], next = ms[i + 1], cont = prev && prev.uid === m.uid && (m.ts - prev.ts) < 5 * 60000 && key(new Date(prev.ts)) === dk, tail = !(next && next.uid === m.uid && (next.ts - m.ts) < 5 * 60000);
  const seenBy = me ? Object.keys(seen).filter(u => u !== CIRC.uid && seen[u] >= m.ts) : [];
  const st = me ? (m.pend ? `<svg viewBox="0 0 24 24" class="tk"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>` : seenBy.length ? `<svg viewBox="0 0 24 24" class="tk seen"><path d="M2 13l4 4 8-9M10 17l1 1 9-10"/></svg>` : `<svg viewBox="0 0 24 24" class="tk"><path d="M5 13l4 4 10-11"/></svg>`) : '';
  const rx = Object.entries(m.re || {}).filter(([k, v]) => Array.isArray(v) && v.length);
  parts.push(['m' + m.id, `<div class="msg ${me ? 'me' : ''} ${cont ? 'cont' : ''} ${tail ? 'tail' : ''}" data-mid="${esc(m.id)}">${!me && !c.dm ? (tail ? `<i class="mav" style="--h:${hue(m.name || m.uid)}">${esc(initials(m.name || '?'))}</i>` : '<i class="mav sp"></i>') : ''}<div class="mb">${!me && !cont && !c.dm ? `<b class="mn" style="--h:${hue(m.name || m.uid)}">${esc(m.name || 'Member')}</b>` : ''}${m.rep ? `<button class="mq" data-x="pinGo" data-m="${esc(m.rep.id)}"><b>${esc(m.rep.uid === CIRC.uid ? 'You' : m.rep.name || 'Member')}</b><span>${esc(clip(m.rep.t || '', 100))}</span></button>` : ''}${m.kind && m.kind !== 'text' ? shareCard(m) : ''}${m.text ? `<p>${linkify(m.text)}</p>` : ''}<small class="mt">${m.ts ? esc(fmtT(new Date(m.ts).getHours() * 60 + new Date(m.ts).getMinutes())) : ''}${st}</small><button class="mmore" data-x="msgAct" data-m="${esc(m.id)}" aria-label="Message options">&#8964;</button></div>${rx.length ? `<div class="mrx">${rx.map(([k, v]) => `<button data-x="react" data-m="${esc(m.id)}" data-r="${k}" class="${v.includes(CIRC.uid) ? 'mine' : ''}" aria-label="${esc(k)} ${v.length}">${(REACTS.find(r => r[0] === k) || ['', '\u2022'])[1]}${v.length > 1 ? `<b>${v.length}</b>` : ''}</button>`).join('')}</div>` : ''}${me && lastMine === m && seenBy.length ? `<small class="seenby">Seen by ${esc(seenBy.map(u => String((c.names || {})[u] || 'Member').split(' ')[0]).slice(0, 3).join(', '))}${seenBy.length > 3 ? ' +' + (seenBy.length - 3) : ''}</small>` : ''}</div>`]);
 });
 if (parts.length) chatPatch(box, parts); else box.innerHTML = c.dm ? `<div class="chempty">${cAvatar(c, 'big')}<b>${esc(cTitle(c))}</b><span>${(c.members || []).length > 1 ? 'Say salaam. Messages here are only between the two of you.' : 'Your invite is on its way. You can write now; they see it when they join.'}</span>${(c.members || []).length > 1 ? '' : `<button class="btn sm p" data-x="invOpen">${icon('share')} Send the invite again</button>`}</div>` : `<div class="chempty">${cAvatar(c, 'big')}<b>Welcome to ${esc(c.name || 'your group')}</b><span>Say salaam, or tap + to share an event from your plan, a book, a paper or a scholarship.</span><button class="btn sm p" data-x="invOpen">${icon('plus')} Invite people</button></div>`;
 if (jump || near) box.scrollTop = box.scrollHeight;
}
function repBar() {
 const r = CUI.reply, el = $('#chRep'); if (!el) return;
 el.hidden = !r; if (r) el.innerHTML = `<div><b>Replying to ${esc(r.uid === CIRC.uid ? 'yourself' : r.name || 'Member')}</b><span>${esc(clip(r.t, 90))}</span></div><button class="ic xs" data-x="repX" aria-label="Cancel reply">&times;</button>`;
}
function startReply(m) { CUI.reply = {id:m.id, uid:m.uid, name:m.name || '', t:m.text || msgPreview(m)}; repBar(); const i = $('#chIn'); if (i) i.focus(); }
async function sendMsg(o) {
 const id = CIRC.open; if (!id || !CIRC.uid) return;
 const m = {uid:CIRC.uid, name:myName(), kind:o.kind || 'text', ts:Date.now()};
 if (o.text) m.text = String(o.text).slice(0, 4000);
 if (o.data) m.data = JSON.parse(JSON.stringify(o.data));
 if (CUI.reply && !o.noReply) { m.rep = {id:CUI.reply.id, uid:CUI.reply.uid, name:CUI.reply.name, t:String(CUI.reply.t || '').slice(0, 200)}; CUI.reply = null; repBar(); }
 const tmp = {...m, id:'local' + m.ts, local:true, pend:true}; CIRC.msgs[id] = [...(CIRC.msgs[id] || []), tmp]; if (CIRC.open === id) chatMsgs(true);
 try { db().collection('circles').doc(id).collection('msgs').add(m).catch(() => { CIRC.msgs[id] = (CIRC.msgs[id] || []).filter(x => x !== tmp); if (CIRC.open === id) chatMsgs(); toast('Message not sent. Check your connection.'); });
  if (!CIRC.msub[id]) circListen(id); db().collection('circles').doc(id).update({last:m.ts, ['seen.' + CIRC.uid]:m.ts}).catch(() => {}); } catch (e) { toast('Message not sent'); }
}
function react(mid, r) {
 const id = CIRC.open, m = findMsg(id, mid); if (!m || m.local) return;
 const has = ((m.re || {})[r] || []).includes(CIRC.uid), FV = firebase.firestore.FieldValue;
 const up = {['re.' + r]:has ? FV.arrayRemove(CIRC.uid) : FV.arrayUnion(CIRC.uid)};
 if (!has) REACTS.forEach(([k]) => { if (k !== r && ((m.re || {})[k] || []).includes(CIRC.uid)) up['re.' + k] = FV.arrayRemove(CIRC.uid); });
 m.re = m.re || {}; Object.keys(up).forEach(k => { const kk = k.slice(3); const a = (m.re[kk] || []).filter(u => u !== CIRC.uid); if (kk === r && !has) a.push(CIRC.uid); m.re[kk] = a; }); chatMsgs();
 db().collection('circles').doc(id).collection('msgs').doc(mid).update(up).catch(e => toast(e && e.code === 'permission-denied' ? 'Reactions need the updated database rules (README step 8).' : 'Could not react'));
}
function msgActions(mid) {
 const id = CIRC.open, m = findMsg(id, mid); if (!m) return;
 const me = m.uid === CIRC.uid, txt = m.text || msgPreview(m);
 sheet('Message', `<div class="rxbar">${REACTS.map(([k, e]) => `<button data-x="react" data-m="${esc(mid)}" data-r="${k}" data-close="1" class="${((m.re || {})[k] || []).includes(CIRC.uid) ? 'mine' : ''}" aria-label="${k}">${e}</button>`).join('')}</div><p class="mprev">${esc(clip(txt, 160))}</p><div class="morel"><button type="button" data-x="msgReply" data-m="${esc(mid)}"><svg viewBox="0 0 24 24" class="i"><path d="M10 9V5l-7 7 7 7v-4c5 0 8 1 11 5-1-6-4-10-11-11z"/></svg><span><b>Reply</b></span></button>${txt ? `<button type="button" data-x="msgCopy" data-m="${esc(mid)}"><svg viewBox="0 0 24 24" class="i"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg><span><b>Copy text</b></span></button>` : ''}<button type="button" data-x="msgPin" data-m="${esc(mid)}"><svg viewBox="0 0 24 24" class="i"><path d="M15 3l6 6-3 1-4 4 1 5-2 2-4-4-5 5-1-1 5-5-4-4 2-2 5 1 4-4z"/></svg><span><b>Pin for everyone</b><small>Shows at the top of the chat</small></span></button>${me ? `<button type="button" data-x="msgDel" data-m="${esc(mid)}"><svg viewBox="0 0 24 24" class="i"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg><span><b>Delete</b></span></button>` : ''}</div>`, 'msgsheet');
}
function hiMsg(mid) { const el = $(`#chMsgs .msg[data-mid="${CSS.escape(mid)}"]`); if (!el) { toast('That message is older than what is loaded'); return; } el.scrollIntoView({block:'center', behavior:'smooth'}); el.classList.remove('hl'); void el.offsetWidth; el.classList.add('hl'); }
/* invites */
function waitFb(ms) { return new Promise(res => { const t0 = Date.now(); (function ck() { if (typeof firebase !== 'undefined' && firebase.firestore && firebase.apps && firebase.apps.length !== 0) return res(true); if (typeof firebase !== 'undefined' && firebase.firestore && !firebase.apps) return res(true); if (Date.now() - t0 > ms) return res(false); setTimeout(ck, 200); })(); }); }
async function inviteLink(gid) {
 const c = CIRC.list.find(x => x.id === gid); if (!c) return '';
 if (CIRC.inv && CIRC.inv[gid]) return CIRC.inv[gid];
 const code = newCode();
 await db().collection('invites').doc(code).set(c.dm ? {gid, by:CIRC.uid, byName:myName(), name:myName(), dm:true, at:Date.now()} : {gid, by:CIRC.uid, byName:myName(), name:c.name, at:Date.now()});
 CIRC.inv = CIRC.inv || {}; CIRC.inv[gid] = code;
 return code;
}
async function needQR() { if (!window.qrcode) await loadScript('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js'); return window.qrcode; }
async function inviteSheet(gid) {
 const c = CIRC.list.find(x => x.id === gid); if (!c) return;
 sheet('Invite to ' + c.name, '<p class="loading">Making your invite link</p>', 'invsheet');
 let code = '';
 try { code = await inviteLink(gid); } catch (e) { const b = $('#xsheet .xbd'); if (b) b.innerHTML = '<p class="err">Could not make an invite. Check your connection, or paste the database rules from README step 8.</p>'; return; }
 const url = location.origin + location.pathname + '#join=' + code;
 const msg = `${myName().split(' ')[0]} invites you to join "${c.name}" on Daily Planner.\nTap to join: ${url}`;
 const b = $('#xsheet .xbd'); if (!b) return;
 b.innerHTML = `<div class="invcard" style="--h:${hue(c.name)}">${cAvatar(c, 'big')}<b>${esc(c.name)}</b><span>Tap the link to open the app and join. People who are not signed in are asked to sign in first.</span><div class="invlink"><code>${esc(url.replace(/^https?:\/\//, ''))}</code></div><div id="invQR" class="invqr"></div><small>Or scan this code, or enter <b>${esc(code)}</b> under Join with a code.</small></div><div class="row xact"><button class="btn p" data-x="invShare" data-t="${esc(msg)}" data-u="${esc(url)}">${icon('share')} Share invite</button><a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${icon('chat')} WhatsApp</a><button class="btn" data-x="invCopy" data-t="${esc(url)}">Copy link</button></div>`;
 try { const qr = await needQR(); const q = qr(0, 'M'); q.addData(url); q.make(); const box = $('#invQR'); if (box) box.innerHTML = q.createSvgTag({cellSize:4, margin:2, scalable:true}); } catch (e) { const box = $('#invQR'); if (box) box.remove(); }
}
function circJoinCheck() {
 const code = sessionStorage.getItem('joinCode'); if (!code || !fuser) return;
 if (sessionStorage.getItem('autojoin')) { sessionStorage.removeItem('autojoin'); CIRC.joinTried = true; closeSheet(); joinAuto(code); return; }
 if (CIRC.joinTried) return; CIRC.joinTried = true; joinSheet(code);
}
async function getInvite(code) { await waitFb(8000); try { const s = await db().collection('invites').doc(code).get(); return s.exists ? s.data() : null; } catch (e) { return null; } }
async function joinSheet(code) {
 code = String(code || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
 if (!code) return;
 sessionStorage.setItem('joinCode', code);
 if (page !== 'circles') { history.replaceState(null, '', location.pathname + location.search + '#circles'); route(); }
 sheet('Invite', '<p class="loading">Opening the invite</p>', 'joinsheet');
 const inv = await getInvite(code), b = $('#xsheet .xbd'); if (!b) return;
 if (!inv) { sessionStorage.removeItem('joinCode'); b.innerHTML = '<p class="err">This invite was not found. Ask for a new link.</p>'; return; }
 if (fuser && CIRC.list.some(c => c.id === inv.gid)) { sessionStorage.removeItem('joinCode'); closeSheet(); chatOpen(inv.gid); return; }
 b.innerHTML = `<div class="invcard" style="--h:${hue(inv.name)}">${cAvatar({name:inv.name}, 'big')}<span>${inv.dm ? 'wants to chat with you on Daily Planner' : esc(inv.byName || 'A friend') + ' invited you to join'}</span><b>${esc(inv.name)}</b></div>${fuser ? `<button class="btn p wide" data-x="joinGo" data-code="${esc(code)}" data-gid="${esc(inv.gid)}">${inv.dm ? 'Start chatting' : 'Join group'}</button><small class="note" style="text-align:center">You join as ${esc(myName())}.</small>` : `<button class="btn p wide" data-x="circSignIn" data-join="1">Sign in with Google and join</button><a class="btn wide" href="#settings" data-x="close">Sign in with email instead</a><small class="note" style="text-align:center">After you sign in, it opens by itself.</small>`}`;
}
async function joinAuto(code) {
 const inv = await getInvite(code);
 if (!inv) { toast('This invite was not found. Ask for a new link.'); sessionStorage.removeItem('joinCode'); return; }
 if (CIRC.list.some(c => c.id === inv.gid)) { sessionStorage.removeItem('joinCode'); chatOpen(inv.gid); return; }
 joinGo(code, inv.gid);
}
async function joinGo(code, gid) {
 try {
  await db().collection('circles').doc(gid).update({members:firebase.firestore.FieldValue.arrayUnion(CIRC.uid), ['names.' + CIRC.uid]:myName(), joinCode:code});
  sessionStorage.removeItem('joinCode'); closeSheet(); toast('You joined');
  try { const inv = await getInvite(code); if (inv && inv.dm && inv.by && !peopleL().some(p => p.uid === inv.by)) { peopleL().push({id:uid(), name:inv.byName || 'Friend', uid:inv.by, dm:gid, grp:'friends', every:0, last:'', rel:'', phone:'', email:'', note:''}); touch('settings'); } } catch (e) {}
  db().collection('circles').doc(gid).collection('msgs').add({uid:CIRC.uid, name:myName(), kind:'text', text:'Assalamu alaikum', ts:Date.now()}).catch(() => {});
  let n = 0; (function wait() { if (CIRC.list.some(c => c.id === gid)) chatOpen(gid); else if (n++ < 20) setTimeout(wait, 250); })();
 } catch (e) { toast('Could not join. The invite may be old, or the database rules need updating.'); }
}
async function circSignIn(forJoin) {
 if (!(await waitFb(8000))) { toast('Sign-in is not set up in this app copy'); return; }
 if (forJoin) sessionStorage.setItem('autojoin', '1');
 const p = new firebase.auth.GoogleAuthProvider();
 try { const r = await gAuth(p); if (r) closeSheet(); }
 catch (x) { toast(authMsg(x)); }
}
function circInfo(id) {
 const c = CIRC.list.find(x => x.id === id); if (!c) return;
 const own = c.owner === CIRC.uid, shared = (CIRC.msgs[id] || []).filter(m => m.kind && m.kind !== 'text').length;
 sheet('Group', `<div class="invcard" style="--h:${hue(c.name)}">${cAvatar(c, 'big')}<b>${esc(c.name)}</b><span>${esc(c.desc || (c.members || []).length + ' members')}</span></div><div class="row xact" style="justify-content:center"><button type="button" class="btn p" data-x="invOpen">${icon('plus')} Invite</button></div>${own ? `<form id="circF" class="xform" data-id="${esc(id)}"><label class="xlab">Name<input name="name" value="${esc(c.name)}" maxlength="50" required></label><label class="xlab">About<input name="desc" value="${esc(c.desc || '')}" maxlength="200" placeholder="What this group is for"></label><button class="btn">Save changes</button></form>` : ''}<p class="xl">${(c.members || []).length} members</p><div class="mems">${(c.members || []).map(u => `<span><i class="mav" style="--h:${hue((c.names || {})[u] || u)}">${esc(initials((c.names || {})[u] || '?'))}</i><b>${esc((c.names || {})[u] || 'Member')}${u === CIRC.uid ? ' (you)' : ''}</b>${u === c.owner ? '<small>Owner</small>' : ''}${own && u !== CIRC.uid ? `<button type="button" class="linkb danger" data-x="memRm" data-u="${esc(u)}" data-id="${esc(id)}">Remove</button>` : ''}</span>`).join('')}</div><div class="row" style="justify-content:center;margin-top:10px">${own ? `<button type="button" class="linkb danger" data-x="circDel" data-id="${esc(id)}">Delete group</button>` : `<button type="button" class="linkb danger" data-x="circLeave" data-id="${esc(id)}">Leave group</button>`}</div>`, 'infosheet');
}

/* ---------- uploaded books sync to the account (Firestore, 1 GiB no-cost storage) ---------- */
var CLOUD = {max:25e6, cap:700e6, busy:false, tried:new Set(), kicked:0};
var bfCol = () => fuser && typeof firebase !== 'undefined' && firebase.firestore ? db().collection('users').doc(fuser.uid).collection('bookfiles') : null;
var cloudUsed = () => shelfL().reduce((n, b) => n + (b.cloud ? +b.cloud.size || 0 : 0), 0);
function b64(blob) { return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(r.error); r.readAsDataURL(blob); }); }
async function cloudPut(b, blob, quiet) {
 const c = bfCol(); if (!c || !blob) return false;
 if (blob.size > CLOUD.max) { b.cloudSkip = 'big'; touch('settings'); return false; }
 if (cloudUsed() + blob.size > CLOUD.cap) { b.cloudSkip = 'full'; touch('settings'); return false; }
 const s = await b64(blob), CH = 700000, n = Math.max(1, Math.ceil(s.length / CH));
 for (let i = 0; i < n; i++) { await c.doc(b.id + '_' + i).set({i, n, d:s.slice(i * CH, (i + 1) * CH)}); if (!quiet && n > 1) toast('Syncing "' + clip(b.t, 30) + '" ' + Math.round(100 * (i + 1) / n) + '%'); }
 b.cloud = {n, size:blob.size, type:blob.type || 'application/pdf', at:Date.now()}; delete b.cloudSkip; touch('settings');
 if (page === 'library') renderLibrary();
 return true;
}
async function cloudGet(b) {
 const c = bfCol(); if (!c || !b.cloud) return null;
 const parts = [];
 for (let i = 0; i < b.cloud.n; i++) {
  const s = await c.doc(b.id + '_' + i).get(); if (!s.exists) throw new Error('missing');
  const bin = atob(s.data().d || ''), u = new Uint8Array(bin.length); for (let j = 0; j < bin.length; j++) u[j] = bin.charCodeAt(j);
  parts.push(u); if (b.cloud.n > 1) toast('Downloading "' + clip(b.t, 30) + '" ' + Math.round(100 * (i + 1) / b.cloud.n) + '%');
 }
 return new Blob(parts, {type:b.cloud.type || 'application/pdf'});
}
function cloudDel(b) { const c = bfCol(); if (!c || !b || !b.cloud) return; for (let i = 0; i < b.cloud.n; i++) c.doc(b.id + '_' + i).delete().catch(() => {}); }
async function cloudSyncAll() {
 if (CLOUD.busy || !bfCol()) return; CLOUD.busy = true;
 try {
  for (const b of shelfL()) {
   if (b.cloud || b.cloudSkip || CLOUD.tried.has(b.id) || !OFF.has(b.id) || (b.ia && b.src !== 'file')) continue;
   CLOUD.tried.add(b.id);
   let f = null; try { f = await IDB.get(b.id); } catch (e) {}
   if (f) await cloudPut(b, f, true);
  }
 } catch (e) {}
 CLOUD.busy = false;
}
function cloudKick() { clearTimeout(CLOUD.t); CLOUD.t = setTimeout(cloudSyncAll, 1500); }
async function cloudOpen(b) {
 if (!b.cloud || !bfCol()) return false;
 $('#rdBody').innerHTML = '<p class="loading rdload">Downloading your book</p>';
 try { const f = await cloudGet(b); if (!f) return false; await IDB.put(b.id, f); OFF.add(b.id); if (RD.b !== b) return true; const ep = /epub/i.test(f.type || '') || /\.epub$/i.test((b.file && b.file.name) || ''); if (ep) openEPUB(b, f); else openPDF(b, f); return true; }
 catch (e) { $('#rdBody').innerHTML = '<div class="rdmsg"><p>Could not download this book right now. Check your connection and try again.</p></div>'; return true; }
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x;
 switch (x) {
  case 'cirTab': if (b.dataset.t === 'people') { if (page !== 'people') location.hash = '#people'; return; } CUI.tab = b.dataset.t; if (page === 'people') { location.hash = '#circles'; return; } renderCircles(); return;
  case 'shFil': CUI.fil = b.dataset.f; renderShared(); return;
  case 'cirShowShared': closeSheet(); chatClose(); location.hash = '#circles'; CUI.tab = 'shared'; setTimeout(renderCircles, 100); return;
  case 'circSignIn': circSignIn(!!b.dataset.join || !!sessionStorage.getItem('joinCode')); return;
  case 'msgAct': e.stopPropagation(); msgActions(b.dataset.m); return;
  case 'react': react(b.dataset.m, b.dataset.r); if (b.dataset.close) closeSheet(); return;
  case 'msgReply': { const m = findMsg(CIRC.open, b.dataset.m); closeSheet(); if (m) startReply(m); return; }
  case 'msgCopy': { const m = findMsg(CIRC.open, b.dataset.m); closeSheet(); if (m) navigator.clipboard && navigator.clipboard.writeText(m.text || msgPreview(m)).then(() => toast('Copied'), () => toast('Could not copy')); return; }
  case 'msgPin': { const m = findMsg(CIRC.open, b.dataset.m); closeSheet(); if (!m) return; db().collection('circles').doc(CIRC.open).update({pin:{id:m.id, name:m.name || '', text:String(m.text || msgPreview(m)).slice(0, 200)}}).then(() => toast('Pinned'), () => toast('Could not pin')); return; }
  case 'unpin': db().collection('circles').doc(CIRC.open).update({pin:null}).catch(() => {}); return;
  case 'pinGo': hiMsg(b.dataset.m); return;
  case 'repX': CUI.reply = null; repBar(); return;
 }
}, true);
/* long press, double tap and swipe on messages */
(function msgGestures() {
 let t = null, sx = 0, sy = 0, el = null, dx = 0, lastTap = 0, moved = false;
 const box = () => $('#chMsgs');
 document.addEventListener('pointerdown', e => {
  const m = e.target.closest('#chMsgs .msg'); if (!m || e.target.closest('a,button:not(.mmore)')) return;
  el = m; sx = e.clientX; sy = e.clientY; dx = 0; moved = false;
  clearTimeout(t); t = setTimeout(() => { if (!moved && el) { if (navigator.vibrate) navigator.vibrate(15); LPAT = Date.now(); msgActions(el.dataset.mid); el = null; } }, 480);
 });
 document.addEventListener('pointermove', e => {
  if (!el) return; const ddx = e.clientX - sx, ddy = e.clientY - sy;
  if (Math.abs(ddx) > 8 || Math.abs(ddy) > 8) { moved = true; clearTimeout(t); }
  if (e.pointerType !== 'mouse' && ddx > 0 && Math.abs(ddx) > Math.abs(ddy) * 1.5) { dx = Math.min(80, ddx); el.style.transform = `translateX(${dx}px)`; el.classList.toggle('swr', dx > 55); }
 });
 const end = () => { clearTimeout(t); if (el) { if (dx > 55) { const m = findMsg(CIRC.open, el.dataset.mid); if (m) startReply(m); } el.style.transform = ''; el.classList.remove('swr'); } el = null; };
 document.addEventListener('pointerup', e => {
  const m = e.target.closest('#chMsgs .msg');
  if (m && !moved && !e.target.closest('a,button')) { const now = Date.now(); if (now - lastTap < 320 && m.dataset.mid === (m._lt || '')) { react(m.dataset.mid, 'love'); lastTap = 0; } else { lastTap = now; m._lt = m.dataset.mid; } }
  end();
 });
 document.addEventListener('pointercancel', end);
 document.addEventListener('contextmenu', e => { if (e.target.closest('#chMsgs .msg') && matchMedia('(pointer:coarse)').matches) e.preventDefault(); });
})();
document.addEventListener('input', e => { if (e.target.id === 'cirQ') { CUI.q = e.target.value; renderCircles(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && CIRC.open) markSeen(true); });
setInterval(() => { if (fuser && V27 && !CLOUD.kicked) { CLOUD.kicked = 1; setTimeout(cloudSyncAll, 4000); } if (!fuser) CLOUD.kicked = 0; }, 2000);
V27 = true;
if (page === 'circles') renderCircles();
circUI();


/* ===================== v28: Studies (courses and manuscripts) ===================== */
var V28 = false, CTAB0 = null;
var ITYPES = [['class', 'Class', 210], ['reading', 'Reading', 265], ['assignment', 'Assignment', 20], ['quiz', 'Quiz', 40], ['exam', 'Exam', 0], ['presentation', 'Presentation', 300], ['project', 'Project', 160], ['activity', 'Activity', 190], ['other', 'Other', 230]];
var GRADED = ['assignment', 'quiz', 'exam', 'presentation', 'project'];
var ity = id => ITYPES.find(t => t[0] === id) || ITYPES[ITYPES.length - 1];
var MSTAGES = ['Idea', 'Outline', 'Drafting', 'Co-author review', 'Ready to submit', 'Submitted', 'Under review', 'Revise and resubmit', 'Accepted', 'Published'];
var MSECS = ['Title page', 'Abstract', 'Introduction', 'Methods', 'Results', 'Discussion', 'Conclusion', 'References', 'Tables and figures', 'Cover letter'];
var STU = {tab:'courses', open:'', ctab:'schedule', busy:false, draft:null};
var coursesL = () => Array.isArray(S.settings.courses) ? S.settings.courses : (S.settings.courses = []);
var mssL = () => Array.isArray(S.settings.mss) ? S.settings.mss : (S.settings.mss = []);
function curSem() {
 if (S.settings.sem) return S.settings.sem;
 const d = fromKey(todayKey()), m = d.getMonth(), y = d.getFullYear();
 if (m === 11 && d.getDate() >= 15) return 'Winter ' + (y + 1);
 return (m <= 3 ? 'Winter ' : m <= 7 ? 'Spring/Summer ' : 'Fall ') + y;
}
function semList() { const s = new Set(coursesL().map(c => c.sem).filter(Boolean)); s.add(curSem()); return [...s]; }
function cProg(c) { const it = c.items || []; const n = it.length, d = it.filter(i => i.done).length; return {n, d, pct:n ? Math.round(100 * d / n) : 0}; }
function cNext(c) { const tk = todayKey(); return (c.items || []).filter(i => !i.done && i.due && i.due >= tk).sort((a, b) => (a.due + (a.time || '')).localeCompare(b.due + (b.time || '')))[0]; }
function mPct(m) { const si = MSTAGES.indexOf(m.stage); if (si >= 5) return 100; const s = m.secs || []; if (!s.length) return Math.round(100 * Math.max(0, si) / 5); return Math.round(100 * s.reduce((n, x) => n + (x.st === 2 ? 1 : x.st === 1 ? .5 : 0), 0) / s.length); }
function ring(p, col, sz) { const r = 16, C = 2 * Math.PI * r; return `<svg viewBox="0 0 40 40" class="pring" style="width:${sz || 56}px;height:${sz || 56}px"><circle cx="20" cy="20" r="${r}" class="tr"/><circle cx="20" cy="20" r="${r}" class="fg" style="stroke:${col}" stroke-dasharray="${(p / 100 * C).toFixed(1)} ${C.toFixed(1)}"/><text x="20" y="20" dy=".35em" text-anchor="middle">${p}%</text></svg>`; }
var dueLab = (due, time) => { if (!due) return 'No date'; const d = daysBetween(todayKey(), due); const t = time ? ' ' + fmtT(toMin(time)) : ''; return (d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : d < 0 ? niceDay(due) : d < 7 ? fromKey(due).toLocaleDateString('en-US', {weekday:'short'}) : niceDay(due)) + t; };
function studyDue(days) {
 const tk = todayKey(), lim = addDays(tk, days), out = [];
 coursesL().filter(c => c.sem === curSem()).forEach(c => (c.items || []).forEach(i => { if (!i.done && i.due && i.due <= lim && i.due >= addDays(tk, -7)) out.push({c, i}); }));
 return out.sort((a, b) => (a.i.due + (a.i.time || '')).localeCompare(b.i.due + (b.i.time || '')));
}
/* ---------- render ---------- */
function renderStudies() {
 if (!V28 || !$('#stBody')) return;
 $$('#stSeg button').forEach(b => b.classList.toggle('on', b.dataset.t === STU.tab));
 const cs = coursesL().filter(c => c.sem === curSem()), ms = mssL();
 $('#stSem').textContent = curSem();
 const wk = studyDue(7).filter(x => x.i.due >= todayKey()).length, active = ms.filter(m => MSTAGES.indexOf(m.stage) < 8).length;
 $('#stSum').textContent = `${cs.length} course${cs.length === 1 ? '' : 's'}${cs.length ? ', ' + wk + ' due this week' : ''} · ${active} manuscript${active === 1 ? '' : 's'} in progress`;
 if (STU.open) { const [k, id] = STU.open.split(':'); if (k === 'c') { const c = coursesL().find(x => x.id === id); if (c) return courseView(c); } if (k === 'm') { const m = mssL().find(x => x.id === id); if (m) return msView(m); } STU.open = ''; }
 if (STU.tab === 'courses') coursesView(); else mssView();
}
function coursesView() {
 const sem = curSem(), cs = coursesL().filter(c => c.sem === sem);
 const all = cs.reduce((a, c) => { const p = cProg(c); a.n += p.n; a.d += p.d; return a; }, {n:0, d:0});
 const up = studyDue(14).filter(x => x.i.due >= addDays(todayKey(), -7));
 const nx = up.find(x => x.i.due >= todayKey());
 $('#stBody').innerHTML = `<div class="topics">${semList().map(s => `<button data-x="stSem" data-s="${esc(s)}" class="${s === sem ? 'on' : ''}">${esc(s)}</button>`).join('')}<button data-x="stSemNew">+ Semester</button></div>
  ${cs.length ? `<div class="ststats"><div><b>${all.n ? Math.round(100 * all.d / all.n) : 0}%</b><span>of this semester done</span></div><div><b>${up.filter(x => x.i.due >= todayKey() && x.i.due <= addDays(todayKey(), 6)).length}</b><span>due in the next 7 days</span></div><div><b>${nx ? esc(clip(nx.i.t, 26)) : 'All clear'}</b><span>${nx ? esc(nx.c.code || nx.c.title) + ' · ' + esc(dueLab(nx.i.due, nx.i.time)) : 'nothing due soon'}</span></div></div>` : ''}
  <div class="row stadd"><button class="btn p" data-x="stAi">${icon('upload')} Add a course from the syllabus</button><button class="btn" data-x="stCourseNew">${icon('plus')} Add by hand</button></div>
  ${cs.length ? `<div class="cgrid">${cs.map(c => { const p = cProg(c), n = cNext(c), h = c.hue != null ? c.hue : hue(c.code || c.title); return `<button class="ccard" data-x="stOpenC" data-id="${c.id}" style="--h:${h}"><span class="cctop"><em>${esc(c.code || 'Course')}</em>${ring(p.pct, '#fff', 48)}</span><b>${esc(c.title || c.code)}</b><small>${esc([c.instr, c.meets].filter(Boolean).join(' · ') || 'Tap to add details')}</small><span class="ccbar"><i style="width:${p.pct}%"></i></span><span class="ccfoot"><span>${p.d} of ${p.n} done</span><span>${n ? 'Next: ' + esc(clip(n.t, 30)) + ', ' + esc(dueLab(n.due, n.time)) : p.n ? 'Nothing due' : 'No items yet'}</span></span></button>`; }).join('')}</div>` : `<div class="lempty">${icon('book')}<p><b>No courses for ${esc(sem)} yet.</b> Upload a syllabus (PDF, Word or text) and the assistant builds the course with weeks, readings, assignments and due dates. Or add a course by hand.</p></div>`}
  ${up.length ? `<section class="card" style="margin-top:16px"><div class="ch"><h2>Coming up</h2><span>Next two weeks</span></div>${up.slice(0, 12).map(x => itemRow(x.i, x.c, true)).join('')}</section>` : ''}`;
}
function itemRow(i, c, showC) {
 const t = ity(i.type), late = !i.done && i.due && i.due < todayKey();
 return `<div class="sitem ${i.done ? 'done' : ''} ${late ? 'late' : ''}"><button class="chk" data-x="stItemDone" data-c="${c.id}" data-i="${i.id}" aria-label="${i.done ? 'Mark not done' : 'Mark done'}" aria-pressed="${!!i.done}"></button><button class="sit" data-x="stItemEdit" data-c="${c.id}" data-i="${i.id}"><b>${esc(i.t)}</b><span><em class="ity" style="--h:${t[2]}">${t[1]}</em>${showC ? `<em class="icrs" style="--h:${c.hue != null ? c.hue : hue(c.code || c.title)}">${esc(c.code || clip(c.title, 14))}</em>` : ''}${esc(dueLab(i.due, i.time))}${i.weight ? ' · ' + esc(String(i.weight)) + '%' : ''}</span></button>${!i.done && i.due ? `<button class="ic xs" data-x="stItemPlan" data-c="${c.id}" data-i="${i.id}" aria-label="Add to my plan" title="Add to my plan">${icon('plus')}</button>` : ''}</div>`;
}
function courseView(c) {
 const p = cProg(c), h = c.hue != null ? c.hue : hue(c.code || c.title), it = c.items || [];
 const tabs = [['schedule', 'Schedule'], ['graded', 'Assignments and exams'], ['all', 'All items'], ['materials', 'Materials and notes']];
 let body = '';
 if (STU.ctab === 'schedule') {
  const weeks = [...(c.weeks || [])].sort((a, b) => a.n - b.n), byW = {};
  it.forEach(i => { const k = i.week != null && i.week !== '' ? +i.week : 'x'; (byW[k] = byW[k] || []).push(i); });
  const wn = new Set([...weeks.map(w => w.n), ...Object.keys(byW).filter(k => k !== 'x').map(Number)]);
  const tk = todayKey();
  body = [...wn].sort((a, b) => a - b).map(n => { const w = weeks.find(x => x.n === n) || {n}, L = (byW[n] || []).sort((a, b) => (a.due || '').localeCompare(b.due || '')), dn = L.filter(i => i.done).length, now = w.start && w.start <= tk && addDays(w.start, 6) >= tk; return `<div class="wk2 ${now ? 'wnow' : ''}"><div class="swkh"><b>Week ${n}</b>${w.start ? `<span>${esc(niceDay(w.start))}</span>` : ''}${now ? '<em>This week</em>' : ''}<small>${L.length ? dn + '/' + L.length : ''}</small></div>${w.topic ? `<p class="wkt">${esc(w.topic)}</p>` : ''}${L.map(i => itemRow(i, c)).join('')}</div>`; }).join('') + (byW.x ? `<div class="wk2"><div class="swkh"><b>Other items</b></div>${byW.x.sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z')).map(i => itemRow(i, c)).join('')}</div>` : '');
  if (!body) body = '<p class="empty">No schedule yet. Add items, or rebuild the course from the syllabus.</p>';
 } else if (STU.ctab === 'graded' || STU.ctab === 'all') {
  const L = it.filter(i => STU.ctab === 'all' || GRADED.includes(i.type)).sort((a, b) => (a.due || 'z').localeCompare(b.due || 'z'));
  const wsum = L.reduce((n, i) => n + (+i.weight || 0), 0), wdone = L.filter(i => i.done).reduce((n, i) => n + (+i.weight || 0), 0);
  body = (STU.ctab === 'graded' && wsum ? `<p class="note" style="margin:0 0 6px">Weights listed add up to ${wsum}%. Done so far: ${wdone}% of the grade.</p>` : '') + (L.map(i => itemRow(i, c)).join('') || '<p class="empty">Nothing here yet.</p>');
 } else {
  body = `<div class="mats">${(c.mats || []).map((m, k) => `<div class="mat"><a href="${esc(m.u)}" target="_blank" rel="noopener">${icon('link')}<span>${esc(m.t || m.u)}</span></a><button class="ic xs" data-x="stMatDel" data-c="${c.id}" data-k="${k}" aria-label="Remove">&times;</button></div>`).join('') || '<p class="empty">Add links to Canvas, readings, slides or recordings.</p>'}</div><form id="stMatF" class="row" data-c="${c.id}" style="gap:8px;margin:8px 0 14px"><input name="u" type="url" placeholder="https://" required style="flex:2 1 160px"><input name="t" placeholder="Name" style="flex:1 1 120px"><button class="btn sm">Add link</button></form><label class="xlab">Notes<textarea id="stNotes" data-c="${c.id}" rows="6" placeholder="Office hours, grading rules, what the instructor emphasised">${esc(c.notes || '')}</textarea></label>`;
 }
 $('#stBody').innerHTML = `<button class="linkb stback" data-x="stBack">${icon('left')} All courses</button>
  <div class="chero" style="--h:${h}"><div><em>${esc(c.code || 'Course')} · ${esc(c.sem || '')}</em><b>${esc(c.title || c.code)}</b><span>${esc([c.instr, c.meets, c.room].filter(Boolean).join(' · '))}</span>${c.link ? `<a class="btn sm" href="${esc(c.link)}" target="_blank" rel="noopener">${icon('ext')} Course site</a>` : ''}</div>${ring(p.pct, '#fff', 84)}</div>
  <div class="ststats"><div><b>${p.d}/${p.n}</b><span>items done</span></div><div><b>${it.filter(i => !i.done && i.due && i.due < todayKey()).length}</b><span>past due</span></div><div><b>${(() => { const n = cNext(c); return n ? esc(dueLab(n.due, n.time)) : '—'; })()}</b><span>${(() => { const n = cNext(c); return n ? esc(clip(n.t, 30)) : 'nothing due'; })()}</span></div></div>
  <div class="topics">${tabs.map(t => `<button data-x="stCtab" data-t="${t[0]}" class="${STU.ctab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
  <section class="card">${body}<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm p" data-x="stItemNew" data-c="${c.id}">${icon('plus')} Add item</button><button class="btn sm" data-x="stCourseEdit" data-c="${c.id}">Edit course</button><button class="btn sm" data-x="stAi" data-c="${c.id}">Update from syllabus</button><button class="btn sm" data-x="stPlanWeek" data-c="${c.id}">Add this week to my plan</button></div></section>`;
}
function mssView() {
 const ms = mssL(), R = (S.settings.research || []).filter(r => r.type === 'article' && !ms.some(m => m.rid === r.id));
 $('#stBody').innerHTML = `<div class="row stadd"><button class="btn p" data-x="stMsNew">${icon('plus')} New manuscript</button>${R.length ? `<button class="btn" data-x="stMsImport">From my research pipeline (${R.length})</button>` : ''}</div>
  ${ms.length ? `<div class="mgrid">${ms.map(m => { const p = mPct(m), si = Math.max(0, MSTAGES.indexOf(m.stage)), h = hue(m.title); const done = (m.secs || []).filter(s => s.st === 2).length; return `<button class="mscard" data-x="stOpenM" data-id="${m.id}" style="--h:${h}"><span class="mctop">${ring(p, `hsl(${h} 55% 42%)`, 56)}<span><em>${esc(m.stage || 'Idea')}</em><b>${esc(m.title)}</b><small>${esc([m.journal, m.due ? 'due ' + niceDay(m.due) : ''].filter(Boolean).join(' · ') || 'Add a target journal')}</small></span></span><span class="mstep">${MSTAGES.map((s, k) => `<i class="${k < si ? 'on' : k === si ? 'cur' : ''}" title="${esc(s)}"></i>`).join('')}</span><span class="ccfoot"><span>${done} of ${(m.secs || []).length} sections done</span><span>${m.next ? 'Next: ' + esc(clip(m.next, 40)) : ''}</span></span></button>`; }).join('')}</div>` : `<div class="lempty">${icon('task')}<p><b>No manuscripts yet.</b> Track each paper from idea to publication: sections, stage, target journal, co-authors, writing sessions and the next small step.</p></div>`}`;
}
function msView(m) {
 const p = mPct(m), si = Math.max(0, MSTAGES.indexOf(m.stage)), h = hue(m.title), L = m.log || [];
 const words = L.reduce((n, x) => n + (+x.w || 0), 0), mins = L.reduce((n, x) => n + (+x.min || 0), 0);
 const ST = ['Not started', 'Drafting', 'Done'];
 $('#stBody').innerHTML = `<button class="linkb stback" data-x="stBack">${icon('left')} All manuscripts</button>
  <div class="chero" style="--h:${h}"><div><em>${esc(m.stage || 'Idea')}${m.due ? ' · due ' + esc(niceDay(m.due)) : ''}</em><b>${esc(m.title)}</b><span>${esc([m.journal, m.coauth].filter(Boolean).join(' · '))}</span>${m.link ? `<a class="btn sm" href="${esc(m.link)}" target="_blank" rel="noopener">${icon('ext')} Open draft</a>` : ''}</div>${ring(p, '#fff', 84)}</div>
  <section class="card"><div class="ch"><h2>Stage</h2><span>Tap to move</span></div><div class="stagel">${MSTAGES.map((s, k) => `<button data-x="stStage" data-m="${m.id}" data-k="${k}" class="${k < si ? 'past' : k === si ? 'on' : ''}"><i>${k < si ? icon('check') : k + 1}</i><span>${esc(s)}</span></button>`).join('')}</div></section>
  <section class="card"><div class="ch"><h2>Sections</h2><span>${(m.secs || []).filter(s => s.st === 2).length} of ${(m.secs || []).length} done</span></div>${(m.secs || []).map((s, k) => `<div class="msec st${s.st || 0}"><button class="mss" data-x="stSec" data-m="${m.id}" data-k="${k}" aria-label="${esc(s.t)}: ${ST[s.st || 0]}. Tap to change"><i></i><b>${esc(s.t)}</b><em>${ST[s.st || 0]}</em></button><button class="ic xs" data-x="stSecDel" data-m="${m.id}" data-k="${k}" aria-label="Remove section">&times;</button></div>`).join('')}<form id="stSecF" class="row" data-m="${m.id}" style="gap:8px;margin-top:8px"><input name="t" placeholder="Add a section, for example Supplementary file" required style="flex:1"><button class="btn sm">Add</button></form></section>
  <section class="card"><div class="ch"><h2>Next small step</h2></div><input id="stNext" data-m="${m.id}" value="${esc(m.next || '')}" placeholder="For example: write the first paragraph of the Methods" maxlength="160"><div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm p" data-x="stWriteBlock" data-m="${m.id}">${icon('clock')} Plan a writing hour today</button><button class="btn sm" data-x="stLog" data-m="${m.id}">Log a writing session</button></div></section>
  <section class="card"><div class="ch"><h2>Writing sessions</h2><span>${L.length ? dur(mins) + ', ' + words.toLocaleString() + ' words' : ''}</span></div>${L.length ? [...L].reverse().slice(0, 12).map(x => `<div class="mlog"><b>${esc(niceDay(x.d))}</b><span>${[x.min ? dur(+x.min) : '', x.w ? (+x.w).toLocaleString() + ' words' : '', x.note || ''].filter(Boolean).map(esc).join(' · ')}</span></div>`).join('') : '<p class="empty">Log each writing session to see your momentum.</p>'}</section>
  <section class="card"><label class="xlab">Notes<textarea id="stMNotes" data-m="${m.id}" rows="5" placeholder="Reviewer comments, co-author feedback, journal requirements">${esc(m.notes || '')}</textarea></label><div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-x="stMsEdit" data-m="${m.id}">Edit details</button><button class="linkb danger" data-x="stMsDel" data-m="${m.id}">Delete manuscript</button></div></section>`;
}
/* ---------- sheets ---------- */
function courseSheet(c) {
 const e = c || {sem:curSem()};
 sheet(c ? 'Edit course' : 'Add a course', `<form id="stCF" class="xform" data-c="${c ? c.id : ''}"><div class="row2"><label class="xlab">Code<input name="code" value="${esc(e.code || '')}" placeholder="N806" maxlength="20"></label><label class="xlab">Semester<input name="sem" value="${esc(e.sem || curSem())}" list="semL" maxlength="30"></label></div><datalist id="semL">${semList().map(s => `<option value="${esc(s)}">`).join('')}</datalist><label class="xlab">Title<input name="title" value="${esc(e.title || '')}" required maxlength="120" placeholder="Preparing Publications"></label><label class="xlab">Instructor<input name="instr" value="${esc(e.instr || '')}" maxlength="80"></label><div class="row2"><label class="xlab">Meets<input name="meets" value="${esc(e.meets || '')}" placeholder="Tue 9 to 12" maxlength="60"></label><label class="xlab">Room<input name="room" value="${esc(e.room || '')}" maxlength="60"></label></div><label class="xlab">Course site (optional)<input name="link" type="url" value="${esc(e.link || '')}" placeholder="https://"></label><button class="btn p wide">${c ? 'Save' : 'Add course'}</button>${c ? `<button type="button" class="linkb danger" data-x="stCourseDel" data-c="${c.id}" style="margin-top:6px">Delete course</button>` : ''}</form>`);
}
function itemSheet(c, i) {
 const e = i || {type:'assignment'};
 sheet(i ? 'Edit item' : 'Add an item', `<form id="stIF" class="xform" data-c="${c.id}" data-i="${i ? i.id : ''}"><label class="xlab">Title<input name="t" value="${esc(e.t || '')}" required maxlength="160"></label><p class="xl">Type</p>${radios('type', ITYPES.map(t => [t[0], t[1]]), e.type)}<div class="row2"><label class="xlab">Due date<input name="due" type="date" value="${esc(e.due || '')}"></label><label class="xlab">Time<input name="time" type="time" value="${esc(e.time || '')}"></label></div><div class="row2"><label class="xlab">Week<input name="week" type="number" min="0" max="30" value="${e.week != null ? esc(String(e.week)) : ''}"></label><label class="xlab">Weight (% of grade)<input name="weight" inputmode="decimal" value="${e.weight != null ? esc(String(e.weight)) : ''}"></label></div><label class="xlab">Notes<input name="notes" value="${esc(e.notes || '')}" maxlength="300"></label><button class="btn p wide">${i ? 'Save' : 'Add'}</button>${i ? `<button type="button" class="linkb danger" data-x="stItemDel" data-c="${c.id}" data-i="${i.id}" style="margin-top:6px">Delete item</button>` : ''}</form>`);
}
function msSheet(m) {
 const e = m || {stage:'Idea'};
 sheet(m ? 'Edit manuscript' : 'New manuscript', `<form id="stMF" class="xform" data-m="${m ? m.id : ''}"><label class="xlab">Working title<input name="title" value="${esc(e.title || '')}" required maxlength="200"></label><label class="xlab">Target journal<input name="journal" value="${esc(e.journal || '')}" maxlength="120"></label><label class="xlab">Co-authors<input name="coauth" value="${esc(e.coauth || '')}" maxlength="200" placeholder="Dr. Jiang, Dr. Veliz"></label><div class="row2"><label class="xlab">Target date<input name="due" type="date" value="${esc(e.due || '')}"></label><label class="xlab">Stage<select name="stage">${MSTAGES.map(s => `<option ${s === e.stage ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label></div><label class="xlab">Link to the draft (optional)<input name="link" type="url" value="${esc(e.link || '')}" placeholder="Google Docs, Overleaf or OneDrive link"></label><button class="btn p wide">${m ? 'Save' : 'Create'}</button></form>`);
}
/* ---------- AI: syllabus to course ---------- */
function aiSheet(cid) {
 const c = cid && coursesL().find(x => x.id === cid);
 STU.draft = null;
 sheet(c ? 'Update ' + (c.code || c.title) + ' from the syllabus' : 'Add a course from the syllabus', `<form id="stAiF" class="xform" data-c="${c ? c.id : ''}"><p class="note" style="margin:0">Upload the syllabus or course schedule (PDF, Word or text), or paste it. The assistant reads it and builds the course: weeks, topics, readings, assignments, exams, weights and due dates. You check it before it is saved.</p><label class="btn">${icon('upload')} Choose files<input type="file" id="stFiles" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" multiple hidden></label><div id="stFileL" class="note" style="margin:0"></div><label class="xlab">Or paste the text<textarea name="txt" rows="5" placeholder="Paste the syllabus or schedule here"></textarea></label><div class="row2"><label class="xlab">Semester<input name="sem" value="${esc(c ? c.sem : curSem())}" maxlength="30"></label><label class="xlab">First day of classes<input name="start" type="date" value="${esc(S.settings.semStart || '')}"></label></div><button class="btn p wide" id="stAiGo">Build my course</button><div id="stAiOut"></div></form>`, 'aisheet');
}
async function fileText(f) {
 const n = f.name.toLowerCase();
 if (/\.pdf$/.test(n) || f.type === 'application/pdf') { const lib = await needPDF(); const doc = await lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise; let t = ''; for (let p = 1; p <= Math.min(doc.numPages, 40); p++) { const pg = await doc.getPage(p), tc = await pg.getTextContent(); let lastY = null; tc.items.forEach(it => { const y = it.transform ? Math.round(it.transform[5]) : 0; t += (lastY != null && Math.abs(y - lastY) > 2 ? '\n' : ' ') + it.str; lastY = y; }); t += '\n\n'; } try { doc.destroy(); } catch (e) {} return t; }
 if (/\.docx$/.test(n)) { if (!window.mammoth) await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js'); const r = await window.mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()}); return r.value || ''; }
 return await f.text();
}
var AI_COURSE_SYS = 'You turn a university course syllabus or schedule into json for a student planner. Return only a json object, no prose. Use the exact names and titles from the text. Dates must be YYYY-MM-DD; work out the year from the semester and first day of classes the user gives. Leave a field empty when the text does not state it. Never invent assignments, readings, dates or weights that are not in the text.';
var AI_COURSE_SCHEMA = '{"course":{"code":"","title":"","instructor":"","meets":"","room":"","link":""},"weeks":[{"n":1,"start":"YYYY-MM-DD","topic":""}],"items":[{"title":"","type":"class|reading|assignment|quiz|exam|presentation|project|activity|other","due":"YYYY-MM-DD","time":"HH:MM","week":1,"weight":10,"notes":""}]}';
function jsonFrom(s) { if (!s) return null; try { return JSON.parse(s); } catch (e) {} const a = s.indexOf('{'), b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null; try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; } }
async function aiJSON(sys, user, key) {
 const base = {messages:[{role:'system', content:sys}, {role:'user', content:user}], temperature:0.1};
 const tries = [{...base, model:AI_MODELS[0], response_format:{type:'json_object'}}, {...base, model:AI_MODELS[0]}, {...base, model:AI_MODELS[1], response_format:{type:'json_object'}}];
 let last = null;
 for (let k = 0; k < tries.length; k++) {
  try { const j = await aiCall(tries[k], key); const o = jsonFrom(((j.choices || [])[0] || {}).message ? j.choices[0].message.content : ''); if (o) return o; last = new Error('The answer was not readable'); }
  catch (e) { last = e; if (e.status === 401 || e.status === 403) break; if (e.status === 429) { await new Promise(r => setTimeout(r, 15000)); } }
 }
 throw last || new Error('No answer');
}
function splitText(t, n) { const out = []; let cur = ''; t.split(/\n{2,}/).forEach(p => { if ((cur + '\n\n' + p).length > n && cur) { out.push(cur); cur = p; } else cur = cur ? cur + '\n\n' + p : p; }); if (cur) out.push(cur); return out.flatMap(x => x.length > n ? x.match(new RegExp('[\\s\\S]{1,' + n + '}', 'g')) : [x]); }
async function aiBuild(f) {
 if (STU.busy) return;
 const out = $('#stAiOut'), say = (h, cls) => { if (out) out.innerHTML = `<p class="${cls || 'loading'}">${h}</p>`; };
 const key = await aiKey();
 if (!key) { say('Add your free Groq key in Settings, AI assistant, first. The assistant uses it to read the syllabus.', 'err'); return; }
 STU.busy = true; $('#stAiGo').disabled = true;
 try {
  let text = String(f.elements.txt.value || '');
  const files = [...(($('#stFiles') || {}).files || [])];
  for (const fl of files) { say('Reading ' + esc(fl.name)); try { text += '\n\n' + await fileText(fl); } catch (e) { say('Could not read ' + esc(fl.name) + '. Try a PDF with selectable text, a Word file, or paste the text.', 'err'); STU.busy = false; $('#stAiGo').disabled = false; return; } }
  text = text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
  if (text.length < 80) { say(files.length ? 'This file has almost no readable text. It may be a scanned image: paste the text instead.' : 'Add the syllabus first: choose a file or paste the text.', 'err'); STU.busy = false; $('#stAiGo').disabled = false; return; }
  const sem = f.elements.sem.value.trim() || curSem(), start = f.elements.start.value;
  if (start) { S.settings.semStart = start; touch('settings'); }
  const parts = splitText(text.slice(0, 60000), 14000), res = {course:{}, weeks:[], items:[]};
  for (let k = 0; k < parts.length; k++) {
   say(parts.length > 1 ? `The assistant is reading part ${k + 1} of ${parts.length}` : 'The assistant is reading the syllabus');
   const o = await aiJSON(AI_COURSE_SYS, `Semester: ${sem}. First day of classes: ${start || 'not given'}. Today: ${todayKey()}.\nReturn json in exactly this shape: ${AI_COURSE_SCHEMA}\n${k ? 'This is a later part of the same syllabus: course details may be missing here; return what this part contains.\n' : ''}SYLLABUS TEXT:\n${parts[k]}`, key);
   const co = o.course || {}; Object.keys(co).forEach(x => { if (co[x] && !res.course[x]) res.course[x] = String(co[x]).slice(0, 160); });
   (Array.isArray(o.weeks) ? o.weeks : []).forEach(w => { const n = parseInt(w.n, 10); if (!isNaN(n) && !res.weeks.some(x => x.n === n)) res.weeks.push({n, start:/^\d{4}-\d\d-\d\d$/.test(w.start || '') ? w.start : '', topic:String(w.topic || '').slice(0, 240)}); });
   (Array.isArray(o.items) ? o.items : []).forEach(i => { const t = String(i.title || '').trim().slice(0, 200); if (!t) return; const due = /^\d{4}-\d\d-\d\d$/.test(i.due || '') ? i.due : ''; if (res.items.some(x => x.t.toLowerCase() === t.toLowerCase() && x.due === due)) return; res.items.push({id:uid(), t, type:ITYPES.some(y => y[0] === i.type) ? i.type : 'other', due, time:/^\d\d:\d\d$/.test(i.time || '') ? i.time : '', week:i.week != null && !isNaN(parseInt(i.week, 10)) ? parseInt(i.week, 10) : null, weight:i.weight != null && !isNaN(parseFloat(i.weight)) ? parseFloat(i.weight) : null, notes:String(i.notes || '').slice(0, 300), done:false}); });
  }
  STU.draft = {...res, sem, cid:f.dataset.c};
  const gr = res.items.filter(i => GRADED.includes(i.type)), nodate = res.items.filter(i => !i.due).length;
  out.innerHTML = `<div class="aiprev"><b>${esc(res.course.code || '')} ${esc(res.course.title || 'Course')}</b><span>${esc([res.course.instructor, res.course.meets].filter(Boolean).join(' · '))}</span><div class="ststats"><div><b>${res.weeks.length}</b><span>weeks</span></div><div><b>${res.items.length}</b><span>items</span></div><div><b>${gr.length}</b><span>graded</span></div></div>${nodate ? `<p class="note" style="margin:0">${nodate} item${nodate > 1 ? 's have' : ' has'} no date in the syllabus. You can add dates later.</p>` : ''}<div class="aiitems">${res.items.slice(0, 40).map(i => `<div><em class="ity" style="--h:${ity(i.type)[2]}">${ity(i.type)[1]}</em><span>${esc(clip(i.t, 70))}</span><small>${esc(i.due ? niceDay(i.due) : 'no date')}${i.weight ? ' · ' + i.weight + '%' : ''}</small></div>`).join('')}${res.items.length > 40 ? `<small>and ${res.items.length - 40} more</small>` : ''}</div><p class="note" style="margin:0">The assistant can misread a syllabus. Check the dates against the original; you can edit any item after saving.</p><button type="button" class="btn p wide" data-x="stAiSave">${f.dataset.c ? 'Update the course' : 'Save the course'}</button></div>`;
  setTimeout(() => { const pv = out.querySelector('.aiprev'); if (pv) pv.scrollIntoView({block:'start', behavior:'smooth'}); }, 50);
 } catch (e) {
  const s = e.status; say(s === 401 ? 'Groq did not accept the key. Check it in Settings, AI assistant.' : s === 429 ? 'The free Groq limit is used up for now. Wait a minute and try again.' : s === 413 ? 'The syllabus was too long for one request. Paste only the schedule and assignments part.' : 'The assistant could not read this syllabus right now. Try again, or paste just the schedule.', 'err');
 }
 STU.busy = false; const g = $('#stAiGo'); if (g) g.disabled = false;
}
function aiSave() {
 const d = STU.draft; if (!d) return;
 let c = d.cid && coursesL().find(x => x.id === d.cid);
 if (!c) { c = {id:uid(), sem:d.sem, code:d.course.code || '', title:d.course.title || d.course.code || 'New course', instr:d.course.instructor || '', meets:d.course.meets || '', room:d.course.room || '', link:/^https:\/\//.test(d.course.link || '') ? d.course.link : '', items:[], weeks:[], mats:[], notes:''}; coursesL().push(c); }
 else { ['code', 'title', 'meets', 'room'].forEach(k => { if (!c[k] && d.course[k]) c[k] = d.course[k]; }); if (!c.instr && d.course.instructor) c.instr = d.course.instructor; }
 d.weeks.forEach(w => { const ex = (c.weeks || (c.weeks = [])).find(x => x.n === w.n); if (ex) { if (!ex.start) ex.start = w.start; if (!ex.topic) ex.topic = w.topic; } else c.weeks.push(w); });
 let added = 0; d.items.forEach(i => { if ((c.items || (c.items = [])).some(x => x.t.toLowerCase() === i.t.toLowerCase() && (x.due || '') === (i.due || ''))) return; c.items.push(i); added++; });
 if (!S.settings.sem) S.settings.sem = d.sem;
 touch('settings'); closeSheet(); STU.tab = 'courses'; STU.open = 'c:' + c.id; STU.ctab = 'schedule'; renderStudies();
 toast(d.cid ? added + ' new item' + (added === 1 ? '' : 's') + ' added' : (c.code || c.title) + ' is ready with ' + c.items.length + ' items');
}
function planItem(c, i, quiet) {
 if (!i.due) { if (!quiet) toast('Give this item a due date first'); return false; }
 const k = i.due, D = day(k), t = (c.code ? c.code + ': ' : '') + i.t;
 if (D.tasks.some(x => x.text === t)) { if (!quiet) toast('Already in your plan for ' + niceDay(k)); return false; }
 newTask(k, t, i.time ? {at:toMin(i.time)} : {}); touch('d' + k); if (!quiet) toast('Added to your plan for ' + niceDay(k), false, k); if (sel === k) renderToday(); return true;
}
/* ---------- events ---------- */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x, C = id => coursesL().find(y => y.id === id), M = id => mssL().find(y => y.id === id);
 switch (x) {
  case 'stTab': STU.tab = b.dataset.t; STU.open = ''; renderStudies(); return;
  case 'stSem': S.settings.sem = b.dataset.s; touch('settings'); renderStudies(); return;
  case 'stSemNew': sheet('New semester', `<form id="stSemF" class="xform"><label class="xlab">Name<input name="s" required maxlength="30" placeholder="Fall 2027"></label><label class="xlab">First day of classes (optional)<input name="d" type="date"></label><button class="btn p wide">Start this semester</button></form>`); return;
  case 'stAi': aiSheet(b.dataset.c); return;
  case 'stAiSave': aiSave(); return;
  case 'stCourseNew': courseSheet(); return;
  case 'stCourseEdit': courseSheet(C(b.dataset.c)); return;
  case 'stCourseDel': { const c = C(b.dataset.c); if (!c) return; ask2(`Delete ${esc(c.code || c.title)} and its ${(c.items || []).length} items?`, 'Delete', 'Keep').then(ok => { if (!ok) return; S.settings.courses = coursesL().filter(y => y.id !== c.id); touch('settings'); closeSheet(); STU.open = ''; renderStudies(); }); return; }
  case 'stOpenC': STU.open = 'c:' + b.dataset.id; STU.ctab = 'schedule'; renderStudies(); scrollTo({top:0}); return;
  case 'stOpenM': STU.open = 'm:' + b.dataset.id; renderStudies(); scrollTo({top:0}); return;
  case 'stBack': STU.open = ''; renderStudies(); return;
  case 'stCtab': STU.ctab = b.dataset.t; renderStudies(); return;
  case 'stItemNew': itemSheet(C(b.dataset.c)); return;
  case 'stItemEdit': { const c = C(b.dataset.c); const i = c && (c.items || []).find(y => y.id === b.dataset.i); if (i) itemSheet(c, i); return; }
  case 'stItemDone': { const c = C(b.dataset.c); const i = c && (c.items || []).find(y => y.id === b.dataset.i); if (!i) return; i.done = !i.done; i.doneAt = i.done ? todayKey() : ''; touch('settings'); renderStudies(); if (i.done && cProg(c).pct === 100) toast('Every item in ' + (c.code || c.title) + ' is done. Masha Allah.'); newToday(); return; }
  case 'stItemDel': { const c = C(b.dataset.c); if (!c) return; c.items = (c.items || []).filter(y => y.id !== b.dataset.i); touch('settings'); closeSheet(); renderStudies(); return; }
  case 'stItemPlan': { const c = C(b.dataset.c); const i = c && (c.items || []).find(y => y.id === b.dataset.i); if (i) planItem(c, i); return; }
  case 'stPlanWeek': { const c = C(b.dataset.c); if (!c) return; const tk = todayKey(), L = (c.items || []).filter(i => !i.done && i.due && i.due >= tk && i.due <= addDays(tk, 6)); if (!L.length) { toast('Nothing due in the next 7 days'); return; } const n = L.filter(i => planItem(c, i, true)).length; toast(n ? n + ' item' + (n > 1 ? 's' : '') + ' added to your plan' : 'These are already in your plan'); return; }
  case 'stMatDel': { const c = C(b.dataset.c); if (!c) return; c.mats.splice(+b.dataset.k, 1); touch('settings'); renderStudies(); return; }
  case 'stMsNew': msSheet(); return;
  case 'stMsEdit': msSheet(M(b.dataset.m)); return;
  case 'stMsImport': { const R = (S.settings.research || []).filter(r => r.type === 'article' && !mssL().some(m => m.rid === r.id)); sheet('From your research pipeline', `<div class="picklist">${R.map(r => `<button data-x="stMsImp" data-r="${r.id}"><b>${esc(r.title)}</b><small>${esc([r.status, r.venue, r.due ? 'due ' + niceDay(r.due) : ''].filter(Boolean).join(' · '))}</small></button>`).join('')}</div>`); return; }
  case 'stMsImp': { const r = (S.settings.research || []).find(y => y.id === b.dataset.r); if (!r) return; const map = {'Idea':'Idea', 'Drafting':'Drafting', 'Ready to submit':'Ready to submit', 'Submitted':'Submitted', 'Under review':'Under review', 'Revise and resubmit':'Revise and resubmit', 'Accepted':'Accepted'}; const m = {id:uid(), rid:r.id, title:r.title, journal:r.venue || '', due:r.due || '', link:r.link || '', stage:map[r.status] || 'Drafting', coauth:'', secs:MSECS.map(t => ({t, st:0})), log:[], next:'', notes:'', created:todayKey()}; mssL().push(m); touch('settings'); closeSheet(); STU.open = 'm:' + m.id; renderStudies(); return; }
  case 'stMsDel': { const m = M(b.dataset.m); if (!m) return; ask2('Delete this manuscript?', 'Delete', 'Keep').then(ok => { if (!ok) return; S.settings.mss = mssL().filter(y => y.id !== m.id); touch('settings'); STU.open = ''; renderStudies(); }); return; }
  case 'stStage': { const m = M(b.dataset.m); if (!m) return; m.stage = MSTAGES[+b.dataset.k]; (m.log = m.log || []).push({d:todayKey(), note:'Stage: ' + m.stage}); if (m.rid) { const r = (S.settings.research || []).find(y => y.id === m.rid); const rs = {Idea:'Idea', Outline:'Drafting', Drafting:'Drafting', 'Co-author review':'Drafting', 'Ready to submit':'Ready to submit', Submitted:'Submitted', 'Under review':'Under review', 'Revise and resubmit':'Revise and resubmit', Accepted:'Accepted', Published:'Accepted'}[m.stage]; if (r && rs && r.status !== rs) { r.status = rs; (r.log = r.log || []).push({s:rs, d:todayKey()}); } } touch('settings'); renderStudies(); toast('Stage: ' + m.stage); return; }
  case 'stSec': { const m = M(b.dataset.m); if (!m) return; const s = m.secs[+b.dataset.k]; s.st = ((s.st || 0) + 1) % 3; if (s.st === 2) (m.log = m.log || []).push({d:todayKey(), note:s.t + ' done'}); touch('settings'); renderStudies(); return; }
  case 'stSecDel': { const m = M(b.dataset.m); if (!m) return; m.secs.splice(+b.dataset.k, 1); touch('settings'); renderStudies(); return; }
  case 'stLog': { const m = M(b.dataset.m); if (!m) return; sheet('Log a writing session', `<form id="stLogF" class="xform" data-m="${m.id}"><div class="row2"><label class="xlab">Minutes<input name="min" type="number" min="0" max="900" inputmode="numeric"></label><label class="xlab">Words written<input name="w" type="number" min="0" max="50000" inputmode="numeric"></label></div><label class="xlab">What did you work on?<input name="note" maxlength="160" placeholder="Drafted the Results"></label><button class="btn p wide">Save session</button></form>`); return; }
  case 'stWriteBlock': { const m = M(b.dataset.m); if (!m) return; const k = todayKey(), D = day(k), s = findSlot(k, 60, Math.max(nowMin() + 5, 8 * 60)); if (s == null || s < nowMin() || s + 60 > S.settings.sleep * 60) { toast('No free hour left today. Try tomorrow.'); return; } D.blocks.push({id:uid(), t:'Write: ' + clip(m.title, 40), s, e:s + 60, c:'Research'}); touch('d' + k); toast('Writing hour added at ' + fmtT(s), false, k); if (sel === k) renderToday(); return; }
 }
});
document.addEventListener('submit', e => {
 const f = e.target, id = f.id; if (!['stCF', 'stIF', 'stMF', 'stAiF', 'stSemF', 'stMatF', 'stSecF', 'stLogF'].includes(id)) return;
 e.preventDefault();
 const v = n => { const el = f.elements[n]; if (!el) return ''; if (el instanceof RadioNodeList) return el.value; return String(el.value || '').trim(); };
 if (id === 'stAiF') { aiBuild(f); return; }
 if (id === 'stSemF') { S.settings.sem = v('s'); if (v('d')) S.settings.semStart = v('d'); touch('settings'); closeSheet(); renderStudies(); return; }
 if (id === 'stCF') { let c = coursesL().find(y => y.id === f.dataset.c); const o = {code:v('code'), sem:v('sem') || curSem(), title:v('title'), instr:v('instr'), meets:v('meets'), room:v('room'), link:/^https:\/\//.test(v('link')) ? v('link') : ''}; if (c) Object.assign(c, o); else { c = {id:uid(), items:[], weeks:[], mats:[], notes:'', ...o}; coursesL().push(c); STU.open = 'c:' + c.id; } if (!S.settings.sem) S.settings.sem = c.sem; touch('settings'); closeSheet(); renderStudies(); return; }
 if (id === 'stIF') { const c = coursesL().find(y => y.id === f.dataset.c); if (!c) return; let i = (c.items || []).find(y => y.id === f.dataset.i); const w = parseInt(v('week'), 10), wt = parseFloat(v('weight')); const o = {t:v('t'), type:v('type') || 'other', due:v('due'), time:v('time'), week:isNaN(w) ? null : w, weight:isNaN(wt) ? null : wt, notes:v('notes')}; if (i) Object.assign(i, o); else (c.items = c.items || []).push({id:uid(), done:false, ...o}); touch('settings'); closeSheet(); renderStudies(); return; }
 if (id === 'stMF') { let m = mssL().find(y => y.id === f.dataset.m); const o = {title:v('title'), journal:v('journal'), coauth:v('coauth'), due:v('due'), stage:v('stage') || 'Idea', link:/^https:\/\//.test(v('link')) ? v('link') : ''}; if (m) Object.assign(m, o); else { m = {id:uid(), secs:MSECS.map(t => ({t, st:0})), log:[], next:'', notes:'', created:todayKey(), ...o}; mssL().push(m); STU.open = 'm:' + m.id; } touch('settings'); closeSheet(); STU.tab = 'mss'; renderStudies(); return; }
 if (id === 'stMatF') { const c = coursesL().find(y => y.id === f.dataset.c); if (!c) return; if (!/^https:\/\//.test(v('u'))) { toast('Use a link that starts with https://'); return; } (c.mats = c.mats || []).push({u:v('u'), t:v('t')}); touch('settings'); renderStudies(); return; }
 if (id === 'stSecF') { const m = mssL().find(y => y.id === f.dataset.m); if (!m) return; (m.secs = m.secs || []).push({t:v('t'), st:0}); touch('settings'); renderStudies(); return; }
 if (id === 'stLogF') { const m = mssL().find(y => y.id === f.dataset.m); if (!m) return; (m.log = m.log || []).push({d:todayKey(), min:+v('min') || 0, w:+v('w') || 0, note:v('note')}); touch('settings'); closeSheet(); renderStudies(); toast('Session logged'); return; }
});
document.addEventListener('change', e => {
 const t = e.target;
 if (t.id === 'stFiles') { const L = [...(t.files || [])]; $('#stFileL').textContent = L.map(f => f.name).join(', '); }
 if (t.id === 'stNotes') { const c = coursesL().find(y => y.id === t.dataset.c); if (c) { c.notes = t.value.slice(0, 5000); touch('settings'); } }
 if (t.id === 'stMNotes') { const m = mssL().find(y => y.id === t.dataset.m); if (m) { m.notes = t.value.slice(0, 5000); touch('settings'); } }
 if (t.id === 'stNext') { const m = mssL().find(y => y.id === t.dataset.m); if (m) { m.next = t.value.slice(0, 160); touch('settings'); } }
});
V28 = true;
if (page === 'studies') renderStudies();



/* ===================== v29: direct chats, people first, chat layout and wallpaper ===================== */
var V29 = false;
IC.mail = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>';
IC.wa = '<path d="M3.5 20.5l1.3-4A8.5 8.5 0 1 1 8 19.3z"/><path d="M9.2 8.6c.3 2.9 2.9 5.6 5.9 6l1.1-1.3-1.9-1-.9.7a4 4 0 0 1-2-2l.7-.9-1-1.9z"/>';
function cTitle(c) {
 if (!c) return '';
 if (!c.dm) return c.name || 'Group';
 const o = (c.members || []).find(u => u !== CIRC.uid);
 const p = o ? peopleL().find(q => q.uid === o) : peopleL().find(q => q.dm === c.id);
 return (p && p.name) || (o && (c.names || {})[o]) || c.dmName || c.name || 'Chat';
}
/* replace only the messages that changed, so taps, long-presses and pictures are not interrupted */
function chatPatch(box, parts) {
 const kids = [...box.children].filter(k => k.dataset && k.dataset.k);
 const mk = p => p[1].replace(/^<div /, `<div data-k="${esc(p[0])}" `);
 const prefix = kids.length === box.children.length && kids.length <= parts.length && kids.every((k, i) => k.dataset.k === parts[i][0]);
 if (!prefix) { box.innerHTML = parts.map(mk).join(''); [...box.children].forEach((k, i) => { k._h = mk(parts[i]); }); return; }
 parts.forEach((p, i) => {
  const html = mk(p), k = kids[i];
  if (k && k._h === html) return;
  const t = document.createElement('template'); t.innerHTML = html; const n = t.content.firstElementChild; n._h = html;
  if (k) box.replaceChild(n, k); else box.appendChild(n);
 });
}
var dmFor = u => CIRC.list.find(c => c.dm && (c.members || []).includes(u) && (c.members || []).includes(CIRC.uid));
var dmOf = p => (p.uid && dmFor(p.uid)) || (p.dm && CIRC.list.find(c => c.id === p.dm)) || null;
var mailHref = (p, sub, body) => 'mailto:' + encodeURIComponent(String(p.email || '').trim()) + (sub || body ? '?subject=' + encodeURIComponent(sub || '') + '&body=' + encodeURIComponent(body || '') : '');
var okMail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
function groupMembers() {
 const M = {};
 CIRC.list.filter(c => !c.dm).forEach(c => (c.members || []).forEach(u => { if (u === CIRC.uid) return; const m = M[u] || (M[u] = {uid:u, name:(c.names || {})[u] || 'Member', groups:[]}); m.groups.push(c.name); }));
 CIRC.list.filter(c => c.dm).forEach(c => { const u = (c.members || []).find(x => x !== CIRC.uid); if (u && !M[u]) M[u] = {uid:u, name:(c.names || {})[u] || 'Member', groups:[]}; });
 return Object.values(M);
}
function dmLinkCheck() {
 let ch = false;
 peopleL().forEach(p => { if (p.dm && !p.uid) { const c = CIRC.list.find(x => x.id === p.dm); const o = c && (c.members || []).find(u => u !== CIRC.uid); if (o) { p.uid = o; ch = true; } } });
 if (ch) touch('settings');
}
function waitCircle(gid, cb) { let n = 0; (function w() { if (CIRC.list.some(c => c.id === gid)) cb(); else if (n++ < 24) setTimeout(w, 250); else toast('The chat is taking long to open. Check your connection.'); })(); }
async function dmOpen(u, name) {
 const ex = dmFor(u); if (ex) { chatOpen(ex.id); return; }
 const mem = [CIRC.uid, u].sort(), gid = 'dm_' + mem.join('_');
 try { await db().collection('circles').doc(gid).set({name:'', dm:true, owner:CIRC.uid, members:mem, names:{[CIRC.uid]:myName(), [u]:name || 'Member'}, created:Date.now(), last:Date.now()}); }
 catch (e) { if (!CIRC.list.some(c => c.id === gid)) { toast(e.code === 'permission-denied' ? 'Update the database rules first (README, step 8).' : 'Could not start the chat. Check your connection.'); return; } }
 waitCircle(gid, () => chatOpen(gid));
}
function signInSheet(why) {
 sheet('Sign in to chat', `<div class="invcard">${icon('chat')}<b>Chat inside your planner</b><span>${esc(why)}</span></div><button class="btn p wide" data-x="circSignIn">Sign in with Google</button>`);
}
function dmStart(p) {
 if (!p) return;
 if (!fuser) { signInSheet(`Sign in to chat with ${p.name}. Your messages stay between the two of you.`); return; }
 const c = dmOf(p); if (c) { closeSheet(); chatOpen(c.id); return; }
 if (p.uid) { closeSheet(); dmOpen(p.uid, p.name); return; }
 const first = String(p.name || '').split(' ')[0] || 'them', linked = new Set(peopleL().map(q => q.uid).filter(Boolean));
 const cand = groupMembers().filter(m => !linked.has(m.uid));
 sheet('Chat with ' + p.name, `<p class="note" style="margin:0">In-app chat works when ${esc(first)} uses Daily Planner and is signed in.</p>${cand.length ? `<p class="xl">Is ${esc(first)} one of these people from your groups?</p><div class="picklist">${cand.map(m => `<button data-x="pLink" data-id="${p.id}" data-u="${esc(m.uid)}"><b>${esc(m.name)}</b><small>${m.groups.length ? 'In ' + esc(m.groups.slice(0, 2).join(', ')) : 'Chatted before'}</small></button>`).join('')}</div>` : ''}<button class="btn p wide" data-x="pInvite" data-id="${p.id}">${icon('share')} Send ${esc(first)} an invite link</button><small class="note" style="text-align:center">The link opens the app. After ${esc(first)} signs in, your chat starts by itself.</small>`);
}
async function dmInvite(p) {
 if (!fuser) { signInSheet('Sign in first, then send the invite.'); return; }
 let c = p.dm && CIRC.list.find(x => x.id === p.dm);
 if (!c) {
  try {
   const ref = await db().collection('circles').add({name:p.name.slice(0, 50), dmName:p.name.slice(0, 50), dm:true, owner:CIRC.uid, members:[CIRC.uid], names:{[CIRC.uid]:myName()}, created:Date.now(), last:Date.now()});
   p.dm = ref.id; touch('settings');
   await new Promise(r => waitCircle(ref.id, r)); c = CIRC.list.find(x => x.id === ref.id);
  } catch (e) { toast(e.code === 'permission-denied' ? 'Update the database rules first (README, step 8).' : 'Could not make the invite. Check your connection.'); return; }
 }
 dmInviteSheet(p, c);
}
async function dmInviteSheet(p, c) {
 sheet('Invite ' + p.name, '<p class="loading">Making your invite link</p>', 'invsheet');
 let code = ''; try { code = await inviteLink(c.id); } catch (e) { const b = $('#xsheet .xbd'); if (b) b.innerHTML = '<p class="err">Could not make the invite. Check your connection.</p>'; return; }
 const url = location.origin + location.pathname + '#join=' + code, first = String(p.name || '').split(' ')[0];
 const msg = `Assalamu alaikum ${first}. Let's chat on Daily Planner, the planner I use. Tap to open it and start our chat: ${url}`;
 const b = $('#xsheet .xbd'); if (!b) return;
 b.innerHTML = `<div class="invcard" style="--h:${hue(p.name)}">${avatar(p, 'big')}<b>${esc(p.name)}</b><span>Send this link. It opens the app, asks ${esc(first)} to sign in, then starts your chat.</span><div class="invlink"><code>${esc(url.replace(/^https?:\/\//, ''))}</code></div></div><div class="sendrow">${digits(p.phone) ? `<a class="sendb wa" href="${esc(waHref(p, msg))}" target="_blank" rel="noopener">${icon('wa')}<span>WhatsApp</span></a><a class="sendb sms" href="${esc(smsHref(p) + '?&body=' + encodeURIComponent(msg))}">${icon('sms')}<span>Text</span></a>` : ''}${okMail(p.email) ? `<a class="sendb mail" href="${esc(mailHref(p, 'Chat with me on Daily Planner', msg))}">${icon('mail')}<span>Email</span></a>` : ''}<button class="sendb" data-x="invShare" data-t="${esc(msg)}">${icon('share')}<span>Share</span></button><button class="sendb" data-x="invCopy" data-t="${esc(url)}">${icon('link')}<span>Copy link</span></button></div>`;
}
/* people rows: WhatsApp-style list with chat, call, WhatsApp and email */
function contactBtns(p) {
 const c = fuser ? dmOf(p) : null, h = [];
 h.push(`<button class="cbtn ichat" data-x="pChat" data-id="${p.id}" aria-label="Chat with ${esc(p.name)} in the app" title="Chat in the app">${icon('chat')}</button>`);
 if (digits(p.phone)) h.push(`<a class="cbtn call" href="${esc(telHref(p))}" data-x="pTouch" data-k="call" data-id="${p.id}" aria-label="Call ${esc(p.name)}" title="Call">${icon('phone')}</a>`, `<a class="cbtn wa" href="${esc(waHref(p))}" target="_blank" rel="noopener" data-x="pTouch" data-k="wa" data-id="${p.id}" aria-label="WhatsApp ${esc(p.name)}" title="WhatsApp">${icon('wa')}</a>`);
 if (okMail(p.email)) h.push(`<a class="cbtn mail" href="${esc(mailHref(p))}" data-x="pTouch" data-k="mail" data-id="${p.id}" aria-label="Email ${esc(p.name)}" title="Email">${icon('mail')}</a>`);
 if (!digits(p.phone) && !okMail(p.email)) h.push(`<button class="cbtn add" data-x="pEdit" data-id="${p.id}" aria-label="Add a number or email for ${esc(p.name)}" title="Add number or email">${icon('plus')}</button>`);
 return h.join('');
}
function personRow(p) {
 const c = fuser ? dmOf(p) : null, ms = c ? CIRC.msgs[c.id] || [] : [], lm = ms[ms.length - 1], u = c ? unread(c.id) : 0;
 const ld = lastDays(p), bd = bdayIn(p);
 const sub = lm ? (lm.uid === CIRC.uid ? 'You: ' : '') + msgPreview(lm) : [p.rel, bd != null && bd <= 7 ? (bd === 0 ? 'Birthday today' : bd === 1 ? 'Birthday tomorrow' : 'Birthday in ' + bd + ' days') : '', ld == null ? (p.every ? 'Not contacted yet' : '') : ld === 0 ? 'Talked today' : 'Last talked ' + ld + ' day' + (ld > 1 ? 's' : '') + ' ago'].filter(Boolean).join(' · ') || (PGRP.find(g => g[0] === p.grp) || ['', ''])[1];
 return `<div class="prow2 ${pDue(p) ? 'pdue' : ''} ${u ? 'un' : ''}"><button class="pnm" data-x="pOpen" data-id="${p.id}">${avatar(p)}<span class="pmid"><span class="ptop"><b>${esc(p.name)}</b>${lm ? `<small>${esc(whenLabel(lm.ts))}</small>` : ''}</span><span class="psub"><small>${esc(sub)}</small>${u ? `<em>${u}</em>` : ''}</span></span></button><div class="pcb">${contactBtns(p)}</div></div>`;
}
function personSheet(p) {
 const e = p || {grp:'family', every:7};
 sheet(p ? p.name : 'Add a person', `<form id="pF" class="xform" data-id="${p ? p.id : ''}">${p ? `<div class="pact">${pactBtns(p)}</div>` : ''}<label class="xlab">Name<input name="name" value="${esc(e.name || '')}" required maxlength="60"></label><label class="xlab">Relationship<input name="rel" value="${esc(e.rel || '')}" placeholder="Mother, brother, mentor" maxlength="40"></label><label class="xlab">Phone or WhatsApp number<input name="phone" type="tel" value="${esc(e.phone || '')}" placeholder="+233 24 123 4567"></label><p class="note" style="margin:-4px 0 0">Include the country code so WhatsApp works.</p><label class="xlab">Email<input name="email" type="email" value="${esc(e.email || '')}" placeholder="name@example.com" maxlength="120"></label><p class="xl">Group</p>${radios('grp', PGRP, e.grp)}<label class="xlab">Keep in touch every<select name="every">${[[0, 'No reminder'], [1, 'Day'], [3, '3 days'], [7, 'Week'], [14, '2 weeks'], [30, 'Month']].map(o => `<option value="${o[0]}" ${+e.every === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></label><label class="xlab">Birthday (optional)<input name="bday" type="date" value="${/^\d\d-\d\d$/.test(e.bday || '') ? '2000-' + e.bday : ''}"></label><label class="xlab">Note<input name="note" value="${esc(e.note || '')}" maxlength="120" placeholder="What to ask about next time"></label><button class="btn p wide">${p ? 'Save' : 'Add person'}</button>${p ? `<div class="row" style="justify-content:space-between;margin-top:6px"><button type="button" class="linkb" data-x="pMark" data-id="${p.id}">I talked to them today</button><button type="button" class="linkb danger" data-x="pDel" data-id="${p.id}">Remove</button></div>` : ''}</form>`);
}
function pactBtns(p) {
 const h = [`<button type="button" class="pa ichat" data-x="pChat" data-id="${p.id}">${icon('chat')}<span>Chat</span></button>`];
 if (digits(p.phone)) h.push(`<a class="pa call" href="${esc(telHref(p))}" data-x="pTouch" data-k="call" data-id="${p.id}">${icon('phone')}<span>Call</span></a>`, `<a class="pa wa" href="${esc(waHref(p))}" target="_blank" rel="noopener" data-x="pTouch" data-k="wa" data-id="${p.id}">${icon('wa')}<span>WhatsApp</span></a>`, `<a class="pa sms" href="${esc(smsHref(p))}" data-x="pTouch" data-k="sms" data-id="${p.id}">${icon('sms')}<span>Text</span></a>`);
 if (okMail(p.email)) h.push(`<a class="pa mail" href="${esc(mailHref(p))}" data-x="pTouch" data-k="mail" data-id="${p.id}">${icon('mail')}<span>Email</span></a>`);
 return h.join('');
}
function renderPeopleApp() {
 const el = $('#pplApp'); if (!el) return;
 const card = el.closest('section');
 if (!fuser) { card.hidden = false; el.innerHTML = `<div class="lempty sm">${icon('chat')}<p>Sign in to chat with your people inside the planner. <button class="linkb" data-x="circSignIn">Sign in</button></p></div>`; return; }
 const linked = new Set(peopleL().map(p => p.uid).filter(Boolean));
 const L = groupMembers().filter(m => !linked.has(m.uid)).map(m => { const c = dmFor(m.uid), ms = c ? CIRC.msgs[c.id] || [] : [], lm = ms[ms.length - 1]; return {m, c, lm, u:c ? unread(c.id) : 0}; }).sort((a, b) => ((b.lm || {}).ts || 0) - ((a.lm || {}).ts || 0) || a.m.name.localeCompare(b.m.name));
 card.hidden = !L.length; if (!L.length) { el.innerHTML = ''; return; }
 el.innerHTML = L.map(({m, c, lm, u}) => `<div class="prow2 ${u ? 'un' : ''}"><button class="pnm" data-x="gmChat" data-u="${esc(m.uid)}" data-n="${esc(m.name)}"><i class="av" style="--h:${hue(m.name)}">${esc(initials(m.name))}</i><span class="pmid"><span class="ptop"><b>${esc(m.name)}</b>${lm ? `<small>${esc(whenLabel(lm.ts))}</small>` : ''}</span><span class="psub"><small>${esc(lm ? (lm.uid === CIRC.uid ? 'You: ' : '') + msgPreview(lm) : m.groups.length ? 'In ' + m.groups.slice(0, 2).join(', ') : '')}</small>${u ? `<em>${u}</em>` : ''}</span></span></button><div class="pcb"><button class="cbtn ichat" data-x="gmChat" data-u="${esc(m.uid)}" data-n="${esc(m.name)}" aria-label="Chat with ${esc(m.name)}">${icon('chat')}</button><button class="cbtn add" data-x="gmAdd" data-u="${esc(m.uid)}" data-n="${esc(m.name)}" aria-label="Add ${esc(m.name)} to your people">${icon('plus')}</button></div></div>`).join('');
}
var _rp28 = renderPeople;
renderPeople = function () {
 _rp28();
 if (!$('#pplList')) return;
 const P = peopleL(), L = P.filter(p => PPL.grp === 'all' || p.grp === PPL.grp);
 const at = p => { const c = fuser ? dmOf(p) : null, ms = c ? CIRC.msgs[c.id] || [] : []; return ms.length ? ms[ms.length - 1].ts || 0 : 0; };
 L.sort((a, b) => at(b) - at(a) || a.name.localeCompare(b.name));
 $('#pplList').innerHTML = L.length ? L.map(personRow).join('') : '<p class="empty">No one here yet. Tap Add person.</p>';
 renderPeopleApp();
};
/* phone keyboards: keep the chat exactly the size of the visible screen */
function chatVV() {
 const el = $('#chat'), vv = window.visualViewport; if (!el || el.hidden || !vv) return;
 const box = $('#chMsgs'), near = box && box.scrollHeight - box.scrollTop - box.clientHeight < 80;
 el.style.height = Math.round(vv.height) + 'px'; el.style.transform = vv.offsetTop ? `translateY(${Math.round(vv.offsetTop)}px)` : '';
 if (near && box) box.scrollTop = box.scrollHeight;
}
if (window.visualViewport) { visualViewport.addEventListener('resize', chatVV); visualViewport.addEventListener('scroll', chatVV); }
var _co28 = chatOpen;
chatOpen = function (id) { _co28(id); chatVV(); };
/* after a long press opens the message menu, ignore the click that lifting the finger makes */
window.addEventListener('click', e => { if (LPAT && Date.now() - LPAT < 650) { e.preventDefault(); e.stopPropagation(); LPAT = 0; } }, true);
/* the in-app chat info for a direct chat */
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=chInfo]'); if (!b) return;
 const c = CIRC.list.find(x => x.id === CIRC.open); if (!c || !c.dm) return;
 e.preventDefault(); e.stopPropagation();
 const o = (c.members || []).find(u => u !== CIRC.uid), p = peopleL().find(q => (o && q.uid === o) || q.dm === c.id);
 sheet(cTitle(c), `<div class="invcard" style="--h:${hue(cTitle(c))}">${cAvatar(c, 'big')}<b>${esc(cTitle(c))}</b><span>${(c.members || []).length > 1 ? 'Direct chat' : 'Waiting for them to join'}</span></div>${p ? `<div class="pact">${pactBtns(p).replace(/<button type="button" class="pa ichat"[^]*?<\/button>/, '')}</div><button class="btn wide" data-x="pEdit" data-id="${p.id}">Edit details</button>` : o ? `<button class="btn p wide" data-x="gmAdd" data-u="${esc(o)}" data-n="${esc((c.names || {})[o] || 'Friend')}">${icon('plus')} Add to my people</button>` : ''}`);
}, true);
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x, P = () => peopleL().find(y => y.id === b.dataset.id);
 switch (x) {
  case 'pOpen': { const p = P(); if (!p) return; const c = fuser ? dmOf(p) : null; if (c && (c.members || []).length > 1) chatOpen(c.id); else personSheet(p); return; }
  case 'pChat': e.preventDefault(); dmStart(P()); return;
  case 'pLink': { const p = P(); if (!p) return; p.uid = b.dataset.u; touch('settings'); closeSheet(); dmOpen(p.uid, p.name); return; }
  case 'pInvite': { const p = P(); if (p) dmInvite(p); return; }
  case 'gmChat': if (!fuser) { signInSheet('Sign in to chat.'); return; } closeSheet(); dmOpen(b.dataset.u, b.dataset.n); return;
  case 'gmAdd': { if (peopleL().some(p => p.uid === b.dataset.u)) { toast('Already in your people'); return; } peopleL().push({id:uid(), name:b.dataset.n || 'Friend', uid:b.dataset.u, grp:'friends', every:0, last:'', rel:'', phone:'', email:'', note:''}); touch('settings'); closeSheet(); toast(b.dataset.n + ' added to your people'); if (page === 'people') renderPeople(); return; }
  case 'invCopy': try { navigator.clipboard.writeText(b.dataset.t); toast('Link copied'); } catch (er) { toast('Copy did not work. Long-press the link to copy it.'); } return;
 }
});
var _cu28 = circUI;
circUI = function () { _cu28(); if (!V29) return; dmLinkCheck(); if (page === 'people') renderPeople(); };
V29 = true;
if (page === 'people') renderPeople();


/* ===================== v30: About, sync status ===================== */
var APPV = {n:'61', date:'2026-12-30'};
var ABOUT_DEF = {by:'Abdul-Ghaniyu Alidu', forWho:'Students, researchers and Muslims who want to plan their day around salah, study and family', contact:''};
var CHANGES = [['61', 'Ask quizzes work one question at a time with A to D options you can tap, and your replies are marked as answers instead of being looked up in your planner; tables from the assistant always show as tables; a web search fallback replaces the "Tool choice is none" error; Ask no longer says the saved sources do not cover a question.'], ['60', 'Ask is smarter: it puts tasks on the day you name (Friday means this Friday), never adds the same task twice, fixes a task put on the wrong day when you say so, answers quizzes and study questions from its own knowledge, searches the web when you say search or ask for something current, and draws proper tables.'], ['59', 'Daily quiz moved to Studies as its own tab, with eight health research questions a day (epidemiology, statistics, design, qualitative and mixed methods, reporting, evidence synthesis, ethics, grants, publishing, health equity, nursing theory) plus two everyday health questions, each with a source.'], ['58', 'New day view for time blocks with prayer times drawn across the day and a live now line; a small + New button for courses and manuscripts; research ethics training ticks from NURS 803 with a renew-by date; Studies tiles fit on phones; durations like 10am for 9 hours.'], ['57', 'Mark courses complete with credits; a Coursework record lists every semester and your credits so far; dissertation course steps tick themselves when a term is complete; Ask knows your completed courses.'], ['56', 'Deadlines ahead now has four tiles: Dissertation, Courses, Manuscripts and Applications; dissertation steps follow the 2026\u201327 School of Nursing handbook with a working link; Deadline labels show again; Ask has a new start screen, a Write mode, copy, retry and add-as-task, and now knows your Studies.'], ['55', 'Dissertation tracker on the 4-year plan with Rackham and School of Nursing steps labelled, why each matters and helpful links; Deadlines ahead card on Today; Community no longer goes blank after a refresh; New labels on research, opportunities and news; preprints removed from Research.'], ['54', 'Dissertation tracker in Studies with every Rackham and School of Nursing step in order; typing and writing has its own Studies tab; reading stats first in Library; save opportunities with the star; research now searches PubMed, Europe PMC and OpenAlex with abstracts and filters.'], ['53', 'Applications tracker in Studies with steps, documents and a log; 10 Islamic questions a day; new Studies layout; live opportunities searched every day with New badges; research marked new since your last visit'], ['52', 'Typing and writing moved to Studies with a Continue card; the 10-question health quiz moved to Library; sources with links for every fact and answer; an Islamic knowledge quiz and recommended books in Deen; groups and people on one Community page; a more careful course reader; more of what you do counts toward your level'], ['51', 'Saving now sends only what changed and merges changes from your other devices, so one device can no longer erase another device\'s bills, tasks or pipeline; bills found in your spending can be added back'], ['50', '10 picture styles for everything you share, with a style matched to each kind of content and a new suggestion each day'], ['49', 'Your data can no longer be replaced by an empty copy when you sign in; Restore from file merges instead of overwriting; add tasks from the Tasks card; a new day track for time blocks'], ['48', 'The verse video is now a complete MP4 that shows its length and plays in WhatsApp'], ['47', 'All Quran recitation is now by Abdullah al-Matrood; the verse video with his recitation now works; space between the quick-add bar and Energy check-in'], ['46', 'Everyday science and health facts to share; a 5-question daily health quiz; share books, research, calls and news as pictures; share the verse of the day with its recitation; set any task length'], ['45', 'Sign in or create an account with your email; Google sign-in no longer asks for your calendar; connect Google Calendar only if you want it'], ['44', 'Added a privacy policy, linked from Settings and the side menu'], ['43', 'Share the verse, hadith and name of Allah as designed pictures; the week picture and text now show what you did each day'], ['42', 'Shared books open and come with their PDF; send photos and PDFs in chats; share Quran verses, hadith and lectures from Deen; tap a name in a group for their email; your day report shows done, in progress and to do'], ['41', 'Typing matches the app colours; deleting a paper works; paper text syncs between devices; Word rain typing game'], ['40', 'Highlights and notes really sync now (Firestore refused lists inside lists); natural typing look with a growing plant; switch sections while typing; parts of up to 500 words'], ['39', 'Highlights, notes and bookmarks sync; sign-in recovers after updates; upload a whole paper to type; editable writing prompts; new typing look'], ['38', 'Library shows after a refresh; cleaner PDF contents; typing and writing earn points and appear on Today; writing habits tick themselves; Explore on the bar; day and night button on every page'], ['37', 'Typing and writing practice in the Library; reader: thin side arrows, no page slider, clean text selection, no accidental page turns'], ['36', 'Empty shelf buttons laid out properly'], ['35', 'Shelf always shows your books after an update; the app now always loads matching files; clear app icon in notifications'], ['34', 'New library and reader: contents, highlights, notes, bookmarks, progress; message alerts; Library and Community on the phone bar'], ['33', 'Fresh daily news, Show more fixed, chats show sent messages at once, read messages stay read'], ['32', 'Settings trimmed to five sections'], ['31', 'Settings in tidy sections you can open and close'], ['30', 'Settings and About; changes kept safe at sign-out; steadier chat'], ['29', 'Direct chats, People first, chat wallpaper, built-in fonts'], ['28', 'Studies: courses and manuscripts, five main menus'], ['27', 'Group chats with reactions, replies and invite links; books on all devices'], ['26', 'Audio lectures, picture share cards, health facts']];
var WHATS = [['Library and reader:', 'highlight in four colours, add notes and bookmarks, and jump through the contents. Your place, highlights and notes follow you to every device.'], ['Typing and writing:', 'type real research abstracts or your own papers, see your speed and accuracy, and write short summaries.'], ['Today:', 'time blocks, prayer times, habits and points that grow your baobab tree.'], ['Studies:', 'courses and manuscripts with their deadlines in one place.'], ['Community:', 'chats and groups with friends and family, with message alerts.']];
function renderAbout() {
 const el = $('#aboutBox'); if (!el) return;
 const wasOpen = !!(el.querySelector('details.abch') || {}).open;
 renderAbout0(el);
 if (wasOpen) { const d = el.querySelector('details.abch'); if (d && !d.open) d.open = true; }
 if (!el.querySelector('.privl')) el.insertAdjacentHTML('beforeend', '<p class="note privl" style="margin:12px 0 0">How your data is used and protected: <a href="privacy.html">Privacy policy</a></p>');
}
function renderAbout0(el) {
 const a = ABOUT_DEF;
 const waiting = new Set([...dirty, ...inflight]).size;
 const st = !window.FIREBASE_CONFIG || !window.FIREBASE_CONFIG.apiKey ? 'Saved on this device only (sync is not set up).' : !fuser ? 'Saved on this device. Sign in to keep it in your account.' : waiting ? waiting + ' change' + (waiting > 1 ? 's' : '') + ' waiting to reach your account' + (SYNCERR ? ' (' + SYNCERR + ')' : '') + '.' : 'All changes are saved in your account' + (LASTSYNC ? ', last at ' + fmtT(new Date(LASTSYNC).getHours() * 60 + new Date(LASTSYNC).getMinutes()) : '') + '.';
 el.innerHTML = `<div class="abhead"><img src="icon-192.png" alt=""><div><b>Daily Planner</b><span>Version ${APPV.n} · updated ${esc(fromKey(APPV.date).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}))}</span></div></div>
  <dl class="abdl"><dt>Developed by</dt><dd>${esc(a.by)}</dd><dt>Made for</dt><dd>${esc(a.forWho)}</dd>${a.contact ? `<dt>Contact</dt><dd>${/^[^\s@]+@[^\s@]+$/.test(a.contact) ? `<a href="mailto:${esc(a.contact)}">${esc(a.contact)}</a>` : esc(a.contact)}</dd>` : ''}<dt>Your data</dt><dd class="${waiting && fuser ? 'warnt' : ''}">${esc(st)}</dd></dl>
  <details class="abch"><summary>What's new</summary><ul class="abnew">${WHATS.map(w => `<li><b>${esc(w[0])}</b> ${esc(w[1])}</li>`).join('')}</ul></details>
`;
}
setInterval(() => { if (page === 'settings') renderAbout(); }, 3000);
if (S.settings.about && /, BSN, RN$/.test(S.settings.about.by || '')) { S.settings.about.by = S.settings.about.by.replace(/, BSN, RN$/, ''); touch('settings'); }
var _rs29 = renderSettings;
renderSettings = function () { _rs29(); renderAbout(); };
if (page === 'settings') renderAbout();


/* ===================== v31: collapsible settings ===================== */
function setOpenGet() { try { return JSON.parse(localStorage.getItem('setOpen') || 'null'); } catch (e) { return null; } }
function setSections() {
 const st = setOpenGet();
 $$('#p-settings details.sdet').forEach(d => { const want = (st ? st.includes(d.dataset.k) : (d.dataset.k === 'sync' && !fuser)) || d.dataset.k === window.SOPEN; if (d.open !== want) d.open = want; });
 if (window.SOPEN) { const d = $(`#p-settings details.sdet[data-k="${window.SOPEN}"]`); window.SOPEN = ''; if (d) setTimeout(() => d.scrollIntoView({block:'start', behavior:'smooth'}), 80); }
}
document.addEventListener('toggle', e => {
 const d = e.target; if (!d.matches || !d.matches('#p-settings details.sdet')) return;
 const st = new Set(setOpenGet() || $$('#p-settings details.sdet').filter(x => x.open).map(x => x.dataset.k));
 if (d.open) st.add(d.dataset.k); else st.delete(d.dataset.k);
 try { localStorage.setItem('setOpen', JSON.stringify([...st])); } catch (x) {}
}, true);
var _rs30 = renderSettings;
renderSettings = function () { const r = _rs30(); setSections(); return r; };
if (page === 'settings') setSections();


/* ===================== v34: library, reader with contents, highlights and notes; message alerts ===================== */
var V34 = false;
IC.toc = '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>';
IC.hl = '<path d="M4 20h7M14.5 4.5l5 5L10 19H5v-5z"/>';
IC.bmk = '<path d="M6 3h12v18l-6-4-6 4z"/>';
IC.aa = '<path d="M3 19l5-14 5 14M5 14h6M15 19l3.5-9 3.5 9M16.3 16h4.4"/>';
IC.grid = '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>';
IC.list = '<path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1"/>';
IC.srch = '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>';
IC.copy = '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>';
IC.note = '<path d="M5 4h14v12l-4 4H5z"/><path d="M15 20v-4h4M8 9h8M8 13h5"/>';
IC.trash = '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>';
IC.bell = '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>';
var HLC = [['y', '#ffd84a', 'Yellow'], ['g', '#7ee08a', 'Green'], ['b', '#7cc4ff', 'Blue'], ['p', '#ff9ec7', 'Pink']];
var hlc = c => (HLC.find(x => x[0] === c) || HLC[0])[1];
var LV = (() => { try { return JSON.parse(localStorage.getItem('libView') || '{}'); } catch (e) { return {}; } })();
LV.view = LV.view || 'grid'; LV.sort = LV.sort || 'recent';
var lvSave = () => { try { localStorage.setItem('libView', JSON.stringify(LV)); } catch (e) {} };
var readLog = () => (S.settings.readLog && typeof S.settings.readLog === 'object') ? S.settings.readLog : (S.settings.readLog = {});
function logRead(pages, mins) {
 const L = readLog(), k = todayKey(), e = L[k] || (L[k] = {p:0, m:0});
 e.p = (+e.p || 0) + (pages || 0); e.m = Math.round(((+e.m || 0) + (mins || 0)) * 10) / 10;
 const ks = Object.keys(L).sort(); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(x => delete L[x]);
}
function readStats() {
 const L = readLog(), tk = todayKey(); let wp = 0, mm = 0, streak = 0; const week = [];
 for (let i = 6; i >= 0; i--) { const k = addDays(tk, -i), e = L[k] || {}; wp += +e.p || 0; week.push([k, +e.p || 0, +e.m || 0]); }
 Object.keys(L).filter(k => k.slice(0, 7) === tk.slice(0, 7)).forEach(k => mm += +L[k].m || 0);
 let k = tk; if (!L[k] || !(+L[k].p || +L[k].m)) k = addDays(tk, -1);
 while (L[k] && (+L[k].p || +L[k].m)) { streak++; k = addDays(k, -1); }
 const yr = tk.slice(0, 4), fin = shelfL().filter(b => b.st === 'done' && b.kind !== 'article' && String(b.done || (b.last ? key(new Date(b.last)) : b.added || '')).slice(0, 4) === yr).length;
 return {wp, mm, streak, week, fin, goal:+S.settings.readGoal || 12};
}
var bkPct = b => b.st === 'done' ? 100 : Math.min(100, Math.max(0, Math.round(b.pct || 0)));
function bkLine(b) {
 if (b.kind === 'article') return b.st === 'done' ? 'Read' : 'Article to read';
 if (b.st === 'done') return 'Finished' + (b.done ? ' ' + niceDay(b.done) : '');
 if (b.st === 'reading') return b.pages ? `Page ${b.pg || 1} of ${b.pages}` : b.pct ? b.pct + '% read' : 'Started';
 return 'Want to read';
}
function minsLeft(b) { if (!b.pages || !b.pg) return ''; const left = Math.max(0, b.pages - b.pg), m = Math.round(left * (+S.settings.minPerPage || 2)); return m < 60 ? `about ${Math.max(1, m)} min left` : `about ${Math.round(m / 6) / 10} h left`; }
function cover2(b, cls) {
 const u = coverURL(b), h = hue(b.t);
 return `<span class="cv2 ${cls || ''} ${b.kind === 'article' ? 'art' : ''}" style="--h:${h}"><span class="cvf"><b>${esc(clip(b.t, 56))}</b>${b.a ? `<small>${esc(clip(b.a, 30))}</small>` : ''}</span>${u && b.kind !== 'article' ? `<img src="${esc(u)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>`;
}
function libSort(L) {
 const v = [...L];
 if (LV.sort === 'title') v.sort((a, b) => a.t.localeCompare(b.t));
 else if (LV.sort === 'progress') v.sort((a, b) => bkPct(b) - bkPct(a) || (b.last || 0) - (a.last || 0));
 else v.sort((a, b) => (b.last || 0) - (a.last || 0) || String(b.added || '').localeCompare(String(a.added || '')));
 return v;
}
function bkTile(b) {
 const p = bkPct(b), n = (b.hl || []).length;
 return `<div class="bk2 ${b.st}"><button class="bk2c" data-x="bkGo" data-id="${b.id}" aria-label="${esc(b.t)}, ${esc(bkLine(b))}">${cover2(b)}${b.st === 'reading' ? `<i class="bk2p"><i style="width:${p}%"></i></i>` : ''}${b.st === 'done' ? `<em class="bk2d">${icon('check')}</em>` : ''}${n ? `<em class="bk2n">${icon('hl')}${n}</em>` : ''}</button><button class="bk2m" data-x="bkOpen" data-id="${b.id}" aria-label="Details for ${esc(b.t)}">&#8943;</button><b class="bk2t">${esc(b.t)}</b><small class="bk2a">${esc(b.a || shc(b.cat)[1])}</small><small class="bk2s">${esc(b.st === 'reading' && b.pages ? p + '% · p. ' + (b.pg || 1) + '/' + b.pages : bkLine(b))}</small></div>`;
}
function bkRow(b) {
 const p = bkPct(b);
 return `<div class="bkr ${b.st}"><button class="bkrm" data-x="bkGo" data-id="${b.id}">${cover2(b, 'xs')}<span class="bkrt"><b>${esc(b.t)}</b><small>${esc(b.a || shc(b.cat)[1])}</small>${b.st === 'reading' ? `<span class="bkrp"><i><i style="width:${p}%"></i></i><em>${p}%</em></span>` : ''}<small class="bkrs">${esc(bkLine(b))}${(b.hl || []).length ? ' · ' + b.hl.length + ' highlight' + (b.hl.length > 1 ? 's' : '') : ''}</small></span></button><button class="ic xs" data-x="bkOpen" data-id="${b.id}" aria-label="Details for ${esc(b.t)}">&#8943;</button></div>`;
}
renderLibrary = function () {
 if (!NEWREADY || !$('#libShelf')) return;
 try { libRender34(); }
 catch (e) {
  console.error('library', e);
  try { const L = shelfL(); $('#libShelf').innerHTML = L.length ? `<div class="bkgrid">${L.map(b => { try { return bkTile(b); } catch (x) { return ''; } }).join('')}</div>` : ''; } catch (x) {}
 }
 try { renderLibRes(); } catch (e) {} try { renderRec(); } catch (e) {}
};
function libRender34() {
 try { migrateSaved(); } catch (e) {}
 shelfL().forEach(b => { if (b && typeof b.t !== 'string') b.t = String(b.t || b.title || 'Untitled'); });
 const L = shelfL(), bks = L.filter(b => b.kind !== 'article'), rd = L.filter(b => b.st === 'reading'), st = readStats();
 $('#libSum').textContent = L.length ? `${bks.length} book${bks.length === 1 ? '' : 's'}${L.length > bks.length ? ', ' + (L.length - bks.length) + ' article' + (L.length - bks.length > 1 ? 's' : '') : ''} · ${rd.length} reading · ${st.fin} finished this year` : 'Your books, your progress and your notes in one place.';
 // reading now
 const cr = libSort(rd).sort((a, b) => (b.last || 0) - (a.last || 0));
 $('#libNow').hidden = !cr.length;
 $('#libNowL').innerHTML = cr.map(b => `<div class="now2" style="--h:${hue(b.t)}"><button class="now2c" data-x="bkGo" data-id="${b.id}" aria-label="Continue ${esc(b.t)}">${cover2(b, 'md')}</button><div class="now2t"><em>Continue reading</em><b>${esc(b.t)}</b><small>${esc(b.a || shc(b.cat)[1])}</small><span class="now2p"><i style="width:${bkPct(b)}%"></i></span><small class="now2s">${esc(bkLine(b))} · ${bkPct(b)}%${minsLeft(b) ? ' · ' + minsLeft(b) : ''}</small><div class="now2b"><button class="btn sm p" data-x="bkGo" data-id="${b.id}">${icon('play')} Resume</button>${(b.hl || []).length || (b.bm || []).length ? `<button class="btn sm" data-x="bkNotes" data-id="${b.id}">${icon('hl')} ${(b.hl || []).length + (b.bm || []).length}</button>` : ''}</div></div></div>`).join('');
 // stats
 const C = 2 * Math.PI * 26, gp = Math.min(1, st.fin / Math.max(1, st.goal)), mx = Math.max(1, ...st.week.map(w => w[1]));
 $('#libStats').innerHTML = `<button class="lgoal" data-x="libGoal" aria-label="Reading goal ${st.fin} of ${st.goal} books, tap to change"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" class="tr"/><circle cx="32" cy="32" r="26" class="fg" stroke-dasharray="${(gp * C).toFixed(1)} ${C.toFixed(1)}"/></svg><span><b>${st.fin}<small>/${st.goal}</small></b><small>${todayKey().slice(0, 4)} goal</small></span></button>
  <div class="lst"><b>${st.wp}</b><small>pages this week</small></div><div class="lst"><b>${st.streak}</b><small>day streak</small></div><div class="lst"><b>${st.mm >= 60 ? Math.floor(st.mm / 60) + 'h ' + Math.round(st.mm % 60) + 'm' : Math.round(st.mm) + 'm'}</b><small>read this month</small></div>
  <div class="lweek" aria-label="Pages read in the last 7 days">${st.week.map(w => `<span title="${esc(niceDay(w[0]))}: ${w[1]} pages"><i style="height:${Math.max(4, Math.round(w[1] / mx * 100))}%" class="${w[1] ? 'on' : ''}"></i><small>${fromKey(w[0]).toLocaleDateString('en-US', {weekday:'narrow'})}</small></span>`).join('')}</div>`;
 // shelf controls
 const cnt = s => L.filter(b => s === 'all' || b.st === s).length;
 $('#libSt').innerHTML = [['all', 'All'], ['reading', 'Reading'], ['want', 'To read'], ['done', 'Finished']].map(s => `<button data-x="libSt" data-s="${s[0]}" class="${LIB.st === s[0] ? 'on' : ''}" role="tab" aria-selected="${LIB.st === s[0]}">${s[1]}<em>${cnt(s[0])}</em></button>`).join('');
 const cats = SHC.filter(c => L.some(b => b.cat === c[0]));
 $('#libCats').hidden = cats.length < 2;
 $('#libCats').innerHTML = [['all', 'All shelves'], ...cats].map(c => `<button data-x="libCat" data-c="${c[0]}" class="${LIB.cat === c[0] ? 'on' : ''}">${esc(c[1])}</button>`).join('');
 $$('#libTools [data-x=libView]').forEach(b => b.classList.toggle('on', b.dataset.v === LV.view));
 $('#libSort').value = LV.sort;
 const F = libSort(L.filter(b => (LIB.st === 'all' || b.st === LIB.st) && (LIB.cat === 'all' || b.cat === LIB.cat)));
 let h;
 if (!L.length) h = `<div class="lempty">${icon('book')}<p><b>Start your library.</b> Upload a PDF or EPUB, find a free book, or add one by title. Your place, highlights and notes are kept for every book.</p><div class="row lerow"><label class="btn sm p">${icon('upload')} Upload<input type="file" class="libFile2" accept=".pdf,.epub,application/pdf,application/epub+zip" multiple hidden></label><button class="btn sm" data-x="libFindOpen">${icon('srch')} Find free books</button></div></div>`;
 else if (!F.length) h = '<p class="empty">No books here yet.</p>';
 else h = LV.view === 'list' ? `<div class="bklist">${F.map(bkRow).join('')}</div>` : `<div class="bkgrid">${F.map(bkTile).join('')}</div>`;
 $('#libShelf').innerHTML = h;
}
function goalSheet() {
 sheet('Reading goal', `<form id="goalBkF" class="xform"><label class="xlab">Books to finish in ${todayKey().slice(0, 4)}<input name="g" type="number" min="1" max="365" value="${+S.settings.readGoal || 12}" inputmode="numeric"></label><label class="xlab">Minutes you usually need per page (for "time left")<input name="m" type="number" min="0.5" max="15" step="0.5" value="${+S.settings.minPerPage || 2}" inputmode="decimal"></label><button class="btn p wide">Save</button></form>`);
}
/* ---------------- reader ---------------- */
RD.chrome = true; RD.theme = (() => { try { return localStorage.getItem('rdTheme') || 'auto'; } catch (e) { return 'auto'; } })();
RD.fit = 1; RD.lastPg = 0; RD.active = 0;
readerShell = function (b) {
 const r = $('#reader'); r.hidden = false; document.body.classList.add('reading'); r.classList.remove('immersive');
 $('#rdT').textContent = b.t; $('#rdA').textContent = b.a || shc(b.cat)[1];
 $('#rdNav').hidden = true; $('#rdInfo').textContent = ''; $('#rdBar i').style.width = bkPct(b) + '%';
 $('#rdSave').hidden = !(b.ia && !OFF.has(b.id)); $('#rdSave').dataset.id = b.id;
 $('#rdExt').hidden = !b.ia; if (b.ia) $('#rdExt').href = 'https://archive.org/details/' + encodeURIComponent(b.ia);
 ['rdToc', 'rdNotes', 'rdAa', 'rdMark'].forEach(id => { $('#' + id).hidden = true; });
 $('#rdSel').hidden = true; $('#rdEnd').hidden = true;
 rdThemeApply();
 if (!history.state || !history.state.reader) history.pushState({reader:1}, '');
 RD.lastPg = 0; RD.t0 = Date.now(); RD.active = Date.now();
};
function rdTools(on) { ['rdToc', 'rdNotes', 'rdAa', 'rdMark'].forEach(id => { $('#' + id).hidden = !on; }); }
function rdThemeApply() {
 const t = RD.theme === 'auto' ? (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light') : RD.theme;
 $('#reader').dataset.rt = t;
 if (RD.rend) epTheme();
}
openPDF = async function (b, blob) {
 $('#rdBody').innerHTML = '<p class="loading rdload">Opening</p>';
 try { const lib = await needPDF(); const data = new Uint8Array(await blob.arrayBuffer()); RD.pdf = await lib.getDocument({data}).promise; }
 catch (e) { if (RD.b === b) $('#rdBody').innerHTML = '<div class="rdmsg"><p>Could not open this PDF. The file may be damaged, or the reader could not load. Check your connection the first time you open a PDF.</p></div>'; return; }
 if (RD.b !== b) return;
 RD.kind = 'pdf'; RD.n = RD.pdf.numPages; RD.pg = Math.min(Math.max(1, b.pg || 1), RD.n); RD.lastPg = RD.pg;
 $('#rdBody').innerHTML = '<div class="pdfwrap" id="pdfWrap"><div class="pdfpage" id="pdfPage"><canvas id="rdCanvas"></canvas><div class="hlLayer" id="hlLayer"></div><div class="textLayer" id="txtLayer"></div></div></div>';
 $('#rdNav').hidden = false; rdTools(true);
 await pdfShow();
 if (b.pg > 1) toast(`Picking up at page ${RD.pg} of ${RD.n}`);
 RD.outline = null; pdfOutline(b);
};
async function pdfOutline(b) {
 try {
  const ol = await RD.pdf.getOutline(); if (!ol || RD.b !== b) { RD.outline = []; return; }
  let n = 0; const res = async (items, lv) => { const out = []; for (const it of items) { if (n++ > 400) break; let pg = null; try { let d = it.dest; if (typeof d === 'string') d = await RD.pdf.getDestination(d); if (Array.isArray(d) && d[0]) pg = (typeof d[0] === 'object' ? await RD.pdf.getPageIndex(d[0]) : +d[0]) + 1; } catch (e) {} out.push({t:it.title || '', pg, lv, kids:it.items && it.items.length && lv < 3 ? await res(it.items, lv + 1) : []}); } return out; };
  RD.outline = await res(ol, 0);
 } catch (e) { RD.outline = []; }
}
pdfShow = async function () {
 if (!RD.pdf) return; const b = RD.b, tok = ++RD.tok, page = await RD.pdf.getPage(RD.pg), wrap = $('#pdfWrap'), cv = $('#rdCanvas'), pg = $('#pdfPage'); if (!cv || tok !== RD.tok) return;
 const vp0 = page.getViewport({scale:1}), avail = Math.max(200, Math.min(wrap.clientWidth - 20, 860));
 const fitW = Math.min(avail / vp0.width, 2.6), sc = fitW * (RD.zoom || 1), dpr = Math.min(window.devicePixelRatio || 1, 2.5), vpCss = page.getViewport({scale:sc}), vp = page.getViewport({scale:sc * dpr});
 if (RD.task) { try { RD.task.cancel(); } catch (e) {} }
 const off = document.createElement('canvas'); off.width = Math.round(vp.width); off.height = Math.round(vp.height);
 RD.task = page.render({canvasContext:off.getContext('2d'), viewport:vp});
 try { await RD.task.promise; } catch (e) { return; }
 if (tok !== RD.tok) return;
 const W2 = Math.round(vpCss.width), H2 = Math.round(vpCss.height);
 cv.width = off.width; cv.height = off.height; cv.style.width = W2 + 'px'; cv.style.height = H2 + 'px'; cv.getContext('2d').drawImage(off, 0, 0);
 pg.style.width = W2 + 'px'; pg.style.height = H2 + 'px';
 const tl = $('#txtLayer'); tl.innerHTML = ''; tl.style.setProperty('--scale-factor', sc);
 try { const tc = await page.getTextContent(); if (tok !== RD.tok) return; const task = window.pdfjsLib.renderTextLayer({textContentSource:tc, container:tl, viewport:vpCss, textDivs:[]}); await task.promise; const eoc = document.createElement('div'); eoc.className = 'endOfContent'; tl.appendChild(eoc); RD.hasText = tc.items.length > 0; } catch (e) { RD.hasText = false; }
 if (tok !== RD.tok) return;
 hlDraw(); wrap.scrollTop = 0; wrap.scrollLeft = 0; rdProg(RD.pg, RD.n);
 RD.pdf.getPage(Math.min(RD.n, RD.pg + 1)).catch(() => {});
};
function hlDraw() {
 const L = $('#hlLayer'), b = RD.b; if (!L || !b) return;
 L.innerHTML = (b.hl || []).filter(h => h.pg === RD.pg && h.r).map(h => h.r.map(r => `<i class="hlr" data-hl="${h.id}" style="left:${(r[0] * 100).toFixed(3)}%;top:${(r[1] * 100).toFixed(3)}%;width:${(r[2] * 100).toFixed(3)}%;height:${(r[3] * 100).toFixed(3)}%;--c:${hlc(h.c)}">${h.n && r === h.r[0] ? '<b class="hln"></b>' : ''}</i>`).join('')).join('');
 $('#rdMark').classList.toggle('on', (b.bm || []).includes(RD.kind === 'pdf' ? RD.pg : -1));
}
rdProg = function (p, n, pct) {
 const b = RD.b; if (!b) return;
 if (n) { b.pg = p; b.pages = n; b.pct = Math.round(100 * p / n); } else if (pct != null) b.pct = pct;
 const label = n ? `Page ${p} of ${n}` : (RD.locN ? `${RD.locI || 1} of ${RD.locN}` : '') + (b.pct ? (RD.locN ? ' · ' : '') + b.pct + '%' : '');
 $('#rdInfo').textContent = label + (n && minsLeft(b) ? ' · ' + minsLeft(b) : '');
 $('#rdBar i').style.width = Math.min(100, b.pct || 0) + '%';
 $('#rdPrev').disabled = n ? p <= 1 : false; $('#rdNext').disabled = n ? p >= n : false;
 // pages read today (forward moves only)
 if (n && RD.lastPg && p === RD.lastPg + 1) logRead(1, 0);
 if (n) RD.lastPg = p;
 RD.active = Date.now(); b.last = Date.now();
 if ((n && p >= n) || (!n && (b.pct || 0) >= 99)) { if (b.st !== 'done') $('#rdEnd').hidden = false; }
 clearTimeout(RD.sv); RD.sv = setTimeout(() => touch('settings'), 1500);
};
setInterval(() => { if (RD.b && !$('#reader').hidden && !document.hidden && Date.now() - RD.active < 180000) logRead(0, 0.5); }, 30000);
openEPUB = async function (b, blob) {
 $('#rdBody').innerHTML = '<p class="loading rdload">Opening</p>';
 try {
  const ePub = await needEPUB(); const buf = await blob.arrayBuffer(); if (RD.b !== b) return;
  RD.ep = ePub(buf); $('#rdBody').innerHTML = '<div id="epubView" class="epv"></div>';
  RD.rend = RD.ep.renderTo('epubView', {width:'100%', height:'100%', flow:'paginated', spread:'none', allowScriptedContent:false});
  epTheme(); await RD.rend.display(b.cfi || undefined);
 } catch (e) { if (RD.b === b) $('#rdBody').innerHTML = '<div class="rdmsg"><p>Could not open this EPUB. The file may be damaged, or the reader could not load.</p></div>'; return; }
 if (RD.b !== b) return;
 RD.kind = 'epub'; $('#rdNav').hidden = false; rdTools(true); RD.locN = 0;
 
 (b.hl || []).filter(h => h.cfi).forEach(h => { try { RD.rend.annotations.highlight(h.cfi, {id:h.id}, () => hlEdit(h.id), 'ehl', {fill:hlc(h.c), 'fill-opacity':'0.38', 'mix-blend-mode':'multiply'}); } catch (e) {} });
 RD.rend.on('relocated', loc => {
  if (RD.b !== b || !loc || !loc.start) return; b.cfi = loc.start.cfi; const L = RD.ep.locations;
  if (L && L.length()) { RD.locN = L.length(); RD.locI = L.locationFromCfi(loc.start.cfi) + 1; const prevI = RD.lastLoc || 0; if (RD.locI === prevI + 1) logRead(1, 0); RD.lastLoc = RD.locI; }
  rdProg(0, 0, L && L.length() ? Math.round(100 * L.percentageFromCfi(loc.start.cfi)) : b.pct || 0);

  $('#rdMark').classList.toggle('on', (b.bm || []).some(x => x.cfi === b.cfi));
 });
 RD.rend.on('selected', (cfi, contents) => { RD.epSel = {cfi, contents}; RD.ep.getRange(cfi).then(r => { RD.epSel.text = r ? r.toString() : ''; selBar(null, true); }).catch(() => {}); });
 RD.rend.on('keyup', e => { if (e.key === 'ArrowRight') rdGo(1); if (e.key === 'ArrowLeft') rdGo(-1); });
 let tx = null; RD.rend.on('touchstart', e => { tx = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].screenX : null; });
 RD.rend.on('touchend', e => { if (tx == null || !e.changedTouches || !e.changedTouches[0]) return; const dx = e.changedTouches[0].screenX - tx; if (Math.abs(dx) > 60) rdGo(dx < 0 ? 1 : -1); tx = null; });
 RD.ep.ready.then(() => RD.ep.locations.generate(1200)).then(() => { if (RD.b === b && RD.rend && RD.rend.location) { RD.locN = RD.ep.locations.length(); RD.locI = RD.ep.locations.locationFromCfi(RD.rend.location.start.cfi) + 1; RD.lastLoc = RD.locI; b.pages = RD.locN; b.pg = RD.locI; rdProg(0, 0, Math.round(100 * RD.ep.locations.percentageFromCfi(RD.rend.location.start.cfi))); } }).catch(() => {});
 if (b.cfi) toast(`Picking up where you left off${b.pct ? ' (' + b.pct + '%)' : ''}`);
};
epTheme = function () {
 if (!RD.rend) return; const t = $('#reader').dataset.rt || 'light';
 const col = {light:['#1d1b2e', '#fffdf8'], sepia:['#3b2f22', '#f4ecd8'], dark:['#e6e3ee', '#17161f']}[t] || ['#1d1b2e', '#fffdf8'];
 RD.rend.themes.override('color', col[0]); RD.rend.themes.override('background', col[1]);
 RD.rend.themes.override('font-family', RD.ff === 'sans' ? 'Manrope, system-ui, sans-serif' : 'Georgia, "Times New Roman", serif');
 RD.rend.themes.override('line-height', String(RD.lh || 1.6));
 RD.rend.themes.fontSize((RD.fs || 100) + '%');
};
rdGo = function (d) {
 hideSel();
 if (RD.kind === 'pdf' && RD.pdf) { const p = RD.pg + d; if (p < 1 || p > RD.n) return; RD.pg = p; pdfShow(); }
 else if (RD.kind === 'epub' && RD.rend) { if (d > 0) RD.rend.next(); else RD.rend.prev(); }
};
function rdJump(p) { if (RD.kind !== 'pdf' || !RD.pdf) return; p = Math.max(1, Math.min(RD.n, Math.round(p))); RD.lastPg = 0; RD.pg = p; pdfShow(); }
rdZoom = function (d) {
 if (RD.kind === 'pdf') { RD.zoom = Math.min(3, Math.max(.6, Math.round(((RD.zoom || 1) + d * .2) * 10) / 10)); pdfShow(); }
 else if (RD.kind === 'epub') { RD.fs = Math.min(180, Math.max(70, (RD.fs || 100) + d * 10)); epTheme(); }
 const z = $('#aaZoom'); if (z) z.textContent = RD.kind === 'pdf' ? Math.round((RD.zoom || 1) * 100) + '%' : (RD.fs || 100) + '%';
};
var _rc28 = readerClose;
readerClose = function (fromPop) { hideSel(); $('#rdEnd').hidden = true; closeSheet(); _rc28(fromPop); };
/* ---------- selection, highlights and notes ---------- */
function selRects() {
 const sel = getSelection(); if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
 const pg = $('#pdfPage'), tl = $('#txtLayer'); if (!pg || !tl || !tl.contains(sel.anchorNode) || !tl.contains(sel.focusNode)) return null;
 const R = pg.getBoundingClientRect(), rs = [...sel.getRangeAt(0).getClientRects()].filter(r => r.width > 1 && r.height > 1);
 if (!rs.length) return null;
 const lines = [];
 rs.forEach(r => { const l = lines.find(x => Math.abs(x.top - r.top) < r.height * 0.5); if (l) { l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); l.top = Math.min(l.top, r.top); l.bottom = Math.max(l.bottom, r.bottom); } else lines.push({left:r.left, right:r.right, top:r.top, bottom:r.bottom}); });
 return {text:sel.toString().replace(/\s+/g, ' ').trim(), rects:lines.map(l => { const x0 = Math.max(0, (l.left - R.left) / R.width), x1 = Math.min(1, (l.right - R.left) / R.width), y0 = Math.max(0, (l.top - R.top) / R.height), y1 = Math.min(1, (l.bottom - R.top) / R.height); return [x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)].map(v => Math.round(v * 10000) / 10000); }).filter(r => r[2] > 0 && r[3] > 0), box:lines[lines.length - 1], top:lines[0]};
}
function selBar(s, ep) {
 const bar = $('#rdSel');
 if (ep) { RD.sel = {ep:true}; bar.hidden = false; bar.style.left = '50%'; bar.style.top = ''; bar.style.bottom = 'calc(84px + env(safe-area-inset-bottom))'; bar.classList.add('fixb'); return; }
 if (!s || !s.text) { hideSel(); return; }
 RD.sel = s; bar.hidden = false; bar.classList.remove('fixb');
 const y = Math.min(window.innerHeight - 120, s.box.bottom + 12), x = Math.max(150, Math.min(window.innerWidth - 150, (s.box.left + s.box.right) / 2));
 bar.style.left = x + 'px'; bar.style.top = y + 'px'; bar.style.bottom = '';
}
function hideSel() { const bar = $('#rdSel'); if (bar) bar.hidden = true; RD.sel = null; }
var selT = 0;
document.addEventListener('selectionchange', () => { if ($('#reader').hidden || RD.kind !== 'pdf') return; clearTimeout(selT); selT = setTimeout(() => { const s = selRects(); if (s && s.text) selBar(s); else if (RD.sel && !RD.sel.ep) hideSel(); }, 260); });
function hlAdd(color, withNote) {
 const b = RD.b, s = RD.sel; if (!b || !s) return;
 let h;
 if (s.ep && RD.epSel) { h = {id:uid(), cfi:RD.epSel.cfi, t:String(RD.epSel.text || '').slice(0, 600), c:color, n:'', at:Date.now(), pct:b.pct || 0}; try { RD.rend.annotations.highlight(h.cfi, {id:h.id}, () => hlEdit(h.id), 'ehl', {fill:hlc(color), 'fill-opacity':'0.38', 'mix-blend-mode':'multiply'}); } catch (e) {} try { RD.epSel.contents.window.getSelection().removeAllRanges(); } catch (e) {} }
 else { h = {id:uid(), pg:RD.pg, r:s.rects, t:s.text.slice(0, 600), c:color, n:'', at:Date.now()}; try { getSelection().removeAllRanges(); } catch (e) {} }
 (b.hl = b.hl || []).push(h); touch('settings'); hideSel(); hlDraw();
 if (withNote) hlEdit(h.id); else toast('Highlighted');
}
function hlEdit(id) {
 const b = RD.b || shelfL().find(x => (x.hl || []).some(h => h.id === id)); const h = b && (b.hl || []).find(x => x.id === id); if (!h) return;
 sheet('Highlight', `<form id="hlF" class="xform" data-b="${b.id}" data-h="${h.id}"><blockquote class="hlq" style="--c:${hlc(h.c)}">${esc(h.t || '')}</blockquote><div class="hlcs">${HLC.map(c => `<label><input type="radio" name="c" value="${c[0]}" ${h.c === c[0] ? 'checked' : ''}><i style="--c:${c[1]}" title="${c[2]}"></i></label>`).join('')}</div><label class="xlab">Your note<textarea name="n" rows="4" maxlength="2000" placeholder="What does this mean for your work?">${esc(h.n || '')}</textarea></label><button class="btn p wide">Save</button><div class="row" style="justify-content:space-between"><button type="button" class="linkb" data-x="hlCopy" data-b="${b.id}" data-h="${h.id}">Copy quote</button><button type="button" class="linkb danger" data-x="hlDel" data-b="${b.id}" data-h="${h.id}">Delete highlight</button></div></form>`);
}
function notesSheet(b, tab) {
 b = b || RD.b; if (!b) return; tab = tab || 'hl';
 const H = [...(b.hl || [])].sort((x, y) => (x.pg || 0) - (y.pg || 0) || (x.pct || 0) - (y.pct || 0) || x.at - y.at), M = b.bm || [];
 const where = h => h.pg ? 'Page ' + h.pg : (h.pct != null ? h.pct + '%' : '');
 sheet('Notes and highlights', `<div class="cseg ntabs"><button data-x="ntab" data-t="hl" data-b="${b.id}" class="${tab === 'hl' ? 'on' : ''}">Highlights ${H.length}</button><button data-x="ntab" data-t="bm" data-b="${b.id}" class="${tab === 'bm' ? 'on' : ''}">Bookmarks ${M.length}</button></div>
  ${tab === 'hl' ? (H.length ? `<div class="nlist">${H.map(h => `<div class="nit" style="--c:${hlc(h.c)}"><button class="nitb" data-x="hlGo" data-b="${b.id}" data-h="${h.id}"><small>${esc(where(h))}</small><q>${esc(clip(h.t || '', 280))}</q>${h.n ? `<span class="nnote">${icon('note')} ${esc(h.n)}</span>` : ''}</button><button class="ic xs" data-x="hlEditB" data-h="${h.id}" aria-label="Edit">${icon('note')}</button></div>`).join('')}</div><button class="btn wide" data-x="hlExport" data-b="${b.id}">${icon('copy')} Copy all highlights and notes</button>` : `<div class="lempty sm">${icon('hl')}<p>Select text on a page, then pick a colour to highlight it or add a note.</p></div>`)
   : (M.length ? `<div class="nlist">${M.map((m, i) => `<div class="nit bmi"><button class="nitb" data-x="bmGo" data-b="${b.id}" data-i="${i}"><small>${icon('bmk')} ${esc(typeof m === 'number' ? 'Page ' + m : (m.pct || 0) + '%')}</small>${m.t ? `<q>${esc(m.t)}</q>` : ''}</button><button class="ic xs" data-x="bmDel" data-b="${b.id}" data-i="${i}" aria-label="Remove bookmark">&times;</button></div>`).join('')}</div>` : `<div class="lempty sm">${icon('bmk')}<p>Tap the bookmark at the top while reading to keep a page.</p></div>`)}`, 'notesheet');
}
function tocSheet() {
 const b = RD.b; if (!b) return;
 if (RD.kind === 'pdf') {
  const O = RD.outline;
  const row = it => `<button class="tocit lv${it.lv} ${it.pg && it.pg <= RD.pg && !O.flat ? '' : ''}" data-x="tocGo" data-p="${it.pg || ''}" ${it.pg ? '' : 'disabled'}><span>${esc(it.t)}</span><small>${it.pg || ''}</small></button>${it.kids.map(row).join('')}`;
  sheet('Contents', `${O === null ? '<p class="loading">Reading the contents</p>' : O.length ? `<div class="toc">${O.map(row).join('')}</div>` : `<p class="note" style="margin:0">This PDF has no table of contents. Jump to a page instead.</p>`}<form id="pgGoF" class="row" style="gap:8px;margin-top:12px"><input name="p" type="number" min="1" max="${RD.n}" placeholder="Page (1 to ${RD.n})" inputmode="numeric" style="flex:1"><button class="btn">Go</button></form>`, 'tocsheet');
  if (O === null) setTimeout(() => { if ($('#xsheet.tocsheet') && RD.outline !== null) tocSheet(); }, 900);
 } else if (RD.kind === 'epub') {
  RD.ep.loaded.navigation.then(nav => {
   const row = (it, lv) => `<button class="tocit lv${lv}" data-x="tocHref" data-h="${esc(it.href)}"><span>${esc((it.label || '').trim())}</span></button>${(it.subitems || []).map(s => row(s, lv + 1)).join('')}`;
   sheet('Contents', nav.toc && nav.toc.length ? `<div class="toc">${nav.toc.map(t => row(t, 0)).join('')}</div>` : '<p class="note">This book has no table of contents.</p>', 'tocsheet');
  }).catch(() => sheet('Contents', '<p class="note">Could not read the contents.</p>'));
 }
}
function aaSheet() {
 const pdf = RD.kind === 'pdf', t = RD.theme;
 sheet('Display', `<p class="xl">Page colour</p><div class="rthemes">${[['auto', 'Match app'], ['light', 'Light'], ['sepia', 'Sepia'], ['dark', 'Dark']].map(x => `<button data-x="rdTheme" data-t="${x[0]}" class="rth ${x[0]} ${t === x[0] ? 'on' : ''}"><i></i>${x[1]}</button>`).join('')}</div>
  <p class="xl">${pdf ? 'Zoom' : 'Text size'}</p><div class="row aarow"><button class="btn" data-x="rdZout" aria-label="Smaller">A&minus;</button><b id="aaZoom">${pdf ? Math.round((RD.zoom || 1) * 100) + '%' : (RD.fs || 100) + '%'}</b><button class="btn" data-x="rdZin" aria-label="Larger">A+</button>${pdf ? '<button class="btn sm" data-x="rdFit">Fit width</button>' : ''}</div>
  ${pdf ? '' : `<p class="xl">Font</p><div class="rthemes">${[['serif', 'Serif'], ['sans', 'Sans']].map(x => `<button data-x="rdFont" data-f="${x[0]}" class="rth ${(RD.ff || 'serif') === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div><p class="xl">Line spacing</p><div class="rthemes">${[[1.4, 'Tight'], [1.6, 'Normal'], [1.9, 'Airy']].map(x => `<button data-x="rdLh" data-l="${x[0]}" class="rth ${(RD.lh || 1.6) === x[0] ? 'on' : ''}">${x[1]}</button>`).join('')}</div>`}
  <p class="note" style="margin:8px 0 0">Tip: tap the middle of the page to hide the bars; tap the left or right edge to turn pages.</p>`);
}
function bmToggle() {
 const b = RD.b; if (!b) return; b.bm = b.bm || [];
 if (RD.kind === 'pdf') { const i = b.bm.indexOf(RD.pg); if (i >= 0) { b.bm.splice(i, 1); toast('Bookmark removed'); } else { b.bm.push(RD.pg); b.bm.sort((x, y) => x - y); toast('Page ' + RD.pg + ' bookmarked'); } }
 else if (RD.kind === 'epub' && b.cfi) { const i = b.bm.findIndex(x => x.cfi === b.cfi); if (i >= 0) { b.bm.splice(i, 1); toast('Bookmark removed'); } else { b.bm.push({cfi:b.cfi, pct:b.pct || 0}); toast('Bookmarked'); } }
 touch('settings'); hlDraw(); $('#rdMark').classList.toggle('on', RD.kind === 'pdf' ? b.bm.includes(RD.pg) : b.bm.some(x => x.cfi === b.cfi));
}
function bkGo(b) {
 if (!b) return;
 if (canRead(b) || b.kind === 'article') { RD.pendingHl = null; bkRead(b); } else bookSheet(b);
}
async function bkNotesOpen(b, then) {
 // open the book (if needed) and then go to a highlight or bookmark
 if (RD.b !== b) { await bkRead(b); let n = 0; while (RD.b === b && !RD.kind && n++ < 40) await new Promise(r => setTimeout(r, 150)); }
 if (RD.b === b) then();
}
/* ---------- events ---------- */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]');
 // taps on the page: highlights, turning pages, hiding bars
 if (!b && !$('#reader').hidden && RD.kind === 'pdf' && e.target.closest('#pdfWrap')) {
  const sel = getSelection(); if (sel && !sel.isCollapsed) return;
  const pg = $('#pdfPage'), R = pg.getBoundingClientRect(), x = (e.clientX - R.left) / R.width, y = (e.clientY - R.top) / R.height;
  const hit = (RD.b.hl || []).find(h => h.pg === RD.pg && (h.r || []).some(r => x >= r[0] && x <= r[0] + r[2] && y >= r[1] - 0.004 && y <= r[1] + r[3] + 0.004));
  if (hit) hlEdit(hit.id);
  return;
 }
 if (!b) return;
 const x = b.dataset.x, BK = id => shelfL().find(y => y.id === id);
 switch (x) {
  case 'bkGo': bkGo(BK(b.dataset.id)); return;
  case 'bkNotes': notesSheet(BK(b.dataset.id)); return;
  case 'libView': LV.view = b.dataset.v; lvSave(); renderLibrary(); return;
  case 'libGoal': goalSheet(); return;
  case 'libFindOpen': { const f = $('#libFind'); f.hidden = !f.hidden; if (!f.hidden) setTimeout(() => $('#libQ').focus(), 50); return; }
  case 'rdToc': tocSheet(); return;
  case 'rdNotes': notesSheet(); return;
  case 'rdAa': aaSheet(); return;
  case 'rdMark': bmToggle(); return;
  case 'rdTheme': RD.theme = b.dataset.t; try { localStorage.setItem('rdTheme', RD.theme); } catch (er) {} rdThemeApply(); $$('#xsheet [data-x=rdTheme]').forEach(y => y.classList.toggle('on', y === b)); return;
  case 'rdFont': RD.ff = b.dataset.f; epTheme(); $$('#xsheet [data-x=rdFont]').forEach(y => y.classList.toggle('on', y === b)); return;
  case 'rdLh': RD.lh = +b.dataset.l; epTheme(); $$('#xsheet [data-x=rdLh]').forEach(y => y.classList.toggle('on', y === b)); return;
  case 'rdFit': RD.zoom = 1; pdfShow(); { const z = $('#aaZoom'); if (z) z.textContent = '100%'; } return;
  case 'selHl': hlAdd(b.dataset.c); return;
  case 'selNote': hlAdd('y', true); return;
  case 'selCopy': { const t = RD.sel && (RD.sel.ep ? (RD.epSel || {}).text : RD.sel.text); if (t) { try { navigator.clipboard.writeText(t); toast('Copied'); } catch (er) {} } hideSel(); return; }
  case 'tocGo': if (b.dataset.p) { closeSheet(); rdJump(+b.dataset.p); } return;
  case 'tocHref': closeSheet(); if (RD.rend) RD.rend.display(b.dataset.h); return;
  case 'ntab': notesSheet(BK(b.dataset.b), b.dataset.t); return;
  case 'hlEditB': hlEdit(b.dataset.h); return;
  case 'hlGo': { const bk = BK(b.dataset.b), h = bk && (bk.hl || []).find(y => y.id === b.dataset.h); if (!h) return; closeSheet(); bkNotesOpen(bk, () => { if (h.pg) rdJump(h.pg); else if (h.cfi && RD.rend) RD.rend.display(h.cfi); }); return; }
  case 'bmGo': { const bk = BK(b.dataset.b), m = bk && (bk.bm || [])[+b.dataset.i]; if (m == null) return; closeSheet(); bkNotesOpen(bk, () => { if (typeof m === 'number') rdJump(m); else if (m.cfi && RD.rend) RD.rend.display(m.cfi); }); return; }
  case 'bmDel': { const bk = BK(b.dataset.b); if (!bk) return; bk.bm.splice(+b.dataset.i, 1); touch('settings'); notesSheet(bk, 'bm'); hlDraw(); return; }
  case 'hlDel': { const bk = BK(b.dataset.b); if (!bk) return; const h = (bk.hl || []).find(y => y.id === b.dataset.h); bk.hl = (bk.hl || []).filter(y => y.id !== b.dataset.h); if (h && h.cfi && RD.rend) { try { RD.rend.annotations.remove(h.cfi, 'highlight'); } catch (er) {} } touch('settings'); closeSheet(); hlDraw(); toast('Highlight deleted'); return; }
  case 'hlCopy': { const bk = BK(b.dataset.b), h = bk && (bk.hl || []).find(y => y.id === b.dataset.h); if (h) { try { navigator.clipboard.writeText(`"${h.t}" (${bk.t}${bk.a ? ', ' + bk.a : ''}${h.pg ? ', p. ' + h.pg : ''})`); toast('Quote copied'); } catch (er) {} } return; }
  case 'hlExport': { const bk = BK(b.dataset.b); if (!bk) return; const txt = `${bk.t}${bk.a ? ' by ' + bk.a : ''}\n\n` + [...(bk.hl || [])].sort((p, q) => (p.pg || 0) - (q.pg || 0)).map(h => `${h.pg ? 'p. ' + h.pg : (h.pct || 0) + '%'}: "${h.t}"${h.n ? '\n   Note: ' + h.n : ''}`).join('\n\n'); try { navigator.clipboard.writeText(txt); toast('Highlights and notes copied'); } catch (er) { toast('Could not copy on this device'); } return; }
  case 'rdEndYes': { const bk = RD.b; if (!bk) return; bk.st = 'done'; bk.pct = 100; bk.done = todayKey(); touch('settings'); $('#rdEnd').hidden = true; toast('Finished. Well done, masha Allah!'); return; }
  case 'rdEndNo': $('#rdEnd').hidden = true; return;
  case 'msgAlerts': msgAlertsToggle(); return;
 }
});
document.addEventListener('submit', e => {
 const f = e.target;
 if (f.id === 'hlF') { e.preventDefault(); const bk = shelfL().find(y => y.id === f.dataset.b), h = bk && (bk.hl || []).find(y => y.id === f.dataset.h); if (!h) return; h.n = String(f.elements.n.value || '').trim().slice(0, 2000); const c = (f.querySelector('input[name=c]:checked') || {}).value; if (c && c !== h.c) { h.c = c; if (h.cfi && RD.rend) { try { RD.rend.annotations.remove(h.cfi, 'highlight'); RD.rend.annotations.highlight(h.cfi, {id:h.id}, () => hlEdit(h.id), 'ehl', {fill:hlc(c), 'fill-opacity':'0.38', 'mix-blend-mode':'multiply'}); } catch (er) {} } } touch('settings'); closeSheet(); hlDraw(); toast('Saved'); return; }
 if (f.id === 'pgGoF') { e.preventDefault(); const p = +f.elements.p.value; if (p) { closeSheet(); rdJump(p); } return; }
 if (f.id === 'goalBkF') { e.preventDefault(); S.settings.readGoal = Math.max(1, Math.min(365, +f.elements.g.value || 12)); S.settings.minPerPage = Math.max(0.5, Math.min(15, +f.elements.m.value || 2)); touch('settings'); closeSheet(); renderLibrary(); return; }
});
document.addEventListener('change', e => {
 const t = e.target;
 if (t.id === 'libSort') { LV.sort = t.value; lvSave(); renderLibrary(); }
 if (t.classList && t.classList.contains('libFile2')) { if (t.files && t.files.length) libUpload(t.files); t.value = ''; }
 if (t.id === 'rdRange') { if (RD.kind === 'pdf') rdJump(+t.value); else if (RD.kind === 'epub' && RD.ep && RD.ep.locations && RD.ep.locations.length()) RD.rend.display(RD.ep.locations.cfiFromPercentage(+t.value / 100)); }
});
document.addEventListener('input', e => { if (e.target.id === 'rdRange' && RD.kind === 'pdf') $('#rdInfo').textContent = `Go to page ${e.target.value} of ${RD.n}`; });
/* swipe to turn pages on the PDF (when not zoomed in and not selecting text) */
(() => { let sx = null, sy = 0, st = 0; document.addEventListener('touchstart', e => { if ($('#reader').hidden || RD.kind !== 'pdf' || !e.target.closest('#pdfWrap')) { sx = null; return; } const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, {passive:true});
 document.addEventListener('touchend', e => { if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy, w = $('#pdfWrap'); sx = null; const sel = getSelection(); if (sel && !sel.isCollapsed) return; if (Date.now() - st < 700 && Math.abs(dx) > 70 && Math.abs(dy) < 50 && w && w.scrollWidth <= w.clientWidth + 4) rdGo(dx < 0 ? 1 : -1); }, {passive:true}); })();
/* keep finish date when a book is marked finished in its details */
document.addEventListener('submit', e => { if (e.target.id === 'bkF') { const bk = shelfL().find(y => y.id === e.target.dataset.id); setTimeout(() => { if (bk && bk.st === 'done' && !bk.done) { bk.done = todayKey(); touch('settings'); } }, 0); } }, true);
/* ---------- message alerts: notification and vibration ---------- */
var MA = () => ({on:S.settings.msgAlerts !== false, vib:S.settings.msgVibe !== false});
async function msgAlert(c, m) {
 const a = MA(); if (!a.on || !m) return;
 const title = c && c.dm ? (m.name || 'New message') : `${m.name || 'Someone'} in ${c ? c.name : 'a group'}`, body = clip(msgPreview(m), 120);
 if (a.vib && navigator.vibrate) { try { navigator.vibrate([70, 50, 70]); } catch (e) {} }
 if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
  const opt = {body, tag:'chat-' + (c ? c.id : ''), renotify:true, icon:new URL('icon-192.png', location.href).href, badge:new URL('badge-96.png', location.href).href, vibrate:a.vib ? [70, 50, 70] : undefined, data:{url:'./#people', gid:c ? c.id : ''}};
  try { const r = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(); if (r) await r.showNotification(title, opt); else new Notification(title, opt); } catch (e) {}
 }
}
async function msgAlertsToggle() {
 const on = !MA().on || ('Notification' in window && Notification.permission === 'default');
 S.settings.msgAlerts = on; touch('settings');
 if (on && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch (e) {} }
 if (on && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
 msgAlertsUI(); toast(on ? 'Message alerts on' : 'Message alerts off');
}
function msgAlertsUI() {
 const el = $('#maState'); if (!el) return; const a = MA(), p = ('Notification' in window) ? Notification.permission : 'unsupported';
 el.textContent = !a.on ? 'Off' : p === 'granted' ? 'On: notifications when the app is in the background' + (navigator.vibrate ? ', and a vibration' : '') + '.' : p === 'denied' ? 'Notifications are blocked for this site in your browser settings; the app still shows messages inside it' + (navigator.vibrate ? ' and vibrates' : '') + '.' : p === 'unsupported' ? 'This browser has no notifications. On iPhone, add the app to your Home Screen first.' : 'Tap Turn on and allow notifications.';
 $('#maBtn').textContent = a.on && p !== 'default' ? 'Turn off' : 'Turn on';
 const v = $('#maVib'); if (v) { v.checked = a.vib; v.disabled = !navigator.vibrate; }
}
document.addEventListener('change', e => { if (e.target.id === 'maVib') { S.settings.msgVibe = e.target.checked; touch('settings'); if (e.target.checked && navigator.vibrate) { try { navigator.vibrate(60); } catch (er) {} } } });
var _rs31 = renderSettings;
renderSettings = function () { const r = _rs31(); msgAlertsUI(); return r; };
V34 = true;
if (page === 'library') renderLibrary();

if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', ev => { if (ev.data && ev.data.chat && CIRC.list.some(c => c.id === ev.data.chat)) chatOpen(ev.data.chat); });

/* ================= v37: clean text selection in the PDF reader ================= */
/* pdf.js keeps an "end of content" block at the end of the text layer. While a selection is being made it is moved
   next to the moving end of the selection, so dragging between lines selects only what the finger or mouse covers,
   instead of jumping to the whole page. This is the same method pdf.js's own viewer uses. */
(() => {
 let prev = null;
 const tlNow = () => { const t = $('#txtLayer'); return t && !$('#reader').hidden ? t : null; };
 const reset = tl => { const e = tl.querySelector('.endOfContent'); if (e) { if (e !== tl.lastChild) tl.appendChild(e); e.style.width = ''; e.style.height = ''; } tl.classList.remove('selecting'); };
 document.addEventListener('pointerdown', e => { const tl = tlNow(); if (tl && e.target && e.target.closest && e.target.closest('#txtLayer')) tl.classList.add('selecting'); }, true);
 const up = () => { const tl = tlNow(); if (!tl) return; const s = getSelection(); if (!s || s.isCollapsed) { reset(tl); prev = null; } };
 document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
 document.addEventListener('selectionchange', () => {
  const tl = tlNow(); if (!tl) return;
  const s = getSelection();
  if (!s || !s.rangeCount || s.isCollapsed) { reset(tl); prev = null; return; }
  const r = s.getRangeAt(0);
  let inside = false; try { inside = r.intersectsNode(tl); } catch (e) {}
  if (!inside) { reset(tl); prev = null; return; }
  tl.classList.add('selecting');
  let modStart = false;
  try { modStart = !!prev && (r.compareBoundaryPoints(Range.END_TO_END, prev) === 0 || r.compareBoundaryPoints(Range.START_TO_END, prev) === 0); } catch (e) {}
  let a = modStart ? r.startContainer : r.endContainer; if (a && a.nodeType === 3) a = a.parentNode;
  const eoc = tl.querySelector('.endOfContent');
  if (a && eoc && a !== eoc && a !== tl && a.parentElement && tl.contains(a)) {
   eoc.style.width = tl.style.width; eoc.style.height = tl.style.height;
   const ref = modStart ? a : a.nextSibling;
   if (ref !== eoc && eoc.nextSibling !== ref) a.parentElement.insertBefore(eoc, ref);
  }
  prev = r.cloneRange();
 });
})();

/* ================= v37: typing and writing practice ================= */
/* Read an abstract from your own research topics, type it to build speed and accuracy, then write a short summary.
   Speed is counted the usual way: five typed characters make one word. */
var TY = {st:null};
function tyS() {
 const s = S.settings.typing = S.settings.typing && typeof S.settings.typing === 'object' ? S.settings.typing : {};
 s.goal = Math.max(50, Math.min(10000, +s.goal || 300)); s.log = s.log && typeof s.log === 'object' ? s.log : {};
 s.hist = Array.isArray(s.hist) ? s.hist : []; s.used = Array.isArray(s.used) ? s.used : []; return s;
}
const tyDay = k => tyS().log[k || todayKey()] || {w:0, t:0, n:0};
function tyStreak() { const L = tyS().log, d = new Date(); let n = 0; if (!(L[key(d)] && L[key(d)].w > 0)) d.setDate(d.getDate() - 1); while (L[key(d)] && L[key(d)].w > 0 && n < 4000) { n++; d.setDate(d.getDate() - 1); } return n; }
const tyBest = () => tyS().hist.filter(h => h.m === 'type' && h.wpm).reduce((m, h) => Math.max(m, h.wpm), 0);
const tyWords = t => { const m = String(t || '').trim().match(/\S+/g); return m ? m.length : 0; };
function tyClean(s) {
 return String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[\u2018\u2019\u201a\u2032\u0060\u00b4]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"').replace(/[\u2010-\u2015\u2212]/g, '-')
  .replace(/\u2026/g, '...').replace(/\u00b1/g, '+/-').replace(/\u2265/g, '>=').replace(/\u2264/g, '<=').replace(/\u00d7/g, 'x')
  .replace(/[\u00b5\u03bc]/g, 'u').replace(/\u00b0/g, ' degrees ').replace(/\u03b1/g, 'alpha').replace(/\u03b2/g, 'beta').replace(/\u2044/g, '/')
  .replace(/[^\x20-\x7e]/g, ' ').replace(/\s+/g, ' ').replace(/\s+([,.;:)])/g, '$1').trim();
}
/* practice passages written for this app, used when there is no connection or no research topic */
const TY_OWN = [
 {t:'Why reading every day matters', ab:'Reading a little every day builds knowledge faster than reading a lot once a week. Short, regular sessions help the brain connect new ideas with what it already knows. A useful habit is to read one abstract each morning, note the main finding in one sentence, and ask how it could change your own work. Over a year, that small habit adds up to hundreds of papers and a clearer view of your field.'},
 {t:'Typing as a research skill', ab:'Researchers spend many hours writing proposals, papers, emails and notes. Typing quickly and accurately saves that time for thinking. Good typing depends on rhythm more than speed: keep your eyes on the text, press each key with the nearest finger, and correct mistakes as soon as you make them. Speed comes naturally once accuracy is steady above ninety five percent.'},
 {t:'Writing in plain language', ab:'Clear writing uses short sentences, familiar words and one idea per paragraph. Readers should understand the main point after the first sentence. Replace long phrases with simple ones, prefer the active voice, and define every abbreviation the first time you use it. When a draft feels hard to read, read it aloud and cut the words you stumble over.'},
 {t:'Planning a study session', ab:'A focused study session starts with one clear goal, such as finishing a methods section or reading two papers. Put your phone away, set a timer for forty five minutes, and take a short break when it ends. Write down what you finished and the next small step before you stop. That note makes it easy to begin again tomorrow without losing momentum.'},
 {t:'Health information on the internet', ab:'Many people look for health information online before they speak with a nurse or doctor. Good sources explain who wrote the content, when it was last updated and what evidence supports it. Patients may need help judging which websites to trust, especially when the information is not in their first language. Nurses can point patients to reliable sources and talk through what they have read.'},
 {t:'Small habits and big goals', ab:'Large goals, such as writing a dissertation, are easier to reach when they are broken into daily actions. Writing three hundred words a day produces more than one hundred thousand words in a year. The aim is not a perfect page each day but a steady routine. Track what you do, celebrate small progress and adjust the plan when life gets busy.'}
];
const TY_PROMPTS = [
 'Explain the main idea of your research to a friend who is not a researcher. Use plain words and one example.',
 'Describe a problem you saw in practice or in your community, and one question research could ask about it.',
 'Write about a paper you read recently: what did it find, and do you trust the result? Why?',
 'What is one barrier people face when using health technology, and how could a nurse help remove it?',
 'Plan your next week of work: what must be finished, what can wait, and what will you say no to?',
 'Write a short email to your advisor summarising your progress this week and one question you have.',
 'Choose one method you know well and explain when it is the right choice and when it is not.'
];
async function tyPaper(fresh) {
 const s = tyS();
 if (!fresh && s.cur && s.cur.d === todayKey() && s.cur.p && s.cur.p.ab && !s.cur.done) return s.cur.p;
 const tops = ((CUST().topics || []).filter(t => t && t.q)).sort(() => Math.random() - 0.5);
 for (const t of tops.slice(0, 3)) {
  try {
   const j = await getJSON(EU + 'esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=60&term=' + encodeURIComponent('(' + t.q + ') AND hasabstract AND english[la]' + PM_NOT));
   const ids = ((j.esearchresult || {}).idlist || []).filter(id => !s.used.includes(String(id))).sort(() => Math.random() - 0.5).slice(0, 5);
   if (!ids.length) continue;
   const r = await fetch(EU + 'efetch.fcgi?db=pubmed&retmode=xml&id=' + ids.join(',')); if (!r.ok) continue;
   const x = new DOMParser().parseFromString(await r.text(), 'text/xml');
   for (const a of x.querySelectorAll('PubmedArticle')) {
    const g = q => ((a.querySelector(q) || {}).textContent || '').trim();
    const ab = tyClean([...a.querySelectorAll('Abstract > AbstractText')].map(n => n.textContent).join(' '));
    const n = tyWords(ab); if (n < 70 || n > 420) continue;
    const pmid = g('MedlineCitation > PMID'); if (!pmid) continue;
    const au = [...a.querySelectorAll('AuthorList > Author')].slice(0, 3).map(z => (((z.querySelector('LastName') || {}).textContent || '') + ' ' + ((z.querySelector('Initials') || {}).textContent || '')).trim()).filter(Boolean).join(', ');
    const p = {id:pmid, t:tyClean(g('ArticleTitle')).replace(/\.$/, ''), j:g('Journal > Title'), y:g('JournalIssue PubDate Year') || (g('JournalIssue PubDate MedlineDate').match(/\d{4}/) || [''])[0], au, ab, topic:t.name || '', url:'https://pubmed.ncbi.nlm.nih.gov/' + pmid + '/'};
    s.used.push(pmid); s.used = s.used.slice(-300); s.cur = {d:todayKey(), p}; touch('settings'); return p;
   }
  } catch (e) {}
 }
 const used = s.usedOwn = Array.isArray(s.usedOwn) ? s.usedOwn : [];
 let i = TY_OWN.findIndex((o, k) => !used.includes(k)); if (i < 0) { s.usedOwn = []; i = Math.floor(Math.random() * TY_OWN.length); }
 s.usedOwn.push(i);
 return {id:'own' + i, t:TY_OWN[i].t, j:'Practice passage', y:'', au:'', ab:TY_OWN[i].ab, topic:'', url:'', own:true};
}
/* ---------- the practice card in the Library ---------- */
function typingCard() {
 const el = $('#libType'); if (!el) return;
 const s = tyS(), d = tyDay(), g = s.goal, pc = Math.min(1, d.w / g), C = 2 * Math.PI * 26, st = tyStreak(), best = tyBest();
 const days = []; for (let k = 6; k >= 0; k--) { const x = new Date(); x.setDate(x.getDate() - k); const kk = key(x); days.push([kk, (s.log[kk] || {}).w || 0]); }
 const mx = Math.max(g, ...days.map(z => z[1]));
 el.innerHTML = `<div class="lsec"><h2>Typing and writing</h2><div class="tylinks"><button class="linkb" data-x="tyHist">Writing</button><button class="linkb" data-x="tyGoal">Goal</button></div></div>
 <div class="tyhead"><svg viewBox="0 0 64 64" class="tyring" aria-hidden="true"><circle cx="32" cy="32" r="26" class="tr"></circle><circle cx="32" cy="32" r="26" class="fg${pc >= 1 ? ' done' : ''}" stroke-dasharray="${(pc * C).toFixed(1)} ${C.toFixed(1)}"></circle></svg>
 <div class="tyhd"><b>${d.w.toLocaleString()} <small>of ${g.toLocaleString()} words today</small></b><span>${st ? st + (st === 1 ? '-day streak' : '-day streak') : 'Start a streak today'}${best ? ' · best ' + best + ' wpm' : ''}</span></div></div>
 <div class="tyacts"><button class="tyact p" data-x="tyPaper"><svg viewBox="0 0 24 24" class="i" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"></rect><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"></path></svg><span><b>Type a paper</b><small>Read, then type an abstract</small></span></button>
 <button class="tyact" data-x="tyWrite"><svg viewBox="0 0 24 24" class="i" aria-hidden="true"><path d="M4 20h7M14.5 4.5l5 5L10 19H5v-5z"></path></svg><span><b>Write</b><small>Answer a prompt</small></span></button>
 <button class="tyact" data-x="tyOwn"><svg viewBox="0 0 24 24" class="i" aria-hidden="true"><path d="M8 4h8a2 2 0 0 1 2 2v14l-6-3-6 3V6a2 2 0 0 1 2-2z"></path></svg><span><b>My text</b><small>Paste and type it</small></span></button></div>
 <div class="tyweek" aria-label="Words typed and written in the last 7 days">${days.map(z => `<span title="${esc(niceDay(z[0]))}: ${z[1]} words"><i style="height:${Math.max(4, Math.round(z[1] / mx * 100))}%" class="${z[1] >= g ? 'met' : z[1] ? 'on' : ''}"></i><small>${fromKey(z[0]).toLocaleDateString('en-US', {weekday:'narrow'})}</small></span>`).join('')}</div>`;
}
var _rl37 = renderLibrary; renderLibrary = function () { _rl37.apply(this, arguments); try { typingCard(); } catch (e) { console.error('typing card', e); } };
function tyGoalSheet() {
 const s = tyS();
 sheet('Typing and writing goal', `<form id="tyGoalF" class="xform"><div class="tygoals">${[300, 500, 1000, 2000, 3000].map(v => `<label class="tygc"><input type="radio" name="gp" value="${v}"${s.goal === v ? ' checked' : ''}><span>${v.toLocaleString()} words</span></label>`).join('')}</div>
 <label class="xlab">Or your own number of words a day<input name="g" type="number" min="50" max="10000" step="50" value="${s.goal}" inputmode="numeric"></label>
 <label class="tychk"><input type="checkbox" name="nc"${s.nocase ? ' checked' : ''}> Ignore capital letters while typing</label>
 <button class="btn p wide">Save</button></form>`);
}
/* ---------- the practice screen ---------- */
function tyShell() {
 const el = $('#typer'); el.hidden = false; document.body.classList.add('reading');
 if (!history.state || !history.state.typer) history.pushState({typer:1}, '');
 tyFit(); return el;
}
function tyFit() { const el = $('#typer'); if (!el || el.hidden) return; const vv = window.visualViewport; el.style.height = vv ? Math.round(vv.height) + 'px' : ''; el.style.top = vv ? Math.round(vv.offsetTop) + 'px' : ''; }
if (window.visualViewport) { visualViewport.addEventListener('resize', tyFit); visualViewport.addEventListener('scroll', tyFit); }
function tyHead(title, sub) { return `<div class="tyh"><button class="ic" data-x="tyClose" aria-label="Close practice"><svg viewBox="0 0 24 24" class="i"><path d="M15 5l-7 7 7 7"></path></svg></button><div class="tyt"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div></div>`; }
function tyClose(fromPop) {
 tyStop(); tyPartial();
 const el = $('#typer'); if (!el || el.hidden) return; el.hidden = true; el.innerHTML = ''; el.style.height = ''; el.style.top = '';
 if ($('#reader').hidden && $('#chat').hidden) document.body.classList.remove('reading');
 if (!fromPop && history.state && history.state.typer) history.back();
 if (typeof page !== 'undefined' && page === 'library') renderLibrary();
}
addEventListener('popstate', () => { const el = $('#typer'); if (el && !el.hidden) tyClose(true); });
async function tyOpenPaper(fresh) {
 const el = tyShell(); TY.st = {mode:'read'};
 el.innerHTML = tyHead('Type a paper', 'Step 1 of 3: read') + '<div class="tyb"><p class="loading">Finding an abstract in your research topics</p></div>';
 const p = await tyPaper(fresh); if (el.hidden) return;
 TY.paper = p;
 el.innerHTML = tyHead('Type a paper', 'Step 1 of 3: read') + `<div class="tyb"><article class="tyread">
 ${p.topic ? `<span class="tytag">${esc(p.topic)}</span>` : ''}<h2>${esc(p.t)}</h2>
 <p class="tymeta">${esc([p.au, p.j, p.y].filter(Boolean).join(' · '))}</p>
 <p class="tyab">${esc(p.ab)}</p>
 ${p.url ? `<a class="linkb" href="${esc(p.url)}" target="_blank" rel="noopener">Open on PubMed</a>` : ''}
 <p class="note">Read it once for meaning (${tyWords(p.ab)} words). Next you will type it word for word, then write a short summary from memory.</p></article></div>
 <div class="tyf"><button class="btn" data-x="tyAnother">Another paper</button><button class="btn p" data-x="tyStart">Start typing</button></div>`;
}
function tyOwnSheet() {
 sheet('Type your own text', `<form id="tyOwnF" class="xform"><label class="xlab">Paste a paragraph from a paper, your notes or anything you want to practise<textarea name="t" rows="8" maxlength="6000" required placeholder="Paste text here"></textarea></label><button class="btn p wide">Start typing</button></form>`);
}
function tyStartType(text, src) {
 const el = tyShell(), p = tyClean(text); if (!p) { tyClose(); return; }
 TY.st = {mode:'type', p, src:src || '', v:'', keys:0, err:0, miss:{}, t0:0, t1:0, nocase:!!tyS().nocase, saved:false};
 el.innerHTML = tyHead('Type a paper', (TY.paper && src === TY.paper.t ? 'Step 2 of 3: type' : 'Typing practice')) + `<div class="tystats" aria-live="off"><span><b id="tyWpm">0</b><small>wpm</small></span><span><b id="tyAcc">100%</b><small>accuracy</small></span><span><b id="tyTime">0:00</b><small>time</small></span><span><b id="tyProg">0/${tyWords(p)}</b><small>words</small></span></div>
 <div class="typrog"><i id="tyBar"></i></div>
 <div class="tyb tybox" id="tyBox"><p class="tytxt" id="tyTxt"></p></div>
 <div class="tyinw"><textarea id="tyIn" class="tyin" rows="2" maxlength="${p.length}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Type the text above here" placeholder="Start typing here"></textarea>
 <div class="tyrow2"><small>${TY.st.nocase ? 'Capitals ignored · ' : ''}Mistakes show in red. Backspace to fix them.</small><button class="linkb" data-x="tyFinish">Finish</button></div></div>`;
 tyRender(); setTimeout(() => { const t = $('#tyIn'); if (t) t.focus(); }, 60);
}
const tyEq = (a, b) => a === b || (TY.st && TY.st.nocase && String(a).toLowerCase() === String(b).toLowerCase());
function tyCorrect() { const s = TY.st; let c = 0; for (let i = 0; i < s.v.length; i++) if (tyEq(s.v[i], s.p[i])) c++; return c; }
function tyRender() {
 const s = TY.st, box = $('#tyTxt'); if (!s || !box) return;
 const p = s.p, v = s.v; let h = '', run = '', cls = '';
 const flush = () => { if (run) h += `<span class="${cls}">${esc(run)}</span>`; run = ''; };
 for (let i = 0; i < v.length; i++) { const c = tyEq(v[i], p[i]) ? 'ok' : 'bad'; if (c !== cls) { flush(); cls = c; } run += (c === 'bad' && p[i] === ' ') ? '\u00b7' : p[i]; }
 flush();
 if (v.length < p.length) h += `<span class="cur">${esc(p[v.length])}</span><span class="rest">${esc(p.slice(v.length + 1))}</span>`;
 box.innerHTML = h;
 const cur = box.querySelector('.cur'), wrap = $('#tyBox');
 if (cur && wrap) { const top = cur.offsetTop - wrap.clientHeight * 0.3; if (Math.abs(wrap.scrollTop - top) > 24) wrap.scrollTop = Math.max(0, top); }
 tyStats();
}
function tyStats() {
 const s = TY.st; if (!s || s.mode !== 'type') return;
 const sec = s.t0 ? ((s.t1 || Date.now()) - s.t0) / 1000 : 0, ok = tyCorrect();
 const wpm = sec >= 1 ? Math.round(ok / 5 / (sec / 60)) : 0, acc = s.keys ? Math.max(0, Math.floor(100 * (s.keys - s.err) / s.keys)) : 100;
 const q = id => document.getElementById(id);
 if (q('tyWpm')) q('tyWpm').textContent = wpm; if (q('tyAcc')) q('tyAcc').textContent = acc + '%';
 if (q('tyTime')) q('tyTime').textContent = Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
 if (q('tyProg')) q('tyProg').textContent = tyWords(s.v) + '/' + tyWords(s.p);
 if (q('tyBar')) q('tyBar').style.width = (100 * s.v.length / s.p.length).toFixed(1) + '%';
 return {sec, wpm, acc, ok};
}
function tyStop() { clearInterval(TY.tick); TY.tick = null; }
document.addEventListener('input', e => {
 if (e.target.id === 'tyIn') {
  const s = TY.st; if (!s || s.mode !== 'type') return;
  const nv = e.target.value.replace(/\n/g, ' ').slice(0, s.p.length);
  if (nv !== e.target.value) e.target.value = nv;
  if (!s.t0 && nv.length) { s.t0 = Date.now(); tyStop(); TY.tick = setInterval(tyStats, 1000); }
  for (let k = s.v.length; k < nv.length; k++) { s.keys++; if (!tyEq(nv[k], s.p[k])) { s.err++; const c = s.p[k] === ' ' ? 'space' : s.p[k].toLowerCase(); s.miss[c] = (s.miss[c] || 0) + 1; } }
  s.v = nv; tyRender();
  if (nv.length >= s.p.length) tyFinish();
 }
 if (e.target.id === 'tyW') { const s = TY.st; if (!s || s.mode !== 'write') return; if (!s.t0) { s.t0 = Date.now(); tyStop(); TY.tick = setInterval(tyWStats, 1000); } s.txt = e.target.value; tyWStats(); }
});
document.addEventListener('paste', e => { if (e.target && e.target.id === 'tyIn') { e.preventDefault(); toast('Pasting is off here: type it out'); } });
document.addEventListener('drop', e => { if (e.target && e.target.id === 'tyIn') e.preventDefault(); });
function tyLog(words, sec, entry) {
 const s = tyS(), k = todayKey(), d = s.log[k] = s.log[k] || {w:0, t:0, n:0};
 d.w += Math.max(0, Math.round(words)); d.t += Math.max(0, Math.round(sec)); d.n += 1;
 s.hist.unshift(Object.assign({d:k, ts:Date.now()}, entry)); s.hist = s.hist.slice(0, 40);
 const keys = Object.keys(s.log).sort(); if (keys.length > 400) keys.slice(0, keys.length - 400).forEach(z => delete s.log[z]);
 touch('settings');
}
function tyPartial() {
 const s = TY.st; if (!s || s.saved) return;
 if (s.mode === 'type' && s.t0 && tyWords(s.v) >= 10) { const st = tyStats() || {}; s.saved = true; tyLog(tyWords(s.v), st.sec || 0, {m:'type', w:tyWords(s.v), wpm:st.wpm || 0, acc:st.acc || 0, sec:Math.round(st.sec || 0), src:clip(s.src, 160), part:1}); }
 if (s.mode === 'write' && tyWords(s.txt) >= 10) { s.saved = true; const sec = s.t0 ? (Date.now() - s.t0) / 1000 : 0; tyLog(tyWords(s.txt), sec, {m:'write', w:tyWords(s.txt), sec:Math.round(sec), src:clip(s.src || s.q, 160), txt:String(s.txt).slice(0, 4000)}); }
}
function tyFinish() {
 const s = TY.st; if (!s || s.mode !== 'type' || s.saved) return;
 if (!s.t0 || !s.v.length) { toast('Type a little first'); return; }
 s.t1 = Date.now(); tyStop(); const st = tyStats(); s.saved = true; s.mode = 'done';
 const words = tyWords(s.v);
 const isBest = st.wpm > tyBest() && words >= 20;
 tyLog(words, st.sec, {m:'type', w:words, wpm:st.wpm, acc:st.acc, sec:Math.round(st.sec), src:clip(s.src, 160)});
 if (TY.paper && s.src === TY.paper.t) { const ss = tyS(); if (ss.cur && ss.cur.p && ss.cur.p.id === TY.paper.id) { ss.cur.done = 1; touch('settings'); } }
 const miss = Object.entries(s.miss).sort((a, b) => b[1] - a[1]).slice(0, 4);
 const g = tyS().goal, d = tyDay(), left = Math.max(0, g - d.w), fromPaper = TY.paper && s.src === TY.paper.t;
 $('#typer').innerHTML = tyHead(fromPaper ? 'Type a paper' : 'Typing practice', fromPaper ? 'Step 2 of 3: done' : 'Done') + `<div class="tyb"><div class="tydone">
 ${isBest ? '<span class="tytag best">New best speed</span>' : ''}
 <div class="tybig"><b>${st.wpm}</b><small>words per minute</small></div>
 <div class="tystats sm"><span><b>${st.acc}%</b><small>accuracy</small></span><span><b>${Math.floor(st.sec / 60)}:${String(Math.round(st.sec % 60)).padStart(2, '0')}</b><small>time</small></span><span><b>${words}</b><small>words</small></span></div>
 ${miss.length ? `<p class="tymiss">Keys to practise: ${miss.map(m => `<kbd>${esc(m[0])}</kbd>`).join(' ')}</p>` : '<p class="tymiss">No mistakes. Excellent.</p>'}
 <div class="tygoalbar"><i style="width:${Math.min(100, 100 * d.w / g).toFixed(1)}%"></i></div>
 <p class="note">${d.w.toLocaleString()} of ${g.toLocaleString()} words today${left ? `: ${left.toLocaleString()} to go` : '. Goal reached, masha Allah!'}</p></div></div>
 <div class="tyf">${fromPaper ? '<button class="btn" data-x="tyAnother">Next paper</button><button class="btn p" data-x="tySum">Write a summary</button>' : '<button class="btn" data-x="tyClose">Close</button><button class="btn p" data-x="tyPaper">Type a paper</button>'}</div>`;
}
function tyStartWrite(fromPaper) {
 const el = tyShell(), p = fromPaper && TY.paper;
 const q = p ? 'From memory, summarise this paper in your own words: what was studied, how, what was found, and what it means for your work.' : TY_PROMPTS[Math.floor(Math.random() * TY_PROMPTS.length)];
 const aim = p ? 100 : Math.max(100, Math.min(500, tyS().goal - tyDay().w));
 TY.st = {mode:'write', q, src:p ? p.t : '', ab:p ? p.ab : '', aim, txt:'', t0:0, saved:false};
 el.innerHTML = tyHead(p ? 'Type a paper' : 'Write', p ? 'Step 3 of 3: summarise' : 'Writing practice') + `<div class="tyb tywb">
 <p class="tyq">${esc(q)}</p>${p ? `<p class="tymeta">${esc(p.t)}</p>` : '<button class="linkb" data-x="tyPrompt">Another prompt</button>'}
 <textarea id="tyW" class="tyw" placeholder="Start writing" spellcheck="true" autocapitalize="sentences" aria-label="Your writing"></textarea></div>
 <div class="tywf"><div class="tywc"><div class="tygoalbar"><i id="tyWBar"></i></div><small id="tyWInfo">0 of ${aim} words</small></div>
 <button class="btn" data-x="tyFb">Feedback</button><button class="btn p" data-x="tySave">Save</button></div>`;
 setTimeout(() => { const t = $('#tyW'); if (t) t.focus(); }, 60);
}
function tyWStats() {
 const s = TY.st; if (!s || s.mode !== 'write') return;
 const n = tyWords(s.txt), sec = s.t0 ? (Date.now() - s.t0) / 1000 : 0;
 const i = $('#tyWInfo'), b = $('#tyWBar');
 if (i) i.textContent = `${n} of ${s.aim} words` + (sec >= 30 ? ` · ${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}` : '');
 if (b) { b.style.width = Math.min(100, 100 * n / s.aim).toFixed(1) + '%'; b.classList.toggle('met', n >= s.aim); }
}
function tySaveWrite() {
 const s = TY.st; if (!s || s.mode !== 'write') return;
 const n = tyWords(s.txt); if (n < 5) { toast('Write a few sentences first'); return; }
 tyStop(); const sec = s.t0 ? (Date.now() - s.t0) / 1000 : 0; s.saved = true;
 tyLog(n, sec, {m:'write', w:n, sec:Math.round(sec), src:clip(s.src || s.q, 160), txt:String(s.txt).slice(0, 4000)});
 const g = tyS().goal, d = tyDay(), left = Math.max(0, g - d.w), wpm = sec >= 30 ? Math.round(n / (sec / 60)) : 0;
 s.mode = 'wdone';
 $('#typer').innerHTML = tyHead('Saved', 'Writing practice') + `<div class="tyb"><div class="tydone">
 <div class="tybig"><b>${n}</b><small>words written</small></div>
 <div class="tystats sm"><span><b>${Math.max(1, Math.round(sec / 60))}</b><small>minutes</small></span><span><b>${wpm || '-'}</b><small>words a minute</small></span><span><b>${tyStreak()}</b><small>day streak</small></span></div>
 <div class="tygoalbar"><i style="width:${Math.min(100, 100 * d.w / g).toFixed(1)}%"></i></div>
 <p class="note">${d.w.toLocaleString()} of ${g.toLocaleString()} words today${left ? `: ${left.toLocaleString()} to go` : '. Goal reached, masha Allah!'}</p>
 <p class="note">Find it again under Writing on the Typing and writing card in your Library.</p></div></div>
 <div class="tyf"><button class="btn" data-x="tyClose">Close</button><button class="btn p" data-x="tyPaper">Type a paper</button></div>`;
}
async function tyFeedback() {
 const s = TY.st; if (!s || s.mode !== 'write') return;
 if (tyWords(s.txt) < 20) { toast('Write at least 20 words for feedback'); return; }
 const key = await aiKey(); if (!key) { toast('Add your AI key in Settings, AI assistant, to get feedback'); return; }
 const btn = $('#typer [data-x=tyFb]'); if (btn) { btn.disabled = true; btn.textContent = 'Reading...'; }
 const sys = 'You are a kind, precise writing coach for a graduate student in health research. Reply in plain text, no markdown headings or asterisks, under 160 words: two things done well, two specific improvements (grammar, clarity or structure, quoting the words to change), and one improved version of the weakest sentence.' + (s.ab ? ' If a source abstract is given, also say in one sentence whether the summary is accurate and what key point is missing.' : '');
 const user = (s.ab ? 'Source abstract:\n' + s.ab + '\n\n' : 'Prompt: ' + s.q + '\n\n') + 'My writing:\n' + String(s.txt).slice(0, 5000);
 let out = '';
 for (const model of AI_MODELS) {
  try { const j = await aiCall({model, messages:[{role:'system', content:sys}, {role:'user', content:user}], temperature:0.4}, key); out = ((((j || {}).choices || [])[0] || {}).message || {}).content || ''; if (out) break; } catch (e) { if (e.status === 401) { out = ''; toast('Your AI key was not accepted. Check it in Settings.'); break; } }
 }
 if (btn) { btn.disabled = false; btn.textContent = 'Feedback'; }
 if (!out) { if (!btn || !btn.isConnected) return; toast('Could not get feedback right now'); return; }
 const box = $('#typer .tywb'); if (!box) return;
 let fb = box.querySelector('.tyfb'); if (!fb) { fb = document.createElement('div'); fb.className = 'tyfb'; box.appendChild(fb); }
 fb.innerHTML = '<b>Feedback</b>' + esc(out.replace(/\*\*?/g, '').trim()).replace(/\n+/g, '<br>');
 fb.scrollIntoView({block:'nearest', behavior:'smooth'});
}
function tyHistSheet() {
 const h = tyS().hist.filter(x => x.m === 'write' && x.txt);
 sheet('My writing', h.length ? `<div class="nlist">${h.slice(0, 20).map(x => `<details class="tyhist"><summary><b>${esc(niceDay(x.d))}</b> · ${x.w} words<small>${esc(clip(x.src, 90))}</small></summary><p>${esc(x.txt).replace(/\n/g, '<br>')}</p></details>`).join('')}</div>` : '<p class="note">Your saved writing will appear here.</p>');
}
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) { if (e.target.closest('#tyBox')) { const t = $('#tyIn'); if (t) t.focus(); } return; }
 switch (b.dataset.x) {
  case 'tyPaper': tyOpenPaper(false); return;
  case 'tyAnother': tyOpenPaper(true); return;
  case 'tyStart': if (TY.paper) tyStartType(TY.paper.ab, TY.paper.t); return;
  case 'tyWrite': tyStartWrite(false); return;
  case 'tyPrompt': { const s = TY.st; if (s && s.mode === 'write' && tyWords(s.txt) === 0) tyStartWrite(false); else toast('Clear your text to change the prompt'); return; }
  case 'tySum': tyStartWrite(true); return;
  case 'tyOwn': tyOwnSheet(); return;
  case 'tyGoal': tyGoalSheet(); return;
  case 'tyHist': tyHistSheet(); return;
  case 'tyFinish': tyFinish(); return;
  case 'tySave': tySaveWrite(); return;
  case 'tyFb': tyFeedback(); return;
  case 'tyClose': tyClose(false); return;
 }
});
document.addEventListener('submit', e => {
 const f = e.target;
 if (f.id === 'tyGoalF') { e.preventDefault(); const s = tyS(); const r = f.querySelector('input[name=gp]:checked'), own = +f.elements.g.value; s.goal = Math.max(50, Math.min(10000, own && own !== s.goal ? own : (r ? +r.value : own || 300))); s.nocase = !!f.elements.nc.checked; touch('settings'); closeSheet(); typingCard(); toast('Goal saved: ' + s.goal.toLocaleString() + ' words a day'); return; }
 if (f.id === 'tyOwnF') { e.preventDefault(); const t = String(f.elements.t.value || ''); if (tyWords(tyClean(t)) < 5) { toast('Paste at least a sentence'); return; } closeSheet(); TY.paper = null; tyStartType(t, 'Your text'); return; }
});
document.addEventListener('change', e => { if (e.target && e.target.name === 'gp' && e.target.form && e.target.form.id === 'tyGoalF') e.target.form.elements.g.value = e.target.value; });

/* ================= v38: cleaner PDF contents ================= */
/* Uses the PDF's own contents, without the hidden Word bookmarks (such as _GoBack or OLE_LINK1) that many journal PDFs carry.
   When a PDF has no contents of its own, headings are found from the size of the text. The result always belongs to the book that is open. */
const TOC_JUNK = /^(_|ole_link|_hlk|_ref|_toc|_gob|bm_|bookmark\s*\d*$|untitled$|page\s*\d+$|blank$)/i;
pdfOutline = async function (b) {
 const pdf = RD.pdf; RD.outlineSrc = '';
 const same = () => RD.b === b && RD.pdf === pdf;
 try {
  const ol = await pdf.getOutline(); if (!same()) return;
  let n = 0;
  const res = async (items, lv) => {
   const out = [];
   for (const it of items || []) {
    if (n++ > 500) break;
    const t = String(it.title || '').replace(/\s+/g, ' ').trim();
    let pg = null;
    try { let d = it.dest; if (typeof d === 'string') d = await pdf.getDestination(d); if (Array.isArray(d) && d[0] != null) pg = (typeof d[0] === 'object' ? await pdf.getPageIndex(d[0]) : +d[0]) + 1; } catch (e) {}
    if (pg && (pg < 1 || pg > pdf.numPages)) pg = null;
    const kids = it.items && it.items.length && lv < 3 ? await res(it.items, lv + 1) : [];
    if (!t || t.length < 2 || TOC_JUNK.test(t) || /^[\d\s.\-]+$/.test(t)) { out.push(...kids); continue; }
    if (!pg && !kids.length) continue;
    out.push({t, pg, lv, kids});
   }
   return out;
  };
  let o = ol && ol.length ? await res(ol, 0) : [];
  const seen = new Set(), dd = arr => arr.filter(x => { const k = x.t.toLowerCase() + '|' + x.pg; if (seen.has(k)) return false; seen.add(k); x.kids = dd(x.kids); return true; });
  o = dd(o);
  if (!same()) return;
  if (o.length) { RD.outline = o; RD.outlineSrc = 'pdf'; return; }
  const h = await pdfHeadings(pdf); if (!same()) return;
  RD.outline = h; RD.outlineSrc = h.length ? 'text' : '';
 } catch (e) { if (same()) { RD.outline = []; RD.outlineSrc = ''; } }
};
async function pdfHeadings(pdf) {
 const N = Math.min(pdf.numPages, 80), lines = [], wt = {};
 for (let p = 1; p <= N; p++) {
  if (RD.pdf !== pdf) return [];
  let tc; try { tc = await (await pdf.getPage(p)).getTextContent(); } catch (e) { continue; }
  const rows = new Map();
  for (const it of tc.items) {
   const s = it.str; if (!s || !s.trim() || !it.transform) continue;
   const t = it.transform, fs = Math.round(Math.hypot(t[2], t[3]) * 2) / 2; if (!fs) continue;
   wt[fs] = (wt[fs] || 0) + s.length;
   const y = Math.round(t[5] / 2) * 2, k = y + '|' + fs;
   const r = rows.get(k) || {p, y, fs, parts:[]}; r.parts.push([t[4], s]); rows.set(k, r);
  }
  [...rows.values()].sort((a, b) => b.y - a.y).forEach(r => { r.text = r.parts.sort((a, b) => a[0] - b[0]).map(x => x[1]).join('').replace(/\s+/g, ' ').trim(); lines.push(r); });
 }
 const body = +Object.entries(wt).sort((a, b) => b[1] - a[1])[0]?.[0] || 0; if (!body) return [];
 const cnt = {}; lines.forEach(l => { const k = l.text.toLowerCase(); cnt[k] = (cnt[k] || new Set()).add(l.p); });
 let H = lines.filter(l => l.fs >= body * 1.18 && l.text.length >= 3 && l.text.length <= 110 && /[A-Za-z]{2}/.test(l.text) && !/^(page\s*)?\d+(\s*of\s*\d+)?$/i.test(l.text) && cnt[l.text.toLowerCase()].size < 3 && !/^(https?:|www\.|doi|©|copyright)/i.test(l.text));
 const out = [];
 H.forEach(l => {
  const prev = out[out.length - 1];
  if (prev && prev.p === l.p && prev.fs === l.fs && prev.y - l.y < l.fs * 1.8 && prev.t.length + l.text.length < 140) { prev.t += ' ' + l.text; prev.y = l.y; return; }
  out.push({t:l.text, p:l.p, fs:l.fs, y:l.y});
 });
 if (out.length < 2) return [];
 const big = Math.max(...out.map(x => x.fs));
 return out.slice(0, 60).map(x => ({t:x.t, pg:x.p, lv:x.fs >= Math.max(body * 1.5, big * 0.9) ? 0 : 1, kids:[]}));
}
tocSheet = function () {
 const b = RD.b; if (!b) return;
 if (RD.kind === 'pdf') {
  const O = RD.outline;
  const flat = []; const walk = a => (a || []).forEach(x => { flat.push(x); walk(x.kids); }); walk(O);
  let cur = null; flat.forEach(x => { if (x.pg && x.pg <= RD.pg && (!cur || x.pg >= cur.pg)) cur = x; });
  const row = it => `<button class="tocit lv${it.lv}${it === cur ? ' cur' : ''}" data-x="tocGo" data-p="${it.pg || ''}" ${it.pg ? '' : 'disabled'}><span>${esc(it.t)}</span><small>${it.pg || ''}</small></button>${(it.kids || []).map(row).join('')}`;
  const note = RD.outlineSrc === 'text' ? '<p class="note tocsrc">This PDF has no contents of its own. These headings were found in the text.</p>' : '';
  sheet('Contents', `${O === null ? '<p class="loading">Reading the contents</p>' : O.length ? note + `<div class="toc">${O.map(row).join('')}</div>` : `<p class="note" style="margin:0">This PDF has no contents or clear headings. Jump to a page instead.</p>`}<form id="pgGoF" class="row" style="gap:8px;margin-top:12px"><input name="p" type="number" min="1" max="${RD.n}" placeholder="Page (1 to ${RD.n})" inputmode="numeric" style="flex:1"><button class="btn">Go</button></form>`, 'tocsheet');
  if (O === null) setTimeout(() => { if ($('#xsheet.tocsheet') && RD.outline !== null) tocSheet(); else if ($('#xsheet.tocsheet')) setTimeout(() => { if ($('#xsheet.tocsheet')) tocSheet(); }, 1200); }, 900);
  const c = $('#xsheet .tocit.cur'); if (c) c.scrollIntoView({block:'center'});
 } else if (RD.kind === 'epub') {
  RD.ep.loaded.navigation.then(nav => {
   const row = (it, lv) => `<button class="tocit lv${lv}" data-x="tocHref" data-h="${esc(it.href)}"><span>${esc((it.label || '').trim())}</span></button>${(it.subitems || []).map(s => row(s, lv + 1)).join('')}`;
   sheet('Contents', nav.toc && nav.toc.length ? `<div class="toc">${nav.toc.map(t => row(t, 0)).join('')}</div>` : '<p class="note">This book has no table of contents.</p>', 'tocsheet');
  }).catch(() => sheet('Contents', '<p class="note">Could not read the contents.</p>'));
 }
};

/* ================= v38: typing and writing grow the baobab ================= */
/* 2 points for every 50 words typed or written (up to 40 a day), plus 10 for reaching the daily word goal. */
function tyXP(k) {
 const T = S.settings.typing, d = T && T.log && T.log[k]; if (!d || !d.w) return 0;
 const g = Math.max(50, +T.goal || 300);
 return Math.min(40, Math.floor(d.w / 50) * 2) + (d.w >= g ? 10 : 0);
}
const DK38 = new WeakMap();
function dKey38(D) {
 if (!D || typeof D !== 'object') return null;
 let k = DK38.get(D); if (k && S.days[k] === D) return k;
 for (const kk in S.days) { const v = S.days[kk]; if (v && typeof v === 'object') DK38.set(v, kk); }
 k = DK38.get(D); return k && S.days[k] === D ? k : null;
}
var _dx38 = dayXP; dayXP = function (D) { let x = _dx38(D); const k = dKey38(D); if (k) x += tyXP(k); return x; };
var _tot38 = totals; totals = function () {
 const t = _tot38(), L = (S.settings.typing && S.settings.typing.log) || {};
 let extra = 0; Object.keys(L).forEach(k => { if (!S.days[k]) extra += tyXP(k); });
 if (!extra) return t;
 const xp = t.xp + extra; let lvl = 1; while (need(lvl + 1) <= xp) lvl++;
 return {xp, lvl, cur:xp - need(lvl), next:need(lvl + 1) - need(lvl)};
};
var _gc38 = growCard; growCard = function () {
 _gc38.apply(this, arguments);
 const p = $('#growBody .xphow p');
 if (p && !p.dataset.ty) { p.dataset.ty = '1'; p.textContent = p.textContent.replace('and 2 for telling the app how a task felt.', '2 for telling the app how a task felt, and 2 for every 50 words you type or write (up to 40 a day) plus 10 for reaching your daily word goal.'); }
};
/* a habit such as "Write 300 words" ticks itself when today's typing and writing reach that number */
function tyHabits() {
 const tot = tyDay().w; if (!tot) return false;
 const k = todayKey(), D = day(k); D.habits = D.habits || {}; let ch = [];
 (S.settings.habits || []).forEach(h => {
  const nm = String(h.name || ''); if (!/writ|typ/i.test(nm)) return;
  const m = nm.replace(/(\d),(\d)/g, '$1$2').match(/(\d+(?:\.\d+)?)\s*(k)?\s*words?\b/i); if (!m) return;
  const N = Math.round(+m[1] * (m[2] ? 1000 : 1));
  if (N > 0 && tot >= N && !D.habits[h.id]) { D.habits[h.id] = true; ch.push(nm); }
 });
 if (ch.length) { touch('d' + k); toast('Habit done: ' + ch[0]); }
 return ch.length > 0;
}
/* ---------- the Today card ---------- */
function tyDayCard() {
 const el = $('#tyDay'); if (!el) return;
 const s = tyS(), d = tyDay(), g = s.goal, pc = Math.min(1, d.w / g), C = 2 * Math.PI * 20, st = tyStreak(), pts = tyXP(todayKey());
 el.innerHTML = `<div class="ch"><h2>Typing and writing</h2><span>${pc >= 1 ? 'Goal reached' : d.w ? Math.max(0, g - d.w).toLocaleString() + ' words to go' : g.toLocaleString() + ' words a day'}</span></div>
 <div class="tydrow"><svg viewBox="0 0 48 48" class="tyring sm" aria-hidden="true"><circle cx="24" cy="24" r="20" class="tr"></circle><circle cx="24" cy="24" r="20" class="fg${pc >= 1 ? ' done' : ''}" stroke-dasharray="${(pc * C).toFixed(1)} ${C.toFixed(1)}"></circle></svg>
 <div class="tyhd"><b>${d.w.toLocaleString()} <small>of ${g.toLocaleString()} words today</small></b><span>${st ? st + '-day streak' : 'Start a streak today'}${pts ? ' · +' + pts + ' points' : ' · 2 points every 50 words'}</span></div></div>
 <div class="tydacts"><button class="btn sm p" data-x="tyPaper">Type a paper</button><button class="btn sm" data-x="tyWrite">Write</button><button class="btn sm" data-x="tyOwn">My text</button></div>`;
}
if (Array.isArray(TODAY_CARDS) && !TODAY_CARDS.some(c => c[0] === 'typing')) { const i = TODAY_CARDS.findIndex(c => c[0] === 'habits'); TODAY_CARDS.splice(i < 0 ? TODAY_CARDS.length : i + 1, 0, ['typing', 'Typing and writing']); }
var _nt38 = newToday; newToday = function () { _nt38.apply(this, arguments); try { tyDayCard(); } catch (e) { console.error('typing today', e); } };
var _tl38 = tyLog; tyLog = function () {
 _tl38.apply(this, arguments);
 let habit = false; try { habit = tyHabits(); } catch (e) { console.error('typing habit', e); }
 try { tyDayCard(); growCard(); } catch (e) {}
 TY.needAll = TY.needAll || habit;
};
var _tc38 = tyClose; tyClose = function (fromPop) { _tc38(fromPop); if (TY.needAll) { TY.needAll = false; try { renderAll(); } catch (e) {} } };

/* ================= v38: Explore on the bar, day and night button on every page ================= */
{ const i = SIDEP.indexOf('explore'); if (i >= 0) SIDEP.splice(i, 1); }
function hdThemeSync() {
 const md = themeMode(), name = md === 'auto' ? 'Auto' : md === 'day' ? 'Day' : 'Night';
 $$('.hdtheme').forEach(b => { const s = b.querySelector('svg'); if (s && s.dataset.md !== md) { s.innerHTML = ICO[md]; s.dataset.md = md; } b.setAttribute('aria-label', 'Look: ' + name + '. Tap to change.'); b.title = 'Look: ' + name; });
}
var _at38 = applyTheme; applyTheme = function () { _at38.apply(this, arguments); try { hdThemeSync(); } catch (e) {} };
hdThemeSync();

/* ================= v39: highlights, notes, bookmarks and your place sync for every book ================= */
/* Each book's reading data has its own document (bk_...), merged across devices instead of overwritten:
   highlights and bookmarks are joined, deletions are remembered, and the newest place in the book wins. */
var BKSIG = {}, BKIDS = {}, BKREM = {};
const bkDocId = b => 'bk_' + String(b.id).replace(/[^A-Za-z0-9_-]/g, c => '~' + c.charCodeAt(0).toString(16));
const bkPart = b => ({hl:Array.isArray(b.hl) ? b.hl : [], bm:Array.isArray(b.bm) ? b.bm : [], hldel:Array.isArray(b.hldel) ? b.hldel : [], bmdel:Array.isArray(b.bmdel) ? b.bmdel : [], pg:+b.pg || 0, pages:+b.pages || 0, pct:+b.pct || 0, last:+b.last || 0, st:b.st || '', done:b.done || ''});
function bkScan() {
 (shelfL() || []).forEach(b => {
  if (!b || !b.id) return;
  const ids = (b.hl || []).map(h => h && h.id).filter(Boolean), prev = BKIDS[b.id];
  if (prev) { const gone = prev.filter(id => !ids.includes(id)); if (gone.length) b.hldel = [...new Set([...(b.hldel || []), ...gone])].slice(-300); }
  BKIDS[b.id] = ids;
  const bms = (b.bm || []).map(m => JSON.stringify(m)), pb = BKIDS['bm:' + b.id];
  if (pb) {
   const gone = pb.filter(x => !bms.includes(x)), added = bms.filter(x => !pb.includes(x));
   if (gone.length) b.bmdel = [...new Set([...(b.bmdel || []), ...gone])].slice(-300);
   if (added.length && b.bmdel) b.bmdel = b.bmdel.filter(x => !added.includes(x));
  }
  BKIDS['bm:' + b.id] = bms;
  const sig = stableStr(bkPart(b)); if (BKSIG[b.id] !== sig) { BKSIG[b.id] = sig; dirty.add(bkDocId(b)); }
 });
}
function bkMerge(b, r) {
 const before = stableStr(bkPart(b));
 const del = new Set([...(b.hldel || []), ...(r.hldel || [])]);
 const m = new Map(); (r.hl || []).forEach(h => { if (h && h.id) m.set(h.id, h); }); (b.hl || []).forEach(h => { if (h && h.id && !m.has(h.id)) m.set(h.id, h); });
 b.hl = [...m.values()].filter(h => !del.has(h.id)); b.hldel = [...del].slice(-300);
 const bdel = new Set([...(b.bmdel || []), ...(r.bmdel || [])]), bm = new Map();
 [...(r.bm || []), ...(b.bm || [])].forEach(x => { const k = JSON.stringify(x); if (!bdel.has(k)) bm.set(k, x); });
 b.bm = [...bm.values()]; b.bmdel = [...bdel].slice(-300);
 if ((+r.last || 0) > (+b.last || 0)) ['pg', 'pages', 'pct', 'last', 'st', 'done'].forEach(k => { if (r[k] != null && r[k] !== '' && r[k] !== 0) b[k] = r[k]; });
 BKIDS[b.id] = b.hl.map(h => h.id); BKIDS['bm:' + b.id] = b.bm.map(x => JSON.stringify(x));
 const after = stableStr(bkPart(b)); BKSIG[b.id] = after;
 if (after !== stableStr(bkPart(r))) dirty.add(bkDocId(b));
 return after !== before;
}
const bkFileKey = b => b && b.file ? String(b.file.name || '') + ':' + (+b.file.size || 0) : '';
const bkTitleKey = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function bkMergeAll() {
 let ch = false; const L = shelfL() || [], used = new Set();
 L.forEach(b => { const r = b && b.id && BKREM[b.id]; if (r) { used.add(b.id); if (bkMerge(b, r)) ch = true; } });
 /* the same book added separately on each device has a different id: match it by its file, then by its title */
 Object.values(BKREM).forEach(r => {
  if (!r || used.has(r.bid) || L.some(b => b && b.id === r.bid)) return;
  let m = r.fk ? L.filter(b => b && bkFileKey(b) === r.fk) : [];
  if (m.length !== 1 && r.t) m = L.filter(b => b && bkTitleKey(b.t) === bkTitleKey(r.t) && bkTitleKey(r.t).length > 3);
  if (m.length === 1) { if (bkMerge(m[0], Object.assign({}, r, {last:+r.last || 0}))) ch = true; }
 });
 return ch;
}
var _touch39 = touch; touch = function (id) { if (id === 'settings') { try { bkScan(); } catch (e) { console.error('book sync', e); } } return _touch39(id); };
var _dd39 = docData; docData = function (id) {
 if (String(id).startsWith('bk_')) { const b = (shelfL() || []).find(x => x && bkDocId(x) === id); return b ? Object.assign({type:'bk', bid:String(b.id), t:String(b.t || ''), fk:bkFileKey(b)}, bkPart(b), {upd:Date.now()}) : {type:'bk', bid:'', gone:1, upd:Date.now()}; }
 return _dd39(id);
};
var _as39 = applySnap; applySnap = function (snap) {
 const was = RD.b;
 let ch = _as39(snap);
 try {
  snap.docs.forEach(ds => { const v = fsDec(ds.data()); if (v && v.type === 'bk' && v.bid && !v.gone && !(ds.metadata && ds.metadata.hasPendingWrites)) BKREM[v.bid] = v; });
  /* a book that is open keeps what you did in it, even if the shelf was just replaced by another device's copy */
  if (was) { const nb = (shelfL() || []).find(x => x && x.id === was.id); if (nb && nb !== was) { bkMerge(nb, bkPart(was)); RD.b = nb; ch = true; } }
  if (bkMergeAll()) ch = true;
  if (ch && RD.b && !$('#reader').hidden) { try { hlDraw(); } catch (e) {} }
  if ([...dirty].some(id => String(id).startsWith('bk_'))) { pdSave(); clearTimeout(tmr); tmr = setTimeout(flush, 800); }
 } catch (e) { console.error('book merge', e); }
 return ch;
};

/* ================= v39: day and night switch on Today too ================= */
function hdChipSync() {
 const md = themeMode(), name = md === 'auto' ? 'Auto' : md === 'day' ? 'Day' : 'Night', c = $('#themeChip'); if (!c) return;
 c.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[md]}</svg>${name} look`;
 c.setAttribute('aria-label', 'Look: ' + name + '. Tap to change.');
}
var _at39 = applyTheme; applyTheme = function () { _at39.apply(this, arguments); try { hdChipSync(); } catch (e) {} };
hdChipSync();

/* ================= v39: typing and writing, redesigned ================= */
/* ---------- uploaded papers: read the whole paper, from title to conclusion, into parts to type ---------- */
const TYP_KEY = 'ty.papers';
var tyPapers = () => { try { const v = JSON.parse(localStorage.getItem(TYP_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
function tyPapersSave(L) { L = (L || []).slice(0, 8); if (!L.length) { try { localStorage.setItem(TYP_KEY, '[]'); return true; } catch (e) { return false; } } for (let n = L.length; n >= 1; n--) { try { localStorage.setItem(TYP_KEY, JSON.stringify(L.slice(0, n))); return true; } catch (e) {} } return false; }
const tyDone = id => { const pp = tyS().pp = tyS().pp && typeof tyS().pp === 'object' ? tyS().pp : {}; return pp[id] = Array.isArray(pp[id]) ? pp[id] : []; };
function tyNextPart(P) { const d = tyDone(P.id); for (let si = 0; si < P.secs.length; si++) for (let pi = 0; pi < P.secs[si].parts.length; pi++) if (!d.includes(si + '.' + pi)) return [si, pi]; return null; }
const TY_HEAD = /^(?:\d+(?:\.\d+)*\.?\s+)?(abstract|summary|introduction|background|literature review|aims?|objectives?|theoretical framework|conceptual framework|methods?|materials and methods|methodology|design|participants|setting|data analysis|statistical analysis|measures|procedures?|results|findings|discussion|limitations|strengths and limitations|implications(?: for [a-z ]+)?|recommendations|conclusions?|summary and conclusions?)\s*:?\s*$/i;
const TY_HEAD_INLINE = /^(abstract|background|introduction|objectives?|aims?|purpose|methods?|design|results|findings|conclusions?|discussion)\s*[:.]\s+(.{20,})$/i;
const TY_END = /^(?:\d+(?:\.\d+)*\.?\s+)?(references|bibliography|works cited|literature cited|acknowledge?ments?|funding(?: information| sources)?|conflicts? of interest|competing interests?|declarations?|disclosures?|author contributions?|data availability(?: statement)?|ethics (?:approval|statement)|supplementary (?:material|data)|appendix)\b/i;
function tyStrip(t) {
 return tyClean(String(t || '')
  .replace(/https?:\/\/\S+/g, ' ').replace(/\bdoi:\s*\S+/gi, ' ')
  .replace(/\[(?:\s*\d+\s*(?:[,\u2013\u2014-]\s*\d+\s*)*)\]/g, '')
  .replace(/\((?:[^()]*?\b(?:19|20)\d{2}[a-z]?\b[^()]*?)\)/g, m => /et al\.|;|&| and |,\s*(?:19|20)\d{2}/.test(m) ? '' : m))
  .replace(/\s+([,.;:])/g, '$1').replace(/\(\s*\)/g, '').replace(/\s{2,}/g, ' ').trim();
}
function tySplitParts(text, target) {
 const sents = String(text).match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || [text], out = []; let cur = '';
 sents.forEach(s => { s = s.trim(); if (!s) return; const n = tyWords(cur) + tyWords(s); if (cur && n > target * 1.35) { out.push(cur.trim()); cur = s; } else cur += (cur ? ' ' : '') + s; if (tyWords(cur) >= target) { out.push(cur.trim()); cur = ''; } });
 if (cur.trim()) { if (out.length && tyWords(cur) < target * 0.35) out[out.length - 1] += ' ' + cur.trim(); else out.push(cur.trim()); }
 return out.filter(x => tyWords(x) >= 3);
}
/* lines in reading order, with running headers, page numbers and captions taken out */
async function tyPdfLines(buf) {
 const lib = await needPDF(); const pdf = await lib.getDocument({data:new Uint8Array(buf)}).promise;
 const N = Math.min(pdf.numPages, 80), pages = [], wt = {};
 for (let p = 1; p <= N; p++) {
  const pgo = await pdf.getPage(p), vh = (pgo.view && pgo.view[3]) || 792, tc = await pgo.getTextContent(); const L = []; let cur = null;
  for (const it of tc.items) {
   if (typeof it.str !== 'string' || !it.transform) continue;
   const t = it.transform, fs = Math.round(Math.hypot(t[2], t[3]) * 2) / 2, y = t[5], x = t[4];
   if (it.str.trim()) wt[fs] = (wt[fs] || 0) + it.str.length;
   if (cur && Math.abs(y - cur.y) < Math.max(2, (fs || cur.fs) * 0.55)) { const gap = x - cur.xe; cur.s += (gap > (fs || 8) * 0.18 && !/\s$/.test(cur.s) && !/^\s/.test(it.str) ? ' ' : '') + it.str; cur.xe = x + (it.width || 0); if (fs > cur.fs && it.str.trim()) cur.fs = fs; }
   else { if (cur && cur.s.trim()) L.push(cur); cur = {y, fs, s:it.str, xe:x + (it.width || 0), p, edge:y > vh * 0.9 || y < vh * 0.08}; }
   if (it.hasEOL) { if (cur && cur.s.trim()) L.push(cur); cur = null; }
  }
  if (cur && cur.s.trim()) L.push(cur);
  L.forEach(l => { l.s = l.s.replace(/\s+/g, ' ').trim(); });
  pages.push(L);
 }
 const body = +(Object.entries(wt).sort((a, b) => b[1] - a[1])[0] || [0])[0] || 10;
 const rep = {}; pages.forEach(L => new Set(L.map(l => l.s.toLowerCase().replace(/\d+/g, '#'))).forEach(k => { rep[k] = (rep[k] || 0) + 1; }));
 const lim = Math.max(3, Math.ceil(pages.length * 0.4));
 const lines = [];
 pages.forEach(L => L.forEach(l => {
  const k = l.s.toLowerCase().replace(/\d+/g, '#');
  if (l.edge && l.s.length < 120 && ((pages.length >= 3 && rep[k] >= lim) || (pages.length === 2 && rep[k] === 2 && l.fs <= body))) return;
  if (l.edge && /^(page\s*)?\d{1,4}(\s*(of|\/)\s*\d{1,4})?$/i.test(l.s)) return;
  lines.push({s:l.s, fs:l.fs, p:l.p, big:l.fs >= body * 1.15});
 }));
 return {lines, body};
}
async function tyDocLines(file) {
 const n = (file.name || '').toLowerCase();
 if (/\.docx$/.test(n)) { if (!window.mammoth) await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js'); const r = await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()}); return {lines:String(r.value || '').split(/\n+/).map(s => ({s:s.trim(), fs:10, p:1, big:false, para:true})).filter(l => l.s), body:10}; }
 const t = await file.text(); return {lines:t.split(/\n\s*\n|\r\n\s*\r\n/).map(s => ({s:s.replace(/\s+/g, ' ').trim(), fs:10, p:1, big:false, para:true})).filter(l => l.s), body:10};
}
function tyBuildPaper(src, name) {
 const L = src.lines; if (!L.length) return null;
 /* title: the largest text near the top of the first page */
 let title = '';
 const first = L.filter(l => l.p === 1).slice(0, 25);
 if (first.length && !first[0].para) { const mx = Math.max(...first.map(l => l.fs)); const ti = first.filter(l => l.fs >= mx - 0.5 && l.s.length > 3).slice(0, 4); if (ti.length && mx > src.body * 1.1) title = ti.map(l => l.s).join(' '); }
 if (!title) title = (L.find(l => l.s.length > 15 && l.s.length < 200) || {s:name}).s;
 title = tyClean(title).replace(/\.$/, '').slice(0, 220);
 /* start at the abstract when there is one, otherwise just after the title */
 let start = L.findIndex(l => TY_HEAD.test(l.s) && /abstract|summary/i.test(l.s) || TY_HEAD_INLINE.test(l.s) && /^abstract/i.test(l.s));
 if (start < 0) { const ti = L.findIndex(l => title.startsWith(tyClean(l.s).slice(0, 30))); start = ti >= 0 ? ti + 1 : 0; let k = start; while (k < L.length && k < start + 15 && !TY_HEAD.test(L[k].s) && (L[k].s.length < 60 || /@|university|department|school of|hospital|received|accepted|correspond|keywords?:/i.test(L[k].s))) k++; start = k; }
 const secs = []; let sec = null, buf = '';
 const close = () => { if (sec) { sec.text = (sec.text + ' ' + buf).trim(); buf = ''; if (tyWords(sec.text) >= 15) secs.push(sec); } else buf = ''; };
 const open = h => { close(); sec = {h, text:''}; };
 for (let i = Math.max(0, start); i < L.length; i++) {
  const l = L[i], s = l.s;
  if (TY_END.test(s) && s.length < 60 && secs.length + (sec ? 1 : 0) >= 1) break;
  if (/^(fig(ure)?|table|box|supplementa\w*)\s*\.?\s*[s]?\d+[a-z]?\b/i.test(s)) continue;
  if (/^keywords?\s*[:.]|^key\s*words?\s*[:.]|^(received|accepted|published|copyright|©|correspond)/i.test(s)) continue;
  const inl = s.match(TY_HEAD_INLINE);
  if (TY_HEAD.test(s) && s.length < 70) { open(s.replace(/^\d+(\.\d+)*\.?\s+/, '').replace(/[:.]\s*$/, '')); continue; }
  if (inl && !sec) { open(inl[1]); buf = inl[2]; continue; }
  if (l.big && s.length < 90 && /[A-Za-z]{3}/.test(s) && !/[.,;]$/.test(s) && i > start) { open(s.replace(/^\d+(\.\d+)*\.?\s+/, '')); continue; }
  if (!sec) open('Opening');
  if (l.para) { buf += (buf ? '\n' : '') + s; continue; }
  if (/-$/.test(buf) && /^[a-z]/.test(s)) buf = buf.slice(0, -1) + s; else buf += (buf ? ' ' : '') + s;
 }
 close();
 const out = secs.map(x => ({h:tyClean(x.h).slice(0, 80) || 'Part', parts:tySplitParts(tyStrip(x.text), 140)})).filter(x => x.parts.length);
 /* very short pieces join the next one */
 const merged = []; out.forEach(x => { const prev = merged[merged.length - 1]; if (prev && prev.parts.join(' ').split(' ').length < 25) { prev.parts = tySplitParts(tyStrip(prev.parts.join(' ') + ' ' + x.parts.join(' ')), 140); prev.h = prev.h + ' and ' + x.h; } else merged.push(x); });
 const words = merged.reduce((n, x) => n + x.parts.reduce((m, p) => m + tyWords(p), 0), 0);
 if (words < 40) return null;
 return {id:'up' + Date.now().toString(36), t:title || name, src:name, n:words, secs:merged, ts:Date.now()};
}
function tyUpload() {
 const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.pdf,.docx,.txt,.md,application/pdf,text/plain';
 inp.addEventListener('change', async () => {
  const f = inp.files && inp.files[0]; if (!f) return;
  if (f.size > 40 * 1024 * 1024) { toast('That file is over 40 MB'); return; }
  const el = tyShell(); TY.st = {mode:'read'};
  el.className = 'typer'; el.innerHTML = tyHead('Your paper', 'Reading the file') + `<div class="tyb"><div class="tyload"><span class="tyspin" aria-hidden="true"></span><p>Reading "${esc(f.name)}", finding its sections and leaving out references, captions and page headers</p></div></div>`;
  let P = null;
  try { const src = /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? await tyPdfLines(await f.arrayBuffer()) : await tyDocLines(f); P = tyBuildPaper(src, f.name.replace(/\.[a-z0-9]+$/i, '')); }
  catch (e) { console.error('paper', e); }
  if (el.hidden) return;
  if (!P) { el.innerHTML = tyHead('Your paper', '') + `<div class="tyb"><div class="tyread"><h2>Could not read text from this file</h2><p class="tyab">A scanned PDF is a picture of the pages and has no text to read. Try the publisher's PDF, a Word file, or paste the text with My text.</p></div></div><div class="tyf"><button class="btn" data-x="tyClose">Close</button><button class="btn p" data-x="tyUp">Try another file</button></div>`; return; }
  const old = tyPapers(), L = old.filter(x => x.t !== P.t); old.filter(x => x.t === P.t).forEach(x => { try { tpGoneAdd(x.id); tpSync(x.id); } catch (e) {} }); L.unshift(P); tyPapersSave(L); tyDone(P.id); touch('settings'); try { tpSync(P.id); } catch (e) {}
  tyPaperView(P.id);
 });
 inp.click();
}
function tyPaperView(id) {
 const P = tyPapers().find(x => x.id === id); if (!P) { toast('That paper is no longer on this device'); return; }
 const el = tyShell(); el.className = 'typer'; TY.st = {mode:'read'}; TY.paper = null; TY.up = P.id;
 const d = tyDone(P.id), tot = P.secs.reduce((n, x) => n + x.parts.length, 0), nx = tyNextPart(P), pc = Math.round(100 * d.length / Math.max(1, tot));
 el.innerHTML = tyHead('Your paper', `${P.n.toLocaleString()} words · ${tot} parts · ${pc}% typed`) + `<div class="tyb"><div class="tyread tyup">
 <h2>${esc(P.t)}</h2><div class="tygoalbar"><i style="width:${pc}%"></i></div>
 <p class="note">References, figure and table captions, page headers and citation numbers are left out, so you type only the text of the paper.</p>
 ${P.secs.map((x, si) => `<section class="tysec"><div class="tysech"><b>${esc(x.h)}</b><small>${x.parts.reduce((n, p) => n + tyWords(p), 0)} words</small></div><div class="typarts">${x.parts.map((p, pi) => `<button class="typart${d.includes(si + '.' + pi) ? ' done' : ''}${nx && nx[0] === si && nx[1] === pi ? ' next' : ''}" data-x="tyPart" data-p="${P.id}" data-s="${si}" data-i="${pi}" aria-label="${esc(x.h)} part ${pi + 1} of ${x.parts.length}${d.includes(si + '.' + pi) ? ', typed' : ''}">${d.includes(si + '.' + pi) ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : pi + 1}</button>`).join('')}</div></section>`).join('')}
 <button class="linkb" data-x="tyMyPapers">My papers</button></div></div>
 <div class="tyf"><button class="btn" data-x="tyUp">Upload another</button>${nx ? `<button class="btn p" data-x="tyPart" data-p="${P.id}" data-s="${nx[0]}" data-i="${nx[1]}">${d.length ? 'Continue' : 'Start typing'}</button>` : '<button class="btn p" data-x="tyWrite">All typed: write a summary</button>'}</div>`;
}
function tyMyPapers() {
 const L = tyPapers();
 sheet('My papers', L.length ? `<div class="nlist">${L.map(P => { const tot = P.secs.reduce((n, x) => n + x.parts.length, 0), d = tyDone(P.id).length; return `<div class="nit"><button class="linkb" data-x="tyOpenUp" data-p="${P.id}" style="text-align:left;flex:1"><b>${esc(clip(P.t, 90))}</b><small style="display:block;color:var(--mute)">${d} of ${tot} parts typed · ${P.n.toLocaleString()} words</small></button><button class="ic" data-x="tyDelUp" data-p="${P.id}" aria-label="Remove this paper"><svg viewBox="0 0 24 24" class="i"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>`; }).join('')}</div><p class="note">Papers stay on this device. How far you have typed syncs with your account.</p>` : '<p class="note">Upload a PDF, Word or text file to type it part by part.</p>');
}
/* ---------- the typing screen ---------- */
tyStartType = function (text, src, meta) {
 const el = tyShell(), p = tyClean(text); if (!p) { tyClose(); return; }
 TY.st = {mode:'type', p, src:src || '', meta:meta || null, v:'', keys:0, err:0, miss:{}, t0:0, t1:0, nocase:!!tyS().nocase, saved:false, combo:0, best:0, samples:[], lastS:0};
 el.className = 'typer tech';
 const sub = meta && meta.label ? meta.label : (TY.paper && src === TY.paper.t ? 'Step 2 of 3: type' : 'Typing practice');
 const R = 52, C = Math.PI * R;
 el.innerHTML = tyHead(meta && meta.title ? meta.title : (TY.paper && src === TY.paper.t ? 'Type a paper' : 'Typing'), sub) + `<div class="thud">
 <div class="tgauge"><svg viewBox="0 0 120 70" aria-hidden="true"><path d="M8 62a52 52 0 0 1 104 0" class="gtr"></path><path d="M8 62a52 52 0 0 1 104 0" class="gfg" id="tyArc" stroke-dasharray="0 ${C.toFixed(1)}"></path></svg><div><b id="tyWpm">0</b><small>wpm</small></div></div>
 <div class="tcells"><span><b id="tyAcc">100%</b><small>accuracy</small></span><span><b id="tyTime">0:00</b><small>time</small></span><span><b id="tyProg">0/${tyWords(p)}</b><small>words</small></span></div>
 <span class="tcombo" id="tyCombo" hidden></span></div>
 <div class="typrog"><i id="tyBar"></i></div>
 <div class="tyb tybox" id="tyBox"><p class="tytxt" id="tyTxt"></p></div>
 <div class="tyinw"><label class="tterm"><span aria-hidden="true">&gt;</span><input id="tyIn" class="tyin" type="text" maxlength="${p.length}" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Type the text above here" placeholder="Start typing"></label>
 <div class="tyrow2"><small>${TY.st.nocase ? 'Capitals ignored · ' : ''}Red shows a mistake. Backspace to fix it.</small><button class="linkb" data-x="tyFinish">Finish</button></div></div>`;
 TY.st.C = C;
 tyRender(); setTimeout(() => { const t = $('#tyIn'); if (t) t.focus(); }, 60);
};
tyRender = function () {
 const s = TY.st, box = $('#tyTxt'); if (!s || !box) return;
 const p = s.p, v = s.v; let h = '', run = '', cls = '';
 const flush = () => { if (run) h += `<span class="${cls}">${esc(run)}</span>`; run = ''; };
 for (let i = 0; i < v.length; i++) { const c = tyEq(v[i], p[i]) ? 'ok' : 'bad'; if (c !== cls) { flush(); cls = c; } run += (c === 'bad' && p[i] === ' ') ? '\u00b7' : p[i]; }
 flush();
 if (v.length < p.length) {
  let we = p.indexOf(' ', v.length + 1); if (we < 0) we = p.length;
  h += `<span class="cur">${esc(p[v.length])}</span><span class="cw">${esc(p.slice(v.length + 1, we))}</span><span class="rest">${esc(p.slice(we))}</span>`;
 }
 box.innerHTML = h;
 const cur = box.querySelector('.cur'), wrap = $('#tyBox');
 if (cur && wrap) { const top = cur.offsetTop - wrap.clientHeight * 0.32; if (Math.abs(wrap.scrollTop - top) > 20) wrap.scrollTop = Math.max(0, top); }
 tyStats();
};
tyStats = function () {
 const s = TY.st; if (!s || s.mode !== 'type') return;
 const sec = s.t0 ? ((s.t1 || Date.now()) - s.t0) / 1000 : 0, ok = tyCorrect();
 const wpm = sec >= 1 ? Math.round(ok / 5 / (sec / 60)) : 0, acc = s.keys ? Math.max(0, Math.floor(100 * (s.keys - s.err) / s.keys)) : 100;
 if (s.t0 && !s.t1 && sec - s.lastS >= 2 && sec > 3) { s.samples.push(wpm); s.lastS = sec; if (s.samples.length > 400) s.samples.shift(); }
 const q = id => document.getElementById(id);
 if (q('tyWpm')) q('tyWpm').textContent = wpm; if (q('tyAcc')) q('tyAcc').textContent = acc + '%';
 if (q('tyTime')) q('tyTime').textContent = Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0');
 if (q('tyProg')) q('tyProg').textContent = tyWords(s.v) + '/' + tyWords(s.p);
 if (q('tyBar')) q('tyBar').style.width = (100 * s.v.length / s.p.length).toFixed(1) + '%';
 const arc = q('tyArc'); if (arc && s.C) { const top = Math.max(80, tyBest() + 10); arc.setAttribute('stroke-dasharray', (Math.min(1, wpm / top) * s.C).toFixed(1) + ' ' + s.C.toFixed(1)); }
 const cb = q('tyCombo'); if (cb) { if (s.combo >= 15) { cb.hidden = false; cb.textContent = s.combo + ' in a row'; cb.classList.toggle('hot', s.combo >= 60); } else cb.hidden = true; }
 return {sec, wpm, acc, ok};
};
document.addEventListener('input', e => {
 if (e.target.id !== 'tyIn') return; const s = TY.st; if (!s || s.mode !== 'type') return;
 /* the combo counts letters typed right in a row; the v37 handler has already counted keys and mistakes */
 const v = s.v; let c = s.combo;
 for (let k = (s._cl || 0); k < v.length; k++) { if (tyEq(v[k], s.p[k])) { c++; if (c > s.best) s.best = c; } else c = 0; }
 if (v.length < (s._cl || 0)) { /* backspace keeps the run unless a mistake was fixed */ }
 s._cl = v.length; s.combo = c; tyStats();
});
tyFinish = function () {
 const s = TY.st; if (!s || s.mode !== 'type' || s.saved) return;
 if (!s.t0 || !s.v.length) { toast('Type a little first'); return; }
 s.t1 = Date.now(); tyStop(); const st = tyStats(); s.saved = true; s.mode = 'done';
 const words = tyWords(s.v), isBest = st.wpm > tyBest() && words >= 20;
 tyLog(words, st.sec, {m:'type', w:words, wpm:st.wpm, acc:st.acc, sec:Math.round(st.sec), src:clip(s.src, 160)});
 const fromPaper = TY.paper && s.src === TY.paper.t;
 if (fromPaper) { const ss = tyS(); if (ss.cur && ss.cur.p && ss.cur.p.id === TY.paper.id) { ss.cur.done = 1; touch('settings'); } }
 let nextBtn = '';
 if (s.meta && s.meta.up) { const d = tyDone(s.meta.up), k = s.meta.si + '.' + s.meta.pi; if (s.v.length >= s.p.length * 0.9 && !d.includes(k)) { d.push(k); touch('settings'); } const P = tyPapers().find(x => x.id === s.meta.up), nx = P && tyNextPart(P); nextBtn = nx ? `<button class="btn" data-x="tyOpenUp" data-p="${P.id}">Paper</button><button class="btn p" data-x="tyPart" data-p="${P.id}" data-s="${nx[0]}" data-i="${nx[1]}">Next part</button>` : `<button class="btn" data-x="tyOpenUp" data-p="${s.meta.up}">Paper</button><button class="btn p" data-x="tyWrite">Write a summary</button>`; }
 const miss = Object.entries(s.miss).sort((a, b) => b[1] - a[1]).slice(0, 5);
 const g = tyS().goal, d = tyDay(), left = Math.max(0, g - d.w);
 const sm = s.samples.length > 1 ? s.samples : [st.wpm, st.wpm], mx = Math.max(10, ...sm), W = 300, H = 70;
 const pts = sm.map((y, i) => `${(i / (sm.length - 1) * W).toFixed(1)},${(H - 6 - y / mx * (H - 14)).toFixed(1)}`).join(' ');
 const avg = sm.reduce((a, b) => a + b, 0) / sm.length, sd = Math.sqrt(sm.reduce((a, b) => a + (b - avg) * (b - avg), 0) / sm.length), cons = avg ? Math.max(0, Math.round(100 - sd / avg * 100)) : 100;
 $('#typer').innerHTML = tyHead(s.meta && s.meta.title ? s.meta.title : fromPaper ? 'Type a paper' : 'Typing', s.meta && s.meta.label ? s.meta.label + ' · done' : fromPaper ? 'Step 2 of 3: done' : 'Done') + `<div class="tyb"><div class="tydone">
 ${isBest ? '<span class="tytag best">New best speed</span>' : ''}
 <div class="tybig"><b>${st.wpm}</b><small>words per minute</small></div>
 <div class="tcells big"><span><b>${st.acc}%</b><small>accuracy</small></span><span><b>${cons}%</b><small>steady pace</small></span><span><b>${s.best}</b><small>best run</small></span><span><b>${Math.floor(st.sec / 60)}:${String(Math.round(st.sec % 60)).padStart(2, '0')}</b><small>time</small></span></div>
 <svg class="tspark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Your speed while typing"><polyline points="${pts}"></polyline></svg>
 ${miss.length ? `<p class="tymiss">Keys to practise ${miss.map(m => `<kbd>${esc(m[0])}</kbd>`).join('')}</p>` : '<p class="tymiss">No mistakes. Excellent.</p>'}
 <div class="tygoalbar"><i style="width:${Math.min(100, 100 * d.w / g).toFixed(1)}%"></i></div>
 <p class="note">${d.w.toLocaleString()} of ${g.toLocaleString()} words today${left ? `: ${left.toLocaleString()} to go` : '. Goal reached, masha Allah!'} · +${tyXP(todayKey())} points</p></div></div>
 <div class="tyf">${nextBtn || (fromPaper ? '<button class="btn" data-x="tyAnother">Next paper</button><button class="btn p" data-x="tySum">Write a summary</button>' : '<button class="btn" data-x="tyClose">Close</button><button class="btn p" data-x="tyPaper">Type a paper</button>')}</div>`;
};
/* ---------- writing with a prompt you can change ---------- */
tyStartWrite = function (fromPaper) {
 const el = tyShell(), p = fromPaper && TY.paper; el.className = 'typer';
 const q = p ? 'From memory, summarise this paper in your own words: what was studied, how, what was found, and what it means for your work.' : TY_PROMPTS[Math.floor(Math.random() * TY_PROMPTS.length)];
 const aim = p ? 100 : Math.max(100, Math.min(500, tyS().goal - tyDay().w));
 TY.st = {mode:'write', q, src:p ? p.t : '', ab:p ? p.ab : '', aim, txt:'', t0:0, saved:false};
 el.innerHTML = tyHead(p ? 'Type a paper' : 'Write', p ? 'Step 3 of 3: summarise' : 'Writing practice') + `<div class="tyb tywb">
 <label class="tyqlab" for="tyQ">Your prompt <span>change it to anything you want to write about</span></label>
 <textarea id="tyQ" class="tyqedit" rows="3" maxlength="600">${esc(q)}</textarea>
 <div class="tyqrow">${p ? `<p class="tymeta">${esc(p.t)}</p>` : '<button class="linkb" data-x="tyPrompt">Another prompt</button>'}<button class="linkb" data-x="tyQClear">Clear prompt</button></div>
 <textarea id="tyW" class="tyw" placeholder="Start writing" spellcheck="true" autocapitalize="sentences" aria-label="Your writing"></textarea></div>
 <div class="tywf"><div class="tywc"><div class="tygoalbar"><i id="tyWBar"></i></div><small id="tyWInfo">0 of ${aim} words</small></div>
 <button class="btn" data-x="tyFb">Feedback</button><button class="btn p" data-x="tySave">Save</button></div>`;
 setTimeout(() => { const t = $('#tyW'); if (t) t.focus(); }, 60);
};
document.addEventListener('input', e => { if (e.target.id === 'tyQ' && TY.st && TY.st.mode === 'write') TY.st.q = String(e.target.value || '').trim() || 'Free writing'; });
/* ---------- the Library card and the Today card ---------- */
function tyWeek() { const s = tyS(), out = []; for (let k = 6; k >= 0; k--) { const x = new Date(); x.setDate(x.getDate() - k); const kk = key(x); out.push([kk, (s.log[kk] || {}).w || 0]); } return out; }
function tyContinue() { const L = tyPapers(); for (const P of L) { const nx = tyNextPart(P); if (nx) { const d = tyDone(P.id).length, tot = P.secs.reduce((n, x) => n + x.parts.length, 0); if (d) return {P, nx, d, tot}; } } return null; }
function tyPanel(compact) {
 const s = tyS(), d = tyDay(), g = s.goal, pc = Math.min(1, d.w / g), C = 2 * Math.PI * 30, st = tyStreak(), best = tyBest(), pts = tyXP(todayKey()), wk = tyWeek(), mx = Math.max(g, ...wk.map(z => z[1])), co = tyContinue();
 return `<div class="tpanel">
 <div class="tptop"><div class="tpring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" class="tr"></circle><circle cx="36" cy="36" r="30" class="fg${pc >= 1 ? ' done' : ''}" stroke-dasharray="${(pc * C).toFixed(1)} ${C.toFixed(1)}"></circle></svg><span>${Math.round(pc * 100)}%</span></div>
 <div class="tpnums"><b>${d.w.toLocaleString()}<small> / ${g.toLocaleString()} words</small></b>
 <div class="tpchips"><span class="tpc fl"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/></svg>${st} day${st === 1 ? '' : 's'}</span>${best ? `<span class="tpc">${best} wpm best</span>` : ''}<span class="tpc pt">+${pts} pts</span></div></div></div>
 <div class="tpweek" aria-label="Words in the last 7 days">${wk.map(z => `<span title="${esc(niceDay(z[0]))}: ${z[1]} words"><i style="height:${Math.max(6, Math.round(z[1] / mx * 100))}%" class="${z[1] >= g ? 'met' : z[1] ? 'on' : ''}"></i><small>${fromKey(z[0]).toLocaleDateString('en-US', {weekday:'narrow'})}</small></span>`).join('')}</div>
 ${co ? `<button class="tpcont" data-x="tyPart" data-p="${co.P.id}" data-s="${co.nx[0]}" data-i="${co.nx[1]}"><span><small>Continue your paper</small><b>${esc(clip(co.P.t, 70))}</b></span><em>${co.d}/${co.tot}</em></button>` : ''}
 <div class="tpacts"><button class="tpb p" data-x="tyPaper"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>Type a paper</button><button class="tpb" data-x="tyUp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>Upload paper</button><button class="tpb" data-x="tyWrite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h7M14.5 4.5l5 5L10 19H5v-5z"/></svg>Write</button>${compact ? '' : '<button class="tpb" data-x="tyOwn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8a2 2 0 0 1 2 2v14l-6-3-6 3V6a2 2 0 0 1 2-2z"/></svg>Paste text</button>'}</div></div>`;
}
typingCard = function () {
 const el = $('#libType'); if (!el) return;
 el.innerHTML = `<div class="lsec"><h2>Typing and writing</h2><div class="tylinks"><button class="linkb" data-x="tyMyPapers">Papers</button><button class="linkb" data-x="tyHist">Writing</button><button class="linkb" data-x="tyGoal">Goal</button></div></div>` + tyPanel(false);
};
tyDayCard = function () {
 const el = $('#tyDay'); if (!el) return;
 el.innerHTML = `<div class="ch"><h2>Typing and writing</h2><button class="linkb" data-x="tyGoal">Goal</button></div>` + tyPanel(true);
};
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 switch (b.dataset.x) {
  case 'tyUp': closeSheet(); tyUpload(); return;
  case 'tyMyPapers': tyMyPapers(); return;
  case 'tyOpenUp': closeSheet(); tyPaperView(b.dataset.p); return;
  case 'tyDelUp': { const L = tyPapers().filter(x => x.id !== b.dataset.p); tyPapersSave(L); const pp = tyS().pp; if (pp) delete pp[b.dataset.p]; touch('settings'); tyMyPapers(); typingCard(); tyDayCard(); toast('Paper removed from this device'); return; }
  case 'tyPart': { closeSheet(); const P = tyPapers().find(x => x.id === b.dataset.p); if (!P) { toast('That paper is on another device. Upload it here to keep typing.'); return; } const si = +b.dataset.s, pi = +b.dataset.i, sec = P.secs[si]; if (!sec || !sec.parts[pi]) return; TY.paper = null; tyStartType(sec.parts[pi], P.t, {up:P.id, si, pi, title:clip(P.t, 60), label:`${sec.h} · part ${pi + 1} of ${sec.parts.length}`}); return; }
  case 'tyQClear': { const q = $('#tyQ'); if (q) { q.value = ''; q.focus(); if (TY.st) TY.st.q = 'Free writing'; } return; }
 }
});
/* "Another prompt" now changes only the prompt and keeps what you wrote */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x=tyPrompt]'); if (!b) return;
 e.stopImmediatePropagation();
 const q = $('#tyQ'); if (!q || !TY.st || TY.st.mode !== 'write') return;
 let n = q.value; for (let i = 0; i < 6 && n === q.value; i++) n = TY_PROMPTS[Math.floor(Math.random() * TY_PROMPTS.length)];
 q.value = n; TY.st.q = n;
}, true);

var _sh39 = tyShell; tyShell = function () { const el = _sh39.apply(this, arguments); el.classList.remove('tech'); return el; };

/* ================= v40: typing and writing, natural look ================= */
/* A plant grows with the words you type and write today: a seed, a sprout, a sapling, then a tree that flowers when you reach your goal. */
function tyPlant(pc, cls) {
 pc = Math.max(0, Math.min(1, +pc || 0));
 const h = 14 + pc * 58, top = 96 - h, nL = Math.min(8, Math.floor(pc * 9)), done = pc >= 1;
 let leaves = '';
 for (let i = 0; i < nL; i++) {
  const y = 92 - (i + 1) * (h / (nL + 1)), side = i % 2 ? 1 : -1, s = 0.7 + 0.5 * (i / Math.max(1, nL));
  leaves += `<path class="lf" style="animation-delay:${(i * 0.37).toFixed(2)}s" transform="translate(60 ${y.toFixed(1)}) scale(${(side * s).toFixed(2)} ${s.toFixed(2)})" d="M0 0C6-9 18-10 24-6C18 2 7 4 0 0Z"/>`;
 }
 const crown = pc >= 0.55 ? `<g class="crown"><circle cx="60" cy="${(top + 4).toFixed(1)}" r="${(8 + pc * 14).toFixed(1)}"/><circle cx="${(48 - pc * 4).toFixed(1)}" cy="${(top + 12).toFixed(1)}" r="${(6 + pc * 9).toFixed(1)}"/><circle cx="${(72 + pc * 4).toFixed(1)}" cy="${(top + 12).toFixed(1)}" r="${(6 + pc * 9).toFixed(1)}"/></g>` : '';
 const flowers = done ? [[52, top + 2], [68, top + 6], [60, top - 6], [46, top + 14], [74, top + 16]].map(p => `<circle class="fl" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join('') : '';
 const seed = pc < 0.04 ? '<ellipse class="seed" cx="60" cy="93" rx="5" ry="3.4"/>' : '';
 return `<svg class="typlant ${cls || ''}" viewBox="0 0 120 110" role="img" aria-label="Your plant: ${Math.round(pc * 100)}% of today's goal"><ellipse class="soil" cx="60" cy="100" rx="40" ry="7"/>${seed}${pc >= 0.04 ? `<g class="sway"><path class="stem" d="M60 98 C${(58 - pc * 4).toFixed(1)} ${(98 - h * 0.4).toFixed(1)} ${(62 + pc * 4).toFixed(1)} ${(98 - h * 0.7).toFixed(1)} 60 ${top.toFixed(1)}" stroke-width="${(2 + pc * 4).toFixed(1)}"/>${crown}${leaves}${flowers}</g>` : ''}</svg>`;
}
tyPanel = function (compact) {
 const s = tyS(), d = tyDay(), g = s.goal, pc = Math.min(1, d.w / g), st = tyStreak(), best = tyBest(), pts = tyXP(todayKey()), wk = tyWeek(), mx = Math.max(g, ...wk.map(z => z[1])), co = tyContinue();
 const stage = pc >= 1 ? 'In bloom' : pc >= 0.55 ? 'Young tree' : pc >= 0.25 ? 'Sapling' : pc > 0 ? 'Sprout' : 'Seed';
 return `<div class="npanel">
 <div class="nptop">${tyPlant(pc)}
 <div class="npnums"><small>${stage} · ${Math.round(pc * 100)}%</small><b>${d.w.toLocaleString()}<span> / ${g.toLocaleString()} words</span></b>
 <div class="npbar"><i style="width:${(pc * 100).toFixed(1)}%"></i></div>
 <div class="npchips"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/></svg>${st} day${st === 1 ? '' : 's'}</span>${best ? `<span>${best} wpm best</span>` : ''}<span class="pt">+${pts} points</span></div></div></div>
 <div class="npweek" aria-label="Words in the last 7 days">${wk.map(z => `<span title="${esc(niceDay(z[0]))}: ${z[1]} words"><i style="height:${Math.max(6, Math.round(z[1] / mx * 100))}%" class="${z[1] >= g ? 'met' : z[1] ? 'on' : ''}"></i><small>${fromKey(z[0]).toLocaleDateString('en-US', {weekday:'narrow'})}</small></span>`).join('')}</div>
 ${co ? `<button class="npcont" data-x="tyPart" data-p="${co.P.id}" data-s="${co.nx[0]}" data-i="${co.nx[1]}"><span><small>Continue your paper</small><b>${esc(clip(co.P.t, 70))}</b></span><em>${co.d}/${co.tot}</em></button>` : ''}
 <div class="npacts${compact ? '' : ' n3'}"><button class="npb p" data-x="tyPaper"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>Type a paper</button><button class="npb" data-x="tyUp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>Upload</button><button class="npb" data-x="tyWrite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h7M14.5 4.5l5 5L10 19H5v-5z"/></svg>Write</button>${compact ? '' : '<button class="npb" data-x="tyOwn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8a2 2 0 0 1 2 2v14l-6-3-6 3V6a2 2 0 0 1 2-2z"/></svg>Paste</button>'}</div></div>`;
};
/* ---------- papers: sections of up to 500 words ---------- */
function tySplit500(text) {
 const n = tyWords(text); if (n <= 500) return [String(text).trim()];
 const k = Math.ceil(n / 500), target = Math.ceil(n / k);
 const sents = String(text).match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) || [text], out = []; let cur = '';
 sents.forEach(s => { s = s.trim(); if (!s) return; if (cur && tyWords(cur) + tyWords(s) > target && out.length < k - 1) { out.push(cur.trim()); cur = s; } else cur += (cur ? ' ' : '') + s; });
 if (cur.trim()) out.push(cur.trim());
 /* a single very long sentence run is cut by words so no part is over 500 */
 return out.flatMap(p => { const w = p.split(/\s+/); if (w.length <= 520) return [p]; const r = []; for (let i = 0; i < w.length; i += 500) r.push(w.slice(i, i + 500).join(' ')); return r; });
}
var _tp40 = tyPapers; tyPapers = function () {
 const L = _tp40(); let ch = false;
 L.forEach(P => { if (P && P.v !== 3 && Array.isArray(P.secs)) { P.secs = P.secs.map(x => ({h:x.h, parts:tySplit500((x.parts || []).join(' '))})); P.v = 3; ch = true; const pp = tyS().pp; if (pp && pp[P.id]) pp[P.id] = []; } });
 if (ch) tyPapersSave(L);
 return L;
};
var _bp40 = tyBuildPaper; tyBuildPaper = function () { const P = _bp40.apply(this, arguments); if (P) { P.secs = P.secs.map(x => ({h:x.h, parts:tySplit500(x.parts.join(' '))})); P.v = 3; } return P; };
/* ---------- the typing screen ---------- */
var _st40 = tyStartType; tyStartType = function (text, src, meta) {
 _st40(text, src, meta);
 const el = $('#typer'); if (!el || !TY.st || TY.st.mode !== 'type') return;
 el.classList.remove('tech'); el.classList.add('nature');
 const hud = el.querySelector('.thud');
 if (hud && !el.querySelector('.thills')) { const sv = document.createElement('div'); sv.className = 'thills'; sv.setAttribute('aria-hidden', 'true'); sv.innerHTML = '<svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 60V34C60 14 110 18 170 30S290 50 400 22V60Z"/><path class="b" d="M0 60V44C80 30 150 36 230 46S340 54 400 40V60Z"/></svg>'; el.querySelector('#tyBox').appendChild(sv); }
 /* sections of an uploaded paper: switch between them here */
 if (meta && meta.up) {
  const P = tyPapers().find(x => x.id === meta.up); if (!P) return;
  const d = tyDone(P.id), bar = document.createElement('div'); bar.className = 'tsecbar'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', 'Sections of this paper');
  bar.innerHTML = P.secs.map((x, si) => { const dn = x.parts.filter((_, pi) => d.includes(si + '.' + pi)).length, on = si === meta.si; return `<button role="tab" aria-selected="${on}" class="tsec${on ? ' on' : ''}${dn === x.parts.length ? ' done' : ''}" data-x="tySec" data-p="${P.id}" data-s="${si}"><span>${esc(x.h)}</span><small>${dn}/${x.parts.length}</small></button>`; }).join('');
  const sec = P.secs[meta.si];
  if (sec && sec.parts.length > 1) bar.innerHTML += `<span class="tpdots">${sec.parts.map((_, pi) => `<button class="tpd${pi === meta.pi ? ' on' : ''}${d.includes(meta.si + '.' + pi) ? ' done' : ''}" data-x="tyPart" data-p="${P.id}" data-s="${meta.si}" data-i="${pi}" aria-label="Part ${pi + 1} of ${sec.parts.length}">${pi + 1}</button>`).join('')}</span>`;
  const prog = el.querySelector('.typrog'); if (prog) prog.after(bar);
  const on = bar.querySelector('.tsec.on'); if (on) on.scrollIntoView({inline:'center', block:'nearest'});
 }
};
var _fn40 = tyFinish; tyFinish = function () {
 const was = TY.st && TY.st.mode === 'type' && !TY.st.saved; _fn40.apply(this, arguments);
 const el = $('#typer'); if (!was || !el) return;
 el.classList.remove('tech'); el.classList.add('nature');
 const big = el.querySelector('.tybig'); if (big && !el.querySelector('.tydone .typlant')) { const g = tyS().goal, d = tyDay(); big.insertAdjacentHTML('beforebegin', tyPlant(Math.min(1, d.w / g), 'big')); }
};
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x=tySec]'); if (!b) return;
 const P = tyPapers().find(x => x.id === b.dataset.p); if (!P) return;
 const si = +b.dataset.s, sec = P.secs[si]; if (!sec) return;
 const d = tyDone(P.id); let pi = sec.parts.findIndex((_, i) => !d.includes(si + '.' + i)); if (pi < 0) pi = 0;
 tyPartial(); TY.paper = null;
 tyStartType(sec.parts[pi], P.t, {up:P.id, si, pi, title:clip(P.t, 60), label:`${sec.h} · part ${pi + 1} of ${sec.parts.length}`});
});

document.addEventListener('click', e => { const b = e.target.closest('[data-x=tyPart]'); if (b && TY.st && TY.st.mode === 'type') tyPartial(); }, true);

/* ================= v41: uploaded papers sync (their text only) ================= */
/* The text the app took out of a paper is saved in your account (one record per paper), so you can type it on any device.
   The original file is not uploaded. A deleted paper is remembered as deleted, so it does not come back. */
var TPREM = {}, TPFIRST = false;
const TPG_KEY = 'ty.gone';
const tpGone = () => { try { const v = JSON.parse(localStorage.getItem(TPG_KEY) || '[]'); return new Set(Array.isArray(v) ? v : []); } catch (e) { return new Set(); } };
function tpGoneAdd(id) { const g = tpGone(); g.add(id); try { localStorage.setItem(TPG_KEY, JSON.stringify([...g].slice(-200))); } catch (e) {} }
const tpSync = id => { try { touch('tp_' + id); } catch (e) {} };
function tpDelete(id) { tpGoneAdd(id); const L = tyPapers().filter(x => x.id !== id); tyPapersSave(L); const pp = tyS().pp; if (pp) delete pp[id]; touch('settings'); tpSync(id); }
var _dd41 = docData; docData = function (id) {
 if (String(id).startsWith('tp_')) {
  const pid = String(id).slice(3), P = tyPapers().find(x => x.id === pid);
  if (!P || tpGone().has(pid)) return {type:'tp', pid, gone:1, ts:Date.now()};
  const d = {type:'tp', pid, t:P.t || '', src:P.src || '', n:+P.n || 0, secs:P.secs || [], ts:+P.ts || Date.now(), v:P.v || 3};
  if (JSON.stringify(d).length > 900000) return {type:'tp', pid, big:1, t:P.t || '', ts:+P.ts || Date.now()};
  return fsEnc(d);
 }
 return _dd41(id);
};
var _as41 = applySnap; applySnap = function (snap) {
 let ch = _as41(snap);
 try {
  let seen = false;
  snap.docs.forEach(ds => { const v = fsDec(ds.data()); if (v && v.type === 'tp' && v.pid && !(ds.metadata && ds.metadata.hasPendingWrites)) { TPREM[v.pid] = v; } seen = true; });
  const gone = tpGone(); let L = tyPapers(), changed = false;
  Object.values(TPREM).forEach(r => {
   const i = L.findIndex(x => x.id === r.pid);
   if (r.gone) { if (i >= 0) { L.splice(i, 1); changed = true; } gone.add(r.pid); tpGoneAdd(r.pid); return; }
   if (r.big || gone.has(r.pid)) return;
   if (i < 0) { if (Array.isArray(r.secs) && r.secs.length) { L.push({id:r.pid, t:r.t, src:r.src, n:r.n, secs:r.secs, ts:r.ts, v:r.v || 3}); changed = true; } }
   else if ((+r.ts || 0) > (+L[i].ts || 0) && Array.isArray(r.secs)) { L[i] = {id:r.pid, t:r.t, src:r.src, n:r.n, secs:r.secs, ts:r.ts, v:r.v || 3}; changed = true; }
  });
  if (changed) { L.sort((a, b) => (+b.ts || 0) - (+a.ts || 0)); tyPapersSave(L); try { typingCard(); tyDayCard(); } catch (e) {} }
  /* the first time this device talks to your account, papers it already has are sent up */
  if (seen && !TPFIRST) { TPFIRST = true; tyPapers().forEach(P => { if (!TPREM[P.id] && !gone.has(P.id)) dirty.add('tp_' + P.id); }); if ([...dirty].some(x => String(x).startsWith('tp_'))) { pdSave(); clearTimeout(tmr); tmr = setTimeout(flush, 900); } }
 } catch (e) { console.error('paper sync', e); }
 return ch;
};

/* ================= v41: Word rain, a typing game ================= */
const GAME_WORDS = ('access action advice answer balance between brain breath calm cancer care carry change clear clinic cohort community confidence culture data design digital dose energy equity evidence family focus friend garden gentle growth habit health hope impact insight journal kindness language learn listen measure method mind model morning nurse outcome patient patience peace plan policy portal practice prayer progress quality question quiet reading reason record research respect result rhythm sample science screening share sleep sound spirit steady story strength study support survey symptom teach theme theory therapy thought trial trust truth value variable voice walk water wisdom wonder write').split(' ');
function gameWords() {
 const extra = [];
 try { tyPapers().slice(0, 3).forEach(P => P.secs.forEach(x => x.parts.forEach(t => (t.toLowerCase().match(/\b[a-z]{4,10}\b/g) || []).forEach(w => extra.push(w))))); } catch (e) {}
 const stop = new Set('that this with from were have been their which these those there them they than then into also more most such when what where while about after before over under other some only very much many each both between among within without'.split(' '));
 const cnt = {}; extra.forEach(w => { if (!stop.has(w)) cnt[w] = (cnt[w] || 0) + 1; });
 const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 80).map(x => x[0]);
 return [...new Set([...GAME_WORDS, ...top])];
}
function gameOpen() {
 const el = tyShell(); el.classList.add('game');
 const G = tyS().game = tyS().game && typeof tyS().game === 'object' ? tyS().game : {best:0, plays:0};
 TY.st = {mode:'gameidle'};
 el.innerHTML = tyHead('Word rain', 'A typing game') + `<div class="tyb"><div class="gintro">
 <svg viewBox="0 0 120 90" class="gart" aria-hidden="true"><rect x="10" y="78" width="100" height="6" rx="3"></rect><g class="gdrop"><rect x="18" y="12" width="34" height="14" rx="7"></rect><rect x="64" y="34" width="40" height="14" rx="7"></rect><rect x="30" y="54" width="30" height="14" rx="7"></rect></g></svg>
 <h2>Words fall. Type them before they land.</h2>
 <p>Type a falling word and it pops. Each word that reaches the ground costs a life, and you have three. The rain gets faster as you go. Words you pop count toward today's goal.</p>
 <div class="gstats"><span><b>${G.best || 0}</b><small>best score</small></span><span><b>${G.plays || 0}</b><small>games played</small></span></div>
 </div></div><div class="tyf"><button class="btn" data-x="tyClose">Close</button><button class="btn p" data-x="gameStart">Start</button></div>`;
}
function gameStart() {
 const el = tyShell(); el.classList.add('game');
 const S0 = {mode:'game', words:gameWords(), live:[], score:0, lives:3, lvl:1, popped:0, miss:0, t0:performance.now(), last:performance.now(), next:0, paused:false, over:false, raf:0, chars:0, sec0:Date.now()};
 TY.st = S0;
 el.innerHTML = tyHead('Word rain', 'Type the falling words') + `<div class="ghud"><span><b id="gScore">0</b><small>score</small></span><span><b id="gLvl">1</b><small>level</small></span><span><b id="gPop">0</b><small>words</small></span><span class="glives" id="gLives" aria-label="3 lives">${'<i></i>'.repeat(3)}</span></div>
 <div class="garea" id="gArea" aria-live="off"><div class="gground"></div></div>
 <div class="tyinw"><label class="tterm"><span aria-hidden="true">&gt;</span><input id="gIn" class="tyin" type="text" maxlength="24" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Type a falling word" placeholder="Type a word"></label>
 <div class="tyrow2"><small>Lowercase is fine. Pops when the word is complete.</small><button class="linkb" data-x="gamePause">Pause</button></div></div>`;
 setTimeout(() => { const i = $('#gIn'); if (i) i.focus(); }, 60);
 S0.raf = requestAnimationFrame(gameTick);
}
function gameSpawn(s, A) {
 const pool = s.words, w = pool[Math.floor(Math.random() * pool.length)];
 if (s.live.some(x => x.w === w)) return;
 const d = document.createElement('span'); d.className = 'gw'; d.textContent = w; A.appendChild(d);
 const maxX = Math.max(10, A.clientWidth - d.offsetWidth - 10);
 const x = 10 + Math.random() * (maxX - 10);
 d.style.transform = `translate(${x.toFixed(0)}px,-30px)`;
 s.live.push({w, el:d, x, y:-30});
}
function gameTick(now) {
 const s = TY.st; if (!s || s.mode !== 'game' || s.over) return;
 const A = $('#gArea'); if (!A) return;
 const dt = Math.min(0.05, (now - s.last) / 1000); s.last = now;
 if (!s.paused) {
  const H = A.clientHeight - 34, fall = Math.max(3.6, 10 - (s.lvl - 1) * 0.65), every = Math.max(0.85, 2.3 - (s.lvl - 1) * 0.17);
  s.next -= dt; if (s.next <= 0) { gameSpawn(s, A); s.next = every * (0.75 + Math.random() * 0.5); }
  const v = (H + 30) / fall;
  for (let i = s.live.length - 1; i >= 0; i--) {
   const o = s.live[i]; o.y += v * dt; o.el.style.transform = `translate(${o.x.toFixed(0)}px,${o.y.toFixed(0)}px)`;
   if (o.y >= H) { o.el.classList.add('gland'); setTimeout(() => o.el.remove(), 260); s.live.splice(i, 1); s.lives--; gameLives(); if (s.lives <= 0) { gameOver(); return; } }
  }
 }
 s.raf = requestAnimationFrame(gameTick);
}
function gameLives() { const L = $('#gLives'), s = TY.st; if (!L || !s) return; L.innerHTML = '<i></i>'.repeat(Math.max(0, s.lives)) + '<i class="off"></i>'.repeat(Math.max(0, 3 - s.lives)); L.setAttribute('aria-label', s.lives + ' lives'); L.classList.remove('hit'); void L.offsetWidth; L.classList.add('hit'); }
document.addEventListener('input', e => {
 if (e.target.id !== 'gIn') return; const s = TY.st; if (!s || s.mode !== 'game' || s.over) return;
 const v = String(e.target.value || '').toLowerCase().replace(/[^a-z]/g, '');
 if (v !== e.target.value) e.target.value = v;
 let target = null; s.live.forEach(o => { if (v && o.w.startsWith(v) && (!target || o.y > target.y)) target = o; });
 s.live.forEach(o => { if (o !== target && o.el.classList.contains('on')) { o.el.classList.remove('on'); o.el.textContent = o.w; } });
 if (target) { target.el.classList.add('on'); target.el.innerHTML = `<b>${esc(target.w.slice(0, v.length))}</b>${esc(target.w.slice(v.length))}`; }
 e.target.parentElement.classList.toggle('bad', !!v && !target);
 if (target && v === target.w) {
  s.popped++; s.chars += v.length; s.score += v.length * s.lvl;
  target.el.classList.add('gpop'); const el = target.el; setTimeout(() => el.remove(), 280);
  s.live = s.live.filter(o => o !== target); e.target.value = ''; e.target.parentElement.classList.remove('bad');
  if (s.popped % 8 === 0) s.lvl++;
  const q = id => document.getElementById(id); q('gScore').textContent = s.score; q('gLvl').textContent = s.lvl; q('gPop').textContent = s.popped;
 }
});
function gamePause(force) {
 const s = TY.st; if (!s || s.mode !== 'game' || s.over) return;
 s.paused = force != null ? force : !s.paused;
 const b = $('#typer [data-x=gamePause]'); if (b) b.textContent = s.paused ? 'Resume' : 'Pause';
 const A = $('#gArea'); if (A) A.classList.toggle('paused', s.paused);
 if (!s.paused) { s.last = performance.now(); const i = $('#gIn'); if (i) i.focus(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) gamePause(true); });
function gameLog() {
 const s = TY.st; if (!s || s.logged || !s.popped) return; s.logged = true;
 const sec = (Date.now() - s.sec0) / 1000;
 tyLog(s.popped, sec, {m:'game', w:s.popped, wpm:sec > 5 ? Math.round(s.chars / 5 / (sec / 60)) : 0, sec:Math.round(sec), src:'Word rain, score ' + s.score});
}
function gameOver() {
 const s = TY.st; if (!s) return; s.over = true; cancelAnimationFrame(s.raf);
 const G = tyS().game = tyS().game && typeof tyS().game === 'object' ? tyS().game : {best:0, plays:0};
 const isBest = s.score > (G.best || 0); G.best = Math.max(G.best || 0, s.score); G.plays = (G.plays || 0) + 1; touch('settings');
 gameLog();
 const el = $('#typer'); if (!el) return;
 el.innerHTML = tyHead('Word rain', 'Game over') + `<div class="tyb"><div class="tydone">
 ${isBest ? '<span class="tytag best">New best score</span>' : ''}
 <div class="tybig"><b>${s.score}</b><small>score</small></div>
 <div class="tcells big"><span><b>${s.popped}</b><small>words</small></span><span><b>${s.lvl}</b><small>level</small></span><span><b>${G.best}</b><small>best</small></span><span><b>${G.plays}</b><small>games</small></span></div>
 <p class="note">${s.popped} word${s.popped === 1 ? '' : 's'} added to today's goal.</p></div></div>
 <div class="tyf"><button class="btn" data-x="tyClose">Close</button><button class="btn p" data-x="gameStart">Play again</button></div>`;
}
var _tc41 = tyClose; tyClose = function (fromPop) { const s = TY.st; if (s && s.mode === 'game') { cancelAnimationFrame(s.raf); s.over = true; gameLog(); } return _tc41(fromPop); };
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) { if (e.target.closest('#gArea')) { const i = $('#gIn'); if (i) i.focus(); } return; }
 switch (b.dataset.x) {
  case 'tyGame': closeSheet(); gameOpen(); return;
  case 'gameStart': gameStart(); return;
  case 'gamePause': gamePause(); return;
 }
});
/* paper delete removes it everywhere; the panel gets a Play button */
document.addEventListener('click', e => {
 const b = e.target.closest('[data-x=tyDelUp]'); if (!b) return;
 e.stopImmediatePropagation();
 tpDelete(b.dataset.p); tyMyPapers(); try { typingCard(); tyDayCard(); } catch (x) {} toast('Paper removed');
}, true);
var _tp41 = tyPanel; tyPanel = function (compact) {
 let h = _tp41(compact);
 const play = '<button class="npb" data-x="tyGame"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 12.5h4M9 10.5v4M15.5 11.5h.01M17.5 13.5h.01"/></svg>Play</button>';
 h = h.replace(/<\/div><\/div>$/, play + '</div></div>');
 h = h.replace('<div class="npacts n3">', '<div class="npacts n4">').replace('<div class="npacts">', '<div class="npacts n3">');
 return h;
};

/* ===================== v42: chat sharing, Deen sharing, member emails, files, day report ===================== */
const fsz = n => n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const nowM = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const SV = {file:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>', img:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', play:'<path d="M8 5v14l11-7z"/>', quran:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z"/><path d="M12 6v14"/>'};
const svi = k => `<svg viewBox="0 0 24 24" class="i" aria-hidden="true">${SV[k]}</svg>`;

/* ---------- files shared in a chat: stored in small pieces under the chat ---------- */
var CF = {max:5e6, bookMax:15e6, cache:{}};
const cfCol = gid => db().collection('circles').doc(gid).collection('files');
async function cfPut(gid, blob, name, label) {
 const s = await b64(blob), CH = 700000, n = Math.max(1, Math.ceil(s.length / CH)), fid = 'f' + Date.now().toString(36) + uid();
 for (let i = 0; i < n; i++) {
  await cfCol(gid).doc(fid + '_' + i).set({uid:CIRC.uid, i, n, d:s.slice(i * CH, (i + 1) * CH)});
  if (n > 1) toast((label || 'Sending') + ' ' + Math.round(100 * (i + 1) / n) + '%');
 }
 return {fid, n, size:blob.size, type:blob.type || 'application/octet-stream', name:String(name || 'file').slice(0, 120)};
}
async function cfGet(gid, f) {
 const k = gid + '/' + f.fid; if (CF.cache[k]) return CF.cache[k];
 const docs = await Promise.all(Array.from({length:f.n}, (_, i) => cfCol(gid).doc(f.fid + '_' + i).get()));
 if (docs.some(d => !d.exists)) throw new Error('missing');
 const s = docs.map(d => d.data().d).join('');
 const blob = await (await fetch('data:' + (f.type || 'application/octet-stream') + ';base64,' + s)).blob();
 CF.cache[k] = blob; return blob;
}
const cfErr = e => toast(e && e.code === 'permission-denied' ? 'Files need the updated database rules (README, step 8).' : 'Could not get the file. Check your connection.');
function readBlob(o, blob) {
 const v = {...o, id:'tmp', pct:0, pg:0, kind:'book', st:'want', cat:o.cat || 'other'};
 RD.tmp = true; closeSheet(); readerClear(); RD.b = v; readerShell(v); $('#rdSave').hidden = true;
 const ep = /epub/i.test(blob.type || '') || /\.epub$/i.test(o.fname || '');
 return ep ? openEPUB(v, blob) : openPDF(v, blob);
}
async function shrinkImg(file) {
 const bmp = await createImageBitmap(file), big = Math.max(bmp.width, bmp.height);
 const draw = (m, q) => new Promise(res => { const s = Math.min(1, m / big), c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); c.toBlob(b => res({b, c}), 'image/jpeg', q); });
 const full = await draw(1600, .82), th = await draw(420, .62);
 const thumb = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(th.b); });
 return {blob:full.b, thumb, w:full.c.width, h:full.c.height};
}
async function sendFile(file) {
 const gid = CIRC.open; if (!gid || !file) return;
 const isImg = /^image\//.test(file.type) && !/svg/.test(file.type), isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
 if (!isImg && !isPdf) { toast('Send a photo or a PDF'); return; }
 try {
  if (isImg) {
   toast('Preparing the photo');
   const im = await shrinkImg(file); if (im.blob.size > CF.max) { toast('This photo is too big to send'); return; }
   const meta = await cfPut(gid, im.blob, file.name.replace(/\.[^.]+$/, '') + '.jpg', 'Sending photo');
   { const prev = CIRC.open; CIRC.open = gid; sendMsg({kind:'file', data:{...meta, img:1, thumb:im.thumb, w:im.w, h:im.h}}); CIRC.open = prev; } return;
  }
  if (file.size > CF.max) { toast('PDFs up to 5 MB can be sent in a chat. This one is ' + fsz(file.size) + '.'); return; }
  toast('Sending ' + clip(file.name, 30));
  const meta = await cfPut(gid, file, file.name, 'Sending PDF');
  { const prev = CIRC.open; CIRC.open = gid; sendMsg({kind:'file', data:meta}); CIRC.open = prev; } toast('Sent');
 } catch (e) { cfErr(e); }
}
/* a book from the shelf goes with its PDF when this device or the account has it */
async function sendBook(r) {
 const gid = CIRC.open; if (!gid) return;
 const d = {...r.data}, b = shelfL().find(y => y.t === d.t && (y.a || '') === (d.a || ''));
 closeSheet();
 let blob = null;
 if (b) { try { if (OFF.has(b.id)) blob = await IDB.get(b.id); if (!blob && b.cloud && bfCol()) { toast('Getting the PDF from your account'); blob = await cloudGet(b); } } catch (e) { blob = null; } }
 if (blob && blob.size > CF.bookMax) { toast('The PDF is ' + fsz(blob.size) + '. Books up to 15 MB can be sent; sent the book details only.'); blob = null; }
 if (blob) {
  try { d.file = await cfPut(gid, blob, (b.file && b.file.name) || (b.t + '.pdf'), 'Sending the book'); }
  catch (e) { cfErr(e); return; }
 }
 if (!CIRC.list.some(c => c.id === gid)) return;
 const prev = CIRC.open; CIRC.open = gid; sendMsg({kind:'book', data:d}); CIRC.open = prev;
 toast(d.file ? 'Book sent with its PDF' : 'Book sent');
}

/* ---------- day report: what was planned, what is done, in progress or still to do ---------- */
function dayRep(k) {
 const D = S.days[k] || {}, tk = todayKey(), past = k < tk, isT = k === tk, nm = nowM();
 const items = [];
 (D.blocks || []).forEach(b => items.push({s:b.s, e:b.e, t:b.t, c:b.c || '', k:'b', st:past || (isT && nm >= b.e) ? 'done' : isT && nm >= b.s ? 'now' : 'todo'}));
 (D.tasks || []).forEach(t => { const s = t.at, e = t.at != null ? t.at + (t.dur || 30) : null; items.push({s, e, t:t.text, c:'Task', k:'t', st:t.done ? 'done' : s == null ? (past ? 'miss' : 'todo') : past || (isT && nm >= e) ? 'miss' : isT && nm >= s ? 'now' : 'todo'}); });
 const timed = items.filter(q => q.s != null).sort((a, b) => a.s - b.s), loose = items.filter(q => q.s == null);
 const tasks = (D.tasks || []), H = S.settings.habits || [];
 const pr = PRAYERS.map(n => [n, stat(D, n)]), prayed = pr.filter(p => p[1] && p[1] !== 'missed').length;
 const hb = H.map(h => [h.name, !!(D.habits && D.habits[h.id])]);
 let typed = 0; try { typed = tyDay(k).w || 0; } catch (e) {}
 return {k, timed, loose, tdone:tasks.filter(t => t.done).length, tall:tasks.length, pr, prayed, hb, hdone:hb.filter(h => h[1]).length, focus:D.focus || 0, watch:Math.round((D.watch || 0) / 60), tasbih:D.tasbih || 0, typed, upto:k <= tk};
}
const ST_T = {done:'Done', now:'In progress', todo:'To do', miss:'Not done'};
const ST_M = {done:'\u2705', now:'\u25b6\ufe0f', todo:'\u2b1c', miss:'\u274c'};
schedText = function (k) {
 const R = dayRep(k), L = [fromKey(k).toLocaleDateString('en-US', {weekday:'long', month:'short', day:'numeric'})];
 if (!R.timed.length && !R.loose.length) L.push('Nothing planned');
 R.timed.forEach(q => L.push(ST_M[q.st] + ' ' + fmtT(q.s) + (q.k === 'b' ? ' to ' + fmtT(q.e) : '') + ': ' + q.t + (R.upto ? ' (' + ST_T[q.st].toLowerCase() + ')' : '')));
 if (R.loose.length) { L.push('Tasks'); R.loose.forEach(q => L.push(ST_M[q.st] + ' ' + q.t)); }
 if (R.upto) {
  if (R.tall) L.push('Tasks done: ' + R.tdone + ' of ' + R.tall);
  L.push('Salah: ' + R.prayed + ' of 5 (' + R.pr.map(p => p[0] + (p[1] && p[1] !== 'missed' ? ' \u2713' : p[1] === 'missed' ? ' missed' : ' -')).join(', ') + ')');
  if (R.hb.length) L.push('Habits: ' + R.hdone + ' of ' + R.hb.length + ' (' + R.hb.map(h => (h[1] ? '\u2713 ' : '\u25cb ') + h[0]).join(', ') + ')');
  const ex = [R.focus ? 'Focus ' + dur(R.focus) : '', R.watch ? 'Lectures ' + dur(R.watch) : '', R.typed ? 'Typed ' + R.typed + ' words' : '', R.tasbih ? 'Tasbih ' + R.tasbih : ''].filter(Boolean);
  if (ex.length) L.push(ex.join(' \u00b7 '));
 }
 return L.join('\n');
};
function planMsg(k) {
 const R = dayRep(k);
 return {date:k, title:'My day', items:R.timed.map(q => ({s:q.s, e:q.e, t:String(q.t).slice(0, 140), st:q.st, b:q.k === 'b' ? 1 : 0})), loose:R.loose.map(q => ({t:String(q.t).slice(0, 140), st:q.st})), tasks:{d:R.tdone, n:R.tall}, salah:R.prayed, habits:{d:R.hdone, n:R.hb.length, names:R.hb.filter(h => h[1]).map(h => h[0]).slice(0, 6)}, focus:R.focus, typed:R.typed, rep:1};
}
var _dc42 = drawCard;
drawCard = async function (which) {
 if (which === 'week') return _dc42(which);
 try { await Promise.race([Promise.all([document.fonts.load('600 64px Fraunces'), document.fonts.load('700 30px Manrope'), document.fonts.load('500 30px Manrope')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
 const tk = todayKey(), R = dayRep(tk), all = [...R.timed, ...R.loose], show = all.slice(0, 8), rowH = 92;
 const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
 const serif = 'Fraunces, Georgia, serif', sans = 'Manrope, Arial, sans-serif', nm = String(S.settings.name || '').trim().split(/\s+/)[0];
 const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f3b45'); g.addColorStop(.6, '#1f6f78'); g.addColorStop(1, '#e0a052'); x.fillStyle = g; x.fillRect(0, 0, W, H);
 x.globalAlpha = .1; x.fillStyle = '#fff'; x.beginPath(); x.arc(W - 120, 140, 240, 0, 7); x.fill(); x.globalAlpha = 1;
 x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `700 30px ${sans}`; x.fillText(nm ? nm + '\u2019s day' : 'My day', 80, 110);
 x.fillStyle = '#fff'; x.font = `600 72px ${serif}`; const d0 = fromKey(tk); x.fillText(d0.toLocaleDateString('en-US', {weekday:'long'}), 80, 192);
 x.font = `500 32px ${sans}`; x.fillStyle = 'rgba(255,255,255,.9)'; x.fillText(d0.toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}), 80, 240);
 // summary tiles
 const tiles = [[R.tdone + '/' + R.tall, 'tasks done'], [R.prayed + '/5', 'salah'], [R.hdone + '/' + R.hb.length, 'habits'], [R.focus ? dur(R.focus) : (R.typed ? R.typed : '0m'), R.focus ? 'focus' : R.typed ? 'words typed' : 'focus']];
 const tw = (W - 160 - 3 * 16) / 4; let y = 280;
 tiles.forEach((t, i) => { const px = 80 + i * (tw + 16); x.fillStyle = 'rgba(255,255,255,.16)'; rrect(x, px, y, tw, 112, 24); x.fill(); x.fillStyle = '#fff'; x.font = `800 40px ${sans}`; x.fillText(String(t[0]), px + 22, y + 56); x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `600 22px ${sans}`; x.fillText(t[1], px + 22, y + 92); });
 y += 140;
 const ph = Math.max(1, show.length) * rowH + 40 + (all.length > 8 ? 44 : 0);
 x.fillStyle = 'rgba(255,255,255,.95)'; rrect(x, 60, y, W - 120, ph, 32); x.fill(); y += 22;
 const SC = {done:'#2f8f5b', now:'#e0663a', todo:'#8b8a96', miss:'#c0453a'};
 if (!show.length) { x.fillStyle = '#8b8a96'; x.font = `600 30px ${sans}`; x.fillText('Nothing planned today.', 100, y + 48); y += rowH; }
 show.forEach((q, i) => {
  const col = SC[q.st], cy = y + rowH / 2;
  x.strokeStyle = col; x.lineWidth = 4; x.fillStyle = q.st === 'done' ? col : '#fff';
  x.beginPath(); x.arc(118, cy, 18, 0, 7); x.fill(); x.stroke();
  if (q.st === 'done') { x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.moveTo(109, cy); x.lineTo(116, cy + 7); x.lineTo(128, cy - 7); x.stroke(); }
  if (q.st === 'now') { x.fillStyle = col; x.beginPath(); x.arc(118, cy, 8, 0, 7); x.fill(); }
  if (q.st === 'miss') { x.strokeStyle = col; x.lineWidth = 4; x.beginPath(); x.moveTo(111, cy - 7); x.lineTo(125, cy + 7); x.moveTo(125, cy - 7); x.lineTo(111, cy + 7); x.stroke(); }
  x.fillStyle = q.st === 'done' ? '#6b6a76' : '#1d1b2e'; x.font = `700 29px ${sans}`;
  const t = wrapLines(x, q.t, W - 560, 1)[0] || ''; x.fillText(t, 156, cy - 4);
  if (q.st === 'done') { const tw2 = x.measureText(t).width; x.fillStyle = 'rgba(107,106,118,.6)'; x.fillRect(156, cy - 14, tw2, 2.5); }
  x.fillStyle = '#8b8a96'; x.font = `500 22px ${sans}`; x.fillText(q.s != null ? fmtT(q.s) + (q.k === 'b' ? ' to ' + fmtT(q.e) : '') : 'Any time', 156, cy + 28);
  const lab = ST_T[q.st]; x.font = `700 22px ${sans}`; const lw = x.measureText(lab).width + 32;
  x.fillStyle = col + '22'; rrect(x, W - 100 - lw, cy - 22, lw, 44, 22); x.fill(); x.fillStyle = col; x.fillText(lab, W - 100 - lw + 16, cy + 8);
  if (i < show.length - 1) { x.fillStyle = '#ece8e1'; x.fillRect(156, y + rowH - 2, W - 256, 2); }
  y += rowH;
 });
 if (all.length > 8) { x.fillStyle = '#1f6f78'; x.font = `700 24px ${sans}`; x.fillText('and ' + (all.length - 8) + ' more', 156, y + 26); y += 44; }
 y += 80;
 // salah and habits
 x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `700 26px ${sans}`; x.fillText('Salah', 80, y); y += 18;
 const cw = (W - 160 - 4 * 12) / 5;
 R.pr.forEach((p, i) => { const px = 80 + i * (cw + 12), ok = p[1] && p[1] !== 'missed'; x.fillStyle = ok ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.16)'; rrect(x, px, y, cw, 64, 18); x.fill(); x.fillStyle = ok ? '#0f3b45' : '#fff'; x.font = `700 24px ${sans}`; x.fillText((ok ? '\u2713 ' : '') + p[0], px + 16, y + 41); });
 y += 124;
 if (R.hb.length && y < H - 140) {
  x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `700 26px ${sans}`; x.fillText('Habits', 80, y); y += 18;
  let hx = 80; x.font = `600 23px ${sans}`;
  R.hb.forEach(h => { const lab = (h[1] ? '\u2713 ' : '') + h[0], w2 = x.measureText(lab).width + 34; if (hx + w2 > W - 80) { hx = 80; y += 58; } if (y > H - 130) return; x.fillStyle = h[1] ? 'rgba(255,255,255,.92)' : 'rgba(255,255,255,.16)'; rrect(x, hx, y, w2, 46, 23); x.fill(); x.fillStyle = h[1] ? '#0f3b45' : '#fff'; x.fillText(lab, hx + 17, y + 31); hx += w2 + 10; });
 }
 x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `600 24px ${sans}`; x.fillText('Shared from my Daily Planner', 80, H - 50);
 CARD.canvas = c; CARD.which = which; return c;
};

/* ---------- send to a chat (from Deen and elsewhere) ---------- */
var DSH = null;
function sendToSheet(payload, text, title) {
 DSH = {payload, text};
 const L = fuser ? [...CIRC.list].sort((a, b) => (b.last || 0) - (a.last || 0)) : [];
 sheet(title || 'Share', `${!fuser ? `<p class="note" style="margin:0">Sign in to share in your chats and groups.</p><button class="btn p wide" data-x="circSignIn">Sign in with Google</button>` : L.length ? `<p class="xl">Send to a chat or group</p><div class="picklist stlist">${L.map(c => `<button data-x="stGo" data-id="${esc(c.id)}">${cAvatar(c, 'sm')}<span><b>${esc(cTitle(c))}</b><small>${c.dm ? 'Direct chat' : (c.members || []).length + ' members'}</small></span></button>`).join('')}</div>` : '<p class="note" style="margin:0">No chats yet. Start one in Community.</p>'}<button class="btn wide" data-x="stOther">${icon('share')} Other apps (WhatsApp, Messages, email)</button>`);
}
function deenPayload(k, v) {
 if (k === 'ayah' && AY) return [{kind:'deen', data:{k:'Quran', ar:AY.ar, t:AY.en, ref:'Surah ' + AY.sur + ' ' + AY.sn + ':' + AY.an, url:'https://quran.com/' + AY.sn + '/' + AY.an, audio:httpsOnly(AY.audio || '')}}, AY.ar + '\n\n' + AY.en + '\n(Surah ' + AY.sur + ' ' + AY.sn + ':' + AY.an + ')'];
 if (k === 'hadith' && HD) { const ref = HD.book + ', hadith ' + HD.num; return [{kind:'deen', data:{k:'Hadith', t:HD.text, ref, grade:(HD.grades || [])[0] || ''}}, HD.text + '\n(' + ref + ')']; }
 if (k === 'name' && NM) return [{kind:'deen', data:{k:'Name of Allah', ar:NM.ar, t:NM.tr + (NM.en ? ': ' + NM.en : ''), ref:NM.n + ' of the 99 names'}}, NM.ar + ' ' + NM.tr + (NM.en ? ', ' + NM.en : '')];
 if (k === 'yt') { const it = ytItems().find(y => y.v === v) || (ytNow && ytNow.v === v ? ytNow : null); if (!it) return null; return [{kind:'video', data:{v:it.v, t:it.t, au:it.au || ''}}, it.t + '\nhttps://www.youtube.com/watch?v=' + it.v]; }
 return null;
}
const dshBtn = (k, v) => `<div class="dshr"><button type="button" class="btn sm" data-x="dShare" data-k="${k}"${v ? ` data-v="${esc(v)}"` : ''}>${icon('share')} Share${k === 'yt' ? ' this lecture' : ''}</button></div>`;
var _ra42 = renderAyah; renderAyah = function () { _ra42(); const el = $('#ayah'); if (AY && el && !el.querySelector('.dshr')) el.insertAdjacentHTML('beforeend', dshBtn('ayah')); };
var _rh42 = renderHadith; renderHadith = function () { _rh42(); const el = $('#hadith'); if (HD && el && !el.querySelector('.dshr')) el.insertAdjacentHTML('beforeend', dshBtn('hadith')); };
var _ry42 = renderYt; renderYt = function () {
 _ry42(); const box = $('#ytbox'); if (!box) return;
 const V = ytItems(), cur = (ytNow && V.find(x => x.v === ytNow.v)) || ytNow || V[0];
 let row = $('#ytShare'); if (!row) { box.insertAdjacentHTML('afterend', '<div id="ytShare"></div>'); row = $('#ytShare'); }
 const h = cur ? dshBtn('yt', cur.v) : ''; if (row.innerHTML !== h) row.innerHTML = h;
};
(function nameShare() { const el = $('#name99'); if (!el) return; new MutationObserver(() => { if (NM && el.firstElementChild && !el.querySelector('.dshr')) el.insertAdjacentHTML('beforeend', dshBtn('name')); }).observe(el, {childList:true}); })();
try { if (AY) renderAyah(); if (HD) renderHadith(); if ($('#ytbox')) renderYt(); } catch (e) {}

/* ---------- message cards ---------- */
var _sc42 = shareCard;
shareCard = function (m, gid, feed) {
 const d = m.data || {}, other = m.uid !== CIRC.uid || feed, g = esc(gid || CIRC.open), mid = esc(m.id), at = `data-g="${g}" data-m="${mid}"`;
 if (m.kind === 'book') {
  const can = d.file || d.ia || /^https:\/\//.test(d.url || '');
  return `<div class="scard bk2">${coverHTML(d, 'sm')}<div><em>Book${d.file ? ' \u00b7 PDF ' + fsz(d.file.size) : ''}</em><b>${esc(d.t || '')}</b><span>${esc(d.a || '')}</span></div><div class="row">${can ? `<button class="btn sm p" data-x="scRead2" ${at}>${icon('play')} Read</button>` : ''}${other ? `<button class="btn sm" data-x="scShelf2" ${at}>${icon('plus')} Add to shelf</button>` : ''}</div></div>`;
 }
 if (m.kind === 'file') {
  if (d.img) return `<div class="scard scimg"><button class="scimgb" data-x="fiView" ${at} aria-label="Open photo"><img src="${esc(d.thumb || '')}" alt="Photo" style="aspect-ratio:${+d.w || 4}/${+d.h || 3}" loading="lazy"></button></div>`;
  return `<div class="scard scfile"><i>${svi('file')}</i><div><em>PDF \u00b7 ${fsz(+d.size || 0)}</em><b>${esc(d.name || 'File')}</b></div><div class="row"><button class="btn sm p" data-x="fiRead" ${at}>${icon('play')} Read</button><button class="btn sm" data-x="fiShelf" ${at}>${icon('plus')} Add to shelf</button></div></div>`;
 }
 if (m.kind === 'deen') return `<div class="scard scdeen"><em>${esc(d.k || 'Deen')}</em>${d.ar ? `<p class="ar" lang="ar" dir="rtl">${esc(d.ar)}</p>` : ''}${d.t ? `<p class="tx">${esc(clip(d.t, 600))}</p>` : ''}<span>${esc(d.ref || '')}${d.grade ? ' \u00b7 ' + esc(d.grade) : ''}</span>${d.url || d.audio ? `<div class="row">${d.audio ? `<button class="btn sm" data-x="dListen" ${at}>${svi('play')} Listen</button>` : ''}${/^https:\/\//.test(d.url || '') ? `<a class="btn sm" href="${esc(d.url)}" target="_blank" rel="noopener">Read the surah</a>` : ''}</div>` : ''}</div>`;
 if (m.kind === 'video') return `<a class="scard scvid" href="https://www.youtube.com/watch?v=${encodeURIComponent(d.v || '')}" target="_blank" rel="noopener"><span class="vth" style="background-image:url('${esc(ytThumb(d.v || ''))}')"><i>${svi('play')}</i></span><span class="vtx"><em>Lecture</em><b>${esc(clip(d.t || '', 110))}</b><small>${esc(d.au || '')}</small></span></a>`;
 if (m.kind === 'plan') {
  const its = (d.items || []).map(q => Array.isArray(q) ? {s:q[0], e:q[1], t:q[2], st:''} : q), lo = d.loose || [];
  const row = q => `<div class="pli ${q.st ? 'st-' + q.st : ''}"><span>${q.s != null ? fmtT(q.s) : 'Any time'}</span><b>${esc(q.t)}</b>${q.st ? `<i>${ST_T[q.st]}</i>` : ''}</div>`;
  const all = [...its, ...lo.map(q => ({...q, s:null}))];
  const sum = d.rep ? `<div class="plsum">${d.tasks && d.tasks.n ? `<span><b>${d.tasks.d}/${d.tasks.n}</b> tasks</span>` : ''}<span><b>${d.salah || 0}/5</b> salah</span>${d.habits && d.habits.n ? `<span><b>${d.habits.d}/${d.habits.n}</b> habits</span>` : ''}${d.focus ? `<span><b>${dur(d.focus)}</b> focus</span>` : ''}${d.typed ? `<span><b>${d.typed}</b> words</span>` : ''}</div>${d.habits && d.habits.names && d.habits.names.length ? `<small class="plh">\u2713 ${esc(d.habits.names.join(', '))}</small>` : ''}` : '';
  return `<div class="scard plan"><em>${esc(niceDay(d.date || todayKey()))}</em><b>${esc(d.title || 'Plan')}</b>${sum}${all.slice(0, 10).map(row).join('') || '<div class="pli">Nothing planned</div>'}${all.length > 10 ? `<small>+${all.length - 10} more</small>` : ''}</div>`;
 }
 return _sc42(m, gid, feed);
};
var _mp42 = msgPreview;
msgPreview = function (m) {
 if (m && m.kind === 'file') return m.data && m.data.img ? 'Photo' : 'PDF: ' + ((m.data && m.data.name) || '');
 if (m && m.kind === 'deen') return 'Shared ' + (((m.data || {}).k || 'a reminder')).toLowerCase() + ': ' + clip((m.data || {}).t || '', 60);
 if (m && m.kind === 'video') return 'Shared a lecture: ' + ((m.data || {}).t || '');
 return _mp42(m);
};
function photoView(src) {
 const o = document.createElement('div'); o.className = 'phview'; o.innerHTML = `<img src="${esc(src)}" alt="Photo"><div class="phbar"><a class="btn sm" href="${esc(src)}" download="photo.jpg">${icon('down')} Save</a><button class="btn sm" data-phx="1">Close</button></div>`;
 o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-phx]')) o.remove(); });
 document.body.appendChild(o);
}

/* ---------- people in groups: tap a name for their email; nobody is added to People by itself ---------- */
var EMS = new Set();
function emailsCheck() {
 if (!fuser || !fuser.email || !CIRC.uid) return;
 CIRC.list.forEach(c => { const ek = c.id + '|' + ((c.emails || {})[CIRC.uid] || ''); if ((c.members || []).includes(CIRC.uid) && (c.emails || {})[CIRC.uid] !== fuser.email && !EMS.has(ek)) { EMS.add(ek); db().collection('circles').doc(c.id).update({['emails.' + CIRC.uid]:fuser.email}).catch(() => {}); } });
}
function memSheet(u, name, gid) {
 const c = CIRC.list.find(x => x.id === gid) || {}, nm = (c.names || {})[u] || name || 'Member', em = (c.emails || {})[u] || '', me = u === CIRC.uid;
 const p = peopleL().find(q => q.uid === u);
 sheet(nm, `<div class="invcard" style="--h:${hue(nm)}"><i class="av big" style="--h:${hue(nm)}">${esc(initials(nm))}</i><b>${esc(nm)}${me ? ' (you)' : ''}</b><span>${c.dm ? 'Direct chat' : 'Member of ' + esc(cTitle(c))}</span></div>
 ${em ? `<div class="memem"><span>${icon('mail')}<b>${esc(em)}</b></span><button class="linkb" data-x="memCopy" data-t="${esc(em)}">Copy</button></div>` : `<p class="note" style="margin:0;text-align:center">${me ? 'Your email shows to members after a moment.' : 'Their email shows here once they open the updated app.'}</p>`}
 ${me ? '' : `<div class="row xact">${em ? `<a class="btn p" href="mailto:${esc(em)}">${icon('mail')} Email</a>` : ''}<button class="btn${em ? '' : ' p'}" data-x="gmChat" data-u="${esc(u)}" data-n="${esc(nm)}">${icon('chat')} Message</button>${p ? `<button class="btn" disabled>In your people</button>` : `<button class="btn" data-x="memAdd" data-u="${esc(u)}" data-n="${esc(nm)}" data-e="${esc(em)}">${icon('plus')} Add to my people</button>`}</div>`}`);
}
var _ci42 = circInfo;
circInfo = function (id) {
 _ci42(id); const c = CIRC.list.find(x => x.id === id); if (!c) return;
 const spans = $$('#xsheet .mems > span'); (c.members || []).forEach((u, i) => { const s = spans[i]; if (!s) return; s.dataset.u = u; s.dataset.g = id; s.setAttribute('role', 'button'); s.tabIndex = 0; const em = (c.emails || {})[u]; if (em && !s.querySelector('.mem2')) s.querySelector('b').insertAdjacentHTML('afterend', `<small class="mem2">${esc(em)}</small>`); });
};
var _rpa42 = renderPeopleApp;
renderPeopleApp = function () {
 const gm = groupMembers; groupMembers = () => gm().filter(m => dmFor(m.uid));
 try { _rpa42(); } finally { groupMembers = gm; }
 const el = $('#pplApp'), sec = el && el.closest('section'); if (sec) { const h = sec.querySelector('.ch h2'), s = sec.querySelector('.ch span'); if (h && h.textContent !== 'Direct chats') h.textContent = 'Direct chats'; if (s && s.textContent !== 'Not in your list yet') s.textContent = 'Not in your list yet'; }
};
var _cu42 = circUI; circUI = function () { _cu42(); try { emailsCheck(); } catch (e) {} };

/* ---------- share menu in a chat ---------- */
shareMenu = function () {
 sheet('Share in this chat', `<div class="morel">${[['file', 'A photo or PDF', 'Small files up to 5 MB', SV.img], ['plan', 'My day', 'Done, in progress and still to do, with salah and habits', IC.task], ['event', 'An event from my plan', 'They can add it to their plan', IC.clock], ['book', 'A book from my shelf', 'Sent with its PDF so they can read it', IC.book], ['paper', 'A paper I saved', 'From Explore', IC.book], ['opp', 'A scholarship, call or deadline', 'From your tracker and Explore', IC.flag], ['link', 'A link', 'Any article, event page or form', IC.link]].map(o => `<button type="button" data-x="shPick" data-k="${o[0]}"><svg viewBox="0 0 24 24" class="i">${o[3]}</svg><span><b>${o[1]}</b><small>${o[2]}</small></span></button>`).join('')}</div>`);
};
function pickFile() {
 const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,application/pdf'; i.style.display = 'none';
 i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (f) sendFile(f); };
 document.body.appendChild(i); closeSheet(); i.click();
}
/* clicks: these run before the older handlers */
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x]');
 if (!b) {
  const t = e.target.closest('#chMsgs .mn, #chMsgs .mav:not(.sp)');
  if (t) { const mel = t.closest('.msg'), m = mel && findMsg(CIRC.open, mel.dataset.mid); if (m) { e.preventDefault(); e.stopPropagation(); memSheet(m.uid, m.name, CIRC.open); } return; }
  const s = e.target.closest('#xsheet .mems > span[data-u]');
  if (s) { e.stopPropagation(); memSheet(s.dataset.u, '', s.dataset.g); }
  return;
 }
 const x = b.dataset.x, M = () => findMsg(b.dataset.g || CIRC.open, b.dataset.m), G = () => b.dataset.g || CIRC.open;
 const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
 switch (x) {
  case 'shPick':
   if (b.dataset.k === 'file') { stop(); pickFile(); return; }
   if (b.dataset.k === 'plan') { stop(); sendMsg({kind:'plan', data:planMsg(todayKey())}); closeSheet(); return; }
   return;
  case 'pickGo': if (b.dataset.k === 'book') { stop(); const r = (CIRC.pick || [])[+b.dataset.i]; if (r) sendBook(r); } return;
  case 'cardTo': { stop(); const id = b.dataset.id, prev = CIRC.open; CIRC.open = id; sendMsg({kind:'plan', data:CARD.which === 'week' ? weekMsg() : planMsg(todayKey()), noReply:true}); CIRC.open = prev; closeSheet(); toast('Sent'); return; }
  case 'cardCirc': stop(); sheet('Send to a chat', `<div class="picklist stlist">${[...CIRC.list].sort((a, c) => (c.last || 0) - (a.last || 0)).map(c => `<button data-x="cardTo" data-id="${esc(c.id)}">${cAvatar(c, 'sm')}<span><b>${esc(cTitle(c))}</b><small>${c.dm ? 'Direct chat' : (c.members || []).length + ' members'}</small></span></button>`).join('')}</div>`); return;
  case 'scRead2': {
   stop(); const m = M(), d = m && m.data; if (!d) return;
   const have = shelfL().find(y => (d.ia && y.ia === d.ia) || (y.t === d.t && (y.a || '') === (d.a || '') && (OFF.has(y.id) || y.cloud)));
   if (have && (OFF.has(have.id) || have.cloud || have.ia)) { chatClose(); setTimeout(() => bkRead(have), 200); return; }
   if (d.file) { toast('Opening the book'); cfGet(G(), d.file).then(bl => { chatClose(); setTimeout(() => readBlob({...d, fname:d.file.name}, bl), 200); }, cfErr); return; }
   if (d.ia) { chatClose(); setTimeout(() => readTemp({...d, id:'tmp', st:'want', kind:'book', cat:d.cat || 'other'}), 200); return; }
   if (/^https:\/\//.test(d.url || '')) window.open(d.url, '_blank', 'noopener');
   return;
  }
  case 'scShelf2': case 'fiShelf': {
   stop(); const m = M(), d = m && m.data; if (!d) return;
   const isFile = x === 'fiShelf', f = isFile ? d : d.file;
   const o = isFile ? {t:String(d.name || 'Document').replace(/\.(pdf|epub)$/i, ''), a:'', cat:'other', kind:'book'} : {...d};
   delete o.file;
   const had = new Set(shelfL()), bk = addBook({...o, src:'shared', st:'want'}, true), isNew = !had.has(bk);
   if (!isNew && (!f || OFF.has(bk.id) || bk.cloud)) { toast('Already on your shelf: ' + clip(bk.t, 40)); return; }
   if (!f) { toast('Added to your shelf'); if (page === 'library') renderLibrary(); return; }
   toast('Adding to your shelf');
   cfGet(G(), f).then(async bl => { await IDB.put(bk.id, bl); OFF.add(bk.id); bk.file = {name:f.name, size:f.size, type:f.type}; touch('settings'); try { cloudKick(); } catch (er) {} toast(isNew ? 'Added to your shelf with its PDF' : 'PDF added to ' + clip(bk.t, 30)); if (page === 'library') renderLibrary(); }, er => { if (isNew) toast('Added to your shelf. The PDF could not be downloaded now.'); else cfErr(er); });
   return;
  }
  case 'fiRead': { stop(); const m = M(), d = m && m.data; if (!d) return; toast('Opening'); cfGet(G(), d).then(bl => { chatClose(); setTimeout(() => readBlob({t:String(d.name || 'Document').replace(/\.pdf$/i, ''), a:'', fname:d.name}, bl), 200); }, cfErr); return; }
  case 'fiView': { stop(); const m = M(), d = m && m.data; if (!d) return; photoView(d.thumb); cfGet(G(), d).then(bl => { const im = $('.phview img'); if (im) { im.src = URL.createObjectURL(bl); const a = $('.phview a'); if (a) a.href = im.src; } }, () => {}); return; }
  case 'dListen': { stop(); const m = M(), d = m && m.data; if (!d || !d.audio) return; let a = $('#dAud'); if (!a) { a = document.createElement('audio'); a.id = 'dAud'; document.body.appendChild(a); } if (a.src === d.audio && !a.paused) { a.pause(); b.lastChild.textContent = ' Listen'; return; } a.src = d.audio; a.play().catch(() => toast('Could not play the recitation')); b.lastChild.textContent = ' Pause'; a.onended = () => { b.lastChild.textContent = ' Listen'; }; return; }
  case 'stGo': { stop(); if (!DSH) return; const c = CIRC.list.find(y => y.id === b.dataset.id); if (!c) return; const prev = CIRC.open, rep = CUI.reply; CUI.reply = null; CIRC.open = c.id; sendMsg({...DSH.payload, noReply:true}); CIRC.open = prev; CUI.reply = rep; if (prev) chatMsgs(); closeSheet(); toast('Sent to ' + cTitle(c)); return; }
  case 'stOther': { stop(); if (!DSH) return; closeSheet(); shareText(DSH.text); return; }
  case 'memAdd': { stop(); const u = b.dataset.u; if (peopleL().some(p => p.uid === u)) { toast('Already in your people'); return; } peopleL().push({id:uid(), name:b.dataset.n || 'Friend', uid:u, grp:'friends', every:0, last:'', rel:'', phone:'', email:b.dataset.e || '', note:''}); touch('settings'); closeSheet(); toast(b.dataset.n + ' added to your people'); if (page === 'people') renderPeople(); return; }
  case 'memCopy': { stop(); try { navigator.clipboard.writeText(b.dataset.t).then(() => toast('Email copied'), () => toast('Long-press the email to copy it')); } catch (er) { toast('Long-press the email to copy it'); } return; }
 }
}, true);
window.addEventListener('keydown', e => { if (e.key === 'Enter') { const s = e.target.closest && e.target.closest('#xsheet .mems > span[data-u]'); if (s) memSheet(s.dataset.u, '', s.dataset.g); } });

/* ===================== v43: glass (AMOLED) share pictures for day, week and Deen ===================== */
const GL = {serif:'Fraunces, Georgia, serif', sans:'Manrope, Arial, sans-serif', ar:'Amiri, "Scheherazade New", serif'};
async function glFonts(ar) {
 const L = [document.fonts.load('600 64px Fraunces'), document.fonts.load('italic 400 40px Fraunces'), document.fonts.load('700 30px Manrope'), document.fonts.load('500 30px Manrope'), document.fonts.load('800 30px Manrope')];
 if (ar) L.push(document.fonts.load('400 60px Amiri', '\u0628\u0633\u0645'), document.fonts.load('700 60px Amiri', '\u0628\u0633\u0645'));
 try { await Promise.race([Promise.all(L), new Promise(r => setTimeout(r, 1800))]); } catch (e) {}
}
/* black background with soft coloured light behind frosted glass */
function glBg(x, W, H, pal) {
 x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
 const orb = (cx, cy, r, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
 orb(W * .92, H * .06, 620, pal[0], '66'); orb(W * .02, H * .52, 560, pal[1], '4d'); orb(W * .8, H * .98, 520, pal[2], '55');
 // faint grain of stars
 let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
 x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 70; i++) { x.globalAlpha = .15 + rnd() * .35; x.beginPath(); x.arc(rnd() * W, rnd() * H, rnd() * 1.6 + .3, 0, 7); x.fill(); } x.globalAlpha = 1;
}
function glass(x, gx, gy, w, h, r, strong) {
 x.save(); rrect(x, gx, gy, w, h, r); x.clip();
 const g = x.createLinearGradient(gx, gy, gx + w * .4, gy + h); g.addColorStop(0, strong ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.11)'); g.addColorStop(1, strong ? 'rgba(255,255,255,.07)' : 'rgba(255,255,255,.04)');
 x.fillStyle = g; x.fillRect(gx, gy, w, h);
 const hl = x.createLinearGradient(0, gy, 0, gy + 90); hl.addColorStop(0, 'rgba(255,255,255,.10)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = hl; x.fillRect(gx, gy, w, 90);
 x.restore();
 x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.16)'; rrect(x, gx + 1, gy + 1, w - 2, h - 2, r); x.stroke();
}
function glChip(x, cx, cy, txt, col, font) { x.font = font || `700 24px ${GL.sans}`; const w = x.measureText(txt).width + 36; x.fillStyle = col + '2e'; rrect(x, cx, cy, w, 46, 23); x.fill(); x.strokeStyle = col + '66'; x.lineWidth = 1.5; rrect(x, cx, cy, w, 46, 23); x.stroke(); x.fillStyle = col; x.fillText(txt, cx + 18, cy + 31); return w; }
function glFoot(x, W, H, label) {
 x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(80, H - 112, W - 160, 1.5);
 x.fillStyle = '#ff8a5c'; x.beginPath(); x.arc(92, H - 62, 9, 0, 7); x.fill();
 x.fillStyle = 'rgba(255,255,255,.78)'; x.font = `600 24px ${GL.sans}`; x.fillText(label || 'Shared from my Daily Planner', 114, H - 54);
}
/* fit text into a box: tries sizes from big to small */
function glFit(x, text, maxW, maxLines, sizes, fontFn) {
 for (const s of sizes) { x.font = fontFn(s); const L = wrapLines(x, text, maxW, 99); if (L.length <= maxLines) return {s, L}; }
 const s = sizes[sizes.length - 1]; x.font = fontFn(s); return {s, L:wrapLines(x, text, maxW, maxLines)};
}
const GLC = {done:'#4fd18b', now:'#ff8a5c', todo:'rgba(255,255,255,.5)', miss:'#ff6b6b'};
function glMark(x, cx, cy, st, r) {
 r = r || 16; const col = GLC[st];
 x.lineWidth = 3.5; x.strokeStyle = col; x.fillStyle = st === 'done' ? col : 'rgba(0,0,0,0)';
 x.beginPath(); x.arc(cx, cy, r, 0, 7); if (st === 'done') x.fill(); x.stroke();
 if (st === 'done') { x.strokeStyle = '#04140b'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - r * .45, cy); x.lineTo(cx - r * .08, cy + r * .4); x.lineTo(cx + r * .5, cy - r * .38); x.stroke(); }
 if (st === 'now') { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r * .45, 0, 7); x.fill(); }
 if (st === 'miss') { x.beginPath(); x.moveTo(cx - r * .4, cy - r * .4); x.lineTo(cx + r * .4, cy + r * .4); x.moveTo(cx + r * .4, cy - r * .4); x.lineTo(cx - r * .4, cy + r * .4); x.stroke(); }
}
function glHead(x, kicker, title, sub) {
 x.fillStyle = '#ff9d73'; x.font = `800 24px ${GL.sans}`; x.fillText(kicker.toUpperCase().split('').join('\u200a'), 80, 116);
 x.fillStyle = '#fff'; x.font = `600 80px ${GL.serif}`; x.fillText(title, 76, 204);
 x.fillStyle = 'rgba(255,255,255,.66)'; x.font = `500 32px ${GL.sans}`; x.fillText(sub, 80, 254);
}
const glName = () => String(S.settings.name || '').trim().split(/\s+/)[0];
const weekStart = k => { const d = fromKey(k), wd = (d.getDay() + 6) % 7; return addDays(k, -wd); };

drawCard = async function (which) {
 await glFonts(false);
 const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
 const tk = todayKey(), nm = glName();
 glBg(x, W, H, ['#ff6a3d', '#1fb5a8', '#7a5af0']);
 if (which === 'week') {
  const ws = weekStart(tk), days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(ws, i)), reps = days.map(dayRep);
  glHead(x, nm ? nm + '\u2019s week' : 'My week', 'This week', fromKey(ws).toLocaleDateString('en-US', {month:'short', day:'numeric'}) + ' to ' + fromKey(days[6]).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}));
  const upto = reps.filter(r => r.upto), td = upto.reduce((a, r) => a + r.tdone, 0), ta = reps.reduce((a, r) => a + r.tall, 0);
  const sal = upto.reduce((a, r) => a + r.prayed, 0), hd = upto.reduce((a, r) => a + r.hdone, 0), ha = upto.reduce((a, r) => a + r.hb.length, 0), fo = upto.reduce((a, r) => a + r.focus, 0);
  const tiles = [[td + '/' + ta, 'tasks done'], [sal + '/' + upto.length * 5, 'salah'], [ha ? Math.round(100 * hd / ha) + '%' : '0%', 'habits'], [fo ? dur(fo) : '0m', 'focus']];
  const tw = (W - 160 - 3 * 16) / 4; let y = 296;
  tiles.forEach((t, i) => { const px = 80 + i * (tw + 16); glass(x, px, y, tw, 118, 26, true); x.fillStyle = '#fff'; x.font = `800 40px ${GL.sans}`; x.fillText(String(t[0]), px + 24, y + 60); x.fillStyle = 'rgba(255,255,255,.62)'; x.font = `600 22px ${GL.sans}`; x.fillText(t[1], px + 24, y + 96); });
  y += 146; const rowH = 104; glass(x, 60, y, W - 120, rowH * 7 + 24, 32); y += 12;
  days.forEach((k, i) => {
   const R = reps[i], dd = fromKey(k), isT = k === tk, all = [...R.timed, ...R.loose];
   if (isT) { x.fillStyle = 'rgba(255,138,92,.14)'; rrect(x, 72, y + 4, W - 144, rowH - 8, 22); x.fill(); x.strokeStyle = 'rgba(255,138,92,.45)'; x.lineWidth = 1.5; rrect(x, 72, y + 4, W - 144, rowH - 8, 22); x.stroke(); }
   x.fillStyle = '#fff'; x.font = `800 30px ${GL.sans}`; x.fillText(dd.toLocaleDateString('en-US', {weekday:'short'}), 100, y + 48);
   x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `500 22px ${GL.sans}`; x.fillText(isT ? 'Today' : dd.toLocaleDateString('en-US', {month:'short', day:'numeric'}), 100, y + 80);
   const show = all.filter(q => q.st !== 'done').concat(all.filter(q => q.st === 'done')).slice(0, 2);
   if (!all.length) { x.fillStyle = 'rgba(255,255,255,.45)'; x.font = `600 26px ${GL.sans}`; x.fillText(R.upto ? 'Nothing planned' : 'Open day', 228, y + 60); }
   let tx = 228;
   show.forEach((q, j) => { const yy = y + (show.length === 1 ? 54 : 38 + j * 34); glMark(x, tx + 10, yy - 8, q.st, 10); x.fillStyle = q.st === 'done' ? 'rgba(255,255,255,.6)' : '#fff'; x.font = `600 24px ${GL.sans}`; x.fillText(wrapLines(x, (q.s != null ? fmtT(q.s) + '  ' : '') + q.t, 470, 1)[0] || '', tx + 32, yy); });
   if (all.length > 2) { x.fillStyle = 'rgba(255,255,255,.5)'; x.font = `700 20px ${GL.sans}`; x.fillText('+' + (all.length - 2), 760, y + 58); }
   if (R.upto) { x.textAlign = 'right'; x.fillStyle = R.tall && R.tdone === R.tall ? '#4fd18b' : '#fff'; x.font = `800 26px ${GL.sans}`; x.fillText((R.tall ? R.tdone + '/' + R.tall : '\u2013'), W - 96, y + 46); x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `600 20px ${GL.sans}`; x.fillText(R.prayed + '/5 salah', W - 96, y + 78); x.textAlign = 'left'; }
   if (i < 6) { x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(100, y + rowH - 1, W - 200, 1.5); }
   y += rowH;
  });
  glFoot(x, W, H);
 } else {
  const R = dayRep(tk), all = [...R.timed, ...R.loose], show = all.slice(0, 7), rowH = 90, d0 = fromKey(tk);
  glHead(x, nm ? nm + '\u2019s day' : 'My day', d0.toLocaleDateString('en-US', {weekday:'long'}), d0.toLocaleDateString('en-US', {month:'long', day:'numeric', year:'numeric'}));
  const tiles = [[R.tdone + '/' + R.tall, 'tasks done'], [R.prayed + '/5', 'salah'], [R.hdone + '/' + R.hb.length, 'habits'], [R.focus ? dur(R.focus) : (R.typed ? String(R.typed) : '0m'), R.focus ? 'focus' : R.typed ? 'words typed' : 'focus']];
  const tw = (W - 160 - 3 * 16) / 4; let y = 296;
  tiles.forEach((t, i) => { const px = 80 + i * (tw + 16); glass(x, px, y, tw, 118, 26, true); x.fillStyle = '#fff'; x.font = `800 40px ${GL.sans}`; x.fillText(String(t[0]), px + 24, y + 60); x.fillStyle = 'rgba(255,255,255,.62)'; x.font = `600 22px ${GL.sans}`; x.fillText(t[1], px + 24, y + 96); });
  y += 146; const ph = Math.max(1, show.length) * rowH + 28 + (all.length > 7 ? 40 : 0); glass(x, 60, y, W - 120, ph, 32); y += 14;
  if (!show.length) { x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `600 30px ${GL.sans}`; x.fillText('Nothing planned today.', 100, y + 54); y += rowH; }
  show.forEach((q, i) => {
   const cy = y + rowH / 2; glMark(x, 112, cy, q.st);
   x.fillStyle = q.st === 'done' ? 'rgba(255,255,255,.62)' : '#fff'; x.font = `700 29px ${GL.sans}`; const t = wrapLines(x, q.t, W - 560, 1)[0] || ''; x.fillText(t, 150, cy - 4);
   if (q.st === 'done') { x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(150, cy - 14, x.measureText(t).width, 2.5); }
   x.fillStyle = 'rgba(255,255,255,.5)'; x.font = `500 22px ${GL.sans}`; x.fillText(q.s != null ? fmtT(q.s) + (q.k === 'b' ? ' to ' + fmtT(q.e) : '') : 'Any time', 150, cy + 28);
   x.textAlign = 'right'; x.font = `700 22px ${GL.sans}`; x.fillStyle = GLC[q.st] === GLC.todo ? 'rgba(255,255,255,.6)' : GLC[q.st]; x.fillText(ST_T[q.st], W - 96, cy + 8); x.textAlign = 'left';
   if (i < show.length - 1) { x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(150, y + rowH - 1, W - 250, 1.5); }
   y += rowH;
  });
  if (all.length > 7) { x.fillStyle = '#ff9d73'; x.font = `700 24px ${GL.sans}`; x.fillText('and ' + (all.length - 7) + ' more', 150, y + 24); y += 40; }
  y += 52;
  if (y < H - 260) {
   x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `700 26px ${GL.sans}`; x.fillText('Salah', 80, y); y += 18;
   const cw = (W - 160 - 4 * 12) / 5;
   R.pr.forEach((p, i) => { const px = 80 + i * (cw + 12), ok = p[1] && p[1] !== 'missed'; if (ok) { x.fillStyle = 'rgba(79,209,139,.18)'; rrect(x, px, y, cw, 62, 18); x.fill(); x.strokeStyle = 'rgba(79,209,139,.55)'; x.lineWidth = 1.5; rrect(x, px, y, cw, 62, 18); x.stroke(); } else glass(x, px, y, cw, 62, 18); x.fillStyle = ok ? '#7ff0b1' : 'rgba(255,255,255,.75)'; x.font = `700 23px ${GL.sans}`; x.fillText((ok ? '\u2713 ' : '') + p[0], px + 16, y + 40); });
   y += 100;
  }
  if (R.hb.length && y < H - 200) {
   x.fillStyle = 'rgba(255,255,255,.85)'; x.font = `700 26px ${GL.sans}`; x.fillText('Habits', 80, y); y += 18;
   let hx = 80; x.font = `600 22px ${GL.sans}`;
   for (const h of R.hb) { const lab = (h[1] ? '\u2713 ' : '') + h[0]; x.font = `600 22px ${GL.sans}`; const w2 = x.measureText(lab).width + 34; if (hx + w2 > W - 80) { hx = 80; y += 56; } if (y > H - 180) break; if (h[1]) { x.fillStyle = 'rgba(255,138,92,.18)'; rrect(x, hx, y, w2, 44, 22); x.fill(); x.strokeStyle = 'rgba(255,138,92,.55)'; x.lineWidth = 1.5; rrect(x, hx, y, w2, 44, 22); x.stroke(); } else glass(x, hx, y, w2, 44, 22); x.fillStyle = h[1] ? '#ffb08f' : 'rgba(255,255,255,.7)'; x.fillText(lab, hx + 17, y + 29); hx += w2 + 10; }
  }
  glFoot(x, W, H);
 }
 CARD.canvas = c; CARD.which = which; CARD.fname = which === 'week' ? 'my-week.png' : 'my-day.png';
 return c;
};
cardFile = function () { return new Promise(res => CARD.canvas.toBlob(b => res(new File([b], CARD.fname || (CARD.which === 'week' ? 'my-week.png' : 'my-day.png'), {type:'image/png'})), 'image/png')); };

/* ---------- Deen pictures ---------- */
function loadImg(src, ms) { return new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; const t = setTimeout(() => res(null), ms || 2500); im.onload = () => { clearTimeout(t); res(im); }; im.onerror = () => { clearTimeout(t); res(null); }; im.src = src; }); }
function glDate() { const d = fromKey(todayKey()).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'}); const h = PT && PT.h ? PT.h.day + ' ' + PT.h.month.en + ' ' + PT.h.year + ' AH' : ''; return h ? d + '  \u00b7  ' + h : d; }
function arLines(x, text, maxW, maxLines, sizes) {
 x.direction = 'rtl'; const r = glFit(x, text, maxW, maxLines, sizes, s => `400 ${s}px ${GL.ar}`); x.direction = 'ltr'; return r;
}
async function drawDeen(k, v) {
 await glFonts(true);
 const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
 const pal = {ayah:['#1fb5a8', '#3a6df0', '#d4a24a'], hadith:['#d4a24a', '#1fb5a8', '#ff6a3d'], name:['#7a5af0', '#d4a24a', '#1fb5a8'], yt:['#ff3d3d', '#7a5af0', '#ff8a5c']}[k];
 glBg(x, W, H, pal);
 // geometric star, faint
 x.save(); x.translate(W - 150, 170); x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 2; for (let i = 0; i < 2; i++) { x.rotate(Math.PI / 4); x.strokeRect(-90, -90, 180, 180); } x.beginPath(); x.arc(0, 0, 60, 0, 7); x.stroke(); x.restore();
 const kick = {ayah:'Verse of the day', hadith:'Hadith of the day', name:'Name of Allah', yt:'Lecture to watch'}[k];
 x.fillStyle = pal[0] === '#ff3d3d' ? '#ff8a8a' : '#e6c27a'; x.font = `800 24px ${GL.sans}`; x.fillText(kick.toUpperCase().split('').join('\u200a'), 80, 116);
 x.fillStyle = 'rgba(255,255,255,.6)'; x.font = `500 24px ${GL.sans}`; x.fillText(glDate(), 80, 156);
 const gx = 60, gw = W - 120, top = 200, bottom = H - 150;
 glass(x, gx, top, gw, bottom - top, 40, true);
 if (k === 'ayah' && AY) {
  const avail = bottom - top - 190; let ar, en, arLH, enLH;
  for (const sc of [1, .92, .85, .78, .72, .66, .6, .55, .5]) {
   const as = Math.round(64 * sc), es = Math.round(40 * sc);
   x.direction = 'rtl'; x.font = `400 ${as}px ${GL.ar}`; const aL = wrapLines(x, AY.ar, gw - 120, 99); x.direction = 'ltr';
   x.font = `italic 400 ${es}px ${GL.serif}`; const eL = wrapLines(x, AY.en, gw - 120, 99);
   ar = {s:as, L:aL}; en = {s:es, L:eL}; arLH = as * 1.62; enLH = es * 1.42;
   if (aL.length * arLH + eL.length * enLH <= avail) break;
  }
  const arH = ar.L.length * arLH, enH = en.L.length * enLH, total = arH + 56 + enH + 90;
  let y = top + Math.max(40, (bottom - top - total) / 2);
  x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#fff'; x.font = `400 ${ar.s}px ${GL.ar}`;
  ar.L.forEach(l => { y += arLH; x.fillText(l, gx + gw - 60, y - ar.s * .4); }); x.direction = 'ltr'; x.textAlign = 'left';
  y += 26; const lg = x.createLinearGradient(gx + 60, 0, gx + gw - 60, 0); lg.addColorStop(0, 'rgba(230,194,122,0)'); lg.addColorStop(.5, 'rgba(230,194,122,.7)'); lg.addColorStop(1, 'rgba(230,194,122,0)'); x.fillStyle = lg; x.fillRect(gx + 60, y, gw - 120, 2); y += 30;
  x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `italic 400 ${en.s}px ${GL.serif}`; en.L.forEach(l => { y += enLH; x.fillText(l, gx + 60, y); });
  y += 44; glChip(x, gx + 60, y, 'Surah ' + AY.sur + '  ' + AY.sn + ':' + AY.an, '#e6c27a');
 }
 if (k === 'hadith' && HD) {
  x.fillStyle = 'rgba(230,194,122,.85)'; x.font = `600 200px ${GL.serif}`; x.fillText('\u201c', gx + 44, top + 190);
  const tx = glFit(x, HD.text, gw - 120, 13, [44, 40, 36, 33, 30, 27, 24], s => `400 ${s}px ${GL.serif}`);
  const th = tx.L.length * tx.s * 1.5; let y = top + Math.max(190, (bottom - top - th - 120) / 2 + 40);
  x.fillStyle = '#fff'; x.font = `400 ${tx.s}px ${GL.serif}`; tx.L.forEach(l => { y += tx.s * 1.5; x.fillText(l, gx + 60, y); });
  y += 50; const w1 = glChip(x, gx + 60, y, HD.book + ', hadith ' + HD.num, '#e6c27a'); const gr = (HD.grades || [])[0]; if (gr && w1 < gw - 300) glChip(x, gx + 72 + w1, y, clip(String(gr), 22), '#4fd1c5');
 }
 if (k === 'name' && NM) {
  x.textAlign = 'center'; const cx = W / 2;
  const g = x.createRadialGradient(cx, top + 330, 0, cx, top + 330, 300); g.addColorStop(0, 'rgba(230,194,122,.28)'); g.addColorStop(1, 'rgba(230,194,122,0)'); x.fillStyle = g; x.fillRect(gx, top, gw, 640);
  x.direction = 'rtl'; x.fillStyle = '#fff'; x.font = `700 190px ${GL.ar}`; x.fillText(NM.ar, cx, top + 400); x.direction = 'ltr';
  x.fillStyle = '#e6c27a'; x.font = `600 64px ${GL.serif}`; x.fillText(NM.tr, cx, top + 560);
  const en = glFit(x, NM.en || '', gw - 160, 3, [40, 36, 32], s => `italic 400 ${s}px ${GL.serif}`); x.fillStyle = 'rgba(255,255,255,.88)'; x.font = `italic 400 ${en.s}px ${GL.serif}`; en.L.forEach((l, i) => x.fillText(l, cx, top + 640 + i * en.s * 1.4));
  x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `600 26px ${GL.sans}`; x.fillText(NM.n + ' of the 99 names', cx, bottom - 70); x.textAlign = 'left';
 }
 if (k === 'yt') {
  const it = ytItems().find(y => y.v === v) || (ytNow && ytNow.v === v ? ytNow : null) || {t:'', au:'', v};
  const th = await loadImg('https://i.ytimg.com/vi/' + encodeURIComponent(it.v) + '/hqdefault.jpg');
  const iw = gw - 80, ih = Math.round(iw * 9 / 16), ix = gx + 40, iy = top + 40;
  x.save(); rrect(x, ix, iy, iw, ih, 28); x.clip();
  if (th) { const s = Math.max(iw / th.width, ih / th.height); x.drawImage(th, ix + (iw - th.width * s) / 2, iy + (ih - th.height * s) / 2, th.width * s, th.height * s); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(ix, iy, iw, ih); }
  else { const g = x.createLinearGradient(ix, iy, ix + iw, iy + ih); g.addColorStop(0, '#2a1240'); g.addColorStop(1, '#5a1a1a'); x.fillStyle = g; x.fillRect(ix, iy, iw, ih); }
  x.restore();
  const pcx = ix + iw / 2, pcy = iy + ih / 2; x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(pcx, pcy, 62, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(pcx - 18, pcy - 30); x.lineTo(pcx + 32, pcy); x.lineTo(pcx - 18, pcy + 30); x.closePath(); x.fill();
  let y = iy + ih + 40; const tt = glFit(x, it.t, gw - 80, 4, [50, 44, 40, 36], s => `600 ${s}px ${GL.serif}`); x.fillStyle = '#fff'; x.font = `600 ${tt.s}px ${GL.serif}`; tt.L.forEach(l => { y += tt.s * 1.3; x.fillText(l, gx + 40, y); });
  if (it.au) { y += 52; x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `600 28px ${GL.sans}`; x.fillText(clip(it.au, 50), gx + 40, y); }
  y += 30; glChip(x, gx + 40, y, 'Watch on YouTube', '#ff8a8a');
 }
 glFoot(x, W, H, 'Shared from my Daily Planner');
 CARD.canvas = c; CARD.which = 'deen'; CARD.fname = ({ayah:'verse-of-the-day', hadith:'hadith-of-the-day', name:'name-of-allah', yt:'lecture'}[k]) + '.png';
 return c;
}
async function deenImgSheet(k, v) {
 sheet({ayah:'Share this verse', hadith:'Share this hadith', name:'Share this name', yt:'Share this lecture'}[k], '<p class="loading">Drawing your picture</p>', 'cardsheet');
 let c; try { c = await drawDeen(k, v); } catch (e) { console.error(e); const b0 = $('#xsheet .xbd'); if (b0) b0.innerHTML = '<p class="note">Could not draw the picture.</p>'; return; }
 const box = $('#xsheet .xbd'); if (!box) return;
 box.innerHTML = `<img class="cardimg" src="${c.toDataURL('image/png')}" alt="Picture to share"><div class="row xact"><button class="btn p" data-x="cardShare">${icon('share')} Share picture</button><button class="btn" data-x="cardSave">${icon('down')} Save picture</button>${fuser ? `<button class="btn" data-x="dShare" data-k="${k}"${v ? ` data-v="${esc(v)}"` : ''} data-chat="1">Send in a chat</button>` : ''}<button class="btn" data-x="dText" data-k="${k}"${v ? ` data-v="${esc(v)}"` : ''}>Send as text</button></div>`;
}
/* the Share button on Deen opens the picture first; Send in a chat lists your chats */
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x;
 if (x === 'dShare') {
  e.preventDefault(); e.stopImmediatePropagation();
  const k = b.dataset.k, v = b.dataset.v, r = deenPayload(k, v); if (!r) return;
  if (!b.dataset.chat) { deenImgSheet(k, v); return; }
  sendToSheet(r[0], r[1], 'Send in a chat'); DSH.k = k; DSH.v = v;
  const bd = $('#xsheet .xbd'); if (bd && !bd.querySelector('[data-x=dImg]')) bd.insertAdjacentHTML('afterbegin', `<button class="btn wide" data-x="dImg" data-k="${k}"${v ? ` data-v="${esc(v)}"` : ''}>${icon('share')} Share as a picture</button>`);
  return;
 }
 if (x === 'dImg') { e.preventDefault(); e.stopImmediatePropagation(); deenImgSheet(b.dataset.k, b.dataset.v); return; }
 if (x === 'dText') { e.preventDefault(); e.stopImmediatePropagation(); const r = deenPayload(b.dataset.k, b.dataset.v); if (r) { closeSheet(); shareText(r[1]); } return; }
}, true);
/* week in a chat and as text */
function weekMsg() {
 const ws = weekStart(todayKey()), days = [0, 1, 2, 3, 4, 5, 6].map(i => addDays(ws, i));
 return {rep:1, title:'My week', date:ws, week:days.map(k => { const R = dayRep(k), all = [...R.timed, ...R.loose]; return {k, tasks:{d:R.tdone, n:R.tall}, salah:R.upto ? R.prayed : null, items:all.slice(0, 3).map(q => ({t:String(q.t).slice(0, 80), st:q.st})), more:Math.max(0, all.length - 3)}; })};
}
var _sc43 = shareCard;
shareCard = function (m, gid, feed) {
 const d = m.data || {};
 if (m.kind === 'plan' && d.week) {
  const tk = todayKey();
  return `<div class="scard plan wk"><em>${esc(fromKey(d.date).toLocaleDateString('en-US', {month:'short', day:'numeric'}))} to ${esc(fromKey(addDays(d.date, 6)).toLocaleDateString('en-US', {month:'short', day:'numeric'}))}</em><b>${esc(d.title || 'My week')}</b>${d.week.map(w => `<div class="wkd${w.k === tk ? ' today' : ''}"><span>${esc(fromKey(w.k).toLocaleDateString('en-US', {weekday:'short'}))}</span><div>${w.items.length ? w.items.map(q => `<p class="st-${q.st}">${esc(q.t)}</p>`).join('') + (w.more ? `<small>+${w.more} more</small>` : '') : '<p class="st-todo">Nothing planned</p>'}</div><i>${w.tasks.n ? w.tasks.d + '/' + w.tasks.n : ''}${w.salah != null ? `<br>${w.salah}/5 salah` : ''}</i></div>`).join('')}</div>`;
 }
 return _sc43(m, gid, feed);
};
var _ss43b = shareSheet;
shareSheet = function (which) {
 _ss43b(which);
 if (which !== 'week') return;
 const ws = weekStart(todayKey()), ta = $('#shF textarea'); if (!ta) return;
 ta.value = 'My week\n\n' + [0, 1, 2, 3, 4, 5, 6].map(i => schedText(addDays(ws, i))).join('\n\n');
};

/* ===================== v45: email sign in and create account; Google Calendar only when asked ===================== */
var AMODE = 'in';
function aSet(m) {
 AMODE = m; const up = m === 'up';
 $$('.atabs button').forEach(b => { const on = b.dataset.t === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
 const q = id => document.getElementById(id);
 if (!q('aForm')) return;
 q('aNameF').hidden = !up; q('pwHint').hidden = !up; q('aForgot').hidden = up; q('aSwitch').hidden = up;
 q('aGo').textContent = up ? 'Create account' : 'Sign in';
 q('aHead').textContent = up ? 'Create a free account to sync your planner across your devices.' : 'Welcome back. Sign in to sync your planner.';
 q('pw').setAttribute('autocomplete', up ? 'new-password' : 'current-password');
 q('pw').placeholder = up ? 'At least 6 characters' : 'Your password';
}
const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
async function aSubmit() {
 const q = id => document.getElementById(id), em = q('em').value.trim(), pw = q('pw').value, up = AMODE === 'up', go = q('aGo');
 if (!emailOk(em)) { toast('Type a valid email address'); q('em').focus(); return; }
 if (up) {
  const nm = q('emName').value.trim();
  if (!nm) { toast('Type your name'); q('emName').focus(); return; }
  if (pw.length < 6) { toast('Use a password of at least 6 characters'); q('pw').focus(); return; }
 } else if (!pw) { toast('Type your password'); q('pw').focus(); return; }
 if (go.disabled) return; go.disabled = true; const t0 = go.textContent; go.textContent = up ? 'Creating your account' : 'Signing in';
 try {
  const r = await emAuth(!up, em, pw);
  if (up && r && r.user) {
   const nm = q('emName').value.trim().slice(0, 40);
   try { await r.user.updateProfile({displayName:nm}); } catch (x) {}
   if (!String(S.settings.name || '').trim()) { S.settings.name = nm; touch('settings'); }
   try { await r.user.sendEmailVerification(); } catch (x) {}
   toast('Welcome, ' + nm.split(/\s+/)[0] + '. Your account is ready.');
  } else toast('Signed in');
  q('pw').value = '';
 } catch (x) { toast(authMsg(x)); }
 finally { go.disabled = false; go.textContent = t0; }
}
window.addEventListener('click', e => {
 const b = e.target.closest('[data-act]'); if (!b) return;
 const a = b.dataset.act;
 if (a === 'aTab') { e.preventDefault(); e.stopImmediatePropagation(); aSet(b.dataset.t); const f = document.getElementById(b.dataset.t === 'up' ? 'emName' : 'em'); if (f) f.focus(); return; }
 if (a === 'pwShow') { e.preventDefault(); e.stopImmediatePropagation(); const p = document.getElementById('pw'), sh = p.type === 'password'; p.type = sh ? 'text' : 'password'; b.textContent = sh ? 'Hide' : 'Show'; b.setAttribute('aria-label', sh ? 'Hide password' : 'Show password'); return; }
 if (a === 'google') {
  /* plain Google sign-in: name and email only, so Google shows no warning */
  e.preventDefault(); e.stopImmediatePropagation();
  const p = new firebase.auth.GoogleAuthProvider(); p.setCustomParameters({prompt:'select_account'});
  gAuth(p).then(r => { if (r && r.user) toast('Signed in'); }).catch(x => toast(authMsg(x)));
  return;
 }
 if (a === 'calConnect' && !(window.firebase && firebase.auth && firebase.auth().currentUser) && !clientId()) {
  e.preventDefault(); e.stopImmediatePropagation();
  toast('Sign in or create an account first, then connect your calendar.'); window.SOPEN = 'sync'; aSet('in'); const sd = document.querySelector('details.sdet[data-k=sync]'); if (sd) sd.open = true;
  const f = document.getElementById('em'); if (f) { f.scrollIntoView({block:'center', behavior:'smooth'}); setTimeout(() => f.focus(), 300); }
  return;
 }
}, true);
document.addEventListener('submit', e => { if (e.target && e.target.id === 'aForm') { e.preventDefault(); aSubmit(); } });
try { aSet('in'); } catch (e) {}

/* ===================== v46: facts and quiz, shares for books, Explore and facts, verse with recitation ===================== */
var SCIF = [
 ['Light', 'Sunlight takes about 8 minutes and 20 seconds to reach Earth.'],
 ['Heat', 'Water boils at a lower temperature on a high mountain because the air pressure is lower.'],
 ['Sound', 'Sound travels about 343 metres a second in air, and about four times faster in water.'],
 ['Sound', 'You see lightning before you hear thunder because light arrives almost at once, while sound takes about 3 seconds to travel a kilometre.'],
 ['Water', 'Ice floats because water expands by about 9% when it freezes, so ice is lighter than the same amount of liquid water.'],
 ['Light', 'A rainbow forms when sunlight bends and reflects inside raindrops, splitting white light into its colours.'],
 ['Light', 'The sky looks blue because air scatters blue light from the Sun more than red light.'],
 ['Light', 'Sunsets look red and orange because sunlight crosses more air near the horizon, and the blue is scattered away.'],
 ['Heat', 'Metal feels colder than wood at the same temperature because it carries heat away from your hand faster.'],
 ['Chemistry', 'Salt lowers the freezing point of water, which is why it is spread on icy roads.'],
 ['Kitchen', 'A pressure cooker cooks faster because the higher pressure lets water get hotter than 100 \u00b0C before it boils.'],
 ['Kitchen', 'Bread rises because yeast makes carbon dioxide gas, which gets trapped in the dough.'],
 ['Kitchen', 'Cutting an onion releases a gas that irritates your eyes, and your eyes make tears to wash it away.'],
 ['Chemistry', 'Rust forms when iron reacts with oxygen and water.'],
 ['Chemistry', 'Diamond and pencil graphite are both pure carbon. Only the way the atoms are arranged is different.'],
 ['Motion', 'Without air resistance, a falling object speeds up by about 9.8 metres a second, every second.'],
 ['Motion', 'A seatbelt protects you by spreading the force of a sudden stop over a longer time and a wider part of your body.'],
 ['Heat', 'Hot air rises because it is lighter than the cooler air around it. That is how hot air balloons fly.'],
 ['Earth', 'Earth takes about 365.25 days to go round the Sun, which is why a leap day is added every four years.'],
 ['Space', 'The Moon has no light of its own. Moonlight is sunlight reflected off its surface.'],
 ['Space', 'Ocean tides are caused mainly by the pull of the Moon, with a smaller pull from the Sun.'],
 ['Light', 'Every colour on your phone screen is made by mixing tiny red, green and blue lights.'],
 ['Light', 'Shadows are longest in the early morning and late afternoon, when the Sun is low in the sky.'],
 ['Weather', 'A lightning bolt heats the air around it to about 27,000 \u00b0C, roughly five times hotter than the surface of the Sun.'],
 ['Plants', 'Plants make their food from sunlight, water and carbon dioxide, and give off oxygen as they do it.'],
 ['Numbers', 'A number can be divided by 3 with nothing left over if its digits add up to a multiple of 3. Try 51: 5 + 1 = 6.'],
 ['Numbers', 'To find 10% of any amount, move the decimal point one place to the left.'],
 ['Numbers', 'Pi, about 3.14159, is how many times a circle\u2019s width fits around its edge. Its digits never end or repeat.'],
 ['Numbers', 'In a room of just 23 people, there is a better than even chance that two of them share a birthday.'],
 ['Numbers', 'Zero is an even number.'],
 ['Shapes', 'The three angles of any triangle drawn on a flat surface always add up to 180 degrees.'],
 ['Numbers', 'Doubling a number 10 times multiplies it by 1,024.'],
 ['Money', 'The rule of 72: divide 72 by a yearly growth rate to estimate how many years it takes for money to double.'],
 ['Time', 'There are 86,400 seconds in a day.'],
 ['Measures', 'One mile is about 1.61 kilometres, and one kilometre is about 0.62 miles.'],
 ['Shapes', 'Bees build hexagons because they cover a surface with the least wall for the most space.'],
 ['Space', 'Earth is about 150 million kilometres from the Sun on average.'],
 ['Earth', 'Water covers about 71% of Earth\u2019s surface.'],
 ['Materials', 'Most glass is made by melting sand, which is mainly silica.'],
 ['Space', 'On the Moon you would weigh about one sixth of what you weigh on Earth.'],
 ['Sound', 'Sound cannot travel through space, because there is no air to carry it.'],
 ['Heat', 'A fridge does not make cold. It moves heat from inside to the outside, which is why the back feels warm.'],
 ['Electricity', 'Lightning often strikes tall, pointed objects because they give it a shorter path to the ground.'],
 ['Kitchen', 'A microwave oven heats food mainly by making the water molecules in it spin back and forth very fast.']
];
var BODY = [
 ['Bones', 'An adult has 206 bones. Babies are born with about 300, and many fuse together as they grow.'],
 ['Heart', 'Your heart beats about 100,000 times a day.'],
 ['Heart', 'At rest, an adult heart pumps about 5 litres of blood every minute.'],
 ['Bones', 'The thigh bone, the femur, is the longest and strongest bone in the body.'],
 ['Ear', 'The smallest bone in the body, the stapes, sits in the middle ear and is about 3 millimetres long.'],
 ['Blood', 'A red blood cell lives for about 120 days before it is recycled.'],
 ['Skin', 'Your skin is your largest organ.'],
 ['Liver', 'The liver can grow back after part of it is removed.'],
 ['Teeth', 'Adults usually have 32 permanent teeth. Children have 20 baby teeth.'],
 ['Teeth', 'Tooth enamel is the hardest substance in the human body.'],
 ['Digestion', 'The small intestine of an adult is about 6 metres long.'],
 ['Brain', 'The brain is about 2% of body weight but uses about 20% of the body\u2019s energy at rest.'],
 ['Eyes', 'People blink about 15 to 20 times a minute.'],
 ['Eyes', 'The clear front of the eye, the cornea, has no blood vessels. It takes oxygen straight from the air.'],
 ['Kidneys', 'Each kidney has about a million tiny filters called nephrons.'],
 ['Kidneys', 'Your kidneys filter about 180 litres of fluid a day but turn only 1 to 2 litres of it into urine.'],
 ['Blood', 'An adult has about 5 litres of blood.'],
 ['Heart', 'A normal resting heart rate for adults is 60 to 100 beats a minute.'],
 ['Body', 'Normal body temperature is around 37 \u00b0C, and it rises and falls a little through the day.'],
 ['Nails', 'Fingernails grow about 3 millimetres a month, faster than toenails.'],
 ['Sleep', 'Most adults need 7 or more hours of sleep a night.'],
 ['Muscles', 'Muscles can only pull, never push, so they work in pairs, like the biceps and triceps.'],
 ['Heart', 'The heart has four chambers: two atria on top and two ventricles below.'],
 ['Lungs', 'The diaphragm, a dome of muscle under the lungs, does most of the work when you breathe.'],
 ['Muscles', 'The body has more than 600 skeletal muscles.'],
 ['Skin', 'Goosebumps happen when tiny muscles at the base of each hair tighten.'],
 ['Senses', 'Much of what we call flavour comes from smell, which is why food tastes dull with a blocked nose.'],
 ['Hormones', 'The pancreas makes insulin, which helps move sugar from the blood into your cells.'],
 ['Skin', 'Your skin makes vitamin D when it is in sunlight.'],
 ['Hygiene', 'Washing your hands with soap for at least 20 seconds removes far more germs than water alone.'],
 ['Bones', 'Bones are living tissue and are rebuilt throughout your life.'],
 ['Blood', 'Platelets are tiny blood cells that plug a cut and help the blood clot.'],
 ['Immunity', 'White blood cells are your body\u2019s defence against infection.'],
 ['Lungs', 'The left lung is a little smaller than the right, to leave room for the heart.'],
 ['Body', 'About 60% of an adult\u2019s body weight is water.'],
 ['Skin', 'Fingerprints form before birth and stay the same for life.'],
 ['Movement', 'Regular physical activity strengthens the heart and helps lower blood pressure.'],
 ['Bones', 'Bones reach their peak strength around the late 20s, so activity and calcium early in life matter.'],
 ['Hygiene', 'A sneeze can carry droplets several metres, which is why covering your mouth and nose matters.'],
 ['Water', 'Thirst is one of your body\u2019s signals that it needs more water.']
];
var QB46 = QUIZ.length;
QUIZ.push(
 ['How many chambers does the human heart have?', ['Four', 'Two', 'Three', 'Six'], 'Two atria and two ventricles.'],
 ['What is a normal resting heart rate for adults?', ['60 to 100 beats a minute', '30 to 50 beats a minute', '110 to 150 beats a minute', '150 to 200 beats a minute'], 'Fit people can be lower, but 60 to 100 is the usual range.'],
 ['Which vitamin does your skin make in sunlight?', ['Vitamin D', 'Vitamin C', 'Vitamin B12', 'Vitamin K'], 'Sunlight on the skin starts the making of vitamin D.'],
 ['What is the largest organ of the human body?', ['Skin', 'Liver', 'Brain', 'Lungs'], 'The skin covers the whole body and is its largest organ.'],
 ['Which blood cells help blood to clot?', ['Platelets', 'Red blood cells', 'Neutrophils', 'Lymphocytes'], 'Platelets gather at a cut and help form a clot.'],
 ['How many bones does an adult usually have?', ['206', '186', '256', '300'], 'Babies have about 300; many fuse as they grow.'],
 ['Which muscle does most of the work when you breathe?', ['Diaphragm', 'Biceps', 'Pectoralis major', 'Trapezius'], 'The diaphragm contracts and pulls air into the lungs.'],
 ['Which organ filters the blood to make urine?', ['Kidney', 'Liver', 'Spleen', 'Pancreas'], 'Each kidney has about a million filtering units, the nephrons.'],
 ['How much sleep a night does the CDC advise for adults?', ['7 hours or more', '4 to 5 hours', '5 to 6 hours', '10 hours or more'], 'Adults need at least 7 hours a night.'],
 ['How long should you scrub your hands with soap?', ['At least 20 seconds', '3 seconds', '5 seconds', '2 minutes'], 'Twenty seconds of scrubbing removes most germs.'],
 ['Which part of the eye has no blood vessels?', ['Cornea', 'Retina', 'Iris', 'Choroid'], 'The cornea takes its oxygen straight from the air.'],
 ['Which is the longest bone in the body?', ['Femur', 'Tibia', 'Humerus', 'Radius'], 'The femur runs from the hip to the knee.'],
 ['Where is the smallest bone in the body?', ['Middle ear', 'Fingertip', 'Nose', 'Little toe'], 'The stapes in the middle ear is about 3 millimetres long.'],
 ['What is the hardest substance in the human body?', ['Tooth enamel', 'Bone', 'Cartilage', 'Nails'], 'Enamel is harder than bone.'],
 ['Which protein in red blood cells carries oxygen?', ['Haemoglobin', 'Insulin', 'Keratin', 'Collagen'], 'Haemoglobin binds oxygen in the lungs and releases it in the tissues.'],
 ['About how much of an adult\u2019s body weight is water?', ['About 60%', 'About 20%', 'About 35%', 'About 90%'], 'Roughly 60% of an adult\u2019s weight is water.'],
 ['Which organ stores bile made by the liver?', ['Gallbladder', 'Pancreas', 'Stomach', 'Appendix'], 'The gallbladder stores bile and releases it to help digest fat.'],
 ['What does a sphygmomanometer measure?', ['Blood pressure', 'Blood sugar', 'Body temperature', 'Oxygen level'], 'It is the cuff used to measure blood pressure.'],
 ['Repeated blood pressure readings of 140/90 mmHg or higher are called what?', ['Hypertension', 'Hypotension', 'Normal blood pressure', 'Tachycardia'], 'WHO defines hypertension as 140/90 mmHg or higher on two different days.'],
 ['Which nutrient is the body\u2019s main source of quick energy?', ['Carbohydrates', 'Vitamins', 'Minerals', 'Fibre'], 'Carbohydrates are broken down into glucose for energy.'],
 ['Which part of the brain mainly controls balance and coordination?', ['Cerebellum', 'Frontal lobe', 'Hypothalamus', 'Occipital lobe'], 'The cerebellum fine-tunes movement and balance.'],
 ['What do the alveoli in the lungs do?', ['Exchange oxygen and carbon dioxide', 'Make mucus', 'Filter the blood', 'Make red blood cells'], 'Gas passes between the air in the alveoli and the blood.'],
 ['Where are red blood cells made in adults?', ['Bone marrow', 'Liver', 'Spleen', 'Kidneys'], 'Red bone marrow makes red blood cells.'],
 ['Which mineral matters most for strong bones and teeth?', ['Calcium', 'Sodium', 'Iron', 'Potassium'], 'Calcium is the main mineral in bones and teeth.'],
 ['Lack of which nutrient is the most common cause of anaemia worldwide?', ['Iron', 'Vitamin C', 'Calcium', 'Iodine'], 'Iron is needed to make haemoglobin.'],
 ['How many permanent teeth does an adult usually have?', ['32', '20', '24', '40'], 'Thirty-two, including the four wisdom teeth.']
);
const QN = 10, OLDH = ['Which organelle', 'About how long does a human red', 'Which neurotransmitter', 'Which part of a neuron', 'Which are the most abundant white', 'Which cells make insulin', 'What does neutropenia', 'Which hormone rises in darkness'];
const HQ = QUIZ.filter((q, i) => i >= QB46 || OLDH.some(p => q[0].startsWith(p)));
quizToday = function () {
 const k = todayKey(), r = rng(dayIdx(k) * 7 + 11), order = shuffle(HQ.map((_, i) => i), rng(4242)), start = (dayIdx(k) * QN) % HQ.length;
 return Array.from({length:QN}, (_, i) => { const q = HQ[order[(start + i) % order.length]]; return {q:q[0], opts:shuffle(q[1].map((t, j) => ({t, ok:j === 0})), r), why:q[2]}; });
};
const qDone = qz => Array.isArray(qz) && qz.length >= 3 && Array.from({length:qz.length}, (_, i) => qz[i]).every(v => v != null);
kStreak = function () { let k = todayKey(), n = 0; if (!qDone((S.days[k] || {}).quiz)) k = addDays(k, -1); while (n < 999) { if (qDone((S.days[k] || {}).quiz)) { n++; k = addDays(k, -1); } else break; } return n; };
function factPick(kind) {
 const D = day(todayKey()), doy = dayIdx(todayKey());
 if (kind === 's') { const f = SCIF[(doy * 5 + (D.sf || 0)) % SCIF.length]; return {c:f[0], t:f[1]}; }
 const H = [...BODY.map(b => ({c:b[0], t:b[1]})), ...HFACTS.map(h => ({c:h[1], t:h[2], src:HF_SRC[h[0]]}))];
 return H[(doy * 7 + (D.hf || 0)) % H.length];
}
var FTAB = 'h';
function factHTML() {
 const f = factPick(FTAB), s = f.src;
 return `<div class="dtabs" role="tablist"><button type="button" role="tab" class="${FTAB === 'h' ? 'on' : ''}" data-x="fTab" data-t="h">Health fact</button><button type="button" role="tab" class="${FTAB === 's' ? 'on' : ''}" data-x="fTab" data-t="s">Science fact</button></div>
 <div class="fcard ${FTAB === 's' ? 'sci' : ''}" style="--h:${hue(f.c)}"><div class="hft"><span class="hfl">${FTAB === 's' ? 'Everyday science' : 'Everyday health'}</span><span class="hfc">${esc(f.c)}</span></div><p>${esc(f.t)}</p>${s ? `<div class="hfs"><a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])}</a></div>` : ''}<div class="frow"><button type="button" class="btn sm" data-x="fNext">Another fact</button><button type="button" class="btn sm p" data-x="fShare">${icon('share')} Share</button></div></div>`;
}
discoverCard = async function () {
 const el = $('#discBody'); if (!el) return;
 const card = el.closest('section'); card.hidden = sel !== todayKey(); if (card.hidden) return;
 const D = day(todayKey()), qs = quizToday(), ans = D.quiz || [], picks = D.qpick || [];
 const score = qs.filter((_, i) => ans[i] === 1).length, doneN = qs.filter((_, i) => ans[i] != null).length, ks = kStreak();
 const qh = qs.map((q, i) => { const a = ans[i]; return `<div class="qz ${a != null ? 'done' : ''}"><b><span>${i + 1}</span>${esc(q.q)}</b><div class="qo">${q.opts.map((o, j) => `<button data-x="qAns" data-q="${i}" data-j="${j}" ${a != null ? 'disabled' : ''} class="${a != null && o.ok ? 'right' : ''} ${a != null && !o.ok && picks[i] === j ? 'wrong' : ''}">${esc(o.t)}</button>`).join('')}</div>${a != null ? `<p class="qwhy">${a === 1 ? 'Correct. ' : 'Not quite. '}${esc(q.why)}</p>` : ''}</div>`; }).join('');
 const h = `${factHTML()}<div class="qhead"><b>Daily health quiz</b><span>${doneN === QN ? score + ' of ' + QN + ' correct' : doneN + ' of ' + QN + ' answered'}${ks ? ' \u00b7 ' + ks + '-day learning run' : ''}</span></div>${qh}`;
 if (el.innerHTML !== h) el.innerHTML = h;
};

/* ---------- picture sheets ---------- */
var PICS = null;
async function picSheet(title, draw, o) {
 sheet(title, '<p class="loading">Drawing your picture</p>', 'cardsheet');
 let c; try { c = await draw(); } catch (e) { console.error(e); const b0 = $('#xsheet .xbd'); if (b0) b0.innerHTML = '<p class="note">Could not draw the picture.</p>'; return; }
 CARD.canvas = c; CARD.which = 'pic'; CARD.fname = o.fname || 'daily-planner.png'; PICS = o;
 const box = $('#xsheet .xbd'); if (!box) return;
 box.innerHTML = `<img class="cardimg" src="${c.toDataURL('image/png')}" alt="Picture to share"><div class="row xact"><button class="btn p" data-x="cardShare">${icon('share')} Share picture</button><button class="btn" data-x="cardSave">${icon('down')} Save picture</button>${o.extra || ''}${fuser && o.chat ? '<button class="btn" data-x="picChat">Send in a chat</button>' : ''}${o.text ? '<button class="btn" data-x="picText">Send as text</button>' : ''}</div>`;
}
function glCanvas(pal) { const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); glBg(x, W, H, pal); return [c, x, W, H]; }
function glKick(x, txt, col, sub) { x.fillStyle = col; x.font = `800 24px ${GL.sans}`; x.fillText(txt.toUpperCase().split('').join('\u200a'), 80, 116); if (sub) { x.fillStyle = 'rgba(255,255,255,.6)'; x.font = `500 24px ${GL.sans}`; x.fillText(sub, 80, 156); } }
async function drawFact(kind, f) {
 await glFonts(false);
 const [c, x, W, H] = glCanvas(kind === 's' ? ['#7a5af0', '#3a6df0', '#1fb5a8'] : ['#1fb5a8', '#4fd18b', '#ff6a3d']);
 const col = kind === 's' ? '#b9a6ff' : '#7ff0d0';
 glKick(x, kind === 's' ? 'Everyday science' : 'Everyday health', col, fromKey(todayKey()).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'}));
 const gx = 60, gw = W - 120, top = 200, bottom = H - 150; glass(x, gx, top, gw, bottom - top, 40, true);
 // emblem
 x.save(); x.translate(W - 170, top + 120); x.strokeStyle = col; x.globalAlpha = .55; x.lineWidth = 4;
 if (kind === 's') { for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.ellipse(0, 0, 62, 22, 0, 0, 7); x.stroke(); x.restore(); } x.fillStyle = col; x.beginPath(); x.arc(0, 0, 9, 0, 7); x.fill(); }
 else { x.beginPath(); x.moveTo(-70, 0); x.lineTo(-30, 0); x.lineTo(-15, -36); x.lineTo(8, 40); x.lineTo(24, -12); x.lineTo(36, 0); x.lineTo(70, 0); x.stroke(); }
 x.restore();
 x.fillStyle = '#fff'; x.font = `600 64px ${GL.serif}`; x.fillText('Did you know?', gx + 60, top + 140);
 glChip(x, gx + 60, top + 176, f.c, col);
 const tx = glFit(x, f.t, gw - 120, 9, [54, 50, 46, 42, 38, 34, 30], s => `500 ${s}px ${GL.sans}`);
 const th = tx.L.length * tx.s * 1.42; let y = top + 250 + Math.max(10, (bottom - top - 330 - th) / 2);
 x.fillStyle = '#fff'; x.font = `500 ${tx.s}px ${GL.sans}`; tx.L.forEach(l => { y += tx.s * 1.42; x.fillText(l, gx + 60, y); });
 if (f.src) { x.fillStyle = 'rgba(255,255,255,.6)'; x.font = `600 24px ${GL.sans}`; x.fillText('Source: ' + clip(f.src[0], 54), gx + 60, bottom - 56); }
 glFoot(x, W, H); return c;
}
function coverURLsafe(b) { try { return coverURL(b) || ''; } catch (e) { return ''; } }
async function drawBook(b) {
 await glFonts(false);
 const [c, x, W, H] = glCanvas(['#d4a24a', '#7a5af0', '#1fb5a8']);
 const kick = b.st === 'reading' ? 'Currently reading' : b.st === 'done' ? 'Just finished' : 'On my reading list';
 glKick(x, kick, '#e6c27a', glName() ? glName() + '\u2019s shelf' : 'From my shelf');
 const gx = 60, gw = W - 120, top = 200, bottom = H - 150; glass(x, gx, top, gw, bottom - top, 40, true);
 const cw = 380, ch = 570, cx = (W - cw) / 2, cy = top + 60;
 const u = coverURLsafe(b), im = u && b.kind !== 'article' ? await loadImg(u, 3000) : null;
 x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 50; x.shadowOffsetY = 24; rrect(x, cx, cy, cw, ch, 18); x.fillStyle = '#222'; x.fill(); x.restore();
 x.save(); rrect(x, cx, cy, cw, ch, 18); x.clip();
 if (im && im.width > 20) { const s = Math.max(cw / im.width, ch / im.height); x.drawImage(im, cx + (cw - im.width * s) / 2, cy + (ch - im.height * s) / 2, im.width * s, im.height * s); }
 else { const hh = hue(b.t), g = x.createLinearGradient(cx, cy, cx + cw, cy + ch); g.addColorStop(0, `hsl(${hh} 45% 32%)`); g.addColorStop(1, `hsl(${(hh + 40) % 360} 50% 18%)`); x.fillStyle = g; x.fillRect(cx, cy, cw, ch); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(cx + 18, cy, 6, ch); const tt = glFit(x, b.t, cw - 70, 6, [46, 40, 34, 30], s => `600 ${s}px ${GL.serif}`); x.fillStyle = '#fff'; x.font = `600 ${tt.s}px ${GL.serif}`; tt.L.forEach((l, i) => x.fillText(l, cx + 40, cy + 90 + i * tt.s * 1.2)); if (b.a) { x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `600 22px ${GL.sans}`; x.fillText(clip(b.a, 28), cx + 40, cy + ch - 46); } }
 x.restore();
 let y = cy + ch + 80; x.textAlign = 'center';
 const tt = glFit(x, b.t, gw - 120, 2, [52, 46, 40, 36], s => `600 ${s}px ${GL.serif}`); x.fillStyle = '#fff'; x.font = `600 ${tt.s}px ${GL.serif}`; tt.L.forEach(l => { x.fillText(l, W / 2, y); y += tt.s * 1.18; });
 if (b.a) { x.fillStyle = 'rgba(255,255,255,.7)'; x.font = `600 28px ${GL.sans}`; x.fillText(clip(b.a, 48), W / 2, y + 6); y += 44; }
 x.textAlign = 'left';
 if (b.st === 'reading' && b.pct) {
  const bw = gw - 240, bx = (W - bw) / 2; y += 20; x.fillStyle = 'rgba(255,255,255,.14)'; rrect(x, bx, y, bw, 14, 7); x.fill(); const g = x.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#e6c27a'); g.addColorStop(1, '#ff8a5c'); x.fillStyle = g; rrect(x, bx, y, Math.max(14, bw * Math.min(100, b.pct) / 100), 14, 7); x.fill();
  x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.75)'; x.font = `700 24px ${GL.sans}`; x.fillText(Math.round(b.pct) + '% read' + (b.pg && b.n ? '  \u00b7  page ' + b.pg + ' of ' + b.n : ''), W / 2, y + 52); x.textAlign = 'left';
 }
 glFoot(x, W, H); return c;
}
function feedKind(id) { for (const [k, v] of Object.entries(FEED.lists)) { const p = (v || []).find(q => q.id === id); if (p) return [k, p]; } return [null, null]; }
async function drawItem(k, p) {
 await glFonts(false);
 const news = k && (k.startsWith('gn:') || k === 'nfr'), call = k === 'calls' || k === 'op', pre = k === 'pre' || p.pr;
 const [c, x, W, H] = glCanvas(news ? ['#ff6a3d', '#3a6df0', '#d4a24a'] : call ? ['#d4a24a', '#ff6a3d', '#7a5af0'] : ['#3a6df0', '#1fb5a8', '#7a5af0']);
 const col = news ? '#ffb08f' : call ? '#e6c27a' : '#9fc0ff';
 glKick(x, news ? 'In the news' : call ? 'Call and opportunity' : pre ? 'New preprint' : 'New research', col, [p.j, p.d].filter(Boolean).join('  \u00b7  ').slice(0, 70));
 const gx = 60, gw = W - 120, top = 200, bottom = H - 150; glass(x, gx, top, gw, bottom - top, 40, true);
 const tt = glFit(x, p.t, gw - 120, 7, [60, 54, 48, 44, 40, 36], s => `600 ${s}px ${GL.serif}`);
 let y = top + 50; x.fillStyle = '#fff'; x.font = `600 ${tt.s}px ${GL.serif}`; tt.L.forEach(l => { y += tt.s * 1.22; x.fillText(l, gx + 60, y); }); y += 24;
 if (p.au) { y += 30; x.fillStyle = 'rgba(255,255,255,.66)'; x.font = `600 26px ${GL.sans}`; x.fillText(clip(p.au, 60), gx + 60, y); }
 y += 40; let cx2 = gx + 60;
 [p.oa ? ['Free full text', '#4fd18b'] : null, p.rv ? ['Review', '#9fc0ff'] : null, pre && !news ? ['Preprint, not yet peer reviewed', '#ffb08f'] : null].filter(Boolean).forEach(ch => { cx2 += glChip(x, cx2, y, ch[0], ch[1]) + 12; });
 let host = ''; try { host = new URL(p.url).hostname.replace(/^www\./, ''); } catch (e) {}
 if (host) { x.fillStyle = 'rgba(255,255,255,.55)'; x.font = `600 26px ${GL.sans}`; x.fillText('Read it at ' + host, gx + 60, bottom - 60); }
 glFoot(x, W, H); return c;
}

/* ---------- verse with recitation (video) ---------- */
const MATROOD = 'ar.abdullahalmatrood';
var MUXP = null;
function loadMuxer() { if (window.Mp4Muxer) return Promise.resolve(window.Mp4Muxer); if (!MUXP) MUXP = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'mp4-muxer.js?v=' + (window.HTMLV || '61'); sc.onload = () => window.Mp4Muxer ? res(window.Mp4Muxer) : rej(new Error('muxer')); sc.onerror = () => { MUXP = null; rej(new Error('muxer')); }; document.head.appendChild(sc); }); return MUXP; }
function vvPainter(base, total) {
 const vc = document.createElement('canvas'); vc.width = base.width; vc.height = base.height; const vx = vc.getContext('2d');
 const paint = t => { vx.drawImage(base, 0, 0); const p = Math.min(1, t / total), bw = vc.width - 160; vx.fillStyle = 'rgba(255,255,255,.15)'; rrect(vx, 80, vc.height - 26, bw, 6, 3); vx.fill(); vx.fillStyle = '#e6c27a'; rrect(vx, 80, vc.height - 26, Math.max(6, bw * p), 6, 3); vx.fill(); vx.textAlign = 'right'; vx.fillStyle = 'rgba(255,255,255,.75)'; vx.font = `600 24px ${GL.sans}`; vx.fillText('Recited by Abdullah al-Matrood', vc.width - 80, vc.height - 50); vx.textAlign = 'left'; };
 return [vc, paint];
}
const VV_LEAD = 0.5, VV_TAIL = 0.8;
/* Encodes a complete MP4 (H.264 video, AAC audio where the device has it) with WebCodecs, so the file carries its length and plays in WhatsApp. */
async function encodeMp4(base, ab, onProg) {
 if (!window.VideoEncoder || !window.AudioEncoder || !window.VideoFrame || !window.AudioData) throw new Error('no webcodecs');
 const M = await loadMuxer(), W = base.width, H = base.height, FPS = 15, sr = ab.sampleRate, nc = Math.min(2, ab.numberOfChannels);
 let vcfg = null;
 for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) { const c = {codec, width:W, height:H, bitrate:2500000, framerate:FPS, avc:{format:'avc'}}; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { vcfg = c; break; } } catch (e) {} }
 if (!vcfg) throw new Error('no h264');
 let acfg = null, aac = false;
 for (const codec of ['mp4a.40.2', 'opus']) { const c = {codec, sampleRate:sr, numberOfChannels:nc, bitrate:128000}; try { if ((await AudioEncoder.isConfigSupported(c)).supported) { acfg = c; aac = codec !== 'opus'; break; } } catch (e) {} }
 if (!acfg) throw new Error('no audio encoder');
 const target = new M.ArrayBufferTarget();
 const mux = new M.Muxer({target, fastStart:'in-memory', firstTimestampBehavior:'offset', video:{codec:'avc', width:W, height:H, frameRate:FPS}, audio:{codec:aac ? 'aac' : 'opus', numberOfChannels:nc, sampleRate:sr}});
 let err = null;
 const venc = new VideoEncoder({output:(ch, meta) => mux.addVideoChunk(ch, meta), error:e => { err = e; }});
 const aenc = new AudioEncoder({output:(ch, meta) => mux.addAudioChunk(ch, meta), error:e => { err = e; }});
 venc.configure(vcfg); aenc.configure(acfg);
 const total = VV_LEAD + ab.duration + VV_TAIL, [vc, paint] = vvPainter(base, total);
 // audio: lead silence, the recitation, tail silence, in 1024-frame blocks
 const lead = Math.round(VV_LEAD * sr), len = Math.round(total * sr), chans = Array.from({length:nc}, (_, i) => ab.getChannelData(Math.min(i, ab.numberOfChannels - 1)));
 for (let s0 = 0; s0 < len; s0 += 1024) {
  const n = Math.min(1024, len - s0), data = new Float32Array(n * nc);
  for (let c = 0; c < nc; c++) { const src = chans[c]; for (let i = 0; i < n; i++) { const j = s0 + i - lead; data[c * n + i] = j >= 0 && j < src.length ? src[j] : 0; } }
  const ad = new AudioData({format:'f32-planar', sampleRate:sr, numberOfFrames:n, numberOfChannels:nc, timestamp:Math.round(s0 / sr * 1e6), data});
  aenc.encode(ad); ad.close();
  if (aenc.encodeQueueSize > 20) await new Promise(r => setTimeout(r, 1));
 }
 const N = Math.ceil(total * FPS);
 for (let i = 0; i < N; i++) {
  if (err) throw err;
  paint(i / FPS);
  const f = new VideoFrame(vc, {timestamp:Math.round(i * 1e6 / FPS), duration:Math.round(1e6 / FPS)});
  venc.encode(f, {keyFrame:i % (FPS * 2) === 0}); f.close();
  while (venc.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 2));
  if (onProg && i % 5 === 0) { onProg(Math.min(99, Math.round(100 * i / N))); await new Promise(r => setTimeout(r, 0)); }
 }
 await venc.flush(); await aenc.flush(); if (err) throw err;
 mux.finalize(); try { venc.close(); aenc.close(); } catch (e) {}
 const file = new File([target.buffer], 'verse-of-the-day.mp4', {type:'video/mp4'}); file.aac = aac; return file;
}
/* Older path for devices without WebCodecs: records in real time. */
async function recordVideo(base, ab, onProg) {
 const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
 const dest = ac.createMediaStreamDestination(), src = ac.createBufferSource(); src.buffer = ab; src.connect(dest);
 const total = VV_LEAD + ab.duration + VV_TAIL, [vc, paint] = vvPainter(base, total); paint(0);
 const vs = vc.captureStream(30), stream = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]);
 const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];
 const mt = types.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!mt) throw new Error('no recorder');
 const rec = new MediaRecorder(stream, {mimeType:mt, videoBitsPerSecond:2500000}), parts = [];
 rec.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
 const done = new Promise(r => { rec.onstop = r; });
 if (ac.state === 'suspended') { try { await ac.resume(); } catch (e) {} }
 rec.start(250); const t0 = performance.now();
 setTimeout(() => { try { src.start(); } catch (e) {} }, VV_LEAD * 1000);
 const iv = setInterval(() => { const t = (performance.now() - t0) / 1000; paint(t); if (onProg) onProg(Math.min(99, Math.round(100 * t / total))); if (t >= total) { clearInterval(iv); try { rec.stop(); } catch (e) {} } }, 1000 / 30);
 await done; try { ac.close(); } catch (e) {}
 const type = mt.split(';')[0], file = new File([new Blob(parts, {type})], 'verse-of-the-day.' + (type === 'video/mp4' ? 'mp4' : 'webm'), {type}); file.aac = false; file.live = true; return file;
}
async function verseVideo(base, onProg) {
 const res = await fetch(MATROOD_URL(AY.sn, AY.an)); if (!res.ok) throw new Error('audio ' + res.status);
 const buf = await res.arrayBuffer();
 const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OAC(2, 1, 48000);
 const ab = await new Promise((ok, no) => { const p = oc.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); });
 try { return await encodeMp4(base, ab, onProg); } catch (e) { console.warn('encodeMp4', e); return await recordVideo(base, ab, onProg); }
}
var VVID = null;
async function verseVideoGo(btn) {
 if (!AY || !CARD.canvas) return;
 btn.disabled = true; const t0 = btn.textContent;
 try {
  const f = await verseVideo(CARD.canvas, p => { btn.textContent = 'Making your video ' + p + '%'; });
  VVID = f; const u = URL.createObjectURL(f), box = $('#xsheet .xbd'); if (!box) return;
  const img = box.querySelector('.cardimg'); if (img) img.outerHTML = `<video class="cardimg" src="${u}" controls playsinline></video>`;
  btn.outerHTML = `<button class="btn p" data-x="vidShare">${icon('share')} Share video</button><a class="btn" href="${u}" download="${f.name}">${icon('down')} Save video</a>`;
  if (!f.aac) toast('Video ready. This device could not make WhatsApp-friendly sound, so WhatsApp may not accept it. Saving and posting from your gallery may still work.'); else toast('Video ready');
 } catch (e) { console.error(e); btn.disabled = false; btn.textContent = t0; toast('Could not make the video. Check your connection and try again.'); }
}

/* ---------- hooks ---------- */
var _ds46 = deenImgSheet;
deenImgSheet = async function (k, v) {
 await _ds46(k, v);
 const row = $('#xsheet .xact'); if (!row) return;
 if (k === 'ayah' && AY && window.MediaRecorder && HTMLCanvasElement.prototype.captureStream) row.insertAdjacentHTML('afterbegin', `<button class="btn p" data-x="dVid">${svi('play')} Share with recitation (video)</button>`);
 if (k === 'ayah') { const sh = row.querySelector('[data-x=cardShare]'); if (sh) { sh.classList.remove('p'); sh.innerHTML = icon('share') + ' Share picture only'; } }
};
var _bks46 = bookSheet;
bookSheet = function (b) { _bks46(b); const row = $('#xsheet .xact'); if (row && !row.querySelector('[data-x=bkShare]')) row.insertAdjacentHTML('beforeend', `<button type="button" class="btn" data-x="bkShare" data-id="${esc(b.id)}">${icon('share')} Share</button>`); };
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return;
 const x = b.dataset.x, stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
 switch (x) {
  case 'fTab': stop(); FTAB = b.dataset.t; discoverCard(); return;
  case 'fNext': { stop(); const D = day(todayKey()); if (FTAB === 's') D.sf = (D.sf || 0) + 1; else D.hf = (D.hf || 0) + 1; touch('d' + todayKey()); discoverCard(); return; }
  case 'fShare': { stop(); const kind = FTAB, f = factPick(kind); picSheet(kind === 's' ? 'Share this science fact' : 'Share this health fact', () => drawFact(kind, f), {kind:kind === 's' ? 'fact_s' : 'fact_h', fname:(kind === 's' ? 'science' : 'health') + '-fact.png', text:'Did you know? ' + f.t + (f.src ? ' (' + f.src[0] + ')' : ''), chat:{kind:'deen', data:{k:kind === 's' ? 'Science fact' : 'Health fact', t:f.t, ref:f.src ? f.src[0] : f.c}}}); return; }
  case 'qAns': {
   stop(); const qi = +b.dataset.q, j = +b.dataset.j, qs = quizToday(); if (!qs[qi]) return;
   const D = day(todayKey()), ans = Array.from({length:QN}, (_, i) => (D.quiz || [])[i] ?? null); if (ans[qi] != null) return;
   const pk = Array.from({length:QN}, (_, i) => (D.qpick || [])[i] ?? null), ok = qs[qi].opts[j].ok;
   ans[qi] = ok ? 1 : 0; pk[qi] = j; D.quiz = ans; D.qpick = pk; touch('d' + todayKey());
   if (ok) { try { burstAt(b, 24); chime(false); } catch (er) {} buzz(12); } else buzz([20, 40, 20]);
   discoverCard(); try { quizCard(); growCard(); checkLevel(); } catch (er) {}
   if (ans.every(v => v != null)) { const sc = ans.filter(v => v === 1).length; toast(sc === QN ? 'All ' + QN + ' correct. Excellent.' : sc + ' of ' + QN + ' correct. New questions tomorrow.'); }
   return;
  }
  case 'bkShare': { stop(); const bk = shelfL().find(y => y.id === b.dataset.id); if (!bk) return; picSheet('Share this book', () => drawBook(bk), {kind:'book', fname:'book.png', text:(bk.st === 'reading' ? 'I am reading ' : bk.st === 'done' ? 'I just finished ' : 'On my reading list: ') + bk.t + (bk.a ? ' by ' + bk.a : '') + (bk.ia ? '\nhttps://archive.org/details/' + bk.ia : bk.url ? '\n' + bk.url : ''), chat:{kind:'book', data:{t:bk.t, a:bk.a || '', cat:bk.cat, ia:bk.ia || '', url:bk.url || '', cover:bk.cover || ''}}}); return; }
  case 'pShare': { stop(); const [k, p] = feedKind(b.dataset.id); if (!p) return; picSheet('Share this', () => drawItem(k, p), {kind:k && (k.startsWith('gn:') || k === 'nfr') ? 'news' : (k === 'calls' || k === 'op') ? 'call' : 'research', fname:'share.png', text:p.t + (p.j ? '\n' + p.j : '') + '\n' + httpsOnly(p.url), chat:{kind:(k === 'calls' || k === 'op') ? 'opp' : 'paper', data:{title:p.t, sub:p.j || '', url:httpsOnly(p.url)}}}); return; }
  case 'picChat': { stop(); if (!PICS || !PICS.chat) return; sendToSheet(PICS.chat, PICS.text || '', 'Send in a chat'); return; }
  case 'picText': { stop(); if (!PICS) return; closeSheet(); shareText(PICS.text); return; }
  case 'dVid': stop(); verseVideoGo(b); return;
  case 'vidShare': { stop(); if (!VVID) return; if (navigator.canShare && navigator.canShare({files:[VVID]})) navigator.share({files:[VVID], text:AY ? AY.en + ' (Surah ' + AY.sur + ' ' + AY.sn + ':' + AY.an + ')' : ''}).catch(() => {}); else { const a = document.createElement('a'); a.href = URL.createObjectURL(VVID); a.download = VVID.name; document.body.appendChild(a); a.click(); a.remove(); toast('Video saved. Post it from your gallery.'); } return; }
 }
}, true);
document.addEventListener('change', e => {
 if (e.target.id !== 'tsDurN') return;
 const h = parseFloat(String(e.target.value).replace(',', '.')); if (!(h > 0)) return;
 const t = day(sel).tasks.find(x => x.id === TM); if (!t) return; try { keep([sel]); } catch (er) {}
 t.dur = Math.max(5, Math.min(960, Math.round(h * 60 / 5) * 5)); touch('d' + sel); try { gPush(t, sel); } catch (er) {} tMenu(TM); renderToday(); toast('Length set to ' + dur(t.dur));
});

function qaOpen() { const bx = $('#qabox'); if (!bx) return; bx.hidden = false; $('#qaOpenB').hidden = true; quickPreview(); const q = $('#qa'); q.focus({preventScroll:true}); bx.scrollIntoView({block:'center', behavior:'smooth'}); }
/* v49: day track */
function dayline() {
 const el = $('#dayline'); if (!el) return;
 const {wake, sleep} = S.settings, D = day(sel), isT = sel === todayKey(), nm = nowMin(), span = (sleep - wake) * 60;
 const X = m => Math.max(0, Math.min(100, (m - wake * 60) / span * 100));
 const colOf = b => (CATS.find(c => c[0] === b.c) || CATS[0])[1];
 const bs = [...D.blocks].sort((a, b) => a.s - b.s), timed = calEvents(sel).filter(e => !e.allDay);
 const all = [...bs.map(b => ({t:b.t, s:b.s, e:b.e, c:colOf(b), k:b.c, id:b.id})), ...timed.map(e => ({t:e.t, s:e.s, e:e.e, c:e.color || '#4285f4', k:'Calendar', cal:1, url:e.url}))].sort((a, b) => a.s - b.s);
 let head = '';
 if (isT) {
  const cur = all.find(b => nm >= b.s && nm < b.e), nx = all.find(b => b.s > nm);
  if (cur) head = `<div class="dlnow" style="--c:${cur.c}"><div class="dot">${svi('play')}</div><div class="tx"><small>Now</small><b>${esc(cur.t)}</b><span>${dur(cur.e - nm)} left, until ${fmtT(cur.e)}</span><u><s style="width:${Math.round((nm - cur.s) / (cur.e - cur.s) * 100)}%"></s></u></div></div>`;
  else if (nx) head = `<div class="dlnow" style="--c:${nx.c}"><div class="dot">${fmtT(nx.s).replace(/:00| /g, '').replace(/[ap]m$/, '')}</div><div class="tx"><small>Next, in ${dur(nx.s - nm)}</small><b>${esc(nx.t)}</b><span>${fmtT(nx.s)} to ${fmtT(nx.e)}${all.length ? ' \u00b7 free until then' : ''}</span></div></div>`;
  else if (all.length) head = `<div class="dlnow" style="--c:var(--teal)"><div class="dot">&#10003;</div><div class="tx"><small>All done</small><b>No more blocks today</b><span>${all.length} block${all.length === 1 ? '' : 's'} were planned</span></div></div>`;
 } else if (all.length) head = `<div class="dlnow" style="--c:${all[0].c}"><div class="dot">${all.length}</div><div class="tx"><small>${fromKey(sel).toLocaleDateString('en-US', {weekday:'long'})}</small><b>${all.length} block${all.length === 1 ? '' : 's'} planned</b><span>First at ${fmtT(all[0].s)}, last ends ${fmtT(Math.max(...all.map(b => b.e)))}</span></div></div>`;
 let tr = all.map(b => b.cal ? `<a class="seg cal" href="${esc(httpsOnly(b.url || ''))}" target="_blank" rel="noopener" style="--c:${b.c};left:${X(b.s)}%;width:${Math.max(0.8, X(b.e) - X(b.s))}%" title="${esc(b.t)}, ${fmtT(b.s)} to ${fmtT(b.e)}" aria-label="${esc(b.t)}, ${fmtT(b.s)} to ${fmtT(b.e)}, calendar"></a>` : `<button class="seg" data-act="eb" data-id="${b.id}" style="--c:${b.c};left:${X(b.s)}%;width:${Math.max(0.8, X(b.e) - X(b.s))}%" title="${esc(b.t)}, ${fmtT(b.s)} to ${fmtT(b.e)}" aria-label="${esc(b.t)}, ${fmtT(b.s)} to ${fmtT(b.e)}"></button>`).join('');
 if (isT && nm > wake * 60) tr += `<i class="past" style="width:${X(nm)}%"></i>`;
 if (isT && nm >= wake * 60 && nm < sleep * 60) tr += `<i class="now" style="left:${X(nm)}%"></i>`;
 const pr = isT && PT ? PRAYERS.map(n => ({n, m:ptMin(n)})).filter(p => p.m != null && p.m > wake * 60 && p.m < sleep * 60).map(p => `<i style="left:${X(p.m)}%;--c:${WC[winOfPrayer(p.n.toLowerCase())]}" class="${nm > p.m ? 'done' : ''}" title="${p.n} ${fmtT(p.m)}">${p.n[0]}</i>`).join('') : '';
 const step = sleep - wake > 12 ? 4 : 3, labs = []; for (let hr = wake; hr < sleep; hr += step) labs.push(hr); labs.push(sleep);
 const lab = labs.map(hr => `<span>${hr % 24 === 0 ? '12a' : fmtT(hr * 60).replace(':00', '').replace(' ', '')}</span>`).join('');
 const kinds = [...new Map(all.map(b => [b.k, b.c])).entries()].slice(0, 6);
 el.innerHTML = head + `<div class="dltrack" role="group" aria-label="Your day from ${fmtT(wake * 60)} to ${fmtT(sleep * 60)}">${tr}</div>${pr ? `<div class="dlpr">${pr}</div>` : ''}<div class="dllab">${lab}</div>${kinds.length > 1 ? `<div class="dlkey">${kinds.map(([k, c]) => `<span style="--c:${c}">${esc(k)}</span>`).join('')}</div>` : ''}`;
}
var _bl49 = blocks;
blocks = function () { _bl49.apply(this, arguments); try { dayline(); } catch (e) { console.error('dayline', e); } };
/* ===================== v50: picture styles ===================== */
const GSTY = [
 {id:'aurora', n:'Aurora'},
 {id:'emerald', n:'Emerald', bg:'#01110b', pal:['#0f9d6b', '#19c39a', '#d4a24a'], acc:'#e6c27a', kick:'#7ff0c8', tint:'rgba(25,195,154,.07)', edge:'rgba(127,240,200,.22)'},
 {id:'arabesque', n:'Arabesque', bg:'#03120f', pal:['#127a5c', '#d4a24a', '#0b5f63'], acc:'#e6c27a', kick:'#e6c27a', tint:'rgba(212,162,74,.05)', edge:'rgba(230,194,122,.24)'},
 {id:'midnight', n:'Midnight', bg:'#020414', pal:['#3a5bd9', '#7a5af0', '#1fb5d8'], acc:'#8fb0ff', kick:'#a9bfff', tint:'rgba(90,120,255,.06)', edge:'rgba(160,185,255,.22)'},
 {id:'sunrise', n:'Sunrise', bg:'#0a0302', pal:['#ff7a3d', '#ff3d6e', '#ffb347'], acc:'#ffb08f', kick:'#ffb08f', tint:'rgba(255,122,61,.06)', edge:'rgba(255,176,143,.24)'},
 {id:'ocean', n:'Ocean', bg:'#010a12', pal:['#1fb5a8', '#2f7de1', '#5fd4ff'], acc:'#7fe3ff', kick:'#7fe3ff', tint:'rgba(47,125,225,.06)', edge:'rgba(127,227,255,.22)'},
 {id:'pulse', n:'Pulse', bg:'#0b0206', pal:['#ff4d6d', '#1fb5a8', '#ff8a5c'], acc:'#ff8fa3', kick:'#ff8fa3', tint:'rgba(255,77,109,.05)', edge:'rgba(255,143,163,.22)'},
 {id:'amber', n:'Amber', bg:'#0d0803', pal:['#d4a24a', '#b8642a', '#7a5af0'], acc:'#e6c27a', kick:'#e6c27a', tint:'rgba(212,162,74,.06)', edge:'rgba(230,194,122,.24)'},
 {id:'neon', n:'Neon grid', bg:'#04020c', pal:['#7a5af0', '#22d3ee', '#ff4dd2'], acc:'#b9a6ff', kick:'#9fe8ff', tint:'rgba(122,90,240,.06)', edge:'rgba(185,166,255,.24)'},
 {id:'cosmos', n:'Cosmos', bg:'#01010a', pal:['#a24dff', '#3a3ad9', '#ff4dd2'], acc:'#d0b0ff', kick:'#d0b0ff', tint:'rgba(162,77,255,.05)', edge:'rgba(208,176,255,.22)'}
];
const GREC = {day:['sunrise', 'aurora', 'midnight', 'neon', 'emerald'], week:['aurora', 'neon', 'midnight', 'ocean', 'sunrise'], ayah:['emerald', 'arabesque', 'cosmos', 'midnight', 'aurora'], hadith:['arabesque', 'emerald', 'midnight', 'cosmos', 'amber'], name:['cosmos', 'emerald', 'arabesque', 'midnight'], yt:['arabesque', 'emerald', 'midnight', 'aurora'], fact_h:['pulse', 'ocean', 'emerald', 'aurora'], fact_s:['cosmos', 'ocean', 'neon', 'aurora'], book:['amber', 'emerald', 'midnight', 'aurora'], research:['neon', 'ocean', 'midnight', 'aurora'], news:['sunrise', 'midnight', 'neon', 'aurora'], call:['amber', 'neon', 'sunrise', 'aurora']};
var GLS = {kind:'day', pick:{}};
try { GLS.pick = JSON.parse(localStorage.getItem('gls.pick') || '{}') || {}; } catch (e) {}
function glStyle(kind) {
 kind = kind || GLS.kind; const rec = GREC[kind] || GREC.day, p = GLS.pick[kind];
 const id = p && GSTY.some(t => t.id === p) ? p : rec[dayIdx(todayKey()) % rec.length];
 return GSTY.find(t => t.id === id) || GSTY[0];
}
function glRnd(seed) { let s = seed; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }
function glOrb(x, cx, cy, r, col, a) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col + a); g.addColorStop(1, col + '00'); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
function glStars(x, W, H, n, seed, max) { const r = glRnd(seed); x.fillStyle = '#fff'; for (let i = 0; i < n; i++) { x.globalAlpha = .12 + r() * .45; x.beginPath(); x.arc(r() * W, r() * H, r() * (max || 1.6) + .3, 0, 7); x.fill(); } x.globalAlpha = 1; }
const GDRAW = {
 emerald(x, W, H, t) { glOrb(x, W * .85, H * .08, 640, t.pal[0], '70'); glOrb(x, W * .05, H * .55, 560, t.pal[1], '3a'); glOrb(x, W * .7, H * 1.02, 520, t.pal[2], '40'); x.strokeStyle = 'rgba(127,240,200,.07)'; x.lineWidth = 2; [380, 470, 560].forEach(r => { x.beginPath(); x.arc(W * .85, H * .08, r, 0, 7); x.stroke(); }); glStars(x, W, H, 40, 11); },
 arabesque(x, W, H, t) {
  glOrb(x, W * .5, H * .0, 700, t.pal[0], '66'); glOrb(x, W * .1, H * .95, 520, t.pal[1], '30'); glOrb(x, W * .95, H * .6, 480, t.pal[2], '44');
  const s = 135; x.save(); x.strokeStyle = 'rgba(230,194,122,.11)'; x.lineWidth = 1.6;
  for (let gy = -s; gy < H + s; gy += s) for (let gx = -s; gx < W + s; gx += s) { const cx = gx + (Math.round(gy / s) % 2 ? s / 2 : 0), cy = gy, r = s * .42; for (const rot of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.stroke(); } x.beginPath(); x.arc(cx, cy, r * .38, 0, 7); x.stroke(); }
  x.restore(); const v = x.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, H * .75); v.addColorStop(0, 'rgba(3,18,15,0)'); v.addColorStop(1, 'rgba(3,18,15,.85)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
 },
 midnight(x, W, H, t) { glOrb(x, W * .9, H * .1, 560, t.pal[0], '55'); glOrb(x, W * .1, H * .7, 520, t.pal[1], '44'); const r = glRnd(23); for (let i = 0; i < 26; i++) { const c = t.pal[i % 3], rr = 30 + r() * 120; x.globalAlpha = .07 + r() * .12; x.fillStyle = c; x.beginPath(); x.arc(r() * W, r() * H, rr, 0, 7); x.fill(); } x.globalAlpha = 1; glStars(x, W, H, 50, 5); },
 sunrise(x, W, H, t) { const g = x.createRadialGradient(W / 2, H * 1.08, 40, W / 2, H * 1.08, H * .95); g.addColorStop(0, t.pal[2] + 'cc'); g.addColorStop(.25, t.pal[0] + '88'); g.addColorStop(.6, t.pal[1] + '33'); g.addColorStop(1, t.pal[1] + '00'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,190,150,.08)'; x.lineWidth = 2; for (let r = 260; r < 1100; r += 140) { x.beginPath(); x.arc(W / 2, H * 1.08, r, Math.PI, 2 * Math.PI); x.stroke(); } glOrb(x, W * .9, H * .05, 420, t.pal[1], '33'); glStars(x, W, H * .5, 40, 9); },
 ocean(x, W, H, t) { glOrb(x, W * .85, H * .08, 560, t.pal[2], '40'); glOrb(x, W * .1, H * .35, 480, t.pal[1], '3a'); for (let i = 0; i < 6; i++) { const y0 = H * (.58 + i * .075), amp = 26 + i * 6, ph = i * 1.3, col = t.pal[i % 2 ? 1 : 0]; x.beginPath(); x.moveTo(0, H); for (let px = 0; px <= W; px += 12) x.lineTo(px, y0 + Math.sin(px / W * Math.PI * 2.2 + ph) * amp); x.lineTo(W, H); x.closePath(); const g = x.createLinearGradient(0, y0 - amp, 0, H); g.addColorStop(0, col + '30'); g.addColorStop(1, col + '05'); x.fillStyle = g; x.fill(); } glStars(x, W, H * .5, 30, 3); },
 pulse(x, W, H, t) { glOrb(x, W * .9, H * .1, 560, t.pal[0], '50'); glOrb(x, W * .05, H * .8, 520, t.pal[1], '40'); const y0 = H - 150; x.save(); x.shadowColor = t.pal[0]; x.shadowBlur = 24; x.strokeStyle = t.pal[0] + '66'; x.lineWidth = 4; x.beginPath(); x.moveTo(0, y0); const pts = [[.18, 0], [.24, 0], [.27, -24], [.3, 40], [.33, -90], [.36, 34], [.39, 0], [.62, 0], [.66, -18], [.7, 0]]; pts.forEach(p => x.lineTo(W * p[0], y0 + p[1])); x.lineTo(W, y0); x.stroke(); x.restore(); glStars(x, W, H, 30, 17); },
 amber(x, W, H, t) { glOrb(x, W * .88, H * .1, 600, t.pal[0], '55'); glOrb(x, W * .1, H * .6, 520, t.pal[1], '3a'); glOrb(x, W * .6, H * 1.05, 480, t.pal[2], '30'); const r = glRnd(31); let bx = 0; while (bx < W) { const w = 26 + r() * 36, h = 120 + r() * 160; x.fillStyle = `rgba(230,194,122,${(.03 + r() * .05).toFixed(3)})`; x.fillRect(bx, H - h, w, h); bx += w + 6; } },
 neon(x, W, H, t) { glOrb(x, W * .9, H * .08, 560, t.pal[0], '60'); glOrb(x, W * .05, H * .6, 500, t.pal[1], '3a'); glOrb(x, W * .7, H * 1.02, 460, t.pal[2], '33'); x.fillStyle = 'rgba(255,255,255,.09)'; for (let gy = 30; gy < H; gy += 44) for (let gx = 30; gx < W; gx += 44) { x.beginPath(); x.arc(gx, gy, 1.6, 0, 7); x.fill(); } },
 cosmos(x, W, H, t) { glOrb(x, W * .8, H * .2, 520, t.pal[0], '44'); glOrb(x, W * .2, H * .55, 600, t.pal[1], '44'); glOrb(x, W * .75, H * .9, 420, t.pal[2], '30'); glStars(x, W, H, 260, 41, 1.8); const r = glRnd(77); for (let i = 0; i < 7; i++) { const sx = r() * W, sy = r() * H; glOrb(x, sx, sy, 22, '#ffffff', '66'); x.fillStyle = '#fff'; x.beginPath(); x.arc(sx, sy, 2.4, 0, 7); x.fill(); } }
};
var _glBg50 = glBg;
glBg = function (x, W, H, pal) { const t = glStyle(); if (t.id === 'aurora' || !GDRAW[t.id]) return _glBg50(x, W, H, pal); x.fillStyle = t.bg; x.fillRect(0, 0, W, H); GDRAW[t.id](x, W, H, t); };
var _glass50 = glass;
function glStar8(x, cx, cy, r) { for (const rot of [0, Math.PI / 4]) { x.beginPath(); for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } x.closePath(); x.stroke(); } }
const GDECO = {
 emerald(x, gx, gy, w, h, r, t) { x.lineWidth = 2; x.strokeStyle = 'rgba(230,194,122,.55)'; rrect(x, gx + 10, gy + 10, w - 20, h - 20, Math.max(8, r - 10)); x.stroke(); const g = x.createLinearGradient(gx, gy, gx, gy + h * .5); g.addColorStop(0, 'rgba(25,195,154,.14)'); g.addColorStop(1, 'rgba(25,195,154,0)'); x.save(); rrect(x, gx, gy, w, h, r); x.clip(); x.fillStyle = g; x.fillRect(gx, gy, w, h * .5); x.restore(); },
 arabesque(x, gx, gy, w, h, r, t) { x.save(); rrect(x, gx, gy, w, h, r); x.clip(); x.strokeStyle = 'rgba(230,194,122,.06)'; x.lineWidth = 1.4; for (let yy = gy; yy < gy + h + 90; yy += 90) for (let xx = gx; xx < gx + w + 90; xx += 90) glStar8(x, xx, yy, 30); x.restore(); x.strokeStyle = 'rgba(230,194,122,.7)'; x.lineWidth = 2.5; const o = Math.min(12, r * .35); [[gx + o, gy + o], [gx + w - o, gy + o], [gx + o, gy + h - o], [gx + w - o, gy + h - o]].forEach(([cx, cy]) => { x.fillStyle = '#03120f'; x.beginPath(); x.arc(cx, cy, 13, 0, 7); x.fill(); glStar8(x, cx, cy, 13); x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.stroke(); }); },
 midnight(x, gx, gy, w, h, r) { x.save(); rrect(x, gx, gy, w, h, r); x.fillStyle = 'rgba(170,190,255,.06)'; x.fill(); x.restore(); },
 sunrise(x, gx, gy, w, h, r) { x.save(); rrect(x, gx, gy, w, h, r); x.clip(); const g = x.createLinearGradient(0, gy, 0, gy + 140); g.addColorStop(0, 'rgba(255,160,100,.22)'); g.addColorStop(1, 'rgba(255,160,100,0)'); x.fillStyle = g; x.fillRect(gx, gy, w, 140); x.restore(); x.lineWidth = 3; const e = x.createLinearGradient(gx, 0, gx + w, 0); e.addColorStop(0, 'rgba(255,179,71,0)'); e.addColorStop(.5, 'rgba(255,179,71,.8)'); e.addColorStop(1, 'rgba(255,61,110,0)'); x.strokeStyle = e; x.beginPath(); x.moveTo(gx + r, gy + 1.5); x.lineTo(gx + w - r, gy + 1.5); x.stroke(); },
 ocean(x, gx, gy, w, h, r, t) { x.save(); rrect(x, gx, gy, w, h, r); x.clip(); for (let i = 0; i < 3; i++) { const y0 = gy + h - 70 + i * 22; x.beginPath(); x.moveTo(gx, gy + h); for (let px = 0; px <= w; px += 10) x.lineTo(gx + px, y0 + Math.sin(px / w * Math.PI * 3 + i) * 12); x.lineTo(gx + w, gy + h); x.closePath(); x.fillStyle = (i % 2 ? t.pal[1] : t.pal[0]) + '22'; x.fill(); } x.restore(); },
 pulse(x, gx, gy, w, h, r, t) { x.save(); rrect(x, gx, gy, w, h, r); x.clip(); const g = x.createLinearGradient(0, gy, 0, gy + h); g.addColorStop(0, t.pal[0]); g.addColorStop(1, t.pal[1]); x.fillStyle = g; x.fillRect(gx, gy, 8, h); x.restore(); },
 amber(x, gx, gy, w, h, r) { x.lineWidth = 1.5; x.strokeStyle = 'rgba(230,194,122,.45)'; rrect(x, gx + 16, gy + 16, w - 32, h - 32, Math.max(6, r - 16)); x.stroke(); x.strokeStyle = 'rgba(230,194,122,.22)'; rrect(x, gx + 22, gy + 22, w - 44, h - 44, Math.max(4, r - 22)); x.stroke(); },
 neon(x, gx, gy, w, h, r, t) { x.save(); x.shadowColor = t.pal[1]; x.shadowBlur = 26; x.lineWidth = 2.5; const e = x.createLinearGradient(gx, gy, gx + w, gy + h); e.addColorStop(0, t.pal[1]); e.addColorStop(1, t.pal[0]); x.strokeStyle = e; rrect(x, gx + 1, gy + 1, w - 2, h - 2, r); x.stroke(); x.restore(); },
 cosmos(x, gx, gy, w, h, r, t) { x.lineWidth = 2.5; const e = x.createLinearGradient(gx, gy, gx + w, gy + h); e.addColorStop(0, t.pal[0] + 'cc'); e.addColorStop(.5, t.pal[1] + '55'); e.addColorStop(1, t.pal[2] + 'cc'); x.strokeStyle = e; rrect(x, gx + 1, gy + 1, w - 2, h - 2, r); x.stroke(); glStars(x, w, h, 0, 1); }
};
glass = function (x, gx, gy, w, h, r, strong) {
 _glass50(x, gx, gy, w, h, r, strong); const t = glStyle(); if (!t.tint) return;
 x.save(); rrect(x, gx, gy, w, h, r); x.fillStyle = t.tint; x.fill(); x.lineWidth = 2; x.strokeStyle = t.edge; rrect(x, gx + 1, gy + 1, w - 2, h - 2, r); x.stroke(); x.restore();
 if (w > 500 && h > 260 && GDECO[t.id]) { x.save(); GDECO[t.id](x, gx, gy, w, h, r, t); x.restore(); }
};
var _glFoot50 = glFoot;
glFoot = function (x, W, H, label) { _glFoot50(x, W, H, label); const t = glStyle(); if (t.acc) { x.fillStyle = t.bg; x.beginPath(); x.arc(92, H - 62, 11, 0, 7); x.fill(); x.fillStyle = t.acc; x.beginPath(); x.arc(92, H - 62, 9, 0, 7); x.fill(); } };
var _glHead50 = glHead;
glHead = function (x, kicker, title, sub) { const t = glStyle(); if (!t.kick) return _glHead50(x, kicker, title, sub); x.fillStyle = t.kick; x.font = `800 24px ${GL.sans}`; x.fillText(kicker.toUpperCase().split('').join('\u200a'), 80, 116); x.fillStyle = '#fff'; x.font = `600 80px ${GL.serif}`; x.fillText(title, 76, 204); x.fillStyle = 'rgba(255,255,255,.66)'; x.font = `500 32px ${GL.sans}`; x.fillText(sub, 80, 254); };
var _glKick50 = glKick;
glKick = function (x, txt, col, sub) { const t = glStyle(); return _glKick50(x, txt, t.kick || col, sub); };
/* every picture sheet: remember the kind and how to draw it again, then add the style strip */
var RESHEET = null;
var _dc50 = drawCard; drawCard = function (which) { GLS.kind = which === 'week' ? 'week' : 'day'; return _dc50(which); };
var _dd50 = drawDeen; drawDeen = function (k, v) { GLS.kind = GREC[k] ? k : 'ayah'; return _dd50(k, v); };
var _cs50 = cardSheet; cardSheet = async function (which) { RESHEET = () => cardSheet(which); await _cs50(which); styleStrip(); };
var _dis50 = deenImgSheet; deenImgSheet = async function (k, v) { RESHEET = () => deenImgSheet(k, v); await _dis50(k, v); styleStrip(); };
var _ps50 = picSheet; picSheet = async function (title, draw, o) { GLS.kind = o.kind || 'research'; RESHEET = () => picSheet(title, draw, o); await _ps50(title, draw, o); styleStrip(); };
var THUMBS = {};
function styleThumb(t) {
 const key = t.id + ':' + (GLS.kind === 'day' || GLS.kind === 'week' ? 'p' : 'q'); if (THUMBS[key]) return THUMBS[key];
 const c = document.createElement('canvas'); c.width = 108; c.height = 135; const x = c.getContext('2d'); x.scale(.1, .1);
 const keep = GLS.pick[GLS.kind]; GLS.pick[GLS.kind] = t.id; glBg(x, 1080, 1350, ['#ff6a3d', '#1fb5a8', '#7a5af0']); glass(x, 80, 330, 920, 700, 60, true); if (keep) GLS.pick[GLS.kind] = keep; else delete GLS.pick[GLS.kind];
 return (THUMBS[key] = c.toDataURL('image/png'));
}
function styleStrip() {
 const img = $('#xsheet .cardimg'); if (!img || $('#xsheet .stys')) return;
 const cur = glStyle().id, rec = GREC[GLS.kind] || [], order = [...rec.map(id => GSTY.find(t => t.id === id)), ...GSTY.filter(t => !rec.includes(t.id))];
 img.insertAdjacentHTML('afterend', `<div class="stys" role="radiogroup" aria-label="Picture style"><div class="styh"><b>Style</b><span>Suggested for this first</span><button type="button" class="btn sm" data-x="styShuf">Shuffle</button></div><div class="styl">${order.map(t => `<button type="button" role="radio" aria-checked="${t.id === cur}" class="sty ${t.id === cur ? 'on' : ''}" data-x="stySet" data-s="${t.id}"><img src="${styleThumb(t)}" alt=""><span>${t.n}${rec.includes(t.id) ? '<i aria-label="suggested"></i>' : ''}</span></button>`).join('')}</div></div>`);
 const on = $('#xsheet .sty.on'); if (on) on.scrollIntoView({inline:'center', block:'nearest'});
}
async function styleGo(id) {
 GLS.pick[GLS.kind] = id; try { localStorage.setItem('gls.pick', JSON.stringify(GLS.pick)); } catch (e) {}
 const bd = $('#xsheet .xbd'), sc = bd ? bd.scrollTop : 0; if (RESHEET) { await RESHEET(); const b2 = $('#xsheet .xbd'); if (b2) b2.scrollTop = sc; }
}
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=stySet],[data-x=styShuf]'); if (!b) return;
 e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'stySet') { if (b.dataset.s !== glStyle().id) styleGo(b.dataset.s); return; }
 const cur = glStyle().id, rest = GSTY.filter(t => t.id !== cur); styleGo(rest[Math.floor(Math.random() * rest.length)].id);
}, true);
/* v51: bills found in spending history but missing from the bills list */
function lostBills() {
 const have = new Set((S.settings.bills || []).map(b => (b.name || '').trim().toLowerCase())), no = new Set((S.settings.billNo || []).map(x => x.toLowerCase())), found = new Map();
 Object.keys(S.days).sort().forEach(k => (S.days[k].spend || []).forEach(x => { if (x.cat !== 'bills' || x.inc) return; const n = (x.note || '').trim(); if (!n) return; const lk = n.toLowerCase(); if (have.has(lk) || no.has(lk)) return; found.set(lk, {name:n, amt:+x.amt || 0, k, sid:x.id}); }));
 return [...found.values()];
}
var _rm51 = renderMoney;
renderMoney = function () {
 _rm51.apply(this, arguments);
 const el = $('#billList'); if (!el) return; const L = lostBills(); if (!L.length) return;
 el.insertAdjacentHTML('afterbegin', `<div class="lostb"><b>${L.length === 1 ? 'A bill' : L.length + ' bills'} from your spending ${L.length === 1 ? 'is' : 'are'} not in this list</b><p>${L.map(x => `${esc(x.name)}${x.amt ? ' (' + money(x.amt, true) + ')' : ''}, paid ${niceDay(x.k)}`).join('<br>')}</p><div class="row"><button type="button" class="btn sm p" data-x="lbAdd">Add ${L.length === 1 ? 'it' : 'them'} as monthly bills</button><button type="button" class="btn sm" data-x="lbNo">Not bills</button></div></div>`);
};
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=lbAdd],[data-x=lbNo]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 const L = lostBills(); if (!L.length) return;
 if (b.dataset.x === 'lbNo') { S.settings.billNo = [...(S.settings.billNo || []), ...L.map(x => x.name)]; touch('settings'); renderMoney(); return; }
 const B = S.settings.bills || (S.settings.bills = []);
 L.forEach(x => { const d = fromKey(x.k), o = {id:uid(), name:x.name, amt:x.amt, rep:'month', day:d.getDate(), md:'', date:'', paid:{}}; const cy = billCycle(o); if (cy && cy === key(d).slice(0, 7) && x.sid) o.paid[cy] = x.sid; B.push(o); });
 touch('settings'); renderMoney(); try { newToday(); } catch (er) {} toast(L.length + ' bill' + (L.length === 1 ? '' : 's') + ' added back. Tap one to fix its due day or how often it repeats.');
}, true);
/* ===================== v52: sources, facts, quizzes ===================== */
var SRC = {
 skel:['SEER Training (NCI): Divisions of the Skeleton', 'https://training.seer.cancer.gov/anatomy/skeletal/divisions/'],
 heart:['SEER Training (NCI): Structure of the Heart', 'https://training.seer.cancer.gov/anatomy/cardiovascular/heart/structure.html'],
 kidney:['SEER Training (NCI): Kidneys', 'https://training.seer.cancer.gov/anatomy/urinary/components/kidney.html'],
 urinary:['SEER Training (NCI): Introduction to the Urinary System', 'https://training.seer.cancer.gov/anatomy/urinary/'],
 pancreas:['SEER Training (NCI): Pancreas, Islets of Langerhans', 'https://training.seer.cancer.gov/anatomy/endocrine/glands/pancreas.html'],
 endo:['SEER Training (NCI): Introduction to the Endocrine System', 'https://training.seer.cancer.gov/anatomy/endocrine/'],
 nerv:['SEER Training (NCI): Introduction to the Nervous System', 'https://training.seer.cancer.gov/anatomy/nervous/'],
 musc:['SEER Training (NCI): Introduction to the Muscular System', 'https://training.seer.cancer.gov/anatomy/muscular/'],
 resp:['SEER Training (NCI): Introduction to the Respiratory System', 'https://training.seer.cancer.gov/anatomy/respiratory/'],
 lungs:['SEER Training (NCI): Bronchi, Bronchial Tree and Lungs', 'https://training.seer.cancer.gov/anatomy/respiratory/passages/bronchi.html'],
 dig:['SEER Training (NCI): Introduction to the Digestive System', 'https://training.seer.cancer.gov/anatomy/digestive/'],
 mouth:['SEER Training (NCI): Mouth', 'https://training.seer.cancer.gov/anatomy/digestive/regions/mouth.html'],
 blood:['SEER Training (NCI): Composition of the Blood', 'https://training.seer.cancer.gov/leukemia/anatomy/composition.html'],
 marrow:['SEER Training (NCI): Blood', 'https://training.seer.cancer.gov/leukemia/anatomy/'],
 skin:['SEER Training (NCI): Anatomy of the Skin', 'https://training.seer.cancer.gov/melanoma/anatomy/'],
 sleep:['CDC: About Sleep', 'https://www.cdc.gov/sleep/about/index.html'],
 hands:['CDC: About Handwashing', 'https://www.cdc.gov/clean-hands/about/index.html'],
 vitd:['NIH Office of Dietary Supplements: Vitamin D', 'https://ods.od.nih.gov/factsheets/VitaminD-Consumer/'],
 calc:['NIH Office of Dietary Supplements: Calcium', 'https://ods.od.nih.gov/factsheets/Calcium-Consumer/'],
 anaem:['WHO fact sheet: Anaemia (2025)', 'https://www.who.int/news-room/fact-sheets/detail/anaemia'],
 htn:['WHO fact sheet: Hypertension', 'https://www.who.int/news-room/fact-sheets/detail/hypertension'],
 pa:['WHO fact sheet: Physical activity', 'https://www.who.int/news-room/fact-sheets/detail/physical-activity'],
 diet:['WHO fact sheet: Healthy diet', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'],
 water:['USGS: The Water in You', 'https://www.usgs.gov/special-topics/water-science-school/science/water-you-water-and-human-body'],
 sun:['NASA Science: Sun Facts', 'https://science.nasa.gov/sun/facts/'],
 moon:['NASA Science: Moon Facts', 'https://science.nasa.gov/moon/facts/'],
 earth:['NASA Science: Facts About Earth', 'https://science.nasa.gov/earth/facts/'],
 light:['National Weather Service: Understanding Lightning Science', 'https://www.weather.gov/safety/lightning-science-overview'],
 ocean:['USGS: How Much Water is There on Earth?', 'https://www.usgs.gov/special-topics/water-science-school/science/how-much-water-there-earth'],
 sky:['NOAA SciJinks: Why Is the Sky Blue?', 'https://scijinks.gov/blue-sky/'],
 rainbow:['NOAA SciJinks: What Causes a Rainbow?', 'https://scijinks.gov/rainbow/'],
 dens:['USGS: Water Density', 'https://www.usgs.gov/special-topics/water-science-school/science/water-density'],
 tides:['NOAA Ocean Service: Tides and the Moon', 'https://oceanservice.noaa.gov/facts/moon-tide.html'],
 bday:['Wolfram MathWorld: Birthday Problem', 'https://mathworld.wolfram.com/BirthdayProblem.html'],
 pi:['Wolfram MathWorld: Pi', 'https://mathworld.wolfram.com/Pi.html'],
 div:['Wolfram MathWorld: Divisibility Tests', 'https://mathworld.wolfram.com/DivisibilityTests.html'],
 even:['Wolfram MathWorld: Even Number', 'https://mathworld.wolfram.com/EvenNumber.html'],
 tri:['Wolfram MathWorld: Triangle', 'https://mathworld.wolfram.com/Triangle.html']
};
const srcA = k => { const s = SRC[k] || (Array.isArray(k) ? k : null); return s ? `<a class="srcl" href="${esc(s[1])}" target="_blank" rel="noopener">${icon('ext')}<span>${esc(s[0])}</span></a>` : ''; };
var BODY2 = [
 ['Bones', 'An adult skeleton usually has 206 named bones: 80 in the axial skeleton and 126 in the appendicular skeleton.', 'skel'],
 ['Heart', 'The heart has four chambers. The two atria receive blood from the veins, and the two ventricles pump it out.', 'heart'],
 ['Kidneys', 'Each kidney has over a million tiny filtering units called nephrons.', 'kidney'],
 ['Kidneys', 'Besides removing wastes, the urinary system makes two hormones: erythropoietin and renin.', 'urinary'],
 ['Hormones', 'Beta cells in the pancreas release insulin when blood sugar is high.', 'pancreas'],
 ['Hormones', 'Endocrine glands have no ducts. They release their hormones straight into the body\u2019s fluids.', 'endo'],
 ['Brain', 'The nervous system has three jobs: sensing (input), making sense of it (integration), and acting (motor output).', 'nerv'],
 ['Muscles', 'Nearly 85 percent of the heat your body makes comes from muscle contraction.', 'musc'],
 ['Lungs', 'Oxygen and carbon dioxide trade places across the thin walls of the alveoli, the tiny air sacs of the lungs.', 'lungs'],
 ['Breathing', 'The respiratory system brings oxygen into the body and removes carbon dioxide, working together with the circulation.', 'resp'],
 ['Digestion', 'Digestion has six steps: ingestion, mechanical digestion, chemical digestion, movement, absorption and elimination.', 'dig'],
 ['Teeth', 'Children have 20 baby teeth. A full adult set has 32 permanent teeth.', 'mouth'],
 ['Blood', 'Plasma, the liquid part of blood, makes up about 55 percent of blood volume.', 'blood'],
 ['Blood', 'Platelets are fragments of large cells called megakaryocytes. They clump together to start a blood clot.', 'blood'],
 ['Blood', 'Red blood cells are tiny disks curved in on both sides. Their main job is carrying oxygen.', 'blood'],
 ['Immunity', 'There are five kinds of white blood cells: neutrophils, eosinophils, basophils, monocytes and lymphocytes.', 'blood'],
 ['Blood', 'Blood cells are made in the bone marrow, the soft, spongy centre of bones.', 'marrow'],
 ['Skin', 'The skin is the body\u2019s largest organ. It also stores water, fat and vitamin D.', 'skin'],
 ['Vitamins', 'Your body makes vitamin D when bare skin is in the sun.', 'vitd'],
 ['Bones', 'Almost all the calcium in your body is stored in your bones and teeth.', 'calc'],
 ['Sleep', 'Adults aged 18 to 60 need 7 or more hours of sleep a night. From age 65, 7 to 8 hours is advised.', 'sleep'],
 ['Hygiene', 'Scrub your hands with soap for at least 20 seconds, then rinse and dry them.', 'hands'],
 ['Blood', 'Anaemia means there is not enough haemoglobin to carry oxygen to the organs. Iron deficiency is its most common nutritional cause.', 'anaem'],
 ['Heart', 'Blood pressure of 140/90 mmHg or higher, measured on two different days, is hypertension.', 'htn'],
 ['Movement', 'WHO advises adults to get at least 150 minutes of moderate physical activity a week. It lowers the risk of high blood pressure and of dying from heart disease.', 'pa'],
 ['Food', 'WHO advises at least 400 g of fruit and vegetables a day for everyone over 10.', 'diet'],
 ['Food', 'Adults should eat less than 5 g of salt a day, about one teaspoon.', 'diet'],
 ['Food', 'Free sugars should be less than 10 percent of daily energy, about 12 level teaspoons on a 2,000-calorie diet.', 'diet'],
 ['Body', 'Up to 60 percent of an adult\u2019s body is water: about 60 percent for men and 55 percent for women.', 'water']
];
var SCI2 = [
 ['Space', 'Earth is about 150 million km from the Sun. Light covers that in about 8 minutes and 20 seconds.', 'sun'],
 ['Space', 'Gravity on the Moon is one sixth of Earth\u2019s, so you would weigh one sixth as much there.', 'moon'],
 ['Space', 'The Moon is tidally locked to Earth, which is why we always see the same side of it.', 'moon'],
 ['Earth', 'Earth takes 365.25 days to go round the Sun. The extra quarter day is why a leap day is added every four years.', 'earth'],
 ['Earth', 'Seasons happen because Earth\u2019s axis is tilted by 23.4 degrees.', 'earth'],
 ['Weather', 'Lightning can heat the air to about 50,000 \u00b0F (about 28,000 \u00b0C), roughly five times hotter than the surface of the Sun.', 'light'],
 ['Weather', 'Thunder is the sound of air expanding very fast after lightning heats it.', 'light'],
 ['Earth', 'About 71 percent of Earth\u2019s surface is covered by water.', 'ocean'],
 ['Light', 'The sky looks blue because blue and violet light bounce off gas molecules in the air and scatter in every direction.', 'sky'],
 ['Light', 'Sunsets look red and orange because low sunlight passes through more air, which scatters the blue away and lets reds and yellows through.', 'sky'],
 ['Light', 'A rainbow forms when sunlight bends into a raindrop, reflects off its back, and bends again on the way out, splitting into colours.', 'rainbow'],
 ['Water', 'Ice floats because it is about 9 percent less dense than liquid water.', 'dens'],
 ['Water', 'Sea water is denser than fresh water because of the salt dissolved in it.', 'dens'],
 ['Ocean', 'Tides are waves driven by the pull of the Moon and the Sun. Coastline shape largely decides when high tide arrives.', 'tides'],
 ['Numbers', 'In a group of just 23 people, there is a better than even chance that two share a birthday.', 'bday'],
 ['Numbers', 'Pi is the ratio of a circle\u2019s circumference to its diameter. It is irrational: its digits never end or repeat.', 'pi'],
 ['Numbers', 'A number divides evenly by 3 when its digits add up to a multiple of 3. Try 51: 5 + 1 = 6.', 'div'],
 ['Numbers', 'Zero is an even number: it can be written as 2 \u00d7 0.', 'even'],
 ['Shapes', 'The angles of any triangle on a flat surface add up to 180 degrees.', 'tri']
];
factPick = function (kind) {
 const D = day(todayKey()), doy = dayIdx(todayKey());
 if (kind === 's') { const f = SCI2[(doy * 5 + (D.sf || 0)) % SCI2.length]; return {c:f[0], t:f[1], src:SRC[f[2]]}; }
 const H = [...BODY2.map(b => ({c:b[0], t:b[1], src:SRC[b[2]]})), ...HFACTS.map(h => ({c:h[1], t:h[2], src:HF_SRC[h[0]]}))];
 return H[(doy * 7 + (D.hf || 0)) % H.length];
};
factHTML = function () {
 const f = factPick(FTAB);
 return `<div class="dtabs" role="tablist"><button type="button" role="tab" class="${FTAB === 'h' ? 'on' : ''}" data-x="fTab" data-t="h">Health fact</button><button type="button" role="tab" class="${FTAB === 's' ? 'on' : ''}" data-x="fTab" data-t="s">Science fact</button></div>
 <div class="fcard ${FTAB === 's' ? 'sci' : ''}" style="--h:${hue(f.c)}"><div class="hft"><span class="hfl">${FTAB === 's' ? 'Everyday science' : 'Everyday health'}</span><span class="hfc">${esc(f.c)}</span></div><p>${esc(f.t)}</p>${f.src ? `<div class="srcw"><small>Source</small>${srcA(f.src)}</div>` : ''}<div class="frow"><button type="button" class="btn sm" data-x="fNext">Another fact</button><button type="button" class="btn sm p" data-x="fShare">${icon('share')} Share</button></div></div>`;
};
/* Discover on Today: facts only */
discoverCard = async function () {
 const el = $('#discBody'); if (!el) return;
 const card = el.closest('section'); card.hidden = sel !== todayKey(); if (card.hidden) return;
 const h = factHTML(); if (el.innerHTML !== h) el.innerHTML = h;
};
/* Daily health quiz: 10 a day, every answer with its source */
var HQ2 = [
 ['How many named bones does an adult skeleton usually have?', ['206', '186', '256', '300'], 'The axial skeleton has 80 and the appendicular skeleton 126.', 'skel'],
 ['How many bones are in the axial skeleton (skull, spine, ribs and sternum)?', ['80', '126', '54', '206'], 'The other 126 are in the limbs and girdles.', 'skel'],
 ['How many bones are in the appendicular skeleton (limbs and girdles)?', ['126', '80', '106', '150'], '80 + 126 = 206.', 'skel'],
 ['How many chambers does the heart have?', ['Four', 'Two', 'Three', 'Six'], 'Right and left atria, right and left ventricles.', 'heart'],
 ['Which heart chambers receive blood coming back from the veins?', ['The atria', 'The ventricles', 'The valves', 'The aorta'], 'The thin-walled atria receive blood; the ventricles pump it out.', 'heart'],
 ['What are the kidney\u2019s tiny filtering units called?', ['Nephrons', 'Alveoli', 'Neurons', 'Villi'], 'Each kidney has over a million of them.', 'kidney'],
 ['About how many nephrons does each kidney have?', ['Over a million', 'About ten thousand', 'About a hundred', 'About a billion'], 'SEER describes over a million functional units per kidney.', 'kidney'],
 ['Which hormone does the urinary system make?', ['Erythropoietin', 'Insulin', 'Melatonin', 'Cortisol'], 'The urinary system also makes renin.', 'urinary'],
 ['Which cells release insulin?', ['Beta cells in the pancreatic islets', 'Red blood cells', 'Liver cells', 'Kidney nephrons'], 'Beta cells release insulin when blood glucose is high.', 'pancreas'],
 ['What makes beta cells release insulin?', ['A high level of glucose in the blood', 'Low oxygen', 'Cold weather', 'A full bladder'], 'Insulin helps bring blood sugar back down.', 'pancreas'],
 ['Endocrine glands are described as...', ['Ductless', 'Hollow', 'Striped', 'Air-filled'], 'They release hormones straight into body fluids instead of through ducts.', 'endo'],
 ['Which is NOT one of the nervous system\u2019s three functions?', ['Making red blood cells', 'Sensory input', 'Integration', 'Motor output'], 'Blood cells are made in the bone marrow.', 'nerv'],
 ['About how much of the body\u2019s heat comes from muscle contraction?', ['Nearly 85 percent', 'About 10 percent', 'About 25 percent', 'About 50 percent'], 'That is why you shiver when cold.', 'musc'],
 ['Where in the lungs do oxygen and carbon dioxide trade places?', ['Across the walls of the alveoli', 'In the trachea', 'In the larynx', 'In the nasal cavity'], 'The alveoli are tiny air sacs with very thin walls.', 'lungs'],
 ['What is the respiratory system\u2019s main job?', ['Bringing in oxygen and removing carbon dioxide', 'Making hormones', 'Storing fat', 'Filtering urine'], 'It works hand in hand with the circulation.', 'resp'],
 ['How many baby (deciduous) teeth does a full set have?', ['20', '32', '24', '28'], 'A full permanent set has 32.', 'mouth'],
 ['How many teeth are in a full adult (permanent) set?', ['32', '20', '28', '36'], 'Children start with 20 baby teeth.', 'mouth'],
 ['About what share of blood volume is plasma?', ['About 55 percent', 'About 10 percent', 'About 30 percent', 'About 90 percent'], 'Plasma is the liquid part of blood.', 'blood'],
 ['What do platelets do?', ['Start blood clots', 'Carry oxygen', 'Make antibodies', 'Digest fat'], 'They clump together to form a plug.', 'blood'],
 ['What is the main job of red blood cells?', ['Carrying oxygen', 'Fighting infection', 'Clotting blood', 'Making hormones'], 'They are tiny disks curved in on both sides.', 'blood'],
 ['Which of these is a white blood cell?', ['Neutrophil', 'Erythrocyte', 'Platelet', 'Megakaryocyte'], 'The five types are neutrophils, eosinophils, basophils, monocytes and lymphocytes.', 'blood'],
 ['Where are blood cells made?', ['In the bone marrow', 'In the heart', 'In the stomach', 'In the skin'], 'The marrow is the soft, spongy centre of bones.', 'marrow'],
 ['Which white blood cells protect you by swallowing germs?', ['Phagocytic white blood cells', 'Red blood cells', 'Platelets', 'Plasma'], 'They engulf and destroy disease-causing microbes.', 'marrow'],
 ['What is the largest organ of the body?', ['The skin', 'The liver', 'The brain', 'The lungs'], 'The skin also stores water, fat and vitamin D.', 'skin'],
 ['When does your body make vitamin D?', ['When bare skin is in the sun', 'When you sleep', 'When you drink water', 'When you exercise indoors'], 'Food and supplements are other sources.', 'vitd'],
 ['Where is almost all of the body\u2019s calcium stored?', ['In bones and teeth', 'In the blood', 'In muscles', 'In the liver'], 'Calcium gives bones and teeth their hardness.', 'calc'],
 ['How much sleep does the CDC advise for adults aged 18 to 60?', ['7 or more hours', '5 to 6 hours', '4 to 5 hours', '10 or more hours'], 'From 65, 7 to 8 hours.', 'sleep'],
 ['How much sleep does the CDC advise for adults aged 65 and older?', ['7 to 8 hours', '4 to 5 hours', '10 to 12 hours', '5 to 6 hours'], 'Ages 18 to 60 need 7 or more.', 'sleep'],
 ['How long should you scrub your hands with soap?', ['At least 20 seconds', '3 seconds', '5 seconds', '2 minutes'], 'Then rinse under clean running water and dry.', 'hands'],
 ['Anaemia means the body lacks enough...', ['Haemoglobin to carry oxygen', 'Insulin', 'Calcium', 'Vitamin C'], 'Haemoglobin carries oxygen to the organs and tissues.', 'anaem'],
 ['What is the most common nutritional cause of anaemia?', ['Iron deficiency', 'Too much protein', 'Vitamin K excess', 'Too much water'], 'WHO, 2025.', 'anaem'],
 ['At what blood pressure does WHO define hypertension?', ['140/90 mmHg or higher', '100/60 mmHg', '120/80 mmHg', '110/70 mmHg'], 'Measured on two different days.', 'htn'],
 ['How is hypertension confirmed?', ['High readings on two different days', 'One reading after exercise', 'A blood sugar test', 'A chest X-ray'], 'Systolic 140 or more, diastolic 90 or more, or both.', 'htn'],
 ['How much moderate physical activity does WHO advise adults to get each week?', ['At least 150 minutes', '30 minutes', '60 minutes', '600 minutes'], 'It lowers the risk of hypertension and heart disease deaths.', 'pa'],
 ['How much fruit and vegetables does WHO advise for everyone over 10?', ['At least 400 g a day', '50 g a day', '100 g a week', '1 kg a week'], 'Younger children need a little less.', 'diet'],
 ['How much salt a day does WHO advise adults to stay under?', ['5 g, about a teaspoon', '15 g', '25 g', '50 g'], 'That is 2 g of sodium.', 'diet'],
 ['Free sugars should be less than what share of daily energy?', ['10 percent', '30 percent', '50 percent', '75 percent'], 'About 12 level teaspoons on 2,000 calories.', 'diet'],
 ['Up to how much of an adult\u2019s body is water?', ['60 percent', '20 percent', '35 percent', '90 percent'], 'About 55 percent for women, who usually have more fatty tissue.', 'water'],
 ['Which is NOT one of the digestive system\u2019s functions?', ['Filtering the blood', 'Ingestion', 'Absorption', 'Elimination'], 'Filtering the blood is a kidney job.', 'dig'],
 ['Besides protecting the body, what does the skin store?', ['Water, fat and vitamin D', 'Bile', 'Insulin', 'Red blood cells'], 'It is also the largest organ.', 'skin']
];
quizToday = function () {
 const k = todayKey(), r = rng(dayIdx(k) * 7 + 11), order = shuffle(HQ2.map((_, i) => i), rng(5252)), start = (dayIdx(k) * QN) % HQ2.length;
 return Array.from({length:QN}, (_, i) => { const q = HQ2[order[(start + i) % order.length]]; return {q:q[0], opts:shuffle(q[1].map((t, j) => ({t, ok:j === 0})), r), why:q[2], src:q[3]}; });
};
function quizCard() {
 const el = $('#libQuiz'); if (!el) return;
 const D = day(todayKey()), qs = quizToday(), ans = D.quiz || [], picks = D.qpick || [];
 const done = qs.filter((_, i) => ans[i] != null).length, score = qs.filter((_, i) => ans[i] === 1).length, ks = kStreak();
 const qh = qs.map((q, i) => { const a = ans[i]; return `<div class="qz ${a != null ? 'done' : ''}"><b><span>${i + 1}</span>${esc(q.q)}</b><div class="qo">${q.opts.map((o, j) => `<button data-x="qAns" data-q="${i}" data-j="${j}" ${a != null ? 'disabled' : ''} class="${a != null && o.ok ? 'right' : ''} ${a != null && !o.ok && picks[i] === j ? 'wrong' : ''}">${esc(o.t)}</button>`).join('')}</div>${a != null ? `<div class="qwhy"><p><b>${a === 1 ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</p>${srcA(q.src)}</div>` : ''}</div>`; }).join('');
 el.innerHTML = `<div class="lsec"><h2>Daily health quiz</h2><span class="qzc">${done === QN ? score + ' of ' + QN + ' correct' : done + ' of ' + QN + ' answered'}${ks ? ' \u00b7 ' + ks + '-day run' : ''}</span></div><div class="qbar" aria-hidden="true">${qs.map((_, i) => `<i class="${ans[i] === 1 ? 'ok' : ans[i] === 0 ? 'no' : ''}"></i>`).join('')}</div>${qh}<p class="note">New questions every day. Each answer links to the page it comes from.</p>`;
}
var _rl52 = renderLibrary; renderLibrary = function () { _rl52.apply(this, arguments); try { quizCard(); } catch (e) { console.error('quiz', e); } };
/* Islamic knowledge quiz: 5 a day, every answer with its source */
const QURL = (s, a) => ['The Quran, ' + s + (a ? ':' + a : '') + ' (quran.com)', 'https://quran.com/' + s + (a ? '/' + a : '')];
const HURL = (c, n, label) => [label + ' (sunnah.com)', 'https://sunnah.com/' + c + ':' + n];
const BOOK = t => [t, ''];
const B_NECTAR = BOOK('The Sealed Nectar (Ar-Raheeq Al-Makhtum), Safiur Rahman al-Mubarakpuri');
const B_FIQHS = BOOK('Fiqh us-Sunnah, Sayyid Sabiq');
const B_AKH = BOOK('Mukhtasar al-Akhdari, Abd al-Rahman al-Akhdari');
const B_KAM = BOOK('Principles of Islamic Jurisprudence, Mohammad Hashim Kamali');
var IQS = [
 ['Aqidah', 'How many pillars is Islam built on?', ['Five', 'Three', 'Six', 'Seven'], 'The testimony of faith, prayer, zakat, Hajj and fasting Ramadan.', [HURL('bukhari', 8, 'Sahih al-Bukhari 8')]],
 ['Aqidah', 'Which of these is NOT one of the five pillars of Islam?', ['Umrah', 'Zakat', 'Hajj', 'Fasting Ramadan'], 'Umrah is a highly rewarded act, but the five pillars are the shahadah, salah, zakat, Hajj and fasting Ramadan.', [HURL('bukhari', 8, 'Sahih al-Bukhari 8')]],
 ['Aqidah', 'How many articles of faith (iman) are named in the Hadith of Jibril?', ['Six', 'Five', 'Four', 'Seven'], 'Belief in Allah, His angels, His books, His messengers, the Last Day and divine decree.', [HURL('muslim', '8a', 'Sahih Muslim 8a')]],
 ['Aqidah', 'Which of these is one of the articles of faith?', ['Belief in divine decree (qadar)', 'Making Hajj', 'Paying zakat', 'Fasting'], 'Hajj, zakat and fasting are pillars of Islam; qadar is an article of faith.', [HURL('muslim', '8a', 'Sahih Muslim 8a')]],
 ['Aqidah', 'How did the Prophet \uFDFA define ihsan?', ['To worship Allah as if you see Him, knowing that He sees you', 'To give charity in secret', 'To memorise the whole Quran', 'To pray at night'], 'From the Hadith of Jibril.', [HURL('muslim', '8a', 'Sahih Muslim 8a')]],
 ['Hadith', 'Who came as a stranger in white and asked the Prophet \uFDFA about Islam, iman and ihsan?', ['Jibril', 'Mika\u2019il', 'Abu Bakr', 'Bilal'], 'The Prophet later told Umar it was Jibril, who came to teach them their religion.', [HURL('muslim', '8a', 'Sahih Muslim 8a')]],
 ['Hadith', 'The first hadith in Sahih al-Bukhari teaches that deeds are judged by...', ['Intentions', 'Their number', 'Their difficulty', 'Who sees them'], '"The reward of deeds depends upon the intentions."', [HURL('bukhari', 1, 'Sahih al-Bukhari 1')]],
 ['Quran', 'How many surahs are in the Quran?', ['114', '99', '120', '144'], 'From Al-Fatihah to An-Nas.', [['The Quran (quran.com)', 'https://quran.com']]],
 ['Quran', 'Which is the longest surah of the Quran?', ['Al-Baqarah', 'Al-Imran', 'An-Nisa', 'Yasin'], 'Al-Baqarah has 286 verses.', [QURL(2)]],
 ['Quran', 'In which surah is Ayat al-Kursi?', ['Al-Baqarah (2:255)', 'Al-Ikhlas', 'Al-Mulk', 'Al-Kahf'], 'It is verse 255 of the second surah.', [QURL(2, 255)]],
 ['Quran', 'Laylat al-Qadr is better than how many months?', ['A thousand', 'A hundred', 'Seventy', 'Twelve'], '"The Night of Glory is better than a thousand months."', [QURL(97, 3)]],
 ['Quran', 'In which month was the Quran sent down?', ['Ramadan', 'Muharram', 'Rajab', 'Dhul-Hijjah'], 'Al-Baqarah 2:185.', [QURL(2, 185)]],
 ['Quran', 'What was the first word revealed to the Prophet \uFDFA?', ['Iqra (Read)', 'Qul (Say)', 'Alhamdulillah', 'Ya ayyuha'], 'The opening verses of Surah Al-Alaq.', [QURL(96, 1), HURL('bukhari', 3, 'Sahih al-Bukhari 3')]],
 ['Sirah', 'Where was the Prophet \uFDFA when the first revelation came?', ['The cave of Hira', 'The cave of Thawr', 'The Ka\u2019bah', 'Madinah'], 'He used to go there to worship in seclusion.', [HURL('bukhari', 3, 'Sahih al-Bukhari 3')]],
 ['Sirah', 'Who comforted the Prophet \uFDFA after the first revelation and took him to Waraqa bin Naufal?', ['Khadijah', 'Aishah', 'Fatimah', 'Halimah'], 'Khadijah reassured him and took him to her cousin Waraqa.', [HURL('bukhari', 3, 'Sahih al-Bukhari 3')]],
 ['Quran', 'Which is the shortest surah of the Quran?', ['Al-Kawthar', 'Al-Ikhlas', 'Al-Asr', 'An-Nas'], 'It has three short verses.', [QURL(108)]],
 ['Quran', 'Which verse says fasting is prescribed for believers as it was for those before them?', ['Al-Baqarah 2:183', 'Al-Imran 3:97', 'Al-Ma\u2019idah 5:6', 'Al-Jumu\u2019ah 62:9'], '"O believers! Fasting is prescribed for you..."', [QURL(2, 183)]],
 ['Worship', 'Between which two hills is the sa\u2019i of Hajj and Umrah walked?', ['Safa and Marwah', 'Arafah and Muzdalifah', 'Uhud and Thawr', 'Mina and Arafah'], 'The Quran calls them among the symbols of Allah.', [QURL(2, 158)]],
 ['Quran', 'Which surah is named after the mother of Prophet Isa?', ['Maryam', 'An-Nisa', 'Al-Imran', 'Al-Mumtahanah'], 'Surah 19.', [QURL(19)]],
 ['Worship', 'What does Surah Al-Jumu\u2019ah tell believers to do when the call to Friday prayer is made?', ['Hasten to the remembrance of Allah and leave trade', 'Finish their business first', 'Pray at home', 'Give charity'], 'Al-Jumu\u2019ah 62:9.', [QURL(62, 9)]],
 ['Worship', 'On the Night Journey, how many daily prayers were first prescribed?', ['Fifty', 'Five', 'Ten', 'Seventy'], 'They were reduced to five, with the reward of fifty.', [HURL('bukhari', 349, 'Sahih al-Bukhari 349')]],
 ['Worship', 'How many obligatory prayers remained after the Night Journey?', ['Five', 'Three', 'Seven', 'Fifty'], 'Five prayers that carry the reward of fifty.', [HURL('bukhari', 349, 'Sahih al-Bukhari 349')]],
 ['Fiqh', 'In wudu, Al-Ma\u2019idah 5:6 says to wash the face, the arms to the elbows, wipe the head, and wash...', ['The feet to the ankles', 'The knees', 'The neck only', 'Nothing more'], 'The verse that sets out wudu.', [QURL(5, 6)]],
 ['Fiqh', 'When there is no water, what is tayammum done with?', ['Clean earth', 'Sand mixed with water', 'Perfume', 'Milk'], 'Al-Ma\u2019idah 5:6 allows clean earth when water cannot be found.', [QURL(5, 6)]],
 ['Fiqh', 'When must Zakat al-Fitr be given?', ['Before people go out to the Eid prayer', 'After Eid', 'In Muharram', 'Any time in the year'], 'The Prophet ordered it to be paid before the Eid prayer.', [HURL('bukhari', 1503, 'Sahih al-Bukhari 1503')]],
 ['Fiqh', 'How much Zakat al-Fitr did the Prophet \uFDFA set for each person?', ['One sa\u2019 of dates or barley', 'One dirham', 'A tenth of savings', 'One sheep'], 'One sa\u2019 is roughly 3 kg.', [HURL('bukhari', 1503, 'Sahih al-Bukhari 1503')]],
 ['Worship', 'Fasting the Day of Arafah expiates the sins of...', ['The year before and the year after', 'One week', 'One month', 'Only that day'], 'For those not on Hajj.', [HURL('muslim', '1162b', 'Sahih Muslim 1162b')]],
 ['Worship', 'Fasting the Day of Ashura expiates the sins of...', ['The year before', 'Ten years', 'One month', 'The year after'], 'Ashura is the 10th of Muharram.', [HURL('muslim', '1162b', 'Sahih Muslim 1162b')]],
 ['Worship', 'On which day is Ashura?', ['10 Muharram', '1 Ramadan', '9 Dhul-Hijjah', '27 Rajab'], 'The 10th day of Muharram.', [HURL('muslim', '1162b', 'Sahih Muslim 1162b')]],
 ['Worship', 'The Day of Arafah is on...', ['9 Dhul-Hijjah', '10 Dhul-Hijjah', '1 Shawwal', '15 Sha\u2019ban'], 'The day before Eid al-Adha.', [HURL('muslim', '1162b', 'Sahih Muslim 1162b')]],
 ['Fiqh', 'The Prophet \uFDFA said: "The Hajj is..."', ['Arafah', 'Tawaf', 'Mina', 'Ihram'], 'Standing at Arafah is the heart of Hajj.', [HURL('tirmidhi', 889, 'Jami\u2019 at-Tirmidhi 889')]],
 ['Fiqh', 'In the hadith "Pray as you have seen me praying", who did the Prophet \uFDFA say should lead the prayer?', ['The oldest of you', 'The richest', 'The youngest', 'The tallest'], 'He also said one of them should call the adhan.', [HURL('bukhari', 631, 'Sahih al-Bukhari 631')]],
 ['Sirah', 'How were the words of the adhan first given?', ['In a dream seen by Abdullah ibn Zayd', 'In a verse of the Quran', 'By a letter from Abyssinia', 'By Bilal\u2019s own choice'], 'The Prophet confirmed it was a true vision.', [HURL('abudawud', 499, 'Sunan Abi Dawud 499')]],
 ['Sirah', 'Who did the Prophet \uFDFA ask to call the adhan because his voice was louder?', ['Bilal', 'Abdullah ibn Zayd', 'Umar', 'Anas'], 'Abdullah ibn Zayd taught the words to Bilal.', [HURL('abudawud', 499, 'Sunan Abi Dawud 499')]],
 ['Fiqh', 'What is the zakat rate on savings above the nisab held for a lunar year?', ['2.5 percent', '10 percent', '20 percent', '1 percent'], 'One fortieth of the wealth.', [B_FIQHS]],
 ['Fiqh', 'How many rak\u2019ahs is the obligatory Fajr prayer?', ['Two', 'Three', 'Four', 'One'], 'Maghrib is three; Dhuhr, Asr and Isha are four.', [B_AKH, HURL('bukhari', 631, 'Sahih al-Bukhari 631')]],
 ['Fiqh', 'In usul al-fiqh, what does qiyas mean?', ['Reasoning by analogy', 'Consensus of scholars', 'A weak hadith', 'Local custom'], 'The Quran, Sunnah, ijma\u2019 (consensus) and qiyas are the main sources of law.', [B_KAM]],
 ['Fiqh', 'In usul al-fiqh, what is ijma\u2019?', ['The consensus of qualified scholars', 'Reasoning by analogy', 'A Friday sermon', 'A personal opinion'], 'One of the four main sources after the Quran and Sunnah.', [B_KAM]],
 ['Sirah', 'In which year was the Prophet \uFDFA born?', ['The Year of the Elephant', 'The year of the Hijrah', 'The year of Badr', 'The Year of Sorrow'], 'Born in Makkah in the Year of the Elephant, around 570 CE.', [B_NECTAR]],
 ['Sirah', 'Who was the Prophet\u2019s first wife?', ['Khadijah bint Khuwaylid', 'Aishah bint Abi Bakr', 'Hafsah bint Umar', 'Sawdah bint Zam\u2019ah'], 'She was the first to believe in his message.', [B_NECTAR]],
 ['Sirah', 'In which year CE did the Hijrah to Madinah take place?', ['622', '610', '630', '632'], 'The Islamic calendar counts from the Hijrah.', [B_NECTAR]],
 ['Sirah', 'What was the first major battle of the Muslims?', ['Badr', 'Uhud', 'The Trench', 'Hunayn'], 'Fought in Ramadan of 2 AH; the Quran mentions Badr by name.', [QURL(3, 123), B_NECTAR]],
 ['Sirah', 'In which year AH was the Treaty of Hudaybiyyah?', ['6 AH', '2 AH', '8 AH', '10 AH'], 'The Quran calls the outcome a clear victory.', [B_NECTAR]],
 ['Sirah', 'In which year AH did the Muslims enter Makkah in the conquest?', ['8 AH', '6 AH', '3 AH', '11 AH'], 'Most of Makkah was entered peacefully.', [B_NECTAR]],
 ['Sirah', 'At what age did the Prophet \uFDFA pass away?', ['63', '60', '65', '70'], 'In Madinah in 11 AH.', [B_NECTAR]],
 ['Sirah', 'Who was the first caliph after the Prophet \uFDFA?', ['Abu Bakr as-Siddiq', 'Umar ibn al-Khattab', 'Uthman ibn Affan', 'Ali ibn Abi Talib'], 'He led the community for about two years.', [B_NECTAR]],
 ['Quran', 'Towards which mosque were Muslims told to turn in prayer when the qiblah changed?', ['Al-Masjid al-Haram in Makkah', 'Al-Aqsa in Jerusalem', 'The Prophet\u2019s Mosque', 'Quba Mosque'], 'Before this, they faced Jerusalem.', [QURL(2, 144)]]
];
const IQN = 10;
function iqToday() {
 const k = todayKey(), r = rng(dayIdx(k) * 13 + 3), order = shuffle(IQS.map((_, i) => i), rng(7171)), start = (dayIdx(k) * IQN) % IQS.length;
 return Array.from({length:IQN}, (_, i) => { const q = IQS[order[(start + i) % order.length]]; return {cat:q[0], q:q[1], opts:shuffle(q[2].map((t, j) => ({t, ok:j === 0})), r), why:q[3], src:q[4]}; });
}
const iqSrc = s => s.map(x => x[1] ? srcA(x) : `<span class="srcl book">${icon('book')}<span>${esc(x[0])}</span></span>`).join('');
const IQC = {Aqidah:'#7a5af0', Quran:'#1fb5a8', Sirah:'#d4a24a', Fiqh:'#3a6df0', Worship:'#0f9d6b', Hadith:'#c2410c'};
var IQOPEN = null;
function iqCard() {
 const el = $('#iqCard'); if (!el) return;
 const D = day(todayKey()), qs = iqToday(), ans = D.iq || [], pk = D.iqpick || [];
 const done = qs.filter((_, i) => ans[i] != null).length, sc = qs.filter((_, i) => ans[i] === 1).length;
 const cur = IQOPEN != null ? IQOPEN : Math.max(0, qs.findIndex((_, i) => ans[i] == null));
 const allDone = done === IQN;
 const q = qs[Math.min(cur, IQN - 1)], qi = Math.min(cur, IQN - 1), a = ans[qi];
 el.innerHTML = `<div class="ch"><h2>Islamic knowledge quiz</h2><span>${allDone ? sc + ' of ' + IQN + ' correct' : 'Question ' + (qi + 1) + ' of ' + IQN}</span></div>
 <div class="iqdots" role="tablist">${qs.map((x, i) => `<button type="button" role="tab" aria-selected="${i === qi}" aria-label="Question ${i + 1}" data-x="iqGo" data-i="${i}" class="${i === qi ? 'on' : ''} ${ans[i] === 1 ? 'ok' : ans[i] === 0 ? 'no' : ''}" style="--c:${IQC[x.cat] || '#1fb5a8'}"><i></i></button>`).join('')}</div>
 <div class="iqq" style="--c:${IQC[q.cat] || '#1fb5a8'}"><em>${esc(q.cat)}</em><b>${esc(q.q)}</b>
 <div class="qo">${q.opts.map((o, j) => `<button data-x="iqAns" data-q="${qi}" data-j="${j}" ${a != null ? 'disabled' : ''} class="${a != null && o.ok ? 'right' : ''} ${a != null && !o.ok && pk[qi] === j ? 'wrong' : ''}">${esc(o.t)}</button>`).join('')}</div>
 ${a != null ? `<div class="qwhy"><p><b>${a === 1 ? 'Correct, masha\u2019Allah.' : 'Not quite.'}</b> ${esc(q.why)}</p><div class="srcs"><small>Read more</small>${iqSrc(q.src)}</div></div><div class="iqnav">${qi < IQN - 1 ? `<button type="button" class="btn sm p" data-x="iqGo" data-i="${qi + 1}">Next question</button>` : allDone ? `<span class="iqend">${sc === IQN ? 'All five correct. Barakallahu feek.' : 'Done for today. New questions tomorrow, in sha\u2019 Allah.'}</span>` : ''}</div>` : ''}</div>`;
}
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=iqAns],[data-x=iqGo]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'iqGo') { IQOPEN = +b.dataset.i; iqCard(); return; }
 const qi = +b.dataset.q, j = +b.dataset.j, qs = iqToday(); if (!qs[qi]) return;
 const D = day(todayKey()), ans = Array.from({length:IQN}, (_, i) => (D.iq || [])[i] ?? null); if (ans[qi] != null) return;
 const pk = Array.from({length:IQN}, (_, i) => (D.iqpick || [])[i] ?? null), ok = qs[qi].opts[j].ok;
 ans[qi] = ok ? 1 : 0; pk[qi] = j; D.iq = ans; D.iqpick = pk; IQOPEN = qi; touch('d' + todayKey());
 if (ok) { try { burstAt(b, 24); chime(false); } catch (er) {} buzz(12); } else buzz([20, 40, 20]);
 iqCard(); try { growCard(); checkLevel(); } catch (er) {}
}, true);
/* Recommended books */
var IBOOKS = {
 Sirah:[['The Sealed Nectar (Ar-Raheeq Al-Makhtum)', 'Safiur Rahman al-Mubarakpuri', 'A widely read, well-sourced biography of the Prophet \uFDFA from birth to his passing.'], ['Muhammad: His Life Based on the Earliest Sources', 'Martin Lings', 'The Sirah told as one flowing story, drawn from the early Arabic biographies.']],
 Fiqh:[['Mukhtasar al-Akhdari', 'Abd al-Rahman al-Akhdari', 'A short Maliki text on purification and prayer, often the first fiqh book a student studies.'], ['Al-Risala', 'Ibn Abi Zayd al-Qayrawani', 'A classic Maliki summary of belief, worship and daily life.'], ['Fiqh us-Sunnah', 'Sayyid Sabiq', 'Rulings of worship and daily life with their evidence from the Quran and hadith.']],
 'Usul al-fiqh':[['Principles of Islamic Jurisprudence', 'Mohammad Hashim Kamali', 'A clear guide to the sources of Islamic law and how rulings are derived.']],
 Hadith:[['Sahih al-Bukhari', 'Imam al-Bukhari', 'The most authenticated hadith collection.', 'https://sunnah.com/bukhari'], ['Sahih Muslim', 'Imam Muslim', 'The second of the two Sahih collections.', 'https://sunnah.com/muslim'], ['Riyad as-Salihin', 'Imam an-Nawawi', 'Hadith arranged by topic for character and daily practice.', 'https://sunnah.com/riyadussalihin'], ['Forty Hadith', 'Imam an-Nawawi', 'Core hadith on which much of the religion turns.', 'https://sunnah.com/nawawi40']],
 Worship:[['Fortress of the Muslim (Hisn al-Muslim)', 'Sa\u2019id ibn Wahf al-Qahtani', 'Duas and dhikr from the Quran and Sunnah for daily life.']],
 Aqidah:[['Al-Aqidah at-Tahawiyyah', 'Imam Abu Ja\u2019far at-Tahawi', 'A short classic statement of Sunni belief.']],
 Quran:[['The Clear Quran', 'Dr. Mustafa Khattab', 'A modern English translation of the meanings, used on quran.com.', 'https://quran.com'], ['Tafsir Ibn Kathir', 'Imam Ibn Kathir', 'A classic commentary that explains verses with other verses and hadith.']]
};
var IBTAB = 'Sirah';
function ibCard() {
 const el = $('#ibCard'); if (!el) return;
 el.innerHTML = `<div class="ch"><h2>Books to learn from</h2><span>Where the quiz answers come from</span></div><div class="topics sm">${Object.keys(IBOOKS).map(k => `<button type="button" data-x="ibTab" data-t="${esc(k)}" class="${k === IBTAB ? 'on' : ''}">${esc(k)}</button>`).join('')}</div>
 <div class="iblist">${IBOOKS[IBTAB].map(b => `<div class="ib" style="--h:${hue(b[0])}"><i>${esc(initials(b[0]))}</i><div><b>${esc(b[0])}</b><small>${esc(b[1])}</small><p>${esc(b[2])}</p><div class="row">${b[3] ? `<a class="btn sm" href="${esc(b[3])}" target="_blank" rel="noopener">${icon('ext')} Read online</a>` : ''}<button type="button" class="btn sm" data-x="ibFind" data-q="${esc(b[0].replace(/\s*\(.*\)/, ''))}">Find in Library</button></div></div></div>`).join('')}</div>`;
}
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=ibTab],[data-x=ibFind]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'ibTab') { IBTAB = b.dataset.t; ibCard(); return; }
 location.hash = '#library'; setTimeout(() => { const f = $('#libFind'); if (f) f.hidden = false; const q = $('#libQ'); if (q) { q.value = b.dataset.q; try { libSearch(b.dataset.q); } catch (er) {} } }, 250);
}, true);
var _ld52 = loadDeen; loadDeen = function () { const r = _ld52.apply(this, arguments); try { iqCard(); ibCard(); } catch (e) { console.error('iq', e); } return r; };
/* Today: the two daily quizzes count toward today's progress */
function quizDoneToday() { const D = S.days[todayKey()] || {}, h = (D.quiz || []).filter(v => v != null).length >= QN, i = (D.iq || []).filter(v => v != null).length >= IQN; return [h, i]; }
var _rt52 = renderToday;
renderToday = function () {
 const r = _rt52.apply(this, arguments);
 try {
  if (sel === todayKey()) { const D = day(sel), q = quizDoneToday(), all = D.tasks.length + 2, dn = D.tasks.filter(t => t.done).length + q.filter(Boolean).length; $('#tcount').textContent = dn + ' of ' + all + ' done'; $('#tcount').title = 'Includes the daily health quiz and the Islamic quiz'; $('#tprog').style.width = (dn / all * 100) + '%'; }
  contCard($('#tdCont'), true);
 } catch (e) { console.error('today52', e); }
 return r;
};
/* Level: everything you do counts */
var _dx52 = dayXP;
dayXP = function (D) {
 let x = _dx52(D); if (!D) return x;
 x += (D.quiz || []).filter(v => v != null).length;
 x += (D.iq || []).filter(v => v === 1).length * 5 + (D.iq || []).filter(v => v != null).length;
 x += Math.min(5, (D.spend || []).length);
 const k = dKey38(D);
 if (k) {
  const rl = (S.settings.readLog || {})[k]; if (rl) x += Math.min(40, Math.floor((+rl.p || 0) / 5) * 2 + Math.floor((+rl.m || 0) / 15) * 2);
  mssL().forEach(m => (m.log || []).forEach(l => { if (l.d === k) x += 5 + Math.min(10, Math.floor((+l.w || 0) / 100)); }));
  (S.settings.research || []).forEach(r => { if (r.doneOn === k) x += 10; });
 }
 return x;
};
/* Continue where you left off */
function contItems() {
 const out = [], tk = todayKey();
 const bk = shelfL().filter(b => b.st === 'reading').sort((a, b) => (b.last || 0) - (a.last || 0))[0];
 if (bk) out.push({k:'book', c:'#d4a24a', ic:'book', lab:'Continue reading', t:bk.t, sub:bk.pg && bk.pages ? 'Page ' + bk.pg + ' of ' + bk.pages : bk.pct ? bk.pct + '% read' : (bk.a || 'Pick up where you stopped'), pct:bk.pct || 0, act:`data-x="bkGo" data-id="${bk.id}"`});
 const ms = mssL().filter(m => MSTAGES.indexOf(m.stage) < 5).sort((a, b) => ((b.log || []).slice(-1)[0] || {d:''}).d.localeCompare(((a.log || []).slice(-1)[0] || {d:''}).d) || (a.due || '9').localeCompare(b.due || '9'))[0];
 if (ms) out.push({k:'ms', c:'#7a5af0', ic:'edit', lab:'Continue writing', t:ms.title, sub:ms.next ? 'Next: ' + ms.next : (ms.stage || 'Idea') + (ms.due ? ', due ' + niceDay(ms.due) : ''), pct:mPct(ms), act:`data-x="contGo" data-t="m" data-id="${ms.id}"`});
 const cs = coursesL(), todayIt = [], soon = [];
 cs.forEach(c => (c.items || []).forEach(i => { if (i.done || !i.due) return; if (i.due === tk) todayIt.push([c, i]); else if (i.due > tk && i.due <= addDays(tk, 7)) soon.push([c, i]); }));
 const meets = cs.filter(c => parseMeetDays(c.meets || '').includes(new Date().getDay()));
 todayIt.length = 0; if (meets.length) { const [c, i] = [meets[0], null]; out.push({k:'class', c:'#1fb5a8', ic:'cap', lab:'Classes today', t:i ? (c.code ? c.code + ': ' : '') + i.t : (c.code || c.title) + (c.meets ? ' \u00b7 ' + c.meets : ''), sub:[todayIt.length > 1 ? todayIt.length + ' things due today' : i ? ity(i.type)[1] + (i.time ? ' at ' + fmtT(toMin(i.time)) : '') : 'Class meets today', meets.length > 1 ? meets.length + ' classes meet today' : ''].filter(Boolean).join(' \u00b7 '), act:`data-x="contGo" data-t="c" data-id="${c.id}"`}); }
 return out;
}
function contCard(el, compact) {
 if (!el) return; const L = contItems();
 if (compact && sel !== todayKey()) { el.hidden = true; return; }
 el.hidden = !L.length && compact;
 const svgs = {book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/>', edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>', cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>', flag:'<path d="M5 21V4h11l-2 4 2 4H5"/>'};
 el.innerHTML = `<div class="ch"><h2>Continue</h2><span>Pick up where you left off</span></div>${L.length ? `<div class="contl">${L.map(x => `<button type="button" class="cont" ${x.act} style="--c:${x.c}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${svgs[x.ic]}</svg></i><span class="ct"><small>${esc(x.lab)}</small><b>${esc(x.t)}</b><em>${esc(x.sub || '')}</em>${x.pct != null ? `<u><s style="width:${Math.max(3, Math.min(100, x.pct))}%"></s></u>` : ''}</span><span class="cgo" aria-hidden="true">\u203a</span></button>`).join('')}</div>` : '<p class="empty">Start a book, a manuscript or a course and it will show here.</p>'}`;
}
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=contGo],[data-x=contRes]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'contRes') { location.hash = '#today'; setTimeout(() => { const r = $('#rlist'); if (r) r.scrollIntoView({block:'center', behavior:'smooth'}); }, 200); return; }
 const go = () => { if (b.dataset.t === 'm') { STU.tab = 'mss'; STU.open = 'm:' + b.dataset.id; } else { STU.tab = 'courses'; STU.open = 'c:' + b.dataset.id; STU.ctab = 'schedule'; } renderStudies(); scrollTo({top:0}); };
 if (page !== 'studies') { location.hash = '#studies'; setTimeout(go, 150); } else go();
}, true);
var _rs52 = renderStudies;
renderStudies = function () { const r = _rs52.apply(this, arguments); try { contCard($('#stCont'), false); typingCard(); } catch (e) { console.error('studies52', e); } return r; };
/* Community: groups and people on one page */
var _rc52 = renderCircles;
renderCircles = function () { const r = _rc52.apply(this, arguments); try { const g = CIRC.list.filter(c => !c.dm).length; $('#grpCount').textContent = fuser && g ? g + ' group' + (g === 1 ? '' : 's') : ''; } catch (e) {} return r; };
var _rp52 = renderPeople;
renderPeople = function () { const r = _rp52.apply(this, arguments); try { const n = peopleL().length; $('#pplCount').textContent = n ? n + ' ' + (n === 1 ? 'person' : 'people') : ''; } catch (e) {} return r; };
addEventListener('hashchange', () => { if (location.hash === '#people') { history.replaceState(null, '', location.pathname + location.search + '#circles'); route(); setTimeout(() => { try { renderPeople(); const s = $('#pplSec'); if (s) s.scrollIntoView({block:'start', behavior:'smooth'}); } catch (e) {} }, 120); } else if (location.hash === '#circles') setTimeout(() => { try { renderPeople(); } catch (e) {} }, 60); });
if (location.hash === '#people') { history.replaceState(null, '', location.pathname + location.search + '#circles'); setTimeout(() => { route(); renderPeople(); }, 0); }
var _na52 = newAll; newAll = function () { const r = _na52.apply(this, arguments); try { if (page === 'circles') renderPeople(); if (page === 'studies') contCard($('#stCont'), false); } catch (e) {} return r; };
/* ---------- Course reader: keep table rows, and let the app (not the AI) turn written dates into real dates ---------- */
fileText = async function (f) {
 const n = f.name.toLowerCase();
 if (/\.pdf$/.test(n) || f.type === 'application/pdf') {
  const lib = await needPDF(); const doc = await lib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise; let t = '';
  for (let p = 1; p <= Math.min(doc.numPages, 60); p++) {
   const pg = await doc.getPage(p), tc = await pg.getTextContent();
   const it = tc.items.filter(x => x.str && x.str.trim()).map(x => ({s:x.str, x:x.transform[4], y:x.transform[5], w:x.width || 0, h:Math.abs(x.transform[3]) || 10}));
   it.sort((a, b) => b.y - a.y || a.x - b.x);
   const lines = []; it.forEach(x => { const L = lines[lines.length - 1]; if (L && Math.abs(L.y - x.y) <= Math.max(2.5, x.h * 0.35)) L.a.push(x); else lines.push({y:x.y, a:[x]}); });
   lines.forEach(L => { L.a.sort((a, b) => a.x - b.x); let s = '', end = null; L.a.forEach(x => { if (end != null) { const gap = x.x - end; s += gap > Math.max(12, x.h * 1.2) ? ' | ' : gap > 1 ? ' ' : ''; } s += x.s; end = x.x + x.w; }); t += s.trim() + '\n'; });
   t += '\n';
  }
  try { doc.destroy(); } catch (e) {} return t;
 }
 if (/\.docx$/.test(n)) {
  if (!window.mammoth) await loadScript('https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js');
  const r = await window.mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});
  const d = document.createElement('div'); d.innerHTML = r.value || '';
  d.querySelectorAll('tr').forEach(tr => { tr.textContent = [...tr.children].map(td => td.textContent.trim()).join(' | ') + '\n'; });
  d.querySelectorAll('p,li,h1,h2,h3,h4').forEach(p => p.append('\n'));
  return d.textContent;
 }
 return await f.text();
};
const WD52 = {sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6};
function parseMeetDays(s) {
 s = String(s || ''); const out = new Set(), T = {m:1, mo:1, mon:1, t:2, tu:2, tue:2, tues:2, w:3, we:3, wed:3, r:4, th:4, thu:4, thur:4, thurs:4, f:5, fr:5, fri:5, sa:6, sat:6, su:0, sun:0, u:0};
 s.replace(/\d{1,2}(:\d\d)?\s*(am|pm)?/gi, ' ').split(/[\s\/,&+\-]+|\band\b/i).forEach(tok => {
  const w = tok.toLowerCase().replace(/days?$|s$/, '').replace(/[^a-z]/g, ''); if (!w) return;
  if (T[w] != null && (w.length > 1 || /^[MTWRF]$/.test(tok))) { out.add(T[w]); return; }
  const full = w.slice(0, 3); if (w.length >= 3 && WD52[full] != null) { out.add(WD52[full]); return; }
  if (/^(M|T|W|R|F|Th|Tu|Sa|Su){2,5}$/.test(tok)) { let k = 0; while (k < tok.length) { const two = tok.slice(k, k + 2); if (['Th', 'Tu', 'Sa', 'Su'].includes(two)) { out.add(T[two.toLowerCase()]); k += 2; } else { out.add(T[tok[k].toLowerCase()]); k++; } } }
 });
 return [...out].sort();
}
const MON52 = {jan:0, feb:1, mar:2, apr:3, may:4, jun:5, jul:6, aug:7, sep:8, sept:8, oct:9, nov:10, dec:11};
function parseDateText(txt, ctx) {
 txt = String(txt || '').toLowerCase(); if (!txt) return '';
 let m = txt.match(/\b(20\d\d)-(\d\d)-(\d\d)\b/); if (m) return m[0];
 let mo = null, d = null, y = null;
 m = txt.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(20\d\d))?/);
 if (m) { mo = MON52[m[1]]; d = +m[2]; y = m[3] ? +m[3] : null; }
 if (mo == null) { m = txt.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?(?:,?\s*(20\d\d))?/); if (m) { d = +m[1]; mo = MON52[m[2]]; y = m[3] ? +m[3] : null; } }
 if (mo == null) { m = txt.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/); if (m && +m[1] <= 12) { mo = +m[1] - 1; d = +m[2]; y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : null; } }
 if (mo == null || !d || d > 31) return '';
 const ref = ctx.start ? fromKey(ctx.start) : fromKey(todayKey());
 if (!y) { let best = null; [ref.getFullYear() - 1, ref.getFullYear(), ref.getFullYear() + 1].forEach(yy => { const c = new Date(yy, mo, d), diff = Math.abs(c - ref - 60 * 864e5); if (!best || diff < best[1]) best = [yy, diff]; }); y = best[0]; }
 const dt = new Date(y, mo, d); return dt.getMonth() === mo ? key(dt) : '';
}
function weekStartOf(ctx, n) { if (!ctx.start) return null; const s = fromKey(ctx.start), mon = new Date(s); mon.setDate(s.getDate() - ((s.getDay() + 6) % 7)); mon.setDate(mon.getDate() + (n - 1) * 7); return mon; }
function resolveItemDates(items, ctx) {
 let est = 0, off = 0;
 const lo = ctx.start ? addDays(ctx.start, -21) : null, hi = ctx.start ? addDays(ctx.start, 200) : null;
 items.forEach(i => {
  const txt = i.dt || '', fromTxt = parseDateText(txt, ctx);
  let due = fromTxt, how = fromTxt ? 'text' : '';
  if (!due && i.week && ctx.start) {
   const mon = weekStartOf(ctx, i.week), wdTxt = ((i.wday || '') + ' ' + txt).toLowerCase().match(/\b(sun|mon|tue|wed|thu|fri|sat)/);
   let wd = wdTxt ? WD52[wdTxt[1]] : null; if (wd == null && ctx.meet.length) wd = ctx.meet[0];
   if (mon && wd != null) { const d = new Date(mon); d.setDate(mon.getDate() + ((wd + 6) % 7)); due = key(d); how = wdTxt ? 'week' : 'guess'; }
  }
  if (!due && i.due) { due = i.due; how = 'ai'; }
  if (due && lo && (due < lo || due > hi)) { i.chk = true; off++; }
  if (how === 'guess' || how === 'ai') { i.chk = true; est++; }
  i.due = due || '';
 });
 return {est, off};
}
AI_COURSE_SYS = 'You read a university course syllabus or schedule and list what is in it as json for a student planner. Return only one json object, no prose. Rules: Use the exact names and titles from the text. List every class session topic, reading, assignment, quiz, exam, presentation and project that the text names, each once. For every item copy the date or timing exactly as written in the syllabus into "date_text" (for example "Tue, Jan 27", "1/27", "Week 3", "Week 9 Thursday", "Finals week"); give "week" as a number and "weekday" when the text says them. Do not convert or calculate dates yourself, the app does that; leave "due" empty unless the text gives a full date with year. Tables are written with " | " between cells: read each row as one line of the schedule, and use the column headings to know which cell is the date. Never invent items, dates or weights that are not in the text.';
AI_COURSE_SCHEMA = '{"course":{"code":"","title":"","instructor":"","meets":"","room":"","link":"","first_day":""},"weeks":[{"n":1,"date_text":"","topic":""}],"items":[{"title":"","type":"class|reading|assignment|quiz|exam|presentation|project|activity|other","date_text":"","week":1,"weekday":"","due":"","time":"HH:MM","weight":10,"notes":""}]}';
aiBuild = async function (f) {
 if (STU.busy) return;
 const out = $('#stAiOut'), say = (h, cls) => { if (out) out.innerHTML = `<p class="${cls || 'loading'}">${h}</p>`; };
 const apiKey = await aiKey();
 if (!apiKey) { say('Add your free Groq key in Settings, AI assistant, first. The assistant uses it to read the syllabus.', 'err'); return; }
 STU.busy = true; $('#stAiGo').disabled = true;
 const done = () => { STU.busy = false; const g = $('#stAiGo'); if (g) g.disabled = false; };
 try {
  let text = String(f.elements.txt.value || '');
  const files = [...(($('#stFiles') || {}).files || [])];
  for (const fl of files) { say('Reading ' + esc(fl.name)); try { text += '\n\n' + await fileText(fl); } catch (e) { say('Could not read ' + esc(fl.name) + '. Try a PDF with selectable text, a Word file, or paste the text.', 'err'); done(); return; } }
  text = text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n\s*\n+/g, '\n\n').trim();
  if (text.length < 80) { say(files.length ? 'This file has almost no readable text. It may be a scanned image: paste the text instead.' : 'Add the syllabus first: choose a file or paste the text.', 'err'); done(); return; }
  const sem = f.elements.sem.value.trim() || curSem(); let start = f.elements.start.value;
  if (start) { S.settings.semStart = start; touch('settings'); }
  const ctx = {start:start || S.settings.semStart || '', meet:[]};
  const cal = ctx.start ? Array.from({length:16}, (_, k) => { const m = weekStartOf(ctx, k + 1); return 'Week ' + (k + 1) + ' starts Monday ' + key(m); }).join('; ') : '';
  const head = text.slice(0, 1500), parts = splitText(text.slice(0, 80000), 12000), res = {course:{}, weeks:[], items:[]};
  for (let k = 0; k < parts.length; k++) {
   say(parts.length > 1 ? `The assistant is reading part ${k + 1} of ${parts.length}` : 'The assistant is reading the syllabus');
   const o = await aiJSON(AI_COURSE_SYS, `Semester: ${sem}. First day of classes: ${ctx.start || 'not given'}.${cal ? ' Calendar for reference: ' + cal + '.' : ''}\nReturn json in exactly this shape: ${AI_COURSE_SCHEMA}\n${k ? 'COURSE HEADER (context only, do not list items from it):\n' + head + '\n\nThis is part ' + (k + 1) + ' of the same syllabus; list only what this part contains.\n' : ''}SYLLABUS TEXT:\n${parts[k]}`, apiKey);
   const co = o.course || {}; Object.keys(co).forEach(x => { if (co[x] && !res.course[x]) res.course[x] = String(co[x]).slice(0, 160); });
   (Array.isArray(o.weeks) ? o.weeks : []).forEach(w => { const n = parseInt(w.n, 10); if (!isNaN(n) && !res.weeks.some(x => x.n === n)) res.weeks.push({n, dt:String(w.date_text || w.start || ''), topic:String(w.topic || '').slice(0, 240)}); });
   (Array.isArray(o.items) ? o.items : []).forEach(i => { const t = String(i.title || '').trim().slice(0, 200); if (!t) return; res.items.push({id:uid(), t, type:ITYPES.some(y => y[0] === i.type) ? i.type : 'other', dt:String(i.date_text || '').slice(0, 80), wday:String(i.weekday || ''), due:/^\d{4}-\d\d-\d\d$/.test(i.due || '') ? i.due : '', time:/^\d\d:\d\d$/.test(i.time || '') ? i.time : '', week:i.week != null && !isNaN(parseInt(i.week, 10)) ? parseInt(i.week, 10) : null, weight:i.weight != null && !isNaN(parseFloat(i.weight)) ? parseFloat(i.weight) : null, notes:String(i.notes || '').slice(0, 300), done:false}); });
  }
  if (!ctx.start) { const fd = parseDateText(res.course.first_day, {start:''}); if (fd) { ctx.start = fd; } }
  ctx.meet = parseMeetDays(res.course.meets);
  res.weeks.forEach(w => { w.start = parseDateText(w.dt, ctx) || (ctx.start ? key(weekStartOf(ctx, w.n)) : ''); delete w.dt; });
  const chk = resolveItemDates(res.items, ctx);
  const seen = new Set(); res.items = res.items.filter(i => { const k2 = i.t.toLowerCase() + '|' + i.due; if (seen.has(k2)) return false; seen.add(k2); return true; });
  res.items.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || (a.time || '').localeCompare(b.time || ''));
  res.items.forEach(i => { if (i.dt && !i.notes) i.notes = 'Syllabus says: ' + i.dt; delete i.dt; delete i.wday; });
  STU.draft = {...res, sem, cid:f.dataset.c};
  const gr = res.items.filter(i => GRADED.includes(i.type)), nodate = res.items.filter(i => !i.due).length, nchk = res.items.filter(i => i.chk).length;
  out.innerHTML = `<div class="aiprev"><b>${esc(res.course.code || '')} ${esc(res.course.title || 'Course')}</b><span>${esc([res.course.instructor, res.course.meets].filter(Boolean).join(' \u00b7 '))}</span><div class="ststats"><div><b>${res.weeks.length}</b><span>weeks</span></div><div><b>${res.items.length}</b><span>items</span></div><div><b>${gr.length}</b><span>graded</span></div></div>${!ctx.start ? '<p class="note" style="margin:0">Add the first day of classes above so weeks can be turned into dates, then read it again.</p>' : ''}${nchk ? `<p class="note" style="margin:0">${nchk} date${nchk > 1 ? 's were' : ' was'} worked out from a week number or look outside the semester. They are marked "check".</p>` : ''}${nodate ? `<p class="note" style="margin:0">${nodate} item${nodate > 1 ? 's have' : ' has'} no date in the syllabus.</p>` : ''}<div class="aiitems">${res.items.slice(0, 60).map(i => `<div class="${i.chk ? 'chk' : ''}"><em class="ity" style="--h:${ity(i.type)[2]}">${ity(i.type)[1]}</em><span>${esc(clip(i.t, 70))}</span><small>${esc(i.due ? niceDay(i.due) : 'no date')}${i.weight ? ' \u00b7 ' + i.weight + '%' : ''}${i.chk ? ' \u00b7 check' : ''}</small></div>`).join('')}${res.items.length > 60 ? `<small>and ${res.items.length - 60} more</small>` : ''}</div><div class="row" style="gap:8px;margin-top:10px"><button type="button" class="btn p" data-x="stAiSave">Save course</button></div></div>`;
  setTimeout(() => { const pv = out.querySelector('.aiprev'); if (pv) pv.scrollIntoView({block:'start', behavior:'smooth'}); }, 50);
 } catch (e) {
  console.error(e); const s = e.status; say(s === 401 ? 'Groq did not accept the key. Check it in Settings, AI assistant.' : s === 429 ? 'The free Groq limit is used up for now. Wait a minute and try again.' : s === 413 ? 'The syllabus was too long for one request. Paste only the schedule and assignments part.' : 'The assistant could not read this syllabus right now. Try again, or paste just the schedule.', 'err');
 }
 done();
};

/* ===================== v53: Studies tiles, application tracker ===================== */
const RSTEPS = {
 application:['Read the call and check eligibility', 'Update CV', 'Write the personal statement or essay', 'Ask for recommendation letters', 'Letters received', 'Gather transcripts and documents', 'Proofread everything', 'Submit the application', 'Save the confirmation email'],
 abstract:['Read the abstract guidelines', 'Draft the abstract', 'Share with co-authors', 'Check word count and format', 'Submit the abstract', 'Prepare the poster or talk', 'Register and plan travel'],
 article:['Choose the journal and read the author guidelines', 'Finish the draft', 'Co-author review', 'Format references and figures', 'Write the cover letter', 'Submit the manuscript', 'Respond to reviewers'],
 grant:['Read the funding announcement', 'Confirm eligibility', 'Write the specific aims', 'Draft the research plan', 'Prepare the budget', 'Biosketch and letters of support', 'Internal approval (PAF)', 'Submit the proposal'],
 other:['Plan the steps', 'Do the work', 'Submit']
};
const RSTAGE6 = [['Idea', 'Idea'], ['Drafting', 'Drafting'], ['Ready to submit', 'Ready'], ['Submitted', 'Submitted'], ['Under review', 'In review'], ['Revise and resubmit', 'Revise'], ['Accepted', 'Accepted'], ['Declined', 'Declined']];
const rType = r => RTYPES.find(x => x[0] === r.type) || RTYPES[4];
function rSteps(r) { if (!Array.isArray(r.steps)) r.steps = (RSTEPS[r.type] || RSTEPS.other).map(t => ({id:uid(), t, done:false, on:''})); return r.steps; }
const rDays53 = r => r.due ? Math.round((fromKey(r.due) - fromKey(todayKey())) / 864e5) : null;
const rPct = r => { const s = Array.isArray(r.steps) ? r.steps : []; if (rStage(r.status) === 'done' || rStage(r.status) === 'wait') return s.length ? Math.max(Math.round(100 * s.filter(x => x.done).length / s.length), rStage(r.status) === 'done' ? 100 : 80) : (rStage(r.status) === 'done' ? 100 : 80); return s.length ? Math.round(100 * s.filter(x => x.done).length / s.length) : Math.round(100 * Math.max(0, RSTAT.indexOf(r.status)) / 6); };
function rLog(r, t) { (r.log || (r.log = [])).push({d:todayKey(), t:String(t).slice(0, 200)}); }
function studyTiles() {
 const el = $('#stSeg'); if (!el) return;
 const cs = coursesL().filter(c => c.sem === curSem()), ms = mssL(), R = S.settings.research || [];
 const wk = studyDue(7).filter(x => x.i.due >= todayKey()).length, act = R.filter(r => ['work', 'wait'].includes(rStage(r.status)));
 const nx = act.filter(r => rStage(r.status) === 'work' && r.due && rDays53(r) >= 0).sort((a, b) => a.due.localeCompare(b.due))[0];
 const tl = [
  ['courses', 'Courses', cs.length, cs.length ? (wk ? wk + ' due this week' : 'Nothing due this week') : 'Add your classes', '#1fb5a8', '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'],
  ['mss', 'Manuscripts', ms.length, ms.filter(m => MSTAGES.indexOf(m.stage) < 5).length + ' in progress', '#7a5af0', '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'],
  ['apps', 'Applications', R.length, nx ? 'Next: ' + clip(nx.title, 22) + ' in ' + rDays53(nx) + 'd' : act.length + ' active', '#e0663a', '<path d="M5 21V4h11l-2 4 2 4H5"/>']
 ];
 el.innerHTML = tl.map(t => `<button type="button" role="tab" aria-selected="${STU.tab === t[0]}" data-x="stTab" data-t="${t[0]}" class="sttile ${STU.tab === t[0] ? 'on' : ''}" style="--c:${t[4]}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${t[5]}</svg></i><span><b>${t[1]}</b><em>${esc(t[3])}</em></span><strong>${t[2]}</strong></button>`).join('');
}
var _rs53 = renderStudies;
renderStudies = function () {
 if (!V28 || !$('#stBody')) return;
 const isApp = (STU.open || '').startsWith('r:') || (STU.tab === 'apps' && !STU.open);
 let r;
 if (isApp) { const hold = STU.tab; STU.tab = 'courses'; const op = STU.open; STU.open = ''; try { _rs53.apply(this, arguments); } catch (e) {} STU.tab = hold; STU.open = op; if (op.startsWith('r:')) { const it = (S.settings.research || []).find(x => x.id === op.slice(2)); if (it) appView(it); else { STU.open = ''; appsView(); } } else appsView(); }
 else r = _rs53.apply(this, arguments);
 try { studyTiles(); typingCard(); } catch (e) { console.error('tiles', e); }
 return r;
};
var APF = 'active';
function appsView() {
 const R = S.settings.research || [], tk = todayKey();
 const cnt = st => R.filter(r => r.status === st).length;
 const groups = {active:R.filter(r => rStage(r.status) === 'work'), waiting:R.filter(r => rStage(r.status) === 'wait'), done:R.filter(r => ['done', 'out'].includes(rStage(r.status))), all:R};
 const L = [...(groups[APF] || R)].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
 const thisWeek = R.filter(r => rStage(r.status) === 'work' && r.due && rDays53(r) >= 0 && rDays53(r) <= 7);
 const card = r => { const t = rType(r), d = rDays53(r), stg = rStage(r.status), p = rPct(r), st = Array.isArray(r.steps) ? r.steps : [], nxt = st.find(x => !x.done);
  const due = stg === 'work' && d != null ? (d < 0 ? `<span class="apdue over">${-d}d overdue</span>` : `<span class="apdue ${d <= 7 ? 'soon' : ''}">${d === 0 ? 'Due today' : d + ' day' + (d === 1 ? '' : 's') + ' left'}</span>`) : r.due ? `<span class="apdue na">${esc(niceDay(r.due))}</span>` : '';
  return `<button type="button" class="apcard st-${stg}" data-x="appOpen" data-id="${r.id}" style="--c:${t[2]}"><span class="aptop"><em class="apty">${esc(t[1])}</em>${due}</span><b>${esc(r.title)}</b><small>${esc(r.venue || '')}</small><span class="apst"><i class="s-${stg}">${esc(r.status)}</i><span>${st.length ? st.filter(x => x.done).length + ' of ' + st.length + ' steps' : ''}</span></span><u><s style="width:${p}%"></s></u>${nxt && stg === 'work' ? `<span class="apnext">Next: ${esc(nxt.t)}</span>` : ''}</button>`; };
 $('#stBody').innerHTML = `<div class="aphead"><div class="apstrip">${RSTAGE6.slice(0, 7).map(s => `<span class="${cnt(s[0]) ? 'has' : ''}"><b>${cnt(s[0])}</b><small>${s[1]}</small></span>`).join('<i aria-hidden="true"></i>')}</div><button class="btn p" data-x="appNew">${icon('plus')} New</button></div>
 ${thisWeek.length ? `<div class="apweek">${icon('clock')}<span><b>${thisWeek.length} due in the next 7 days:</b> ${thisWeek.map(r => esc(clip(r.title, 30))).join(', ')}</span></div>` : ''}
 <div class="topics">${[['active', 'Working on', groups.active.length], ['waiting', 'Waiting to hear', groups.waiting.length], ['done', 'Decided', groups.done.length], ['all', 'All', R.length]].map(f => `<button data-x="appFil" data-f="${f[0]}" class="${APF === f[0] ? 'on' : ''}">${f[1]} <span class="cnt">${f[2]}</span></button>`).join('')}</div>
 ${L.length ? `<div class="apgrid">${L.map(card).join('')}</div>` : `<p class="empty">${R.length ? 'Nothing here.' : 'Add scholarships, fellowships, abstracts, articles and grants. Each one gets a checklist, key dates, documents and a log of what you have done.'}</p>`}`;
}
function appView(r) {
 const t = rType(r), d = rDays53(r), stg = rStage(r.status), st = rSteps(r), p = rPct(r), si = Math.max(0, RSTAT.indexOf(r.status));
 const done = st.filter(x => x.done), todo = st.filter(x => !x.done), log = [...(r.log || [])].reverse(), docs = r.docs || [];
 const C = 2 * Math.PI * 34;
 $('#stBody').innerHTML = `<button class="linkb stback" data-x="appBack">${icon('left')} All applications</button>
 <div class="aphero" style="--c:${t[2]}"><div><em>${esc(t[1])}${r.venue ? ' \u00b7 ' + esc(r.venue) : ''}</em><b>${esc(r.title)}</b><span>${r.due ? (stg === 'work' && d != null ? (d < 0 ? 'Deadline passed ' + -d + ' days ago' : d === 0 ? 'Due today' : d + ' days left, due ' + niceDay(r.due)) : 'Deadline ' + niceDay(r.due)) : 'No deadline set'}</span><div class="row">${r.link ? `<a class="btn sm" href="${esc(httpsOnly(r.link))}" target="_blank" rel="noopener">${icon('ext')} Open the call</a>` : ''}<button class="btn sm" data-x="appEdit" data-id="${r.id}">Edit details</button></div></div><svg viewBox="0 0 80 80" class="apring" aria-label="${p}% done"><circle cx="40" cy="40" r="34" class="tr"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="${(p / 100 * C).toFixed(1)} ${C.toFixed(1)}"/><text x="40" y="46" text-anchor="middle">${p}%</text></svg></div>
 <section class="card"><div class="ch"><h2>Stage</h2><span>Tap to move</span></div><div class="stagel apstages">${RSTAGE6.map((s, k) => `<button data-x="appStage" data-id="${r.id}" data-s="${esc(s[0])}" class="${k < si ? 'past' : k === si ? 'on' : ''}"><i>${k < si ? icon('check') : k + 1}</i><span>${esc(s[1])}</span></button>`).join('')}</div></section>
 <div class="apcols">
 <section class="card"><div class="ch"><h2>What I need to do</h2><span>${todo.length} left</span></div>${todo.length ? todo.map(x => `<div class="apstep"><button class="apchk" data-x="appStep" data-id="${r.id}" data-s="${x.id}" aria-label="Mark done: ${esc(x.t)}"></button><span>${esc(x.t)}</span><button class="ic xs" data-x="appStepDel" data-id="${r.id}" data-s="${x.id}" aria-label="Remove step">&times;</button></div>`).join('') : '<p class="empty">All steps done.</p>'}
  <form class="apadd" data-x2="appStepAdd" data-id="${r.id}"><input name="t" placeholder="Add a step, e.g. Email Dr. Jiang for a letter" maxlength="120" aria-label="New step"><button class="btn sm p">Add</button></form>
  <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="btn sm" data-x="appBlock" data-id="${r.id}">${icon('clock')} Plan an hour on it today</button></div></section>
 <section class="card"><div class="ch"><h2>What I have done</h2><span>${done.length} done</span></div>${done.length ? done.map(x => `<div class="apstep apdone"><button class="apchk on" data-x="appStep" data-id="${r.id}" data-s="${x.id}" aria-label="Mark not done: ${esc(x.t)}">${icon('check')}</button><span>${esc(x.t)}</span><small>${x.on ? esc(niceDay(x.on)) : ''}</small></div>`).join('') : '<p class="empty">Ticked steps show here with the date.</p>'}</section>
 </div>
 <div class="apcols">
 <section class="card"><div class="ch"><h2>Documents and links</h2></div>${docs.length ? docs.map((x, k) => `<div class="apdoc">${icon('link')}<a href="${esc(httpsOnly(x.u))}" target="_blank" rel="noopener">${esc(x.t || x.u)}</a><button class="ic xs" data-x="appDocDel" data-id="${r.id}" data-k="${k}" aria-label="Remove link">&times;</button></div>`).join('') : '<p class="empty">Add your CV, statement, letters or the portal link.</p>'}
  <form class="apadd two" data-x2="appDocAdd" data-id="${r.id}"><input name="t" placeholder="Name, e.g. Personal statement" maxlength="60" aria-label="Document name"><input name="u" type="url" placeholder="https://" aria-label="Link" required><button class="btn sm p">Add</button></form></section>
 <section class="card"><div class="ch"><h2>Log</h2><span>Notes and updates</span></div>
  <form class="apadd" data-x2="appNote" data-id="${r.id}"><input name="t" placeholder="What happened? e.g. Letter request sent" maxlength="200" aria-label="New note"><button class="btn sm p">Add</button></form>
  ${log.length ? `<div class="aplog">${log.slice(0, 30).map(x => `<div><i></i><b>${esc(niceDay(x.d))}</b><span>${esc(x.t)}</span></div>`).join('')}</div>` : '<p class="empty">Stage changes and finished steps are logged here automatically.</p>'}
  ${r.notes ? `<p class="note" style="margin-top:10px">${esc(r.notes)}</p>` : ''}</section>
 </div>`;
}
function appSave(r, msg) { touch('settings'); try { renderToday(); } catch (e) {} renderStudies(); if (msg) toast(msg); }
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x^=app]'); if (!b || b.tagName === 'FORM') return;
 const x = b.dataset.x; if (!['appOpen', 'appBack', 'appNew', 'appFil', 'appStage', 'appStep', 'appStepDel', 'appDocDel', 'appEdit', 'appBlock'].includes(x)) return;
 e.preventDefault(); e.stopImmediatePropagation();
 const R = S.settings.research || (S.settings.research = []), r = R.find(y => y.id === b.dataset.id);
 if (x === 'appOpen') { STU.open = 'r:' + b.dataset.id; renderStudies(); scrollTo({top:0}); return; }
 if (x === 'appBack') { STU.open = ''; STU.tab = 'apps'; renderStudies(); return; }
 if (x === 'appFil') { APF = b.dataset.f; renderStudies(); return; }
 if (x === 'appNew' || x === 'appEdit') { location.hash = '#today'; setTimeout(() => { if (r) resForm(r); else resForm(null); const f = $('#rform'); if (f) f.scrollIntoView({block:'center'}); }, 180); toast(r ? 'Edit the details, then Save' : 'Fill in the details, then Save. It will appear here.'); return; }
 if (!r) return;
 if (x === 'appStage') { const old = r.status; r.status = b.dataset.s; if (old !== r.status) { rLog(r, 'Moved from ' + old + ' to ' + r.status); if (r.status === 'Accepted' && !r.doneOn) r.doneOn = todayKey(); if (rStage(r.status) === 'wait') rSteps(r).forEach(s => { if (/submit/i.test(s.t) && !s.done) { s.done = true; s.on = todayKey(); } }); } appSave(r, r.status === 'Accepted' ? 'Congratulations! Marked as accepted.' : 'Stage: ' + r.status); if (r.status === 'Accepted') { try { burstAt(b, 40); } catch (er) {} } return; }
 if (x === 'appStep') { const s = rSteps(r).find(y => y.id === b.dataset.s); if (!s) return; s.done = !s.done; s.on = s.done ? todayKey() : ''; if (s.done) { rLog(r, 'Done: ' + s.t); try { burstAt(b, 18); chime(false); } catch (er) {} buzz(10); } appSave(r); return; }
 if (x === 'appStepDel') { r.steps = rSteps(r).filter(y => y.id !== b.dataset.s); appSave(r); return; }
 if (x === 'appDocDel') { (r.docs || []).splice(+b.dataset.k, 1); appSave(r); return; }
 if (x === 'appBlock') { const tk = todayKey(), nxt = rSteps(r).find(s => !s.done); newTask(tk, (nxt ? nxt.t + ': ' : '') + r.title, {dur:60}); touch('d' + tk); toast('Added an hour to today\u2019s plan', false, tk); return; }
}, true);
document.addEventListener('submit', e => {
 const f = e.target.closest('form[data-x2^=app]'); if (!f) return; e.preventDefault();
 const r = (S.settings.research || []).find(y => y.id === f.dataset.id); if (!r) return;
 const v = n => (f.elements[n] ? f.elements[n].value : '').trim();
 if (f.dataset.x2 === 'appStepAdd') { if (!v('t')) return; rSteps(r).push({id:uid(), t:v('t'), done:false, on:''}); }
 if (f.dataset.x2 === 'appDocAdd') { const u = v('u'); if (!/^https:\/\//.test(u)) { toast('Use a full link that starts with https://'); return; } (r.docs || (r.docs = [])).push({t:v('t') || u.replace(/^https:\/\/(www\.)?/, '').slice(0, 40), u}); }
 if (f.dataset.x2 === 'appNote') { if (!v('t')) return; rLog(r, v('t')); }
 appSave(r);
}, true);
/* Today's pipeline card: link to the full tracker */
var _rtc53 = renderToday;
renderToday = function () { const x = _rtc53.apply(this, arguments); try { const h = $('#researchCard .ch'); if (h && !h.querySelector('[data-x=appGo]')) h.insertAdjacentHTML('beforeend', '<button class="linkb" data-x="appGo">Details</button>'); } catch (e) {} return x; };
window.addEventListener('click', e => { const b = e.target.closest('[data-x=appGo]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); STU.tab = 'apps'; STU.open = ''; location.hash = '#studies'; setTimeout(renderStudies, 120); }, true);
/* ===================== v53: Explore, new since last visit, live opportunities ===================== */
const itemAt = x => x.at || (x.added ? fromKey(x.added).getTime() + 1 : 0);
function itemNew(x) { const pv = FEED.vprev || 0; return pv ? itemAt(x) > pv : x.added === todayKey(); }
var EXV = false;
function exVisit() { if (EXV) return; EXV = true; FEED.vprev = FEED.vseen || 0; exSeen(); }
let exSeenT = 0;
function exSeen() { if (!EXV || page !== 'explore') return; FEED.vseen = Date.now(); clearTimeout(exSeenT); exSeenT = setTimeout(feedSave, 800); }
setInterval(exSeen, 30000); addEventListener('pagehide', () => { exSeen(); try { feedSave(); } catch (e) {} });
const _fm53 = feedMerge;
feedMerge = function (k, items) { const now = Date.now(); return _fm53(k, items.map(x => ({...x, at:now}))); };
function feedRows(v, n, row) {
 const shown = v.slice(0, n), nn = shown.filter(itemNew).length;
 let h = ''; if (nn) h += `<div class="fdiv nw"><span>New since your last visit</span><b>${nn}</b></div>`;
 shown.forEach((p, i) => { if (nn && i === nn) h += '<div class="fdiv"><span>Earlier</span></div>'; h += row(p); });
 return h;
}
const sortNewFirst = v => [...v].sort((a, b) => (itemNew(b) - itemNew(a)) || (itemAt(b) - itemAt(a)));
renderPapers = function (msg) {
 const v0 = PAP[ptopic]; $('#pstamp').textContent = feedStamp(ptopic);
 if (!v0 || (!v0.length && feedBusy[ptopic])) { $('#papers').innerHTML = '<p class="loading">Loading</p>'; return; }
 const v = sortNewFirst(v0), n = PSHOW[ptopic] || PER();
 $('#papers').innerHTML = (msg ? `<p class="err">${esc(msg)}</p>` : '') + (v.length ? feedRows(v, n, p => paperRow(p)) + (v.length > n ? `<button class="btn sm" data-act="pMore" style="margin-top:8px">Show more (${v.length - n})</button>` : '') : '<p class="empty">Nothing found yet.</p>');
 exBadges();
};
renderSideFeed = function (k, el, empty) {
 const v = sortNewFirst(feedList(k)), n = PSHOW[k] || PER();
 $(el).innerHTML = v.length ? feedRows(v, n, p => paperRow(p)) + (v.length > n ? `<button class="btn sm" data-act="pMore2" data-k="${k}" style="margin-top:8px">Show more (${v.length - n})</button>` : '') : `<p class="empty">${empty || 'Nothing yet.'}</p>`;
 exBadges();
};
/* ---------- live opportunities: searched every day ---------- */
const OPSRC = [['odesk', 'Opportunity Desk', 'https://opportunitydesk.org'], ['ofa', 'Opportunities for Africans', 'https://www.opportunitiesforafricans.com'], ['s4d', 'Scholars4Dev', 'https://www.scholars4dev.com'], ['asa', 'After School Africa', 'https://www.afterschoolafrica.com']];
const OPQ = ['digital health', 'global health', 'public health', 'cancer', 'nursing', 'UNICEF', 'World Health Organization', 'health fellowship', 'youth leadership', 'PhD scholarship', 'health conference', 'health internship'];
const OPTYPES = [['conf', 'Conference', '#3a6df0', /conference|summit|congress|symposium|convention|call for (abstracts|papers|proposals)|forum 20\d\d/i], ['intern', 'Internship', '#0f9d6b', /intern(ship)?s?\b/i], ['fellow', 'Fellowship', '#7a5af0', /fellow(ship)?s?\b|leaders? program|young leaders/i], ['schol', 'Scholarship', '#d4a24a', /scholarship|bursar|funded phd|phd position|studentship|tuition/i], ['fund', 'Funding and awards', '#e0663a', /grant|funding|award|prize|competition|challenge|accelerator|seed fund|notice of funding|\bRFA\b|\bPAR-/i], ['prog', 'Programs and training', '#1fb5a8', /./]];
const OPTAGS = [['Digital health', /digital health|e-?health|m-?health|health tech|informatics|telehealth|\bAI\b|artificial intelligence|data science/i], ['Global health', /global health|public health|world health|\bWHO\b|unicef|epidemi|pandemic|health equity|health emergency/i], ['Oncology', /cancer|oncolog|tumou?r/i], ['Nursing', /nurs(e|ing)|midwi/i], ['Youth and students', /youth|young|emerging leaders|under 35|students?\b/i], ['Africa', /africa|ghana|nigeria|kenya|sub-saharan|developing countr/i], ['PhD and research', /phd|doctoral|postdoc|research/i]];
const OPNEG = /\b(bachelor|undergraduate|high school|mba\b|law degree|llm\b)/i;
const unhtml = s => { const d = document.createElement('div'); d.innerHTML = String(s || ''); return (d.textContent || '').replace(/\s+/g, ' ').trim(); };
function opDeadline(s) {
 s = String(s || ''); const m = s.match(/deadline[^.]{0,40}?(\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]{3,9},?\s+20\d\d|[A-Za-z]{3,9}\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+20\d\d)/i);
 return m ? parseDateText(m[1], {start:todayKey()}) : '';
}
function opClassify(t, ex) {
 const s = t + ' ' + ex, ty = OPTYPES.find(x => x[3].test(t)) || OPTYPES.find(x => x[3].test(ex)) || OPTYPES[5];
 const tags = OPTAGS.filter(g => g[1].test(s)).map(g => g[0]);
 let sc = tags.length * 2 + (/(fully funded|stipend|paid)/i.test(s) ? 1 : 0) + (/international students|all nationalities|developing countries/i.test(s) ? 1 : 0) - (OPNEG.test(t) ? 3 : 0);
 return {type:ty[0], tags, sc};
}
async function opFetchSite(src, q, after) {
 const u = src[2] + '/wp-json/wp/v2/posts?per_page=10&search=' + encodeURIComponent(q) + '&after=' + after + '&_fields=id,date,link,title,excerpt';
 const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 12000);
 try { const r = await fetch(u, {signal:ac.signal}); if (!r.ok) return []; const j = await r.json(); return Array.isArray(j) ? j : []; } catch (e) { return []; } finally { clearTimeout(tm); }
}
async function opFetchNIH() {
 const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 15000);
 try {
  const r = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent('https://grants.nih.gov/grants/guide/newsfeed/fundingopps.xml'), {signal:ac.signal}); if (!r.ok) return [];
  const xml = new DOMParser().parseFromString(await r.text(), 'text/xml');
  return [...xml.querySelectorAll('item')].map(it => ({t:(it.querySelector('title') || {}).textContent || '', url:(it.querySelector('link') || {}).textContent || '', d:(it.querySelector('pubDate') || {}).textContent || '', ex:unhtml((it.querySelector('description') || {}).textContent || '')})).filter(x => /cancer|oncolog|nurs|digital|informatic|global health|health equity|disparit|telehealth|mhealth|minority|immigra/i.test(x.t + ' ' + x.ex) && !/^notice of/i.test(x.t));
 } catch (e) { return []; } finally { clearTimeout(tm); }
}
var OPBUSY = false;
async function opUpdate(force, onStep) {
 if (OPBUSY || (!force && !feedDue('op'))) return 0; OPBUSY = true;
 const after = new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 19), tk = todayKey(), got = new Map();
 try {
  const qs = [...OPQ, ...((S.settings.custom && S.settings.custom.opq) || [])]; let step = 0; const total = qs.length * OPSRC.length + 1;
  for (const q of qs) {
   await Promise.all(OPSRC.map(async src => { const L = await opFetchSite(src, q, after); L.forEach(p => { const id = 'op:' + src[0] + ':' + p.id; if (got.has(id)) return; const t = unhtml(p.title && p.title.rendered), ex = unhtml(p.excerpt && p.excerpt.rendered).replace(/\s*(Read more|Continue reading).*$/i, '').slice(0, 320); if (!t) return; const c = opClassify(t, ex), dl = opDeadline(t + ' ' + ex); if (c.sc < 1 || (dl && dl < tk)) return; got.set(id, {id, t, url:p.link, j:src[1], d:(p.date || '').slice(0, 10), ex, type:c.type, tags:c.tags, sc:c.sc, dl}); }); step++; if (onStep) onStep(step, total); }));
  }
  (await opFetchNIH()).forEach(x => { const id = 'op:nih:' + x.url.replace(/[^A-Za-z0-9-]/g, '').slice(-40); if (got.has(id)) return; const c = opClassify(x.t, x.ex); got.set(id, {id, t:x.t, url:x.url, j:'NIH Guide (eligibility varies)', d:x.d ? key(new Date(x.d)) : '', ex:x.ex.slice(0, 320), type:'fund', tags:c.tags, sc:c.sc + 1, dl:opDeadline(x.ex)}); });
  const n = feedMerge('op', [...got.values()]);
  FEED.lists.op = (FEED.lists.op || []).filter(x => !(x.dl && x.dl < tk) && (x.dl || !x.d || x.d >= addDays(tk, -150))); feedSave();
  return n;
 } finally { OPBUSY = false; }
}
var OPF = {type:'all', tag:'all', sort:'new'};
function opRow(o) {
 const ty = OPTYPES.find(x => x[0] === o.type) || OPTYPES[5], nw = itemNew(o), d = o.dl ? Math.round((fromKey(o.dl) - fromKey(todayKey())) / 864e5) : null, saved = S.settings.list.some(x => x.id === 'p' + o.id);
 const tracked = (S.settings.research || []).some(r => r.link === o.url);
 return `<article class="opc" style="--c:${ty[2]}"><div class="opt"><em>${esc(ty[1])}</em>${nw ? '<span class="bdg nw">New</span>' : ''}${d != null ? `<span class="opdl ${d <= 14 ? 'soon' : ''}">${d === 0 ? 'Closes today' : 'Closes in ' + d + ' day' + (d === 1 ? '' : 's')}</span>` : ''}</div>
 <a class="opti" href="${esc(httpsOnly(o.url))}" target="_blank" rel="noopener">${esc(o.t)}</a>
 ${o.ex ? `<p>${esc(clip(o.ex, 200))}</p>` : ''}
 <div class="optags">${o.tags.slice(0, 4).map(g => `<span>${esc(g)}</span>`).join('')}</div>
 <div class="opf"><small>${esc(o.j)}${o.d ? ' \u00b7 posted ' + esc(niceDay(o.d)) : ''}${o.dl ? ' \u00b7 deadline ' + esc(niceDay(o.dl)) : ''}</small><span class="opb"><button class="ic" data-x="pShare" data-id="${esc(o.id)}" aria-label="Share">${icon('share')}</button><button class="btn sm ${tracked ? '' : 'p'}" data-x="opTrack" data-id="${esc(o.id)}" ${tracked ? 'disabled' : ''}>${tracked ? 'Tracking' : 'Track'}</button></span></div></article>`;
}
function renderOpLive(msg) {
 const el = $('#opLive'); if (!el) return;
 let L = FEED.lists.op || [];
 const cnt = t => L.filter(o => t === 'all' || o.type === t).length;
 $('#opStamp').textContent = OPBUSY ? 'Searching now' : feedStamp('op');
 $('#opTypes').innerHTML = [['all', 'All'], ...OPTYPES.map(t => [t[0], t[1]])].filter(t => t[0] === 'all' || cnt(t[0])).map(t => `<button data-x="opType" data-t="${t[0]}" class="${OPF.type === t[0] ? 'on' : ''}">${esc(t[1])} <span class="cnt">${cnt(t[0])}</span></button>`).join('');
 $('#opTags').innerHTML = [['all', 'Any topic'], ...OPTAGS.map(g => [g[0], g[0]])].map(g => `<button data-x="opTag" data-t="${esc(g[0])}" class="${OPF.tag === g[0] ? 'on' : ''}">${esc(g[1])}</button>`).join('') + `<select id="opSort" aria-label="Sort"><option value="new" ${OPF.sort === 'new' ? 'selected' : ''}>Newest</option><option value="dl" ${OPF.sort === 'dl' ? 'selected' : ''}>Closing soon</option><option value="fit" ${OPF.sort === 'fit' ? 'selected' : ''}>Best match</option></select>`;
 L = L.filter(o => (OPF.type === 'all' || o.type === OPF.type) && (OPF.tag === 'all' || o.tags.includes(OPF.tag)));
 L = OPF.sort === 'dl' ? [...L].sort((a, b) => (a.dl || '9999').localeCompare(b.dl || '9999')) : OPF.sort === 'fit' ? [...L].sort((a, b) => b.sc - a.sc || itemAt(b) - itemAt(a)) : [...L].sort((a, b) => (itemNew(b) - itemNew(a)) || (b.d || '').localeCompare(a.d || ''));
 const n = PSHOW.op || 12;
 el.innerHTML = (msg ? `<p class="err">${esc(msg)}</p>` : '') + (L.length ? (OPF.sort === 'new' ? feedRows(L, n, opRow) : L.slice(0, n).map(opRow).join('')) + (L.length > n ? `<button class="btn sm" data-x="opMore" style="margin-top:10px">Show more (${L.length - n})</button>` : '') : `<p class="empty">${OPBUSY ? 'Searching opportunity sites for you' : 'Nothing found yet. Tap Search now.'}</p>`);
 exBadges();
}
async function loadOpLive(force) {
 renderOpLive();
 try { const n = await opUpdate(force, (a, b) => { const s = $('#opStamp'); if (s) s.textContent = 'Searching ' + Math.round(100 * a / b) + '%'; }); renderOpLive(); if (force) toast(n ? n + ' new opportunit' + (n === 1 ? 'y' : 'ies') + ' found' : 'Up to date: nothing new since the last search'); }
 catch (e) { renderOpLive('Could not search right now. Showing what you have.'); }
}
function exBadges() {
 exSeen(); const seg = $('#seg'); if (!seg) return;
 const rn = (FEED.lists[ptopic] || []).filter(itemNew).length + (FEED.lists.pre || []).filter(itemNew).length, on = (FEED.lists.op || []).filter(itemNew).length + (FEED.lists.calls || []).filter(itemNew).length;
 [['research', rn], ['opps', on]].forEach(([t, n]) => { const b = seg.querySelector(`[data-tab=${t}]`); if (!b) return; let s = b.querySelector('.tnew'); if (!s) { s = document.createElement('span'); s.className = 'tnew'; b.appendChild(s); } s.textContent = n ? n : ''; s.hidden = !n; s.setAttribute('aria-label', n + ' new'); });
}
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=opType],[data-x=opTag],[data-x=opMore],[data-x=opTrack],[data-x=opRefresh]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 const x = b.dataset.x;
 if (x === 'opType') { OPF.type = b.dataset.t; PSHOW.op = 12; renderOpLive(); return; }
 if (x === 'opTag') { OPF.tag = b.dataset.t; PSHOW.op = 12; renderOpLive(); return; }
 if (x === 'opMore') { PSHOW.op = (PSHOW.op || 12) + 12; renderOpLive(); return; }
 if (x === 'opRefresh') { loadOpLive(true); return; }
 if (x === 'opTrack') {
  const o = (FEED.lists.op || []).find(y => y.id === b.dataset.id); if (!o) return;
  const type = o.type === 'conf' ? 'abstract' : o.type === 'fund' ? 'grant' : 'application';
  const r = {id:uid(), type, status:'Idea', title:o.t.slice(0, 160), venue:o.j, link:o.url, due:o.dl || '', notes:o.ex ? clip(o.ex, 280) : ''}; rSteps(r); rLog(r, 'Added from Explore');
  (S.settings.research || (S.settings.research = [])).push(r); touch('settings'); renderOpLive();
  toast('Added to your applications' + (o.dl ? '' : '. Add the deadline in Studies.'));
  return;
 }
}, true);
document.addEventListener('change', e => { if (e.target.id === 'opSort') { OPF.sort = e.target.value; renderOpLive(); } });
var _ot53 = openTab;
openTab = function (t) { const r = _ot53.apply(this, arguments); try { exVisit(); if (t === 'opps') loadOpLive(false); exBadges(); } catch (e) { console.error('op', e); } return r; };

/* ===================== v54: Dissertation tracker, Studies tabs ===================== */
const DS_U = 'https://nursing.umich.edu/sites/default/files/content/page/2026-09/phdhandbook_2026_2027.final_.pdf', DS_R4 = 'https://rackham.umich.edu/policy/section4/', DS_RC = 'https://rackham.umich.edu/navigating-your-degree/completing-doctoral-degree-requirements/';
const dsU = p => ['UMSN PhD Handbook 2026\u201327, p' + (/[,\u2013-]/.test(p) ? 'p. ' : '. ') + p, DS_U], dsR = s => ['Rackham Academic Policies, ' + s, DS_R4], dsRC = ['Rackham: Completing the Doctoral Degree Requirements', DS_RC];
const dsU0 = ['UMSN PhD Handbook 2026\u201327', DS_U];
const DS_RT = 'https://rackham.umich.edu/navigating-your-degree/dissertation-timeline';
const dsRT = ['Rackham: Dissertation Timeline', DS_RT];
const DS_REL = {hb:['Rackham Dissertation Handbook (PDF)', 'https://rackham.umich.edu/wp-content/uploads/2020/09/dissertation-handbook.pdf'], dl:['Rackham Doctoral Degree Deadlines', 'https://rackham.umich.edu/navigating-your-degree/doctoral-degree-deadlines/'], wa:['Wolverine Access', 'https://wolverineaccess.umich.edu/'], peerrs:['PEERRS Human Subjects course', 'https://research.umich.edu/peerrs-human-subjects-research-protections-course-details'], pfaq:['PEERRS FAQs', 'https://research.umich.edu/peerrs-faqs'], rcrs:['U-M Responsible Conduct of Research training', 'https://research.umich.edu/responsible-conduct-of-research-and-scholarship-rcrs-training'], sed:['Survey of Earned Doctorates', 'https://sed-ncses.org'], tl:['Rackham Dissertation Timeline', DS_RT], hbu:['School of Nursing PhD Handbook 2026\u201327 (PDF)', DS_U], hpage:['School of Nursing Handbooks and Policies', 'https://nursing.umich.edu/current-students/handbooks-policies']};
const DS_PH = [['y1', 'Year 1: coursework foundations'], ['y2', 'Year 2: committee and candidacy exam'], ['y3', 'Year 3: proposal, IRB and data'], ['y4', 'Year 4: writing and the defense'], ['post', 'After the defense and graduation'], ['ann', 'Every year and every term']];
/* {id, ph, by: R = Rackham, N = School of Nursing, dl: firm deadline, t, why, dt, w (when), src, rel} */
const DS_UM = [
 {id:'adm', ph:'y1', by:'N', t:'Primary research mentor assigned', why:'Your mentor guides your courses, research hours, IDP and committee.', dt:'The PhD Program Director and Admissions Committee assign a primary faculty research mentor at admission.', w:'F1', src:[dsU0]},
 {id:'y1f', ph:'y1', by:'N', t:'Year 1 Fall courses', why:'These core courses count toward the 43 pre-candidacy credits you need before the candidacy exam.', dt:'HS 888 Research Methods I (3), HS 851 Statistics I (4), NURS 880 Theory (3), NURS 856 Seminar I (1).', w:'F1', src:[dsU('31')]},
 {id:'idp1', ph:'y1', by:'N', dl:1, t:'IDP and Mentoring Plan due', why:'The School of Nursing requires both. They set your goals with your mentor and are reviewed every year.', dt:'Write them with your mentor (Rackham MORE workshop). Due to the PhD office by the end of fall semester of Year 1.', w:'endF1', src:[dsU('26')]},
 {id:'peerrs', ph:'y1', by:'N', t:'PEERRS human subjects training', why:'U-M IRBs do not approve a study unless every study team member has current PEERRS certification. It is valid for three years, so keep it current.', dt:'Complete all PEERRS human subjects modules and pass the tests in Year 1, then keep the certification current.', w:'W1', src:[dsU('33')], rel:['peerrs', 'pfaq']},
 {id:'y1w', ph:'y1', by:'N', t:'Year 1 Winter courses', why:'Statistics II and Literature Synthesis feed directly into your candidacy exam and proposal.', dt:'NURS 804 Literature Synthesis (3), HS 852 Statistics II (4), NURS 857 Seminar II (1) and a tailored elective (1\u20134).', w:'W1', src:[dsU('31')]},
 {id:'y1s', ph:'y1', by:'N', t:'Year 1 Spring/Summer courses', why:'Grant writing prepares the NRSA or other application the program expects in Year 1 or 2.', dt:'NURS 805 Grant Writing (2), NURS 803 Research Ethics (1), NURS 595 Clinical Scholarship Praxis I (3) and a tailored elective (1\u20134). NURS 595 is for students with under 6 months of practice.', w:'S1', src:[dsU('31')]},
 {id:'grant', ph:'y1', by:'N', t:'Submit an NRSA or other grant application', why:'The School of Nursing expects all eligible PhD students to submit a competitive external grant application during the PhD.', dt:'NURS 805 prepares you for it. Plan it with your mentor.', w:'S1', src:[dsU('23')]},
 {id:'comstart', ph:'y1', by:'N', t:'Start assembling your dissertation committee', why:'The committee has to be nominated by the end of Fall Year 2, so start asking faculty early.', dt:'Begin by the end of Year 1 or early in Year 2.', w:'S1', src:[dsU('36')]},
 {id:'y2f', ph:'y2', by:'N', t:'Year 2 Fall courses', why:'NURS 890 starts your substantive research focus, and NURS 806 leads to a submitted, data-based paper.', dt:'NURS 890 Substantive Research Focus I (3), NURS 806 Publications (2) and a tailored elective (1\u20134).', w:'F2', src:[dsU('31')]},
 {id:'idp2', ph:'y2', by:'N', dl:1, t:'IDP update due', why:'From Year 2 on, the School of Nursing needs your updated IDP every fall.', dt:'Due to the PhD office by October 15 in Year 2 and every year after. The Mentoring Plan is reviewed in the fall.', w:'10-15@2', src:[dsU('26')]},
 {id:'comnom', ph:'y2', by:'RN', dl:1, t:'Dissertation committee nominated', why:'Rackham has to approve your committee before your exams, and needs it at least six months before the defense.', dt:'School of Nursing: due by the end of fall semester of Year 2; at least 4 members, 3 of them Graduate Faculty and 2 from the School of Nursing; the Chair or one Co-Chair from School of Nursing Graduate Faculty; a cognate member who is not a nurse, holds at least a 0.50 appointment in a Rackham PhD program and has no School of Nursing appointment. Rackham: at least 4 members, at least 3 tenure-track faculty in a Rackham doctoral program, at least 2 from your program; the cognate member cannot chair.', w:'endF2', src:[dsU('36, 38\u201339'), dsR('4.4.3')]},
 {id:'rcr', ph:'y2', by:'R', dl:1, t:'Responsible conduct of research training', why:'Rackham does not advance you to candidacy without it.', dt:'At least eight face-to-face hours involving more than one faculty member, finished before candidacy. Your graduate chair certifies it.', w:'endW2', src:[dsR('4.2')], rel:['rcrs']},
 {id:'y2w', ph:'y2', by:'N', t:'Year 2 Winter courses', why:'Finishing NURS 891 makes you ready for the proposal.', dt:'HS 889 Research Methods II (3), NURS 891 Substantive Research Focus II (3) and a tailored elective (1\u20134).', w:'W2', src:[dsU('31')]},
 {id:'y2s', ph:'y2', by:'N', t:'Year 2 Spring/Summer: NURS 990', why:'You must be enrolled in NURS 990 while you prepare for the candidacy exam, including the term you take it.', dt:'NURS 990 Preliminary Exam Preparation (1) and a tailored elective (1\u20134).', w:'S2', src:[dsU('31, 39, 48')]},
 {id:'elect', ph:'y2', by:'RN', t:'Tailored electives and cognate credits', why:'Rackham needs cognate credits before your final dissertation term; the School of Nursing counts some electives toward them.', dt:'School of Nursing: at least 9 tailored elective credits, including at least 3 analytic and 3 substantive, and at least 9 cognate credits. The handbook says in one place that 4 of the 9 elective credits count toward cognates and in another that 3 do, so confirm with the PhD office. Rackham: at least 3 cognate credits with B- or better before the final term.', w:'S2', src:[dsU('28, 32'), dsR('4.1')]},
 {id:'exsched', ph:'y2', by:'N', t:'Schedule the candidacy exam', why:'Your committee needs time to set questions, and the room and PhD office need notice.', dt:'Reserve a room at least 3 weeks ahead (UMSN-ClassroomRequests@med.umich.edu), notify the PhD Program Office and book at least 1 hour 30 minutes. The committee gives you 3\u20134 questions three weeks before.', w:'S2', src:[dsU('40\u201341')]},
 {id:'exam', ph:'y2', by:'N', dl:1, t:'Preliminary (candidacy) oral exam', why:'Passing it is the School of Nursing step that lets you advance to candidacy. Two failed attempts lead to dismissal.', dt:'40-minute presentation and 20 minutes of questions in a closed session (committee and PhD Program Director only); you then leave while the committee deliberates for 30 minutes. Timing on the 4-year plan: the handbook says spring of Year 2 (p. 28) and the end of Winter Term of Year 2 (p. 40), so confirm the term with your chair.', w:'S2', src:[dsU('28, 40\u201341')]},
 {id:'cand', ph:'y2', by:'R', dl:1, t:'Advance to candidacy', why:'Candidacy moves you to NURS 995 registration. Rackham expects it no later than three calendar years after you first enrolled, or you go on probation.', dt:'Rackham: GPA of at least 3.0, at least 18 graded credits in residence, preliminary exam passed and program requirements met. The PhD Program Coordinator files the Preliminary Examination Committee Report.', w:'S2', src:[dsR('4.3, 4.3.1'), dsU('48')]},
  {id:'prop', ph:'y3', by:'N', dl:1, t:'Dissertation proposal defense', why:'Your committee approves your study plan and your dissertation format.', dt:'Send the written proposal (purpose, significance, aims, hypotheses, theoretical framework, literature review, methods) 3 weeks before. 40 minutes of presentation, 20 minutes of questions and 30 minutes of deliberation, open to the School of Nursing community. Two failed attempts lead to dismissal. 4-year plan: spring of Year 2 or fall of Year 3 (p. 28); the end of Fall Term of Year 3, or after NURS 891 (p. 40).', w:'endF3', src:[dsU('28, 40, 42')]},
 {id:'format', ph:'y3', by:'N', t:'Choose the dissertation format', why:'The format decides how you write the next two years: one book or three papers.', dt:'Set at the proposal defense. Traditional book format, or three manuscripts: one reporting your completed research and two that may be a concept analysis, model, integrative review or methods paper, plus a synthesis chapter. You must be first author and describe each contributor\u2019s role in a preface. No paper may have been published before you matriculated.', w:'endF3', src:[dsU('45\u201347')]},
 {id:'irb', ph:'y3', by:'RN', dl:1, t:'IRB approval before data collection', why:'Rackham does not accept a dissertation with human-subjects research that lacks IRB approval. Approval usually takes 3\u20136 months.', dt:'Submit after your proposal is approved, and do not collect data until it is approved.', w:'W3', src:[dsU('37'), dsR('4.4.4')], rel:['peerrs']},
 {id:'n995', ph:'y3', by:'RN', t:'Years 3 and 4: NURS 995 (8 credits) every term', why:'Rackham requires candidates to be enrolled every fall and winter and in the term they defend.', dt:'NURS 995 Dissertation Research, 8 credits per term until all dissertation requirements are met. Spring/summer defense: 8 credits for the full term or 4 in each half-term.', w:'F3', src:[dsU('31\u201332'), dsR('4.3, 4.4.2')]},
 {id:'research', ph:'y3', by:'N', t:'Collect data, analyse and write', why:'This is the core of the dissertation, in the format agreed at the proposal defense.', dt:'Meet your chair and committee regularly.', w:'W3', src:[dsU('45\u201347')]},
 {id:'papers', ph:'y4', by:'N', t:'Manuscripts submitted (three-paper format)', why:'Papers can go into the dissertation once submitted, accepted or published.', dt:'Previously published copyrighted material needs a signed waiver.', w:'F4', src:[dsU('45\u201347')]},
 {id:'d6m', ph:'y4', by:'R', t:'Six months before the pre-defense: confirm committee and format', why:'Rackham needs committee nominations at least six months before the defense, and most submissions need format fixes.', dt:'Check that your committee is approved on your unofficial transcript in Wolverine Access. Review the format guidelines in the Dissertation Handbook and the formatting checklist.', w:'-180', src:[dsRT, dsU('43'), dsR('4.4.3')], rel:['wa', 'hb']},
 {id:'d1m', ph:'y4', by:'N', t:'One month before: set the date and book the room', why:'Committee calendars fill up and the School of Nursing needs notice.', dt:'Set the date with your committee and reserve a Rackham Building room (RackhamScheduling@umich.edu).', w:'-30', src:[dsU('43')]},
 {id:'d3w', ph:'y4', by:'RN', dl:1, t:'Three weeks before: register for the pre-defense review', why:'Rackham requires this registration at least three weeks before the defense.', dt:'Register with Rackham OARD (date, place or Zoom link, committee emails) and notify the PhD Program Office.', w:'-21', src:[dsRT, dsU('43')]},
 {id:'d14', ph:'y4', by:'N', dl:1, t:'14 working days before: pre-defense meeting and dissertation sent', why:'The School of Nursing deadline is earlier than Rackham\u2019s 10 working days, so plan for this one.', dt:'Complete the pre-defense meeting and send the dissertation and abstract to the committee. Apply for graduation in Wolverine Access and complete the Survey of Earned Doctorates.', w:'-20', src:[dsU('43')], rel:['sed', 'wa']},
 {id:'d10', ph:'y4', by:'R', dl:1, t:'10 working days before: Rackham\u2019s minimum for sending the dissertation', why:'Rackham\u2019s rule; it also sets the last day for the optional one-time formatting review.', dt:'Committee members must have the dissertation and abstract at least 10 working days before the defense.', w:'-14', src:[dsRT, dsR('4.4.8')]},
 {id:'d3', ph:'y4', by:'R', dl:1, t:'Three days before: all committee evaluations in', why:'Rackham cannot authorize the defense until every member has submitted an evaluation.', dt:'Check Dissertation Evaluations in Wolverine Access and follow up. Print the Final Oral Examination Report once Rackham emails that it is ready.', w:'-3', src:[dsRT, dsRC], rel:['wa']},
 {id:'defense', ph:'y4', by:'RN', dl:1, t:'Oral defense', why:'The committee judges the work, your presentation and your ability to defend it.', dt:'Public; in person, on Zoom or both. Graded satisfactory or unsatisfactory.', w:'0', src:[dsU('44'), dsRC]},
 {id:'report', ph:'post', by:'R', t:'Chair submits the Final Oral Examination Report', why:'Rackham needs it before your degree can move forward.', dt:'Within 48 hours of the defense.', w:'2', src:[dsR('4.4.9'), dsRT]},
 {id:'revise', ph:'post', by:'RN', t:'Revisions and the Certificate of Dissertation Committee Approval', why:'Rackham accepts the final copy only after your chair approves the changes.', dt:'Make the committee\u2019s changes; your chair or co-chair submits the Certificate online.', w:'14', src:[dsU('44\u201345'), dsRT]},
 {id:'submit', ph:'post', by:'R', dl:1, t:'Final submission to Deep Blue by the Rackham deadline', why:'Your degree is conferred only when everything is approved by 5:00 p.m. on Rackham\u2019s deadline day. Once approved, no changes can be made.', dt:'Register for the post-defense submission, upload the PDF and abstract (up to 550 words, 1\u20136 keywords), accept the deposit agreement and resubmit any format fixes. Submit within one year of the defense. ProQuest is optional; request an embargo before the deadline if you need one.', w:'21', src:[dsRT, dsU('44\u201345'), dsR('4.4.10\u20134.4.12')], rel:['dl', 'hb']},
 {id:'money', ph:'post', by:'R', t:'Clear any balance with Student Financial Services', why:'Rackham withholds diplomas and transcripts if you owe money.', dt:'Check your account in Wolverine Access.', w:'28', src:[dsRC], rel:['wa']},
 {id:'grad', ph:'post', by:'RN', t:'Degree conferred and commencement', why:'The end of the PhD.', dt:'Degrees are conferred at the end of fall, winter and summer. The 2026\u201327 School of Nursing calendar lists commencement in December and May.', w:'60', src:[dsU('5'), dsR('4.4.13')]},
 {id:'annual', ph:'ann', by:'N', t:'Annual evaluation (April/May)', why:'The School of Nursing reviews your progress every year.', dt:'Meet your mentor and the PhD Program Director; submit an updated CV and progress report through Qualtrics.', w:'ann', src:[dsU('27')]},
 {id:'termmeet', ph:'ann', by:'N', t:'Meet your mentor every term and revise the IDP', why:'Keeps your plan and the IDP current.', dt:'Reassess progress and update the IDP each term.', w:'term', src:[dsU('26\u201327')]},
 {id:'seminar', ph:'ann', by:'N', t:'Peer Seminar every term', why:'Required by the School of Nursing every term.', dt:'', w:'term', src:[dsU('28')]},
 {id:'ra', ph:'ann', by:'N', t:'15\u201320 research hours a week with your mentor', why:'Required research experience in fall and winter.', dt:'', w:'term', src:[dsU('23, 28')]},
 {id:'limit', ph:'ann', by:'R', t:'Rackham time limit', why:'A maximum, not a plan. Your 4-year plan finishes well inside it.', dt:'Rackham expects you to finish within 5 years after reaching candidacy, and no later than 7 years after you first enrolled. After that you need an approved extension.', w:'rule', src:[dsR('4.4.1'), dsU('48')]},
 {id:'leave', ph:'ann', by:'N', t:'Leave of absence', why:'Good to know if life gets in the way.', dt:'One leave is allowed, usually two consecutive fall/winter terms or 12 months, extendable to 24 months in some cases, for medical, family, military or personal reasons. Discuss it with your chair and the PhD Program Director.', w:'rule', src:[dsU('48')]}
];
const DS_GEN = [['g1', 'y1', 'Finish required coursework'], ['g2', 'y2', 'Form the dissertation committee'], ['g3', 'y2', 'Pass the qualifying or candidacy exam'], ['g4', 'y3', 'Defend the dissertation proposal'], ['g5', 'y3', 'Ethics approval for the research'], ['g6', 'y3', 'Collect and analyse data'], ['g7', 'y4', 'Write the dissertation'], ['g8', 'y4', 'Defend the dissertation'], ['g9', 'post', 'Submit the final dissertation'], ['g10', 'post', 'Graduate']];
const dsOwner = () => !!(fuser && /@umich\.edu$/i.test(String(fuser.email || '').trim()));
function dsS() { const d = S.settings.diss && typeof S.settings.diss === 'object' ? S.settings.diss : (S.settings.diss = {}); if (!d.done) d.done = {}; if (!d.custom) d.custom = []; if (!d.notes) d.notes = {}; if (!d.start) d.start = dsOwner() ? '2025-09' : ''; return d; }
function dsList() {
 const d = dsS(), base = dsOwner() ? DS_UM.map(m => ({...m, dt:m.dt || '', rel:(m.rel || []).map(k => DS_REL[k]).filter(Boolean)})) : DS_GEN.map(m => ({id:m[0], ph:m[1], t:m[2], dt:'', w:'', src:[], rel:[], by:''}));
 return [...base, ...d.custom.map(c => ({id:c.id, ph:c.ph, t:c.t, dt:'', w:c.due ? 'date:' + c.due : '', src:[], rel:[], by:'', own:true}))];
}
function dsDefense() { const d = dsS(); if (d.defense) return d.defense; if (!d.start) return ''; return (+d.start.slice(0, 4) + 4) + '-04-15'; }
const dsNd = k => fromKey(k).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'});
function dsWhen(w) {
 const d = dsS(); if (!w) return null; if (w.startsWith('date:')) return {k:w.slice(5), lab:dsNd(w.slice(5))};
 if (w === 'ann') return {lab:'Every April/May'}; if (w === 'term') return {lab:'Every term'}; if (w === 'rule') return {lab:'Rule to know'};
 if (/^-?\d+$/.test(w)) { const df = dsDefense(), n = +w; if (!df) return {lab:n < 0 ? -n + ' days before the defense' : n ? n + ' days after the defense' : 'Defense day'}; const k = addDays(df, n); return {k, lab:(n === 0 ? 'Defense day, ' : n < 0 ? 'About ' + (-n >= 30 ? Math.round(-n / 30) + ' month' + (-n >= 60 ? 's' : '') : -n + ' days') + ' before: ' : 'After: ') + dsNd(k)}; }
 if (!d.start) return null;
 const y0 = +d.start.slice(0, 4), md = w.match(/^(\d\d)-(\d\d)@(\d)$/);
 if (md) { const mo = +md[1], yr = mo >= 8 ? y0 + +md[3] - 1 : y0 + +md[3], k = yr + '-' + md[1] + '-' + md[2]; return {k, lab:'By ' + dsNd(k) + ' (Year ' + md[3] + ')'}; }
 const m = w.match(/^(end)?([FWS])(\d)$/); if (!m) return null; const n = +m[3];
 const yr = m[2] === 'F' ? y0 + n - 1 : y0 + n, mon = m[2] === 'F' ? (m[1] ? 12 : 9) : m[2] === 'W' ? (m[1] ? 4 : 1) : (m[1] ? 8 : 5);
 const k = yr + '-' + String(mon).padStart(2, '0') + '-' + (m[1] ? (mon === 4 ? '30' : '15') : '01');
 return {k, lab:(m[1] ? 'End of ' : '') + {F:'Fall', W:'Winter', S:'Spring/Summer'}[m[2]] + ' ' + yr + ' (Year ' + n + ')'};
}
const dsCandBy = () => { const d = dsS(); return d.start ? (+d.start.slice(0, 4) + 3) + d.start.slice(4) + '-01' : ''; };
function dsNext() { const d = dsS(), tk = todayKey(), L = dsList().filter(m => !['ann'].includes(m.ph) && !d.done[m.id]); return L.find(m => { const w = dsWhen(m.w); return w && w.k && w.k >= tk; }) || L[0] || null; }
var DSOPEN = {}, DSPH = null, DSF = 'all';
const dsBy = by => (by || '').split('').map(c => c === 'R' ? '<span class="dsown r">Rackham</span>' : c === 'N' ? '<span class="dsown n">School of Nursing</span>' : '').join('');
function dissView() {
 const d = dsS(), L = dsList(), own = dsOwner(), tk = todayKey(), C = 2 * Math.PI * 36;
 const once = L.filter(m => m.ph !== 'ann'), done = once.filter(m => d.done[m.id]), p = once.length ? Math.round(100 * done.length / once.length) : 0;
 const nxt = dsNext(), nw = nxt ? dsWhen(nxt.w) : null;
 const y0 = d.start ? +d.start.slice(0, 4) : null, mo = d.start ? +d.start.slice(5, 7) : 9;
 const yearNow = d.start ? Math.max(1, Math.floor((fromKey(tk) - fromKey(d.start + '-01')) / (365.25 * 864e5)) + 1) : null;
 const phOpen = DSPH || (nxt ? nxt.ph : 'y1');
 const keyD = own ? [['exam', 'Candidacy exam'], ['prop', 'Proposal defense'], ['defense', 'Defense']].map(([id, lab]) => { const m = L.find(x => x.id === id), w = m && dsWhen(m.w); return w && w.k ? `<button data-x="dsJump" data-id="${id}" class="${d.done[id] ? 'kdn' : ''}">${lab}<b>${esc(fromKey(w.k).toLocaleDateString('en-US', {month:'short', year:'numeric'}))}</b></button>` : ''; }).join('') : '';
 const match = m => DSF === 'all' || (DSF === 'dl' ? m.dl : (m.by || '').includes(DSF));
 const item = m => { const w = dsWhen(m.w), dn = d.done[m.id], late = !dn && w && w.k && w.k < tk && m.ph !== 'ann', op = DSOPEN[m.id], soon = !dn && w && w.k && w.k >= tk && daysBetween(tk, w.k) <= 45;
  return `<div class="dsi ${dn ? 'dn2' : ''} ${late ? 'late' : ''} ${soon ? 'soon' : ''}" id="ds-${m.id}">${m.ph === 'ann' ? '<span class="dsdot" aria-hidden="true"></span>' : `<button class="dschk ${dn ? 'on' : ''}" data-x="dsTick" data-id="${m.id}" aria-label="${dn ? 'Mark not done' : 'Mark done'}: ${esc(m.t)}">${dn ? icon('check') : ''}</button>`}<button class="dsb" data-x="dsOpen" data-id="${m.id}" aria-expanded="${!!op}"><b>${esc(m.t)}</b><span class="dsmeta">${m.dl && !dn ? '<span class="dsdl">Deadline</span>' : ''}${dsBy(m.by)}<span class="dswhen">${dn ? 'Done ' + esc(niceDay(dn)) : w ? esc(w.lab) + (late ? ' \u00b7 tick it if done' : soon ? ' \u00b7 in ' + daysBetween(tk, w.k) + ' days' : '') : ''}</span></span></button>${op ? `<div class="dsd">${m.why ? `<div class="dswhy"><small>Why it matters</small><p>${esc(m.why)}</p></div>` : ''}${m.dt ? `<p>${esc(m.dt)}</p>` : ''}${m.src.length ? `<div class="srcs"><small>Source</small>${m.src.map(s => srcA(s)).join('')}</div>` : ''}${m.rel && m.rel.length ? `<div class="srcs"><small>Helpful links</small>${m.rel.map(s => srcA(s)).join('')}</div>` : ''}<label class="xlab">My notes<textarea data-ds-note="${m.id}" rows="2" placeholder="e.g. Questions received Apr 2">${esc(d.notes[m.id] || '')}</textarea></label>${m.own ? `<button class="linkb danger" data-x="dsDel" data-id="${m.id}">Remove this step</button>` : ''}</div>` : ''}</div>`; };
 const cnt = f => L.filter(m => f === 'all' || (f === 'dl' ? m.dl : (m.by || '').includes(f))).length;
 $('#stBody').innerHTML = `<div class="dshero"><div><em>${own ? 'PhD in Nursing \u00b7 4-year plan' : 'Your dissertation'}</em><b>${nxt ? 'Next: ' + esc(nxt.t) : 'All milestones done'}</b><span>${nw && nw.k ? esc(nw.lab) + ' \u00b7 ' : ''}${d.start ? 'Started ' + esc(new Date(y0, mo - 1, 1).toLocaleDateString('en-US', {month:'long', year:'numeric'})) + (yearNow ? ' \u00b7 Year ' + yearNow : '') : 'Add your start date below'} \u00b7 ${done.length} of ${once.length} done</span>${keyD ? `<div class="dskey">${keyD}</div>` : ''}</div>
  <svg viewBox="0 0 84 84" class="apring" aria-label="${p}% done"><circle cx="42" cy="42" r="36" class="tr"/><circle cx="42" cy="42" r="36" class="fg" stroke-dasharray="${(p / 100 * C).toFixed(1)} ${C.toFixed(1)}"/><text x="42" y="48" text-anchor="middle">${p}%</text></svg></div>
 ${own ? `<div class="topics dsfil" role="group" aria-label="Show">${[['all', 'All steps'], ['R', 'Rackham'], ['N', 'School of Nursing'], ['dl', 'Deadlines']].map(f => `<button data-x="dsFil" data-f="${f[0]}" class="${DSF === f[0] ? 'on' : ''}">${f[1]} <span class="cnt">${cnt(f[0])}</span></button>`).join('')}</div>` : ''}
 <div class="dsset"><label>Started<input type="month" id="dsStart" value="${esc(d.start)}"></label><label>Planned defense<input type="date" id="dsDef" value="${esc(d.defense || dsDefense())}"></label></div>
 ${DS_PH.map(ph => { const all = L.filter(m => m.ph === ph[0]), it = all.filter(match); if (!it.length) return ''; const dn = all.filter(m => d.done[m.id]).length, open = DSF !== 'all' || phOpen === ph[0];
  return `<section class="card dsph ${open ? 'open' : ''}"><button class="dsphh" data-x="dsPh" data-p="${ph[0]}" aria-expanded="${open}"><span><b>${esc(ph[1])}</b><small>${ph[0] === 'ann' ? 'Repeats, plus rules to know' : dn + ' of ' + all.length + ' done'}</small></span><u><s style="width:${all.length && ph[0] !== 'ann' ? Math.round(100 * dn / all.length) : 0}%"></s></u><i aria-hidden="true">${open ? '\u2212' : '+'}</i></button>${open ? `<div class="dsl">${it.map(item).join('')}</div>${DSF === 'all' ? `<form class="apadd" data-x2="dsAdd" data-p="${ph[0]}"><input name="t" placeholder="Add your own step" maxlength="120" aria-label="New step"><input name="due" type="date" aria-label="Target date"><button class="btn sm p">Add</button></form>` : ''}` : ''}</section>`; }).join('')}
 ${own ? '<p class="note">Each step is labelled Rackham (Graduate School rules for every U-M PhD) or School of Nursing (your program\u2019s rules), from the School of Nursing PhD Handbook 2026\u201327 and Rackham\u2019s Academic Policies (Section 4), Dissertation Timeline and doctoral completion pages, checked in December 2026. Dates are targets from your start month and planned defense; your chair and the PhD office have the final word. Only you see your ticks and notes.</p>' : '<p class="note">Add the steps your program asks for. Your progress is saved to your account and only you see it.</p>'}`;
}

function skillsView() { $('#stBody').innerHTML = '<section class="card ltype" id="libType"></section>'; try { typingCard(); } catch (e) {} }
const STILE = {diss:['Dissertation', '#c2410c', '<path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h5"/>'], courses:['Courses', '#1fb5a8', '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'], mss:['Manuscripts', '#7a5af0', '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'], apps:['Applications', '#e0663a', '<path d="M5 21V4h11l-2 4 2 4H5"/>'], skills:['Typing and writing', '#0f9d6b', '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>']};
studyTiles = function () {
 const el = $('#stSeg'); if (!el) return;
 const cs = coursesL().filter(c => c.sem === curSem()), ms = mssL(), R = S.settings.research || [], d = dsS(), DL = dsList().filter(m => m.ph !== 'ann');
 const wk = studyDue(7).filter(x => x.i.due >= todayKey()).length, act = R.filter(r => ['work', 'wait'].includes(rStage(r.status)));
 const nx = act.filter(r => rStage(r.status) === 'work' && r.due && rDays53(r) >= 0).sort((a, b) => a.due.localeCompare(b.due))[0], dn = DL.filter(m => d.done[m.id]).length, tyd = tyDay();
 const info = {diss:[Math.round(100 * dn / Math.max(1, DL.length)) + '%', dn + ' of ' + DL.length + ' milestones'], courses:[cs.length, cs.length ? (wk ? wk + ' due this week' : 'Nothing due this week') : 'Add your classes'], mss:[ms.length, ms.filter(m => MSTAGES.indexOf(m.stage) < 5).length + ' in progress'], apps:[R.length, nx ? 'Next in ' + rDays53(nx) + 'd' : act.length + ' active'], skills:[(tyd.w || 0).toLocaleString(), 'words today']};
 el.innerHTML = Object.keys(STILE).map(k => `<button type="button" role="tab" aria-selected="${STU.tab === k}" data-x="stTab" data-t="${k}" class="sttile ${STU.tab === k ? 'on' : ''}" style="--c:${STILE[k][1]}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${STILE[k][2]}</svg></i><span><b>${STILE[k][0]}</b><em>${esc(info[k][1])}</em></span><strong>${esc(String(info[k][0]))}</strong></button>`).join('');
 const on = el.querySelector('.sttile.on'); if (on && el.scrollWidth > el.clientWidth) on.scrollIntoView({inline:'center', block:'nearest'});
};
STU.tab = 'diss';
var _rs54 = renderStudies;
renderStudies = function () {
 if (!V28 || !$('#stBody')) return;
 if ((STU.tab === 'diss' || STU.tab === 'skills' || STU.tab === 'quiz') && !STU.open) { const hold = STU.tab; STU.tab = 'courses'; try { _rs54.apply(this, arguments); } catch (e) {} STU.tab = hold; if (hold === 'diss') dissView(); else if (hold === 'quiz') quizView(); else skillsView(); try { studyTiles(); } catch (e) {} return; }
 return _rs54.apply(this, arguments);
};
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x^=ds]'); if (!b || b.tagName === 'FORM') return;
 const x = b.dataset.x; if (!['dsTick', 'dsOpen', 'dsPh', 'dsTrack', 'dsDel'].includes(x)) return; e.preventDefault(); e.stopImmediatePropagation();
 const d = dsS();
 if (x === 'dsTick') { if (d.done[b.dataset.id]) delete d.done[b.dataset.id]; else { d.done[b.dataset.id] = todayKey(); try { burstAt(b, 22); chime(false); } catch (er) {} buzz(10); } touch('settings'); dissView(); studyTiles(); return; }
 if (x === 'dsOpen') { DSOPEN[b.dataset.id] = !DSOPEN[b.dataset.id]; dissView(); return; }
 if (x === 'dsPh') { DSPH = DSPH === b.dataset.p ? '_' : b.dataset.p; dissView(); return; }
 if (x === 'dsTrack') { d.track = +b.dataset.t; touch('settings'); dissView(); return; }
 if (x === 'dsDel') { d.custom = d.custom.filter(c => c.id !== b.dataset.id); delete d.done[b.dataset.id]; touch('settings'); dissView(); return; }
}, true);
document.addEventListener('submit', e => { const f = e.target.closest('form[data-x2=dsAdd]'); if (!f) return; e.preventDefault(); const t = f.elements.t.value.trim(); if (!t) return; dsS().custom.push({id:'c' + uid(), ph:f.dataset.p, t, due:f.elements.due.value || ''}); touch('settings'); dissView(); }, true);
document.addEventListener('change', e => {
 const t = e.target, d = page === 'studies' && STU.tab === 'diss' ? dsS() : null; if (!d) return;
 if (t.id === 'dsStart') { d.start = t.value; touch('settings'); dissView(); }
 if (t.id === 'dsDef') { d.defense = t.value; touch('settings'); dissView(); }
 if (t.dataset && t.dataset.dsNote) { d.notes[t.dataset.dsNote] = t.value.slice(0, 500); touch('settings'); }
});
dayXP = (function (f) { return function (D) { let x = f(D); const k = dKey38(D); if (k && S.settings.diss && S.settings.diss.done) x += Object.values(S.settings.diss.done).filter(v => v === k).length * 25; return x; }; })(dayXP);

/* ===================== v54: broader research with abstracts, saving opportunities ===================== */
const EPMC = 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core';
const qEP = q => String(q).replace(/("[^"]+"|[\w\-*]+)\[ti\]/g, 'TITLE:$1').replace(/("[^"]+"|[\w\-*]+)\[tiab\]/g, '(TITLE:$1 OR ABSTRACT:$1)');
const OAW = {oncolog:'oncology', nurs:'nursing', disparit:'disparities', inequit:'inequities', survivor:'survivors', symptom:'symptoms', immigrant:'immigrants', smartphone:'smartphones', wearable:'wearables'};
const qOA = q => String(q).replace(/\[(ti|tiab)\]/g, '').replace(/([A-Za-z\-]+)\*/g, (m, w) => OAW[w.toLowerCase()] || w).replace(/,/g, ' ');
const tkey54 = t => String(t || '').toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 90);
const isoDay = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const auShort = a => { a = (a || []).filter(Boolean); return a.slice(0, 3).join(', ') + (a.length > 3 ? ' et al.' : ''); };
const RVRX = /\b(systematic review|scoping review|meta-analy|integrative review|literature review|umbrella review|rapid review|narrative review)/i;
function epItem(r) {
 const pr = r.source === 'PPR', ji = r.journalInfo || {}, jt = (ji.journal && (ji.journal.title || ji.journal.medlineAbbreviation)) || r.journalTitle || (pr ? (r.bookOrReportDetails && r.bookOrReportDetails.publisher) || 'Preprint' : '');
 const au = r.authorList && r.authorList.author ? r.authorList.author.map(a => a.fullName || a.lastName) : String(r.authorString || '').split(', ');
 const pt = (r.pubTypeList && r.pubTypeList.pubType) || [];
 const id = r.source === 'MED' && r.pmid ? String(r.pmid) : 'ep:' + r.source + r.id;
 const url = r.doi ? 'https://doi.org/' + r.doi : r.pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + r.pmid + '/' : 'https://europepmc.org/article/' + r.source + '/' + r.id;
 return {id, t:unhtml(r.title).replace(/\.$/, ''), au:auShort(au), j:jt, d:r.firstPublicationDate || r.pubYear || '', oa:r.isOpenAccess === 'Y' || !!r.pmcid, rv:pt.some(x => /review/i.test(x)) || RVRX.test(r.title || ''), pr, url, doi:(r.doi || '').toLowerCase(), ab:unhtml(String(r.abstractText || '').replace(/<h4>(.*?)<\/h4>/gi, ' $1: ')).replace(/^\s+/, ''), src:pr ? 'Europe PMC preprint' : 'Europe PMC'};
}
async function epmcSearch(q, days, n) {
 const j = await getJSON(EPMC + '&pageSize=' + n + '&sort=' + encodeURIComponent('P_PDATE_D desc') + '&query=' + encodeURIComponent('(' + qEP(q) + ') AND SRC:MED NOT TITLE:corrigendum NOT TITLE:erratum NOT TITLE:retraction AND FIRST_PDATE:[' + isoDay(days) + ' TO ' + isoDay(0) + ']'));
 return ((j.resultList && j.resultList.result) || []).filter(r => r.title).map(epItem);
}
function oaAbstract(ix) { if (!ix) return ''; const w = []; Object.entries(ix).forEach(([k, v]) => v.forEach(i => { w[i] = k; })); return w.filter(Boolean).join(' '); }
async function oalexSearch(q, days, n) {
 const j = await getJSON('https://api.openalex.org/works?filter=' + encodeURIComponent('title.search:' + qOA(q) + ',from_publication_date:' + isoDay(days) + ',has_abstract:true,type:article|review') + '&sort=publication_date:desc&per_page=' + n + '&select=id,doi,display_name,publication_date,primary_location,authorships,abstract_inverted_index,type,open_access');
 return (j.results || []).filter(r => r.display_name).map(r => { const so = (r.primary_location && r.primary_location.source) || {}, doi = (r.doi || '').replace(/^https?:\/\/doi\.org\//, '').toLowerCase(), pr = r.type === 'preprint' || so.type === 'repository';
  return {id:'oa:' + String(r.id).split('/').pop(), t:unhtml(r.display_name).replace(/\.$/, ''), au:auShort((r.authorships || []).map(a => a.author && a.author.display_name)), j:so.display_name || '', d:r.publication_date || '', oa:!!(r.open_access && r.open_access.is_oa), rv:r.type === 'review' || RVRX.test(r.display_name), pr, url:doi ? 'https://doi.org/' + doi : r.id, doi, ab:oaAbstract(r.abstract_inverted_index), src:'OpenAlex'}; });
}
var _fu54 = feedUpdate;
feedUpdate = async function (k, force) {
 const T = PTOPICS_GET().find(t => t[0] === k); if (!T) return _fu54(k, force);
 if (feedBusy[k] || (!force && !feedDue(k))) return null;
 feedBusy[k] = true;
 try {
  const rs = await Promise.allSettled([pubmed(T[2], 60, 15), epmcSearch(T[2], 60, 20), oalexSearch(T[2], 60, 15)]);
  if (rs.every(r => r.status === 'rejected')) throw rs[0].reason;
  const have = feedList(k), seenT = new Set(have.map(x => tkey54(x.t))), seenD = new Set(have.map(x => x.doi).filter(Boolean)), byId = {}, out = [];
  const pmA = rs[1].status === 'fulfilled' ? Object.fromEntries(rs[1].value.filter(x => !x.id.startsWith('ep:')).map(x => [x.id, x])) : {};
  [rs[0], rs[1], rs[2]].forEach((r, i) => { if (r.status !== 'fulfilled') return; r.value.forEach(x => {
   if (i === 0) { x = {...x, src:'PubMed'}; const e = pmA[x.id]; if (e) { x.ab = e.ab; x.doi = e.doi; } }
   const tk = tkey54(x.t); if (!tk || byId[x.id] || seenT.has(tk) || (x.doi && seenD.has(x.doi))) return;
   byId[x.id] = 1; seenT.add(tk); if (x.doi) seenD.add(x.doi); out.push(x); }); });
  return feedMerge(k, out);
 } finally { feedBusy[k] = false; }
};
/* abstract on demand for older PubMed items */
async function absFetch(p) {
 if (p.ab != null && p.ab !== '') return p.ab;
 let ab = '';
 if (/^\d+$/.test(p.id)) { const j = await getJSON(EPMC + '&pageSize=1&query=' + encodeURIComponent('EXT_ID:' + p.id + ' AND SRC:MED')); const r = j.resultList && j.resultList.result && j.resultList.result[0]; ab = r ? unhtml(r.abstractText || '') : ''; }
 Object.values(FEED.lists).forEach(L => L.forEach(x => { if (x.id === p.id) x.ab = ab; })); feedSave(); return ab;
}
var ABOPEN = {}, RF = {kind:'all', src:'all'};
const findFeed = id => Object.values(FEED.lists).flat().find(x => x.id === id);
const srcName = p => p.src || (p.pr ? 'PubMed preprint' : 'PubMed');
paperRow = function (p) {
 const saved = S.settings.list.some(x => x.id === 'p' + p.id), nw = itemNew(p), op = ABOPEN[p.id];
 const kind = p.pr ? ['Preprint', '#d4a24a'] : p.rv ? ['Review', '#7a5af0'] : ['Article', '#3a6df0'];
 const ab = p.ab || '', abh = op ? (ab ? `<p class="pab">${esc(ab)}</p>` : p.ab === '' ? '<p class="pab mute">No abstract is available for this paper. Open it to read more.</p>' : '<p class="pab mute">Loading abstract</p>') : ab ? `<p class="pab cl">${esc(clip(ab, 230))}</p>` : '';
 return `<article class="opc rpc" style="--c:${kind[1]}"><div class="opt"><em>${kind[0]}</em>${nw ? '<span class="bdg nw">New</span>' : ''}${p.oa ? '<span class="bdg oa">Free full text</span>' : ''}${p.pr ? '<span class="opdl">Not yet peer reviewed</span>' : ''}<button class="ic xs" data-act="feedDel" data-id="${esc(p.id)}" aria-label="Remove">&times;</button></div>
 <a class="opti" href="${esc(httpsOnly(p.url))}" target="_blank" rel="noopener">${esc(p.t)}</a>
 <div class="m">${[p.j, p.d && /^\d{4}-\d\d-\d\d$/.test(p.d) ? niceDay(p.d) : p.d].filter(Boolean).map(esc).join(' \u00b7 ')}</div>
 ${p.au ? `<div class="m au">${esc(clip(p.au, 90))}</div>` : ''}${abh}
 <div class="opf"><span class="opb"><button class="linkb" data-x="abTog" data-id="${esc(p.id)}" aria-expanded="${!!op}">${op ? 'Hide abstract' : 'Read abstract'}</button><small class="srcchip">${esc(srcName(p))}</small></span><span class="opb"><button class="ic" data-x="pShare" data-id="${esc(p.id)}" aria-label="Share">${icon('share')}</button><button class="ic star" data-x="feedSave" data-id="${esc(p.id)}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from Saved' : 'Save'}">${saved ? '&#9733;' : '&#9734;'}</button></span></div></article>`;
};
const rMatch = p => (RF.kind === 'all' || (RF.kind === 'rv' ? p.rv && !p.pr : RF.kind === 'pr' ? p.pr : RF.kind === 'oa' ? p.oa : !p.rv && !p.pr)) && (RF.src === 'all' || srcName(p).startsWith(RF.src));
function rFilters(v) {
 const el = $('#pFilt'); if (!el) return;
 const kinds = [['all', 'All'], ['art', 'Articles'], ['rv', 'Reviews'], ['pr', 'Preprints'], ['oa', 'Free full text']], cnt = k => v.filter(p => k === 'all' || (k === 'rv' ? p.rv && !p.pr : k === 'pr' ? p.pr : k === 'oa' ? p.oa : !p.rv && !p.pr)).length;
 const srcs = ['all', 'PubMed', 'Europe PMC', 'OpenAlex'];
 el.innerHTML = `<div class="topics optypes">${kinds.filter(k => k[0] === 'all' || cnt(k[0])).map(k => `<button data-x="rKind" data-t="${k[0]}" class="${RF.kind === k[0] ? 'on' : ''}">${k[1]} <span class="cnt">${cnt(k[0])}</span></button>`).join('')}</div><div class="topics sm optags2">${srcs.map(s => `<button data-x="rSrc" data-t="${s}" class="${RF.src === s ? 'on' : ''}">${s === 'all' ? 'Every source' : s}</button>`).join('')}</div>`;
}
renderPapers = function (msg) {
 const v0 = PAP[ptopic]; $('#pstamp').textContent = feedBusy[ptopic] ? 'Searching PubMed, Europe PMC and OpenAlex' : feedStamp(ptopic);
 if (!v0 || (!v0.length && feedBusy[ptopic])) { $('#papers').innerHTML = '<p class="loading">Searching PubMed, Europe PMC and OpenAlex</p>'; return; }
 rFilters(v0);
 const v = sortNewFirst(v0.filter(rMatch)), n = PSHOW[ptopic] || PER();
 $('#papers').innerHTML = (msg ? `<p class="err">${esc(msg)}</p>` : '') + (v.length ? feedRows(v, n, p => paperRow(p)) + (v.length > n ? `<button class="btn sm" data-act="pMore" style="margin-top:8px">Show more (${v.length - n})</button>` : '') : `<p class="empty">${v0.length ? 'Nothing matches this filter.' : 'Nothing found yet.'}</p>`);
 exBadges();
};
/* save star on opportunities */
var _opRow54 = opRow;
opRow = function (o) {
 const saved = S.settings.list.some(x => x.id === 'p' + o.id);
 return _opRow54(o).replace('<span class="opb">', `<span class="opb"><button class="ic star" data-x="feedSave" data-id="${esc(o.id)}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from Saved' : 'Save'}">${saved ? '&#9733;' : '&#9734;'}</button>`);
};
function reRender54() { try { if (tab === 'research') { renderPapers(); renderSideFeed('pre', '#callpapers', ''); } else if (tab === 'opps') renderOpLive(); else renderSideFeed('calls', '#callnews', ''); renderList(); } catch (e) {} }
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
 if (!['feedSave', 'abTog', 'rKind', 'rSrc'].includes(x)) return; e.preventDefault(); e.stopImmediatePropagation();
 if (x === 'rKind') { RF.kind = b.dataset.t; renderPapers(); return; }
 if (x === 'rSrc') { RF.src = b.dataset.t; renderPapers(); return; }
 const p = findFeed(b.dataset.id); if (!p) return;
 if (x === 'feedSave') {
  const L = S.settings.list, ix = L.findIndex(y => y.id === 'p' + p.id), isOp = (FEED.lists.op || []).some(y => y.id === p.id);
  if (ix > -1) L.splice(ix, 1); else { L.unshift({id:'p' + p.id, kind:isOp ? 'opp' : 'paper', title:p.t, sub:isOp ? [p.j, p.dl ? 'deadline ' + p.dl : ''].filter(Boolean).join(', ') : p.j, img:'', url:p.url, done:false}); buzz(8); }
  touch('settings'); reRender54(); toast(ix > -1 ? 'Removed from Saved' : 'Saved. Find it in the Saved tab'); return;
 }
 if (x === 'abTog') { ABOPEN[p.id] = !ABOPEN[p.id]; renderPapers(); renderSideFeed('pre', '#callpapers', ''); if (ABOPEN[p.id] && !p.ab && p.ab !== '') absFetch(p).then(() => { PAP[ptopic] = feedList(ptopic); renderPapers(); renderSideFeed('pre', '#callpapers', ''); }).catch(() => { p.ab = ''; renderPapers(); }); }
}, true);

/* ===================== v55: Today deadlines, Community refresh, New badges, no preprints ===================== */
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=dsFil],[data-x=dsJump]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'dsFil') { DSF = b.dataset.f; dissView(); return; }
 const m = dsList().find(x => x.id === b.dataset.id); if (!m) return;
 DSF = 'all'; DSPH = m.ph; DSOPEN[m.id] = true; dissView(); const el = $('#ds-' + m.id); if (el) el.scrollIntoView({block:'center', behavior:'smooth'});
}, true);
/* ---------- Today: one card for every dated study deadline ---------- */
if (Array.isArray(TODAY_CARDS) && !TODAY_CARDS.some(c => c[0] === 'deadlines')) { const i = TODAY_CARDS.findIndex(c => c[0] === 'attention'); TODAY_CARDS.splice(i + 1, 0, ['deadlines', 'Deadlines ahead']); }
var DLF = 'all';
const DLK = {diss:['Dissertation', '#c2410c'], course:['Courses', '#1fb5a8'], ms:['Manuscripts', '#7a5af0']};
function dlItems() {
 const tk = todayKey(), out = [], lim = addDays(tk, 30), back = addDays(tk, -14);
 try { const d = dsS(); dsList().forEach(m => { if (m.ph === 'ann' || d.done[m.id] || (dsOwner() && !m.dl)) return; const w = dsWhen(m.w); if (w && w.k && w.k >= tk && w.k <= addDays(tk, 45)) out.push({k:'diss', id:m.id, t:m.t, sub:(m.by || '').replace('R', 'Rackham ').replace('N', 'School of Nursing').trim() || 'Dissertation', due:w.k, dl:m.dl}); }); } catch (e) {}
 coursesL().forEach(c => (c.items || []).forEach(i => { if (i.done || !i.due || i.due < back || i.due > lim) return; out.push({k:'course', id:i.id, c:c.id, t:i.t, sub:(c.code || c.title) + (i.type ? ' \u00b7 ' + ity(i.type)[1] : ''), due:i.due, time:i.time}); }));
 mssL().forEach(m => { if (!m.due || MSTAGES.indexOf(m.stage) >= 5 || m.due < back || m.due > lim) return; out.push({k:'ms', id:m.id, t:m.title, sub:(m.stage || 'Manuscript') + (m.venue ? ' \u00b7 ' + m.venue : ''), due:m.due}); });
 return out.sort((a, b) => (a.due + (a.time || '')).localeCompare(b.due + (b.time || '')));
}
function dlCard() {
 const el = $('#dlCard'); if (!el) return;
 if (sel !== todayKey()) { el.hidden = true; return; }
 const tk = todayKey(), A = dlItems(), L = A.filter(x => DLF === 'all' || x.k === DLF), nx = (() => { try { return dsList().length ? dsNext() : null; } catch (e) { return null; } })();
 const has = Object.keys(DLK).filter(k => A.some(x => x.k === k));
 el.hidden = !A.length && !nx;
 if (el.hidden) return;
 const d = dsS(), once = dsList().filter(m => m.ph !== 'ann'), pc = once.length ? Math.round(100 * once.filter(m => d.done[m.id]).length / once.length) : 0, nw = nx ? dsWhen(nx.w) : null, C = 2 * Math.PI * 15;
 const grp = [['Overdue', x => x.due < tk], ['This week', x => x.due >= tk && x.due <= addDays(tk, 7)], ['Later', x => x.due > addDays(tk, 7)]];
 const row = x => { const n = daysBetween(tk, x.due), k = DLK[x.k], tick = x.k !== 'ms';
  return `<div class="dlr" style="--c:${k[1]}">${tick ? `<button class="dlt" data-x="dlTick" data-k="${x.k}" data-id="${esc(x.id)}" data-c="${esc(x.c || '')}" aria-label="Mark done: ${esc(x.t)}"></button>` : `<span class="dlt ms" aria-hidden="true"></span>`}<button class="dlb" data-x="dlGo" data-k="${x.k}" data-id="${esc(x.id)}" data-c="${esc(x.c || '')}"><b>${esc(x.t)}</b><span><em>${esc(k[0])}</em>${esc(x.sub)}${x.dl ? ' \u00b7 deadline' : ''}</span></button><span class="dln ${n < 0 ? 'over' : n <= 2 ? 'hot' : n <= 7 ? 'soon' : ''}">${n < 0 ? -n + 'd late' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n + ' days'}<small>${esc(fromKey(x.due).toLocaleDateString('en-US', {month:'short', day:'numeric'}))}${x.time ? ' \u00b7 ' + esc(fmtT(toMin(x.time))) : ''}</small></span></div>`; };
 el.innerHTML = `<div class="ch"><h2>Deadlines ahead</h2><span>${A.length ? A.length + ' in the next 30 days' : 'Nothing due soon'}</span></div>
 ${nx ? `<button class="dlspot" data-x="dlDiss"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="tr"/><circle cx="18" cy="18" r="15" class="fg" stroke-dasharray="${(pc / 100 * C).toFixed(1)} ${C.toFixed(1)}"/><text x="18" y="22" text-anchor="middle">${pc}%</text></svg><span><small>Next dissertation milestone</small><b>${esc(nx.t)}</b><em>${nw ? esc(nw.lab) : 'Open your dissertation tracker'}</em></span><i aria-hidden="true">\u203a</i></button>` : ''}
 ${has.length > 1 ? `<div class="topics sm dlfil">${[['all', 'All'], ...has.map(k => [k, DLK[k][0]])].map(f => `<button data-x="dlFil" data-f="${f[0]}" class="${DLF === f[0] ? 'on' : ''}">${f[1]}</button>`).join('')}</div>` : ''}
 ${L.length ? grp.map(([lab, f]) => { const g = L.filter(f); return g.length ? `<div class="dlg"><small class="${lab === 'Overdue' ? 'over' : ''}">${lab}</small>${g.slice(0, lab === 'Later' ? 5 : 8).map(row).join('')}${g.length > (lab === 'Later' ? 5 : 8) ? `<p class="note" style="margin:4px 0 0">${g.length - (lab === 'Later' ? 5 : 8)} more in Studies</p>` : ''}</div>` : ''; }).join('') : (A.length ? '<p class="empty">Nothing in this group.</p>' : '')}`;
}
window.addEventListener('click', e => { const t = e.target.closest('[data-x=tileGo][data-go="#studies"]'); if (t) { STU.tab = 'diss'; STU.open = ''; } }, true);
var _nt55 = newToday; newToday = function () { const r = _nt55.apply(this, arguments); try { dlCard(); } catch (e) { console.error('dl', e); } return r; };
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=dlTick],[data-x=dlGo]:not([data-k=app]):not([data-k=ren]),[data-x=dlFil],[data-x=dlDiss]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 const x = b.dataset.x, k = b.dataset.k, id = b.dataset.id;
 if (x === 'dlFil') { DLF = b.dataset.f; dlCard(); return; }
 if (x === 'dlTick') {
  if (k === 'diss') { dsS().done[id] = todayKey(); }
  else { const c = coursesL().find(y => y.id === b.dataset.c), i = c && (c.items || []).find(y => y.id === id); if (!i) return; i.done = true; i.doneAt = todayKey(); }
  try { burstAt(b, 18); chime(false); } catch (er) {} buzz(10); touch('settings'); const row = b.closest('.dlr'); if (row) row.classList.add('gone'); setTimeout(() => { newToday(); }, 380); toast('Done. Masha Allah'); return;
 }
 const go = () => { if (x === 'dlDiss' || k === 'diss') { STU.tab = 'diss'; STU.open = ''; if (id) { const m = dsList().find(y => y.id === id); if (m) { DSF = 'all'; DSPH = m.ph; DSOPEN[id] = true; } } }
  else if (k === 'course') { STU.tab = 'courses'; STU.open = 'c:' + b.dataset.c; STU.ctab = 'schedule'; }
  else if (k === 'ms') { STU.tab = 'mss'; STU.open = 'm:' + id; }
  renderStudies(); scrollTo({top:0}); if (id) setTimeout(() => { const el = $('#ds-' + id); if (el) el.scrollIntoView({block:'center', behavior:'smooth'}); }, 120); };
 if (page !== 'studies') { location.hash = '#studies'; setTimeout(go, 150); } else go();
}, true);
/* ---------- Community: re-draw groups, chats and people whenever data arrives ---------- */
let commRaf = 0, commUid = null;
function commRefresh() {
 if (page !== 'circles' && page !== 'people') return;
 cancelAnimationFrame(commRaf);
 commRaf = requestAnimationFrame(() => { try { if (V27) renderCircles(); } catch (e) {} try { renderPeople(); } catch (e) {} });
}
var _cu55 = circUI; circUI = function () { const r = _cu55.apply(this, arguments); commRefresh(); return r; };
var _na55 = newAll; newAll = function () { const r = _na55.apply(this, arguments); commRefresh(); return r; };
setInterval(() => { const u = fuser ? fuser.uid : ''; if (u !== commUid) { commUid = u; commRefresh(); } }, 600);
[400, 1500, 3500, 7000].forEach(t => setTimeout(commRefresh, t));
addEventListener('pageshow', () => setTimeout(commRefresh, 50));
document.addEventListener('visibilitychange', () => { if (!document.hidden) commRefresh(); });
/* ---------- New badges: new since the last visit, and anything found in the last 24 hours ---------- */
itemNew = function (x) { const a = itemAt(x); if (!a) return false; const pv = FEED.vprev || 0; return a > Date.now() - 864e5 || (pv && a > pv); };
feedRows = function (v, n, row) {
 const shown = v.slice(0, n), nn = shown.filter(itemNew).length;
 let h = ''; if (nn) h += `<div class="fdiv nw"><span>New</span><b>${nn}</b></div>`;
 shown.forEach((p, i) => { if (nn && i === nn) h += '<div class="fdiv"><span>Earlier</span></div>'; h += row(p); });
 return h;
};
var NEWSCTX = false;
function newsRow(p) {
 const saved = S.settings.list.some(x => x.id === 'p' + p.id), nw = itemNew(p);
 return `<article class="opc nwc ${nw ? 'isnew' : ''}" style="--c:${nw ? 'var(--acc)' : 'var(--line)'}"><div class="opt">${nw ? '<span class="bdg nw">New</span>' : ''}<small class="nwm">${esc([p.j, p.d && /^\d{4}-\d\d-\d\d/.test(p.d) ? niceDay(p.d.slice(0, 10)) : p.ts ? niceDay(toKeyDate(new Date(p.ts))) : p.d].filter(Boolean).join(' \u00b7 '))}</small><button class="ic xs" data-act="feedDel" data-id="${esc(p.id)}" aria-label="Remove">&times;</button></div><a class="opti" href="${esc(httpsOnly(p.url))}" target="_blank" rel="noopener">${esc(p.t)}</a><div class="opf"><span></span><span class="opb"><button class="ic" data-x="pShare" data-id="${esc(p.id)}" aria-label="Share">${icon('share')}</button><button class="ic star" data-x="feedSave" data-id="${esc(p.id)}" aria-pressed="${saved}" aria-label="${saved ? 'Remove from Saved' : 'Save'}">${saved ? '&#9733;' : '&#9734;'}</button></span></div></article>`;
}
var _pr55 = paperRow; paperRow = function (p) { return NEWSCTX ? newsRow(p) : _pr55.apply(this, arguments); };
var _rn55 = renderNews; renderNews = function () { NEWSCTX = true; try { return _rn55.apply(this, arguments); } finally { NEWSCTX = false; exBadges(); } };
const newsKeys = () => { try { return [...CUST().news.map(a => alertKey(a)), 'nfr']; } catch (e) { return ['nfr']; } };
exBadges = function () {
 exSeen(); const seg = $('#seg'); if (!seg) return;
 const nn = k => (FEED.lists[k] || []).filter(itemNew).length;
 const rn = PTOPICS_GET().reduce((s, t) => s + (FEED.lists[t[0]] || []).filter(p => !p.pr && itemNew(p)).length, 0), on = nn('op') + nn('calls'), wn = newsKeys().reduce((s, k) => s + feedList(k).filter(itemNew).length, 0);
 [['research', rn], ['opps', on], ['news', wn]].forEach(([t, n]) => { const b = seg.querySelector(`[data-tab=${t}]`); if (!b) return; let s = b.querySelector('.tnew'); if (!s) { s = document.createElement('span'); s.className = 'tnew'; b.appendChild(s); } s.textContent = n ? n : ''; s.hidden = !n; s.setAttribute('aria-label', n + ' new'); });
 $$('#ptopics button').forEach(b => { const n = (FEED.lists[b.dataset.t] || []).filter(p => !p.pr && itemNew(p)).length; let s = b.querySelector('.cnt'); if (!s) { s = document.createElement('span'); s.className = 'cnt'; b.appendChild(s); } s.textContent = n ? n + ' new' : ''; s.hidden = !n; });
};
/* ---------- research without preprints ---------- */
renderPapers = (function (f) { return function (msg) { const k = ptopic; if (PAP[k]) PAP[k] = PAP[k].filter(p => !p.pr); if (RF.kind === 'pr') RF.kind = 'all'; const r = f.apply(this, arguments); $$('#pFilt [data-t=pr]').forEach(b => b.remove()); exBadges(); return r; }; })(renderPapers);


/* show the last known groups straight away after a refresh, then the live list */
var _cs55 = circStart;
circStart = function () {
 const was = CIRC.uid; _cs55.apply(this, arguments);
 if (CIRC.uid && CIRC.uid !== was) { CIRC.got = 0; if (!CIRC.list.length) { try { const c = JSON.parse(localStorage.getItem('circ.' + CIRC.uid) || '[]'); if (Array.isArray(c) && c.length) { CIRC.list = c; c.forEach(x => { if (!CIRC.msub[x.id]) circListen(x.id); }); } } catch (e) {} } circUI(); }
};
var AUTHT55 = false; setTimeout(() => { AUTHT55 = true; commRefresh(); }, 6000);
var _rc55 = renderCircles;
renderCircles = function () {
 const r = _rc55.apply(this, arguments);
 try { if (!fuser && !authReady && !AUTHT55 && CUI.tab === 'chats') { $('#circList').innerHTML = '<p class="loading" style="padding:14px">Loading your groups</p>'; $('#cirSum').textContent = ''; } else if (fuser && CIRC.uid && !CIRC.got && !CIRC.list.length && CUI.tab === 'chats' && !CIRC.err) $('#circList').innerHTML = '<p class="loading" style="padding:14px">Loading your groups</p>'; } catch (e) {}
 return r;
};
/* ===================== v56: deadline tiles, applications, better Ask ===================== */
DLK.app = ['Applications', '#e0663a'];
const DLORDER = ['diss', 'course', 'ms', 'app'];
const DLICON = {diss:'<path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h5"/>', course:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>', ms:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>', app:'<path d="M5 21V4h11l-2 4 2 4H5"/>'};
var _dli56 = dlItems;
dlItems = function () {
 const out = _dli56(), tk = todayKey(), lim = addDays(tk, 30), back = addDays(tk, -14);
 (S.settings.research || []).forEach(r => { if (!r.due || rStage(r.status) !== 'work' || r.due < back || r.due > lim) return; out.push({k:'app', id:r.id, t:r.title || 'Application', sub:[r.status, (rType(r) || [, ''])[1], r.venue].filter(Boolean).join(' \u00b7 '), due:r.due}); });
 return out.sort((a, b) => (a.due + (a.time || '')).localeCompare(b.due + (b.time || '')));
};
dlCard = function () {
 const el = $('#dlCard'); if (!el) return;
 if (sel !== todayKey()) { el.hidden = true; return; }
 el.hidden = false;
 const tk = todayKey(), A = dlItems(), L = A.filter(x => DLF === 'all' || x.k === DLF);
 let nx = null; try { nx = dsNext(); } catch (e) {}
 const nw = nx ? dsWhen(nx.w) : null;
 const days = k => daysBetween(tk, k), dtxt = n => n < 0 ? -n + 'd late' : n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n + ' days';
 const tile = k => { const g = A.filter(x => x.k === k), f = g.find(x => x.due >= tk) || g[0];
  let big, sub, n = null;
  if (k === 'diss' && (!f || (nw && nw.k && (!f || nw.k < f.due)))) { big = nx ? clip(nx.t, 34) : 'All done'; n = nw && nw.k ? days(nw.k) : null; sub = nw ? (n != null && n >= 0 && n <= 60 ? dtxt(n) : nw.lab.replace(/ \(Year \d\)$/, '')) : 'Open your tracker'; }
  else if (f) { big = clip(f.t, 34); n = days(f.due); sub = dtxt(n); }
  else { big = 'Nothing due'; sub = 'next 30 days'; }
  const pct = n == null ? 0 : Math.max(4, Math.min(100, 100 - n / 30 * 100));
  return `<button type="button" class="dlti ${DLF === k ? 'on' : ''}" data-x="dlFil" data-f="${k}" style="--c:${DLK[k][1]}" aria-pressed="${DLF === k}"><span class="dltl"><svg viewBox="0 0 24 24" aria-hidden="true">${DLICON[k]}</svg>${DLK[k][0]}${g.length ? `<em>${g.length}</em>` : ''}</span><b>${esc(big)}</b><small class="${n != null && n < 0 ? 'over' : n != null && n <= 2 ? 'hot' : ''}">${esc(sub)}</small><i class="tb"><i style="width:${Math.round(pct)}%"></i></i></button>`; };
 const grp = [['Overdue', x => x.due < tk], ['This week', x => x.due >= tk && x.due <= addDays(tk, 7)], ['Later this month', x => x.due > addDays(tk, 7)]];
 const row = x => { const n = days(x.due), k = DLK[x.k], tick = x.k === 'course' || x.k === 'diss';
  return `<div class="dlr" style="--c:${k[1]}">${tick ? `<button class="dlt" data-x="dlTick" data-k="${x.k}" data-id="${esc(x.id)}" data-c="${esc(x.c || '')}" aria-label="Mark done: ${esc(x.t)}"></button>` : `<span class="dlt ms" aria-hidden="true"></span>`}<button class="dlb" data-x="dlGo" data-k="${x.k}" data-id="${esc(x.id)}" data-c="${esc(x.c || '')}"><b>${esc(x.t)}</b><span><em>${esc(k[0])}</em>${esc(x.sub)}</span></button><span class="dln ${n < 0 ? 'over' : n <= 2 ? 'hot' : n <= 7 ? 'soon' : ''}">${dtxt(n)}<small>${esc(fromKey(x.due).toLocaleDateString('en-US', {month:'short', day:'numeric'}))}${x.time ? ' \u00b7 ' + esc(fmtT(toMin(x.time))) : ''}</small></span></div>`; };
 el.innerHTML = `<div class="ch"><h2>Deadlines ahead</h2>${DLF !== 'all' ? '<button class="linkb" data-x="dlFil" data-f="all">Show all</button>' : `<span>${A.length ? A.length + ' in the next 30 days' : 'Nothing due soon'}</span>`}</div>
 <div class="dltiles">${DLORDER.map(tile).join('')}</div>
 ${L.length ? grp.map(([lab, f]) => { const g = L.filter(f), cap = lab === 'Later this month' ? 5 : 8; return g.length ? `<div class="dlg"><small class="${lab === 'Overdue' ? 'over' : ''}">${lab}</small>${g.slice(0, cap).map(row).join('')}${g.length > cap ? `<p class="note" style="margin:4px 0 0">${g.length - cap} more in Studies</p>` : ''}</div>` : ''; }).join('') : `<p class="empty dlempty">${DLF === 'diss' && nx ? 'No firm dissertation deadline in the next 30 days. Next step: ' + esc(nx.t) + (nw ? ' (' + esc(nw.lab) + ')' : '') + '.' : 'Nothing due in the next 30 days.'}</p>`}`;
};
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=dlGo][data-k=app]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 const go = () => { STU.tab = 'apps'; STU.open = 'r:' + b.dataset.id; renderStudies(); scrollTo({top:0}); };
 if (page !== 'studies') { location.hash = '#studies'; setTimeout(go, 150); } else go();
}, true);
/* ---------- Ask: more useful and easier to start ---------- */
const WRITE_RX = /\b(draft|write|rewrite|re-write|polish|proofread|edit|paraphrase|summari[sz]e this|summari[sz]e the following|translate|outline|brainstorm|explain|quiz me|flashcards?|email|letter|cover letter|abstract for|caption|improve this|shorten|simplify)\b/i;
const ASK_CARDS = [
 ['Plan', '#14838c', '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>', [['Plan the rest of my day', 'Plan the rest of today around my prayer times, open tasks and deadlines. Suggest time blocks.'], ['What should I work on now?', 'Given my tasks, deadlines and the time now, what should I work on next and why?'], ['Study plan for this week', 'Make a study plan for this week from my course, manuscript, application and dissertation deadlines.']]],
 ['Studies', '#c2410c', '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>', [['Break down my next dissertation step', 'Break my next dissertation milestone into small steps I can do this month.'], ['Explain a concept', 'Explain simply, with an example: ', 1], ['Quiz me', 'Quiz me with 5 questions, one at a time, on: ', 1]]],
 ['Write', '#7a5af0', '<path d="M4 20h4L19 9l-4-4L4 16z"/>', [['Draft an email', 'Draft a short, polite email to my advisor about: ', 1], ['Improve my writing', 'Improve this paragraph for clarity and flow, keep my meaning: ', 1], ['Outline an abstract', 'Outline a structured abstract (background, methods, results, conclusion) for a study on: ', 1]]],
 ['Evidence', '#3a6df0', '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', [['Find evidence on a topic', 'What does the research say about: ', 1, 'evidence'], ['Mobile health for cancer symptoms', 'What does the evidence say about mobile health apps for cancer symptom management?', 0, 'evidence']]],
 ['Deen', '#0f9d6b', '<path d="M12 3a7 7 0 1 0 7 9 6 6 0 1 1-7-9z"/>', [['A dua before studying', 'Share a short dua for studying or seeking knowledge, with its source.', 0, 'evidence'], ['Hadith on seeking knowledge', 'Share an authentic hadith about seeking knowledge, with its source.', 0, 'evidence']]],
 ['Review', '#d4a24a', '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>', [['How did my week go?', 'How did my week go?'], ['My best habits', 'Which habits am I keeping best, and where am I slipping?']]]
];
function askStart() {
 const nm = String(S.settings.name || '').trim().split(/\s+/)[0], tk = todayKey(), D = day(tk), open = (D.tasks || []).filter(t => !t.done).length;
 let dl = []; try { dl = dlItems().filter(x => x.due >= tk && x.due <= addDays(tk, 7)); } catch (e) {}
 let nx = null; try { nx = dsNext(); } catch (e) {}
 const chips = [open ? [open + ' open task' + (open === 1 ? '' : 's') + ' today', 'What should I do first among my open tasks today?'] : ['Plan my day', 'Plan the rest of today around my prayer times, deadlines and classes. Suggest time blocks.'], [dl.length + ' deadline' + (dl.length === 1 ? '' : 's') + ' this week', "What's due this week, and how should I pace it?"], nx ? ['Next: ' + clip(nx.t, 30), 'Help me get started on my next dissertation step: ' + nx.t + '.'] : null].filter(Boolean);
 return `<div class="askst"><div class="askhi"><b>${nm ? 'Assalamu alaikum, ' + esc(nm) + '.' : 'Assalamu alaikum.'}</b><span>I know your tasks, prayer times, deadlines, courses, manuscripts, applications and dissertation steps. Ask me to plan, write, explain or find evidence.</span></div>
 <div class="askchips">${chips.map(c => `<button data-x="askGo" data-q="${esc(c[1])}">${esc(c[0])}</button>`).join('')}</div>
 <div class="askcards">${ASK_CARDS.map(g => `<section class="askcard" style="--c:${g[1]}"><h3><i><svg viewBox="0 0 24 24" aria-hidden="true">${g[2]}</svg></i>${g[0]}</h3>${g[3].map(p => `<button data-x="${p[2] ? 'askFill' : 'askGo'}" data-q="${esc(p[1])}" data-m="${p[3] || ''}">${esc(p[0])}${p[2] ? '<em>\u2026</em>' : ''}</button>`).join('')}</section>`).join('')}</div>
 ${SEC.has('aikey') ? '' : '<p class="askkey">To start, add a free Groq key in Settings, AI assistant. <a href="#settings" onclick="window.SOPEN=\'ai\'">Open Settings</a></p>'}</div>`;
}
function aiSetMode(m) { aiMode = m; $$('.aimode button').forEach(x => x.classList.toggle('on', x.dataset.am === m)); }
var _ar56 = aiRender;
aiRender = function () {
 _ar56.apply(this, arguments);
 const log = $('#aiLog'); if (!log) return;
 if (!CHAT.length) { log.innerHTML = askStart(); $('#aiSugg').innerHTML = ''; log.scrollTop = 0; return; }
 const ans = CHAT.filter(m => m.r === 'a' && !m.busy && m.c);
 [...log.querySelectorAll('.am.a')].filter(x => !x.querySelector('.aidots')).forEach((el, i) => { const m = ans[i]; if (!m) return; const ix = CHAT.indexOf(m);
  el.insertAdjacentHTML('beforeend', `<div class="amact"><button data-x="aiCopy" data-i="${ix}" aria-label="Copy answer"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg><span>Copy</span></button><button data-x="aiRetry" data-i="${ix}" aria-label="Ask again"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg><span>Retry</span></button><button data-x="aiToTask" data-i="${ix}" aria-label="Add to today's tasks"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add as task</span></button></div>`); });
 if (CHAT.length && !aiBusy) { const last = [...CHAT].reverse().find(m => m.r === 'u'); const fu = /plan|day|week|schedule/i.test(last ? last.c : '') ? ['Turn that into time blocks for today', 'Make it shorter'] : /email|draft|write|paragraph/i.test(last ? last.c : '') ? ['Make it more formal', 'Make it shorter'] : ['Explain that more simply', 'What should I do next?']; $('#aiSugg').innerHTML = fu.map(s => `<button data-act="aiSug">${esc(s)}</button>`).join(''); }
};
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=askGo],[data-x=askFill],[data-x=aiCopy],[data-x=aiRetry],[data-x=aiToTask],[data-x=aiNew]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 const x = b.dataset.x, inp = $('#aiIn');
 if (x === 'aiNew') { CHAT = []; try { SEC.del('chat'); } catch (er) {} aiSetMode('auto'); aiRender(); if (inp) inp.focus(); return; }
 if (x === 'askGo') { if (b.dataset.m) aiSetMode(b.dataset.m); aiAsk(b.dataset.q); return; }
 if (x === 'askFill') { if (b.dataset.m) aiSetMode(b.dataset.m); inp.value = b.dataset.q; inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); inp.dispatchEvent(new Event('input', {bubbles:true})); return; }
 const m = CHAT[+b.dataset.i]; if (!m) return;
 if (x === 'aiCopy') { const t = m.c; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied'), () => { const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); toast('Copied'); } catch (er) {} ta.remove(); }); return; }
 if (x === 'aiRetry') { const i = CHAT.indexOf(m), q = [...CHAT.slice(0, i)].reverse().find(y => y.r === 'u'); if (!q) return; CHAT.splice(i, 1); const qi = CHAT.lastIndexOf(q); if (qi > -1) CHAT.splice(qi, 1); aiAsk(q.c); return; }
 if (x === 'aiToTask') { const first = String(m.c).split('\n').map(s => s.replace(/^[\s#*\-\d.)]+/, '').replace(/\*\*/g, '').trim()).find(Boolean) || 'Follow up'; const tk = todayKey(); newTask(tk, clip(first, 140)); touch('d' + tk); try { renderToday(); } catch (er) {} toast('Added to today: ' + clip(first, 40)); return; }
}, true);
/* the assistant now also sees Studies: courses, manuscripts, applications and the dissertation */
var _snap56 = aiSnapshot;
aiSnapshot = function () {
 let s = _snap56.apply(this, arguments); const out = [], tk = todayKey();
 try { const cs = coursesL().filter(c => c.sem === curSem()); if (cs.length) { out.push('\nCOURSES THIS SEMESTER (' + curSem() + ')'); cs.slice(0, 8).forEach(c => { const it = (c.items || []).filter(i => !i.done && i.due && i.due >= addDays(tk, -7)).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 5); out.push('- ' + (c.code ? c.code + ' ' : '') + clip(c.title || '', 50) + (c.meets ? ' | meets ' + c.meets : '') + (it.length ? ' | due: ' + it.map(i => clip(i.t, 50) + ' ' + i.due).join('; ') : '')); }); } } catch (e) {}
 try { const ms = mssL().filter(m => MSTAGES.indexOf(m.stage) < 8); if (ms.length) { out.push('\nMANUSCRIPTS'); ms.slice(0, 8).forEach(m => out.push('- ' + clip(m.title, 80) + ' | ' + (m.stage || '') + (m.due ? ' | due ' + m.due : '') + (m.venue ? ' | ' + clip(m.venue, 40) : '') + (m.next ? ' | next: ' + clip(m.next, 60) : ''))); } } catch (e) {}
 try { const d = dsS(), L = dsList().filter(m => m.ph !== 'ann' && !d.done[m.id]).map(m => ({m, w:dsWhen(m.w)})).filter(x => x.w && x.w.k && x.w.k >= tk).slice(0, 6); if (L.length) { out.push('\nDISSERTATION (next steps, ' + (dsOwner() ? 'U-M School of Nursing 4-year plan' : 'own plan') + ')'); L.forEach(x => out.push('- ' + x.m.t + ' | target ' + x.w.k + (x.m.dl ? ' | firm deadline' : '') + (x.m.by ? ' | ' + x.m.by.replace('R', 'Rackham ').replace('N', 'School of Nursing').trim() : ''))); } } catch (e) {}
 return (s + '\n' + out.join('\n')).slice(0, 11000);
};

/* ===================== v57: completed courses, coursework record, course steps sync ===================== */
const semKey57 = s => { const m = String(s || '').match(/^(Winter|Spring\/Summer|Summer|Spring|Fall)\s+(\d{4})$/); if (!m) return 99999; return +m[2] * 10 + ({Winter:1, Spring:2, 'Spring/Summer':2, Summer:3, Fall:4})[m[1]]; };
const cCr = c => { const n = parseFloat(c.cr); return isFinite(n) ? n : 0; };
function crRecord() {
 const L = coursesL(), done = L.filter(c => c.done), sems = [...new Set(L.map(c => c.sem).filter(Boolean))].sort((a, b) => semKey57(a) - semKey57(b));
 return {L, done, sems, cr:done.reduce((s, c) => s + cCr(c), 0), plan:L.filter(c => !c.done).reduce((s, c) => s + cCr(c), 0)};
}
var CRREC = false;
function crCard() {
 const R = crRecord(); if (!R.L.length) return '';
 if (!R.done.length && !R.L.some(c => c.cr != null)) return '';
 return `<section class="card crrec ${CRREC ? 'open' : ''}"><button class="crhd" data-x="crTog" aria-expanded="${CRREC}"><span><b>Coursework record</b><small>${R.done.length} course${R.done.length === 1 ? '' : 's'} completed \u00b7 ${R.cr} credit${R.cr === 1 ? '' : 's'}${R.plan ? ' \u00b7 ' + R.plan + ' in progress or planned' : ''}</small></span><strong>${R.cr}<em>credits</em></strong><i aria-hidden="true">${CRREC ? '\u2212' : '+'}</i></button>
 ${CRREC ? `<div class="crlist">${R.sems.map(s => { const cs = R.L.filter(c => c.sem === s), d = cs.filter(c => c.done); return `<div class="crsem"><div class="crsemh"><b>${esc(s)}</b><span>${d.length === cs.length ? 'Completed' : d.length + ' of ' + cs.length + ' completed'} \u00b7 ${cs.reduce((a, c) => a + cCr(c), 0)} cr</span></div>${cs.map(c => `<button class="crrow ${c.done ? 'crdn' : ''}" data-x="stOpenC" data-id="${c.id}"><i aria-hidden="true">${c.done ? icon('check') : ''}</i><span><b>${esc(c.code || '')}</b> ${esc(c.title || '')}${c.elective ? ' <em>' + esc(c.elective) + '</em>' : ''}</span><small>${c.cr != null ? esc(String(c.cr)) + ' cr' : ''}</small></button>`).join('')}</div>`; }).join('')}<p class="note" style="margin:8px 0 0">Mark a course complete from its page. Credits come from each course; edit them there.</p></div>` : ''}</section>`;
}
var _cv57 = coursesView;
coursesView = function () {
 const r = _cv57.apply(this, arguments);
 try {
  const body = $('#stBody'); if (!body) return r;
  body.querySelectorAll('.ccard[data-id]').forEach(el => { const c = coursesL().find(x => x.id === el.dataset.id); if (!c || !c.done) return; el.classList.add('cdone'); const top = el.querySelector('.cctop'); if (top && !top.querySelector('.ccdn')) top.insertAdjacentHTML('beforeend', '<span class="ccdn">Completed</span>'); const f = el.querySelector('.ccfoot'); if (f) f.innerHTML = `<span>Completed${c.doneOn ? ' ' + esc(niceDay(c.doneOn)) : ''}</span><span>${c.cr != null ? esc(String(c.cr)) + ' credit' + (cCr(c) === 1 ? '' : 's') : ''}</span>`; });
  const sem = curSem(), cs = coursesL().filter(c => c.sem === sem);
  if (cs.length && cs.every(c => c.done)) { const st = body.querySelector('.ststats'); if (st) st.outerHTML = `<div class="ststats crdone"><div><b>${icon('check')}</b><span>${esc(sem)} completed</span></div><div><b>${cs.reduce((a, c) => a + cCr(c), 0)}</b><span>credits this semester</span></div><div><b>${crRecord().cr}</b><span>credits so far</span></div></div>`; }
  const tp = body.querySelector('.topics'); if (tp) tp.insertAdjacentHTML('afterend', crCard());
 } catch (e) { console.error('cv57', e); }
 return r;
};
var _crv57 = courseView;
courseView = function (c) {
 const r = _crv57.apply(this, arguments);
 try {
  const body = $('#stBody'); if (!body) return r;
  body.insertAdjacentHTML('afterbegin', `<div class="cdbar ${c.done ? 'on' : ''}"><button class="btn sm ${c.done ? '' : 'p'}" data-x="cDone" data-id="${c.id}" aria-pressed="${!!c.done}">${c.done ? icon('check') + ' Completed' + (c.doneOn ? ' ' + esc(niceDay(c.doneOn)) : '') : 'Mark course complete'}</button><label>Credits<input type="number" min="0" max="12" step="0.5" value="${c.cr != null ? esc(String(c.cr)) : ''}" data-ccr="${c.id}" aria-label="Credits"></label>${c.done ? '<button class="linkb" data-x="cDone" data-id="' + c.id + '">Undo</button>' : ''}</div>`);
 } catch (e) { console.error('crv57', e); }
 return r;
};
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=cDone],[data-x=crTog]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'crTog') { CRREC = !CRREC; renderStudies(); return; }
 const c = coursesL().find(x => x.id === b.dataset.id); if (!c) return;
 c.done = !c.done; c.doneOn = c.done ? todayKey() : '';
 if (c.done) { try { burstAt(b, 20); chime(false); } catch (er) {} buzz(10); toast((c.code || c.title) + ' marked complete. Masha Allah'); }
 dsAutoCourses(); touch('settings'); renderStudies(); try { newToday(); } catch (er) {}
}, true);
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.ccr) return; const c = coursesL().find(x => x.id === t.dataset.ccr); if (!c) return; const v = t.value.trim(); c.cr = v === '' ? null : Math.max(0, Math.min(12, parseFloat(v) || 0)); touch('settings'); });
/* dissertation course steps tick themselves when every course in that term is complete */
const DS_TERM = {y1f:['Fall', 1], y1w:['Winter', 1], y1s:['Spring/Summer', 1], y2f:['Fall', 2], y2w:['Winter', 2], y2s:['Spring/Summer', 2]};
function dsAutoCourses() {
 try {
  if (!dsOwner()) return false; const d = dsS(); if (!d.start) return false; const y0 = +d.start.slice(0, 4); d.auto = d.auto || {}; let ch = false;
  Object.entries(DS_TERM).forEach(([id, [t, n]]) => { const sem = t + ' ' + (t === 'Fall' ? y0 + n - 1 : y0 + n), cs = coursesL().filter(c => c.sem === sem && !/peer seminar/i.test(c.title || '')), all = cs.length && cs.every(c => c.done);
   if (all && !d.done[id] && !d.auto[id]) { d.done[id] = todayKey(); d.auto[id] = 'on'; ch = true; }
   else if (!all && d.auto[id] === 'on' && d.done[id]) { delete d.done[id]; delete d.auto[id]; ch = true; } });
  if (ch) touch('settings'); return ch;
 } catch (e) { return false; }
}
var _rs57 = renderStudies; renderStudies = function () { dsAutoCourses(); return _rs57.apply(this, arguments); };
var _snap57 = aiSnapshot;
aiSnapshot = function () { let s = _snap57.apply(this, arguments); try { const R = crRecord(); if (R.done.length) s += '\n\nCOMPLETED COURSES (' + R.cr + ' credits): ' + R.done.sort((a, b) => semKey57(a.sem) - semKey57(b.sem)).map(c => (c.code || '') + ' ' + clip(c.title || '', 40) + ' (' + c.sem + (c.cr != null ? ', ' + c.cr + ' cr' : '') + ')').join('; '); } catch (e) {} return s.slice(0, 12000); };

/* ===================== v58: day view timeline ===================== */
var TLV = (() => { try { return localStorage.getItem('tlv') || 'day'; } catch (e) { return 'day'; } })();
const TLPPM = () => innerWidth < 700 ? 0.9 : 1.0;
function tlItems() {
 const D = day(sel), colOf = b => (CATS.find(c => c[0] === b.c) || CATS[0])[1];
 const A = [...D.blocks.map(b => ({k:'b', id:b.id, t:b.t, s:b.s, e:b.e, c:colOf(b), cat:b.c})), ...calEvents(sel).filter(e => !e.allDay).map(e => ({k:'g', id:'g' + e.id, t:e.t, s:e.s, e:e.e, c:e.color || '#4285f4', cat:'Calendar', url:e.url})), ...D.tasks.filter(t => t.at != null).map(t => ({k:'t', id:t.id, t:t.text, s:t.at, e:t.at + (t.dur || TDUR), c:t.done ? 'var(--mute)' : 'var(--teal)', cat:'Task', done:t.done}))].filter(x => x.e > x.s).sort((a, b) => a.s - b.s || (b.e - b.s) - (a.e - a.s));
 const ends = []; A.forEach(x => { let l = ends.findIndex(e => e <= x.s); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = x.e; x.lane = l; });
 A.forEach(x => { x.lanes = Math.max(1, ...A.filter(y => y.s < x.e && x.s < y.e).map(y => y.lane + 1)); });
 return A;
}
function tlPrayers() { if (!PT) return []; return PRAYERS.map(n => ({n, m:ptMin(n)})).filter(p => p.m != null); }
function tlNowLine() {
 const box = $('#tlv'); if (!box) return;
 const {wake, sleep} = S.settings, nm = nowMin(), isT = sel === todayKey(), ppm = TLPPM(), y = (nm - wake * 60) * ppm;
 const ln = box.querySelector('.tlnow'), past = box.querySelector('.tlpast');
 const on = isT && nm >= wake * 60 && nm <= sleep * 60;
 if (ln) { ln.hidden = !on; ln.style.top = y + 'px'; const lb = ln.querySelector('b'); if (lb) lb.textContent = fmtT(nm); }
 if (past) past.style.height = (on ? y : isT && nm > sleep * 60 ? (sleep - wake) * 60 * ppm : 0) + 'px';
 box.querySelectorAll('.tlb').forEach(el => { const s = +el.dataset.s, e = +el.dataset.e; el.classList.toggle('past', isT && nm >= e); el.classList.toggle('cur', isT && nm >= s && nm < e); const u = el.querySelector('.tlprog s'); if (u) u.style.width = (isT && nm >= s && nm < e ? Math.round((nm - s) / (e - s) * 100) : 0) + '%'; });
}
function timeline() {
 const host = $('#dayline'); if (!host) return;
 const {wake, sleep} = S.settings, ppm = TLPPM(), H = (sleep - wake) * 60 * ppm, isT = sel === todayKey(), nm = nowMin();
 const A = tlItems(), P = tlPrayers().filter(p => p.m > wake * 60 && p.m < sleep * 60);
 const Y = m => (Math.max(wake * 60, Math.min(sleep * 60, m)) - wake * 60) * ppm;
 let hrs = ''; for (let h = wake; h <= sleep; h++) hrs += `<div class="tlh" style="top:${(h - wake) * 60 * ppm}px"><span>${h % 24 === 0 ? '12 am' : fmtT(h * 60).replace(':00', '')}</span></div>`;
 const prl = P.map(p => `<div class="tlp" style="top:${Y(p.m)}px;--c:${WC[winOfPrayer(p.n.toLowerCase())]}"><span>${p.n} ${fmtT(p.m)}</span></div>`).join('');
 const blk = A.map(x => {
  const top = Y(x.s), h = Math.max(22, Y(x.e) - top - 2), w = 100 / x.lanes, inP = P.filter(p => p.m > x.s && p.m < x.e), short = h < 44;
  const meta = `${fmtT(x.s)} \u2013 ${fmtT(x.e)} \u00b7 ${dur(x.e - x.s)}`;
  const chips = inP.length && !short ? `<p class="tlchips">${inP.map(p => `<em style="--c:${WC[winOfPrayer(p.n.toLowerCase())]}">${p.n} ${fmtT(p.m)}</em>`).join('')}</p>` : '';
  const attrs = x.k === 'b' ? `data-act="eb" data-id="${esc(x.id)}"` : x.k === 't' ? `data-act="tMenu" data-id="${esc(x.id)}"` : '';
  const tag = x.k === 'g' ? 'a' : 'button', href = x.k === 'g' ? ` href="${esc(httpsOnly(x.url || ''))}" target="_blank" rel="noopener"` : ' type="button"';
  return `<${tag}${href} class="tlb k${x.k} ${short ? 'short' : ''} ${x.done ? 'done' : ''}" ${attrs} data-s="${x.s}" data-e="${x.e}" style="top:${top}px;height:${h}px;left:calc(${x.lane * w}% + 2px);width:calc(${w}% - 4px);--c:${x.c}" title="${esc(x.t)}, ${esc(meta)}${inP.length ? ', crosses ' + inP.map(p => p.n).join(' and ') : ''}"><b>${esc(x.t)}</b><span>${short ? fmtT(x.s) + (inP.length ? ' \u00b7 ' + inP.map(p => p.n).join(', ') : '') : esc(meta) + (x.k === 'g' ? ' \u00b7 Calendar' : x.k === 't' ? ' \u00b7 Task' : '')}</span>${chips}${!short && x.k !== 't' ? '<i class="tlprog"><s></s></i>' : ''}</${tag}>`;
 }).join('');
 const free = (() => { if (!isT) return ''; const n = A.filter(x => !x.done).find(x => x.s > nm), cur = A.find(x => nm >= x.s && nm < x.e); return cur ? '' : n ? `Free until ${fmtT(n.s)}` : ''; })();
 host.innerHTML = `<div class="tlbar"><div class="seg2" role="radiogroup" aria-label="View"><button data-x="tlView" data-v="day" class="${TLV === 'day' ? 'on' : ''}" aria-pressed="${TLV === 'day'}">Day view</button><button data-x="tlView" data-v="list" class="${TLV === 'list' ? 'on' : ''}" aria-pressed="${TLV === 'list'}">List</button></div>${free ? `<span class="tlfree">${free}</span>` : ''}</div>
 ${TLV === 'day' ? `<div class="tlscroll" id="tlscroll"><div class="tlv" id="tlv" style="height:${H}px" data-x="tlTap" aria-label="Your day from ${fmtT(wake * 60)} to ${fmtT(sleep * 60)}. Tap an empty time to add a block.">${hrs}<div class="tlpast"></div>${prl}<div class="tlcol">${blk}</div><div class="tlnow" hidden><b></b></div></div></div>${A.length ? '' : '<p class="note tlhint">Tap an empty time to add a block, or type one in Tasks, like "write 10am for 3 hours".</p>'}` : ''}`;
 const ag = $('#agenda'); if (ag) ag.hidden = TLV === 'day';
 tlNowLine();
 if (TLV === 'day' && !timeline.scrolled) { const sc = $('#tlscroll'); if (sc) { const target = isT ? Y(nm) - 120 : (A[0] ? Y(A[0].s) - 40 : 0); sc.scrollTop = Math.max(0, target); timeline.scrolled = true; } }
}
dayline = timeline;
setInterval(() => { try { if (page === 'today') tlNowLine(); } catch (e) {} }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) try { tlNowLine(); } catch (e) {} });
window.addEventListener('click', e => {
 const v = e.target.closest('[data-x=tlView]');
 if (v) { e.preventDefault(); e.stopImmediatePropagation(); TLV = v.dataset.v; try { localStorage.setItem('tlv', TLV); } catch (er) {} timeline.scrolled = false; timeline(); return; }
 const box = e.target.closest('#tlv'); if (!box || e.target.closest('.tlb')) return;
 e.preventDefault(); e.stopImmediatePropagation();
 const r = box.getBoundingClientRect(), m = S.settings.wake * 60 + (e.clientY - r.top) / TLPPM(), s = Math.max(S.settings.wake * 60, Math.min(S.settings.sleep * 60 - 30, Math.floor(m / 15) * 15));
 resetB(); $('#bs').value = toVal(s); $('#be').value = toVal(Math.min(S.settings.sleep * 60, s + 60)); $('#bdet').open = true; $('#bt').scrollIntoView({block:'center', behavior:'smooth'}); $('#bt').focus({preventScroll:true});
}, true);

/* ===================== v58: + New menus, renewals ===================== */
const NEWSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
function stHead(title, sub, k) { return `<div class="sthead"><div><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div><button class="btn p sm stnew" data-x="stNewMenu" data-k="${k}" aria-haspopup="dialog">${NEWSVG}New</button></div>`; }
var _cv58 = coursesView;
coursesView = function () {
 const r = _cv58.apply(this, arguments);
 try { const b = $('#stBody'); if (!b) return r; const add = b.querySelector('.stadd'); if (add) add.remove(); const sem = curSem(), n = coursesL().filter(c => c.sem === sem).length;
  b.insertAdjacentHTML('afterbegin', stHead(sem + ' courses', n ? n + ' course' + (n === 1 ? '' : 's') : 'No courses yet', 'c'));
  if (!n && !b.querySelector('.stempty')) { const tp = b.querySelector('.crrec') || b.querySelector('.topics'); (tp || b.firstElementChild).insertAdjacentHTML('afterend', `<div class="stempty"><p>No courses in ${esc(sem)} yet.</p><button class="btn p sm" data-x="stNewMenu" data-k="c">${NEWSVG}Add a course</button></div>`); } } catch (e) { console.error('cv58', e); }
 return r;
};
var _mv58 = mssView;
mssView = function () {
 const r = _mv58.apply(this, arguments);
 try { const b = $('#stBody'); if (!b) return r; const add = b.querySelector('.stadd'); if (add) add.remove(); const ms = mssL(), act = ms.filter(m => MSTAGES.indexOf(m.stage) < 8).length;
  b.insertAdjacentHTML('afterbegin', stHead('Manuscripts', ms.length ? act + ' in progress \u00b7 ' + ms.length + ' total' : 'No manuscripts yet', 'm')); } catch (e) { console.error('mv58', e); }
 return r;
};
function stProxy(x) { const t = document.createElement('button'); t.type = 'button'; t.dataset.x = x; t.hidden = true; ($('#stBody') || document.body).appendChild(t); t.click(); t.remove(); }
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=stNewMenu],[data-x=stNewPick]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 if (b.dataset.x === 'stNewPick') { closeSheet(); const go = b.dataset.go; setTimeout(() => stProxy(go), 30); return; }
 const k = b.dataset.k, opt = (go, ic, t, d) => `<button class="nmopt" data-x="stNewPick" data-go="${go}"><i>${ic}</i><span><b>${t}</b><small>${d}</small></span><em aria-hidden="true">\u203a</em></button>`;
 const up = '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>', pen = '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>', imp = '<svg viewBox="0 0 24 24"><path d="M5 21V4h11l-2 4 2 4H5"/></svg>';
 if (k === 'c') sheet('Add a course', `<div class="nmlist">${opt('stAi', up, 'From a syllabus', 'Upload or paste the syllabus; the app reads the schedule, assignments and due dates')}${opt('stCourseNew', pen, 'By hand', 'Type the course code, title, meeting days and room')}</div>`, 'nmsheet');
 else { const R = (S.settings.research || []).filter(r => r.type === 'article' && !mssL().some(m => m.rid === r.id)); sheet('Add a manuscript', `<div class="nmlist">${opt('stMsNew', pen, 'New manuscript', 'Title, target journal, due date and sections')}${R.length ? opt('stMsImport', imp, 'From my research pipeline', R.length + ' article' + (R.length === 1 ? '' : 's') + ' not yet in Manuscripts') : ''}</div>`, 'nmsheet'); }
}, true);
/* research ethics and PEERRS: done from your courses, with a renew-by date you set */
const DS_COURSE = {rcr:/^NURS\s*803$/i};
const DS_RENEW = ['rcr', 'peerrs'];
var _dac58 = dsAutoCourses;
dsAutoCourses = function () {
 let ch = _dac58.apply(this, arguments);
 try { if (!dsOwner()) return ch; const d = dsS(); d.auto = d.auto || {};
  Object.entries(DS_COURSE).forEach(([id, rx]) => { const c = coursesL().find(x => rx.test(String(x.code || '').trim()) && x.done);
   if (c && !d.done[id] && !d.auto[id]) { d.done[id] = c.doneOn || todayKey(); d.auto[id] = 'on'; ch = true; }
   else if (!c && d.auto[id] === 'on' && d.done[id]) { delete d.done[id]; delete d.auto[id]; ch = true; } });
  if (ch) touch('settings'); } catch (e) {}
 return ch;
};
var _dv58 = dissView;
dissView = function () {
 try { dsAutoCourses(); } catch (e) {}
 const r = _dv58.apply(this, arguments);
 try { const d = dsS(); d.renew = d.renew || {}; const tk = todayKey();
  DS_RENEW.forEach(id => { const el = $('#ds-' + id); if (!el) return; const rv = d.renew[id];
   if (rv) { const w = el.querySelector('.dswhen'); if (w) { const n = daysBetween(tk, rv); w.insertAdjacentHTML('afterend', `<span class="dsren ${n < 0 ? 'over' : n <= 60 ? 'soon' : ''}">${n < 0 ? 'Renewal overdue' : 'Renew by ' + esc(dsNd(rv))}</span>`); } }
   const dd = el.querySelector('.dsd'); if (dd) { const via = id === 'rcr' && d.auto && d.auto.rcr === 'on' ? '<p class="dsvia">Done through NURS 803 in your completed courses.</p>' : ''; dd.insertAdjacentHTML('afterbegin', via); dd.querySelector('.xlab').insertAdjacentHTML('beforebegin', `<label class="xlab dsrenl">Certificate renew-by date<input type="date" data-ds-renew="${id}" value="${esc(rv || '')}"><small>Training certificates expire. Set the date on yours and Today will remind you a month before.</small></label>`); } });
 } catch (e) { console.error('dv58', e); }
 return r;
};
document.addEventListener('change', e => { const t = e.target; if (!t.dataset || !t.dataset.dsRenew) return; const d = dsS(); d.renew = d.renew || {}; if (t.value) d.renew[t.dataset.dsRenew] = t.value; else delete d.renew[t.dataset.dsRenew]; touch('settings'); toast(t.value ? 'Renewal date saved' : 'Renewal date removed'); dissView(); try { newToday(); } catch (er) {} });
var _dli58 = dlItems;
dlItems = function () {
 const out = _dli58.apply(this, arguments);
 try { const d = dsS(), tk = todayKey(), lim = addDays(tk, 30); Object.entries(d.renew || {}).forEach(([id, k]) => { if (k >= addDays(tk, -30) && k <= lim) { const m = dsList().find(x => x.id === id); out.push({k:'ren', id, t:'Renew: ' + (m ? m.t : id), sub:'Certificate renewal', due:k}); } }); } catch (e) {}
 return out.sort((a, b) => (a.due + (a.time || '')).localeCompare(b.due + (b.time || '')));
};
DLK.ren = ['Renewal', '#c2410c'];
window.addEventListener('click', e => {
 const b = e.target.closest('[data-x=dlGo][data-k=ren]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
 const id = b.dataset.id, go = () => { STU.tab = 'diss'; STU.open = ''; const m = dsList().find(y => y.id === id); if (m) { DSF = 'all'; DSPH = m.ph; DSOPEN[id] = true; } renderStudies(); setTimeout(() => { const el = $('#ds-' + id); if (el) el.scrollIntoView({block:'center', behavior:'smooth'}); }, 120); };
 if (page !== 'studies') { location.hash = '#studies'; setTimeout(go, 150); } else go();
}, true);

/* ===================== v59: Daily quiz in Studies, health research question bank ===================== */
Object.assign(SRC, {
 r_cdc3s2:['CDC, Principles of Epidemiology, Lesson 3, Section 2', 'https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/lesson3/section2.html'],
 r_cdc3sum:['CDC, Principles of Epidemiology, Lesson 3 summary', 'https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/lesson3/summary.html'],
 r_cdc3qa:['CDC, Principles of Epidemiology, Lesson 3 quiz answers', 'https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/lesson3/quizanswers.html'],
 r_cdc1s7:['CDC, Principles of Epidemiology, Lesson 1, Section 7', 'https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/lesson1/section7.html'],
 r_cdc:['CDC, Principles of Epidemiology in Public Health Practice', 'https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/index.html'],
 r_fem8:['CDC Field Epidemiology Manual, Chapter 8', 'https://www.cdc.gov/field-epi-manual/php/chapters/analyze-interpret-data.html'],
 r_asa:['Wasserstein & Lazar (2016), The ASA Statement on p-Values', 'https://doi.org/10.1080/00031305.2016.1154108'],
 r_nihct:['NIH, Definition of a Clinical Trial', 'https://grants.nih.gov/policy-and-compliance/policy-topics/clinical-trials/definition'],
 r_nlm:['NLM, Questions about NIH scores', 'https://www.nlm.nih.gov/ep/FAQScores.html'],
 r_srf:['NIH eRA, Scoring under the Simplified Review Framework', 'https://www.era.nih.gov/erahelp/iar_rev/Content/IAR_ReviewersHelp/6_submit_crit-scores/new_business_process/NIH-Overview.htm'],
 r_f31:['NIH Research Training, F31 fellowship', 'https://researchtraining.nih.gov/programs/fellowships/F31'],
 r_dms:['NIH, Data Management & Sharing Policy overview', 'https://sharing.nih.gov/data-management-and-sharing-policy/about-data-management-and-sharing-policies/data-management-and-sharing-policy-overview'],
 r_icmje:['ICMJE, Defining the Role of Authors and Contributors', 'https://www.icmje.org/recommendations/browse/roles-and-responsibilities/defining-the-role-of-authors-and-contributors.html'],
 r_belmont:['HHS OHRP, The Belmont Report', 'https://www.hhs.gov/ohrp/regulations-and-policy/belmont-report/read-the-belmont-report/index.html'],
 r_equator:['EQUATOR Network, reporting guidelines', 'https://www.equator-network.org/'],
 r_hp:['Healthy People 2030, Social Determinants of Health', 'https://odphp.health.gov/healthypeople/priority-areas/social-determinants-health'],
 r_umrcrs:['U-M Research, RCRS training', 'https://research.umich.edu/responsible-conduct-of-research-and-scholarship-rcrs-training'],
 r_braun:['Braun & Clarke (2006), Using thematic analysis in psychology', 'https://doi.org/10.1191/1478088706qp063oa'],
 r_arksey:['Arksey & O\u2019Malley (2005), Scoping studies', 'https://doi.org/10.1080/1364557032000119616'],
 r_cochrane:['Cochrane Handbook for Systematic Reviews of Interventions', 'https://training.cochrane.org/handbook/current'],
 r_grade:['GRADE Handbook', 'https://gdt.gradepro.org/app/handbook/handbook.html'],
 r_hulley:['Hulley et al., Designing Clinical Research (textbook)', ''],
 r_rothman:['Rothman, Greenland & Lash, Modern Epidemiology (textbook)', ''],
 r_shadish:['Shadish, Cook & Campbell, Experimental and Quasi-Experimental Designs for Generalized Causal Inference (textbook)', ''],
 r_polit:['Polit & Beck, Nursing Research: Generating and Assessing Evidence for Nursing Practice (textbook)', ''],
 r_creswell:['Creswell & Plano Clark, Designing and Conducting Mixed Methods Research (textbook)', ''],
 r_lincoln:['Lincoln & Guba, Naturalistic Inquiry (1985)', ''],
 r_rb:['Raudenbush & Bryk, Hierarchical Linear Models (textbook)', ''],
 r_hosmer:['Hosmer, Lemeshow & Sturdivant, Applied Logistic Regression (textbook)', ''],
 r_rubin:['Little & Rubin, Statistical Analysis with Missing Data (textbook)', ''],
 r_cohen:['Cohen, Statistical Power Analysis for the Behavioral Sciences (1988)', ''],
 r_lumley:['Lumley, Complex Surveys: A Guide to Analysis Using R (textbook)', ''],
 r_walker:['Walker & Avant, Strategies for Theory Construction in Nursing (textbook)', ''],
 r_smith:['Smith & Liehr, Middle Range Theory for Nursing (textbook)', '']
});
/* [question, [correct, wrong, wrong, wrong], why, source, area] */
const RQ = [
 ['What does incidence count?', ['New cases of a disease in a population over a set period', 'All existing cases at one point in time', 'Deaths from the disease', 'People ever tested for the disease'], 'Prevalence counts existing cases; incidence counts new ones.', 'r_cdc3s2', 'Epidemiology'],
 ['Prevalence is affected by...', ['Both incidence and how long the disease lasts', 'Only the number of deaths', 'Only the sample size', 'Only the case definition'], 'The more cases occur and the longer they last, the higher the prevalence.', 'r_cdc3qa', 'Epidemiology'],
 ['Which is another name for incidence proportion?', ['Attack rate, also called risk or cumulative incidence', 'Prevalence ratio', 'Odds of exposure', 'Case fatality ratio'], 'It is the number of new cases divided by the population at risk at the start.', 'r_cdc3s2', 'Epidemiology'],
 ['What is the denominator of an incidence rate?', ['Person-time at risk, such as person-years', 'Everyone who ever lived in the area', 'The number of cases', 'The number of deaths'], 'Incidence rates are also called person-time rates.', 'r_cdc3s2', 'Epidemiology'],
 ['What is the key feature of an analytic epidemiologic study?', ['A comparison group', 'A very large sample', 'Random sampling from the population', 'At least five years of follow-up'], 'Comparison groups let researchers test hypotheses about causes.', 'r_cdc1s7', 'Epidemiology'],
 ['In a case\u2013control study, participants are selected by...', ['Whether they have the outcome', 'Whether they were exposed', 'Random assignment to treatment', 'Their age group only'], 'Cohort studies start from exposure; case\u2013control studies start from disease status.', 'r_cdc1s7', 'Epidemiology'],
 ['A risk ratio is...', ['The ratio of two incidence proportions', 'The difference between two prevalences', 'The odds of exposure among cases', 'A correlation coefficient'], 'It compares the risk in exposed and unexposed groups.', 'r_cdc3qa', 'Epidemiology'],
 ['Which are measures of association?', ['Risk ratios, rate ratios and odds ratios', 'Mean, median and mode', 'Sensitivity and specificity', 'Cronbach\u2019s alpha and kappa'], 'They quantify how strongly an exposure and a disease are related.', 'r_cdc3sum', 'Epidemiology'],
 ['Which measure puts an exposure\u2013disease association in a public health context?', ['Attributable proportion', 'Standard deviation', 'Kappa statistic', 'R-squared'], 'Vaccine efficacy is another measure of public health impact.', 'r_cdc3sum', 'Epidemiology'],
 ['For chronic diseases without a clear date of onset, which measure is usually preferred?', ['Prevalence', 'Incidence rate', 'Attack rate', 'Secondary attack rate'], 'When onset dates are unclear, new cases are hard to count.', 'r_cdc3qa', 'Epidemiology'],
 ['How are case\u2013control data analyzed?', ['By comparing exposures among case-patients and controls', 'By comparing attack rates among exposure groups', 'By comparing mean survival times', 'By measuring incidence in the whole population'], 'If matching was used, the analysis must account for it.', 'r_fem8', 'Epidemiology'],
 ['How are data from a simple retrospective cohort study analyzed?', ['By comparing attack rates among exposure groups', 'By comparing exposure odds among controls only', 'By thematic coding', 'By a funnel plot'], 'Cohort data give risks directly for each exposure group.', 'r_fem8', 'Epidemiology'],
 ['What is a confounder?', ['A variable linked to both exposure and outcome that distorts their association', 'A variable on the causal pathway', 'A random measurement error', 'A variable linked only to the outcome'], 'Confounding can be handled by design (randomization, matching) or analysis (adjustment).', 'r_rothman', 'Epidemiology'],
 ['When the exposure\u2013outcome association differs across levels of a third variable, this is...', ['Effect modification', 'Confounding', 'Mediation', 'Random error'], 'Effect modification is a real difference to report, not a bias to remove.', 'r_rothman', 'Epidemiology'],
 ['A variable on the causal pathway between exposure and outcome is a...', ['Mediator', 'Confounder', 'Collider', 'Instrument'], 'Adjusting for a mediator removes part of the effect you want to estimate.', 'r_rothman', 'Epidemiology'],
 ['Cases remembering past exposures differently from controls is called...', ['Recall bias', 'Lead-time bias', 'Attrition bias', 'Hawthorne effect'], 'It is a type of information bias common in case\u2013control studies.', 'r_rothman', 'Epidemiology'],
 ['According to the ASA, a p-value can indicate...', ['How incompatible the data are with a specified statistical model', 'The probability that the hypothesis is true', 'The probability the result is due to chance alone', 'The size of the effect'], 'This is the first of the ASA\u2019s six principles.', 'r_asa', 'Biostatistics'],
 ['Should a scientific conclusion rest only on whether p is below 0.05?', ['No. The ASA warns against basing conclusions only on a threshold', 'Yes, that is the standard', 'Only in clinical trials', 'Only with large samples'], 'Report effect sizes, intervals and context too.', 'r_asa', 'Biostatistics'],
 ['What does a p-value NOT measure, according to the ASA?', ['The size of an effect or the importance of a result', 'Compatibility of the data with a model', 'Evidence against a null hypothesis', 'Anything at all'], 'A tiny effect can have a small p-value in a large sample.', 'r_asa', 'Biostatistics'],
 ['A type I error is...', ['Rejecting a null hypothesis that is true (a false positive)', 'Failing to reject a false null hypothesis', 'A data entry mistake', 'A sampling frame error'], 'Its probability is alpha, often set at 0.05.', 'r_hulley', 'Biostatistics'],
 ['Statistical power is...', ['The probability of detecting a true effect (1 minus beta)', 'The probability of a type I error', 'The p-value threshold', 'The sample mean'], 'Studies are often planned for 80 percent power.', 'r_hulley', 'Biostatistics'],
 ['Which describes a 95% confidence interval?', ['A range that would contain the true value in 95% of repeated samples', 'The range where 95% of individual values fall', 'Proof that the result is significant', 'The mean plus or minus 95'], 'Narrow intervals mean more precise estimates.', 'r_cdc', 'Biostatistics'],
 ['For strongly skewed data such as hospital length of stay, the best summary of the centre is usually the...', ['Median', 'Mean', 'Range', 'Variance'], 'Extreme values pull the mean toward the tail.', 'r_cdc', 'Biostatistics'],
 ['In a multilevel model, the intraclass correlation (ICC) is...', ['The share of total variance that lies between clusters', 'The correlation between two predictors', 'A measure of item reliability', 'The model\u2019s R-squared'], 'A large ICC means observations within a cluster are alike.', 'r_rb', 'Biostatistics'],
 ['Why use a multilevel model for patients nested in hospitals?', ['Patients in the same hospital are not independent', 'To increase the sample size', 'Because the outcome is categorical', 'To avoid missing data'], 'Ignoring clustering gives standard errors that are too small.', 'r_rb', 'Biostatistics'],
 ['In logistic regression, an odds ratio of 1.0 means...', ['No association', 'Twice the odds', 'A perfect association', 'Half the odds'], 'Odds ratios above 1 mean higher odds; below 1, lower odds.', 'r_hosmer', 'Biostatistics'],
 ['Data missing completely at random (MCAR) means missingness is...', ['Unrelated to any observed or unobserved data', 'Related to observed variables', 'Related to the missing value itself', 'Caused by deleting outliers'], 'Missing at random (MAR) depends only on observed data.', 'r_rubin', 'Biostatistics'],
 ['By Cohen\u2019s conventions, d = 0.5 is a...', ['Medium effect', 'Small effect', 'Large effect', 'Negligible effect'], '0.2 is small and 0.8 is large.', 'r_cohen', 'Biostatistics'],
 ['Why use survey weights with national surveys such as NHIS or HINTS?', ['To make estimates represent the target population', 'To increase the sample size', 'To remove missing data', 'To replace the strata and clusters'], 'Complex designs also need strata and clusters for correct standard errors.', 'r_lumley', 'Biostatistics'],
 ['Cronbach\u2019s alpha measures...', ['Internal consistency reliability of a scale', 'Construct validity', 'Agreement between two raters', 'Test\u2013retest stability'], 'Values near 0.70 or higher are often treated as acceptable.', 'r_polit', 'Measurement'],
 ['Sensitivity of a test is the proportion of...', ['People with the condition who test positive', 'People without the condition who test negative', 'Positive tests that are correct', 'All tests that are correct'], 'The second option describes specificity.', 'r_hulley', 'Measurement'],
 ['Which is NOT one of NIH\u2019s four questions for deciding if a study is a clinical trial?', ['Is the study funded by industry?', 'Does the study involve human participants?', 'Are participants prospectively assigned to an intervention?', 'Is the effect a health-related biomedical or behavioral outcome?'], 'The fourth question asks whether the study evaluates the intervention\u2019s effect on participants.', 'r_nihct', 'Research design'],
 ['A study that assigns healthy volunteers to an intervention to test its effect on a health outcome...', ['Can meet the NIH definition of a clinical trial', 'Is never a clinical trial', 'Is automatically observational', 'Does not need ethics review'], 'Answering yes to all four questions makes it a clinical trial, even with healthy participants.', 'r_nihct', 'Research design'],
 ['What is the main purpose of randomization?', ['To balance known and unknown confounders between groups', 'To blind the participants', 'To increase the sample size', 'To speed up recruitment'], 'Randomization supports causal inference.', 'r_shadish', 'Research design'],
 ['Internal validity asks whether...', ['The observed effect is due to the intervention and not other factors', 'The results apply to other settings', 'The measures are reliable', 'The sample is large enough'], 'Threats include history, maturation and selection.', 'r_shadish', 'Research design'],
 ['External validity is about...', ['Whether results generalize to other people, settings and times', 'Whether the measure is accurate', 'Whether groups were randomized', 'Whether data are missing'], 'It is often traded against internal validity.', 'r_shadish', 'Research design'],
 ['What do quasi-experimental designs lack?', ['Random assignment', 'An intervention', 'An outcome measure', 'Any comparison'], 'They often use nonequivalent comparison groups or interrupted time series.', 'r_shadish', 'Research design'],
 ['What is a key weakness of a cross-sectional study?', ['Exposure and outcome are measured at the same time, so time order is unclear', 'It is always very expensive', 'It needs randomization', 'It can only study rare diseases'], 'It describes prevalence and associations at one point in time.', 'r_hulley', 'Research design'],
 ['Intention-to-treat analysis means analyzing participants...', ['In the groups they were randomized to', 'Only if they completed the study', 'Only if they took the intervention', 'By the treatment they chose'], 'It preserves the benefits of randomization.', 'r_hulley', 'Research design'],
 ['What is the main aim of a pilot or feasibility study?', ['To test procedures, recruitment and acceptability before a larger study', 'To prove the intervention works', 'To give a precise effect estimate', 'To replace the main trial'], 'Pilot studies are usually too small to test efficacy.', 'r_hulley', 'Research design'],
 ['How many phases are in Braun and Clarke\u2019s thematic analysis?', ['Six', 'Three', 'Ten', 'Two'], 'They run from familiarization to producing the report.', 'r_braun', 'Qualitative methods'],
 ['Lincoln and Guba\u2019s criteria for trustworthiness are...', ['Credibility, transferability, dependability and confirmability', 'Validity, reliability, objectivity and power', 'Sensitivity, specificity, accuracy and precision', 'Autonomy, beneficence, justice and fidelity'], 'They parallel internal validity, external validity, reliability and objectivity.', 'r_lincoln', 'Qualitative methods'],
 ['Member checking means...', ['Sharing findings with participants to check that they ring true', 'Checking agreement between two coders', 'Running a statistical test', 'Sending the paper to peer review'], 'It is a strategy for credibility.', 'r_lincoln', 'Qualitative methods'],
 ['Data saturation is reached when...', ['New data no longer bring new information or themes', 'All participants agree', 'The sample reaches 30', 'Software finishes coding'], 'Saturation is often used to justify sample size.', 'r_polit', 'Qualitative methods'],
 ['Purposive sampling selects participants who...', ['Can best inform the research question', 'Are chosen at random', 'Are every tenth person on a list', 'Volunteer first'], 'It is common in qualitative research.', 'r_polit', 'Qualitative methods'],
 ['In a convergent mixed methods design, you...', ['Collect qualitative and quantitative data in parallel, then merge the results', 'Collect quantitative data first, then qualitative to explain it', 'Collect qualitative data first to build an instrument', 'Use only quantitative data'], 'Merging can be shown in a joint display.', 'r_creswell', 'Mixed methods'],
 ['An explanatory sequential design starts with...', ['Quantitative data, followed by qualitative data to explain the results', 'Qualitative data, followed by a survey', 'Both strands at once', 'A systematic review'], 'Qualitative follow-up explains surprising or important results.', 'r_creswell', 'Mixed methods'],
 ['An exploratory sequential design starts with...', ['Qualitative data, used to build something tested quantitatively', 'A randomized trial', 'Secondary data analysis', 'A meta-analysis'], 'It is often used to develop instruments or interventions.', 'r_creswell', 'Mixed methods'],
 ['Which reporting guideline is for randomized trials?', ['CONSORT', 'STROBE', 'PRISMA', 'COREQ'], 'The EQUATOR Network lists reporting guidelines by study type.', 'r_equator', 'Reporting'],
 ['Which reporting guideline is for observational studies?', ['STROBE', 'CONSORT', 'SPIRIT', 'CARE'], 'RECORD extends it for routinely collected health data.', 'r_equator', 'Reporting'],
 ['Which reporting guideline is for systematic reviews?', ['PRISMA', 'STROBE', 'STARD', 'TRIPOD'], 'PRISMA-P covers review protocols; PRISMA-ScR covers scoping reviews.', 'r_equator', 'Reporting'],
 ['Which reporting guideline is for qualitative interviews and focus groups?', ['COREQ', 'CONSORT', 'PRISMA', 'ARRIVE'], 'SRQR is another guideline for qualitative research.', 'r_equator', 'Reporting'],
 ['Which guideline is for trial protocols?', ['SPIRIT', 'STROBE', 'CARE', 'STARD'], 'It pairs with CONSORT, which reports the finished trial.', 'r_equator', 'Reporting'],
 ['Which guideline is for diagnostic accuracy studies?', ['STARD', 'COREQ', 'PRISMA', 'SPIRIT'], 'Prediction model studies use TRIPOD.', 'r_equator', 'Reporting'],
 ['A scoping review mainly aims to...', ['Map the range and nature of evidence on a topic', 'Pool effect sizes in a meta-analysis', 'Include only randomized trials', 'Test a single hypothesis'], 'Arksey and O\u2019Malley set out a five-stage framework.', 'r_arksey', 'Evidence synthesis'],
 ['In a meta-analysis, the I\u00b2 statistic describes...', ['The share of variability across studies due to heterogeneity rather than chance', 'The pooled effect size', 'Publication bias', 'The total sample size'], 'High I\u00b2 suggests the studies differ substantially.', 'r_cochrane', 'Evidence synthesis'],
 ['A funnel plot is used to look for...', ['Small-study effects such as publication bias', 'The pooled effect', 'Risk of bias within one trial', 'Missing data'], 'Asymmetry can have causes other than publication bias.', 'r_cochrane', 'Evidence synthesis'],
 ['GRADE rates the certainty of evidence as...', ['High, moderate, low or very low', 'Level 1 to 7', 'A, B, C or D', 'Strong or weak only'], 'Certainty can be rated down for bias, inconsistency, indirectness, imprecision and publication bias.', 'r_grade', 'Evidence synthesis'],
 ['What are the Belmont Report\u2019s three principles?', ['Respect for persons, beneficence and justice', 'Autonomy, privacy and honesty', 'Consent, confidentiality and compensation', 'Equity, diversity and inclusion'], 'They underpin US human subjects regulations.', 'r_belmont', 'Research ethics'],
 ['Informed consent applies which Belmont principle?', ['Respect for persons', 'Justice', 'Beneficence', 'Fidelity'], 'Respect for persons treats individuals as autonomous agents.', 'r_belmont', 'Research ethics'],
 ['Weighing risks against benefits applies which Belmont principle?', ['Beneficence', 'Justice', 'Respect for persons', 'Veracity'], 'Beneficence means doing no harm and maximizing benefits.', 'r_belmont', 'Research ethics'],
 ['Fair selection of research participants applies which Belmont principle?', ['Justice', 'Beneficence', 'Respect for persons', 'Autonomy'], 'Justice is about who bears the burdens and receives the benefits of research.', 'r_belmont', 'Research ethics'],
 ['How long is a U-M PEERRS-RCRS certification valid?', ['Three years from the last completion', 'One year', 'Five years', 'For life'], 'Renew it to stay eligible for sponsored research.', 'r_umrcrs', 'Research ethics'],
 ['On what scale do NIH reviewers give impact scores?', ['1 to 9, where 1 is best', '1 to 100, where 100 is best', 'A to F', '0 to 10, where 10 is best'], 'Before 2009 NIH used 100 to 500.', 'r_nlm', 'Grants'],
 ['Under NIH\u2019s Simplified Review Framework, which factor is NOT scored 1 to 9?', ['Expertise and Resources', 'Importance of the Research', 'Rigor and Feasibility', 'All three are scored 1 to 9'], 'Reviewers mark it appropriate or needing more expertise or resources.', 'r_srf', 'Grants'],
 ['Who is eligible for an NIH F31 predoctoral fellowship?', ['US citizens or permanent residents in a research doctorate', 'Any PhD student worldwide', 'Only MD students', 'Only postdoctoral fellows'], 'International students on student visas need other funding.', 'r_f31', 'Grants'],
 ['When did the NIH Data Management and Sharing Policy take effect?', ['January 25, 2023', 'October 1, 2003', 'January 1, 2020', 'July 1, 2024'], 'It replaced the 2003 Data Sharing Policy.', 'r_dms', 'Grants'],
 ['The NIH DMS Policy expects investigators to...', ['Plan and budget for managing and sharing their data', 'Publish only in open-access journals', 'Share data before analysing it', 'Avoid public repositories'], 'Applications include a Data Management and Sharing Plan.', 'r_dms', 'Grants'],
 ['How many ICMJE authorship criteria must an author meet?', ['All four', 'Any one', 'Any two', 'Three of four'], 'The criteria cover contribution, drafting or revision, approval and accountability.', 'r_icmje', 'Publishing'],
 ['Under ICMJE, a contributor who meets only some authorship criteria should be...', ['Acknowledged, not listed as an author', 'Listed as last author', 'Listed as corresponding author', 'Left out entirely'], 'Acknowledgments credit help that does not qualify for authorship.', 'r_icmje', 'Publishing'],
 ['Which is one of the ICMJE authorship criteria?', ['Substantial contributions to the design, data or interpretation of the work', 'Securing funding alone', 'Leading the research group alone', 'Providing equipment'], 'Funding or supervision alone does not justify authorship.', 'r_icmje', 'Publishing'],
 ['How many domains of social determinants of health does Healthy People 2030 use?', ['Five', 'Three', 'Seven', 'Ten'], 'Economic stability; education; health care access and quality; neighborhood and built environment; social and community context.', 'r_hp', 'Health equity'],
 ['Which is one of the Healthy People 2030 SDOH domains?', ['Neighborhood and built environment', 'Genetic risk', 'Personal motivation', 'Hospital star ratings'], 'Healthy People 2030 calls these \u201cupstream\u201d factors.', 'r_hp', 'Health equity'],
 ['Social determinants of health are best described as...', ['The conditions where people are born, live, learn, work, play, worship and age', 'Genetic factors only', 'The quality of medical care only', 'Individual health behaviors only'], 'They affect a wide range of health and quality-of-life outcomes.', 'r_hp', 'Health equity'],
 ['How many steps are in Walker and Avant\u2019s concept analysis method?', ['Eight', 'Three', 'Five', 'Twelve'], 'Steps include defining attributes, model and contrary cases, antecedents and consequences.', 'r_walker', 'Nursing theory'],
 ['Middle-range theories are...', ['Narrower than grand theories and closer to practice and testing', 'The most abstract kind of theory', 'Single hypotheses', 'Research methods'], 'Symptom management theory is one example in nursing.', 'r_smith', 'Nursing theory'],
 ['In concept analysis, a model case is...', ['An example that shows all the defining attributes of the concept', 'A case that shows none of the attributes', 'A real patient record', 'A statistical model'], 'Contrary cases show what the concept is not.', 'r_walker', 'Nursing theory']
];
const RQN = 8;
quizToday = function () {
 const k = todayKey(), r = rng(dayIdx(k) * 7 + 11), oR = shuffle(RQ.map((_, i) => i), rng(6262)), oH = shuffle(HQ2.map((_, i) => i), rng(5252)), sR = (dayIdx(k) * RQN) % RQ.length, sH = (dayIdx(k) * (QN - RQN)) % HQ2.length;
 const AR = [...new Set(RQ.map(q => q[4]))], di = dayIdx(k), rq = Array.from({length:RQN}, (_, i) => { const area = AR[(di * RQN + i) % AR.length], L = RQ.filter(q => q[4] === area), rnd = shuffle(L.map((_, j) => j), rng(7000 + AR.indexOf(area))); return L[rnd[Math.floor((di * RQN + i) / AR.length) % L.length]]; });
 const pick = [...rq.map(q => {  return {q:q[0], opts:shuffle(q[1].map((t, j) => ({t, ok:j === 0})), r), why:q[2], src:q[3], cat:q[4]}; }), ...Array.from({length:QN - RQN}, (_, i) => { const q = HQ2[oH[(sH + i) % oH.length]]; return {q:q[0], opts:shuffle(q[1].map((t, j) => ({t, ok:j === 0})), r), why:q[2], src:q[3], cat:'Health'}; })];
 return pick;
};
const srcQ = k => { const s = SRC[k] || (Array.isArray(k) ? k : null); if (!s) return ''; return s[1] ? srcA(s) : `<span class="srcl srcbook">${icon('book')}<span>${esc(s[0])}</span></span>`; };
var QZOPEN = null;
quizCard = function () {
 try { studyTiles(); } catch (e) {}
 const el = $('#stQuiz'); if (!el) return;
 const D = day(todayKey()), qs = quizToday(), ans = D.quiz || [], picks = D.qpick || [];
 const done = qs.filter((_, i) => ans[i] != null).length, score = qs.filter((_, i) => ans[i] === 1).length, ks = kStreak(), cur = qs.findIndex((_, i) => ans[i] == null);
 const areas = [...new Set(qs.map(q => q.cat))];
 const qh = qs.map((q, i) => { const a = ans[i]; return `<div class="qz ${a != null ? 'done' : ''} ${i === cur ? 'qcur' : ''}" id="qz-${i}"><small class="qcat">${esc(q.cat || '')}</small><b><span>${i + 1}</span>${esc(q.q)}</b><div class="qo">${q.opts.map((o, j) => `<button data-x="qAns" data-q="${i}" data-j="${j}" ${a != null ? 'disabled' : ''} class="${a != null && o.ok ? 'right' : ''} ${a != null && !o.ok && picks[i] === j ? 'wrong' : ''}">${esc(o.t)}</button>`).join('')}</div>${a != null ? `<div class="qwhy"><p><b>${a === 1 ? 'Correct.' : 'Not quite.'}</b> ${esc(q.why)}</p>${srcQ(q.src)}</div>` : ''}</div>`; }).join('');
 el.innerHTML = `<div class="qzhero"><div><em>Daily quiz</em><b>${done === QN ? score + ' of ' + QN + ' correct today' : done ? done + ' of ' + QN + ' answered' : QN + ' new questions today'}</b><span>${esc(areas.join(' \u00b7 '))}</span></div><div class="qzring" style="--p:${Math.round(100 * done / QN)}"><strong>${ks}</strong><small>day run</small></div></div>
 <div class="qbar" aria-hidden="true">${qs.map((_, i) => `<i class="${ans[i] === 1 ? 'ok' : ans[i] === 0 ? 'no' : ''}"></i>`).join('')}</div>${qh}
 <p class="note">Each day brings eight questions on health research (epidemiology, statistics, design, qualitative and mixed methods, reporting, evidence synthesis, ethics, grants, publishing, health equity and nursing theory) and two on everyday health. Each answer gives its source.</p>`;
};
function quizView() { $('#stBody').innerHTML = '<section class="card stquiz" id="stQuiz"></section>'; quizCard(); }
const QTILE = {quiz:['Daily quiz', '#3a6df0', '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>']};
var _st59 = studyTiles;
studyTiles = function () {
 _st59.apply(this, arguments);
 try { const el = $('#stSeg'); if (!el || el.querySelector('[data-t=quiz]')) return; const D = day(todayKey()), qz = D.quiz || [], dn = qz.filter(v => v != null).length, sc = qz.filter(v => v === 1).length, k = 'quiz';
  el.insertAdjacentHTML('beforeend', `<button type="button" role="tab" aria-selected="${STU.tab === k}" data-x="stTab" data-t="${k}" class="sttile ${STU.tab === k ? 'on' : ''}" style="--c:${QTILE[k][1]}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${QTILE[k][2]}</svg></i><span><b>${QTILE[k][0]}</b><em>${dn === QN ? sc + ' of ' + QN + ' correct' : dn ? dn + ' of ' + QN + ' answered' : 'New questions today'}</em></span><strong>${dn}/${QN}</strong></button>`); } catch (e) {}
};

/* ===================== v60: smarter assistant: dates, web search, tables, corrections ===================== */
const WD60 = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MON60 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/* every date phrase in a message, resolved to YYYY-MM-DD, in the order they appear */
function aiDates(text) {
 const t = ' ' + String(text || '').toLowerCase().replace(/[,.;!?]/g, ' ') + ' ', tk = todayKey(), dow = fromKey(tk).getDay(), out = [];
 const add = (i, k) => { if (k && !out.some(o => o.i === i)) out.push({i, k}); };
 let m; const rx = (re, f) => { re.lastIndex = 0; while ((m = re.exec(t))) add(m.index, f(m)); };
 rx(/\b(day after tomorrow)\b/g, () => addDays(tk, 2));
 rx(/\b(tomorrow|tmrw|tmr)\b/g, mm => t.slice(Math.max(0, mm.index - 10), mm.index).includes('after') ? null : addDays(tk, 1));
 rx(/\b(today|tonight|this evening|this afternoon|this morning)\b/g, () => tk);
 rx(/\bin (\d{1,2}) (day|days|week|weeks)\b/g, mm => addDays(tk, +mm[1] * (/week/.test(mm[2]) ? 7 : 1)));
 rx(/\b(next|this|coming|on|by|for|until)?\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)\b/g, mm => {
  if (mm[2].length <= 5 && !/^(tues|thurs)$/.test(mm[2]) && !mm[1]) return null; /* short names only after on/next/by... ("I sat down" is not Saturday) */
  const w = WD60.findIndex(d => d.startsWith(mm[2].slice(0, 3))); if (w < 0) return null;
  let d = (w - dow + 7) % 7; if (d === 0 && mm[1] === 'next') d = 7;
  return addDays(tk, d);
 });
 rx(/\b(\d{4})-(\d{2})-(\d{2})\b/g, mm => mm[0]);
 rx(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?\b/g, mm => { const mo = MON60.indexOf(mm[1].slice(0, 3)), d = +mm[2]; let y = mm[3] ? +mm[3] : fromKey(tk).getFullYear(); let k = y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); if (!mm[3] && k < tk) k = (y + 1) + k.slice(4); return isNaN(fromKey(k)) ? null : k; });
 rx(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b/g, mm => { const mo = MON60.indexOf(mm[2].slice(0, 3)), d = +mm[1]; const y = fromKey(tk).getFullYear(); let k = y + '-' + String(mo + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); if (k < tk) k = (y + 1) + k.slice(4); return isNaN(fromKey(k)) ? null : k; });
 return [...new Set(out.sort((a, b) => a.i - b.i).map(o => o.k))];
}
function aiDateGuide() {
 const tk = todayKey(), L = [];
 for (let i = 0; i < 15; i++) { const k = addDays(tk, i), d = fromKey(k); L.push((i === 0 ? 'Today ' : i === 1 ? 'Tomorrow ' : '') + d.toLocaleDateString('en-US', {weekday:'long'}) + ' ' + k); }
 return 'DATE GUIDE (use these exact dates; do not work out weekdays yourself): ' + L.join('; ') + '.';
}
var AIQ = '';
const QUIZ_RX = /\b(quiz|quizzes|mcqs?|multiple[- ]choice|test me|practice questions|flashcards?|one at a time|questions? (on|about|for|in))\b/i;
const KNOW_RX = /\b(quiz|quizzes|questions? (on|about|for|in)|mcqs?|multiple[- ]choice|test me|practice questions|define|definition|meaning of|difference between|differences between|compare|comparison|table|what is|what are|what's|how do|how does|how to|why (is|are|do|does)|teach me|example of|examples of|tips (on|for)|steps (to|for))\b/i;
const FIX_RX = /\b(no|not|wrong|instead|meant|move|moved|should be|supposed to|i said|correct)\b/i;
/* the assistant can now also move or remove a task, so it can fix its own mistakes */
AI_TOOLS.push(
 {type:'function', function:{name:'move_task', description:'Move an existing task to another day (use to fix a task put on the wrong day).', parameters:{type:'object', properties:{text:{type:'string', description:'Words from the task as it appears in the planner'}, from_date:{type:'string', description:'YYYY-MM-DD where it is now'}, to_date:{type:'string', description:'YYYY-MM-DD where it should go'}}, required:['text', 'to_date']}}},
 {type:'function', function:{name:'delete_task', description:'Remove a task the user asks to remove, such as a duplicate.', parameters:{type:'object', properties:{text:{type:'string'}, date:{type:'string', description:'YYYY-MM-DD'}, all_copies:{type:'boolean', description:'True to remove every copy with this text on that day'}}, required:['text']}}});
const tNorm = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const tFind = (D, q) => { const n = tNorm(q); return (D && D.tasks || []).filter(x => { const xn = tNorm(x.text); return xn === n || xn.includes(n) || (n.split(' ').filter(w => w.length > 2).length && n.split(' ').filter(w => w.length > 2).every(w => xn.includes(w))); }); };
var _art60 = aiRunTools;
aiRunTools = function (calls) {
 const dates = aiDates(AIQ), hint = dates.length === 1 ? dates[0] : null;
 const fixed = [], extra = [], keep = [], seen = new Set();
 calls.forEach(c => {
  let p = {}; try { p = JSON.parse(c.function.arguments || '{}'); } catch (e) { keep.push(c); return; }
  const n = c.function.name;
  if ((n === 'add_task' || n === 'add_time_block') && hint && p.date !== hint) { p.date = hint; fixed.push(1); }
  if ((n === 'add_task' || n === 'add_time_block') && !p.date && hint) p.date = hint;
  if (n === 'add_task') {
   const k = okDate(p.date), key = k + '|' + tNorm(p.text);
   if (seen.has(key)) return; seen.add(key);
   const dup = tFind(S.days[k], p.text).find(x => tNorm(x.text) === tNorm(p.text));
   if (!dup && FIX_RX.test(AIQ)) { for (let i = -1; i < 15; i++) { const o = addDays(todayKey(), i); if (o !== k && tFind(S.days[o], p.text).some(x => !x.done)) { keep.push({...c, function:{name:'move_task', arguments:JSON.stringify({text:p.text, from_date:o, to_date:k})}}); return; } } }
   if (dup) { extra.push({ok:true, msg:'Already in your planner for ' + niceDay(k) + ': ' + dup.text + '. Not added again.'}); return; }
  }
  if (n === 'move_task' && hint && !p.to_date) p.to_date = hint;
  keep.push({...c, function:{...c.function, arguments:JSON.stringify(p)}});
 });
 const own = keep.filter(c => c.function.name === 'move_task' || c.function.name === 'delete_task'), rest = keep.filter(c => !own.includes(c));
 const r = rest.length ? _art60(rest) : {done:[], snap:null};
 if (own.length) {
  const snap = r.snap || {days:{}, settings:JSON.stringify(S.settings)}, touched = new Set();
  const grab = k => { if (!(k in snap.days)) snap.days[k] = S.days[k] ? JSON.stringify(S.days[k]) : null; };
  own.forEach(c => { let p = {}; try { p = JSON.parse(c.function.arguments || '{}'); } catch (e) { return; }
   if (c.function.name === 'move_task') {
    const to = okDate(p.to_date); let from = p.from_date && /^\d{4}-\d{2}-\d{2}$/.test(p.from_date) ? p.from_date : null;
    if (!from) { for (let i = -3; i < 15 && !from; i++) { const k = addDays(todayKey(), i); if (k !== to && tFind(S.days[k], p.text).some(x => !x.done)) from = k; } }
    const hit = from && tFind(S.days[from], p.text).filter(x => !x.done);
    if (!hit || !hit.length) { r.done.push({ok:false, msg:'No open task matching "' + clip(p.text, 60) + '" to move.'}); return; }
    grab(from); grab(to); hit.forEach(x => { S.days[from].tasks = S.days[from].tasks.filter(y => y !== x); });
    const dest = day(to), have = new Set(dest.tasks.map(y => tNorm(y.text)));
    const first = hit[0]; if (!have.has(tNorm(first.text))) dest.tasks.push({...first, at:null});
    touched.add('d' + from); touched.add('d' + to);
    r.done.push({ok:true, msg:'Moved to ' + niceDay(to) + ': ' + first.text + (hit.length > 1 ? ' (removed ' + (hit.length - 1) + ' duplicate' + (hit.length > 2 ? 's' : '') + ')' : '')});
   } else {
    const k = okDate(p.date || hint), hit = tFind(S.days[k], p.text);
    if (!hit.length) { r.done.push({ok:false, msg:'No task matching "' + clip(p.text, 60) + '" on ' + niceDay(k) + '.'}); return; }
    grab(k); const del = p.all_copies ? hit : [hit[hit.length - 1]]; S.days[k].tasks = S.days[k].tasks.filter(y => !del.includes(y)); touched.add('d' + k);
    r.done.push({ok:true, msg:'Removed from ' + niceDay(k) + ': ' + del[0].text + (del.length > 1 ? ' (' + del.length + ' copies)' : '')});
   } });
  touched.forEach(d => touch(d)); if (touched.size) { renderToday(); r.snap = snap; }
 }
 r.done = [...extra, ...r.done];
 if (fixed.length) r.done = r.done.map(d => d);
 return r;
};
/* web search: Groq Compound searches the web with the same key */
const WEB_RX = /\b(search|google|look ?up|browse|internet|online|web|website|latest|current|currently|recent|recently|news|today's|this week's|2025|2026|2027|find (me )?(articles|papers|studies|sources|information|info))\b/i;
async function aiWeb(q, key, sys) {
 const body = {model:'groq/compound', messages:[{role:'system', content:sys}, {role:'user', content:q}]};
 try { const j = await aiCall(body, key); return j; }
 catch (e) { if (e.status === 401 || e.status === 403) throw e; try { return await aiCall({...body, model:'groq/compound-mini'}, key); } catch (e2) { if (e2.status === 401) throw e2; return null; } }
}
/* tables in answers */
var _md60 = mdLite;
mdLite = function (s) {
 const src = String(s || '').replace(/\r\n?/g, '\n').replace(/[\u2010-\u2015\u2212]/g, m => m === '\u2011' || m === '\u2010' ? '-' : m), lines = src.split('\n'), out = []; let buf = [];
 const bare = l => l.replace(/\[[^\]]*\]\([^)]*\)/g, 'x').replace(/`[^`]*`/g, 'x');
 const pipes = l => (bare(l).match(/\|/g) || []).length;
 const isSep = l => /^\s*\|?\s*:?[-\u2013\u2014=]{2,}:?\s*(\|\s*:?[-\u2013\u2014=]{2,}:?\s*)+\|?\s*$/.test(l);
 const cells = l => { const t = l.trim().replace(/^\|/, '').replace(/\|$/, ''); const out = []; let cur = '', depth = 0; for (const ch of t) { if (ch === '[') depth++; if (ch === ']') depth = Math.max(0, depth - 1); if (ch === '|' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };
 const inl = t => _md60(t).replace(/^<p>|<\/p>$/g, '');
 const table = rows => { const head = rows[0], body = rows.slice(1), n = Math.max(...rows.map(r => r.length));
  return `<div class="aitblw"><table class="aitbl"><thead><tr>${Array.from({length:n}, (_, i) => `<th>${inl(head[i] || '')}</th>`).join('')}</tr></thead><tbody>${body.map(r => `<tr>${Array.from({length:n}, (_, i) => `<td>${inl(r[i] || '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; };
 const flush = () => {
  const si = buf.findIndex(isSep);
  if (buf.length >= 2 && si === 1) out.push({html:table([cells(buf[0]), ...buf.slice(2).filter(l => !isSep(l)).map(cells)])});
  else if (buf.length >= 3 && si < 0 && buf.every(l => /^\s*\|.*\|\s*$/.test(l)) && new Set(buf.map(l => cells(l).length)).size === 1 && cells(buf[0]).length >= 2) out.push({html:table(buf.map(cells))});
  else buf.forEach(l => out.push(l));
  buf = [];
 };
 const listy = l => /^\s*([-*•]|\d+[.)])\s/.test(l);
 lines.forEach((l, i) => {
  if (buf.length) { if (l.trim() && !listy(l) && (pipes(l) >= 1 || isSep(l))) { buf.push(l); return; } flush(); out.push(l); return; }
  if (!listy(l) && pipes(l) >= 1 && (isSep(lines[i + 1] || '') || (/^\s*\|.*\|\s*$/.test(bare(l)) && pipes(l) >= 2))) { buf.push(l); return; }
  out.push(l);
 });
 flush();
 let html = '', text = [];
 const dump = () => { if (text.length) { html += _md60(text.join('\n')); text = []; } };
 out.forEach(o => { if (typeof o === 'object') { dump(); html += o.html; } else text.push(o); });
 dump();
 return html.replace(/<p>\s*[-*_]{3,}\s*<\/p>/g, '<hr>').replace(/<p>\s*(?:\*\*)?([A-D])(?:\*\*)?[.)]\s+/g, '<p class="aiopt" data-o="$1"><b>$1</b>');
};
/* tap a quiz option to answer it */
window.addEventListener('click', e => { const o = e.target.closest && e.target.closest('#aiLog .am.a .aiopt'); if (!o || aiBusy) return; const all = [...document.querySelectorAll('#aiLog .am.a')]; if (o.closest('.am.a') !== all[all.length - 1]) return; e.preventDefault(); o.classList.add('pick'); aiAsk(o.dataset.o); }, true);

var _ddEnc40 = docData; docData = function (id) { return fsEnc(_ddEnc40(id)); };
/* save your place at once when the app is closed, refreshed or hidden */
(() => { const now = () => { try { if (RD.b) { clearTimeout(RD.sv); touch('settings'); } } catch (e) {} }; addEventListener('pagehide', now); document.addEventListener('visibilitychange', () => { if (document.hidden) now(); }); })();
/* draw the open page now that every part of the app has loaded (drawing it earlier, with older code, left the Library blank after a refresh) */
try { newAll(); } catch (e) { console.error('render', e); }
})();
