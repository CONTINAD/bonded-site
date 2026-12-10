/* Holder lookup: deterministic simulated positions for any valid address. Never queries a chain. */
(function () {
  'use strict';
  const B = window.Bonded;
  const $ = (s) => document.querySelector(s);
  const coins = B.makeCoins('bonded-preview-1', Date.now());

  function positions(addr) {
    const r = B.rng('pos' + addr);
    if (r() < 0.08) return [];
    const n = 3 + Math.floor(r() * 6);
    const pool = coins.slice().sort(() => r() - 0.5).slice(0, n);
    return pool.map((c) => ({ c, share: +(0.05 + Math.pow(r(), 2.2) * 3.2).toFixed(2) }));
  }

  function statusCell(c) {
    if (c.status === 'holding') return `<span class="st st-hold">Sealed, ${B.countdown(c.end - Date.now()).replace(/:\d\d$/, '')} left</span>`;
    if (c.status === 'released') return '<span class="st st-ok">Bonded, dev held</span>';
    return '<span class="st st-slash">Slashed, dev sold</span>';
  }
  function payoutCell(p) {
    const v = p.c.bond * p.share / 100;
    if (p.c.status === 'slashed') return `<b class="owe">+${B.sol(v, 3)} SOL</b><span class="sub">owed</span>`;
    if (p.c.status === 'holding') return `${B.sol(v, 3)} SOL<span class="sub">if dev sells</span>`;
    return `<span class="muted">None, bond returned</span>`;
  }

  function show(addr) {
    const list = positions(addr);
    $('#results').hidden = !list.length;
    $('#empty').hidden = !!list.length;
    if (!list.length) return;
    const owed = list.filter((p) => p.c.status === 'slashed').reduce((a, p) => a + p.c.bond * p.share / 100, 0);
    const stake = list.filter((p) => p.c.status === 'holding').reduce((a, p) => a + p.c.bond * p.share / 100, 0);
    const nSlash = list.filter((p) => p.c.status === 'slashed').length;
    $('#r-addr').textContent = B.short(addr);
    $('#r-owed').textContent = B.sol(owed, 3);
    $('#r-owed-sub').textContent = nSlash ? `From ${nSlash} slashed bond${nSlash > 1 ? 's' : ''}.` : 'No dev has sold on you. Nothing owed.';
    $('#r-count').textContent = list.length;
    $('#r-stake').textContent = B.sol(stake, 3) + ' SOL';
    const order = { slashed: 0, holding: 1, released: 2 };
    $('#r-rows').innerHTML = list.sort((a, b) => order[a.c.status] - order[b.c.status]).map((p) => `
      <tr data-state="${p.c.status}">
        <th scope="row"><span class="pos-coin"><span class="rosette">${B.rosette(p.c.id, p.c.mono)}</span><span><b>${p.c.name}</b><span class="sub">$${p.c.ticker}</span></span></span></th>
        <td class="num" data-label="Your share">${p.share.toFixed(2)}%</td>
        <td class="num" data-label="Bond">${B.sol(p.c.bond)} SOL</td>
        <td data-label="Status">${statusCell(p.c)}</td>
        <td class="num pay" data-label="Your payout">${payoutCell(p)}</td>
      </tr>`).join('');
  }

  $('#lookup').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#wallet').value.trim();
    if (!v) { err('Paste a wallet address first.'); return; }
    if (!B.isAddress(v)) { err('That doesn’t look like a Solana address. It should be 32 to 44 letters and numbers, without 0, O, I or l.'); return; }
    err('');
    show(v);
    history.replaceState(null, '', '?w=' + encodeURIComponent(v));
  });
  function err(m) {
    $('#wallet-err').textContent = m;
    if (m) { $('#wallet').setAttribute('aria-invalid', 'true'); $('#wallet').focus(); } else $('#wallet').removeAttribute('aria-invalid');
  }
  $('#sample').addEventListener('click', () => {
    let a, r = B.rng('sample-' + Math.floor(Math.random() * 1e6));
    do { a = B.address(r); } while (!positions(a).some((p) => p.c.status === 'slashed'));
    $('#wallet').value = a;
    $('#lookup').requestSubmit();
  });
  const q = new URLSearchParams(location.search).get('w');
  if (q && B.isAddress(q)) { $('#wallet').value = q; show(q); }
  else {
    // open on a sample so the page shows the product, clearly marked as one
    let a, r = B.rng('first-sample');
    let guard = 0;
    do { a = B.address(r); } while (positions(a).filter((p) => p.c.status === 'slashed').length < 2 && ++guard < 400);
    show(a);
    $('#r-addr').textContent = 'a sample wallet (' + B.short(a) + ')';
  }
})();
