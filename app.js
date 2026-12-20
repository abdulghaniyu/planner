'use strict';
(() => {
/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = fromKey(k); d.setDate(d.getDate() + n); return key(d); };
const todayKey = () => key(new Date());
const dayNum = () => { const d = fromKey(todayKey()); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const uid = () => Math.random().toString(36).slice(2, 10);
const fmtT = m => { let h = Math.floor(m / 60) % 24, mm = Math.round(m % 60); const ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return h + (mm ? ':' + pad(mm) : '') + ' ' + ap; };
const dur = m => { const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? (h + 'h' + (r ? ' ' + r + 'm' : '')) : r + 'm'; };
const toMin = v => { const [h, m] = String(v || '0:0').slice(0, 5).split(':').map(Number); return h * 60 + m; };
const toVal = m => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const httpsOnly = u => /^https:\/\//.test(u || '') ? u : '#';
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '...' : s; };

const CATS = [['Research','#3b6fd8'],['Writing','#8a4fd1'],['Class','#1f8a70'],['Meeting','#c98a00'],['Personal','#e85a2e'],['Prayer','#14535c'],['Break','#7d7b8c']];
const MOODS = [['Low','#6c7bd1'],['Meh','#9aa3b5'],['Okay','#e0b43c'],['Good','#4fb873'],['Great','#ff6a3d']];
const PRAYERS = ['Fajr','Dhuhr','Asr','Maghrib','Isha'];
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';
// [api slug, display name, safe upper bound for hadith numbers]
const HADITH = [['bukhari','Sahih al-Bukhari',7500],['muslim','Sahih Muslim',7400],['abudawud','Sunan Abi Dawud',5200],['tirmidhi','Jami at-Tirmidhi',3900],['nasai',"Sunan an-Nasa'i",5700],['ibnmajah','Sunan Ibn Majah',4300],['malik','Muwatta Malik',1800],['nawawi','40 Hadith of Imam Nawawi',42],['qudsi','40 Hadith Qudsi',40]];
const SERIES = [
 {id:'menk', title:'Lessons from the Stories of the Prophets', by:'Mufti Ismail Menk', eps:29,
  links:n=>[['Watch on YouTube','https://www.youtube.com/results?search_query='+encodeURIComponent('Mufti Menk Stories of the Prophets episode '+n)],['All episodes','https://theclearevidence.org/aspects-of-life/quran/video-series-lessons-from-the-stories-of-the-prophets-as-in-the-noble-quraan-all-episodes-dr-mufti-ismail-menk-english/']]},
 {id:'qadhi', title:'Seerah of Prophet Muhammad', by:'Dr. Yasir Qadhi', eps:104,
  links:n=>[['Watch on YouTube','https://www.youtube.com/results?search_query='+encodeURIComponent('Yasir Qadhi Seerah part '+n)],['Podcast','https://podcasts.apple.com/podcast/id1504509247']]}
];
const SUBJECTS = [['islam','Islam'],['history','History'],['biography','Biography'],['fantasy','Fantasy'],['science_fiction','Science fiction'],['self-help','Self-help'],['science','Science'],['classic_literature','Classics'],['africa','Africa'],['mystery_and_detective_stories','Mystery']];
const DEF = {habits:[{id:'h1',name:'Read Quran'},{id:'h2',name:'Read 20 pages'},{id:'h3',name:'Move 30 minutes'},{id:'h4',name:'Write 300 words'}],
 wake:6, sleep:23, city:'Ann Arbor', state:'MI', country:'US', method:2, school:0, reciter:'ar.alafasy',
 subjects:['islam','history','biography','fantasy'], series:{menk:0, qadhi:0}, list:[]};

/* ---------- state ---------- */
let S = {days:{}, settings:structuredClone(DEF)};
let sel = todayKey(), editH = false, editB = null, undo = null;
const blank = () => ({tasks:[], blocks:[], habits:{}, salah:{}, water:0, mood:null, notes:'', good:['','',''], focus:0, closed:false});
const day = k => S.days[k] || (S.days[k] = blank());
const LS = 'dailyplanner.v1';
function saveLocal() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch (e) {} }
function loadLocal() { try { const v = JSON.parse(localStorage.getItem(LS)); if (v && v.days) { S.days = v.days; S.settings = {...structuredClone(DEF), ...v.settings}; } } catch (e) {} }
const cget = k => { try { return JSON.parse(localStorage.getItem('c:' + k)); } catch (e) { return null; } };
const cset = (k, v) => { try { localStorage.setItem('c:' + k, JSON.stringify(v)); } catch (e) {} };
async function getJSON(u) { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }

/* ---------- sync (Firebase, optional) ---------- */
const dirty = new Set(); let saving = false, tmr = null, col = null, fuser = null, unsub = null, synced = false;
function touch(id) { dirty.add(id); clearTimeout(tmr); tmr = setTimeout(flush, 600); saveLocal(); }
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
  firebase.auth().getRedirectResult().catch(e => toast(authMsg(e)));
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
 $('#syncOff').hidden = on; $('#syncIn').hidden = !on || !!fuser; $('#syncOut').hidden = !fuser;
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
const PAGES = ['today','deen','discover','settings'];
function route() {
 let p = location.hash.slice(1); if (!PAGES.includes(p)) p = 'today';
 PAGES.forEach(x => $('#p-' + x).classList.toggle('on', x === p));
 document.querySelectorAll('.nav a').forEach(a => { const on = a.dataset.p === p; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
 window.scrollTo(0, 0);
 if (p === 'deen') loadDeen();
 if (p === 'discover') loadDiscover();
 if (p === 'settings') renderSettings();
}
addEventListener('hashchange', route);

/* ---------- TODAY ---------- */
let PT = null; // prayer timings
const ptMin = n => PT && PT.t[n] ? toMin(PT.t[n]) : null;
function nextPrayer() {
 if (!PT) return null;
 const now = new Date(), m = now.getHours() * 60 + now.getMinutes();
 for (const n of PRAYERS) { const t = ptMin(n); if (t != null && t > m) return {n, t, in:t - m}; }
 const f = ptMin('Fajr'); return {n:'Fajr', t:f, in:f + 1440 - m, tomorrow:true};
}
function hdr() {
 const now = new Date(), tk = todayKey(), isT = sel === tk, {wake, sleep} = S.settings, h = now.getHours() + now.getMinutes() / 60;
 $('#date').textContent = fromKey(sel).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric'});
 let p, line, g;
 if (isT) {
  p = Math.min(1, Math.max(0, (h - wake) / (sleep - wake))); const left = (sleep - h) * 60;
  g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  line = h < wake ? 'Your day starts at ' + fmtT(wake * 60) : h >= sleep ? 'The day is done. Time to rest' : dur(left) + ' left before ' + fmtT(sleep * 60);
 } else {
  const n = Math.round((fromKey(sel) - fromKey(tk)) / 864e5); p = n < 0 ? 1 : 0;
  g = n < 0 ? 'Looking back' : 'Planning ahead'; line = Math.abs(n) + ' day' + (Math.abs(n) > 1 ? 's' : '') + (n < 0 ? ' ago' : ' from today');
 }
 $('#greet').textContent = 'Assalamu alaikum. ' + g;
 $('#left').textContent = line;
 $('#dialtxt').textContent = Math.round(p * 100) + '%'; $('#ring').style.strokeDashoffset = 263.9 * (1 - p);
 const D = day(sel), dn = D.tasks.filter(t => t.done).length, sp = PRAYERS.filter(x => D.salah && D.salah[x]).length;
 $('#sum').textContent = dn + ' of ' + D.tasks.length + ' tasks done, ' + sp + ' of 5 prayers, ' + dur(D.focus || 0) + ' focused';
 const np = isT && nextPrayer(), ch = $('#nextp');
 if (np) { ch.hidden = false; ch.textContent = 'Next: ' + np.n + ' at ' + fmtT(np.t) + ' (in ' + dur(np.in) + ')'; } else ch.hidden = true;
 const hs = isT ? h : 12, sky = $('#sky'), sun = $('#sun');
 sky.className = 'band sky ' + (hs < 5 || hs >= 21 ? 'night' : hs < 8 ? 'dawn' : hs < 17 ? 'day' : 'dusk');
 const t = hs >= 6 && hs < 20 ? (hs - 6) / 14 : ((hs - 20 + 24) % 24) / 10;
 sun.style.left = (8 + 84 * t) + '%'; sun.style.bottom = (42 + 40 * Math.sin(Math.PI * t)) + '%';
}
function week() {
 const d = fromKey(sel), start = addDays(sel, -((d.getDay() + 6) % 7)), tk = todayKey();
 $('#days').innerHTML = [...Array(7)].map((_, i) => { const k = addDays(start, i), x = fromKey(k), m = S.days[k]?.mood;
  return `<button class="dy ${k === sel ? 'sel' : ''} ${k === tk ? 'td' : ''}" data-act="pick" data-k="${k}" aria-label="${x.toDateString()}"><small>${x.toLocaleDateString('en-US', {weekday:'short'})}</small>${x.getDate()}<i style="background:${m != null ? MOODS[m][1] : 'transparent'}"></i></button>`; }).join('');
}
const row = t => `<li class="task ${t.done ? 'done' : ''}"><button class="chk" data-act="done" data-id="${t.id}" aria-label="Mark done" aria-pressed="${!!t.done}"></button><span class="tx">${esc(t.text)}</span><button class="ic star ${t.top ? 'on' : ''}" data-act="top" data-id="${t.id}" aria-label="Priority">${STAR}</button><button class="ic" data-act="del" data-id="${t.id}" aria-label="Delete">&times;</button></li>`;
function tasks() {
 const D = day(sel), top = D.tasks.filter(t => t.top), rest = D.tasks.filter(t => !t.top);
 let h = top.map(row).join('');
 for (let i = top.length; i < 3; i++) h += `<li class="slot"><span class="num">${i + 1}</span><input class="addtop" placeholder="Add priority ${i + 1}" aria-label="Priority ${i + 1}" autocomplete="off"></li>`;
 $('#top').innerHTML = h;
 $('#list').innerHTML = rest.length ? rest.map(row).join('') : '<li class="empty">Nothing else yet. Add a task below, then tap the star to make it a priority.</li>';
 $('#tcount').textContent = D.tasks.filter(t => t.done).length + ' of ' + D.tasks.length + ' done';
}
function blocks() {
 const {wake, sleep} = S.settings, D = day(sel), H = 52, el = $('#tl');
 let h = ''; for (let x = wake; x < sleep; x++) h += `<div class="hr"><span>${fmtT(x * 60)}</span></div>`;
 const bs = [...D.blocks].sort((a, b) => a.s - b.s), ends = [], lane = {};
 bs.forEach(b => { let l = ends.findIndex(e => e <= b.s); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = b.e; lane[b.id] = l; });
 const L = Math.max(1, ends.length);
 h += bs.map(b => { const c = (CATS.find(c => c[0] === b.c) || CATS[0])[1], top = (b.s / 60 - wake) * H, ht = Math.max(24, (b.e - b.s) / 60 * H - 3);
  return `<button class="blk" data-act="eb" data-id="${b.id}" style="top:${top + 1}px;height:${ht}px;left:calc(var(--g) + (100% - var(--g))*${lane[b.id]}/${L});width:calc((100% - var(--g))/${L} - 4px);--c:${c}"><b>${esc(b.t)}</b><span>${fmtT(b.s)} to ${fmtT(b.e)}</span></button>`; }).join('');
 if (sel === todayKey() && PT) PRAYERS.forEach(n => { const t = ptMin(n) / 60; if (t >= wake && t < sleep) h += `<div style="position:absolute;left:var(--g);right:0;top:${(t - wake) * H}px;border-top:2px dashed #14535c88;z-index:1"><span style="position:absolute;right:4px;top:-9px;font-size:11px;font-weight:800;color:var(--teal);background:var(--card);padding:0 4px">${n}</span></div>`; });
 const now = new Date(), nm = now.getHours() + now.getMinutes() / 60;
 if (sel === todayKey() && nm >= wake && nm < sleep) h += `<div class="now" style="top:${(nm - wake) * H}px"></div>`;
 el.innerHTML = h; el.style.height = (sleep - wake) * H + 'px';
 const tot = {}; D.blocks.forEach(b => tot[b.c] = (tot[b.c] || 0) + (b.e - b.s));
 const all = Object.values(tot).reduce((a, b) => a + b, 0), mx = Math.max(1, ...Object.values(tot));
 $('#bars').innerHTML = all ? `<div style="font-size:14px;font-weight:700;color:var(--mute)">${dur(all)} planned</div>` + CATS.filter(c => tot[c[0]]).map(c => `<div class="bar"><span>${c[0]}</span><i style="width:${tot[c[0]] / mx * 100}%;background:${c[1]}"></i><em>${dur(tot[c[0]])}</em></div>`).join('') : '<div class="empty">No blocks yet. Add one below to plan your hours.</div>';
 const opt = (a, b, v) => { let o = ''; for (let x = a; x <= b; x++) o += `<option value="${x}" ${x === v ? 'selected' : ''}>${x === 24 ? 'midnight' : fmtT(x * 60)}</option>`; return o; };
 $('#wake').innerHTML = opt(3, 12, wake); $('#sleep').innerHTML = opt(18, 24, sleep);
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
 $('#salahT').innerHTML = PRAYERS.map(n => `<button class="sl ${D.salah?.[n] ? 'on' : ''} ${np && np.n === n && !np.tomorrow ? 'nx' : ''}" data-act="salah" data-n="${n}" aria-pressed="${!!D.salah?.[n]}">${n}<small>${PT && sel === todayKey() ? fmtT(ptMin(n)) : ''}</small></button>`).join('');
}
function well() {
 const D = day(sel);
 $('#drops').innerHTML = [...Array(8)].map((_, i) => `<button class="drop ${i < D.water ? 'on' : ''}" data-act="water" data-i="${i}" aria-label="${i + 1} glasses"></button>`).join('');
 $('#wtxt').textContent = D.water + ' of 8 glasses';
 $('#moods').innerHTML = MOODS.map((m, i) => `<button class="md ${D.mood === i ? 'on' : ''}" style="--c:${m[1]}" data-act="mood" data-i="${i}" aria-pressed="${D.mood === i}"><i></i>${m[0]}</button>`).join('');
 const d = fromKey(sel), start = addDays(sel, -((d.getDay() + 6) % 7));
 $('#mweek').innerHTML = [...Array(7)].map((_, i) => { const k = addDays(start, i), m = S.days[k]?.mood; return `<div><i style="${m != null ? 'background:' + MOODS[m][1] : ''}"></i>${fromKey(k).toLocaleDateString('en-US', {weekday:'narrow'})}</div>`; }).join('');
}
function reflect() {
 const D = day(sel), a = document.activeElement;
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
 document.querySelectorAll('#pre button').forEach(b => b.classList.toggle('on', +b.dataset.m === F.len && !!b.dataset.b === F.brk));
 $('#ftot').textContent = dur(day(todayKey()).focus || 0) + ' today';
}
let actx = null;
function beep() { try { if (!actx) return; const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = 660; g.gain.setValueAtTime(.2, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + 1.2); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 1.2); } catch (e) {} }
setInterval(() => { if (!F.run) return; F.left = (F.end - Date.now()) / 1000;
 if (F.left <= 0) { F.run = false; F.left = 0; beep();
  if (!F.brk) { const k = todayKey(); day(k).focus = (day(k).focus || 0) + F.len; touch('d' + k); toast('Focus session done. ' + F.len + ' minutes added.'); } else toast('Break over');
  renderToday(); } else focusUI(); }, 250);
function renderToday() { hdr(); week(); tasks(); blocks(); habits(); salahToday(); well(); reflect(); focusUI(); }

/* ---------- DEEN ---------- */
let AY = null, HD = null;
async function loadPrayer(force) {
 const s = S.settings, tk = todayKey(), ck = 'pray:' + tk + ':' + [s.city, s.state, s.country, s.method, s.school].join('|');
 let v = !force && cget(ck);
 try {
  if (!v) {
   const [y, m, d] = tk.split('-');
   const j = await getJSON(`https://api.aladhan.com/v1/timingsByCity/${d}-${m}-${y}?city=${encodeURIComponent(s.city)}&state=${encodeURIComponent(s.state)}&country=${encodeURIComponent(s.country)}&method=${s.method}&school=${s.school}`);
   v = {t:j.data.timings, h:j.data.date.hijri}; cset(ck, v);
  }
  PT = v; renderPrayer(); hdr(); salahToday(); blocks();
 } catch (e) { $('#pt').innerHTML = '<p class="err">Could not load prayer times. Check your connection or the city in Settings.</p>'; }
}
function renderPrayer() {
 if (!PT) return;
 const h = PT.h, s = S.settings;
 $('#hijri').textContent = h.day + ' ' + h.month.en + ' ' + h.year + ' AH';
 $('#deenSub').textContent = fromKey(todayKey()).toLocaleDateString('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
 $('#ptCity').textContent = s.city + (s.state ? ', ' + s.state : '');
 const D = day(todayKey()), np = nextPrayer();
 $('#pt').innerHTML = ['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'].map(n => {
  const isP = PRAYERS.includes(n), on = isP && D.salah?.[n];
  return `<div class="ptr ${n === 'Sunrise' ? 'sr' : ''} ${np && np.n === n && !np.tomorrow ? 'nx' : ''} ${on ? 'on' : ''}">${isP ? `<button class="chk" data-act="salahD" data-n="${n}" aria-pressed="${!!on}" aria-label="Prayed ${n}"></button>` : '<span style="width:40px"></span>'}<b>${n}</b><time>${fmtT(toMin(PT.t[n]))}</time></div>`;
 }).join('') + (np ? `<p class="note">Next: ${np.n} in ${dur(np.in)}</p>` : '');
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
 $('#ayah').innerHTML = `<p class="ayah" lang="ar">${esc(v.ar)}</p><p class="tr">${esc(v.en)}</p><div class="ref">Surah ${esc(v.sur)} (${esc(v.surT)}) ${v.sn}:${v.an}</div><audio controls preload="none" src="${esc(httpsOnly(v.audio))}"></audio><p class="note">Recited by ${esc(v.rc)}. <a href="https://quran.com/${v.sn}/${v.an}" target="_blank" rel="noopener">Read the full surah on Quran.com</a></p>`;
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
 try {
  if (!v) { v = await fetchHadith(random ? Math.floor(Math.random() * 1e6) : dayNum()); if (!random) cset(ck, v); }
  HD = v; renderHadith();
 } catch (e) { $('#hadith').innerHTML = '<p class="err">Could not load a hadith. Check your connection.</p>'; }
}
function renderHadith() {
 const v = HD; if (!v) return;
 const isSahihBook = v.slug === 'bukhari' || v.slug === 'muslim';
 $('#hadith').innerHTML = `<p class="had">${esc(v.text)}</p><div>${v.grades.length ? v.grades.map(g => `<span class="grade">${esc(g)}</span>`).join('') : isSahihBook ? '<span class="grade">Sahih collection</span>' : ''}</div><div class="ref">${esc(v.book)}, hadith ${esc(v.num)}${v.ref && v.ref.book ? ' (book ' + esc(v.ref.book) + ', hadith ' + esc(v.ref.hadith) + ')' : ''}</div>`;
}
function renderSeries() {
 const done = S.settings.series || {};
 $('#series').innerHTML = SERIES.map(s => { const d = Math.min(done[s.id] || 0, s.eps), n = Math.min(d + 1, s.eps), fin = d >= s.eps;
  return `<div class="ser"><h3>${esc(s.title)}</h3><div class="by">${esc(s.by)}, ${s.eps} episodes</div><div class="prog"><i style="width:${d / s.eps * 100}%"></i></div><div class="by">${d} of ${s.eps} done</div>${fin ? '<p class="ep">Series complete. Masha Allah.</p>' : `<p class="ep">Today: episode ${n}</p>`}<div class="row">${s.links(n).map(l => `<a class="btn sm" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}${fin ? `<button class="btn sm" data-act="serReset" data-id="${s.id}">Start again</button>` : `<button class="btn sm p" data-act="serDone" data-id="${s.id}">Mark episode ${n} done</button>`}${d ? `<button class="linkb" data-act="serBack" data-id="${s.id}">Undo</button>` : ''}</div></div>`; }).join('') + '<p class="note">YouTube buttons open a search for that episode on YouTube.</p>';
}
function loadDeen() { renderSeries(); if (!PT) loadPrayer(); else renderPrayer(); if (!AY) loadAyah(); if (!HD) loadHadith(); }

/* ---------- DISCOVER ---------- */
let AN = null, BK = null, AIR = null;
const animeObj = a => ({id:a.mal_id, title:a.title_english || a.title, img:a.images?.webp?.large_image_url || a.images?.jpg?.large_image_url || '', score:a.score, eps:a.episodes, year:a.year || a.aired?.prop?.from?.year, syn:a.synopsis || '', url:a.url, genres:(a.genres || []).map(g => g.name)});
async function loadAnime(random) {
 const ck = 'anime:' + todayKey();
 let v = !random && cget(ck);
 try {
  if (!v) {
   const sd = random ? Math.floor(Math.random() * 1e6) : dayNum(), page = sd % 8 + 1;
   const j = await getJSON(`https://api.jikan.moe/v4/anime?genres=1&order_by=score&sort=desc&min_score=7&sfw=true&type=tv&limit=25&page=${page}`);
   const list = j.data || []; if (!list.length) throw 0;
   v = animeObj(list[(sd * 7) % list.length]); if (!random) cset(ck, v);
  }
  AN = v; renderAnime();
 } catch (e) { $('#anime').innerHTML = '<p class="err">Could not load an anime pick. Try again in a minute.</p>'; }
}
function renderAnime() {
 const a = AN; if (!a) return;
 const saved = S.settings.list.some(x => x.id === 'a' + a.id);
 $('#anime').innerHTML = `<div class="pick"><img src="${esc(httpsOnly(a.img))}" alt="" loading="lazy"><div><h3>${esc(a.title)}</h3><div class="meta">${[a.score ? 'Score ' + a.score : '', a.eps ? a.eps + ' episodes' : '', a.year || ''].filter(Boolean).map(esc).join(', ')}</div><div class="tags">${a.genres.slice(0, 4).map(g => `<span>${esc(g)}</span>`).join('')}</div></div></div><p class="syn">${esc(clip(a.syn.replace(/\[Written by MAL Rewrite\]/, ''), 420))}</p><div class="row"><a class="btn sm" href="${esc(httpsOnly(a.url))}" target="_blank" rel="noopener">See on MyAnimeList</a><button class="btn sm ${saved ? '' : 'p'}" data-act="save" data-kind="anime">${saved ? 'In your list' : 'Add to my list'}</button></div>`;
}
async function loadAiring() {
 const ck = 'airing:' + todayKey();
 let v = cget(ck);
 try {
  if (!v) { const j = await getJSON('https://api.jikan.moe/v4/seasons/now?filter=tv&sfw=true&limit=25'); v = (j.data || []).filter(a => (a.genres || []).some(g => g.mal_id === 1)).map(animeObj).slice(0, 15); cset(ck, v); }
  AIR = v;
  $('#airing').innerHTML = v.length ? v.map(a => `<a href="${esc(httpsOnly(a.url))}" target="_blank" rel="noopener"><img src="${esc(httpsOnly(a.img))}" alt="" loading="lazy">${esc(a.title)}</a>`).join('') : '<p class="empty">Nothing found this season.</p>';
 } catch (e) { $('#airing').innerHTML = '<p class="err">Could not load this season.</p>'; }
}
async function loadBook(random) {
 const ck = 'book:' + todayKey() + ':' + S.settings.subjects.join(',');
 let v = !random && cget(ck);
 try {
  if (!v) {
   const subs = S.settings.subjects.length ? S.settings.subjects : ['history'];
   const sd = random ? Math.floor(Math.random() * 1e6) : dayNum(), sub = subs[sd % subs.length];
   const j = await getJSON(`https://openlibrary.org/subjects/${encodeURIComponent(sub)}.json?limit=80&ebooks=true`);
   const w = (j.works || []).filter(x => x.cover_id); if (!w.length) throw 0;
   const b = w[(sd * 13) % w.length];
   v = {key:b.key, title:b.title, authors:(b.authors || []).map(a => a.name).join(', '), year:b.first_publish_year, cover:b.cover_id, subName:(SUBJECTS.find(s => s[0] === sub) || [, sub])[1], desc:''};
   try { const d = await getJSON('https://openlibrary.org' + b.key + '.json'); let ds = d.description; if (ds && typeof ds === 'object') ds = ds.value; v.desc = ds ? clip(String(ds).replace(/\r/g, ''), 500) : ''; } catch (e) {}
   if (!random) cset(ck, v);
  }
  BK = v; renderBook();
 } catch (e) { $('#book').innerHTML = '<p class="err">Could not load a book pick. Try again in a minute.</p>'; }
}
function renderBook() {
 const b = BK; if (!b) return;
 const saved = S.settings.list.some(x => x.id === 'b' + b.key), q = encodeURIComponent(b.title + ' ' + b.authors);
 $('#book').innerHTML = `<div class="pick"><img src="https://covers.openlibrary.org/b/id/${encodeURIComponent(b.cover)}-M.jpg" alt="" loading="lazy"><div><h3>${esc(b.title)}</h3><div class="meta">${esc(b.authors)}${b.year ? ', first published ' + esc(b.year) : ''}</div><div class="tags"><span>${esc(b.subName)}</span></div></div></div>${b.desc ? `<p class="syn">${esc(b.desc)}</p>` : ''}<div class="row"><a class="btn sm p" href="https://openlibrary.org${esc(b.key)}" target="_blank" rel="noopener">Read or borrow free</a><a class="btn sm" href="https://search.worldcat.org/search?q=${q}" target="_blank" rel="noopener">Find in a library</a><a class="btn sm" href="https://bookshop.org/search?keywords=${q}" target="_blank" rel="noopener">Buy</a><button class="btn sm" data-act="save" data-kind="book">${saved ? 'In your list' : 'Add to my list'}</button></div><p class="note">Open Library lends many books free with an account. Some can only be read in the browser.</p>`;
}
function renderList() {
 const L = S.settings.list;
 $('#listCount').textContent = L.length ? L.filter(x => !x.done).length + ' to go' : '';
 $('#mylist').innerHTML = L.length ? L.map(x => `<div class="li ${x.done ? 'done' : ''}"><img src="${esc(httpsOnly(x.img))}" alt="" loading="lazy"><div><b>${esc(x.title)}</b><span>${x.kind === 'anime' ? 'Anime' : 'Book'}${x.sub ? ', ' + esc(x.sub) : ''}</span></div><a class="ic" href="${esc(httpsOnly(x.url))}" target="_blank" rel="noopener" aria-label="Open">&#8599;</a><button class="ic" data-act="listDone" data-id="${esc(x.id)}" aria-label="${x.done ? 'Mark not finished' : 'Mark finished'}">${x.done ? '&#8634;' : '&#10003;'}</button><button class="ic" data-act="listDel" data-id="${esc(x.id)}" aria-label="Remove">&times;</button></div>`).join('') : '<p class="empty">Save anime and books here with Add to my list.</p>';
}
function loadDiscover() { renderList(); if (!AN) loadAnime(); if (!BK) loadBook(); if (!AIR) setTimeout(loadAiring, 900); }

/* ---------- SETTINGS ---------- */
async function renderSettings() {
 const s = S.settings;
 $('#sCity').value = s.city; $('#sState').value = s.state; $('#sCountry').value = s.country; $('#sMethod').value = String(s.method); $('#sSchool').value = String(s.school);
 $('#sSubs').innerHTML = SUBJECTS.map(x => `<button class="pill ${s.subjects.includes(x[0]) ? 'on' : ''}" data-act="subj" data-s="${x[0]}" aria-pressed="${s.subjects.includes(x[0])}">${x[1]}</button>`).join('');
 let rcs = cget('reciters');
 if (!rcs) { try { const j = await getJSON('https://api.alquran.cloud/v1/edition?format=audio&language=ar&type=versebyverse'); rcs = j.data.map(e => [e.identifier, e.englishName]); cset('reciters', rcs); } catch (e) { rcs = [['ar.alafasy','Mishary Alafasy']]; } }
 $('#sReciter').innerHTML = rcs.map(r => `<option value="${esc(r[0])}" ${r[0] === s.reciter ? 'selected' : ''}>${esc(r[1])}</option>`).join('');
 syncUI();
}

/* ---------- toast / undo ---------- */
let tt = null;
function toast(msg, canUndo) { $('#tmsg').textContent = msg; $('#tundo').hidden = !canUndo; $('#toast').style.transform = 'translate(-50%,0)'; clearTimeout(tt); tt = setTimeout(() => $('#toast').style.transform = 'translate(-50%,200%)', 5000); }
function keep(keys) { undo = keys.map(k => [k, JSON.stringify(k === 'settings' ? S.settings : day(k))]); }
$('#tundo').onclick = () => { if (!undo) return; undo.forEach(([k, v]) => { if (k === 'settings') { S.settings = JSON.parse(v); touch('settings'); } else { S.days[k] = JSON.parse(v); touch('d' + k); } }); undo = null; $('#toast').style.transform = 'translate(-50%,200%)'; renderAll(); };

/* ---------- events ---------- */
document.addEventListener('click', async e => {
 const b = e.target.closest('[data-act]'); if (!b) return;
 const a = b.dataset.act, id = b.dataset.id, D = day(sel), T = () => D.tasks.find(t => t.id === id); let doc = 'd' + sel;
 switch (a) {
  case 'pick': sel = b.dataset.k; renderToday(); return;
  case 'wk': sel = addDays(sel, +b.dataset.n); renderToday(); return;
  case 'today': sel = todayKey(); renderToday(); return;
  case 'done': { const t = T(); if (!t) return; t.done = !t.done; break; }
  case 'top': { const t = T(); if (!t) return; if (!t.top && D.tasks.filter(x => x.top).length >= 3) { toast('Three priorities at most. Unstar one first.'); return; } t.top = !t.top; break; }
  case 'del': keep([sel]); D.tasks = D.tasks.filter(t => t.id !== id); toast('Task deleted', true); break;
  case 'eb': { const x = D.blocks.find(x => x.id === id); if (!x) return; editB = id; $('#bt').value = x.t; $('#bs').value = toVal(x.s); $('#be').value = toVal(x.e); $('#bc').value = x.c; $('#bsave').textContent = 'Save block'; $('#bdel').hidden = $('#bcancel').hidden = false; $('#bt').focus(); return; }
  case 'hab': if (D.habits[id]) delete D.habits[id]; else D.habits[id] = true; break;
  case 'edith': editH = !editH; habits(); if (editH) $('#newhab').focus(); return;
  case 'delh': keep(['settings']); S.settings.habits = S.settings.habits.filter(h => h.id !== id); doc = 'settings'; toast('Habit removed', true); break;
  case 'salah': { const n = b.dataset.n; D.salah = {...(D.salah || {})}; D.salah[n] = !D.salah[n]; break; }
  case 'salahD': { const k = todayKey(), DD = day(k), n = b.dataset.n; DD.salah = {...(DD.salah || {})}; DD.salah[n] = !DD.salah[n]; touch('d' + k); renderPrayer(); renderToday(); return; }
  case 'water': { const i = +b.dataset.i; D.water = D.water === i + 1 ? i : i + 1; break; }
  case 'mood': { const i = +b.dataset.i; D.mood = D.mood === i ? null : i; break; }
  case 'close': {
   if (D.closed) { D.closed = false; break; }
   const nk = addDays(sel, 1); keep([sel, nk]); const open = D.tasks.filter(t => !t.done), N = day(nk);
   open.forEach(t => N.tasks.push({id:uid(), text:t.text, done:false, top:false}));
   D.tasks = D.tasks.filter(t => t.done); D.closed = true; touch('d' + nk);
   toast(open.length ? open.length + ' open task' + (open.length > 1 ? 's' : '') + ' moved to tomorrow' : 'Day closed. Nothing left open.', true); break; }
  case 'pre': if (F.run) return; F = {len:+b.dataset.m, left:+b.dataset.m * 60, end:0, run:false, brk:!!b.dataset.b}; focusUI(); return;
  case 'fgo':
   try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (x) {}
   if (F.run) { F.run = false; F.left = (F.end - Date.now()) / 1000; } else { if (F.left <= 0) F.left = F.len * 60; F.end = Date.now() + F.left * 1000; F.run = true; } focusUI(); return;
  case 'freset': F.run = false; F.left = F.len * 60; focusUI(); return;
  case 'ayahNew': $('#ayah').innerHTML = '<p class="loading">Loading verse</p>'; loadAyah(true); return;
  case 'hadNew': $('#hadith').innerHTML = '<p class="loading">Loading hadith</p>'; loadHadith(true); return;
  case 'serDone': case 'serBack': case 'serReset': {
   keep(['settings']); const s = S.settings.series = {...(S.settings.series || {})}, cur = s[id] || 0;
   s[id] = a === 'serDone' ? cur + 1 : a === 'serBack' ? Math.max(0, cur - 1) : 0;
   touch('settings'); renderSeries(); if (a === 'serDone') toast('Episode marked done. Jazak Allah khair.', true); return; }
  case 'animeNew': $('#anime').innerHTML = '<p class="loading">Finding another pick</p>'; loadAnime(true); return;
  case 'bookNew': $('#book').innerHTML = '<p class="loading">Finding another pick</p>'; loadBook(true); return;
  case 'save': {
   const L = S.settings.list, isA = b.dataset.kind === 'anime';
   const item = isA ? (AN && {id:'a' + AN.id, kind:'anime', title:AN.title, sub:AN.year ? String(AN.year) : '', img:AN.img, url:AN.url})
                    : (BK && {id:'b' + BK.key, kind:'book', title:BK.title, sub:BK.authors, img:`https://covers.openlibrary.org/b/id/${BK.cover}-S.jpg`, url:'https://openlibrary.org' + BK.key});
   if (!item || L.some(x => x.id === item.id)) return;
   L.unshift({...item, done:false}); touch('settings'); isA ? renderAnime() : renderBook(); renderList(); toast('Added to your list'); return; }
  case 'listDone': { const x = S.settings.list.find(x => x.id === id); if (x) { x.done = !x.done; touch('settings'); renderList(); } return; }
  case 'listDel': keep(['settings']); S.settings.list = S.settings.list.filter(x => x.id !== id); touch('settings'); renderList(); if (AN) renderAnime(); if (BK) renderBook(); toast('Removed from your list', true); return;
  case 'subj': { const s = b.dataset.s, L = S.settings.subjects; S.settings.subjects = L.includes(s) ? L.filter(x => x !== s) : [...L, s]; touch('settings'); BK = null; renderSettings(); return; }
  case 'savePray': {
   Object.assign(S.settings, {city:$('#sCity').value.trim() || 'Ann Arbor', state:$('#sState').value.trim(), country:$('#sCountry').value.trim() || 'US', method:+$('#sMethod').value, school:+$('#sSchool').value});
   touch('settings'); PT = null; await loadPrayer(true); toast(PT ? 'Prayer times updated for ' + S.settings.city : 'Saved, but prayer times could not load'); return; }
  case 'google': {
   const p = new firebase.auth.GoogleAuthProvider();
   try { await firebase.auth().signInWithPopup(p); }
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
function importData(txt) {
 let v; try { v = JSON.parse(txt); } catch (e) { toast('That does not look like planner data.'); return; }
 if (!v || typeof v.days !== 'object') { toast('That does not look like planner data.'); return; }
 let n = 0;
 Object.entries(v.days).forEach(([k, d]) => { if (/^\d{4}-\d\d-\d\d$/.test(k) && d) { S.days[k] = {...blank(), ...d}; dirty.add('d' + k); n++; } });
 if (v.settings) {
  const old = S.settings, ns = v.settings;
  const habits = [...old.habits]; (ns.habits || []).forEach(h => { if (h && h.id && !habits.some(x => x.id === h.id)) habits.push({id:String(h.id), name:String(h.name)}); });
  S.settings = {...old, habits, wake:ns.wake ?? old.wake, sleep:ns.sleep ?? old.sleep, ...(ns.list ? {list:ns.list} : {}), ...(ns.series ? {series:ns.series} : {})};
  dirty.add('settings');
 }
 $('#pasteData').value = ''; saveLocal(); flush(); renderAll(); toast('Imported ' + n + ' day' + (n === 1 ? '' : 's') + ' of planner data');
}
$('#importFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; f.text().then(importData); e.target.value = ''; });
$('#sReciter').addEventListener('change', e => { S.settings.reciter = e.target.value; touch('settings'); AY = null; toast('Reciter saved'); });
$('#taskform').addEventListener('submit', e => { e.preventDefault(); const v = $('#newtask').value.trim(); if (!v) return; day(sel).tasks.push({id:uid(), text:v, done:false, top:false}); $('#newtask').value = ''; touch('d' + sel); renderToday(); });
document.addEventListener('keydown', e => {
 if (e.key !== 'Enter' || !e.target.classList.contains('addtop')) return; e.preventDefault();
 const v = e.target.value.trim(); if (!v) return; e.target.value = ''; day(sel).tasks.push({id:uid(), text:v, done:false, top:true}); touch('d' + sel); renderToday(); const nx = $('.addtop'); if (nx) nx.focus();
});
document.addEventListener('focusout', e => {
 if (!e.target.classList || !e.target.classList.contains('addtop')) return; const v = e.target.value.trim(); if (!v) return;
 e.target.value = ''; day(sel).tasks.push({id:uid(), text:v, done:false, top:true}); touch('d' + sel); setTimeout(renderToday, 0);
});
$('#bc').innerHTML = CATS.map(c => `<option>${c[0]}</option>`).join('');
const resetB = () => { editB = null; $('#bt').value = ''; $('#bsave').textContent = 'Add block'; $('#bdel').hidden = $('#bcancel').hidden = true; };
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
$('#wake').onchange = e => { S.settings.wake = +e.target.value; touch('settings'); renderToday(); };
$('#sleep').onchange = e => { S.settings.sleep = +e.target.value; touch('settings'); renderToday(); };
$('#hform').addEventListener('submit', e => { e.preventDefault(); const v = $('#newhab').value.trim(); if (!v) return; S.settings.habits.push({id:uid(), name:v}); $('#newhab').value = ''; touch('settings'); habits(); });
$('#notes').addEventListener('input', e => { day(sel).notes = e.target.value; touch('d' + sel); });
[0, 1, 2].forEach(i => $('#g' + i).addEventListener('input', e => { const D = day(sel); D.good = [...(D.good || ['', '', ''])]; D.good[i] = e.target.value; touch('d' + sel); }));

function renderAll() { renderToday(); renderPrayer(); renderSeries(); renderList(); if (AN) renderAnime(); if (BK) renderBook(); }

/* ---------- start ---------- */
let lastDay = todayKey();
setInterval(() => {
 if (todayKey() !== lastDay) { if (sel === lastDay) sel = todayKey(); lastDay = todayKey(); PT = AY = HD = AN = BK = AIR = null; loadPrayer(); }
 hdr(); salahToday(); if (sel === todayKey()) blocks(); if (PT) renderPrayer();
}, 60000);
loadLocal();
renderToday();
route();
loadPrayer();
initSync();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
