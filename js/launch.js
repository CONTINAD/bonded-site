/* Launch flow: stubbed. Builds the certificate live, never sends anything. */
(function () {
  'use strict';
  const B = window.Bonded;
  const $ = (s) => document.querySelector(s);
  const form = $('#form');
  let imgURL = null, sealKey = '';

  const amount = () => parseFloat(String($('#amount').value).replace(',', '.'));
  const period = () => +form.querySelector('input[name="period"]:checked').value;
  const until = () => B.date(Date.now() + period() * 864e5);

  function update() {
    const name = $('#name').value.trim() || 'Your coin';
    const tk = ($('#ticker').value.trim() || 'TICKER').toUpperCase();
    const a = amount(), ok = isFinite(a) && a >= 1;
    const aTxt = ok ? B.sol(a) : '0.00';
    $('#p-name').textContent = name;
    $('#p-tk').textContent = '$' + tk;
    $('#p-amt').textContent = aTxt;
    $('#p-until').textContent = until();
    $('#c-bond').textContent = aTxt + ' SOL';
    $('#c-back').textContent = aTxt + ' SOL';
    $('#promise').textContent = `If your dev wallet sells before ${until()}, ${aTxt} SOL is split among your holders. Hold until then and it comes back to you, plus a Bonded badge.`;
    if (!imgURL) $('#p-rosette').innerHTML = B.rosette(tk, tk.slice(0, 2));
    document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', +c.dataset.amt === a));
    const key = period() + '|' + aTxt;
    if (key !== sealKey) {
      sealKey = key;
      B.seal($('#p-seal'), { seed: 'launch', ring: 'BONDED ESCROW  ' + period() + ' DAYS  ' + (ok ? B.sol(a, a % 1 ? 1 : 0) : '0') + ' SOL' });
    }
  }

  $('#amount').addEventListener('input', () => {
    const a = amount();
    if (isFinite(a)) $('#amount-range').value = Math.min(100, Math.max(1, a));
    $('#amount-err').textContent = '';
    $('#amount').removeAttribute('aria-invalid');
    update();
  });
  $('#amount-range').addEventListener('input', (e) => { $('#amount').value = e.target.value; update(); });
  document.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
    $('#amount').value = c.dataset.amt; $('#amount-range').value = c.dataset.amt; update();
  }));
  form.addEventListener('input', (e) => { if (e.target.name !== 'amount') update(); });
  $('#ticker').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase(); });

  function setImage(file) {
    $('#img-err').textContent = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { $('#img-err').textContent = 'That file is not an image. Use PNG, JPG, WebP or GIF.'; return; }
    if (file.size > 5 * 1024 * 1024) { $('#img-err').textContent = 'That image is over 5 MB. Pick a smaller one.'; return; }
    if (imgURL) URL.revokeObjectURL(imgURL);
    imgURL = URL.createObjectURL(file);
    $('#p-rosette').innerHTML = `<img src="${imgURL}" alt="" class="coin-img">`;
    document.querySelector('.drop span:last-child').innerHTML = '<b>' + file.name.replace(/</g, '') + '</b> Choose another to replace it.';
  }
  $('#img').addEventListener('change', (e) => setImage(e.target.files[0]));
  const drop = $('.drop');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); setImage(e.dataTransfer.files[0]); });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    const a = amount();
    if (!isFinite(a) || a < 1) {
      $('#amount-err').textContent = 'Enter a bond of at least 1 SOL.';
      $('#amount').setAttribute('aria-invalid', 'true'); first = first || $('#amount');
    }
    ['name', 'ticker'].forEach((id) => {
      const el = $('#' + id);
      const msg = id === 'name' ? 'Give your coin a name.' : 'Add a ticker, letters and numbers only.';
      if (!el.value.trim()) { el.setAttribute('aria-invalid', 'true'); $('#' + id + '-err').textContent = msg; first = first || el; }
      else { el.removeAttribute('aria-invalid'); $('#' + id + '-err').textContent = ''; }
    });
    if (!$('#agree').checked) { $('#agree-err').textContent = 'Tick the box to confirm you understand how slashing works.'; first = first || $('#agree'); }
    else $('#agree-err').textContent = '';
    if (first) { first.focus(); return; }
    $('#dlg').showModal();
  });
  $('#agree').addEventListener('change', () => { if ($('#agree').checked) $('#agree-err').textContent = ''; });

  document.addEventListener('DOMContentLoaded', update);
  if (document.readyState !== 'loading') update();
})();
