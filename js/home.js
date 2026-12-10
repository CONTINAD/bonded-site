/* Home: live board (simulated) + the featured certificate whose seal breaks. */
(function () {
  'use strict';
  const B = window.Bonded;
  const $ = (s, r = document) => r.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const now0 = Date.now();
  const coins = B.makeCoins('bonded-preview-1', now0);

  $('.paper-rosette').innerHTML = B.bigRosette('paper');

  /* ================= featured certificate ================= */
  const F = {
    el: $('#feature'), seal: null, coin: null, holders: [], idx: 0, timer: null, running: false,
    pool: coins.filter((c) => c.status === 'holding' && c.bond >= 8).slice(0, 6)
  };
  if (F.pool.length < 2) F.pool = coins.filter((c) => c.status === 'holding').slice(0, 4);

  function featureLoad(coin) {
    F.coin = coin;
    F.coin.liveEnd = Date.now() + Math.max(coin.end - Date.now(), 3 * 3600e3);
    F.el.dataset.state = 'holding';
    $('#f-rosette').innerHTML = B.rosette(coin.id, coin.mono);
    $('#f-name').textContent = coin.name;
    $('#f-tk').textContent = '$' + coin.ticker;
    $('#f-serial').textContent = coin.serial;
    $('#f-amt').textContent = B.sol(coin.bond);
    $('#f-until').textContent = B.date(F.coin.liveEnd);
    $('#f-clock-t').innerHTML = 'Releases in <b id="f-count"></b>';
    $('#f-caption').innerHTML = 'Sealed until <span id="f-until">' + B.date(F.coin.liveEnd) + '</span>';
    const st = $('#f-status'); st.dataset.state = 'holding';
    $('#f-status-v').textContent = 'Holding 100% of allocation';
    $('#f-explain').textContent = reduce ? 'See what happens when this dev sells.' : 'Watch what happens when this dev sells.';
    const ring = 'BONDED ESCROW  ' + coin.periodDays + ' DAYS  ' + B.sol(coin.bond, 0) + ' SOL';
    F.seal = B.seal($('#f-seal'), { seed: coin.id, ring });
    $('#f-seal').insertAdjacentHTML('beforeend', '<div class="seal-ghost">Seal broken</div>');
    F.holders = B.holdersOf(coin, 6);
    $('#f-holders').innerHTML = F.holders.map((h) =>
      `<tr><td>${B.short(h.addr)}</td><td class="num">${(h.share * 100).toFixed(1)}%</td><td class="num pay">&mdash;</td></tr>`).join('');
    $('#f-more').textContent = 'and ' + (coin.holders - 6).toLocaleString('en-US') + ' more holders, paid by share';
    $('#f-replay').innerHTML = B.icon('replay') + (reduce ? 'Simulate a dev sell' : 'Run it again');
    if (reduce) $('#f-replay').style.visibility = 'visible';
    tickFeature();
  }
  function tickFeature() {
    if (!F.coin || F.el.dataset.state !== 'holding') return;
    $('#f-count').textContent = B.countdown(F.coin.liveEnd - Date.now());
  }

  function setPaid(row, amount, instant) {
    const cell = row.querySelector('.pay');
    row.classList.add('paid');
    if (instant || !hasGsap) { cell.textContent = '+' + B.sol(amount, 3); return; }
    row.classList.add('hit');
    const o = { v: 0 };
    gsap.to(o, { v: amount, duration: .55, ease: 'power2.out', onUpdate: () => (cell.textContent = '+' + B.sol(o.v, 3)) });
    setTimeout(() => row.classList.remove('hit'), 900);
  }
  function finishSlash() {
    const c = F.coin;
    F.el.dataset.state = 'slashed';
    $('#f-caption').textContent = B.sol(c.bond) + ' SOL released to holders';
    $('#f-explain').textContent = B.sol(c.bond) + ' SOL split across ' + c.holders.toLocaleString('en-US') + ' holders.';
    $('#f-replay').innerHTML = B.icon('replay') + 'Run it again';
    $('#f-replay').style.visibility = '';
    F.running = false;
    if (!reduce) F.timer = setTimeout(nextFeature, 7000);
  }
  function devSells() {
    const c = F.coin;
    F.running = true;
    F.el.dataset.state = 'breaking';
    const st = $('#f-status'); st.dataset.state = 'sold';
    $('#f-status-v').textContent = 'Sold ' + c.soldPct + '% of supply. Bond slashed.';
    $('#f-clock-t').textContent = 'Bond period ended early by the sell';
    $('#f-caption').textContent = 'Seal broken';
    const rows = [...$('#f-holders').children];

    if (reduce || !hasGsap) {
      F.seal.el.classList.add('is-broken');
      F.seal.shards.forEach((s, i) => { const p = F.seal.pieces[i]; s.style.transform = `translate(${Math.cos(p.dir) * 14}px, ${Math.sin(p.dir) * 14}px)`; s.style.opacity = '.25'; });
      rows.forEach((r, i) => setPaid(r, c.bond * F.holders[i].share, true));
      finishSlash();
      return;
    }

    const tl = gsap.timeline({ onComplete: finishSlash });
    // the dev sells: the certificate jolts
    tl.to(F.el, { x: -4, duration: .05, repeat: 5, yoyo: true, ease: 'none' })
      .set(F.el, { x: 0 })
      // cracks race across the wax
      .to(F.seal.crackLines, { strokeDashoffset: 0, duration: .32, stagger: .035, ease: 'power2.in' }, '+=.05')
      .add(() => F.seal.el.classList.add('is-broken'), '+=.12');

    // shards: burst apart, then fly to the holder they pay
    const targets = rows.map((r) => r.querySelector('.pay')).concat([$('#f-more')]);
    F.seal.shards.forEach((s, i) => {
      const p = F.seal.pieces[i];
      gsap.set(s, { transformOrigin: ((p.c[0] + 100) / 2) + '% ' + ((p.c[1] + 100) / 2) + '%' });
      tl.to(s, { x: Math.cos(p.dir) * 12, y: Math.sin(p.dir) * 12, rotation: (i % 2 ? 1 : -1) * 6, duration: .18, ease: 'power2.out' }, i ? '<' : '>');
    });
    F.seal.shards.forEach((s, i) => {
      const t = targets[i] || targets[targets.length - 1];
      tl.add(() => {
        const from = F.seal.pieceCenter(i), tb = t.getBoundingClientRect();
        const dx = tb.left + tb.width * .7 - from.x, dy = tb.top + tb.height / 2 - from.y;
        gsap.to(s, {
          x: dx, y: dy, rotation: (i % 2 ? 1 : -1) * (120 + i * 25), scale: .16, duration: .78, ease: 'power3.in',
          onComplete: () => {
            gsap.to(s, { opacity: 0, duration: .15 });
            if (rows[i]) setPaid(rows[i], c.bond * F.holders[i].share);
            else { const m = $('#f-more'); m.style.color = 'var(--wax)'; setTimeout(() => (m.style.color = ''), 900); }
          }
        });
      }, '+=' + (i ? .07 : .1));
    });
    tl.to({}, { duration: .95 });
  }
  function stamp() {
    if (reduce || !hasGsap) return;
    gsap.fromTo(F.seal.el, { scale: 1.45, rotation: -14, opacity: 0 },
      { scale: 1, rotation: 0, opacity: 1, duration: .5, ease: 'power3.in',
        onComplete: () => gsap.fromTo(F.seal.el, { scale: .94 }, { scale: 1, duration: .5, ease: 'elastic.out(1.1, .45)' }) });
  }
  function schedule() {
    clearTimeout(F.timer);
    if (reduce) return;
    F.timer = setTimeout(() => { if (visible()) devSells(); else schedule(); }, 3400);
  }
  function nextFeature() {
    if (!visible()) { F.timer = setTimeout(nextFeature, 2000); return; }
    F.idx = (F.idx + 1) % F.pool.length;
    featureLoad(F.pool[F.idx]);
    stamp();
    schedule();
  }
  let inView = true;
  if ('IntersectionObserver' in window) new IntersectionObserver((e) => { inView = e[0].isIntersecting; }).observe(F.el);
  const visible = () => inView && !document.hidden;

  $('#f-replay').addEventListener('click', () => {
    if (F.running) return;
    clearTimeout(F.timer);
    if (F.el.dataset.state === 'slashed') { featureLoad(F.coin); if (!reduce) { stamp(); schedule(); return; } }
    devSells();
  });

  /* ================= board ================= */
  const boardCoins = coins.filter((c) => c !== F.pool[0]).sort((a, b) => b.bond * Math.sqrt(b.periodDays) - a.bond * Math.sqrt(a.periodDays));
  let filter = 'all', shown = 6;
  const certs = $('#certs');

  function devLine(c) {
    if (c.status === 'holding') return 'Dev wallet holding';
    if (c.status === 'released') return 'Dev held. Bond returned, coin bonded.';
    return 'Dev sold ' + c.soldPct + '%. Holders paid ' + B.sol(c.bond) + ' SOL.';
  }
  function timeLine(c, now) {
    if (c.status === 'holding') return 'Releases in <b data-count>' + B.countdown(c.end - now) + '</b>';
    if (c.status === 'released') return 'Released ' + B.date(c.end) + ', held for ' + c.periodDays + ' days';
    return 'Slashed ' + B.date(c.soldAt || now) + ', day ' + (Math.floor(((c.soldAt || now) - c.start) / 864e5) + 1) + ' of ' + c.periodDays;
  }
  function progress(c, now) {
    const t = c.status === 'slashed' ? (c.soldAt || now) : Math.min(now, c.end);
    return Math.max(0, Math.min(1, (t - c.start) / c.period)).toFixed(3);
  }
  function certHTML(c, now) {
    const badge = c.status === 'released'
      ? `<div class="badge-bonded" title="Bonded: the dev held for the full period">${B.icon('check')}<span class="sr">Bonded badge</span></div>`
      : `<div class="mini-seal" data-seal="${c.id}" title="${c.status === 'slashed' ? 'Seal broken: bond slashed' : 'Sealed: bond in escrow'}"></div>`;
    return `<article class="cert" data-id="${c.id}" data-state="${c.status}">
      <div class="cert-top"><div class="rosette">${B.rosette(c.id, c.mono)}</div>
        <div><h3>${c.name}</h3><p class="tk">$${c.ticker}</p></div></div>
      <div class="cert-bond"><span class="amt">${B.sol(c.bond)}</span><span class="unit">SOL</span>${badge}</div>
      <div><div class="bar"><i style="--p:${progress(c, now)}"></i></div><p class="cert-time">${timeLine(c, now)}</p></div>
      <p class="cert-dev">${devLine(c)}</p>
      <dl class="cert-meta"><div><dt>Holders</dt><dd data-holders>${c.holders.toLocaleString('en-US')}</dd></div><div><dt>Mcap</dt><dd data-mcap>${B.usd(c.mcap)}</dd></div><div><dt>Term</dt><dd>${c.periodDays}d</dd></div></dl>
    </article>`;
  }
  function mountSeals(root) {
    root.querySelectorAll('[data-seal]').forEach((el) => {
      const c = coins.find((x) => x.id === el.dataset.seal);
      const s = B.seal(el, { seed: c.id + 'm', ring: 'BONDED ESCROW  BONDED ESCROW  BONDED' });
      el._seal = s;
      if (c.status === 'slashed') breakMini(s, true);
    });
  }
  function breakMini(s, instant) {
    s.el.classList.add('is-broken');
    s.shards.forEach((sh, i) => {
      const p = s.pieces[i];
      const to = { x: Math.cos(p.dir) * 5, y: Math.sin(p.dir) * 5, rotation: (i % 2 ? 9 : -9), opacity: .5 };
      if (instant || reduce || !hasGsap) { sh.style.transform = `translate(${to.x}px,${to.y}px) rotate(${to.rotation}deg)`; sh.style.opacity = to.opacity; }
      else gsap.fromTo(sh, { x: 0, y: 0, rotation: 0, opacity: 1 }, { ...to, duration: .5, ease: 'back.out(2)', delay: i * .02 });
    });
  }
  function renderBoard() {
    const now = Date.now();
    const list = boardCoins.filter((c) => filter === 'all' || c.status === filter);
    certs.innerHTML = list.slice(0, shown).map((c) => certHTML(c, now)).join('') ||
      '<p class="cert-empty">No bonds in this state right now.</p>';
    mountSeals(certs);
    $('#more').hidden = list.length <= shown;
    renderTotals();
  }
  function renderTotals() {
    const locked = coins.filter((c) => c.status === 'holding').reduce((a, c) => a + c.bond, 0);
    const paid = coins.filter((c) => c.status === 'slashed').reduce((a, c) => a + c.bond, 0);
    const bonded = coins.filter((c) => c.status === 'released').length;
    $('#totals').innerHTML = `<span><b>${B.sol(locked, 1)} SOL</b> in escrow</span><span><b>${B.sol(paid, 1)} SOL</b> paid to holders</span><span><b>${bonded}</b> coins bonded</span>`;
  }
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    filter = b.dataset.filter; shown = 6; renderBoard();
  }));
  $('#more').addEventListener('click', () => { shown += 6; renderBoard(); });

  /* live ticks: countdowns every second, a board event every few seconds */
  function tick() {
    tickFeature();
    const now = Date.now();
    certs.querySelectorAll('.cert[data-state="holding"]').forEach((el) => {
      const c = coins.find((x) => x.id === el.dataset.id);
      const n = el.querySelector('[data-count]'); if (n) n.textContent = B.countdown(c.end - now);
    });
  }
  setInterval(tick, 1000);
  function boardEvent() {
    if (!document.hidden) {
      const live = [...certs.querySelectorAll('.cert[data-state="holding"]')];
      const el = live[Math.floor(Math.random() * live.length)];
      if (el) {
        const c = coins.find((x) => x.id === el.dataset.id);
        const holdingLeft = coins.filter((x) => x.status === 'holding').length;
        if (Math.random() < .22 && holdingLeft > 8) {
          c.status = 'slashed'; c.soldAt = Date.now();
          el.dataset.state = 'slashed';
          el.querySelector('.cert-dev').textContent = devLine(c);
          el.querySelector('.cert-time').innerHTML = timeLine(c, Date.now());
          el.querySelector('.bar i').style.setProperty('--p', progress(c, Date.now()));
          const ms = el.querySelector('[data-seal]'); if (ms && ms._seal) breakMini(ms._seal);
          el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
          renderTotals();
        } else {
          c.holders += 1 + Math.floor(Math.random() * 6);
          c.mcap *= 1 + (Math.random() - .42) * .06;
          el.querySelector('[data-holders]').textContent = c.holders.toLocaleString('en-US');
          el.querySelector('[data-mcap]').textContent = B.usd(c.mcap);
        }
      }
    }
    setTimeout(boardEvent, 2500 + Math.random() * 3500);
  }

  /* ================= start ================= */
  featureLoad(F.pool[0]);
  renderBoard();
  if (!reduce) setTimeout(boardEvent, 6000);
  if (!reduce && hasGsap) {
    gsap.from('.hero-head > *', { y: 24, opacity: 0, duration: .7, ease: 'power3.out', stagger: .08 });
    gsap.from('.board .cert', { y: 16, opacity: 0, duration: .5, ease: 'power2.out', stagger: .04, delay: .25 });
    gsap.delayedCall(.35, stamp);
    schedule();
  }
  window.__bonded = { devSells, F };
})();
