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

  /* ---------- add a missed Euro ---------- */
  let members = [];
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
  function showMembers() {
    const q = $('memberSearch').value.trim().toLowerCase();
    const sel = $('member'); const keep = sel.value; sel.textContent = '';
    members.filter((m) => !q || m.name.toLowerCase().indexOf(q) >= 0).forEach((m) => {
      const o = document.createElement('option'); o.value = m.id; o.textContent = '\u2068' + m.name + '\u2069 — ' + m.total + ' €'; sel.appendChild(o);
    });
    if (keep) sel.value = keep;
  }
  $('loadMembers').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    $('loadMembers').disabled = true; gMsg('Loading…');
    try { members = (await adminCall({ action: 'members' })).members; showMembers(); gMsg(members.length + ' members'); }
    catch (e) { gMsg(e.message, false); }
    $('loadMembers').disabled = false;
  };
  $('memberSearch').oninput = showMembers;
  $('gDate').onchange = () => autoTick('gDate', 'gPick');
  $('grant').onclick = async () => {
    if (!key) return alert('Load your admin-key.json file first.');
    const id = $('member').value;
    const m = members.find((x) => x.id === id);
    if (!m) return gMsg('Choose a member first.', false);
    const date = $('gDate').value;
    if (!date) return gMsg('Choose a date.', false);
    const acts = Array.from(document.querySelectorAll('#gPick input:checked'), (i) => i.value);
    if (!acts.length) return gMsg('Tick at least one activity.', false);
    const d8 = date.replace(/-/g, '');
    $('grant').disabled = true; gMsg('Adding…');
    try {
      const events = [];
      for (const a of acts) {
        const code = await makeCode(a, d8, 1);
        events.push({ code: code.split('.').slice(0, 5).join('.'), ts: Date.now() });
      }
      const j = await adminCall({ action: 'grant', memberId: id, events: events });
      m.total = j.total; showMembers();
      if (j.added) gMsg('Added ' + j.added + ' € to ' + m.name + '. New total: ' + j.total + ' €', true);
      else gMsg(m.name + ' already has ' + (acts.length > 1 ? 'these activities' : 'this activity') + ' on that date. Nothing added.', false);
    } catch (e) { gMsg(e.message, false); }
    $('grant').disabled = false;
  };
  $('gDate').value = $('date').value;
  autoTick('gDate', 'gPick');
  keyState();
  window.__makeCode = makeCode;
})();
