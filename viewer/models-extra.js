/* models-extra.js
   Additional 3D instrument models: NMR, PL, TGA, DSC, DTA, BET, VSM, Magnetic Susceptibility.
   Loaded AFTER models.js (it reuses its helpers: part(), box(), cyl(), tor(), glass(), rod(), monitor(), plot(), ...).
   Each builder follows the same contract as the original ones: it creates labelled parts with part(...) and returns
   { FX, run(t), show(), steps }.  Registration at the bottom adds each id to REG (models) and RES (results).
   The models are GENERIC and representative (no manufacturer-specific design); internal arrangements are illustrative. */
(function () {
  'use strict';
  const sig = x => 1 / (1 + Math.exp(-x));
  /* illustrative curves, u runs 0..1 across the x axis; used by both the monitor screens and the Results figures */
  const F = {
    nmr: u => .04 + gs(u, .588, .006, .5) + gs(u, .795, .006, .9) + gs(u, .874, .006, .6),            /* x: 10 -> 0 ppm */
    pl: u => .03 + gs(u, .4, .07, .92) + gs(u, .78, .16, .12),                                         /* x: 400 -> 700 nm */
    tga: u => { const T = 800 * u; return 1 - .04 * sig((T - 110) / 18) - .16 * sig((T - 320) / 28) - .05 * sig((T - 560) / 30); },
    dsc: u => { const T = 50 + 250 * u; return .5 + .05 * sig((T - 90) / 6) - .38 * gs(T, 180, 9, 1); },
    dta: u => { const T = 100 + 800 * u; return .5 - .3 * gs(T, 300, 28, 1) + .3 * gs(T, 600, 22, 1); },
    bet: u => Math.min(1, .3 * (1 - Math.exp(-u / .05)) + .12 * u + .45 * sig((u - .72) / .04)),
    vA: u => { const h = (u - .5) * 2; return .5 + .45 * Math.tanh(3.2 * (h - .18)); },
    vD: u => { const h = (u - .5) * 2; return .5 + .45 * Math.tanh(3.2 * (h + .18)); },
    ms: u => .1 + .8 * u
  };
  const S = {
    nmr: mkScr((x, p) => plot(x, F.nmr, p, '#7be0a6', 'Chemical shift δ (ppm)', 'Intensity')),
    pl: mkScr((x, p) => plot(x, F.pl, p, '#7be0a6', 'Emission wavelength (nm)', 'Intensity')),
    tga: mkScr((x, p) => plot(x, F.tga, p, '#ffb347', 'Temperature (°C)', 'Mass (%)')),
    dsc: mkScr((x, p) => plot(x, F.dsc, p, '#ff7a5c', 'Temperature (°C)', 'Heat flow (endo ↓)')),
    dta: mkScr((x, p) => plot(x, F.dta, p, '#ff7a5c', 'Temperature (°C)', 'ΔT (endo ↓)')),
    bet: mkScr((x, p) => plot(x, F.bet, p, '#7ec8ff', 'Relative pressure P/P₀', 'Gas adsorbed')),
    vsm: mkScr((x, p) => { plot(x, F.vA, p, '#7ec8ff', 'Applied field H', 'Magnetisation M'); plot(x, F.vD, p, '#ffb347', '', ''); }),
    ms: mkScr((x, p) => plot(x, F.ms, p, '#c3a6ff', 'Temperature (K)', '1 / χ'))
  };
  /* cylinder between two points (static piece of a model) */
  const rod = (g, a, b, r, c, m, rr) => { const o = mesh(new THREE.CylinderGeometry(r, r, 1, 10), c, 0, 0, 0, m, rr); sg(o, a, b); g.add(o); return o; };
  const glowMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o === undefined ? .9 : o, depthWrite: false });
  const ball = (r, c) => new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), glowMat(c, .95));

  /* ===================================================================== NMR */
  function buildNMR() {
    const A = {};
    part('base', 'Floor plinth', 'Vibration-damped platform carrying the very heavy magnet.', 'The stray magnetic field around the magnet is hazardous to pacemakers and magnetic objects, so a safety zone is marked.', [0, -.8, 0], false, g =>
      add(g, box(3.8, .4, 3.8, DARK, 0, .2, 0, .2, .6)));
    part('magnet', 'Superconducting magnet', 'A coil of superconducting wire, cooled with liquid helium inside a liquid-nitrogen jacket, creates the very strong, stable field B₀.', 'Common fields are about 7–23 T (300–1000 MHz for ¹H). Cryogens must be refilled regularly.', [0, 1.4, -2.6], true, g => {
      add(g, cyl(1.3, 1.3, 3.6, 0x2d4f7c, 0, 2.4, 0, .4, .45), cyl(1.34, 1.34, .12, 0xaab4be, 0, .66, 0, .7, .3), cyl(1.34, 1.34, .12, 0xaab4be, 0, 4.14, 0, .7, .3),
        cyl(.62, .62, .7, 0x2d4f7c, 0, 4.55, 0, .4, .45), cyl(.66, .66, .1, 0xaab4be, 0, 4.92, 0, .7, .3), cyl(.1, .1, .5, 0x888888, .9, 4.4, .4, .8, .3), cyl(.1, .1, .5, 0x888888, -.9, 4.4, -.4, .8, .3));
      for (let i = 0; i < 5; i++) add(g, tor(.55, .14, COPPER, 0, 1.6 + i * .4, 0, .7, .35));
      g.add(glass(cyl(.36, .36, 4.2, 0x9fb8cf, 0, 2.6, 0, .3, .2), .3));
    });
    part('shim', 'Shim coils', 'Extra coils that correct small field imperfections so the field is uniform across the sample.', 'Adjusted automatically (shimming) for every sample to give sharp lines.', [-2.8, .8, 0], false, g =>
      [2.1, 2.5, 2.9].forEach(y => add(g, tor(.42, .035, 0xd9a441, 0, y, 0, .8, .3))));
    part('probe', 'Probe with RF coil', 'Holds the sample at the centre of the field. Its radio-frequency coil sends the pulses and detects the signal.', 'Probes are tuned to the nucleus (¹H, ¹³C ...); a lock channel follows the deuterium signal of the solvent.', [0, -.2, 2.6], false, g => {
      add(g, cyl(.24, .24, 1.4, 0xb8c0c8, 0, 1.3, 0, .9, .25), box(.9, .5, .9, 0x3a4756, 0, .65, 0, .5, .4), tor(.2, .03, COPPER, 0, 2.5, 0, .8, .3));
      g.add(glass(cyl(.22, .22, .9, 0xdfe8ee, 0, 2.5, 0, .2, .1), .3)); rod(g, V3(0, .65, .4), V3(-2.0, .9, 1.2), .04, 0x111111);
    });
    part('tube', 'Sample tube & spinner', 'Thin glass tube holding the sample dissolved in a deuterated solvent; a turbine spinner holds it in the bore.', 'Standard 5 mm tube, about 0.5–0.6 mL of solution.', [0, 2.2, 1.6], false, g => {
      g.add(glass(cyl(.09, .09, 2.6, 0xdfe8ee, 0, 3.4, 0, .2, .1), .4)); g.add(glass(cyl(.075, .075, .7, 0xbcdcf5, 0, 2.5, 0, 0, .2), .6)); add(g, cyl(.2, .2, .3, TEAL, 0, 4.85, 0, .4, .4));
    });
    part('rf', 'RF transmitter / preamplifier', 'Generates the radio-frequency pulses and amplifies the weak signal from the probe.', 'Signal is a few microvolts before amplification.', [-2.4, .6, 1.6], false, g => {
      add(g, box(1.3, .8, 1.0, 0x2d3a4a, -2.4, .8, 1.2, .4, .5), cyl(.07, .07, .1, 0xcfd6de, -2.0, 1.25, 1.2, .8, .3)); rod(g, V3(-2.4, .8, 1.2), V3(3.0, 1.3, 1.0), .035, 0x111111);
    });
    part('console', 'Console & computer', 'Controls the pulse sequence, digitises the signal, performs the Fourier transform and shows the spectrum.', MON_INFO, [2.4, .5, 1.4], false, g => {
      add(g, box(2.6, 2.4, 1.7, 0x2b3745, 3.9, 1.2, 0, .3, .5), box(2.2, .12, .02, TEAL, 3.9, 1.6, .86, .4, .3)); monitor(g, 3.9, S.nmr.tex, -.5, 1.84);
    });
    const FX = newFX(), lines = [-.2, 0, .2].map(x => { const m = bm(0x66d9ff, .012, .5); sg(m, V3(x, .8, 0), V3(x, 4.5, 0)); FX.add(m); return m; }),
      ring = new THREE.Mesh(new THREE.TorusGeometry(.26, .02, 8, 32), glowMat(0xffd24a)), spins = dotsMk(FX, 8, 0xffd0d0, .14), sigd = dotsMk(FX, 22, 0x7be0a6, .1);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 2.5, 0); FX.add(ring);
    const path = [V3(0, 2.5, 0), V3(0, .7, 0), V3(-2.4, .85, 1.2), V3(3.0, 1.3, 1.0)];
    function run(t) {
      const p = (t * .1) % 1, pulse = (t * 1.6) % 1; ring.scale.setScalar(.6 + pulse * 1.4); ring.material.opacity = 1 - pulse;
      const q = spins.geometry.attributes.position; for (let k = 0; k < 8; k++) { const a = t * 14 + k; q.setXYZ(k, Math.cos(a) * .06, 2.5 + (k - 3.5) * .06, Math.sin(a) * .06); } q.needsUpdate = true;
      along(sigd, path, t, .6); S.nmr.set(p);
    }
    return { FX, run, show: () => S.nmr.set(1), steps: [
      ['magnet', 'Strong static field', 'The superconducting magnet aligns the nuclear spins (blue field lines).'],
      ['shim', 'Shimming', 'Shim coils make the field uniform across the sample, so lines are sharp.'],
      ['tube', 'Sample in the field', 'The solution in the sample tube sits at the field centre; the tube spins to average out small inhomogeneities.'],
      ['probe', 'RF pulse', 'The RF coil sends a pulse (yellow ring) that tips the spins; they then precess and emit a decaying signal (FID).'],
      ['rf', 'Detection and amplification', 'The same coil detects the tiny FID, which is amplified by the preamplifier.'],
      ['console', 'Fourier transform', 'The console converts the FID into a spectrum of chemical shifts.']] };
  }

  /* ===================================================================== PL */
  function buildPL() {
    const A = {}, BY = 1.15, Z0 = -.9;
    part('base', 'Bench & optical tray', 'Stable bench with a sealed optical tray.', '', [0, -1, 0], false, trayPart);
    part('cover', 'Instrument cover', 'Light-tight lid; room light would swamp the weak emission.', '', [0, 4, 0], true, coverPart);
    part('lamp', 'Xenon lamp (excitation source)', 'An arc lamp gives broad light from the UV to the near-infrared; a laser can be used instead.', 'Typically 150–450 W; housed in an ozone-free lamp housing with cooling.', [-2.6, 2.2, 1.5], false, g => {
      add(g, box(1.1, .9, .9, 0x2d3a4a, -3.0, BY, Z0, .4, .5), box(1.0, .06, .8, 0x111111, -3.0, 1.62, Z0)); g.add(glass(mesh(new THREE.SphereGeometry(.28, 24, 16), 0xdff3ff, -2.5, BY, Z0, .2, .1), .6));
    });
    part('exmono', 'Excitation monochromator', 'Selects one excitation wavelength from the lamp light with a diffraction grating and slits.', 'Wavelength is set by rotating the grating; slit width sets the bandwidth.', [-1.7, 2.4, -1.8], false, g => {
      g.add(glass(box(1.1, .7, .9, 0x4a5560, -1.7, BY, Z0, .4, .5), .35)); A.g1 = new THREE.Group(); A.g1.position.set(-1.7, BY, Z0); g.add(A.g1); add(A.g1, box(.06, .4, .4, 0x4a90b0, 0, 0, 0, .9, .2));
    });
    part('cuv', 'Sample cuvette & holder', 'Quartz cuvette with the dilute dispersion. Emission is collected at 90° to the excitation beam.', 'Four clear sides are needed for 90° geometry.', [-.4, 1.8, 0], false, g => {
      add(g, box(.9, .15, .9, 0x59636f, -.4, .88, Z0, .5, .4)); g.add(glass(box(.45, .9, .45, 0xcfe6f5, -.4, 1.4, Z0, .2, .1), .3)); g.add(glass(box(.38, .6, .38, 0x9be68a, -.4, 1.3, Z0, 0, .2), .6));
    });
    part('optics', 'Collection lens & filter', 'Collects the emitted light and a filter removes scattered excitation light.', 'A long-pass filter blocks light at the excitation wavelength.', [-.4, 2.0, 1.2], false, g => {
      const l = glass(cyl(.3, .3, .08, 0xaee6ff, -.4, BY, Z0 + .8, .3, .1), .7); l.rotation.x = Math.PI / 2; g.add(l);
      const f = glass(cyl(.34, .34, .05, 0xd9604c, -.4, BY, Z0 + 1.0, .3, .1), .6); f.rotation.x = Math.PI / 2; g.add(f);
    });
    part('emmono', 'Emission monochromator', 'Scans through the emitted wavelengths one by one.', 'Resolution set by grating and slits.', [-.4, 2.4, 1.4], false, g => {
      g.add(glass(box(.9, .7, 1.1, 0x4a5560, -.4, BY, Z0 + 1.6, .4, .5), .35)); A.g2 = new THREE.Group(); A.g2.position.set(-.4, BY, Z0 + 1.6); g.add(A.g2); add(A.g2, box(.4, .4, .06, 0x4a90b0, 0, 0, 0, .9, .2));
    });
    part('det', 'Detector (photomultiplier)', 'Converts the weak light into an electrical signal.', 'Very sensitive; photon counting is possible.', [-.4, 1.6, 2.4], false, g => {
      const d = cyl(.25, .25, .7, 0x2f7f96, -.4, BY, Z0 + 2.5, .4, .4); d.rotation.x = Math.PI / 2; g.add(d);
    });
    part('mon', 'Computer & spectrum', 'Records emission intensity versus wavelength.', MON_INFO, [2.4, .8, 2], false, g => monitor(g, 5.2, S.pl.tex, -.5, 0));
    const FX = newFX(), b = [0, 1, 2, 3].map(() => bm(0x7a5cff, .03)), gl = ball(.16, 0x39ff7a), d1 = dotsMk(FX, 18, 0xb6a6ff, .09), d2 = dotsMk(FX, 18, 0x39ff7a, .09); FX.add(...b, gl);
    b[0].material.color.setHex(0xfff0c0); b[2].material.color.setHex(0x39ff7a); b[3].material.color.setHex(0x39ff7a);
    const L = V3(-2.4, BY, Z0), E = V3(-1.7, BY, Z0), C = V3(-.4, BY, Z0), M2 = V3(-.4, BY, Z0 + 1.2), M3 = V3(-.4, BY, Z0 + 1.9), Dd = V3(-.4, BY, Z0 + 2.3); gl.position.copy(C);
    function run(t) {
      const p = (t * .1) % 1, I = F.pl(p); A.g1.rotation.y = .3 * Math.sin(t); A.g2.rotation.y = -.6 + p;
      sg(b[0], L, E); sg(b[1], E, C); sg(b[2], C, M2); sg(b[3], M3, Dd); b[2].material.opacity = .15 + .8 * I; b[3].material.opacity = .15 + .8 * I; gl.scale.setScalar(.6 + I * 1.2); gl.material.opacity = .3 + .6 * I;
      along(d1, [L, E, C], t, .7); along(d2, [C, M2, M3, Dd], t, .5); S.pl.set(p);
    }
    return { FX, run, show: () => S.pl.set(1), steps: [
      ['lamp', 'Excitation source', 'The xenon lamp (or a laser) provides broad-band light.'],
      ['exmono', 'Excitation monochromator', 'Selects one wavelength that the sample absorbs.'],
      ['cuv', 'Sample', 'Excited electrons relax and the sample emits light at longer wavelengths (green glow).'],
      ['optics', 'Collection and filtering', 'A lens collects the emission at 90° and a filter removes scattered excitation light.'],
      ['emmono', 'Emission monochromator', 'Scans through the emission wavelengths one at a time.'],
      ['det', 'Detector', 'The photomultiplier measures the intensity at each wavelength.'],
      ['mon', 'Emission spectrum', 'Intensity versus wavelength: peak position, width and intensity are the results.']] };
  }

  /* ===================================================================== TGA */
  function buildTGA() {
    const A = {};
    part('base', 'Bench', 'Stable bench; the balance is sensitive to vibration and draughts.', '', [0, -1, 0], false, g => benchTop(g, 9, 0));
    part('balance', 'Microbalance assembly', 'A very sensitive balance weighs the sample continuously while it is heated.', 'Microgram resolution; typical sample 5–20 mg. The balance chamber is purged with gas and kept at constant temperature.', [0, -.3, 2.6], true, g => {
      add(g, box(2.6, 1.2, 2.2, 0xdfe4e9, 0, 1.16, 0, .3, .4), box(.9, .3, .02, 0x0b3b40, .6, 1.3, 1.11, .2, .5), box(2.2, .05, .02, TEAL, 0, 1.0, 1.11, .4, .3), box(1.6, .06, .1, 0x777777, 0, 1.5, 0, .8, .3));
    });
    part('furnace', 'Furnace', 'Heats the sample at a programmed rate in a defined gas atmosphere.', 'Often up to 1000 °C or more; heating rates of a few to tens of degrees per minute.', [0, 2.2, 0], true, g => {
      add(g, cyl(.95, .95, 2.2, 0xd0d5da, 0, 2.9, 0, .7, .3), cyl(1.0, 1.0, .12, 0x9aa5b1, 0, 4.06, 0, .8, .3)); for (let i = 0; i < 7; i++) add(g, tor(.75, .04, COPPER, 0, 2.1 + i * .28, 0, .7, .35));
    });
    part('pan', 'Sample pan on balance arm', 'A small crucible holds the sample and hangs in the hot zone on the balance arm.', 'Platinum or alumina pans withstand high temperature without reacting.', [2.2, 1.0, 0], false, g => {
      A.pan = new THREE.Group(); g.add(A.pan); add(A.pan, cyl(.04, .04, 1.7, 0xb8c0c8, 0, 2.62, 0, .9, .25), cyl(.2, .2, .04, 0xe6e6e6, 0, 3.5, 0, .95, .2), cyl(.16, .14, .14, 0xf2f2f2, 0, 3.58, 0, .2, .6));
      A.sam = mesh(new THREE.SphereGeometry(.09, 14, 10), 0x8a6a3a, 0, 3.67, 0, .1, .8); A.pan.add(A.sam);
    });
    part('tc', 'Thermocouple', 'Measures the temperature next to the sample.', 'Placed close to the pan for accurate sample temperature.', [-1.8, 1.6, 1.2], false, g => { rod(g, V3(.35, 1.77, 0), V3(.35, 3.4, 0), .025, 0xc9c9c9, .8, .3); g.add(ball(.05, 0xd9a441)); g.children[g.children.length - 1].position.set(.35, 3.45, 0); });
    part('gas', 'Purge gas system', 'Supplies nitrogen (inert) or air (oxidising) and carries gases away.', 'Flow of tens of mL/min; choice of gas changes the decomposition behaviour.', [-2.4, .6, 1.0], false, g => {
      add(g, box(1.1, .9, .8, 0x3d4a58, -2.5, 1.0, .6, .3, .5), cyl(.3, .3, 1.6, 0x5a7a9a, -3.5, 1.36, -.6, .5, .4)); rod(g, V3(-2.5, 1.0, .6), V3(-1.3, 1.9, .3), .03, 0x88c8ff); rod(g, V3(-1.3, 1.9, .3), V3(-.3, 1.9, 0), .03, 0x88c8ff);
      rod(g, V3(0, 4.1, 0), V3(1.6, 4.5, 0), .03, 0x88c8ff);
    });
    part('mon', 'Computer & TGA curve', 'Records mass and temperature and plots mass versus temperature.', MON_INFO, [2.4, .8, 1.8], false, g => monitor(g, 3.9, S.tga.tex, -.45, 0));
    const FX = newFX(), glowM = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 1.9, 24, 1, true), glowMat(0xff7a2a, .1)), dg = dotsMk(FX, 22, 0x88c8ff, .1); glowM.position.y = 2.9; glowM.material.side = THREE.DoubleSide; FX.add(glowM);
    const gp = [V3(-2.5, 1.0, .6), V3(-1.3, 1.9, .3), V3(-.3, 1.9, 0), V3(0, 3.5, 0), V3(0, 4.3, 0), V3(1.6, 4.5, 0)];
    function run(t) {
      const p = (t * .08) % 1, m = F.tga(p); glowM.material.opacity = .08 + .35 * p; A.sam.scale.setScalar(Math.max(.35, .4 + .6 * (m - .7) / .3));
      along(dg, gp, t, .6); S.tga.set(p);
    }
    return { FX, run, show: () => S.tga.set(1), steps: [
      ['balance', 'Microbalance', 'The balance weighs the sample every moment during the run.'],
      ['pan', 'Sample pan', 'A few milligrams of sample sit in a crucible in the centre of the furnace.'],
      ['furnace', 'Furnace', 'The furnace heats the sample at a constant rate (orange glow strengthens).'],
      ['tc', 'Thermocouple', 'Measures the temperature next to the sample.'],
      ['gas', 'Purge gas', 'Gas flows through the furnace (blue dots) and carries away released products.'],
      ['mon', 'Mass curve', 'As moisture, organic coating and other components leave, the sample (and the curve) loses mass in steps.']] };
  }

  /* ===================================================================== DSC */
  function buildDSC() {
    const A = {};
    part('base', 'Bench', 'Stable bench next to a gas supply.', '', [0, -1, 0], false, g => benchTop(g, 10, .5));
    part('housing', 'Instrument housing', 'Holds the measuring cell, electronics and the display.', '', [0, -.4, 2.6], false, g => add(g, box(3.0, 1.4, 2.4, 0xdfe4e9, 0, 1.26, 0, .3, .4), box(1.0, .3, .02, 0x0b3b40, .7, 1.55, 1.21, .2, .5), box(2.4, .05, .02, TEAL, 0, 1.0, 1.21, .4, .3)));
    part('cell', 'Furnace cell', 'Silver or aluminium block that heats (and cools) the sample and reference positions in the same way.', 'Symmetric design: both positions follow the same temperature program.', [0, 1.0, 0], false, g => add(g, cyl(.95, .95, .35, 0xb8c0c8, 0, 2.14, 0, .9, .25)));
    part('sensors', 'Temperature / heat-flow sensors', 'Thermoelectric sensors under each position measure the temperature difference between sample and reference.', 'The difference is converted into heat flow.', [0, 2.0, 1.4], false, g => [-.4, .4].forEach(x => add(g, cyl(.24, .24, .04, 0xd9a441, x, 2.33, 0, .9, .25))));
    part('pans', 'Sample and reference pans', 'A sealed pan holds the sample (a few mg); an identical empty pan is the reference.', 'Aluminium pans for most work; other materials for high temperature.', [0, 3.2, 1.8], false, g => {
      add(g, cyl(.17, .17, .1, 0xe6e6e6, -.4, 2.4, 0, .95, .2), cyl(.17, .17, .1, 0xe6e6e6, .4, 2.4, 0, .95, .2), mesh(new THREE.SphereGeometry(.08, 14, 10), 0x8a6a3a, -.4, 2.5, 0, .1, .8));
    });
    part('lid', 'Furnace lid', 'Closes the cell and keeps the atmosphere under control.', 'Opened to load pans.', [0, 3.0, 0], false, g => add(g, cyl(1.05, 1.05, .3, 0xdfe4e9, 0, 2.72, 0, .3, .4), mesh(new THREE.SphereGeometry(.12, 16, 12), 0x333333, 0, 2.95, 0, .3, .5)));
    part('gas', 'Purge gas supply', 'Flushes the cell with dry, inert gas (usually nitrogen).', 'Constant flow prevents oxidation and condensation.', [-2.4, .6, 1.0], false, g => { add(g, box(.7, .6, .6, 0x3d4a58, -2.3, .86, .2, .3, .5)); rod(g, V3(-2.3, .9, .2), V3(-1.3, 1.5, .5), .03, 0x88c8ff); rod(g, V3(-1.3, 1.5, .5), V3(-.9, 2.2, .3), .03, 0x88c8ff); });
    part('cooler', 'Cooling system', 'Removes heat quickly for controlled cooling and sub-ambient measurements.', 'Refrigerated cooler or liquid-nitrogen accessory.', [2.6, .6, -1.0], false, g => {
      add(g, box(1.4, 1.1, 1.0, 0x3d4a58, 2.7, 1.11, -.3, .3, .5)); for (let i = 0; i < 6; i++) add(g, box(1.2, .04, .9, 0x8a95a1, 2.7, .75 + i * .12, -.3, .7, .3)); rod(g, V3(2.0, 1.2, -.3), V3(.9, 2.2, -.2), .035, 0x88c8ff);
    });
    part('mon', 'Computer & DSC curve', 'Controls the temperature program and plots heat flow versus temperature.', MON_INFO, [2.4, .8, 2], false, g => monitor(g, 4.3, S.dsc.tex, -.45, 0));
    const FX = newFX(), ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .03, 8, 40), glowMat(0xff7a2a, .2)), sGl = ball(.12, 0xffd24a), rGl = ball(.12, 0xffd24a), hd = dotsMk(FX, 22, 0xff9a3a, .1);
    ring.rotation.x = Math.PI / 2; ring.position.y = 2.33; sGl.position.set(-.4, 2.52, 0); rGl.position.set(.4, 2.52, 0); FX.add(ring, sGl, rGl);
    const gp = [V3(-2.3, 1.2, .2), V3(-1.3, 1.5, .5), V3(-.9, 2.2, .3), V3(0, 2.5, 0), V3(0, 3.0, 0)];
    function run(t) {
      const p = (t * .08) % 1, T = 50 + 250 * p, melt = gs(T, 180, 9, 1); ring.material.opacity = .15 + .5 * p; rGl.scale.setScalar(.7 + .3 * p); sGl.scale.setScalar(.6 + .5 * melt + .3 * p);
      const q = hd.geometry.attributes.position; for (let k = 0; k < 22; k++) { const side = k % 2 ? .4 : -.4, u = ((k / 22 + t * .6) % 1); q.setXYZ(k, side + Math.sin(k * 3) * .12, 2.35 + u * .3, Math.cos(k * 2) * .12); } q.needsUpdate = true;
      S.dsc.set(p); along(A.gd || (A.gd = dotsMk(FX, 16, 0x88c8ff, .09)), gp, t, .6);
    }
    return { FX, run, show: () => S.dsc.set(1), steps: [
      ['pans', 'Sample and reference', 'A sealed sample pan and an empty reference pan sit on matched sensors.'],
      ['cell', 'Furnace cell', 'The cell heats both positions at the same programmed rate (orange ring).'],
      ['sensors', 'Heat-flow sensors', 'Sensors measure the temperature difference, which is the difference in heat flow.'],
      ['gas', 'Purge gas', 'Dry nitrogen (blue dots) flows through the cell.'],
      ['cooler', 'Cooling', 'The cooler allows controlled cooling and sub-ambient scans.'],
      ['mon', 'Heat-flow curve', 'During melting the sample absorbs extra heat (pan glow, dip in the curve); steps and peaks mark transitions.']] };
  }

  /* ===================================================================== DTA */
  function buildDTA() {
    const A = {};
    part('base', 'Bench', 'Stable bench.', '', [0, -1, 0], false, g => benchTop(g, 9, 0));
    part('unit', 'Control electronics unit', 'Contains the temperature controller, amplifiers and data interface.', '', [0, -.3, 2.6], false, g => add(g, box(2.6, 1.2, 2.2, 0xdfe4e9, 0, 1.16, 0, .3, .4), box(.9, .3, .02, 0x0b3b40, -.6, 1.3, 1.11, .2, .5), box(2.2, .05, .02, TEAL, 0, 1.0, 1.11, .4, .3)));
    part('furnace', 'Furnace', 'Heats sample and reference together at a constant rate.', 'Can reach high temperatures (often well above 1000 °C).', [0, 2.2, 0], true, g => {
      add(g, cyl(.9, .9, 2.0, 0xd0d5da, 0, 2.8, 0, .7, .3), cyl(.95, .95, .12, 0x9aa5b1, 0, 3.86, 0, .8, .3)); for (let i = 0; i < 6; i++) add(g, tor(.7, .04, COPPER, 0, 2.1 + i * .3, 0, .7, .35));
    });
    part('holder', 'Twin crucible holder', 'A ceramic support carries two crucibles side by side: one with the sample, one with an inert reference such as alumina.', 'Both sit in the same thermal environment so only differences show up.', [2.2, 1.0, 0], false, g => {
      A.sam = mesh(new THREE.SphereGeometry(.09, 14, 10), 0x8a6a3a, -.25, 3.43, 0, .1, .8); A.ref = mesh(new THREE.SphereGeometry(.09, 14, 10), 0xf2f2f2, .25, 3.43, 0, .1, .8);
      add(g, cyl(.07, .07, 1.6, 0xf2efe6, -.25, 2.57, 0, .1, .7), cyl(.07, .07, 1.6, 0xf2efe6, .25, 2.57, 0, .1, .7), cyl(.16, .14, .14, 0xf2f2f2, -.25, 3.35, 0, .2, .6), cyl(.16, .14, .14, 0xf2f2f2, .25, 3.35, 0, .2, .6), A.sam, A.ref);
    });
    part('tc', 'Differential thermocouples', 'Junctions under each crucible measure the small temperature difference ΔT between sample and reference.', 'ΔT is typically a fraction of a degree to a few degrees.', [-2.0, 1.4, 1.2], false, g => {
      [-.25, .25].forEach(x => { g.add(ball(.05, 0xd9a441)); g.children[g.children.length - 1].position.set(x, 3.25, 0); rod(g, V3(x, 3.25, 0), V3(x * .4, 1.77, 0), .02, 0xc9c9c9, .8, .3); });
    });
    part('gas', 'Gas control', 'Sets the atmosphere (inert or oxidising) in the furnace.', 'Choice of gas affects oxidation and decomposition events.', [2.4, .6, 1.0], false, g => { add(g, box(1.0, .8, .8, 0x3d4a58, 3.0, 1.0, .6, .3, .5)); rod(g, V3(3.0, 1.0, .6), V3(1.3, 1.9, .3), .03, 0x88c8ff); rod(g, V3(1.3, 1.9, .3), V3(.3, 1.9, 0), .03, 0x88c8ff); });
    part('mon', 'Computer & DTA curve', 'Plots ΔT against temperature.', MON_INFO, [-2.4, .8, 1.8], false, g => monitor(g, -3.6, S.dta.tex, .45, 0));
    const FX = newFX(), glowM = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, 1.8, 24, 1, true), glowMat(0xff7a2a, .1)), dg = dotsMk(FX, 18, 0x88c8ff, .1); glowM.position.y = 2.8; glowM.material.side = THREE.DoubleSide; FX.add(glowM);
    const gp = [V3(3.0, 1.0, .6), V3(1.3, 1.9, .3), V3(.3, 1.9, 0), V3(0, 3.2, 0), V3(0, 3.9, 0)];
    function run(t) {
      const p = (t * .08) % 1, d = F.dta(p) - .5; glowM.material.opacity = .08 + .35 * p; A.sam.scale.setScalar(1 + d * 2.2); A.sam.material.color.setHSL(d > 0 ? .08 : .58, .8, .45 + Math.abs(d) * .5); along(dg, gp, t, .6); S.dta.set(p);
    }
    return { FX, run, show: () => S.dta.set(1), steps: [
      ['holder', 'Sample and reference', 'Two crucibles sit side by side: the sample and an inert reference.'],
      ['furnace', 'Furnace', 'Both are heated at the same rate (orange glow).'],
      ['tc', 'Differential thermocouples', 'They measure the small difference ΔT between sample and reference.'],
      ['gas', 'Atmosphere', 'Gas flow (blue dots) controls the atmosphere.'],
      ['unit', 'Electronics', 'The unit controls the temperature program and amplifies ΔT.'],
      ['mon', 'DTA curve', 'The sample bead cools during an endothermic event (dip) and warms during an exothermic event (peak).']] };
  }

  /* ===================================================================== BET */
  function buildBET() {
    const A = {};
    part('base', 'Bench', 'Stable bench with room for gas cylinders and a vacuum pump.', '', [0, -1, 0], false, g => benchTop(g, 11, .5));
    part('body', 'Analysis unit', 'Houses the gas manifold valves, pressure transducers and electronics.', 'Precisely calibrated volumes are used to calculate adsorbed gas.', [0, -.4, 2.6], false, g => add(g, box(5.0, 1.6, 2.2, 0xdfe4e9, 0, 1.36, 0, .3, .4), box(1.2, .3, .02, 0x0b3b40, 1.6, 1.7, 1.11, .2, .5), box(4.4, .05, .02, TEAL, 0, 1.0, 1.11, .4, .3)));
    part('degas', 'Degassing station', 'Heats the sample under vacuum or flowing gas to remove water and other adsorbed species before analysis.', 'Temperature chosen so the sample is not damaged.', [-2.2, 1.6, 0], false, g => [-1.9, -1.45].forEach(x => {
      add(g, cyl(.22, .22, .6, 0x3a3a3a, x, 2.46, 0, .3, .6), tor(.23, .02, 0xff7a2a, x, 2.3, 0, .6, .4)); g.add(glass(cyl(.07, .07, 1.0, 0xdfe8ee, x, 2.75, 0, .2, .1), .4)); g.add(glass(mesh(new THREE.SphereGeometry(.14, 16, 12), 0xdfe8ee, x, 2.3, 0, .2, .1), .4));
    }));
    part('tubes', 'Sample tubes (analysis ports)', 'Glass tubes with the weighed, degassed sample, connected to the analysis ports.', 'Glass filler rods reduce the free volume.', [.4, 2.2, 1.6], false, g => {
      [.15, .65].forEach(x => { g.add(glass(cyl(.07, .07, 1.3, 0xdfe8ee, x, 3.05, 0, .2, .1), .45)); g.add(glass(mesh(new THREE.SphereGeometry(.15, 16, 12), 0xdfe8ee, x, 2.4, 0, .2, .1), .45)); add(g, mesh(new THREE.SphereGeometry(.07, 12, 8), 0xd9d1bf, x, 2.38, 0, 0, .9)); });
    });
    part('dewar', 'Liquid-nitrogen Dewar', 'Holds liquid nitrogen that keeps the sample at 77 K, where nitrogen adsorbs on surfaces.', 'Must stay filled and at constant level during the measurement.', [2.0, .6, -1.6], true, g => {
      add(g, cyl(.65, .65, 1.0, 0xcfd6de, .4, 2.66, 0, .9, .3)); g.add(glass(cyl(.55, .55, .7, 0x8fe3ff, .4, 2.55, 0, 0, .2), .35));
    });
    part('manifold', 'Gas manifold & pressure sensors', 'Valves dose precise amounts of gas; pressure transducers measure the pressure change caused by adsorption.', 'The amount adsorbed is calculated from the pressure drop and known volumes.', [0, 1.4, 2.4], false, g => {
      rod(g, V3(-2.2, 1.9, 1.2), V3(2.2, 1.9, 1.2), .05, 0xcfd6de, .9, .25); [-1.6, -.4, .8, 1.8].forEach(x => { add(g, box(.18, .22, .18, 0x333333, x, 1.9, 1.2, .5, .5)); add(g, cyl(.1, .1, .3, 0x2f7f96, x, 2.1, 1.2, .5, .4)); });
    });
    part('gas', 'Gas supply (N₂, He)', 'Cylinders of analysis gas (nitrogen) and helium (to measure free space).', 'High-purity gases are needed.', [2.4, 1.2, -1.4], false, g => { add(g, cyl(.28, .28, 1.8, 0x5a7a9a, 3.2, 1.46, -1.0, .5, .4), cyl(.28, .28, 1.8, 0x9a5a5a, 3.7, 1.46, -1.0, .5, .4)); rod(g, V3(3.2, 2.4, -1.0), V3(3.2, 1.9, 1.2), .03, 0x88c8ff); });
    part('pump', 'Vacuum pump', 'Evacuates the sample tubes and manifold.', 'Oil-free pumps avoid contaminating the sample.', [-2.6, .4, 1.2], false, g => add(g, box(1.4, .9, 1.1, 0x3d4a58, -3.7, 1.0, .4, .3, .5), cyl(.25, .25, .15, 0x2b6cb0, -3.7, 1.52, .4)));
    part('mon', 'Computer & isotherm', 'Controls dosing and plots the adsorption isotherm.', MON_INFO, [2.4, .8, 2], false, g => monitor(g, 4.6, S.bet.tex, -.45, 0));
    const FX = newFX(), gl = ball(.14, 0x8fe3ff), gd = dotsMk(FX, 22, 0x88c8ff, .1), vd = dotsMk(FX, 14, 0xc8f2ff, .12); gl.position.set(.15, 2.42, 0); FX.add(gl);
    const gp = [V3(3.2, 2.4, -1.0), V3(3.2, 1.9, 1.2), V3(.15, 1.9, 1.2), V3(.15, 2.3, .6), V3(.15, 2.9, 0)];
    function run(t) {
      const p = (t * .08) % 1, ad = F.bet(p); gl.scale.setScalar(.5 + ad * 1.4); gl.material.opacity = .3 + .6 * ad; along(gd, gp, t, .5); along(vd, [V3(.4, 3.1, 0), V3(.4, 3.8, 0)], t, .3); S.bet.set(p);
    }
    return { FX, run, show: () => S.bet.set(1), steps: [
      ['degas', 'Degassing', 'The sample is heated under vacuum to clean its surface.'],
      ['tubes', 'Sample tubes', 'The weighed, degassed sample is attached to an analysis port.'],
      ['dewar', 'Liquid nitrogen', 'The tube is cooled to 77 K in the Dewar (cyan), where nitrogen sticks to surfaces.'],
      ['gas', 'Gas supply', 'Nitrogen (and helium for the free-space measurement) comes from the cylinders.'],
      ['manifold', 'Dosing and pressure', 'The manifold doses gas in steps; the pressure drop after each dose gives the amount adsorbed.'],
      ['mon', 'Isotherm', 'Adsorbed amount versus relative pressure gives the BET surface area and, with a suitable model, pore information.']] };
  }

  /* ===================================================================== VSM */
  function buildVSM() {
    const A = {};
    part('base', 'Bench', 'Sturdy bench carrying the electromagnet and electronics.', '', [0, -1, 0], false, g => benchTop(g, 12, 1.2));
    part('magnet', 'Electromagnet (yoke and coils)', 'Copper coils on an iron yoke produce the uniform magnetic field that magnetises the sample.', 'Field typically up to about 1–2 T; water or air cooling removes the heat.', [0, -.2, -2.6], false, g => {
      add(g, box(6.0, .74, 1.8, 0x2b3745, 0, .93, -.1, .3, .5), box(6.2, 2.6, .45, 0x59636f, 0, 2.6, -.95, .5, .4), box(.5, 2.6, 1.4, 0x59636f, -2.95, 2.6, -.2, .5, .4), box(.5, 2.6, 1.4, 0x59636f, 2.95, 2.6, -.2, .5, .4));
      [-1.55, 1.55].forEach(x => { const c = cyl(.9, .9, 1.3, 0x8a4a22, x, 2.6, 0, .6, .5); c.rotation.z = Math.PI / 2; g.add(c); });
    });
    part('poles', 'Pole pieces', 'Iron cylinders that concentrate the field into the narrow gap where the sample sits.', 'Gap of a few centimetres; field uniformity matters more than strength.', [0, 1.2, -1.4], false, g => [-1, 1].forEach(s => {
      const p = cyl(.6, .6, 2.3, 0x7e8a96, s * 1.55, 2.6, 0, .9, .25); p.rotation.z = Math.PI / 2; const f = cyl(.5, .5, .05, 0xcfd6de, s * .42, 2.6, 0, .9, .2); f.rotation.z = Math.PI / 2; add(g, p, f);
    }));
    part('pickup', 'Pickup (detection) coils', 'Small coils on the pole faces. The moving magnetic moment of the sample induces a voltage in them.', 'Induced voltage is proportional to the sample’s magnetic moment (Faraday’s law).', [0, 2.6, 2.2], false, g => [-.33, .33].forEach(x => add(g, box(.1, .7, .7, COPPER, x, 2.6, 0, .7, .4))));
    part('vib', 'Vibrator & sample rod', 'A transducer vibrates the rod and sample at a fixed frequency perpendicular to the field.', 'Frequency of tens of hertz; amplitude of about a millimetre.', [0, 2.0, 1.0], false, g => {
      add(g, cyl(.5, .5, .8, 0x2f7f96, 0, 4.45, 0, .4, .4), box(.5, .3, 1.0, 0x59636f, 0, 4.45, -.55, .5, .4)); A.v1 = new THREE.Group(); g.add(A.v1); add(A.v1, cyl(.04, .04, 1.6, 0xdddddd, 0, 3.4, 0, .9, .25));
    });
    part('sample', 'Sample holder & sample', 'A small cup holds the powder (or film) at the centre of the gap.', 'Mass must be known accurately so the result can be given per gram.', [-1.6, 1.6, 1.6], false, g => { A.v2 = new THREE.Group(); g.add(A.v2); add(A.v2, cyl(.12, .12, .2, 0xeeeeee, 0, 2.6, 0, .1, .6), mesh(new THREE.SphereGeometry(.1, 14, 10), 0x6a4a2a, 0, 2.62, 0, .3, .7)); });
    part('hall', 'Hall probe (gaussmeter)', 'Measures the actual magnetic field at the sample position.', 'Needed because the coil current does not exactly give the field.', [-1.4, .4, 2.0], false, g => { add(g, box(.05, .4, .05, 0x333333, -.35, 2.1, .2)); rod(g, V3(-.35, 2.1, .2), V3(-1.0, 1.6, .9), .02, 0x111111); });
    part('elec', 'Power supply & lock-in amplifier', 'The supply sets the coil current; the lock-in amplifier picks out the small signal at the vibration frequency.', 'Lock-in detection gives very high sensitivity.', [2.4, .8, 1.6], false, g => add(g, box(1.7, 1.7, 1.4, 0x3d4a58, 4.4, 1.41, 0, .3, .5), box(1.7, .45, 1.2, 0x59636f, 4.4, 2.5, 0, .3, .5), box(1.2, .25, .02, 0x0b3b40, 4.4, 1.7, .71)));
    part('mon', 'Computer & M–H loop', 'Controls the field sweep and plots magnetisation against field.', MON_INFO, [2.4, .8, 2.2], false, g => monitor(g, 6.3, S.vsm.tex, -.5, 0));
    const FX = newFX(), fl = [-.25, 0, .25].flatMap(y => [-.2, .2].map(z => { const m = bm(0x66d9ff, .012, .6); sg(m, V3(-.4, 2.6 + y, z), V3(.4, 2.6 + y, z)); FX.add(m); return m; })), gl = [ball(.08, 0xffd24a), ball(.08, 0xffd24a)];
    gl[0].position.set(-.33, 2.6, .4); gl[1].position.set(.33, 2.6, .4); FX.add(...gl);
    function run(t) {
      const p = (t * .08) % 1, H = Math.sin(p * Math.PI * 2), z = Math.sin(t * 40) * .04, Mg = Math.abs(H > 0 ? F.vA(.5 + H / 2) - .5 : F.vD(.5 + H / 2) - .5);
      A.v1.position.z = z; A.v2.position.z = z; fl.forEach(m => { m.material.opacity = .15 + .75 * Math.abs(H); m.material.color.setHex(H >= 0 ? 0x66d9ff : 0xff9a5a); }); gl.forEach(m => m.scale.setScalar(.5 + 3 * Mg * Math.abs(Math.sin(t * 40))));
      S.vsm.set(p);
    }
    return { FX, run, show: () => S.vsm.set(1), steps: [
      ['magnet', 'Applied field', 'The electromagnet creates a field that is swept from positive to negative and back.'],
      ['poles', 'Pole pieces', 'They concentrate the field into the gap (field lines change colour as the direction reverses).'],
      ['sample', 'Sample', 'The magnetised sample sits at the centre of the gap.'],
      ['vib', 'Vibration', 'The rod vibrates the sample at a fixed frequency.'],
      ['pickup', 'Induced signal', 'The vibrating moment induces a voltage in the pickup coils (yellow glow).'],
      ['hall', 'Field measurement', 'The Hall probe records the true field.'],
      ['elec', 'Lock-in detection', 'The lock-in amplifier extracts the small voltage at the vibration frequency.'],
      ['mon', 'M–H loop', 'Magnetisation versus field gives saturation, remanence and coercivity.']] };
  }

  /* ===================================================================== Magnetic susceptibility */
  function buildMSUS() {
    const A = {};
    part('base', 'Bench', 'Draught-free bench; the measurement is sensitive to vibration.', '', [0, -1, 0], false, g => benchTop(g, 8, 0));
    part('body', 'Instrument body', 'Houses the balance mechanism and electronics.', '', [0, -.4, 2.0], true, g => add(g, box(2.6, 1.0, 1.8, 0xdfe4e9, 0, 1.06, 0, .3, .4), box(.9, .35, .02, 0x0b3b40, 0, 1.25, .91, .2, .5), box(.12, .12, .02, TEAL, .6, 1.0, .91), box(.12, .12, .02, TEAL, .85, 1.0, .91)));
    part('sensor', 'Force sensor (balance)', 'Measures the tiny force (or apparent weight change) caused by the sample in the field.', 'The force is proportional to the sample’s susceptibility.', [0, -.2, -1.8], false, g => add(g, cyl(.25, .25, .5, 0x7e8a96, 0, 1.06, 0, .8, .3), box(1.6, .06, .12, 0x777777, 0, 1.2, 0, .8, .3), box(.3, .3, .3, 0x2f7f96, .7, 1.06, 0, .4, .4)));
    part('magnets', 'Magnet pair', 'Two permanent magnets (or an electromagnet) with opposite poles create a known field across the sample.', 'Field of a fraction of a tesla; red marks one pole and blue the other.', [0, 1.6, 0], false, g => add(g, box(1.4, .2, .8, 0x59636f, 0, 1.65, 0, .5, .4), box(.4, .9, .7, 0xc0392b, -.4, 2.2, 0, .5, .4), box(.4, .9, .7, 0x2b6cb0, .4, 2.2, 0, .5, .4)));
    part('tube', 'Sample tube with powder', 'A glass tube filled uniformly to a fixed height with the powder or solution.', 'Packing and fill height must be reproducible.', [0, 2.2, 1.6], false, g => {
      g.add(glass(cyl(.1, .1, 1.3, 0xdfe8ee, 0, 2.2, 0, .2, .1), .4)); add(g, cyl(.07, .07, .7, 0xe8e0cc, 0, 2.0, 0, 0, .9), cyl(.16, .16, .1, 0x8a95a1, 0, 1.62, 0, .8, .3), cyl(.13, .13, .12, 0x333333, 0, 2.9, 0, .3, .5));
    });
    part('display', 'Readout electronics', 'Converts the sensor signal into a susceptibility value.', 'Calibrated against a standard of known susceptibility.', [2.0, .6, 1.6], false, g => add(g, box(1.0, .5, .8, 0x3d4a58, 2.2, .86, .6, .3, .5), box(.7, .2, .02, 0x0b3b40, 2.2, .9, 1.01, .2, .5)));
    part('mon', 'Computer & data', 'Records readings; with a variable-temperature option, susceptibility is plotted against temperature.', MON_INFO, [2.4, .8, 1.8], false, g => monitor(g, 3.4, S.ms.tex, -.5, 0));
    const FX = newFX(), lines = [1.95, 2.2, 2.45].map(y => { const m = bm(0x66d9ff, .012, .6); sg(m, V3(-.2, y, 0), V3(.2, y, 0)); FX.add(m); return m; }), fa = bm(0xff7a2a, .03), fh = ball(.07, 0xff7a2a); FX.add(fa, fh);
    function run(t) {
      const p = (t * .08) % 1, L = .12 + .5 * p; lines.forEach(m => m.material.opacity = .3 + .5 * Math.abs(Math.sin(t * 2)));
      sg(fa, V3(0, 1.7, 0), V3(0, 1.7 - L, 0)); fh.position.set(0, 1.7 - L, 0); S.ms.set(p);
    }
    return { FX, run, show: () => S.ms.set(1), steps: [
      ['tube', 'Sample tube', 'The tube is filled to a fixed height with the sample.'],
      ['magnets', 'Magnetic field', 'The sample sits between two opposite magnet poles (field lines in blue).'],
      ['sensor', 'Force measurement', 'A paramagnetic sample is drawn into the field; the force (orange arrow) is measured by the balance.'],
      ['display', 'Electronics', 'The signal is converted into susceptibility, corrected with a calibration standard.'],
      ['mon', 'Susceptibility data', '1/χ versus temperature: a straight line indicates Curie–Weiss behaviour, and its slope gives the effective moment.']] };
  }

  /* ===================================================================== registration */
  const ABOUT = id => (INSTRUMENTS.find(i => i.id === id) || {}).about || [];
  const RESD = id => (INSTRUMENTS.find(i => i.id === id) || {}).res || { what: '', items: [] };
  const reg = (id, n, full, build, x, def, cam) => { REG[id] = { n, full, build, x, def, cam, about: ABOUT(id) }; };
  reg('nmr', 'NMR', 'Nuclear Magnetic Resonance Spectrometer', buildNMR, 0, [.6, 2.4, 0], [10, 6, 12]);
  reg('pl', 'PL', 'Photoluminescence Spectrometer', buildPL, 0, [1, 1.6, 0], [8, 6, 10]);
  reg('tga', 'TGA', 'Thermogravimetric Analyzer', buildTGA, 0, [0, 2.4, 0], [8, 5.5, 10]);
  reg('dsc', 'DSC', 'Differential Scanning Calorimeter', buildDSC, 0, [.5, 1.8, 0], [8, 5, 10]);
  reg('dta', 'DTA', 'Differential Thermal Analyzer', buildDTA, 0, [0, 2.2, 0], [8, 5.5, 10]);
  reg('bet', 'BET', 'Gas Adsorption (BET) Surface Area Analyzer', buildBET, 0, [.5, 2.2, 0], [10, 6, 12]);
  reg('vsm', 'VSM', 'Vibrating Sample Magnetometer', buildVSM, -1.2, [1.5, 2.4, 0], [11, 6.5, 11]);
  reg('msus', 'Magnetic Susceptibility', 'Magnetic Susceptibility Measurement', buildMSUS, 0, [.5, 1.9, 0], [6, 4.5, 8]);

  const fig = (id, cap, f, xt, yt, xl, yl, marks, col, f2) => { const d = RESD(id); RES[id] = { what: d.what, cap, items: d.items, fig: { t: 'plot', f, f2, xt, yt, xl, yl, marks, col } }; };
  fig('nmr', 'Illustrative ¹H NMR spectrum of ethyl acetate (a textbook example), not nanoparticle data. Peak areas are in the ratio 2 : 3 : 3.', F.nmr, ['10', '8', '6', '4', '2', '0'], ['0', '', '', '', 'max'], 'Chemical shift δ (ppm)', 'Signal intensity', [[.588, '≈ 4.1 ppm'], [.795, '≈ 2.0 ppm'], [.874, '≈ 1.3 ppm', 12]], '#7be0a6');
  fig('pl', 'Illustrative emission spectrum of a luminescent material with a band-edge peak and a weak broad defect band. Not experimental data.', F.pl, ['400', '450', '500', '550', '600', '650', '700'], ['0', '', '', '', 'max'], 'Emission wavelength (nm)', 'PL intensity (a.u.)', [[.4, 'band-edge emission'], [.78, 'defect band', -4]], '#7be0a6');
  fig('tga', 'Illustrative TGA curve of a nanoparticle powder with an organic coating. Not experimental data.', F.tga, ['0', '200', '400', '600', '800'], ['0', '25', '50', '75', '100'], 'Temperature (°C)', 'Mass (%)', [[.14, 'moisture', 14], [.4, 'organic coating', 18], [.88, 'inorganic residue', -14]], '#ffb347');
  fig('dsc', 'Illustrative DSC curve: a glass transition (step) and a melting endotherm (peak down). Exo/endo direction depends on the instrument convention. Not experimental data.', F.dsc, ['50', '100', '150', '200', '250', '300'], ['endo', '', '', '', 'exo'], 'Temperature (°C)', 'Heat flow', [[.16, 'glass transition', -12], [.52, 'melting', 16]], '#ff7a5c');
  fig('dta', 'Illustrative DTA curve: an endothermic event (dip) followed by an exothermic event (peak). Not experimental data.', F.dta, ['100', '300', '500', '700', '900'], ['endo', '', '', '', 'exo'], 'Temperature (°C)', 'ΔT (sample − reference)', [[.25, 'endothermic event', 16], [.625, 'exothermic event', -12]], '#ff7a5c');
  fig('bet', 'Illustrative type IV adsorption isotherm of a mesoporous material (adsorption branch only). Not experimental data.', F.bet, ['0', '0.2', '0.4', '0.6', '0.8', '1.0'], ['0', '', '', '', 'max'], 'Relative pressure P/P₀', 'Gas adsorbed (cm³/g)', [[.15, 'BET range 0.05–0.30', 14], [.75, 'capillary condensation', 16]], '#7ec8ff');
  fig('vsm', 'Illustrative M–H loop of a ferromagnetic sample: rising branch (blue) and falling branch (orange). Not experimental data.', F.vA, ['−H max', '', '0', '', '+H max'], ['−Ms', '', '0', '', '+Ms'], 'Applied field H', 'Magnetisation M', [[.59, 'coercivity Hc', 16], [.95, 'saturation Ms', 16]], '#7ec8ff', F.vD);
  fig('msus', 'Illustrative 1/χ versus temperature for a paramagnet obeying the Curie–Weiss law. Not experimental data.', F.ms, ['0', '100', '200', '300', '400'], ['0', '', '', '', 'max'], 'Temperature (K)', '1 / χ', [[.75, 'slope = 1 / C', 16]], '#c3a6ff');
})();
