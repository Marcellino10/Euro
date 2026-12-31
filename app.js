'use strict';
(function () {
  const CFG = window.EURO_CONFIG || {};
  const $ = (id) => document.getElementById(id);

  const ACTS = {
    m: { ar: 'قداس', en: 'Mass', ico: '⛪' },
    s: { ar: 'فقرة افتتاحية', en: 'Service', ico: '🎤' },
    c: { ar: 'درس الفصل', en: 'Class', ico: '📖' },
    t: { ar: 'تسبحة', en: 'Tasbeha', ico: '🎶' },
    b: { ar: 'بونص', en: 'Bonus', ico: '🎁' }   // given by a servant from the admin page, never scanned
  };

  const T = {
    ar: {
      appName: 'محفظة اليورو', setupIntro: 'احضر، امسح الكود، واجمع اليورو!', yourName: 'اسمك بالكامل',
      namePh: 'مثال: مينا جرجس', start: 'ابدأ', haveCode: 'عندي كود استرجاع', recoveryCode: 'كود الاسترجاع',
      restore: 'استرجع محفظتي', back: 'رجوع', hello: 'أهلاً', balance: 'رصيدك', history: 'آخر الحضور',
      scan: 'امسح الكود', scanHint: 'وجّه الكاميرا على كود الـ QR', cancel: 'إلغاء', ok: 'تمام', scanAgain: 'امسح تاني',
      recoveryHint: 'احتفظ بالكود ده عشان ترجّع رصيدك لو غيّرت الموبايل',
      nameShort: 'اكتب اسمك بالكامل', needNet: 'محتاج إنترنت للاسترجاع. جرّب تاني وانت متصل.',
      badCode: 'الكود ده مش موجود', noSync: 'الاسترجاع مش متاح دلوقتي',
      synced: 'الرصيد متسجّل عند الخادم', pending: (n) => `${n} يورو مستني الإنترنت عشان يتبعت`,
      localOnly: 'الرصيد محفوظ على الموبايل', syncing: 'جاري الإرسال…',
      empty: 'لسه مفيش يورو. امسح أول كود!', waiting: 'مستني الإرسال',
      gotTitle: (v) => `+${v} يورو!`, gotText: (a) => `اتسجّل حضورك في ${a}`,
      eNotOurs: ['ده مش كود يورو', 'امسح الكود اللي الخادم بيعرضه.'],
      eFake: ['كود غير صحيح', 'الكود ده مش أصلي.'],
      eDup: ['أخدته قبل كده', 'انت مسجّل اليورو ده بالفعل.'],
      eExpired: ['الكود انتهى', 'الكود ده كان ليوم فات.'],
      eNotYet: ['لسه بدري', 'الكود ده ليوم لسه ماجاش. اتأكد من تاريخ الموبايل.'],
      eEarly: ['لسه بدري', 'الكود ده بيشتغل من الساعة '],
      eClosed: ['الوقت خلص', 'ميعاد تسجيل الفقرة دي انتهى.'],
      eCam: ['الكاميرا مش شغّالة', 'اسمح للتطبيق باستخدام الكاميرا من الإعدادات وجرّب تاني.'],
      bonusTitle: (v) => `🎁 بونص ${v} يورو!`, bonusText: 'الخادم إدّالك بونص. برافو عليك!',
      verseTitle: 'آية اليوم', like: '🤍 عجبتني الآية', liked: '❤️ حبّيت الآية دي', likedHist: 'حبّيت آية اليوم',
      pushTip: '🔔 فعّل الإشعارات عشان توصلك آية اليوم حتى لو التطبيق مقفول', pushBtn: 'فعّل',
      pushOnTitle: '🔔 الإشعارات اشتغلت', pushOnText: 'هتوصلك آية اليوم على الموبايل أول ما الخادم يبعتها.',
      install: 'تثبيت', tipIos: 'للتثبيت: دوس على زر المشاركة ثم «إضافة إلى الشاشة الرئيسية»',
      tipAndroid: 'ثبّت التطبيق على موبايلك عشان يشتغل من غير إنترنت', otherLang: 'English'
    },
    en: {
      appName: 'Euro Wallet', setupIntro: 'Attend, scan the code, collect Euros!', yourName: 'Your full name',
      namePh: 'e.g. Mina Gerges', start: 'Start', haveCode: 'I have a recovery code', recoveryCode: 'Recovery code',
      restore: 'Restore my wallet', back: 'Back', hello: 'Hello', balance: 'Your balance', history: 'Recent attendance',
      scan: 'Scan code', scanHint: 'Point the camera at the QR code', cancel: 'Cancel', ok: 'OK', scanAgain: 'Scan again',
      recoveryHint: 'Keep this code to get your balance back if you change phones',
      nameShort: 'Please type your full name', needNet: 'Restoring needs internet. Try again when connected.',
      badCode: 'This code was not found', noSync: 'Restore is not available right now',
      synced: 'Balance saved with your servant', pending: (n) => `${n} Euro waiting for internet to send`,
      localOnly: 'Balance saved on this phone', syncing: 'Sending…',
      empty: 'No Euros yet. Scan your first code!', waiting: 'waiting to send',
      gotTitle: (v) => `+${v} Euro!`, gotText: (a) => `Your attendance at ${a} is recorded`,
      eNotOurs: ['Not a Euro code', 'Scan the code your servant is showing.'],
      eFake: ['Invalid code', 'This code is not genuine.'],
      eDup: ['Already collected', 'You already have this Euro.'],
      eExpired: ['Code expired', 'This code was for a past day.'],
      eNotYet: ['Too early', 'This code is for a future day. Check your phone date.'],
      eEarly: ['Too early', 'This code works from '],
      eClosed: ['Time is over', 'Scanning for this activity has closed.'],
      eCam: ['Camera not available', 'Allow camera access for this app in settings and try again.'],
      bonusTitle: (v) => `🎁 ${v} Euro bonus!`, bonusText: 'Your servant gave you a bonus. Well done!',
      verseTitle: 'Verse of the day', like: '🤍 I love this verse', liked: '❤️ You loved this verse', likedHist: 'Loved the verse of the day',
      pushTip: '🔔 Turn on notifications to get the verse of the day even when the app is closed', pushBtn: 'Turn on',
      pushOnTitle: '🔔 Notifications are on', pushOnText: 'You will get the verse of the day on your phone as soon as your servant sends it.',
      install: 'Install', tipIos: 'To install: tap the Share button, then "Add to Home Screen"',
      tipAndroid: 'Install the app on your phone so it works offline', otherLang: 'عربي'
    }
  };

  /* ---------- storage ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('euro.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('euro.' + k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } }
  };
  let lang = store.get('lang', CFG.lang === 'en' ? 'en' : 'ar');
  let profile = store.get('profile', null);          // {id, name, registered}
  let events = store.get('events', []);              // {key, act, date, value, ts, code, synced, note?}
  let verse = store.get('verse', null);              // {id, text, ref}: verse of the day sent by the servant
  let likes = store.get('likes', []);                // {id, text, ref, ts, synced}: verses the member loved
  const saveLikes = () => store.set('likes', likes);
  const t = (k) => T[lang][k];
  const saveEvents = () => store.set('events', events);

  /* ---------- helpers ---------- */
  function b64uToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s); const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function newId() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const r = crypto.getRandomValues(new Uint8Array(8));
    return 'M-' + Array.from(r, (b) => abc[b % 32]).join('');
  }
  function fmtDate(d8) {
    const d = new Date(+d8.slice(0, 4), +d8.slice(4, 6) - 1, +d8.slice(6, 8));
    return d.toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }
  const total = () => events.reduce((s, e) => s + e.value, 0);

  /* ---------- QR code checking ---------- */
  // Code format: E1.<activity>.<yyyymmdd>.<euros>.<serverTag>.<signature>
  let keyPromise;
  function pubKey() {
    if (!keyPromise) keyPromise = crypto.subtle.importKey('jwk', CFG.publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return keyPromise;
  }
  function parseCode(code) {
    const p = String(code).trim().split('.');
    if (p.length < 5 || p[0] !== 'E1' || !ACTS[p[1]] || !/^\d{8}$/.test(p[2]) || !/^[1-9]\d?$/.test(p[3])) return null;
    return { act: p[1], date: p[2], value: +p[3], key: p[1] + '.' + p[2], msg: p.slice(0, 5).join('.'), sig: p[5] };
  }
  async function redeem(text) {
    const c = parseCode(text);
    if (!c || !c.sig || String(text).trim().split('.').length !== 6) return { err: 'eNotOurs' };
    let ok = false;
    try {
      ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await pubKey(), b64uToBytes(c.sig), new TextEncoder().encode(c.msg));
    } catch (e) { ok = false; }
    if (!ok) return { err: 'eFake' };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const day = new Date(+c.date.slice(0, 4), +c.date.slice(4, 6) - 1, +c.date.slice(6, 8));
    const diff = Math.round((today - day) / 86400000);
    if (diff < 0) return { err: 'eNotYet' };
    const rule = (CFG.hours || {})[c.act];
    if (rule) {
      const mins = (hm) => { const x = String(hm).split(':'); return (+x[0]) * 60 + (+x[1] || 0); };
      const nowM = now.getHours() * 60 + now.getMinutes();
      if (diff > 0) return { err: 'eExpired' };
      if (rule.from && nowM < mins(rule.from)) return { err: 'eEarly', at: rule.from };
      if (rule.to && nowM > mins(rule.to)) return { err: 'eClosed' };
    } else if (diff > (CFG.graceDays || 0)) return { err: 'eExpired' };
    if (events.some((e) => e.key === c.key)) return { err: 'eDup' };

    events.push({ key: c.key, act: c.act, date: c.date, value: c.value, ts: Date.now(), code: c.msg, synced: false });
    saveEvents();
    return { ok: true, act: c.act, value: c.value };
  }

  /* ---------- sync with the Google Sheet ---------- */
  let syncing = false;
  let lastPull = 0;   // when we last asked the sheet for Euros added by the servant
  async function post(body) {
    const res = await fetch(CFG.syncUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // plain text avoids a CORS preflight
      body: JSON.stringify(body)
    });
    return res.json();
  }
  // Returns the events that were new to this phone
  function mergeServer(list) {
    const have = {}, fresh = [];
    events.forEach((e) => { have[e.key] = e; });
    (list || []).forEach((s) => {
      const c = parseCode(s.code);
      if (!c) return;
      const note = typeof s.note === 'string' ? s.note.slice(0, 100) : '';   // the servant's reason for a bonus
      if (have[c.key]) { have[c.key].synced = true; if (note) have[c.key].note = note; }
      else {
        const e = { key: c.key, act: c.act, date: c.date, value: c.value, ts: s.ts || Date.now(), code: c.msg, synced: true };
        if (note) e.note = note;
        events.push(e); fresh.push(e);
      }
    });
    events.sort((a, b) => a.ts - b.ts);
    saveEvents();
    return fresh;
  }
  async function sync() {
    if (syncing || !CFG.syncUrl || !profile || navigator.onLine === false) return;
    syncing = true;
    const push = await pushToSend();
    const pending = events.filter((e) => !e.synced);
    const newLikes = likes.filter((l) => !l.synced);
    if (!pending.length && !newLikes.length && profile.registered && Date.now() - lastPull < 10 * 60000) { syncing = false; return; }
    renderSync();
    try {
      const body = { v: 1, memberId: profile.id, name: profile.name, events: pending.map((e) => ({ code: e.code, ts: e.ts })),
        likes: newLikes.map((l) => ({ id: l.id, ts: l.ts })) };
      if (push) body.push = push;
      const j = await post(body);
      if (j && j.ok) {
        if (push && j.push === true) store.set('pushSent', push.endpoint);
        mergeLikes(j.likes, newLikes);
        profile.registered = true; store.set('profile', profile);
        const before = total();
        const gifts = mergeServer(j.events).filter((e) => e.act === 'b');
        lastPull = Date.now();
        if (total() > before) setTimeout(bump, 50);
        if (gifts.length) popups.push(() => showBonus(gifts));
        takeVerse(j.verse);
      }
    } catch (e) { /* offline or server unreachable: stays queued, retried later */ }
    syncing = false; render();
    setTimeout(nextPopup, 60);
  }
  // The sheet's list of verses this member loved: marks ours as sent, adds ones from another phone (restore).
  // Missing = older sheet script: keep ours waiting. A like we sent that the sheet refused (its verse is gone) is dropped,
  // so it doesn't wait forever.
  function mergeLikes(list, sent) {
    if (!Array.isArray(list)) return;
    const have = {}, onSheet = {};
    likes.forEach((l) => { have[l.id] = l; });
    list.forEach((s) => {
      const id = Number(s.id);
      if (!id) return;
      onSheet[id] = true;
      if (have[id]) have[id].synced = true;
      else likes.push({ id: id, text: String(s.text || '').slice(0, 500), ref: String(s.ref || '').slice(0, 80), ts: Number(s.ts) || Date.now(), synced: true });
    });
    const refused = {};
    (sent || []).forEach((l) => { if (!onSheet[l.id]) refused[l.id] = true; });
    likes = likes.filter((l) => l.synced || !refused[l.id]);
    saveLikes();
  }
  const isLiked = () => !!verse && likes.some((l) => l.id === verse.id);
  $('verseLike').onclick = () => {
    if (!verse || isLiked()) return;
    likes.push({ id: verse.id, text: verse.text, ref: verse.ref, ts: Date.now(), synced: false });
    saveLikes();
    if (navigator.vibrate) navigator.vibrate(40);
    render();
    const b = $('verseLike'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    sync();
  };

  /* ---------- notifications (verse of the day with the app closed) ---------- */
  // iPhone: only from the home-screen app, iOS 16.4 or newer (otherwise PushManager is missing and nothing shows)
  const pushOk = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  function b64uBytes(s) {
    const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    return Uint8Array.from(b, (c) => c.charCodeAt(0));
  }
  // The push "server key" is the same public key that checks the codes (04 || x || y)
  function serverKey() {
    const k = new Uint8Array(65);
    k[0] = 4; k.set(b64uBytes(CFG.publicKey.x), 1); k.set(b64uBytes(CFG.publicKey.y), 33);
    return k;
  }
  async function pushSub() {
    if (!pushOk || Notification.permission !== 'granted' || !CFG.publicKey) return null;
    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 5000))]);
    if (!reg || !reg.pushManager) return null;
    return (await reg.pushManager.getSubscription()) ||
      reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey() });
  }
  // This phone's push address, when the sheet doesn't have it yet
  async function pushToSend() {
    try {
      // never let a slow push service hold up sending Euros
      const sub = await Promise.race([pushSub(), new Promise((r) => setTimeout(() => r(null), 8000))]);
      if (!sub || sub.endpoint === store.get('pushSent', '')) return null;
      const j = sub.toJSON();
      return { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } };
    } catch (e) { return null; }
  }
  function renderPushTip() {
    $('pushTip').hidden = !(pushOk && profile && Notification.permission === 'default' && !store.get('pushClosed', false));
  }
  $('pushBtn').onclick = async () => {
    let p;
    try { p = await Notification.requestPermission(); } catch (e) { p = Notification.permission; }
    $('pushTip').hidden = true;
    if (p !== 'granted') { if (p === 'denied') store.set('pushClosed', true); return; }
    lastPull = 0; sync();
    popups.push(() => {
      $('resultIcon').textContent = '🔔';
      $('resultTitle').textContent = t('pushOnTitle');
      $('resultText').textContent = t('pushOnText');
      $('resultAgain').hidden = true;
      $('result').hidden = false;
    });
    nextPopup();
  };
  $('pushClose').onclick = () => { $('pushTip').hidden = true; store.set('pushClosed', true); };
  // A notification arrived (or was tapped) while the app is open: show the verse now
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.type !== 'verse') return;
    if (d.verse && d.verse.text) { takeVerse(d.verse); render(); setTimeout(nextPopup, 60); }
    else { lastPull = 0; sync(); }
  });

  // Verse of the day from the sheet: null = the servant removed it, missing = older sheet script (keep ours)
  function takeVerse(v) {
    if (v === undefined) return;
    if (!v || !v.text) { verse = null; store.set('verse', null); return; }
    const isNew = !verse || verse.id !== v.id;
    verse = { id: v.id, text: String(v.text).slice(0, 500), ref: String(v.ref || '').slice(0, 80) };
    store.set('verse', verse);
    if (isNew) popups.push(showVerse);
  }

  // Messages from the servant (bonus, verse) wait their turn for the pop-up sheet
  const popups = [];
  function nextPopup() {
    if (!popups.length || !$('result').hidden || scanning) return;
    popups.shift()();
  }
  // A bonus just arrived from the servant: tell the member, with the servant's reason
  function showBonus(list) {
    const notes = list.map((e) => e.note).filter(Boolean);
    $('resultIcon').innerHTML = '<span class="coin">€</span>';
    $('resultTitle').textContent = t('bonusTitle')(list.reduce((s, e) => s + e.value, 0));
    $('resultText').textContent = notes.length ? notes.join(' • ') : t('bonusText');
    $('resultAgain').hidden = true;
    $('result').hidden = false;
  }
  function showVerse() {
    if (!verse) return nextPopup();
    $('resultIcon').textContent = '📖';
    $('resultTitle').textContent = t('verseTitle');
    $('resultText').textContent = verse.text + (verse.ref ? '\n— ' + verse.ref : '');
    $('resultAgain').hidden = true;
    $('result').hidden = false;
  }

  /* ---------- rendering ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('appName');
    document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-ph]').forEach((el) => { el.placeholder = t(el.dataset.ph); });
    document.querySelectorAll('.langBtn').forEach((el) => { el.textContent = t('otherLang'); });
  }
  function renderSync() {
    const el = $('syncState');
    const n = events.filter((e) => !e.synced).reduce((s, e) => s + e.value, 0);
    let cls = 'ok', txt = t('synced');
    if (!CFG.syncUrl) { cls = ''; txt = t('localOnly'); }
    else if (syncing) { cls = 'pending'; txt = t('syncing'); }
    else if (n > 0) { cls = 'pending'; txt = t('pending')(n); }
    else if (!profile.registered) { cls = 'pending'; txt = t('localOnly'); }
    el.className = 'sync ' + cls;
    el.innerHTML = '<span class="dot"></span>';
    el.appendChild(document.createTextNode(txt));
  }
  function render() {
    applyLang();
    $('setup').hidden = !!profile;
    $('home').hidden = !profile;
    if (!profile) return;
    $('memberName').textContent = profile.name;
    $('memberId').textContent = profile.id;
    $('balance').textContent = total();
    renderSync();
    renderPushTip();

    $('verseCard').hidden = !verse;
    if (verse) {
      $('verseText').textContent = verse.text; $('verseRef').textContent = verse.ref ? '— ' + verse.ref : '';
      const on = isLiked();
      $('verseLike').textContent = t(on ? 'liked' : 'like');
      $('verseLike').classList.toggle('on', on);
      $('verseLike').setAttribute('aria-pressed', on ? 'true' : 'false');
    }

    const acts = $('acts'); acts.textContent = '';
    Object.keys(ACTS).forEach((k) => {
      const n = events.filter((e) => e.act === k).reduce((s, e) => s + e.value, 0);
      if (k === 'b' && !n) return;   // the bonus tile shows up only once the member has a bonus
      const d = document.createElement('div'); d.className = 'act' + (k === 'b' ? ' bonus' : '');
      d.innerHTML = '<div class="ico"></div><div class="num"></div><div class="lbl"></div>';
      d.children[0].textContent = ACTS[k].ico; d.children[1].textContent = n; d.children[2].textContent = ACTS[k][lang];
      acts.appendChild(d);
    });

    const ul = $('history'); ul.textContent = '';
    // Euros and loved verses together, newest first
    const recent = events.concat(likes.map((l) => Object.assign({ like: true }, l))).sort((a, b) => b.ts - a.ts).slice(0, 30);
    if (!recent.length) {
      const li = document.createElement('li'); li.className = 'empty'; li.textContent = t('empty'); ul.appendChild(li);
    }
    recent.forEach((e) => {
      const li = document.createElement('li');
      li.innerHTML = '<span class="ico"></span><span class="what"><div></div><div class="when"></div></span><span class="plus"></span>';
      if (e.like) {
        const d = new Date(e.ts);
        li.className = 'liked';
        li.children[0].textContent = '❤️';
        li.children[1].children[0].textContent = t('likedHist');
        li.children[1].children[1].textContent = fmtDate('' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'));
        const n = document.createElement('div'); n.className = 'note'; n.dir = 'auto';
        n.textContent = e.ref || (e.text.length > 70 ? e.text.slice(0, 70) + '…' : e.text);
        li.children[1].appendChild(n);
        if (!e.synced && CFG.syncUrl) {
          const w = document.createElement('span'); w.className = 'wait'; w.textContent = ' · ' + t('waiting');
          li.children[1].children[1].appendChild(w);
        }
        ul.appendChild(li);
        return;
      }
      li.children[0].textContent = ACTS[e.act].ico;
      li.children[1].children[0].textContent = ACTS[e.act][lang];
      li.children[1].children[1].textContent = fmtDate(e.date);
      if (e.note) {
        const n = document.createElement('div'); n.className = 'note'; n.dir = 'auto'; n.textContent = e.note;
        li.children[1].appendChild(n);
      }
      if (!e.synced && CFG.syncUrl) {
        const w = document.createElement('span'); w.className = 'wait'; w.textContent = ' · ' + t('waiting');
        li.children[1].children[1].appendChild(w);
      }
      li.children[2].textContent = '+' + e.value + ' €';
      ul.appendChild(li);
    });
  }

  /* ---------- setup ---------- */
  function setupMsg(k) { $('setupMsg').textContent = k ? t(k) : ''; }
  $('startBtn').onclick = () => {
    const name = $('nameInput').value.replace(/\s+/g, ' ').trim();
    if (name.length < 5 || name.indexOf(' ') < 0) return setupMsg('nameShort');
    profile = { id: newId(), name: name, registered: false };
    store.set('profile', profile);
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    render(); sync();
  };
  $('showRestore').onclick = () => { $('setupNew').hidden = true; $('setupRestore').hidden = false; setupMsg(); };
  $('showNew').onclick = () => { $('setupNew').hidden = false; $('setupRestore').hidden = true; setupMsg(); };
  $('restoreBtn').onclick = async () => {
    let id = $('codeInput').value.trim().toUpperCase().replace(/\s/g, '');
    if (/^[A-Z0-9]{8}$/.test(id)) id = 'M-' + id;
    if (!/^M-[A-Z0-9]{8}$/.test(id)) return setupMsg('badCode');
    if (!CFG.syncUrl) return setupMsg('noSync');
    $('restoreBtn').disabled = true; setupMsg();
    try {
      const j = await post({ v: 1, memberId: id, restore: true, events: [] });
      if (j && j.ok) {
        profile = { id: id, name: j.name, registered: true };
        store.set('profile', profile);
        events = []; mergeServer(j.events); takeVerse(j.verse);
        likes = []; mergeLikes(j.likes);
        render(); setTimeout(nextPopup, 60);
      } else setupMsg('badCode');
    } catch (e) { setupMsg('needNet'); }
    $('restoreBtn').disabled = false;
  };
  document.querySelectorAll('.langBtn').forEach((b) => {
    b.onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; store.set('lang', lang); setupMsg(); render(); };
  });

  /* ---------- scanner ---------- */
  let stream = null, scanning = false;
  const video = $('video'), canvas = $('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  async function startScan() {
    $('result').hidden = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false });
    } catch (e) { return showResult({ err: 'eCam' }); }
    $('scanner').hidden = false;
    video.srcObject = stream;
    try { await video.play(); } catch (e) { /* autoplay attribute covers it */ }
    scanning = true;
    requestAnimationFrame(tick);
  }
  function stopScan() {
    scanning = false;
    if (stream) stream.getTracks().forEach((tr) => tr.stop());
    stream = null; video.srcObject = null;
    $('scanner').hidden = true;
  }
  let lastTick = 0;
  function tick(now) {
    if (!scanning) return;
    if (video.readyState >= 2 && video.videoWidth && now - lastTick > 120) {
      lastTick = now;
      const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
      const w = Math.round(video.videoWidth * scale), h = Math.round(video.videoHeight * scale);
      canvas.width = w; canvas.height = h;
      ctx.drawImage(video, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      const found = window.jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
      if (found && found.data) { stopScan(); handleCode(found.data); return; }
    }
    requestAnimationFrame(tick);
  }
  function bump() { const b = $('balance').parentNode; b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  async function handleCode(text) {
    const r = await redeem(text);
    showResult(r);
    if (r.ok) {
      if (navigator.vibrate) navigator.vibrate(120);
      render();
      bump();
      sync();
    }
  }
  function showResult(r) {
    const icon = $('resultIcon');
    if (r.ok) {
      icon.innerHTML = '<span class="coin">€</span>';
      $('resultTitle').textContent = t('gotTitle')(r.value);
      $('resultText').textContent = t('gotText')(ACTS[r.act][lang]);
    } else {
      icon.textContent = r.err === 'eDup' ? '👍' : '⚠️';
      $('resultTitle').textContent = t(r.err)[0];
      $('resultText').textContent = t(r.err)[1] + (r.at || '');
    }
    $('resultAgain').hidden = !!r.ok || r.err === 'eCam';
    $('result').hidden = false;
  }
  $('scanBtn').onclick = startScan;
  $('scanCancel').onclick = stopScan;
  $('resultOk').onclick = () => { $('result').hidden = true; setTimeout(nextPopup, 250); };
  $('resultAgain').onclick = startScan;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && scanning) stopScan();
    if (!document.hidden) sync();
  });

  /* ---------- install tip ---------- */
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let installEvt = null;
  function showTip(text, withBtn) {
    if (standalone || store.get('tipClosed', false)) return;
    $('installText').textContent = text; $('installBtn').hidden = !withBtn; $('installTip').hidden = false;
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; showTip(t('tipAndroid'), true); });
  $('installBtn').onclick = () => { if (installEvt) { installEvt.prompt(); installEvt = null; $('installTip').hidden = true; } };
  $('installClose').onclick = () => { $('installTip').hidden = true; store.set('tipClosed', true); };
  if (/iphone|ipad|ipod/i.test(navigator.userAgent)) showTip(t('tipIos'), false);

  /* ---------- start ---------- */
  if ('serviceWorker' in navigator) {
    // A new version finished downloading (only possible online): reload once so it shows straight away,
    // but only at a calm moment, never while scanning, typing, sending or showing a pop-up.
    // The very first install (no old version) doesn't reload.
    let hadOld = !!navigator.serviceWorker.controller;
    let reloading = false;
    const calm = () => !scanning && !syncing && $('result').hidden &&
      !(document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName));
    const reloadWhenCalm = () => { if (calm()) location.reload(); else setTimeout(reloadWhenCalm, 2000); };
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadOld) { hadOld = true; return; }   // first install took over: later versions do reload
      if (reloading) return;
      reloading = true;
      reloadWhenCalm();
    });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  window.addEventListener('online', sync);
  setInterval(sync, 60000);
  window.__euro = { redeem: handleCode, sync: sync };
  render();
  sync();
})();
