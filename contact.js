// Contact form: checks the answers, then emails the office through Web3Forms.
(function () {
  var KEY = "c15a6a2e-0a95-49e7-a464-243c797723fb";
  var form = document.getElementById('inquiry');
  if (!form) return;
  var sent = document.getElementById('sent');
  var $ = function (id) { return document.getElementById(id); };
  var val = function (id) { return ($('f-' + id).value || '').trim(); };
  var btn = form.querySelector('button[type=submit]');
  var btnHTML = btn.innerHTML;
  var sendErr = $('send-err');

  function setErr(id, text) {
    var input = $('f-' + id), p = $('e-' + id);
    p.textContent = text || '';
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (text) input.setAttribute('aria-describedby', 'e-' + id); else input.removeAttribute('aria-describedby');
    return !text;
  }

  function check() {
    var ok = true;
    ok = setErr('name', val('name') ? '' : 'Please tell us your name.') && ok;
    var em = val('email');
    ok = setErr('email', !em ? 'Please add your email so we can reply.' :
      (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) ? '' : 'That email doesn\'t look quite right.')) && ok;
    var ph = val('phone').replace(/\D/g, '');
    ok = setErr('phone', ph && (ph.length < 10 || ph.length > 11) ? 'Please use a 10-digit phone number.' : '') && ok;
    ok = setErr('service', val('service') ? '' : 'Choose one, or "Not sure yet".') && ok;
    return ok;
  }

  function failed() {
    sendErr.innerHTML = 'Sorry, your message didn\'t go through. Please call <a href="tel:+13027971233">302-797-1233</a> or email <a href="mailto:info@embodiedcw.com">info@embodiedcw.com</a>.';
    btn.disabled = false; btn.innerHTML = btnHTML;
  }

  function showSent() {
    $('sent-name').textContent = val('name').split(/\s+/)[0];
    var s = val('service');
    var p = $('f-provider').selectedOptions[0];
    var who = p && p.value ? ' with ' + p.textContent.split(/[ ,(]/)[0] : '';
    $('sent-service').textContent = (s === 'Not sure yet' ? 'finding the right fit' : s.toLowerCase()) + who;
    btn.disabled = false; btn.innerHTML = btnHTML;
    form.hidden = true; sent.hidden = false; sent.focus();
  }

  form.addEventListener('input', function () { if (form.dataset.tried) check(); });
  form.addEventListener('change', function () { if (form.dataset.tried) check(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.dataset.tried = '1';
    sendErr.textContent = '';
    if (form.company.value) { showSent(); return; } // spam trap: pretend it worked
    if (!check()) { var bad = form.querySelector('[aria-invalid=true]'); if (bad) bad.focus(); return; }
    if (!KEY) { failed(); return; }
    var p = $('f-provider').selectedOptions[0];
    var when = [].map.call(form.querySelectorAll('input[name=when]:checked'), function (c) { return c.value; });
    var visit = form.querySelector('input[name=visit]:checked');
    var data = {
      access_key: KEY,
      subject: 'Website message: ' + val('service') + (p && p.value ? ' (' + p.textContent.split(/[ ,(]/)[0] + ')' : ''),
      from_name: 'embodiedcw.com contact form',
      name: val('name'),
      email: val('email'),
      phone: val('phone') || '-',
      service: val('service'),
      provider: p && p.value ? p.textContent : 'No preference',
      insurance: val('ins') || '-',
      preferred_times: when.length ? when.join(', ') : '-',
      visit: visit ? visit.value : '-',
      message: val('msg') || '-'
    };
    btn.disabled = true; btn.textContent = 'Sending…';
    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.success) showSent(); else failed(); })
      .catch(failed);
  });

  $('again').addEventListener('click', function () {
    form.reset(); delete form.dataset.tried; delete $('f-service').dataset.auto;
    ['name', 'email', 'phone', 'service'].forEach(function (id) { setErr(id, ''); });
    sendErr.textContent = '';
    sent.hidden = true; form.hidden = false; $('f-name').focus();
  });

  // Choosing a provider fills in their service unless the visitor picked one themselves.
  var prov = $('f-provider'), svc = $('f-service');
  function serviceFromProvider() {
    var o = prov.selectedOptions[0];
    if (!o || !o.dataset.service) return;
    if (!svc.value || svc.dataset.auto) { svc.value = o.dataset.service; svc.dataset.auto = '1'; }
  }
  prov.addEventListener('change', serviceFromProvider);
  svc.addEventListener('change', function () { delete svc.dataset.auto; });

  // contact.html?provider=casey pre-selects that provider (links on team cards and profiles)
  var pm = location.search.match(/[?&]provider=([^&]+)/);
  if (pm) {
    prov.value = decodeURIComponent(pm[1]).toLowerCase();
    if (prov.value) serviceFromProvider();
  }

  // contact.html?service=Reiki pre-selects a service
  var m = location.search.match(/[?&]service=([^&]+)/);
  if (m) {
    var want = decodeURIComponent(m[1].replace(/\+/g, ' ')).toLowerCase();
    [].forEach.call(svc.options, function (o) {
      if (o.value && o.value.toLowerCase().indexOf(want) > -1) o.selected = true;
    });
  }
})();
