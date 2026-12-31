'use strict';
(function () {
  const $ = (id) => document.getElementById(id);
  const ACTS = { m: ['Mass', 'قداس'], s: ['Service', 'فقرة افتتاحية'], c: ['Class', 'درس الفصل'], t: ['Tasbeha', 'تسبحة'] };
  const enc = new TextEncoder();
  let key = null;
  try { key = JSON.parse(localStorage.getItem('euro.adminKey')); } catch (e) { key = null; }

  function b64u(buf) {
    let s = ''; new Uint8Array(buf).forEach((b) => { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function keyState() {
    $('keyState').textContent = key ? 'Key loaded ✓' : 'No key loaded';
    $('keyState').className = key ? 'ok' : 'bad';
    $('forget').hidden = !key;
  }
  $('keyFile').onchange = async (e) => {
    try {
      const k = JSON.parse(await e.target.files[0].text());
      if (!k.privateKey || !k.secret) throw new Error('bad');
      key = k; localStorage.setItem('euro.adminKey', JSON.stringify(k));
    } catch (err) { alert('This is not a valid admin-key.json file.'); }
    keyState();
  };
  $('forget').onclick = () => { key = null; localStorage.removeItem('euro.adminKey'); $('codes').textContent = ''; keyState(); };

  // Code format: E1.<activity>.<yyyymmdd>.<euros>.<serverTag>.<signature>
  async function makeCode(act, d8, value) {
    const base = ['E1', act, d8, value].join('.');
    const hk = await crypto.subtle.importKey('raw', enc.encode(key.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const tag = b64u((await crypto.subtle.sign('HMAC', hk, enc.encode(base))).slice(0, 9));
    const msg = base + '.' + tag;
    const pk = await crypto.subtle.importKey('jwk', key.privateKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    const sig = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pk, enc.encode(msg)));
    return msg + '.' + sig;
  }

  $('make').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    const date = $('date').value;
    const value = Math.max(1, Math.min(99, parseInt($('value').value, 10) || 1));
    if (!date) return alert('Choose a date.');
    const d8 = date.replace(/-/g, '');
    const nice = new Date(date + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const box = $('codes'); box.textContent = '';
    const picked = Array.from(document.querySelectorAll('#pick input:checked'), (i) => i.value);
    if (!picked.length) return alert('Tick at least one activity.');
    for (const act of picked) {
      const code = await makeCode(act, d8, value);
      const qr = window.qrcode(0, 'M'); qr.addData(code); qr.make();
      const div = document.createElement('div'); div.className = 'qr';
      div.innerHTML = '<h2></h2><h3></h3>' + qr.createSvgTag({ cellSize: 8, margin: 16, scalable: true }) + '<div class="meta"></div>';
      div.children[0].textContent = ACTS[act][1];
      div.children[1].textContent = ACTS[act][0];
      div.lastChild.textContent = nice + ' · ' + value + ' €';
      div.onclick = () => div.classList.toggle('full');
      box.appendChild(div);
    }
  };
  $('print').onclick = () => window.print();

  const now = new Date();
  $('date').value = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  // Friday -> Mass, Service, Class. Thursday -> Tasbeha.
  function autoTick(dateId, pickId) {
    const day = new Date($(dateId).value + 'T12:00:00').getDay();
    if (day !== 5 && day !== 4) return;
    document.querySelectorAll('#' + pickId + ' input').forEach((i) => { i.checked = day === 5 ? i.value !== 't' : i.value === 't'; });
  }
  $('date').onchange = () => autoTick('date', 'pick');
  autoTick('date', 'pick');

  /* ---------- add missed Euros (one or many members) ---------- */
  let members = [];
  const selected = new Set();
  function gMsg(text, ok) { $('gMsg').textContent = text; $('gMsg').className = ok === undefined ? '' : (ok ? 'ok' : 'bad'); }
  async function adminCall(body) {
    const url = (window.EURO_CONFIG || {}).syncUrl;
    if (!url) throw new Error('The Google Sheet link (syncUrl) is missing in config.js.');
    const ts = Date.now();
    const hk = await crypto.subtle.importKey('raw', enc.encode(key.secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    body.admin = { ts: ts, sig: b64u(await crypto.subtle.sign('HMAC', hk, enc.encode('admin.' + ts))) };
    let res;
    try {
      res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    } catch (e) { throw new Error('No connection to the Google Sheet. Check your internet.'); }
    const j = await res.json();
    if (!j.ok) throw new Error(j.error === 'not allowed' ? 'The sheet refused the request. Is your phone clock right, and is the sheet script updated?' : (j.error || 'Error'));
    return j;
  }
  const iso = (t) => '⁨' + t + '⁩';

  // Make names comparable: ignore case, extra spaces, Arabic diacritics and letter variants (أ إ آ ا, ة ه, ى ي)
  function norm(t) {
    return String(t).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
      .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  }
  function findMember(typed) {
    const q = norm(typed);
    if (!q) return { status: 'skip' };
    let hits = members.filter((m) => norm(m.name) === q);
    if (hits.length === 1) return { status: 'ok', m: hits[0] };
    if (hits.length > 1) return { status: 'many', list: hits };
    // Words in any order: first try whole words ("مينا فهمي" finds "مينا جرجس فهمي"),
    // then let each typed word be the start of a name word ("مين فهم" finds it too)
    const words = q.split(' ');
    const has = (whole) => (m) => { const mw = norm(m.name).split(' '); return words.every((w) => mw.some((x) => whole ? x === w : x.indexOf(w) === 0)); };
    hits = members.filter(has(true));
    if (!hits.length) hits = members.filter(has(false));
    // A member spelled in the other alphabet could be the one meant too, so don't pick alone if one sounds the same
    if (hits.length === 1) {
      const also = members.filter((m) => m !== hits[0] && soundsLike(q, m.name, false));
      if (also.length) return { status: 'many', list: hits.concat(also) };
    }
    if (hits.length === 1) return { status: 'ok', m: hits[0] };
    if (hits.length > 1) return { status: 'many', list: hits };
    // Last try: same sound in the other alphabet ("مينا جرجس" finds "Mina Gerges")
    hits = members.filter((m) => soundsLike(q, m.name, false));
    if (hits.length === 1) return { status: 'sound', m: hits[0] };
    if (hits.length > 1) return { status: 'many', list: hits };
    return { status: 'none' };
  }

  // Rough sound of one name word, the same for Arabic and English spellings: its consonants only.
  // مينا = Mina = "mn", جرجس = Gerges = "grgs", يوسف = Youssef = "sf", بيشوي = Bishoy = "bS"
  const AR_SOUND = { 'ب': 'b', 'ت': 't', 'ث': 't', 'ج': 'g', 'ح': 'h', 'خ': 'k', 'د': 'd', 'ذ': 'd', 'ر': 'r', 'ز': 'z',
    'س': 's', 'ش': 'S', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'غ': 'g', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l',
    'م': 'm', 'ن': 'n', 'ه': 'h' };   // vowels (ا و ي), ع and ء are left out, like English vowels
  function sound(w) {
    let s;
    if (/[a-z]/.test(w)) {
      s = w.replace(/x/g, 'ks').replace(/sh/g, 'S').replace(/ch|kh|ck/g, 'k').replace(/th/g, 't').replace(/ph/g, 'f')
        .replace(/gh/g, 'g').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k').replace(/j/g, 'g').replace(/v/g, 'f')
        .replace(/p/g, 'b').replace(/[^bdfghklmnrstzS]/g, '');
    } else {
      s = Array.from(w, (ch) => AR_SOUND[ch] || '').join('');
    }
    return s.replace(/(.)\1+/g, '$1').replace(/(.)h$/, '$1');   // "ss" = "s"; final ه / h is silent (تريزه = Tereza)
  }
  // Every typed word must sound like one of the member's words (or, while searching, like its start)
  function soundsLike(q, name, start) {
    const typed = q.split(' ').map(sound).filter(Boolean);
    if (!typed.length) return false;
    const mine = norm(name).split(' ').map(sound);
    return typed.every((w) => mine.some((x) => start ? x.indexOf(w) === 0 : x === w));
  }

  function showMembers() {
    const q = norm($('memberSearch').value);
    const box = $('memberList'); box.textContent = '';
    const list = members.filter((m) => !q || norm(m.name).indexOf(q) >= 0 || soundsLike(q, m.name, true));
    if (!list.length) {
      const d = document.createElement('div'); d.className = 'empty';
      d.textContent = members.length ? 'No name matches.' : 'Tap "Load members".'; box.appendChild(d);
    }
    list.forEach((m) => {
      const l = document.createElement('label');
      const c = document.createElement('input'); c.type = 'checkbox'; c.checked = selected.has(m.id);
      c.onchange = () => { if (c.checked) selected.add(m.id); else selected.delete(m.id); countSel(); };
      const n = document.createElement('span'); n.textContent = m.name; n.dir = 'auto';
      const t = document.createElement('span'); t.className = 'tot'; t.textContent = m.total + ' €';
      l.appendChild(c); l.appendChild(n); l.appendChild(t); box.appendChild(l);
    });
    countSel();
  }
  function countSel() { $('selCount').textContent = selected.size + ' selected'; }
  $('selClear').onclick = () => { selected.clear(); showMembers(); };

  async function loadMembers() {
    members = (await adminCall({ action: 'members' })).members;
    const ids = new Set(members.map((m) => m.id));
    Array.from(selected).forEach((id) => { if (!ids.has(id)) selected.delete(id); });
    showMembers();
  }
  $('loadMembers').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    $('loadMembers').disabled = true; gMsg('Loading…');
    try { await loadMembers(); gMsg(members.length + ' members'); }
    catch (e) { gMsg(e.message, false); }
    $('loadMembers').disabled = false;
  };
  $('memberSearch').oninput = showMembers;

  function line(box, label, items) {
    if (!items.length) return;
    const p = document.createElement('div'); p.className = 'res';
    const b = document.createElement('b'); b.textContent = label + ' (' + items.length + '): ';
    p.appendChild(b); p.appendChild(document.createTextNode(items.join('، '))); box.appendChild(p);
  }
  $('pickNames').onclick = async () => {
    const box = $('pickMsg'); box.textContent = '';
    const typed = $('names').value.split(/[\n,،;]+/)
      .map((x) => x.replace(/^[\s\d٠-٩.)\-–:]+/, '').trim())   // drop list numbering: "1." "2)" "١-"
      .filter(Boolean);
    if (!typed.length) { box.textContent = 'Write at least one name.'; return; }
    if (!members.length) {
      if (!key) return alert('Load your admin-key.json file first.');
      $('pickNames').disabled = true; box.textContent = 'Loading members…';
      try { await loadMembers(); box.textContent = ''; }
      catch (e) { box.textContent = e.message; }
      $('pickNames').disabled = false;
      if (!members.length) return;
    }
    const ok = [], bySound = [], none = [], many = [];
    typed.forEach((t) => {
      const r = findMember(t);
      if (r.status === 'ok') { selected.add(r.m.id); ok.push(iso(r.m.name)); }
      else if (r.status === 'sound') { selected.add(r.m.id); bySound.push(iso(t) + ' → ' + iso(r.m.name)); }
      else if (r.status === 'none') none.push(iso(t));
      else if (r.status === 'many') many.push(iso(t) + ' → ' + r.list.map((m) => iso(m.name)).join(' / '));
    });
    line(box, 'Selected', ok);
    line(box, 'Selected by sound (other spelling), please check', bySound);
    line(box, 'Not found', none);
    line(box, 'More than one match, tick the right one by hand', many);
    $('memberSearch').value = ''; showMembers();
  };
  $('clearNames').onclick = () => { $('names').value = ''; $('pickMsg').textContent = ''; $('names').focus(); };

  $('gDate').onchange = () => autoTick('gDate', 'gPick');
  $('grant').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    const chosen = members.filter((m) => selected.has(m.id));
    if (!chosen.length) return gMsg('Select at least one member.', false);
    const date = $('gDate').value;
    if (!date) return gMsg('Choose a date.', false);
    const acts = Array.from(document.querySelectorAll('#gPick input:checked'), (i) => i.value);
    if (!acts.length) return gMsg('Tick at least one activity.', false);
    if (chosen.length > 1 && !confirm('Add ' + acts.length + ' € to each of ' + chosen.length + ' members for ' + date + '?')) return;
    const d8 = date.replace(/-/g, '');
    $('grant').disabled = true;
    try {
      const events = [];
      for (const a of acts) events.push((await makeCode(a, d8, 1)).split('.').slice(0, 5).join('.'));
      const added = [], had = [], failed = [];
      let euros = 0;
      for (let k = 0; k < chosen.length; k++) {
        const m = chosen[k];
        gMsg('Adding ' + (k + 1) + ' / ' + chosen.length + '…');
        try {
          const j = await adminCall({ action: 'grant', memberId: m.id, events: events.map((c) => ({ code: c, ts: Date.now() })) });
          m.total = j.total;
          if (j.added) { added.push(iso(m.name) + ' +' + j.added); euros += j.added; } else had.push(iso(m.name));
          selected.delete(m.id);
        } catch (e) {
          failed.push(iso(m.name));
          if (/connection|refused/.test(e.message)) { gMsg(e.message, false); }
        }
      }
      const box = $('gMsg'); box.textContent = '';
      box.className = failed.length ? 'bad' : 'ok';
      const head = document.createElement('div');
      head.textContent = 'Done: ' + euros + ' € added to ' + added.length + ' of ' + chosen.length + ' members.';
      box.appendChild(head);
      line(box, 'Added', added);
      line(box, 'Already had it, nothing added', had);
      line(box, 'Failed, still selected, try again', failed);
      // Ready for the next group: empty the search, the pasted names and their message, and fold the paste box
      $('memberSearch').value = ''; $('names').value = ''; $('pickMsg').textContent = '';
      $('names').closest('details').open = false;
      showMembers();
    } catch (e) { gMsg(e.message, false); }
    $('grant').disabled = false;
  };
  /* ---------- bonus Euros: each member gets his own amount ---------- */
  // Sent as activity "b": one bonus per member per date, 1 to 99 Euros (the sheet's Code.gs must know "b")
  let bonus = [];   // [{ m: member, amount, err }]
  function bMsg(text, ok) { $('bMsg').textContent = text; $('bMsg').className = ok === undefined ? '' : (ok ? 'ok' : 'bad'); }
  function renderBonus() {
    const box = $('bList'); box.textContent = '';
    bonus.forEach((r, i) => {
      const row = document.createElement('div'); row.className = 'brow';
      const nm = document.createElement('span'); nm.className = 'nm'; nm.dir = 'auto'; nm.textContent = r.m.name;
      const amt = document.createElement('input'); amt.type = 'number'; amt.min = 1; amt.max = 99; amt.value = r.amount;
      amt.setAttribute('aria-label', 'Bonus for ' + r.m.name);
      amt.oninput = () => { r.amount = amt.value; };
      const eu = document.createElement('span'); eu.textContent = '€';
      const st = document.createElement('span'); st.className = 'st'; st.textContent = r.err || '';
      const x = document.createElement('button'); x.className = 'x'; x.textContent = '×'; x.title = 'Remove';
      x.onclick = () => { bonus.splice(i, 1); renderBonus(); };
      const why = document.createElement('input'); why.type = 'text'; why.className = 'why'; why.maxLength = 100; why.dir = 'auto';
      why.placeholder = 'Reason, shown to the member (optional)'; why.value = r.note || '';
      why.setAttribute('aria-label', 'Reason for ' + r.m.name);
      why.oninput = () => { r.note = why.value; };
      row.appendChild(nm); row.appendChild(amt); row.appendChild(eu); row.appendChild(st); row.appendChild(x); row.appendChild(why);
      box.appendChild(row);
    });
  }
  // New rows take the "For everyone" amount and reason; each row can still be changed on its own
  function addBonusRow(m) {
    if (bonus.some((r) => r.m.id === m.id)) return false;
    bonus.push({ m: m, amount: $('bAllAmt').value || 1, note: $('bAllWhy').value });
    return true;
  }
  $('bApply').onclick = () => {
    if (!bonus.length) return bMsg('Add members first, then apply.', false);
    bonus.forEach((r) => { r.amount = $('bAllAmt').value || 1; r.note = $('bAllWhy').value; r.err = ''; });
    renderBonus(); bMsg('Amount and reason set for all ' + bonus.length + ' members.', true);
  };
  async function ensureMembers(msg) {
    if (members.length) return true;
    if (!key) { alert('Load your admin-key.json file first.'); return false; }
    msg('Loading members…');
    try { await loadMembers(); msg(''); } catch (e) { msg(e.message); }
    return members.length > 0;
  }
  // Paste many names: same matching as "Add missed Euros" (spelling, any word order, Arabic/English sound)
  $('bAddNames').onclick = async () => {
    const box = $('bPickMsg'); box.textContent = '';
    const typed = $('bNames').value.split(/[\n,،;]+/)
      .map((x) => x.replace(/^[\s\d\u0660-\u0669.)\-–:]+/, '').trim())   // drop list numbering: "1." "2)" "١-"
      .filter(Boolean);
    if (!typed.length) { box.textContent = 'Write at least one name.'; return; }
    $('bAddNames').disabled = true;
    const ok = await ensureMembers((t) => { box.textContent = t; });
    $('bAddNames').disabled = false;
    if (!ok) return;
    const added = [], bySound = [], none = [], many = [];
    typed.forEach((t) => {
      const r = findMember(t);
      if (r.status === 'ok') { addBonusRow(r.m); added.push(iso(r.m.name)); }
      else if (r.status === 'sound') { addBonusRow(r.m); bySound.push(iso(t) + ' → ' + iso(r.m.name)); }
      else if (r.status === 'none') none.push(iso(t));
      else if (r.status === 'many') many.push(iso(t) + ' → ' + r.list.map((m) => iso(m.name)).join(' / '));
    });
    renderBonus();
    line(box, 'Added', added);
    line(box, 'Added by sound (other spelling), please check', bySound);
    line(box, 'Not found', none);
    line(box, 'More than one match, add the right one with the search box', many);
    if (!none.length && !many.length) $('bNames').value = '';   // keep the box only if something needs fixing
  };
  $('bClearNames').onclick = () => { $('bNames').value = ''; $('bPickMsg').textContent = ''; $('bNames').focus(); };

  let bLoading = false;
  $('bSearch').oninput = async () => {
    const q = norm($('bSearch').value), found = $('bFound');
    if (!q) { found.hidden = true; return; }
    if (!members.length) {
      if (!key) { found.hidden = true; return bMsg('Load your admin-key.json file first.', false); }
      if (bLoading) return;
      bLoading = true; bMsg('Loading members…');
      try { await loadMembers(); bMsg(''); } catch (e) { bMsg(e.message, false); }
      bLoading = false;
      if (!members.length) return;
      return $('bSearch').oninput();   // show results for whatever is typed by now
    }
    found.textContent = '';
    const list = members.filter((m) => norm(m.name).indexOf(q) >= 0 || soundsLike(q, m.name, true)).slice(0, 8);
    if (!list.length) { const d = document.createElement('div'); d.className = 'empty'; d.textContent = 'No name matches.'; found.appendChild(d); }
    list.forEach((m) => {
      const b = document.createElement('button'); b.className = 'found';
      const n = document.createElement('span'); n.dir = 'auto'; n.textContent = m.name;
      const t = document.createElement('span'); t.className = 'tot'; t.textContent = m.total + ' €';
      b.appendChild(n); b.appendChild(t);
      b.onclick = () => {
        addBonusRow(m);
        $('bSearch').value = ''; found.hidden = true; renderBonus();
        const amt = $('bList').lastChild && $('bList').lastChild.querySelector('input[type=number]'); if (amt) amt.select();
      };
      found.appendChild(b);
    });
    found.hidden = false;
  };
  $('giveBonus').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    if (!bonus.length) return bMsg('Add at least one member.', false);
    const date = $('bDate').value;
    if (!date) return bMsg('Choose a date.', false);
    let bad = false;
    bonus.forEach((r) => { const v = Number(r.amount); r.err = Number.isInteger(v) && v >= 1 && v <= 99 ? '' : '1 to 99'; if (r.err) bad = true; });
    if (bad) { renderBonus(); return bMsg('Each amount must be a whole number from 1 to 99.', false); }
    const sum = bonus.reduce((s, r) => s + Number(r.amount), 0);
    if (!confirm('Give ' + sum + ' € in bonuses to ' + bonus.length + ' member' + (bonus.length === 1 ? '' : 's') + ' for ' + date + '?')) return;
    const d8 = date.replace(/-/g, '');
    $('giveBonus').disabled = true;
    const given = [], had = [], failed = [];
    let euros = 0, stop = null;
    for (let k = 0; k < bonus.length && !stop; k++) {
      const r = bonus[k];
      bMsg('Giving ' + (k + 1) + ' / ' + bonus.length + '…');
      try {
        const code = (await makeCode('b', d8, Number(r.amount))).split('.').slice(0, 5).join('.');
        const note = String(r.note || '').replace(/\s+/g, ' ').trim().slice(0, 100);
        const j = await adminCall({ action: 'grant', memberId: r.m.id, events: [{ code: code, ts: Date.now(), note: note }] });
        r.m.total = j.total; r.done = true;
        if (j.added) { given.push(iso(r.m.name) + ' +' + r.amount); euros += Number(r.amount); } else had.push(iso(r.m.name));
      } catch (e) {
        r.err = 'failed'; failed.push(iso(r.m.name));
        if (/connection|refused/.test(e.message)) stop = e.message;   // would fail for everyone: stop here
      }
    }
    bonus = bonus.filter((r) => !r.done);   // keep only the ones to try again
    renderBonus(); showMembers();
    const box = $('bMsg'); box.textContent = ''; box.className = failed.length || stop ? 'bad' : 'ok';
    const head = document.createElement('div');
    head.textContent = stop || ('Done: ' + euros + ' € in bonuses to ' + given.length + ' member' + (given.length === 1 ? '' : 's') + '.');
    box.appendChild(head);
    line(box, 'Given', given);
    line(box, 'Already had a bonus on that date, nothing added', had);
    line(box, 'Failed, still on the list, try again', failed);
    if (!bonus.length) {   // all done: ready for the next group
      $('bAllAmt').value = 1; $('bAllWhy').value = ''; $('bNames').value = ''; $('bPickMsg').textContent = '';
      $('bPaste').open = false;
    }
    $('giveBonus').disabled = false;
  };

  /* ---------- verse of the day ---------- */
  function vMsg(text, ok) { $('vMsg').textContent = text; $('vMsg').className = ok === undefined ? '' : (ok ? 'ok' : 'bad'); }
  let curVerse = null;
  function showVerseNow(v, lk, pushCount) {
    curVerse = v || null;
    $('vPush').hidden = !v;
    if (typeof pushCount === 'number') $('vPhones').textContent = '🔔 ' + pushCount + (pushCount === 1 ? ' phone has' : ' phones have') + ' notifications on';
    $('vNowText').textContent = v ? v.text + (v.ref ? '\n— ' + v.ref : '') : 'no verse';
    $('vNowText').dir = 'auto';
    const box = $('vLikes');
    box.hidden = !v || !lk;
    if (v && lk) box.textContent = '❤️ ' + lk.count + (lk.count === 1 ? ' member loved it' : ' members loved it') + (lk.count ? ': ' + lk.names.map(iso).join('، ') : '');
  }
  async function verseCall(body, btn, busy) {
    if (!key) return alert('Load your admin-key.json file first.');
    if (btn) btn.disabled = true;
    vMsg(busy);
    try {
      const j = await adminCall(Object.assign({ action: 'verse' }, body));
      showVerseNow(j.verse, j.likes, j.pushCount);
      return j;
    } catch (e) {
      vMsg(e.message === 'unknown action' ? 'The sheet script is not updated yet: paste the new Code.gs and redeploy it.' : e.message, false);
    } finally { if (btn) btn.disabled = false; }
  }
  /* ---------- notifications to phones (Web Push) ---------- */
  // Each phone gets the verse encrypted with its own keys (RFC 8291, aes128gcm); the sheet only forwards it.
  // The push "server key" (VAPID, RFC 8292) is the same ECDSA key that signs the codes.
  function b64uBytes(s) {
    const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    return Uint8Array.from(b, (c) => c.charCodeAt(0));
  }
  function cat() {
    const parts = Array.from(arguments), out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let i = 0; parts.forEach((p) => { out.set(p, i); i += p.length; });
    return out;
  }
  async function hmac(k, data) {
    const hk = await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    return new Uint8Array(await crypto.subtle.sign('HMAC', hk, data));
  }
  const ONE = new Uint8Array([1]);
  async function encryptFor(sub, text) {
    const ua = b64uBytes(sub.k), auth = b64uBytes(sub.a);
    const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
    const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
    const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
    const ikm = await hmac(await hmac(auth, shared), cat(enc.encode('WebPush: info\0'), ua, asPub, ONE));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const prk = await hmac(salt, ikm);
    const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), ONE))).slice(0, 16);
    const nonce = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), ONE))).slice(0, 12);
    const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, cat(enc.encode(text), new Uint8Array([2]))));
    const head = new Uint8Array(21);
    head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = 65;
    return b64u(cat(head, asPub, ct));
  }
  const vapidPublic = () => b64u(cat(new Uint8Array([4]), b64uBytes(key.privateKey.x), b64uBytes(key.privateKey.y)));
  async function vapidJwt(aud) {
    const part = (o) => b64u(enc.encode(JSON.stringify(o)));
    const sub = location.protocol === 'https:' ? location.origin + '/' : 'mailto:euro-wallet@example.com';
    const data = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: aud, exp: Math.floor(Date.now() / 1000) + 30 * 60, sub: sub });
    const pk = await crypto.subtle.importKey('jwk', key.privateKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
    return data + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pk, enc.encode(data)));
  }
  // Returns a sentence for the message line
  async function notifyPhones(v) {
    const list = await adminCall({ action: 'pushList' });
    if (!list.subs.length) return 'No phone has turned on notifications yet.';
    const msg = JSON.stringify({ t: 'verse', id: v.id, text: v.text, ref: v.ref || '' });
    const msgs = [], jwts = {};
    for (const s of list.subs) {
      try {
        const aud = new URL(s.e).origin;
        if (!jwts[aud]) jwts[aud] = await vapidJwt(aud);
        msgs.push({ e: s.e, b: await encryptFor(s, msg) });
      } catch (e) { /* a broken phone entry: skip it */ }
    }
    const r = await adminCall({ action: 'notify', k: vapidPublic(), jwts: jwts, msgs: msgs });
    let t = '🔔 Notification sent to ' + r.sent + (r.sent === 1 ? ' phone.' : ' phones.');
    if (r.removed) t += ' ' + r.removed + ' phone(s) no longer have the app and were removed from the list.';
    const other = r.failed - r.removed;
    if (other > 0) t += ' ' + other + ' failed' + (r.errors && r.errors.length ? ' (' + r.errors[0] + ')' : '') + '.';
    return t;
  }
  async function notifyStep(v) {
    try { return { ok: true, text: await notifyPhones(v) }; } catch (e) {
      return { ok: false, text: e.message === 'unknown action' ? 'Notifications need the new Code.gs: paste it and redeploy it.' : 'Notification not sent: ' + e.message };
    }
  }
  $('vPush').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    if (!curVerse || !confirm('Send the current verse again as a notification to all phones?')) return;
    $('vPush').disabled = true; vMsg('Sending notification…');
    const n = await notifyStep(curVerse);
    vMsg(n.text, n.ok);
    $('vPush').disabled = false;
  };

  $('vSend').onclick = async () => {
    const text = $('vText').value.trim(), ref = $('vRef').value.trim();
    if (!text) return vMsg('Write the verse first.', false);
    if (!confirm('Send this verse to all members?\n\n' + text + (ref ? '\n— ' + ref : ''))) return;
    const j = await verseCall({ op: 'set', text: text, ref: ref }, $('vSend'), 'Sending…');
    if (!j) return;
    $('vText').value = ''; $('vRef').value = '';
    vMsg('Sent. Members see it the next time they open the app online.', true);
    if ($('vNotify').checked && j.verse) {
      $('vSend').disabled = true; vMsg('Sent. Sending notifications…');
      const n = await notifyStep(j.verse);
      vMsg('Verse sent. ' + n.text, n.ok);
      $('vSend').disabled = false;
    }
  };
  $('vRemove').onclick = async () => {
    if (!confirm('Remove the verse from the members\' app?')) return;
    const j = await verseCall({ op: 'set', text: '', ref: '' }, $('vRemove'), 'Removing…');
    if (j) vMsg('Removed. It disappears from the app at the next sync.', true);
  };
  $('vRefresh').onclick = async () => { const j = await verseCall({ op: 'get' }, $('vRefresh'), 'Checking…'); if (j) vMsg(''); };
  // Show what members currently see (needs the key and internet)
  if (key && (window.EURO_CONFIG || {}).syncUrl) verseCall({ op: 'get' }, null, '').then((j) => { if (j) vMsg(''); });
  else $('vNowText').textContent = '(load the key to see it)';

  $('bDate').value = $('date').value;
  $('gDate').value = $('date').value;
  autoTick('gDate', 'gPick');
  keyState();
  window.__makeCode = makeCode;
})();
