'use strict';
(() => {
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
const SUBJECTS = [['islam','Islam'],['history','History'],['biography','Biography'],['science','Science'],['physics','Physics'],['astronomy','Astronomy'],['computers','Computers'],['fantasy','Fantasy'],['science_fiction','Science fiction'],['self-help','Self-help'],['africa','Africa'],['mystery_and_detective_stories','Mystery']];
const EVENTS = [['Ramadan begins',1,9],['Eid al-Fitr',1,10],['Day of Arafah',9,12],['Eid al-Adha',10,12],['Islamic New Year',1,1],['Ashura',10,1]];
const TASBIH = [['سُبْحَانَ ٱللَّٰهِ','SubhanAllah',33],['ٱلْحَمْدُ لِلَّٰهِ','Alhamdulillah',33],['ٱللَّٰهُ أَكْبَرُ','Allahu Akbar',34]];
const DEF = {habits:[{id:'h1',name:'Read Quran'},{id:'h2',name:'Morning adhkar'},{id:'h3',name:'Read 20 pages'},{id:'h4',name:'Move 30 minutes'}],
 wake:5, sleep:23, city:'Ann Arbor', state:'MI', country:'US', method:2, school:0, reciter:'ar.alafasy', nasaKey:'',
 subjects:['islam','science','astronomy','history','fantasy'], series:{menk:0, qadhi:0}, list:[], research:[], gClientId:''};

/* ---------- state ---------- */
let S = {days:{}, settings:structuredClone(DEF)};
let sel = todayKey(), editH = false, editB = null, undo = null, editR = null, rFil = 'all';
const blank = () => ({tasks:[], blocks:[], habits:{}, salah:{}, mood:null, notes:'', good:['','',''], focus:0, tasbih:0, tb:0, closed:false});
const day = k => S.days[k] || (S.days[k] = blank());
const stat = (D, n) => { const v = D && D.salah ? D.salah[n] : null; return v === true ? 'ontime' : v || null; };
const LS = 'dailyplanner.v1';
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
function loadLocal() { try { const v = JSON.parse(localStorage.getItem(LS)); if (v && v.days) { S.days = v.days; S.settings = {...structuredClone(DEF), ...v.settings}; } } catch (e) {} }
const cget = k => { try { return JSON.parse(localStorage.getItem('c:' + k)); } catch (e) { return null; } };
const cset = (k, v) => { try { localStorage.setItem('c:' + k, JSON.stringify(v)); } catch (e) { try { Object.keys(localStorage).filter(x => x.startsWith('c:')).forEach(x => localStorage.removeItem(x)); } catch (x) {} } };
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

/* ---------- sync (optional Firebase) ---------- */
const dirty = new Set(); let saving = false, tmr = null, col = null, fuser = null, unsub = null, synced = false;
function touch(id) { dirty.add(id); clearTimeout(tmr); tmr = setTimeout(flush, 700); saveLocal(); }
function docData(id) { return id === 'settings' ? {type:'settings', ...S.settings} : {type:'day', key:id.slice(1), ...day(id.slice(1))}; }
async function flush() {
 saveLocal();
 if (!col || !synced) return;
 if (saving) { tmr = setTimeout(flush, 400); return; }
 saving = true; const ids = [...dirty]; dirty.clear();
 for (const id of ids) {
  try { await col.doc(id).set(JSON.parse(JSON.stringify(docData(id)))); }
  catch (e) { dirty.add(id); syncUI('Could not save to the cloud, retrying', 'warn'); setTimeout(flush, 5000); }
 }
 saving = false;
}
function applySnap(snap) {
 let changed = false;
 snap.docs.forEach(ds => {
  const v = {...ds.data()};
  if (v.type === 'settings') { if (dirty.has('settings')) return; delete v.type; const nv = {...structuredClone(DEF), ...v}; if (JSON.stringify(nv) !== JSON.stringify(S.settings)) { S.settings = nv; changed = true; } }
  else if (v.type === 'day' && v.key) { const k = v.key; if (dirty.has('d' + k)) return; delete v.type; delete v.key; const nv = {...blank(), ...v}; if (JSON.stringify(nv) !== JSON.stringify(S.days[k])) { S.days[k] = nv; changed = true; } }
 });
 return changed;
}
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
async function initSync() {
 const cfg = window.FIREBASE_CONFIG;
 if (!cfg || !cfg.apiKey) { syncUI(); return; }
 try {
  const V = '10.12.2';
  for (const m of ['app','auth','firestore']) await loadScript(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}-compat.js`);
  firebase.initializeApp(cfg);
  const fs = firebase.firestore();
  try { await fs.enablePersistence({synchronizeTabs:true}); } catch (e) {}
  firebase.auth().getRedirectResult().then(r => { if (r && saveGTok(r.credential)) toast('Google Calendar connected'); }).catch(e => toast(authMsg(e)));
  firebase.auth().onAuthStateChanged(u => {
   fuser = u; if (unsub) { unsub(); unsub = null; } col = null; synced = false;
   if (u) startSync(u, fs);
   syncUI();
  });
 } catch (e) { syncUI('Sync could not load. Saving on this device.', 'warn'); }
}
function startSync(u, fs) {
 col = fs.collection('users').doc(u.uid).collection('docs');
 syncUI('Syncing', '');
 unsub = col.onSnapshot({includeMetadataChanges:true}, snap => {
  if (!synced) {
   if (snap.metadata.fromCache) return;
   const had = new Set(); snap.docs.forEach(d => { const v = d.data(); had.add(v.type === 'settings' ? 'settings' : 'd' + v.key); });
   const local = {days:S.days, settings:S.settings};
   applySnap(snap);
   Object.keys(local.days).forEach(k => { if (!had.has('d' + k) && JSON.stringify(local.days[k]) !== JSON.stringify(blank())) { S.days[k] = local.days[k]; dirty.add('d' + k); } });
   if (!had.has('settings')) { S.settings = local.settings; dirty.add('settings'); }
   synced = true; saveLocal(); renderAll(); syncUI(); flush(); return;
  }
  if (applySnap(snap)) { saveLocal(); renderAll(); }
 }, e => syncUI('Sync error: ' + (e.code || e.message), 'warn'));
}
function authMsg(e) {
 const c = e && e.code || '';
 if (/wrong-password|invalid-credential|user-not-found/.test(c)) return 'Email or password is not right.';
 if (/email-already-in-use/.test(c)) return 'That email already has an account. Use Sign in.';
 if (/weak-password/.test(c)) return 'Use a password of at least 6 characters.';
 if (/unauthorized-domain/.test(c)) return 'Add this website to Authorized domains in Firebase (see README).';
 if (/popup-closed/.test(c)) return 'Sign-in window closed.';
 return 'Sign-in problem: ' + (c || e.message);
}
function syncUI(msg, cls) {
 const on = !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && window.firebase);
 $('#syncOff').hidden = !!(window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey); $('#syncIn').hidden = !on || !!fuser; $('#syncOut').hidden = !fuser;
 if (fuser) $('#who').textContent = 'Signed in as ' + (fuser.email || 'Google account');
 let text, c;
 if (msg) { text = msg; c = cls; }
 else if (!on) { text = 'Saved on this device only'; c = 'warn'; }
 else if (!fuser) { text = 'Sync ready. Sign in to turn it on.'; c = 'warn'; }
 else if (!synced) { text = 'Syncing'; c = ''; }
 else { text = 'Synced across your devices'; c = 'ok'; }
 const el = $('#syncState'); el.className = 'sync ' + (c || ''); el.querySelector('span').textContent = text;
 $('#st').textContent = fuser && synced ? 'Synced' : on && fuser ? 'Syncing' : 'This device';
}

/* ---------- routing ---------- */
const PAGES = ['today','deen','explore','settings'];
let page = 'today';
function route() {
 let p = location.hash.slice(1); if (p === 'discover') p = 'explore'; if (!PAGES.includes(p)) p = 'today';
 page = p;
 PAGES.forEach(x => $('#p-' + x).classList.toggle('on', x === p));
 $$('.nav a').forEach(a => { const on = a.dataset.p === p; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
 window.scrollTo(0, 0); $('#toast').style.transform = 'translate(-50%,200%)';
 if (p === 'today') renderToday();
 if (p === 'deen') loadDeen();
 if (p === 'explore') { openTab(tab); stars.start(); } else stars.stop();
 if (p === 'settings') renderSettings();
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
function parseQuick(txt) {
 let t = ' ' + txt + ' ';
 const out = {top:false, win:null, day:sel, block:null, chips:[]};
 if (/(^|\s)!(\s|$)|\bpriority\b|\burgent\b/i.test(t)) { out.top = true; t = t.replace(/(^|\s)!(?=\s|$)|\bpriority\b|\burgent\b/ig, ' '); }
 if (/\btomorrow\b/i.test(t)) { out.day = addDays(todayKey(), 1); t = t.replace(/\btomorrow\b/i, ' '); }
 else if (/\btoday\b/i.test(t)) { out.day = todayKey(); t = t.replace(/\btoday\b/i, ' '); }
 const pm = t.match(/\b(after|before|at|by)\s+(fajr|sunrise|dhuhr|zuhr|asr|maghrib|isha)\b/i);
 if (pm) { const p = pm[2].toLowerCase(), rel = pm[1].toLowerCase(); out.win = rel === 'before' || rel === 'by' ? winBefore(p) : winOfPrayer(p); t = t.replace(pm[0], ' '); }
 const rm = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(?:-|to|until|\u2013)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
 if (rm) { const e = parseTime(rm[4], rm[5], rm[6]); let s = parseTime(rm[1], rm[2], rm[3], rm[3] ? null : rm[6]); if (s >= e && !rm[3]) s -= 720; if (e > s && s >= 0) out.block = {s, e}; t = t.replace(rm[0], ' '); }
 else { const sm = t.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\bat\s+(\d{1,2}):(\d{2})\b/i);
  if (sm) { const s = sm[4] ? parseTime(sm[4], sm[5], null) : parseTime(sm[1], sm[2], sm[3]); out.block = {s, e:Math.min(1439, s + 60)}; t = t.replace(sm[0], ' '); } }
 out.text = t.replace(/\s{2,}/g, ' ').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '');
 if (out.block) { out.cat = guessCat(out.text); out.chips.push(['Time block ' + fmtT(out.block.s) + ' to ' + fmtT(out.block.e), (CATS.find(c => c[0] === out.cat) || CATS[0])[1]]); out.chips.push([out.cat, (CATS.find(c => c[0] === out.cat) || CATS[0])[1]]); }
 else { out.chips.push(['Task', '#8b8a96']); if (out.win) { const w = WINS.find(x => x.id === out.win); out.chips.push([w.name + ' window', WC[out.win]]); } }
 if (out.top && !out.block) out.chips.push(['Priority', '#ff6a3d']);
 if (out.day !== sel) out.chips.push([out.day === addDays(todayKey(), 1) ? 'Tomorrow' : 'Today', '#1f6f78']);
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
  D.tasks.push({id:uid(), text:p.text, done:false, top, win:p.win});
  if (top === p.top) toast((p.win ? 'Added to the ' + WINS.find(w => w.id === p.win).name + ' window' : top ? 'Priority added' : 'Task added') + (p.day !== sel ? (p.day === addDays(todayKey(), 1) ? ' for tomorrow' : ' for today') : ''));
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
 $('#greet').textContent = 'Assalamu alaikum. ' + g;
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
const row = (t, showWin) => `<li class="task ${t.done ? 'done' : ''}"><button class="chk" data-act="done" data-id="${t.id}" aria-label="Mark done" aria-pressed="${!!t.done}"></button><span class="tx">${esc(t.text)}</span>${wtag(t)}<button class="ic star ${t.top ? 'on' : ''}" data-act="top" data-id="${t.id}" aria-label="Priority">${STAR}</button><button class="ic" data-act="del" data-id="${t.id}" aria-label="Delete">&times;</button></li>`;
function tasks() {
 const D = day(sel), top = D.tasks.filter(t => t.top);
 let h = top.map(t => row(t, true)).join('');
 for (let i = top.length; i < 3; i++) h += `<li class="slot"><span class="num">${i + 1}</span><input class="addtop" placeholder="Add priority ${i + 1}" aria-label="Priority ${i + 1}" autocomplete="off"></li>`;
 $('#top').innerHTML = h;
 $('#tcount').textContent = D.tasks.filter(t => t.done).length + ' of ' + D.tasks.length + ' done';
 const rest = D.tasks.filter(t => !t.top);
 $('#tcount2').textContent = rest.length ? rest.filter(t => t.done).length + ' of ' + rest.length + ' done' : '';
 $('#tasklist').innerHTML = rest.length ? rest.map(t => row(t, true)).join('') : '<li class="empty">No other tasks. Use the bar above, for example "read paper after Asr".</li>';
}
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
 if (isT && nm >= wake * 60 && nm < sleep * 60) h += `<i class="rnow" style="left:${X(nm)}%"></i>`;
 $('#ribbon').innerHTML = h;
 calBar(cev);
 let lab = ''; for (let hr = wake; hr <= sleep; hr += 3) lab += `<span style="left:${X(hr * 60)}%">${hr === 24 ? '12a' : fmtT(hr * 60).replace(':00', '').replace(' ', '')}</span>`;
 if ((sleep - wake) % 3) lab += `<span style="left:100%">${sleep === 24 ? '12a' : fmtT(sleep * 60).replace(' ', '')}</span>`;
 $('#rlab').innerHTML = lab;
 const all = D.blocks.reduce((t, b) => t + (b.e - b.s), 0);
 $('#bplanned').textContent = all ? dur(all) + ' planned' : '';
 const items = [...bs.map(b => ({...b, kind:'block'})), ...timed.map(e => ({...e, kind:'cal'}))].sort((p, q) => p.s - q.s);
 $('#agenda').innerHTML = items.length ? items.map(b => {
  const cal = b.kind === 'cal', c = cal ? b.color : col(b);
  let st = '', note = cal ? b.cal + (b.loc ? ', ' + b.loc : '') : b.c, prog = '';
  if (isT) { if (nm >= b.e) { st = 'past'; note += ', done'; } else if (nm >= b.s) { st = 'cur'; note += ', now, ' + dur(b.e - nm) + ' left'; prog = `<u><s style="width:${(nm - b.s) / (b.e - b.s) * 100}%"></s></u>`; } else note += ', in ' + dur(b.s - nm); }
  const inner = `<time>${fmtT(b.s)}<small>${dur(b.e - b.s)}</small></time><i></i><div><b>${esc(b.t)}${cal ? '<span class="gc">Calendar</span>' : ''}</b><span>${esc(note)}</span>${prog}</div>`;
  return cal ? `<a class="ag ${st}" href="${esc(httpsOnly(b.url))}" target="_blank" rel="noopener" style="--c:${esc(c)}">${inner}</a>` : `<button class="ag ${st}" data-act="eb" data-id="${b.id}" style="--c:${c}">${inner}</button>`;
 }).join('') : '<p class="empty">No blocks yet. Type a time in the bar above, like "write 9-11am", or add one below.</p>';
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
 if (next && sel === tk) { const d = days(next); dl.hidden = false; dl.textContent = 'Due ' + (d === 0 ? 'today' : 'in ' + d + (d === 1 ? ' day' : ' days')) + ': ' + clip(next.title, 26); } else dl.hidden = true;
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
function renderToday() { applyTheme(); hdr(); week(); tasks(); research(); blocks(); habits(); salahToday(); review(); focusUI(); }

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
async function loadAyah(random) {
 const rc = S.settings.reciter, ck = 'ayah:' + todayKey() + ':' + rc;
 let v = !random && cget(ck);
 try {
  if (!v) {
   const n = random ? 1 + Math.floor(Math.random() * 6236) : (dayNum() * 7919) % 6236 + 1;
   const j = await getJSON(`https://api.alquran.cloud/v1/ayah/${n}/editions/quran-uthmani,en.sahih,${encodeURIComponent(rc)}`);
   const [ar, en, au] = j.data;
   v = {ar:ar.text, en:en.text, audio:au.audio, sur:ar.surah.englishName, surT:ar.surah.englishNameTranslation, sn:ar.surah.number, an:ar.numberInSurah, rc:au.edition.englishName};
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
 const done = S.settings.series || {};
 $('#series').innerHTML = SERIES.map(s => { const d = Math.min(done[s.id] || 0, s.eps), n = Math.min(d + 1, s.eps), fin = d >= s.eps;
  return `<div class="ser"><h3>${esc(s.title)}</h3><div class="by">${esc(s.by)}, ${s.eps} episodes</div><div class="prog"><i style="width:${d / s.eps * 100}%"></i></div><div class="by">${d} of ${s.eps} done</div>${fin ? '<p class="ep">Series complete. Masha Allah.</p>' : `<p class="ep">Today: episode ${n}</p>`}<div class="row">${s.links(n).map(l => `<a class="btn sm" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}${fin ? `<button class="btn sm" data-act="serReset" data-id="${s.id}">Start again</button>` : `<button class="btn sm p" data-act="serDone" data-id="${s.id}">Mark episode ${n} done</button>`}${d ? `<button class="linkb" data-act="serBack" data-id="${s.id}">Undo</button>` : ''}</div></div>`; }).join('') + '<p class="note">YouTube buttons open a search for that episode on YouTube.</p>';
}
function tasbihUI() {
 const D = day(todayKey()), tb = D.tb || 0, ph = tb < 33 ? 0 : tb < 66 ? 1 : 2, c = tb - (ph === 0 ? 0 : ph === 1 ? 33 : 66), len = TASBIH[ph][2];
 $('#tphr').textContent = TASBIH[ph][0]; $('#tbn').textContent = c; $('#tsub').textContent = TASBIH[ph][1] + ', of ' + len;
 $('#tring').style.strokeDashoffset = 653.5 * (1 - c / len); $('#tTotal').textContent = (D.tasbih || 0) + ' today';
}
function loadDeen() { renderSeries(); tasbihUI(); if (!PT) loadPrayer(); else { renderPrayer(); loadQibla(); loadEvents(); } if (!AY) loadAyah(); if (!HD) loadHadith(); if (!NM) loadName(); }

/* ---------- EXPLORE ---------- */
let tab = 'science', WK = null, APOD = null, SPACE = null, HN = null, AN = null, BK = null, AIR = null;
function openTab(t) {
 tab = t; $$('#seg button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
 $$('.tab').forEach(x => x.classList.toggle('on', x.id === 't-' + t));
 if (t === 'science') { if (!APOD) loadApod(); if (!WK) loadWiki(); if (!SPACE) loadSpace(); }
 if (t === 'tech') { if (!HN) loadHN(); if (!WK) loadWiki(); }
 if (t === 'anime') { if (!AN) loadAnime(); if (!AIR) setTimeout(loadAiring, 700); }
 if (t === 'books') { renderSubs(); if (!BK) loadBook(); }
 if (t === 'list') renderList();
}
async function loadApod() {
 const ck = 'apod:' + todayKey();
 let v = cget(ck);
 try { if (!v) { v = await getJSON('https://api.nasa.gov/planetary/apod?api_key=' + encodeURIComponent(S.settings.nasaKey || 'DEMO_KEY')); cset(ck, v); } APOD = v; renderApod(); }
 catch (e) { $('#apod').innerHTML = '<p class="err">NASA picture unavailable right now. The shared demo key may be busy. A free key in Settings fixes this.</p>'; }
}
function renderApod() {
 const a = APOD; if (!a) return;
 const media = a.media_type === 'image' ? `<a href="${esc(httpsOnly(a.hdurl || a.url))}" target="_blank" rel="noopener"><img src="${esc(httpsOnly(a.url))}" alt="${esc(a.title)}" loading="lazy"></a>` : `<a class="btn" href="${esc(httpsOnly(a.url))}" target="_blank" rel="noopener">Watch today's video</a>`;
 $('#apod').innerHTML = `${media}<h3>${esc(a.title)}</h3><div class="meta">${esc(a.date)}${a.copyright ? ', image credit: ' + esc(a.copyright.trim()) : ''}</div><details><summary class="linkb" style="display:inline-flex;align-items:center;cursor:pointer">What am I looking at?</summary><p class="syn">${esc(a.explanation)}</p></details>`;
}
async function loadWiki() {
 const [y, m, d] = todayKey().split('-'), ck = 'wiki:' + todayKey();
 let v = cget(ck);
 try {
  if (!v) {
   const j = await getJSON(`https://en.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`);
   const t = j.tfa;
   v = {tfa:t ? {title:t.titles ? t.titles.normalized : t.title, ext:t.extract, img:t.thumbnail && t.thumbnail.source, url:t.content_urls && t.content_urls.desktop.page} : null,
    otd:(j.onthisday || []).slice(0, 7).map(e => ({y:e.year, text:e.text, url:e.pages && e.pages[0] && e.pages[0].content_urls ? e.pages[0].content_urls.desktop.page : ''})),
    most:(j.mostread && j.mostread.articles || []).filter(a => a.namespace ? a.namespace.id === 0 : true).slice(0, 10).map(a => ({title:a.titles ? a.titles.normalized : a.title, desc:a.description || '', img:a.thumbnail && a.thumbnail.source, url:a.content_urls && a.content_urls.desktop.page, views:a.views}))};
   cset(ck, v);
  }
  WK = v; renderWiki();
 } catch (e) { ['#tfa', '#otd', '#mostread'].forEach(s => $(s).innerHTML = '<p class="err">Wikipedia feed unavailable right now.</p>'); }
}
function renderWiki() {
 const v = WK; if (!v) return;
 $('#tfa').innerHTML = v.tfa ? `<div class="${v.tfa.img ? 'pick' : ''}">${v.tfa.img ? `<img src="${esc(httpsOnly(v.tfa.img))}" alt="" loading="lazy" style="aspect-ratio:1">` : ''}<div><h3>${esc(v.tfa.title)}</h3><p class="syn">${esc(clip(v.tfa.ext, 420))}</p><a class="btn sm" href="${esc(httpsOnly(v.tfa.url))}" target="_blank" rel="noopener">Read on Wikipedia</a></div></div>` : '<p class="empty">No featured article today.</p>';
 $('#otdDate').textContent = fromKey(todayKey()).toLocaleDateString('en-US', {month:'long', day:'numeric'});
 $('#otd').innerHTML = v.otd.length ? v.otd.map(e => `<div><b>${esc(e.y)}</b><span>${esc(e.text)}${e.url ? ` <a href="${esc(httpsOnly(e.url))}" target="_blank" rel="noopener">More</a>` : ''}</span></div>`).join('') : '<p class="empty">Nothing listed today.</p>';
 $('#mostread').innerHTML = v.most.length ? v.most.map(a => `<a class="nw" href="${esc(httpsOnly(a.url))}" target="_blank" rel="noopener">${a.img ? `<img src="${esc(httpsOnly(a.img))}" alt="" loading="lazy">` : '<img alt="">'}<div><b>${esc(a.title)}</b><span>${esc(clip(a.desc, 80))}${a.views ? ', ' + Number(a.views).toLocaleString() + ' views' : ''}</span></div></a>`).join('') : '<p class="empty">Nothing listed.</p>';
}
async function loadSpace() {
 const ck = 'space:' + Math.floor(Date.now() / 108e5);
 let v = cget(ck);
 try { if (!v) { const j = await getJSON('https://api.spaceflightnewsapi.net/v4/articles/?limit=6'); v = (j.results || []).map(a => ({t:a.title, u:a.url, img:a.image_url, site:a.news_site, at:a.published_at})); cset(ck, v); } SPACE = v;
  $('#space').innerHTML = v.map(a => `<a class="nw" href="${esc(httpsOnly(a.u))}" target="_blank" rel="noopener"><img src="${esc(httpsOnly(a.img))}" alt="" loading="lazy"><div><b>${esc(a.t)}</b><span>${esc(a.site)}, ${esc(ago(a.at))}</span></div></a>`).join('');
 } catch (e) { $('#space').innerHTML = '<p class="err">Spaceflight news unavailable right now.</p>'; }
}
async function loadHN(force) {
 const ck = 'hn:' + Math.floor(Date.now() / 36e5);
 let v = !force && cget(ck);
 try {
  if (!v) { const ids = (await getJSON('https://hacker-news.firebaseio.com/v0/topstories.json')).slice(0, 12); v = (await Promise.all(ids.map(id => getJSON(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).catch(() => null)))).filter(Boolean).map(i => ({id:i.id, t:i.title, u:i.url || ('https://news.ycombinator.com/item?id=' + i.id), sc:i.score, c:i.descendants || 0, by:i.by, time:i.time})); cset(ck, v); }
  HN = v;
  $('#hn').innerHTML = v.map((i, n) => `<div class="hn"><div class="rk">${n + 1}</div><div><a href="${esc(httpsOnly(i.u))}" target="_blank" rel="noopener">${esc(i.t)}</a><span>${esc(host(i.u))} · ${esc(i.sc)} points · <a href="https://news.ycombinator.com/item?id=${esc(i.id)}" target="_blank" rel="noopener">${esc(i.c)} comments</a></span></div></div>`).join('');
 } catch (e) { $('#hn').innerHTML = '<p class="err">Hacker News unavailable right now.</p>'; }
}
const animeObj = a => ({id:a.mal_id, title:a.title_english || a.title, img:a.images?.webp?.large_image_url || a.images?.jpg?.large_image_url || '', score:a.score, eps:a.episodes, year:a.year || a.aired?.prop?.from?.year, syn:a.synopsis || '', url:a.url, genres:(a.genres || []).map(g => g.name)});
async function loadAnime(random) {
 const ck = 'anime:' + todayKey();
 let v = !random && cget(ck);
 try {
  if (!v) { const sd = random ? Math.floor(Math.random() * 1e6) : dayNum(), page = sd % 8 + 1;
   const j = await getJSON(`https://api.jikan.moe/v4/anime?genres=1&order_by=score&sort=desc&min_score=7&sfw=true&type=tv&limit=25&page=${page}`);
   const list = j.data || []; if (!list.length) throw 0; v = animeObj(list[(sd * 7) % list.length]); if (!random) cset(ck, v); }
  AN = v; renderAnime();
 } catch (e) { $('#anime').innerHTML = '<p class="err">Could not load an anime pick. Try again in a minute.</p>'; }
}
function renderAnime() {
 const a = AN; if (!a) return; const saved = S.settings.list.some(x => x.id === 'a' + a.id);
 $('#anime').innerHTML = `<div class="pick"><img src="${esc(httpsOnly(a.img))}" alt="" loading="lazy"><div><h3>${esc(a.title)}</h3><div class="meta">${[a.score ? 'Score ' + a.score : '', a.eps ? a.eps + ' episodes' : '', a.year || ''].filter(Boolean).map(esc).join(', ')}</div><div class="tags">${a.genres.slice(0, 4).map(g => `<span>${esc(g)}</span>`).join('')}</div></div></div><p class="syn">${esc(clip(a.syn.replace(/\[Written by MAL Rewrite\]/, ''), 420))}</p><div class="row"><a class="btn sm" href="${esc(httpsOnly(a.url))}" target="_blank" rel="noopener">See on MyAnimeList</a><button class="btn sm ${saved ? '' : 'p'}" data-act="save" data-kind="anime">${saved ? 'In your list' : 'Add to my list'}</button></div>`;
}
async function loadAiring() {
 const ck = 'airing:' + todayKey(); let v = cget(ck);
 try { if (!v) { const j = await getJSON('https://api.jikan.moe/v4/seasons/now?filter=tv&sfw=true&limit=25'); v = (j.data || []).filter(a => (a.genres || []).some(g => g.mal_id === 1)).map(animeObj).slice(0, 15); cset(ck, v); } AIR = v;
  $('#airing').innerHTML = v.length ? v.map(a => `<a href="${esc(httpsOnly(a.url))}" target="_blank" rel="noopener"><img src="${esc(httpsOnly(a.img))}" alt="" loading="lazy">${esc(a.title)}</a>`).join('') : '<p class="empty">Nothing found this season.</p>';
 } catch (e) { $('#airing').innerHTML = '<p class="err">Could not load this season.</p>'; }
}
async function loadBook(random) {
 const ck = 'book:' + todayKey() + ':' + S.settings.subjects.join(',');
 let v = !random && cget(ck);
 try {
  if (!v) { const subs = S.settings.subjects.length ? S.settings.subjects : ['history'], sd = random ? Math.floor(Math.random() * 1e6) : dayNum(), sub = subs[sd % subs.length];
   const j = await getJSON(`https://openlibrary.org/subjects/${encodeURIComponent(sub)}.json?limit=80&ebooks=true`);
   const w = (j.works || []).filter(x => x.cover_id); if (!w.length) throw 0; const b = w[(sd * 13) % w.length];
   v = {key:b.key, title:b.title, authors:(b.authors || []).map(a => a.name).join(', '), year:b.first_publish_year, cover:b.cover_id, subName:(SUBJECTS.find(s => s[0] === sub) || [, sub])[1], desc:''};
   try { const d = await getJSON('https://openlibrary.org' + b.key + '.json'); let ds = d.description; if (ds && typeof ds === 'object') ds = ds.value; v.desc = ds ? clip(String(ds).replace(/\r/g, ''), 500) : ''; } catch (e) {}
   if (!random) cset(ck, v); }
  BK = v; renderBook();
 } catch (e) { $('#book').innerHTML = '<p class="err">Could not load a book pick. Try again in a minute.</p>'; }
}
function renderBook() {
 const b = BK; if (!b) return; const saved = S.settings.list.some(x => x.id === 'b' + b.key), q = encodeURIComponent(b.title + ' ' + b.authors);
 $('#book').innerHTML = `<div class="pick"><img src="https://covers.openlibrary.org/b/id/${encodeURIComponent(b.cover)}-M.jpg" alt="" loading="lazy"><div><h3>${esc(b.title)}</h3><div class="meta">${esc(b.authors)}${b.year ? ', first published ' + esc(b.year) : ''}</div><div class="tags"><span>${esc(b.subName)}</span></div></div></div>${b.desc ? `<p class="syn">${esc(b.desc)}</p>` : ''}<div class="row"><a class="btn sm p" href="https://openlibrary.org${esc(b.key)}" target="_blank" rel="noopener">Read or borrow free</a><a class="btn sm" href="https://search.worldcat.org/search?q=${q}" target="_blank" rel="noopener">Find in a library</a><a class="btn sm" href="https://bookshop.org/search?keywords=${q}" target="_blank" rel="noopener">Buy</a><button class="btn sm" data-act="save" data-kind="book">${saved ? 'In your list' : 'Add to my list'}</button></div><p class="note">Open Library lends many books free with an account.</p>`;
}
function renderSubs() { const h = SUBJECTS.map(x => `<button class="pill ${S.settings.subjects.includes(x[0]) ? 'on' : ''}" data-act="subj" data-s="${x[0]}" aria-pressed="${S.settings.subjects.includes(x[0])}">${x[1]}</button>`).join(''); $('#subs2').innerHTML = h; $('#sSubs').innerHTML = h; }
function renderList() {
 const L = S.settings.list;
 $('#listCount').textContent = L.length ? L.filter(x => !x.done).length + ' to go' : '';
 $('#mylist').innerHTML = L.length ? L.map(x => `<div class="li ${x.done ? 'done' : ''}"><img src="${esc(httpsOnly(x.img))}" alt="" loading="lazy"><div><b>${esc(x.title)}</b><span>${x.kind === 'anime' ? 'Anime' : 'Book'}${x.sub ? ', ' + esc(x.sub) : ''}</span></div><a class="ic" href="${esc(httpsOnly(x.url))}" target="_blank" rel="noopener" aria-label="Open">&#8599;</a><button class="ic" data-act="listDone" data-id="${esc(x.id)}" aria-label="${x.done ? 'Mark not finished' : 'Mark finished'}">${x.done ? '&#8634;' : '&#10003;'}</button><button class="ic" data-act="listDel" data-id="${esc(x.id)}" aria-label="Remove">&times;</button></div>`).join('') : '<p class="empty">Save anime and books here with Add to my list.</p>';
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
 $('#sCity').value = s.city; $('#sState').value = s.state; $('#sCountry').value = s.country; $('#sMethod').value = String(s.method); $('#sSchool').value = String(s.school); $('#sNasa').value = s.nasaKey || '';
 renderSubs(); syncUI(); applyTheme(); $('#sCid').value = S.settings.gClientId || window.GOOGLE_CLIENT_ID || ''; calUI();
 let rcs = cget('reciters');
 if (!rcs) { try { const j = await getJSON('https://api.alquran.cloud/v1/edition?format=audio&language=ar&type=versebyverse'); rcs = j.data.map(e => [e.identifier, e.englishName]); cset('reciters', rcs); } catch (e) { rcs = [['ar.alafasy','Mishary Alafasy']]; } }
 $('#sReciter').innerHTML = rcs.map(r => `<option value="${esc(r[0])}" ${r[0] === s.reciter ? 'selected' : ''}>${esc(r[1])}</option>`).join('');
}

/* ---------- Google Calendar (read only) ---------- */
const GSCOPE = 'https://www.googleapis.com/auth/calendar.readonly';
const GCAL = {cals:null, ev:{}, loading:{}, err:''};
const clientId = () => String(window.GOOGLE_CLIENT_ID || S.settings.gClientId || '').trim();
const calWanted = () => { try { return localStorage.getItem('gcalOn') === '1'; } catch (e) { return false; } };
function calToken() { try { const t = JSON.parse(localStorage.getItem('gcalTok')); if (t && t.exp > Date.now() + 30000) return t.tok; } catch (e) {} return null; }
function loadGsi() { return window.google && google.accounts && google.accounts.oauth2 ? Promise.resolve() : loadScript('https://accounts.google.com/gsi/client'); }
function gProvider() { const p = new firebase.auth.GoogleAuthProvider(); p.addScope(GSCOPE); return p; }
function saveGTok(cred) {
 const t = cred && cred.accessToken; if (!t) return false;
 try { localStorage.setItem('gcalTok', JSON.stringify({tok:t, exp:Date.now() + 3500e3})); localStorage.setItem('gcalOn', '1'); } catch (e) {}
 GCAL.cals = null; GCAL.ev = {}; GCAL.err = ''; loadCal(sel); calUI(); return true;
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
 if (!cid) { toast(selectAccount ? 'To use a different Google account, paste a client ID in Settings (README Step 7).' : 'Sign in with Google under Sync first, or paste a client ID.'); location.hash = '#settings'; return; }
 if (!(window.google && google.accounts && google.accounts.oauth2)) { loadGsi().then(() => toast('Ready. Tap Connect again.')).catch(() => toast('Could not reach Google. Check your connection.')); return; }
 const tc = google.accounts.oauth2.initTokenClient({client_id:cid, scope:GSCOPE, prompt:selectAccount ? 'select_account consent' : '',
  callback:r => {
   if (!r || r.error || !r.access_token) { GCAL.err = r && r.error ? r.error : 'not connected'; toast('Calendar not connected: ' + GCAL.err.replace(/_/g, ' ')); calUI(); return; }
   try { localStorage.setItem('gcalTok', JSON.stringify({tok:r.access_token, exp:Date.now() + (+r.expires_in || 3600) * 1000})); localStorage.setItem('gcalOn', '1'); } catch (e) {}
   GCAL.cals = null; GCAL.ev = {}; GCAL.err = ''; toast('Google Calendar connected'); loadCal(sel); calUI();
  },
  error_callback:e => { toast(e && e.type === 'popup_closed' ? 'Google window closed' : 'Google sign-in window was blocked. Try again.'); }});
 tc.requestAccessToken();
}
function calOff() { try { const t = calToken(); if (t && window.google && google.accounts) google.accounts.oauth2.revoke(t, () => {}); localStorage.removeItem('gcalTok'); localStorage.removeItem('gcalOn'); } catch (e) {} GCAL.cals = null; GCAL.ev = {}; calUI(); blocks(); toast('Calendar disconnected'); }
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
    if (e.status === 'cancelled' || !e.start) return;
    const allDay = !!e.start.date; let s = 0, en = 1440;
    if (!allDay) { const p = new Date(e.start.dateTime), q = new Date(e.end.dateTime); s = p < d0 ? 0 : (p - d0) / 6e4; en = q > d1 ? 1440 : (q - d0) / 6e4; }
    all.push({id:c.id.length + e.id, t:e.summary || '(busy)', s:Math.round(s), e:Math.max(Math.round(s) + 5, Math.round(en)), allDay, cal:c.name, color:c.color, url:e.htmlLink || '', loc:e.location || ''});
   });
  }));
  GCAL.ev[k] = all.sort((p, q) => p.s - q.s); GCAL.err = '';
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
  L.push('END:VEVENT');
 });
 L.push('END:VCALENDAR');
 return L.join('\r\n') + '\r\n';
}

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
function toast(msg, canUndo) { $('#tmsg').textContent = msg; $('#tundo').hidden = !canUndo; $('#toast').style.transform = 'translate(-50%,0)'; clearTimeout(tt); tt = setTimeout(() => $('#toast').style.transform = 'translate(-50%,200%)', 4500); }
function keep(keys) { undo = keys.map(k => [k, JSON.stringify(k === 'settings' ? S.settings : day(k))]); }
$('#tundo').onclick = () => { if (!undo) return; undo.forEach(([k, v]) => { if (k === 'settings') { S.settings = JSON.parse(v); touch('settings'); } else { S.days[k] = JSON.parse(v); touch('d' + k); } }); undo = null; $('#toast').style.transform = 'translate(-50%,200%)'; renderAll(); };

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
  case 'done': { const t = T(); if (!t) return; t.done = !t.done; if (t.done) buzz(15); break; }
  case 'top': { const t = T(); if (!t) return; if (!t.top && D.tasks.filter(x => x.top).length >= 3) { toast('Three priorities at most. Unstar one first.'); return; } t.top = !t.top; break; }
  case 'del': keep([sel]); D.tasks = D.tasks.filter(t => t.id !== id); toast('Task deleted', true); break;
  case 'eb': { const x = D.blocks.find(x => x.id === id); if (!x) return; editB = id; $('#bt').value = x.t; $('#bs').value = toVal(x.s); $('#be').value = toVal(x.e); $('#bc').value = x.c; $('#bsave').textContent = 'Save block'; $('#bdel').hidden = false; $('#bdet').open = true; $('#bt').scrollIntoView({block:'center', behavior:'smooth'}); $('#bt').focus({preventScroll:true}); return; }
  case 'hab': if (D.habits[id]) delete D.habits[id]; else { D.habits[id] = true; buzz(15); } break;
  case 'edith': editH = !editH; habits(); if (editH) $('#newhab').focus(); return;
  case 'delh': keep(['settings']); S.settings.habits = S.settings.habits.filter(h => h.id !== id); doc = 'settings'; toast('Habit removed', true); break;
  case 'salah': { const n = b.dataset.n, cur = stat(D, n), nx = STATUS[(STATUS.indexOf(cur) + 1) % STATUS.length]; D.salah = {...(D.salah || {})}; if (nx) D.salah[n] = nx; else delete D.salah[n]; buzz(15); if (nx === 'jamaah') toast('Logged in jamaah. May Allah accept it.'); break; }
  case 'mood': { const i = +b.dataset.i; D.mood = D.mood === i ? null : i; break; }
  case 'close': {
   if (D.closed) { D.closed = false; break; }
   const nk = addDays(sel, 1); keep([sel, nk]); const open = D.tasks.filter(t => !t.done), N = day(nk);
   open.forEach(t => N.tasks.push({id:uid(), text:t.text, done:false, top:false, win:t.win || null}));
   D.tasks = D.tasks.filter(t => t.done); D.closed = true; touch('d' + nk);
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
  case 'hnRefresh': $('#hn').innerHTML = '<p class="loading">Loading</p>'; loadHN(true); return;
  case 'animeNew': $('#anime').innerHTML = '<p class="loading">Finding another pick</p>'; loadAnime(true); return;
  case 'bookNew': $('#book').innerHTML = '<p class="loading">Finding another pick</p>'; loadBook(true); return;
  case 'save': {
   const L = S.settings.list, isA = b.dataset.kind === 'anime';
   const item = isA ? (AN && {id:'a' + AN.id, kind:'anime', title:AN.title, sub:AN.year ? String(AN.year) : '', img:AN.img, url:AN.url})
                    : (BK && {id:'b' + BK.key, kind:'book', title:BK.title, sub:BK.authors, img:`https://covers.openlibrary.org/b/id/${BK.cover}-S.jpg`, url:'https://openlibrary.org' + BK.key});
   if (!item || L.some(x => x.id === item.id)) return;
   L.unshift({...item, done:false}); touch('settings'); isA ? renderAnime() : renderBook(); toast('Added to your list'); return; }
  case 'listDone': { const x = S.settings.list.find(x => x.id === id); if (x) { x.done = !x.done; touch('settings'); renderList(); } return; }
  case 'listDel': keep(['settings']); S.settings.list = S.settings.list.filter(x => x.id !== id); touch('settings'); renderList(); toast('Removed from your list', true); return;
  case 'subj': { const s = b.dataset.s, L = S.settings.subjects; S.settings.subjects = L.includes(s) ? L.filter(x => x !== s) : [...L, s]; touch('settings'); BK = null; renderSubs(); if (tab === 'books' && page === 'explore') loadBook(); return; }
  case 'savePray': {
   Object.assign(S.settings, {city:$('#sCity').value.trim() || 'Ann Arbor', state:$('#sState').value.trim(), country:$('#sCountry').value.trim() || 'US', method:+$('#sMethod').value, school:+$('#sSchool').value});
   touch('settings'); PT = null; QB = null; EVS = null; await loadPrayer(true); toast(PT ? 'Prayer times updated for ' + S.settings.city : 'Saved, but prayer times could not load'); return; }
  case 'saveNasa': S.settings.nasaKey = $('#sNasa').value.trim(); touch('settings'); APOD = null; try { localStorage.removeItem('c:apod:' + todayKey()); } catch (x) {} toast('NASA key saved'); return;
  case 'google': {
   const p = gProvider();
   try { const r = await firebase.auth().signInWithPopup(p); if (saveGTok(r && r.credential)) toast('Signed in. Your Google Calendar is connected too.'); }
   catch (x) { if (/popup-blocked|operation-not-supported|web-storage/.test(x.code || '')) firebase.auth().signInWithRedirect(p); else toast(authMsg(x)); }
   return; }
  case 'emIn': case 'emNew': {
   const em = $('#em').value.trim(), pw = $('#pw').value;
   if (!em || !pw) { toast('Enter your email and password'); return; }
   try { a === 'emIn' ? await firebase.auth().signInWithEmailAndPassword(em, pw) : await firebase.auth().createUserWithEmailAndPassword(em, pw); $('#pw').value = ''; }
   catch (x) { toast(authMsg(x)); } return; }
  case 'emReset': { const em = $('#em').value.trim(); if (!em) { toast('Type your email first'); return; } try { await firebase.auth().sendPasswordResetEmail(em); toast('Reset email sent to ' + em); } catch (x) { toast(authMsg(x)); } return; }
  case 'signout': await firebase.auth().signOut(); toast('Signed out. Your data stays on this device.'); return;
  case 'export': {
   const blob = new Blob([JSON.stringify(S, null, 1)], {type:'application/json'}), u = URL.createObjectURL(blob), l = document.createElement('a');
   l.href = u; l.download = 'planner-backup-' + todayKey() + '.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); return; }
  case 'importPaste': importData($('#pasteData').value); return;
  default: return;
 }
 touch(doc); renderToday();
});
document.addEventListener('change', e => {
 if (e.target.classList.contains('wsel')) { const t = day(sel).tasks.find(x => x.id === e.target.dataset.id); if (t) { t.win = e.target.value || null; touch('d' + sel); renderToday(); } }
});
function importData(txt) {
 let v; try { v = JSON.parse(txt); } catch (e) { toast('That does not look like planner data.'); return; }
 if (!v || typeof v.days !== 'object') { toast('That does not look like planner data.'); return; }
 let n = 0;
 Object.entries(v.days).forEach(([k, d]) => { if (/^\d{4}-\d\d-\d\d$/.test(k) && d) { S.days[k] = {...blank(), ...d}; dirty.add('d' + k); n++; } });
 if (v.settings) {
  const old = S.settings, ns = v.settings;
  const habits = [...old.habits]; (ns.habits || []).forEach(h => { if (h && h.id && !habits.some(x => x.id === h.id)) habits.push({id:String(h.id), name:String(h.name)}); });
  S.settings = {...old, habits, wake:ns.wake ?? old.wake, sleep:ns.sleep ?? old.sleep, ...(ns.list ? {list:ns.list} : {}), ...(ns.series ? {series:ns.series} : {}), ...(ns.research ? {research:ns.research} : {})};
  dirty.add('settings');
 }
 $('#pasteData').value = ''; saveLocal(); flush(); renderAll(); toast('Imported ' + n + ' day' + (n === 1 ? '' : 's') + ' of planner data');
}
$('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; f.text().then(importData); e.target.value = ''; });
$('#sCid').addEventListener('change', e => { S.settings.gClientId = e.target.value.trim(); touch('settings'); toast('Client ID saved'); });
$('#sReciter').addEventListener('change', e => { S.settings.reciter = e.target.value; touch('settings'); AY = null; toast('Reciter saved'); });
$('#qaform').addEventListener('submit', e => { e.preventDefault(); quickAdd(); });
$('#qa').addEventListener('input', quickPreview);
document.addEventListener('keydown', e => {
 if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); location.hash = '#today'; setTimeout(() => $('#qa').focus(), 50); return; }
 if (e.key !== 'Enter' || !e.target.classList.contains('addtop')) return; e.preventDefault();
 const v = e.target.value.trim(); if (!v) return; e.target.value = ''; day(sel).tasks.push({id:uid(), text:v, done:false, top:true, win:null}); touch('d' + sel); renderToday(); const nx = $('.addtop'); if (nx) nx.focus();
});
document.addEventListener('focusout', e => {
 if (!e.target.classList || !e.target.classList.contains('addtop')) return; const v = e.target.value.trim(); if (!v) return;
 e.target.value = ''; day(sel).tasks.push({id:uid(), text:v, done:false, top:true, win:null}); touch('d' + sel); setTimeout(renderToday, 0);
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
 if (editR) { const i = R.findIndex(r => r.id === editR); if (i > -1) R[i] = {...R[i], ...v}; } else R.push({id:uid(), created:todayKey(), ...v});
 $('#rform').hidden = true; touch('settings'); research(); toast(editR ? 'Saved' : 'Added to your research pipeline'); editR = null;
});
$('#rCancel').onclick = () => { $('#rform').hidden = true; editR = null; };
$('#rDel').onclick = () => { if (!editR) return; keep(['settings']); S.settings.research = (S.settings.research || []).filter(r => r.id !== editR); editR = null; $('#rform').hidden = true; touch('settings'); research(); toast('Removed', true); };
$('#wake').onchange = e => { S.settings.wake = +e.target.value; touch('settings'); renderToday(); };
$('#sleep').onchange = e => { S.settings.sleep = +e.target.value; touch('settings'); renderToday(); };
$('#hform').addEventListener('submit', e => { e.preventDefault(); const v = $('#newhab').value.trim(); if (!v) return; S.settings.habits.push({id:uid(), name:v}); $('#newhab').value = ''; touch('settings'); habits(); });
$('#notes').addEventListener('input', e => { day(sel).notes = e.target.value; touch('d' + sel); });
[0, 1, 2].forEach(i => $('#g' + i).addEventListener('input', e => { const D = day(sel); D.good = [...(D.good || ['', '', ''])]; D.good[i] = e.target.value; touch('d' + sel); }));

function renderAll() { renderToday(); research(); renderPrayer(); renderSeries(); tasbihUI(); renderList(); if (AN) renderAnime(); if (BK) renderBook(); }

/* hide images that fail to load instead of showing a broken icon */
document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') e.target.style.visibility = 'hidden'; }, true);

/* ---------- start ---------- */
let lastDay = todayKey();
setInterval(() => { if (page === 'deen') countdown(); }, 1000);
setInterval(() => {
 if (todayKey() !== lastDay) { if (sel === lastDay) sel = todayKey(); lastDay = todayKey(); PT = AY = HD = AN = BK = AIR = WK = APOD = EVS = NM = null; loadPrayer(); }
 if (page === 'today') { hdr(); salahToday(); tasks(); if (sel === todayKey()) blocks(); }
 if (page === 'deen' && PT) renderPrayer();
 applyTheme(); if (page === 'today') hdr();
}, 60000);
loadLocal();
applyTheme();
quickPreview();
route();
loadPrayer();
initSync();
if (calWanted() || clientId()) loadGsi().catch(() => {});
setInterval(() => { if (calToken() && page === 'today') { GCAL.ev[sel] = null; loadCal(sel); } }, 600000);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
