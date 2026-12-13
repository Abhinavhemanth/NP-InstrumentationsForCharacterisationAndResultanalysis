/* instruments.js: Instrument Library page
   - renders every category and instrument card from viewer/instrument-data.js (each instrument appears once)
   - live search + category filter
   - card previews: one hidden WebGL renderer draws each existing 3D model once and turns it into an image
     (so the page does not hold 13 WebGL contexts); instruments without a model get an illustrated placeholder */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const lib = $('#lib'), q = $('#q'), filters = $('#filters'), count = $('#count'), empty = $('#empty');
  const catName = id => CATEGORIES.find(c => c.id === id).name;
  const state = { q: '', cat: 'all' };
  const PH = '<svg viewBox="0 0 24 24"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" stroke-dasharray="2 2.5"/></svg><span>3D model in development</span>';

  function card(i) {
    return '<a class="icard" href="viewer/instrument.html?id=' + i.id + '" data-id="' + i.id + '" aria-label="' + i.name + ': ' + i.full + '">' +
      '<div class="ithumb">' + (i.has3D ? '<span class="badge">3D</span><div class="ph"><div class="spin-s"></div></div><img alt="" data-thumb="' + i.id + '">' : '<span class="badge soon">In development</span><div class="ph">' + PH + '</div>') + '</div>' +
      '<div class="ibody"><span class="tag">' + catName(i.cat) + '</span><h3>' + i.name + '<small>' + i.full + '</small></h3><p>' + i.short + '</p>' +
      '<p class="purpose"><b>Characterises:</b> ' + i.purpose + '</p><span class="explore">' + (i.has3D ? 'Explore 3D' : 'View details') + ' <span aria-hidden="true">→</span></span></div></a>';
  }

  /* Build the page once, then only show/hide, so thumbnails are never re-created */
  lib.innerHTML = CATEGORIES.map(c => {
    const items = INSTRUMENTS.filter(i => i.cat === c.id);
    return '<section class="cat" data-cat="' + c.id + '"><div class="cat-h"><h2>' + c.name + '</h2><span>' + items.length + (items.length === 1 ? ' instrument' : ' instruments') + '</span></div><div class="cards">' + items.map(card).join('') + '</div></section>';
  }).join('');
  filters.innerHTML = '<button type="button" data-cat="all" aria-pressed="true">All</button>' + CATEGORIES.map(c => '<button type="button" data-cat="' + c.id + '" aria-pressed="false">' + c.name + '</button>').join('');

  const hay = {}; INSTRUMENTS.forEach(i => { hay[i.id] = (i.name + ' ' + i.full + ' ' + i.short + ' ' + i.purpose + ' ' + catName(i.cat)).toLowerCase(); });
  function apply() {
    const words = state.q.toLowerCase().split(/\s+/).filter(Boolean); let shown = 0;
    lib.querySelectorAll('.cat').forEach(sec => {
      let n = 0;
      sec.querySelectorAll('.icard').forEach(a => {
        const ok = (state.cat === 'all' || sec.dataset.cat === state.cat) && words.every(w => hay[a.dataset.id].includes(w));
        a.style.display = ok ? '' : 'none'; if (ok) n++;
      });
      sec.style.display = n ? '' : 'none'; shown += n;
    });
    count.textContent = shown + (shown === 1 ? ' instrument' : ' instruments') + ' shown';
    empty.style.display = shown ? 'none' : 'block';
  }
  q.addEventListener('input', () => { state.q = q.value; apply(); });
  filters.addEventListener('click', ev => {
    const b = ev.target.closest('button'); if (!b) return; state.cat = b.dataset.cat;
    filters.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); apply();
  });
  $('#reset').addEventListener('click', () => { q.value = ''; state.q = ''; state.cat = 'all'; filters.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.cat === 'all')); apply(); });
  apply();

  /* ---------- thumbnails from the existing 3D models ---------- */
  function thumbnails() {
    if (!window.THREE || typeof REG === 'undefined') return;
    let r; try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (err) { return; }
    r.setSize(480, 340); r.setPixelRatio(1);
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 480 / 340, .1, 100);
    const hemi = new THREE.HemisphereLight(0xffffff, 0x9fb4c6, 1.0); scene.add(hemi);
    try { if (typeof makeStudioEnv === 'function') { scene.environment = makeStudioEnv(r); hemi.intensity = .6; } } catch (err) { /* reflections are optional */ }
    const sun = new THREE.DirectionalLight(0xffffff, .9); sun.position.set(7, 12, 8); scene.add(sun);
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(9, 48), new THREE.MeshBasicMaterial({ color: 0x101E30, transparent: true, opacity: .08 })); gnd.rotation.x = -Math.PI / 2; gnd.scale.set(1, 1, .6); scene.add(gnd);
    const ids = INSTRUMENTS.filter(i => i.has3D && REG[i.id]).map(i => i.id);
    (function next() {
      const id = ids.shift(); if (!id) { r.dispose(); return; }
      try {
        const RG = REG[id]; inst = new THREE.Group(); inst.position.x = RG.x; scene.add(inst); P = [];
        const cur = RG.build(); cur.FX.visible = false; cur.show();
        cam.position.set(...RG.cam); cam.lookAt(new THREE.Vector3(...RG.def)); r.render(scene, cam);
        const img = document.querySelector('img[data-thumb="' + id + '"]');
        if (img) { img.src = r.domElement.toDataURL('image/png'); img.classList.add('ready'); const ph = img.parentNode.querySelector('.ph'); if (ph) ph.remove(); }
        scene.remove(inst);
        inst.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
      } catch (err) { console.warn('thumbnail failed for', id, err); }
      setTimeout(next, 30);
    })();
  }
  /* let the page paint first, then draw previews one by one */
  setTimeout(thumbnails, 80);
})();
