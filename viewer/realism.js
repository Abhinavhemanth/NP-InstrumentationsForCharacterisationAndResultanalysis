/* realism.js: studio reflections (image-based lighting) shared by the viewer, the home hero and the library previews.
   Builds a small procedural "photo studio" (grey room with soft light panels) and turns it into an environment map, so metal,
   glass and painted surfaces reflect something instead of looking flat. No image files are needed.
   If WebGL cannot create it, callers simply continue without reflections. */
function makeStudioEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: 0x6f7d8c, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(16, 10, 0, 18, 0, 0xffffff);      /* overhead softbox */
  panel(10, 14, -18, 6, 4, 0xdfe9f2);     /* left window light */
  panel(10, 14, 18, 6, 8, 0xcfe3ee);      /* right window light */
  panel(14, 8, 0, 5, -18, 0xe8f0f6);      /* back light */
  const tex = pm.fromScene(s, .03).texture; pm.dispose(); return tex;
}
