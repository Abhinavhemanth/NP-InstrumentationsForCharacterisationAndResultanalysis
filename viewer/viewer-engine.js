/* viewer-engine.js
   Reusable viewer for viewer/instrument.html?id=<instrument id>
   - reads content from instrument-data.js (INSTRUMENTS) and, for 3D instruments, from models.js (REG, RES)
   - 3D instruments: Three.js scene with orbit / zoom / pan, reset, fullscreen, exploded view, animated working, part highlighting
   - instruments without a model: same page, with a "model coming soon" panel and text content only
   Sections: instrument | exploded | how | parts | workflow | results   (deep link with #section) */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const id = ((new URLSearchParams(location.search)).get('id') || 'sem').toLowerCase();
  const D = INSTRUMENTS.find(i => i.id === id);
  const main = $('#vmain');

  if (!D) {
    $('#vhead').innerHTML = '<div class="wrap"><h1>Instrument not found</h1><p class="intro">There is no instrument called “' + id.replace(/[<>&"]/g, '') + '”.</p><p style="margin-top:16px"><a class="btn btn-primary" href="../instruments.html">Browse the Instrument Library</a></p></div>';
    $('#vnavwrap').style.display = 'none'; main.style.display = 'none';
    return;
  }

  /* ---------- what is available for this instrument ---------- */
  const cat = CATEGORIES.find(c => c.id === D.cat);
  const R3 = (typeof REG !== 'undefined') ? REG[id] : null;
  const wantsModel = D.has3D;
  const has3D = !!(wantsModel && window.THREE && R3 && R3.build);
  const about = has3D ? R3.about : (D.about || [['Overview', D.short], ['Main application', D.purpose]]);
  let modelError = '';
  if (wantsModel && !has3D) modelError = 'The 3D library could not be loaded. Check your internet connection and reload the page. The rest of this page still works.';

  /* ---------- header ---------- */
  document.title = D.name + ' – ' + D.full + ' | NanoCharacterization';
  $('#vhead').innerHTML = '<div class="wrap"><div class="crumbs"><a href="../index.html">Home</a> › <a href="../instruments.html">Instruments</a> › ' + cat.name + '</div>' +
    '<h1>' + D.name + '</h1><div class="full">' + D.full + '</div><p class="intro">' + D.short + '</p><span class="app"><b>Main application:</b> ' + D.purpose + '</span></div>';

  /* ---------- section navigation ---------- */
  const SECS = [['instrument', 'Instrument'], ['exploded', 'Exploded View'], ['how', 'How It Works'], ['parts', 'Parts List'], ['workflow', 'Analysis Workflow'], ['results', 'Results & Data']]
    .filter(s => has3D || s[0] !== 'exploded');
  const nav = $('#vnav');
  nav.innerHTML = SECS.map(s => '<button role="tab" data-s="' + s[0] + '" aria-selected="false">' + s[1] + '</button>').join('');

  /* ---------- state ---------- */
  let sec = 'instrument', sel = null, e = 0, eT = 0, slider = 1, spin = false, focus = 0, resetT = 0, stepI = 0, playing = true, clock = 0, visible = true;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  spin = !reduce;
  let renderer, scene, camera, ctl, cur, DEF, CAMDEF, V, hemi, envTex = null;
  const panel = $('#panel');
  const stage = $('#stage');

  /* ---------- panel content ---------- */
  const info = a => '<div class="info"><b>' + a[0] + '</b><span>' + a[1] + '</span></div>';
  const steps3 = () => cur ? cur.steps : [];

  function stepsHTML() {
    if (has3D) return '<ol class="steps" id="st">' + steps3().map((s, i) => '<li data-i="' + i + '" class="' + (i === stepI ? 'on' : '') + '"><span class="n">' + (i + 1) + '</span><div><b>' + s[1] + '</b><span>' + s[2] + '</span></div></li>').join('') + '</ol>';
    return '<ol class="steps static">' + (D.steps || []).map((s, i) => '<li><span class="n">' + (i + 1) + '</span><div><span>' + s + '</span></div></li>').join('') + '</ol>';
  }
  function partsHTML() {
    if (has3D) {
      return '<div class="parts">' + P.map(p => {
        const st = steps3().map((s, i) => s[0] === p.id ? '<em>Step ' + (i + 1) + ': ' + s[1] + '</em>' : '').join('');
        return '<button class="part' + (p.id === sel ? ' on' : '') + '" data-id="' + p.id + '"><span class="pn"><i>' + p.n + '</i>' + p.name + '</span>' +
          (p.func ? '<p><b>Function.</b> ' + p.func + '</p>' : '') + (p.spec ? '<p><b>Role and typical detail.</b> ' + p.spec + '</p>' : '') +
          (st ? '<p><b>In the working principle.</b></p><div class="links">' + st + '</div>' : '') + '</button>';
      }).join('') + '</div>';
    }
    return '<div class="parts">' + (D.parts || []).map((p, i) => '<div class="part" style="cursor:default"><span class="pn"><i>' + (i + 1) + '</i>' + p[0] + '</span><p><b>Function.</b> ' + p[1] + '</p></div>').join('') + '</div>';
  }
  function workflowHTML() {
    return '<h2>Analysis Workflow</h2><p>How a researcher typically uses ' + D.name + ' to obtain and analyse data.</p><ol class="flow">' +
      D.workflow.map((w, i) => '<li><span class="no">' + (i + 1) + '</span><div class="box"><h3>' + w[0] + '</h3><p>' + w[1] + '</p></div></li>').join('') + '</ol>' +
      '<p class="disc">Typical steps only. Always follow your instrument manual, safety rules and laboratory procedures.</p>';
  }
  function resultsHTML() {
    const Rz = (has3D && typeof RES !== 'undefined') ? RES[id] : D.res;
    if (!Rz) return '<h2>Results &amp; Data</h2><p>Content for this section is not available yet.</p>';
    const tbl = '<table class="rt">' + Rz.items.map(i => '<tr><th>' + i[0] + '</th><td>' + i[1] + '</td></tr>').join('') + '</table>';
    if (has3D && Rz.fig) return '<h2>Results &amp; Data</h2><p>' + Rz.what + '</p><span class="pill">Illustrative example, not an experimental measurement</span>' +
      '<figure class="figure"><canvas id="fig" width="1080" height="660" role="img" aria-label="Illustrative example result for ' + D.name + '"></canvas><figcaption>' + Rz.cap + '</figcaption></figure>' + tbl;
    return '<h2>Results &amp; Data</h2><p>' + Rz.what + '</p><span class="pill">Description only, no measured data shown</span><div class="nofig">An illustrative plot will be added together with the 3D model for this instrument.</div>' + tbl;
  }
  function panelHTML() {
    switch (sec) {
      case 'instrument': return '<h2>About this instrument</h2>' + about.map(info).join('') + (has3D ?
        '<p style="margin-top:14px">Drag to rotate, scroll or pinch to zoom, right-drag or two fingers to pan. Click any part to learn about it.</p>' : '');
      case 'exploded': return '<h2>Exploded view</h2><p>Drag the slider to separate the components. Labels appear as the parts move apart.</p><input type="range" id="sl" min="0" max="1" step=".01" value="' + slider + '" aria-label="Explosion amount"><div class="info"><b>Next step</b><span>Open the Parts List to focus on a single component.</span></div>';
      case 'how': return '<h2>How it works</h2>' + (has3D ? '<p>The covers become see-through so you can follow the beam. Select a step to jump to it.</p><div class="row-actions"><button class="btn btn-dark btn-sm" data-act="play">' + (playing ? 'Pause animation' : 'Play animation') + '</button></div>' : '<p>The measurement in four stages.</p>') + stepsHTML();
      case 'parts': return '<h2>Parts list</h2><p>' + (has3D ? 'Select a component to highlight it in the 3D model.' : 'Main components of the instrument.') + '</p>' + partsHTML();
      case 'workflow': return workflowHTML();
      default: return resultsHTML();
    }
  }
  function renderPanel() {
    panel.innerHTML = panelHTML();
    main.classList.toggle('doc', sec === 'workflow' || sec === 'results');
    if (sec === 'results' && has3D && typeof drawFig === 'function') { try { drawFig($('#fig'), id); } catch (err) { /* figure is optional */ } }
  }
  function markStep() {
    document.querySelectorAll('#st li').forEach((l, i) => l.classList.toggle('on', i === stepI));
  }

  /* ---------- section switching ---------- */
  function setSec(s, fromUser) {
    sec = s;
    nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.s === s));
    if (s !== 'parts') sel = null;
    eT = s === 'exploded' ? slider : s === 'parts' ? 1 : 0;
    if (cur) { cur.FX.visible = s === 'how'; if (s !== 'how') cur.show(); }
    focus = 40; clock = 0;
    renderPanel();
    if (location.hash !== '#' + s) { try { history.replaceState(null, '', '#' + s); } catch (err) { /* ignore */ } }
    if (fromUser && window.innerWidth < 960) main.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    window.dispatchEvent(new Event('resize'));
  }
  function select(pid) {
    sel = pid; if (sec !== 'parts') { sec = 'parts'; nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.s === 'parts')); if (cur) { cur.FX.visible = false; cur.show(); } }
    eT = 1; focus = 90; renderPanel();
    const el = panel.querySelector('.part.on'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }
  nav.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) setSec(b.dataset.s, true); });
  panel.addEventListener('click', ev => {
    const t = ev.target.closest('[data-id],[data-i],[data-act]'); if (!t) return;
    if (t.dataset.id) select(t.dataset.id);
    else if (t.dataset.i) { stepI = +t.dataset.i; clock = 0; markStep(); }
    else if (t.dataset.act === 'play') { playing = !playing; t.textContent = playing ? 'Pause animation' : 'Play animation'; }
  });
  panel.addEventListener('input', ev => { if (ev.target.id === 'sl') { slider = +ev.target.value; eT = slider; } });

  /* ---------- 3D ---------- */
  function overlay(kind, title, msg) {
    const o = $('#ov'); o.className = 'overlay show';
    o.innerHTML = kind === 'load' ? '<div><div class="spin"></div><h3>' + title + '</h3><p>' + msg + '</p></div>' :
      '<div><svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg><h3>' + title + '</h3><p>' + msg + '</p>' + (kind === 'err' ? '<p style="margin-top:14px"><button class="btn btn-primary btn-sm" onclick="location.reload()">Reload</button></p>' : '') + '</div>';
  }
  function hideOverlay() { $('#ov').className = 'overlay'; }

  function init3D() {
    try {
      const host = $('#host');
      renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      host.appendChild(renderer.domElement);
      scene = new THREE.Scene(); scene.background = new THREE.Color(0x101E30); scene.fog = new THREE.Fog(0x101E30, 24, 50);
      camera = new THREE.PerspectiveCamera(40, 1, .1, 100);
      ctl = new THREE.OrbitControls(camera, renderer.domElement);
      ctl.enableDamping = true; ctl.autoRotateSpeed = .8; ctl.maxPolarAngle = Math.PI * .52; ctl.minDistance = 3; ctl.maxDistance = 28; ctl.enablePan = true;
      hemi = new THREE.HemisphereLight(0xcfe8ff, 0x1a2d44, .9); scene.add(hemi);
      try { if (typeof makeStudioEnv === 'function') { envTex = makeStudioEnv(renderer); scene.environment = envTex; hemi.intensity = .55; } } catch (err) { envTex = null; }
      const envBtn = $('#btn-env');
      if (envTex) { envBtn.textContent = 'Reflections: on'; envBtn.addEventListener('click', () => { const on = !!scene.environment; scene.environment = on ? null : envTex; hemi.intensity = on ? .9 : .55; envBtn.textContent = 'Reflections: ' + (on ? 'off' : 'on'); }); } else envBtn.style.display = 'none';
      const sun = new THREE.DirectionalLight(0xffffff, 1.1); sun.position.set(7, 12, 8); sun.castShadow = true;
      Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
      const rim = new THREE.DirectionalLight(0x48D8D0, .45); rim.position.set(-8, 5, -6); scene.add(rim);
      const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 64), new THREE.MeshStandardMaterial({ color: 0x172b43, roughness: .9 }));
      floor.rotation.x = -Math.PI / 2; floor.position.y = -.01; floor.receiveShadow = true; scene.add(floor);
      const grid = new THREE.GridHelper(36, 36, 0x25415f, 0x1b3350); scene.add(grid);

      inst = new THREE.Group(); inst.position.x = R3.x; scene.add(inst); P = [];
      cur = R3.build(); inst.updateMatrixWorld(true);
      const lab = $('#labels');
      P.forEach(p => { p.c = new THREE.Box3().setFromObject(p.g).getCenter(new THREE.Vector3()); p.lb = document.createElement('div'); p.lb.className = 'lb'; p.lb.textContent = p.n + '. ' + p.name.split(' (')[0]; lab.appendChild(p.lb); });
      cur.FX.visible = false; cur.show();
      V = new THREE.Vector3(); DEF = new THREE.Vector3(...R3.def); CAMDEF = new THREE.Vector3(...R3.cam);
      ctl.target.copy(DEF); camera.position.copy(CAMDEF);
      resize();
      if (window.ResizeObserver) new ResizeObserver(resize).observe(stage); else window.addEventListener('resize', resize);
      if (window.IntersectionObserver) new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(stage);
      pointerPick();
      hideOverlay();
      renderPanel();
      requestAnimationFrame(tick);
    } catch (err) {
      console.error(err);
      overlay('err', '3D model could not be loaded', 'Your browser may not support WebGL, or a script failed to load. Try another browser or reload. All other sections still work.');
      $('#tools3d').style.display = 'none'; $('#hint3d').style.display = 'none';
    }
  }
  function resize() {
    if (!renderer) return; const host = $('#host'), w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function pointerPick() {
    const ray = new THREE.Raycaster(), mp = new THREE.Vector2(); let down = null; const el = renderer.domElement;
    el.addEventListener('pointerdown', ev => { down = [ev.clientX, ev.clientY]; });
    el.addEventListener('pointerup', ev => {
      if (!down || Math.hypot(ev.clientX - down[0], ev.clientY - down[1]) > 5) return;
      const r = el.getBoundingClientRect(); mp.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(mp, camera);
      const h = ray.intersectObjects(P.map(p => p.g), true).find(x => x.object.userData.pid && x.object.material.opacity > .5);
      if (h) select(h.object.userData.pid);
    });
  }

  /* render loop: explode/fade/highlight parts, run the animation, smooth camera moves */
  let last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible || sec === 'workflow' || sec === 'results') return;
    const dt = Math.min((now - last) / 1000, .1); last = now;
    e += (eT - e) * .08;
    const how = sec === 'how', hlId = how ? cur.steps[stepI][0] : sel;
    P.forEach(p => {
      p.g.position.copy(p.ex).multiplyScalar(e);
      const base = (how && p.cut) ? 0.2 : (sel && sel !== p.id ? 0.15 : 1), hl = p.id === hlId && (how || sec === 'parts');
      p.mats.forEach(m => { m.opacity += (base * (m.userData.op || 1) - m.opacity) * .15; m.depthWrite = m.opacity > .9; if (m.emissive) m.emissive.setHex(hl ? 0x0b7f86 : 0); });
      p.lb.style.opacity = (e > .45 && (sec !== 'parts' || !sel || sel === p.id)) ? 1 : 0;
      V.copy(p.c).addScaledVector(p.ex, e).project(camera);
      p.lb.style.left = ((V.x * .5 + .5) * stage.clientWidth) + 'px'; p.lb.style.top = ((-V.y * .5 + .5) * stage.clientHeight) + 'px';
    });
    if (how && playing) { clock += dt; cur.run(now / 1000); if (clock > 3.4) { clock = 0; stepI = (stepI + 1) % cur.steps.length; markStep(); } }
    if (resetT > 0) { resetT--; camera.position.lerp(CAMDEF, .12); ctl.target.lerp(DEF, .12); }
    else if (focus > 0) {
      focus--; const tg = sel ? P.find(p => p.id === sel) : null, want = tg ? V.copy(tg.c).addScaledVector(tg.ex, e) : DEF;
      ctl.target.lerp(want, .08);
      if (tg) { const d = camera.position.clone().sub(ctl.target); camera.position.copy(ctl.target).addScaledVector(d.normalize(), THREE.MathUtils.lerp(d.length(), 9, .06)); }
    }
    ctl.autoRotate = spin && sec === 'instrument' && !sel; ctl.update(); renderer.render(scene, camera);
  }

  /* ---------- toolbar ---------- */
  $('#btn-reset').addEventListener('click', () => { sel = null; focus = 0; resetT = 45; if (sec === 'parts') renderPanel(); });
  $('#btn-spin').addEventListener('click', ev => { spin = !spin; ev.currentTarget.textContent = 'Auto-rotate: ' + (spin ? 'on' : 'off'); });
  const fsBtn = $('#btn-full');
  if (stage.requestFullscreen || stage.webkitRequestFullscreen) {
    fsBtn.addEventListener('click', () => {
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else (stage.requestFullscreen || stage.webkitRequestFullscreen).call(stage);
    });
    document.addEventListener('fullscreenchange', resize);
  } else fsBtn.style.display = 'none';

  /* ---------- start ---------- */
  const start = (location.hash || '').slice(1);
  const first = SECS.some(s => s[0] === start) ? start : 'instrument';
  $('#btn-spin').textContent = 'Auto-rotate: ' + (spin ? 'on' : 'off');
  if (has3D) {
    overlay('load', 'Building 3D model…', 'Preparing the ' + D.name + ' components');
    setSec(first, false);
    setTimeout(init3D, 40);
  } else {
    stage.classList.add('ph'); $('#tools3d').style.display = 'none'; $('#hint3d').style.display = 'none';
    overlay(modelError ? 'err' : 'soon', modelError ? '3D model unavailable' : '3D model in development',
      modelError || 'An interactive 3D model of the ' + D.full + ' has not been built yet. Explore its working principle, components, analysis workflow and typical results below.');
    setSec(first, false);
  }
})();
