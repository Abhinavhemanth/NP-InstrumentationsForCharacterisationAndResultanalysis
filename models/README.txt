3D MODELS
=========
The current instrument models are built in code (viewer/models.js, Three.js) so that every part can be
exploded, labelled, highlighted and animated. No .glb files are needed for them.

Instruments marked has3D:false in viewer/instrument-data.js (NMR, PL, TGA, DSC, DTA, BET, VSM,
Magnetic Susceptibility) have no model yet: their viewer page shows a "3D model coming soon" panel and
the educational content only.

To add a model later:
  1. Write a builder in viewer/models.js using part(...) calls (see buildAFM for a short example) and add it to REG.
  2. Set has3D:true for that instrument in viewer/instrument-data.js.
  3. Add its steps / results data in models.js (RES) following the existing entries.
Ready-made .glb files would need a GLTFLoader added to the viewer; place them in this folder if you go that way.
