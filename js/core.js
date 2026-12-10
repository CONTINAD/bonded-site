/* Bonded shared: seeded data, guilloché rosettes, the wax seal, icons, formatting.
   Everything here is simulated. Nothing connects to a chain. */
(function () {
  'use strict';
  const B = (window.Bonded = {});

  /* ---------- seeded randomness ---------- */
  B.hash = function (str) {
    let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    return h1 >>> 0;
  };
  B.rng = function (seed) {
    let a = typeof seed === 'string' ? B.hash(seed) : seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  B.address = function (r) { let s = ''; for (let i = 0; i < 44; i++) s += B58[Math.floor(r() * 58)]; return s; };
  B.short = (a) => a.slice(0, 4) + '…' + a.slice(-4);
  B.isAddress = (s) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

  /* ---------- formatting ---------- */
  B.sol = (n, d = 2) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  B.usd = (n) => n >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'M' : '$' + (n / 1e3).toFixed(1) + 'K';
  B.pad = (n) => String(n).padStart(2, '0');
  B.countdown = function (ms) {
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000), d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return (d ? d + 'd ' : '') + B.pad(h) + ':' + B.pad(m) + ':' + B.pad(sec);
  };
  B.date = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  /* ---------- icons (Lucide, ISC) ---------- */
  const ICONS = {
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    replay: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    check: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>'
  };
  B.icon = (n, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n]}</svg>`;
  B.fillIcons = function (root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => { el.insertAdjacentHTML('afterbegin', B.icon(el.dataset.icon)); el.removeAttribute('data-icon'); });
  };

  /* ---------- guilloché rosette ---------- */
  function band(r0, amp, lobes, strands, phase, steps) {
    let d = '';
    for (let j = 0; j < strands; j++) {
      const ph = phase + (j / strands) * (Math.PI * 2 / lobes);
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const rr = r0 + amp * Math.sin(lobes * t + ph) * Math.cos((lobes / 2) * t * 0 + j * 0.2);
        const x = Math.cos(t) * rr, y = Math.sin(t) * rr;
        d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
      }
      d += 'Z';
    }
    return d;
  }
  B.rosette = function (seed, mono, opts = {}) {
    const r = B.rng('ros' + seed);
    const lobes = 6 + Math.floor(r() * 9), lobes2 = 5 + Math.floor(r() * 7);
    const sw = opts.stroke || 0.45;
    const outer = band(37, 6 + r() * 3, lobes, 9, r() * 6, 360);
    const inner = band(24, 3 + r() * 2, lobes2, 7, r() * 6, 240);
    const txt = mono ? `<circle r="15.5" fill="var(--sheet)"/><circle r="15.5" fill="none" stroke="currentColor" stroke-width=".6"/><text y="5.6" text-anchor="middle" class="ros-mono">${mono}</text>` : '';
    return `<svg viewBox="-50 -50 100 100" class="rosette-svg" aria-hidden="true"><circle r="47" fill="none" stroke="currentColor" stroke-width=".5"/><circle r="45.2" fill="none" stroke="currentColor" stroke-width=".3"/><path d="${outer}" fill="none" stroke="currentColor" stroke-width="${sw}"/><path d="${inner}" fill="none" stroke="currentColor" stroke-width="${sw}" opacity=".8"/>${txt}</svg>`;
  };
  B.bigRosette = function (seed) {
    const r = B.rng('big' + seed);
    const a = band(40, 7, 18, 16, r() * 6, 900), b = band(27, 5, 11, 12, r() * 6, 700), c = band(14, 3, 7, 8, r() * 6, 400);
    return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".09"><path d="${a}"/><path d="${b}"/><path d="${c}"/><circle r="48.5"/><circle r="47.6"/></g></svg>`;
  };

  /* ---------- wax seal ---------- */
  let sealN = 0;
  function blobPath(r) {
    const n = 44, pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      let rad = 84 + (r() - 0.5) * 5;
      if (i % 11 === 3) rad += 5 + r() * 4; // wax pooled at the edge
      pts.push([Math.cos(a) * rad, Math.sin(a) * rad]);
    }
    let d = '';
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      if (!i) d += 'M' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + 'Z';
  }
  function sealArt(id, r, ring, glyph) {
    const blob = blobPath(r);
    return `<defs>
      <radialGradient id="${id}g" cx="38%" cy="32%" r="78%"><stop offset="0" stop-color="#C93A4A"/><stop offset=".55" stop-color="#A11A2C"/><stop offset="1" stop-color="#6E0E1C"/></radialGradient>
      <radialGradient id="${id}d" cx="60%" cy="65%" r="70%"><stop offset="0" stop-color="#A41D2F"/><stop offset="1" stop-color="#7C1020"/></radialGradient>
      <path id="${id}ring" d="M-71 0a71 71 0 1 1 142 0a71 71 0 1 1 -142 0"/>
    </defs>
    <g id="${id}art">
      <path d="${blob}" fill="#4A0812" transform="translate(2.5 4)" opacity=".35"/>
      <path d="${blob}" fill="url(#${id}g)"/>
      <path d="${blob}" fill="none" stroke="#E7848E" stroke-opacity=".35" stroke-width="1.2" transform="translate(-.8 -.8)"/>
      <circle r="60" fill="url(#${id}d)"/>
      <circle r="60" fill="none" stroke="#3E0610" stroke-opacity=".55" stroke-width="2.2" transform="translate(-1 -1)"/>
      <circle r="60" fill="none" stroke="#F0A2AA" stroke-opacity=".35" stroke-width="1.4" transform="translate(1.2 1.2)"/>
      <text font-size="11.5" letter-spacing="2.6" font-weight="700" fill="#F3B2B9" fill-opacity=".3" transform="translate(.7 .7)" class="seal-ring"><textPath href="#${id}ring" startOffset="0">${ring}</textPath></text>
      <text font-size="11.5" letter-spacing="2.6" font-weight="700" fill="#45060F" fill-opacity=".7" class="seal-ring"><textPath href="#${id}ring" startOffset="0">${ring}</textPath></text>
      <text y="25" text-anchor="middle" class="seal-glyph" fill="#F3B2B9" fill-opacity=".38" transform="translate(-1.4 -1.4)">${glyph}</text>
      <text y="25" text-anchor="middle" class="seal-glyph" fill="#4A0812" fill-opacity=".6" transform="translate(1.6 1.8)">${glyph}</text>
      <text y="25" text-anchor="middle" class="seal-glyph" fill="#93182A">${glyph}</text>
    </g>`;
  }
  function cracks(r) {
    const o = [5 + r() * 6, -4 - r() * 6];
    const base = [-96, -40, 14, 66, 120, 176, 236];
    const angs = base.map((a) => (a + (r() - 0.5) * 14) * Math.PI / 180);
    const lines = angs.map((a) => {
      const pts = [o.slice()];
      for (let k = 1; k <= 6; k++) {
        const rad = (k / 6) * 122, j = (r() - 0.5) * 0.32 / Math.sqrt(k);
        pts.push([o[0] + Math.cos(a + j) * rad, o[1] + Math.sin(a + j) * rad]);
      }
      return pts;
    });
    const pieces = angs.map((a, i) => {
      const a2 = i + 1 < angs.length ? angs[i + 1] : angs[0] + Math.PI * 2;
      const arc = [];
      for (let k = 1; k < 8; k++) { const t = a + ((a2 - a) * k) / 8; arc.push([Math.cos(t) * 130, Math.sin(t) * 130]); }
      const next = lines[(i + 1) % lines.length].slice(1).reverse();
      const poly = [...lines[i], ...arc, ...next];
      const mid = (a + a2) / 2;
      return { poly, c: [o[0] + Math.cos(mid) * 46, o[1] + Math.sin(mid) * 46], dir: mid };
    });
    return { o, lines, pieces };
  }
  /* Builds a seal into `el`. Returns a handle to stamp / crack / shatter / reset. */
  B.seal = function (el, { seed = 'seal', ring = 'BONDED ESCROW  7 DAYS  BONDED ESCROW', glyph = 'B' } = {}) {
    const id = 'sl' + sealN++ + '_';
    const r = B.rng(seed);
    const art = sealArt(id, r, ring, glyph);
    const cr = cracks(B.rng(seed + 'c'));
    const vb = 'viewBox="-100 -100 200 200"';
    let html = `<svg class="seal-whole" ${vb} aria-hidden="true">${art}</svg>`;
    html += '<div class="seal-shards" aria-hidden="true">';
    cr.pieces.forEach((p, i) => {
      html += `<svg class="shard" ${vb}><defs><clipPath id="${id}p${i}"><polygon points="${p.poly.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ')}"/></clipPath></defs><g clip-path="url(#${id}p${i})"><use href="#${id}art"/></g></svg>`;
    });
    html += '</div>';
    html += `<svg class="seal-cracks" ${vb} aria-hidden="true">${cr.lines.map((l) => `<polyline pathLength="1" points="${l.slice(0, 6).map((q) => q.join(',')).join(' ')}"/>`).join('')}</svg>`;
    el.innerHTML = html;
    el.classList.add('seal');
    return {
      el,
      pieces: cr.pieces,
      whole: el.querySelector('.seal-whole'),
      shards: [...el.querySelectorAll('.shard')],
      crackLines: [...el.querySelectorAll('.seal-cracks polyline')],
      /* px position of piece i's centre relative to the page */
      pieceCenter(i) {
        const b = el.getBoundingClientRect(), s = b.width / 200, c = cr.pieces[i].c;
        return { x: b.left + (c[0] + 100) * s, y: b.top + (c[1] + 100) * s };
      },
      reset() {
        el.classList.remove('is-broken', 'is-cracked');
        this.shards.forEach((s) => { s.style.transform = ''; s.style.opacity = ''; });
      }
    };
  };

  /* ---------- simulated coins ---------- */
  const NAMES = [
    ['Tallow', 'TALLOW'], ['Oxbow', 'OXBOW'], ['Pewter', 'PEWTER'], ['Moth Lamp', 'MOTH'], ['Brisket', 'BRISK'],
    ['Cinder', 'CINDER'], ['Quillwork', 'QUILL'], ['Ferrous', 'FERRO'], ['Lantern', 'LANTRN'], ['Gristmill', 'GRIST'],
    ['Halyard', 'HALY'], ['Marrow', 'MARROW'], ['Sorrel', 'SORREL'], ['Bellwether', 'BELL'], ['Wickerman', 'WICK'],
    ['Pocket Knife', 'POCKET'], ['Driftwood', 'DRIFT'], ['Ironclad', 'CLAD'], ['Saltpan', 'SALT'], ['Kettle', 'KETTLE'],
    ['Plumbline', 'PLUMB'], ['Ledger Cat', 'LCAT'], ['Hinge', 'HINGE'], ['Copperhead', 'COPR']
  ];
  B.NAMES = NAMES;
  B.makeCoins = function (seed, now) {
    const r = B.rng(seed);
    const H = 3600e3, D = 24 * H;
    return NAMES.map(([name, ticker], i) => {
      const periodDays = [3, 7, 7, 7, 14, 30][Math.floor(r() * 6)];
      const period = periodDays * D;
      const roll = r();
      const status = i < 2 ? 'holding' : roll < 0.62 ? 'holding' : roll < 0.82 ? 'released' : 'slashed';
      let start;
      if (status === 'holding') start = now - r() * period * 0.92;
      else if (status === 'released') start = now - period - r() * 3 * D;
      else start = now - r() * period * 0.9 - 2 * H;
      const bond = Math.round((2 + Math.pow(r(), 1.7) * 58) * 2) / 2;
      const holders = Math.floor(60 + Math.pow(r(), 1.4) * 1900);
      const c = {
        id: ticker, name, ticker, serial: String(100 + Math.floor(r() * 900)).padStart(5, '0'),
        bond, periodDays, period, start, end: start + period, status,
        soldAt: status === 'slashed' ? start + r() * Math.min(period, now - start) : null,
        soldPct: +(0.8 + r() * 6).toFixed(1),
        holders, mcap: 8000 + Math.pow(r(), 2) * 900000,
        dev: B.address(r), mono: ticker.slice(0, 2)
      };
      return c;
    });
  };
  /* top holders of a coin, eligible share sums to 1 across all eligible holders */
  B.holdersOf = function (coin, n = 6) {
    const r = B.rng('h' + coin.id);
    const list = [];
    let left = 1;
    for (let i = 0; i < n; i++) {
      const pct = left * (0.05 + r() * 0.07);
      left -= pct;
      list.push({ addr: B.address(r), share: pct });
    }
    return list;
  };

  /* Preview badge popover + mobile nav, shared by every page */
  document.addEventListener('DOMContentLoaded', () => {
    B.fillIcons();
    const yr = document.querySelector('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
  });
})();
