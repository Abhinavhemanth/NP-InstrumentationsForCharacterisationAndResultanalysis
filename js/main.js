/* main.js: shared behaviour for every page
   1. navigation + footer injected from one place (so all pages stay consistent)
   2. scroll shadow, mobile menu, reveal-on-scroll
   3. Home page: hero 3D (reuses the existing SEM model from viewer/models.js) and the characterisation overview diagram */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  const base = document.body.dataset.base || '';
  const page = document.body.dataset.page || '';
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- navigation ---------- */
  const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#101E30"/><circle cx="16" cy="16" r="4.2" fill="#48D8D0"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="#48D8D0" stroke-width="1.6" opacity=".7"/><circle cx="25" cy="9" r="2" fill="#48D8D0"/><circle cx="7" cy="22" r="1.6" fill="#48D8D0"/></svg>';
  const link = (href, label, key) => '<a href="' + base + href + '"' + (page === key ? ' class="on" aria-current="page"' : '') + '>' + label + '</a>';
  const navHTML = '<header class="nav" id="nav"><div class="nav-in">' +
    '<a class="brand" href="' + base + 'index.html" aria-label="NanoCharacterization home">' + LOGO + '<span>Nano<b>Characterization</b></span></a>' +
    '<button class="burger" id="burger" aria-label="Open menu" aria-expanded="false" aria-controls="menu"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>' +
    '<nav class="menu" id="menu" aria-label="Main">' + link('index.html', 'Home', 'home') + link('instruments.html', 'Instruments', 'instruments') + link('about.html', 'About', 'about') +
    '<a class="btn btn-primary btn-sm" href="' + base + 'instruments.html">Explore Instruments</a></nav></div></header>';
  const root = document.getElementById('nav-root');
  if (root) root.outerHTML = navHTML;

  const footHTML = '<footer class="footer"><div class="wrap"><div class="foot-in"><div><a class="brand" href="' + base + 'index.html">' + LOGO + '<span>Nano<b>Characterization</b></span></a>' +
    '<p style="margin-top:12px;max-width:26em">Interactive 3D models, working principles, analysis workflows and results for nanoparticle characterization instruments.</p></div>' +
    '<div><h4>Explore</h4><a href="' + base + 'index.html">Home</a><a href="' + base + 'instruments.html">Instrument Library</a><a href="' + base + 'about.html">About</a></div>' +
    '<div><h4>Popular instruments</h4><a href="' + base + 'viewer/instrument.html?id=sem">SEM</a><a href="' + base + 'viewer/instrument.html?id=xrd">XRD</a><a href="' + base + 'viewer/instrument.html?id=afm">AFM</a></div></div>' +
    '<p class="foot-note">Models and plots are simplified educational illustrations, not real measurements. Check your own course material and instrument manuals.</p></div></footer>';
  document.body.insertAdjacentHTML('beforeend', footHTML);

  const navEl = document.getElementById('nav'), menu = document.getElementById('menu'), burger = document.getElementById('burger');
  const onScroll = () => navEl && navEl.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  if (burger) {
    const set = open => { menu.classList.toggle('open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    burger.addEventListener('click', () => set(!menu.classList.contains('open')));
    menu.addEventListener('click', ev => { if (ev.target.closest('a')) set(false); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape') set(false); });
  }

  /* ---------- reveal on scroll ---------- */
  const rv = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(en => en.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { threshold: .12 });
    rv.forEach(el => io.observe(el));
  } else rv.forEach(el => el.classList.add('in'));

  /* ---------- home: hero 3D using the existing SEM model ---------- */
  function initHero() {
    const host = document.getElementById('hero3d'); if (!host) return;
    if (!window.THREE || typeof buildSEM === 'undefined') { host.classList.add('nogl'); return; }
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (err) { host.classList.add('nogl'); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    host.insertBefore(renderer.domElement, host.firstChild);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x9fb4c6, 1.0); scene.add(hemi);
    try { if (typeof makeStudioEnv === 'function') { scene.environment = makeStudioEnv(renderer); hemi.intensity = .6; } } catch (err) { /* reflections are optional */ }
    const sun = new THREE.DirectionalLight(0xffffff, .9); sun.position.set(6, 10, 8); scene.add(sun);
    const rim = new THREE.DirectionalLight(0x48D8D0, .35); rim.position.set(-8, 4, -6); scene.add(rim);
    const pivot = new THREE.Group(); scene.add(pivot);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(6.5, 48), new THREE.MeshBasicMaterial({ color: 0x101E30, transparent: true, opacity: .09 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -3.3; ground.scale.set(1, 1, .55); pivot.add(ground);
    try {
      inst = new THREE.Group(); P = []; const built = buildSEM(); built.FX.visible = false;
      inst.position.set(-2, -3.3, 0); pivot.add(inst);
    } catch (err) { host.classList.add('nogl'); return; }
    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h); camera.aspect = w / h; const d = 17 * (w / h < 1 ? 1 / Math.sqrt(w / h) : 1);
      camera.position.set(.55 * d, .2 * d, .68 * d); camera.lookAt(0, .1, 0); camera.updateProjectionMatrix();
    };
    resize(); if (window.ResizeObserver) new ResizeObserver(resize).observe(host); else window.addEventListener('resize', resize);
    let vis = true; if (window.IntersectionObserver) new IntersectionObserver(en => { vis = en[0].isIntersecting; }).observe(host);
    let px = 0; host.addEventListener('pointermove', ev => { const r = host.getBoundingClientRect(); px = ((ev.clientX - r.left) / r.width - .5); });
    const draw = t => { pivot.rotation.y = .45 + Math.sin(t * .00025) * .4 + px * .5; pivot.position.y = Math.sin(t * .0009) * .12; renderer.render(scene, camera); };
    if (reduce) { draw(0); return; }
    (function loop(t) { requestAnimationFrame(loop); if (vis && !document.hidden) draw(t); })(0);
  }

  /* ---------- home: overview diagram (properties around a nanomaterial) ---------- */
  function initOverview() {
    const svg = document.getElementById('hub'), list = document.getElementById('ov-list');
    if (!svg || !list || typeof PROPERTY_MAP === 'undefined') return;
    const SHORT = { morph: 'Morphology', size: 'Size', crystal: 'Crystal structure', comp: 'Composition', optical: 'Optical', thermal: 'Thermal', pore: 'Porosity', mag: 'Magnetic' };
    const nm = iid => (INSTRUMENTS.find(i => i.id === iid) || {}).name || iid;
    let g = '';
    PROPERTY_MAP.forEach((p, k) => {
      const a = (-90 + 45 * k) * Math.PI / 180, x = 200 + 140 * Math.cos(a), y = 200 + 140 * Math.sin(a), lx = 200 + 180 * Math.cos(a), ly = 200 + 180 * Math.sin(a);
      const anchor = Math.cos(a) > .3 ? 'start' : Math.cos(a) < -.3 ? 'end' : 'middle';
      g += '<line class="spoke" x1="200" y1="200" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/><g class="node" data-k="' + p.k + '"><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="24"/>' +
        '<use href="#' + p.icon + '" x="' + (x - 11).toFixed(1) + '" y="' + (y - 11).toFixed(1) + '" width="22" height="22"/>' +
        '<text x="' + (anchor === 'start' ? lx + 12 : anchor === 'end' ? lx - 12 : lx).toFixed(1) + '" y="' + (ly + (Math.sin(a) > .5 ? 14 : Math.sin(a) < -.5 ? -4 : 4)).toFixed(1) + '" text-anchor="' + anchor + '">' + SHORT[p.k] + '</text></g>';
    });
    svg.innerHTML = g + '<circle class="core" cx="200" cy="200" r="48"/><text class="core-t" x="200" y="196" text-anchor="middle">Nano-</text><text class="core-t" x="200" y="212" text-anchor="middle">material</text>';
    list.innerHTML = PROPERTY_MAP.map(p => '<div class="ov-row" data-k="' + p.k + '"><strong>' + p.title + '</strong><div class="chips">' +
      p.ids.map(i => '<a class="chip" href="viewer/instrument.html?id=' + i + '">' + nm(i) + '</a>').join('') + '</div></div>').join('');
    const mark = (k, on) => { svg.querySelectorAll('.node').forEach(n => { if (n.dataset.k === k) n.classList.toggle('on', on); }); list.querySelectorAll('.ov-row').forEach(r => { if (r.dataset.k === k) r.classList.toggle('on', on); }); };
    list.addEventListener('mouseover', ev => { const r = ev.target.closest('.ov-row'); if (r) mark(r.dataset.k, true); });
    list.addEventListener('mouseout', ev => { const r = ev.target.closest('.ov-row'); if (r) mark(r.dataset.k, false); });
    list.addEventListener('focusin', ev => { const r = ev.target.closest('.ov-row'); if (r) mark(r.dataset.k, true); });
    list.addEventListener('focusout', ev => { const r = ev.target.closest('.ov-row'); if (r) mark(r.dataset.k, false); });
    svg.addEventListener('mouseover', ev => { const n = ev.target.closest('.node'); if (n) mark(n.dataset.k, true); });
    svg.addEventListener('mouseout', ev => { const n = ev.target.closest('.node'); if (n) mark(n.dataset.k, false); });
  }

  initOverview();
  initHero();
})();
