/* models.js — procedural 3D instrument models (Three.js r128) + illustrative results renderer.
   Extracted unchanged from the original viewer; the model-building functions (buildSEM, buildAFM, ...) are the same code.
   Each builder creates labelled parts with part(); REG maps an instrument id to its builder and camera settings.
   Requires: THREE (global). Does not touch the page DOM except for off-screen canvases used as monitor textures. */
/* ---------- helpers ---------- */
let inst=null;
const M=(c,m=.35,r=.4)=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r,transparent:true});
const mesh=(geo,c,x=0,y=0,z=0,m,r)=>{const o=new THREE.Mesh(geo,M(c,m,r));o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
const cyl=(rt,rb,h,c,x,y,z,m,r)=>mesh(new THREE.CylinderGeometry(rt,rb,h,48),c,x,y,z,m,r);
const box=(w,h,d,c,x,y,z,m,r)=>mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z,m,r);
const tor=(R,t,c,x,y,z,m,r)=>{const o=mesh(new THREE.TorusGeometry(R,t,16,48),c,x,y,z,m,r);o.rotation.x=Math.PI/2;return o};
const SILVER=0xcdd3da,DARK=0x27323f,TEAL=0x1fb5a8,COPPER=0xb87333;

let P=[];
function part(id,name,func,spec,ex,cut,build){
  const g=new THREE.Group();build(g);inst.add(g);
  g.traverse(o=>{if(o.isMesh)o.userData.pid=id});
  const mats=new Set();g.traverse(o=>o.material&&mats.add(o.material));
  P.push({id,name,func,spec,ex:new THREE.Vector3(...ex),cut,g,mats:[...mats],n:P.length+1});
}
const add=(g,...o)=>o.forEach(x=>g.add(x));

/* ---------- monitor image (fake SEM micrograph of nanoparticles) ---------- */
const img=document.createElement('canvas');img.width=256;img.height=192;
const scrC=document.createElement('canvas');scrC.width=256;scrC.height=192;
(function(){const c=img.getContext('2d');let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  c.fillStyle='#4a4a4a';c.fillRect(0,0,256,192);
  for(let i=0;i<70;i++){const x=R()*256,y=R()*192,r=6+R()*14;const gr=c.createRadialGradient(x-r*.3,y-r*.3,1,x,y,r);
    gr.addColorStop(0,'#fff');gr.addColorStop(.7,'#9a9a9a');gr.addColorStop(1,'#333');c.fillStyle=gr;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  const d=c.getImageData(0,0,256,192);for(let i=0;i<d.data.length;i+=4){const n=(R()-.5)*34;d.data[i]+=n;d.data[i+1]+=n;d.data[i+2]+=n}
  c.putImageData(d,0,0)})();
const tex=new THREE.CanvasTexture(scrC);
function drawScreen(rows){const c=scrC.getContext('2d');c.fillStyle='#050808';c.fillRect(0,0,256,192);
  if(rows>0)c.drawImage(img,0,0,256,rows,0,0,256,rows);
  if(rows<192){c.fillStyle='#7fffe9';c.fillRect(0,rows,256,1)}
  c.fillStyle='#fff';c.font='9px sans-serif';c.fillText('10 kV   x20,000   SE',6,186);tex.needsUpdate=true}
drawScreen(192);

function buildSEM(){

part('base','Instrument table / cabinet','Vibration-damped bench that carries the column and holds electronics and cables.','Acoustic and floor-vibration isolation is essential for nm-scale imaging.',[0,-1,0],false,g=>{
  add(g,box(9,.5,4.2,DARK,1.5,.25,0,.2,.6),box(9.1,.06,4.3,0xcfd6de,1.5,.53,0,.1,.3));
  [-2.7,5.7].forEach(x=>[-1.7,1.7].forEach(z=>add(g,cyl(.12,.12,.3,0x111,x,-.1,z))));
});
part('vac','Vacuum system (turbo + rotary pump)','Removes air so electrons are not scattered by gas molecules; keeps the gun clean.','Column about 10⁻⁴ to 10⁻⁶ Pa (up to 10⁻⁸ Pa for field-emission guns).',[-2.4,.2,-1.9],false,g=>{
  add(g,cyl(.55,.55,1.2,0x7e8a96,-2.4,1.15,0,.6,.3),cyl(.42,.42,.12,0x2b6cb0,-2.4,1.8,0),cyl(.15,.15,1.4,SILVER,-1.8,1.5,0,.7,.3));
  g.children[2].rotation.z=Math.PI/2;
});
part('chamber','Specimen chamber','Vacuum vessel around the sample stage with ports for detectors.','Stainless steel or aluminium; typical internal width 150–300 mm.',[0,-.5,0],true,g=>{
  add(g,cyl(1.1,1.1,1.6,SILVER,0,1.4,0,.7,.25),cyl(1.2,1.2,.1,0x9aa5b1,0,2.25,0,.8,.3),cyl(1.2,1.2,.1,0x9aa5b1,0,.6,0,.8,.3));
  const w=cyl(.22,.22,.1,0x0a1a22,1.12,1.5,0);w.rotation.z=Math.PI/2;g.add(w);
});
part('door','Chamber door','Hinged door for loading samples; carries a viewing window and vent control.','Opens only after the chamber is vented with dry nitrogen.',[0,0,2.8],true,g=>{
  const d=box(1.5,1.3,.12,0xe4e8ec,0,1.4,1.17,.5,.3);const h=cyl(.05,.05,.5,0x333,.55,1.4,1.3);
  add(g,d,h);
});
part('stage','Sample stage & specimen','Holds the sample and moves it in X, Y, Z, tilt and rotation.','Motorised 5-axis stage; samples mounted on carbon tape on aluminium stubs.',[-2.8,.3,1.3],false,g=>{
  add(g,cyl(.6,.6,.12,0x8a95a1,0,1.45,0,.7,.3),cyl(.15,.15,.9,0x6f7a86,0,1.0,0,.7,.3),cyl(.25,.25,.08,0xb6bcc4,0,1.55,0,.8,.3),box(.2,.12,.2,0x222a33,0,1.63,0,.1,.7));
});
part('bse','Backscattered-electron (BSE) detector','Ring detector under the lens that collects high-energy backscattered electrons.','Contrast depends on atomic number Z: heavier elements look brighter.',[2,.5,-2.2],false,g=>{
  add(g,tor(.38,.12,0xc0392b,0,2.1,0,.4,.4));
});
part('se','Secondary-electron (SE) detector','Everhart–Thornley detector: a positively biased grid pulls in low-energy secondary electrons.','Scintillator and photomultiplier convert electrons to a signal; images show topography.',[2.6,.3,0],false,g=>{
  const r=cyl(.1,.1,1.2,0xe0a030,.9,1.95,0,.6,.3);r.rotation.z=Math.PI/2;
  const f=cyl(.28,.28,.12,0xb08020,1.2,1.95,0,.6,.3);f.rotation.z=Math.PI/2;
  add(g,r,f,mesh(new THREE.SphereGeometry(.15,24,16),0xffe08a,.3,1.95,0,.2,.3));
});
part('obj','Objective lens','Final lens: focuses the beam to a nanometre-sized spot on the sample.','Electromagnetic coil in an iron pole piece; focus is set by the lens current.',[0,.8,0],true,g=>{
  add(g,cyl(.9,.9,.9,0x3a4756,0,2.8,0,.6,.35),cyl(.93,.93,.12,TEAL,0,2.8,0,.4,.3),cyl(.15,.5,.45,0x9aa5b1,0,2.25,0,.8,.3),cyl(.3,.3,.9,0x7e8a96,0,3.3,0,.8,.3));
});
part('coils','Scan coils','Two pairs of deflection coils steer the beam in a raster across the sample.','Scan speed sets image time; magnification = display width ÷ scanned width.',[0,1.8,0],true,g=>{
  add(g,tor(.62,.16,COPPER,0,3.75,0,.7,.35),tor(.62,.16,COPPER,0,3.98,0,.7,.35),cyl(.3,.3,.9,0x7e8a96,0,3.85,0,.8,.3));
});
part('apt','Objective aperture','Thin metal disc with a tiny hole that trims the beam and sets depth of field.','Hole diameter about 20–200 µm; smaller means sharper but dimmer image.',[0,2.6,0],true,g=>{
  add(g,cyl(.55,.55,.3,0x6b7683,0,4.55,0,.8,.3),cyl(.3,.3,.7,0x7e8a96,0,4.6,0,.8,.3),cyl(.1,.1,.02,0x000,0,4.71,0));
});
part('cond','Condenser lens','Demagnifies the beam from the gun and controls spot size and probe current.','A stronger lens gives a smaller spot, better resolution and less current.',[0,3.7,0],true,g=>{
  add(g,cyl(.85,.85,.9,0x3a4756,0,5.5,0,.6,.35),cyl(.88,.88,.12,TEAL,0,5.5,0,.4,.3),cyl(.3,.3,1.1,0x7e8a96,0,5.4,0,.8,.3));
});
part('gun','Electron gun','Emits and accelerates electrons: heated tungsten or LaB6 filament, or a field-emission tip.','Accelerating voltage typically 0.5–30 kV.',[0,5.2,0],true,g=>{
  add(g,cyl(.55,.55,.9,0x2d3a4a,0,6.45,0,.5,.4),cyl(.55,.55,.1,TEAL,0,6.3,0,.4,.3),cyl(.3,.55,.3,0x394a5c,0,7.05,0,.5,.4),
      mesh(new THREE.SphereGeometry(.3,24,16),0x394a5c,0,7.2,0,.5,.4),cyl(.3,.3,.6,0x7e8a96,0,6.7,0,.8,.3));
  const hv=cyl(.09,.09,1.4,0x151515,.7,7.6,0,.1,.7);hv.rotation.z=Math.PI/2.6;g.add(hv);
});
part('mon','Control monitor & electronics','Shows the live image; the PC sets voltage, focus, magnification and scan speed.','Image is built pixel by pixel as the beam scans, synchronised with detector signal.',[2,.5,1],false,g=>{
  const s=new THREE.Group();s.position.x=3.9;s.rotation.y=-.45;
  s.add(cyl(.18,.18,.5,0x222,0,.8,0),box(1.2,.08,.8,0x222,0,.58,0),box(2.3,1.6,.12,0x15191e,0,1.85,0,.2,.5));
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(2.05,1.38),new THREE.MeshBasicMaterial({map:tex,transparent:true}));scr.position.set(0,1.85,.07);s.add(scr);
  g.add(s);
});

/* ---------- beam + signals (live in inst coords, never explode) ---------- */
const BM=()=>new THREE.MeshBasicMaterial({color:0x66d9ff,transparent:true,opacity:.9});
const beamA=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1,8),BM()),beamB=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1,8),BM());
const glow=new THREE.Mesh(new THREE.SphereGeometry(.12,16,12),new THREE.MeshBasicMaterial({color:0xaef3ff,transparent:true,opacity:.9}));
const FX=new THREE.Group();FX.add(beamA,beamB,glow);inst.add(FX);FX.visible=false;
function pts(n,col,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const o=new THREE.Points(g,new THREE.PointsMaterial({color:col,size,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));o.frustumCulled=false;FX.add(o);return o}
const NE=48,eDots=pts(NE,0x9be8ff,.14),NS=40,seDots=pts(NS,0xffd24a,.11),bseDots=pts(NS,0xff6a5a,.11);
const sig=Array.from({length:NS},()=>({u:Math.random(),z:(Math.random()-.5)*.6}));
const G=new THREE.Vector3(0,6.85,0),B=new THREE.Vector3(0,3.85,0),C=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
function seg(m,a,b){const d=b.clone().sub(a);m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,d.length(),1);m.quaternion.setFromUnitVectors(UP,d.normalize())}
const SEH=new THREE.Vector3(.3,1.95,0);
function runFX(t){
  C.set((((t*6)%1)*2-1)*.3,1.69,(((t*.4)%1)*2-1)*.3);
  seg(beamA,G,B);seg(beamB,B,C);glow.position.copy(C);glow.scale.setScalar(.8+.3*Math.sin(t*20));
  const L1=3,L2=B.distanceTo(C),L=L1+L2,p=eDots.geometry.attributes.position;
  for(let i=0;i<NE;i++){const d=((i/NE+t*.6)%1)*L;let x,y,z;
    if(d<L1){x=0;y=6.85-d;z=0}else{const f=(d-L1)/L2;x=C.x*f;y=B.y+(C.y-B.y)*f;z=C.z*f}p.setXYZ(i,x,y,z)}
  p.needsUpdate=true;
  [[seDots,0],[bseDots,1]].forEach(([o,k])=>{const q=o.geometry.attributes.position;
    for(let i=0;i<NS;i++){const s=sig[i];const u=(s.u+t*.8+k*.3)%1;
      const tx=k?0:SEH.x,ty=k?2.1:SEH.y,tz=k?s.z:0;
      q.setXYZ(i,C.x+(tx-C.x)*u+(k?0:0),C.y+(ty-C.y)*u+Math.sin(u*Math.PI)*.35,C.z+(tz-C.z)*u)}q.needsUpdate=true});
  drawScreen(Math.floor(((t*.4)%1)*192));
}

return {FX,run:runFX,steps:SEMSTEPS,show:()=>drawScreen(192)};
}

/* =====================================================================
   Shared helpers for all instruments
   ===================================================================== */
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),UPV=V3(0,1,0),rad=Math.PI/180;
const gs=(u,c,w,h)=>h*Math.exp(-(((u-c)/w)**2));
function benchTop(g,w,cx){add(g,box(w,.5,4.6,DARK,cx,.25,0,.2,.6),box(w+.1,.06,4.7,0xcfd6de,cx,.53,0,.1,.3))}
function trayPart(g){benchTop(g,11.6,.8);add(g,box(7.4,.25,4.9,0x39434f,0,.68,0,.3,.5))}
function coverPart(g){add(g,box(7.2,1.3,4.8,0xe8ebee,0,1.5,0,.2,.4),box(1.4,.25,.02,0x0b3b40,2.2,1.55,2.41,.2,.5))}
function glass(m,o){m.material.opacity=o;m.material.userData.op=o;m.castShadow=false;return m}
function bm(c,r=.03,o=.9){return new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,8),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false}))}
function sg(m,a,b){const d=b.clone().sub(a);m.position.copy(a).addScaledVector(d,.5);m.scale.set(1,Math.max(d.length(),.001),1);m.quaternion.setFromUnitVectors(UPV,d.normalize())}
function aim(m,a,b){m.quaternion.setFromUnitVectors(UPV,b.clone().sub(a).normalize())}
function dotsMk(FX,n,col,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const o=new THREE.Points(g,new THREE.PointsMaterial({color:col,size,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));o.frustumCulled=false;FX.add(o);return o}
function along(o,pts,t,sp){const q=o.geometry.attributes.position,n=q.count,L=[0];
  for(let i=1;i<pts.length;i++)L.push(L[i-1]+pts[i].distanceTo(pts[i-1]));const T=L[L.length-1];
  for(let k=0;k<n;k++){const d=((k/n+t*sp)%1)*T;let i=1;while(i<pts.length-1&&d>L[i])i++;
    const f=(d-L[i-1])/((L[i]-L[i-1])||1),a=pts[i-1],b=pts[i];q.setXYZ(k,a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f)}
  q.needsUpdate=true}
function mkScr(fn){const c=document.createElement('canvas');c.width=256;c.height=192;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c);
  return {tex:t,set(p){x.fillStyle='#04090c';x.fillRect(0,0,256,192);fn(x,p);t.needsUpdate=true}}}
function plot(x,f,p,col,xl,yl){x.strokeStyle='#2a3a4a';x.lineWidth=1;x.strokeRect(24,10,222,152);x.fillStyle='#9ab';x.font='9px sans-serif';
  x.fillText(xl,100,182);x.save();x.translate(11,120);x.rotate(-Math.PI/2);x.fillText(yl,0,0);x.restore();
  x.strokeStyle=col;x.lineWidth=1.6;x.beginPath();for(let i=0;i<=200*p;i++){const u=i/200,px=26+u*218,py=160-Math.max(0,Math.min(1,f(u)))*146;i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke()}
function monitor(g,x,tex,ry,oy){const s=new THREE.Group();s.position.set(x,oy||0,0);s.rotation.y=ry;
  s.add(cyl(.18,.18,.5,0x222,0,.8,0),box(1.2,.08,.8,0x222,0,.58,0),box(2.3,1.6,.12,0x15191e,0,1.85,0,.2,.5));
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(2.05,1.38),new THREE.MeshBasicMaterial({map:tex,transparent:true}));sc.position.set(0,1.85,.07);s.add(sc);g.add(s)}
const newFX=()=>{const f=new THREE.Group();inst.add(f);return f};
const MON_INFO='Computer that controls the instrument, collects the signal and plots the result.';

/* ---------- screens ---------- */
const afmH=(u,v)=>Math.max(0,Math.min(1,.12+gs(u,.25,.12,.6)*gs(v,.3,.15,1)+gs(u,.7,.1,.8)*gs(v,.65,.12,1)+gs(u,.45,.08,.7)*gs(v,.85,.1,1)+gs(u,.85,.09,.6)*gs(v,.2,.1,1)+.03*Math.sin(u*60)*Math.sin(v*50)));
const afmS=mkScr((x,p)=>{const rows=Math.floor(p*48);for(let j=0;j<rows;j++)for(let i=0;i<64;i++){const h=afmH(i/64,j/48);x.fillStyle='hsl('+(20+h*45)+',90%,'+(15+h*58)+'%)';x.fillRect(i*4,j*4,4,4)}
  x.fillStyle='#fff';x.font='9px sans-serif';x.fillText('Topography 2 × 2 µm',6,186)});
const temS=mkScr((x,p)=>{x.globalAlpha=.2+.8*p;const cx=128,cy=96,gr=x.createRadialGradient(cx,cy,0,cx,cy,18);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(120,255,160,0)');x.fillStyle=gr;x.fillRect(cx-18,cy-18,36,36);
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){if(!i&&!j)continue;const px=cx+i*30+j*15,py=cy+j*26,d=Math.hypot(px-cx,py-cy);if(d>95)continue;
    x.fillStyle='rgba(150,255,180,'+(.95-d/130)+')';x.beginPath();x.arc(px,py,3.2,0,7);x.fill()}
  x.strokeStyle='rgba(120,255,160,.25)';x.beginPath();x.arc(cx,cy,60,0,7);x.stroke();x.globalAlpha=1;x.fillStyle='#9ab';x.font='9px sans-serif';x.fillText('Electron diffraction · 200 kV',6,186)});
const xrdF=u=>.05+gs(u,.18,.012,.45)+gs(u,.31,.012,.8)+gs(u,.46,.013,.42)+gs(u,.62,.015,.33)+gs(u,.76,.015,.25)+.012*Math.sin(u*400);
const xrdS=mkScr((x,p)=>plot(x,xrdF,p,'#ffb347','2θ (degrees)','Intensity (a.u.)'));
const ftirF=u=>.92-gs(u,.12,.07,.45)-gs(u,.46,.012,.5)-gs(u,.55,.02,.55)-gs(u,.7,.012,.35)-gs(u,.86,.02,.3)+.01*Math.sin(u*300);
const ftirS=mkScr((x,p)=>plot(x,ftirF,p,'#ff7a5c','Wavenumber (4000 → 400 cm⁻¹)','Transmittance'));
const uvF=u=>.1+gs(u,.53,.07,.72)+gs(u,.07,.1,.4)+.05*Math.sin(u*3);
const uvS=mkScr((x,p)=>{plot(x,uvF,p,'#7be0a6','Wavelength (nm)','Absorbance');x.fillStyle='#fff';x.font='10px sans-serif';x.fillText('λ = '+Math.round(200+600*p)+' nm',170,26)});

/* =====================================================================
   AFM
   ===================================================================== */
function buildAFM(){
  const A={};
  part('base','Anti-vibration bench','Heavy damped table. The AFM senses sub-nanometre motion, so floor vibration and noise must be blocked.','Often an active isolation table plus an acoustic hood.',[0,-1,0],false,g=>benchTop(g,9,0));
  part('piezo','Piezo scanner (XYZ)','Piezoelectric tube that moves the sample in X and Y for the raster scan and in Z for the feedback.','Positioning resolution below 0.1 nm; scan range about 1–100 µm.',[0,-.2,2.4],false,g=>{
    add(g,cyl(.7,.7,.2,0x6f7a86,0,.66,0,.7,.3),cyl(.45,.45,.5,0x2f7f96,0,.95,0,.4,.4),cyl(.5,.5,.05,0xdddddd,0,1.2,0,.7,.3))});
  part('sample','Sample on stub','The nanoparticle sample is dried on a flat substrate (mica or silicon) fixed to a magnetic puck.','Roughness must stay within the scanner Z-range (typically a few µm).',[-2.6,1.2,1.4],false,g=>{
    A.samp=new THREE.Group();g.add(A.samp);add(A.samp,cyl(.5,.5,.1,0x9aa5b1,0,1.26,0,.8,.3),box(.8,.2,.8,0x2c3540,0,1.41,0,.2,.5));
    for(let i=0;i<9;i++)add(A.samp,mesh(new THREE.SphereGeometry(.05+.012*(i%3),12,10),0xd9a441,-.25+(i%3)*.25,1.52,-.25+Math.floor(i/3)*.25,.9,.25))});
  part('head','Scan head frame','Rigid frame that holds the laser, cantilever holder and photodetector in fixed positions.','Stiff, thermally stable aluminium or Invar.',[0,1.4,-2],false,g=>{
    add(g,box(.5,3.9,.5,0x59636f,0,2.5,-1.3,.5,.4),box(5.2,.3,1.8,0x59636f,0,4.45,-.5,.5,.4),cyl(.1,.1,2.4,0x888,-.75,3.2,-.45,.7,.3),box(.3,.12,.5,0x888,-.7,2.0,-.22,.6,.4),cyl(.08,.08,.8,0x888,-1.7,3.95,0,.7,.3),cyl(.08,.08,.8,0x888,1.9,3.95,0,.7,.3))});
  part('cant','Cantilever & tip','A sharp tip (radius ~5–10 nm) on a micro-fabricated silicon or Si₃N₄ cantilever. It bends as forces act between tip and surface.','Length ~100–450 µm, spring constant 0.1–50 N/m (drawn enlarged here).',[-.6,1.6,2.4],false,g=>{
    add(g,box(.4,.14,.3,0x555555,-.7,1.97,0,.3,.5));A.cant=new THREE.Group();A.cant.position.set(-.55,1.9,0);g.add(A.cant);
    add(A.cant,box(.9,.03,.2,0xbfc8d0,.45,0,0,.9,.2),cyl(.05,0,.3,0xf5f5f5,.85,-.17,0,.8,.2))});
  part('laser','Laser diode','A laser focused on the back of the cantilever works as an optical lever that magnifies tiny motions.','Red diode laser, about 650 nm, below 1 mW.',[-2.6,.9,1.6],false,g=>{
    const d=V3(2,-1.5,0).normalize(),L=cyl(.16,.16,.8,0x222222,-1.7,3.4,0,.5,.4);aim(L,V3(0,0,0),d);g.add(L);
    g.add(mesh(new THREE.SphereGeometry(.09,12,10),0xff3322,-1.7+d.x*.42,3.4+d.y*.42,0))});
  part('pd','Four-quadrant photodetector','Splits the reflected laser spot into four quadrants. Spot motion tells how much the cantilever bends or twists.','Vertical difference signal = deflection; horizontal = torsion (friction).',[2.6,.9,1.6],false,g=>{
    const q=new THREE.Group();q.position.set(1.9,3.4,0);q.quaternion.setFromUnitVectors(V3(0,0,1),V3(1.6,1.5,0).normalize().negate());g.add(q);
    add(q,box(.55,.55,.06,0x222a33,0,0,0,.3,.5));[[1,1],[1,-1],[-1,1],[-1,-1]].forEach(a=>add(q,box(.2,.2,.03,0x3a6df0,a[0]*.13,a[1]*.13,.04,.6,.3)))});
  part('ctrl','Controller & display','Feedback electronics keep the deflection constant and plot the Z corrections as a 3D height map.',MON_INFO,[2.6,.5,1.6],false,g=>{
    add(g,box(1.4,.5,1.0,0x3a4450,3.3,.8,1.5,.3,.5));monitor(g,3.2,afmS.tex,-.45,0)});
  const FX=newFX(),b1=bm(0xff2a2a,.025),b2=bm(0xff2a2a,.025),spot=new THREE.Mesh(new THREE.SphereGeometry(.07,12,10),new THREE.MeshBasicMaterial({color:0xff6a6a})),dt=dotsMk(FX,18,0xff8a8a,.1);
  FX.add(b1,b2,spot);const Lp=V3(-1.7+.8*.45,3.4-.6*.45,0),Cp=V3(.28,1.9,0);
  function run(t){const p=(t*.1)%1,sx=Math.sin(t*12)*.25,sz=(p*2-1)*.25;A.samp.position.set(sx,0,sz);
    const h=afmH(.5+sx*2,.5+sz*2);A.cant.rotation.z=(h-.4)*.14;const S=V3(1.9,3.4+(h-.4)*1.2,0);
    sg(b1,Lp,Cp);sg(b2,Cp,S);spot.position.copy(S);along(dt,[Lp,Cp,S],t,.8);afmS.set(p)}
  return {FX,run,show:()=>afmS.set(1),steps:[
    ['laser','Laser','A laser beam is focused on the back of the cantilever.'],
    ['cant','Tip and cantilever','The sharp tip touches or taps the surface; surface forces bend the cantilever up and down.'],
    ['piezo','Piezo scanner','The scanner moves the sample line by line (raster) with sub-nanometre precision.'],
    ['pd','Photodetector','The reflected laser spot moves on the four-quadrant photodiode as the cantilever bends.'],
    ['ctrl','Feedback and image','The controller keeps the deflection constant by adjusting Z; those corrections are drawn as a height map.']]}
}

/* =====================================================================
   TEM
   ===================================================================== */
function buildTEM(){
  part('base','Plinth & console desk','Vibration-damped platform for the column plus a desk for the operator console.','Needs a room with very low magnetic fields, vibration and temperature drift.',[0,-1,0],false,g=>add(g,box(3.4,.5,3.4,DARK,0,.25,0,.2,.6),box(2.8,.8,2.0,DARK,4.2,.4,0,.2,.6)));
  part('cam','CCD / CMOS camera','Digital camera under the screen records images and diffraction patterns.','Often 4k × 4k pixels; fast cameras record movies.',[2.6,-.1,1.8],false,g=>add(g,box(1.1,.5,1.1,0x2d3a4a,0,.75,0,.4,.5),box(1.12,.08,1.12,TEAL,0,.75,0,.4,.3)));
  part('chamber','Viewing chamber & screen','Fluorescent screen that glows green where electrons hit it, seen through a lead-glass window.','ZnS-type phosphor; lead glass blocks stray X-rays.',[0,-.1,-2.4],true,g=>{
    add(g,cyl(.85,.85,1.0,SILVER,0,1.5,0,.7,.25),box(.5,.35,.1,0x0a3a30,0,1.5,.86,.3,.3),cyl(.7,.7,.04,0x2e8a4a,0,1.6,0,.3,.5))});
  part('proj','Intermediate & projector lenses','Magnify the first image formed by the objective lens up to about a million times.','Switching the lens current switches between image mode and diffraction mode.',[0,.9,0],true,g=>{
    add(g,cyl(.28,.28,1.9,0x7e8a96,0,3.0,0,.8,.3));[2.9,3.6].forEach(y=>add(g,cyl(.85,.85,.5,0x3a4756,0,y,0,.6,.35),cyl(.88,.88,.08,TEAL,0,y,0,.4,.3)))});
  part('obj','Objective lens','Heart of the TEM: forms the first magnified image of the sample and the diffraction pattern.','Strong lens with a very short focal length; sets the resolution (down to ~0.1 nm).',[0,1.5,-2.2],true,g=>{
    add(g,cyl(1,1,1.2,0x3a4756,0,4.7,0,.6,.35),cyl(1.03,1.03,.1,TEAL,0,4.7,0,.4,.3),cyl(.28,.28,.4,0x7e8a96,0,4.0,0,.8,.3))});
  part('holder','Specimen holder (side-entry)','Thin rod that carries a 3 mm grid with the sample into the objective lens through an airlock.','Sample must be thinner than about 100 nm; tilt holders help 3D work.',[3.2,.8,0],false,g=>{
    const r=cyl(.12,.12,4,0xb8c0c8,2,4.7,0,.9,.25);r.rotation.z=Math.PI/2;const h=cyl(.28,.28,.9,0x2b2b2b,3.9,4.7,0);h.rotation.z=Math.PI/2;
    add(g,r,h,box(.8,.8,.8,0x6f7a86,1.3,4.7,0,.6,.3),cyl(.18,.18,.02,0xd9a441,0,4.7,0,.9,.2))});
  part('cond','Condenser lenses & aperture','Shape the beam into a small, parallel (or focused) illumination on the sample.','C1 sets spot size; C2 sets how widely the sample is illuminated.',[0,2.8,0],true,g=>{
    add(g,cyl(.28,.28,1.8,0x7e8a96,0,6.0,0,.8,.3));[5.9,6.5].forEach(y=>add(g,cyl(.8,.8,.5,0x3a4756,0,y,0,.6,.35),cyl(.83,.83,.08,TEAL,0,y,0,.4,.3)))});
  part('gun','Electron gun & HV tank','Emits electrons (LaB₆ or field-emission tip) and accelerates them to 80–300 kV.','Higher voltage gives shorter wavelength and better resolution.',[0,4.4,0],true,g=>{
    add(g,cyl(.65,.65,1.0,0x2d3a4a,0,7.4,0,.5,.4),cyl(.67,.67,.1,TEAL,0,7.1,0,.4,.3),mesh(new THREE.SphereGeometry(.5,24,16),0x394a5c,0,7.9,0,.5,.4));
    const c=cyl(.1,.1,1.8,0x151515,.9,8.2,0,.1,.7);c.rotation.z=Math.PI/3;g.add(c)});
  part('vac','Ion pump (high vacuum)','Pumps the column to ultra-high vacuum so electrons travel without scattering.','Column pressure ~10⁻⁵ to 10⁻⁸ Pa.',[-2.8,.3,0],false,g=>{
    const p=cyl(.14,.14,1.2,SILVER,-1.3,1.5,0,.7,.3);p.rotation.z=Math.PI/2;add(g,cyl(.45,.45,1.2,0x7e8a96,-2.0,1.4,0,.6,.3),cyl(.3,.3,.15,0x2b6cb0,-2.0,2.05,0),p)});
  part('mon','Console & display','Operator monitor shows the live image or diffraction pattern.',MON_INFO,[2.4,.8,1.8],false,g=>monitor(g,4.2,temS.tex,-.35,.24));
  const FX=newFX();
  const cone=(rt,rb,y1,y2,o)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,y1-y2,24,1,true),new THREE.MeshBasicMaterial({color:0x66d9ff,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide}));m.position.y=(y1+y2)/2;FX.add(m)};
  cone(.03,.03,7,5.5,.7);cone(.03,.22,5.5,4.8,.25);cone(.22,.22,4.8,4.6,.3);cone(.22,.03,4.6,4,.25);cone(.03,.7,4,1.6,.18);
  const glow=new THREE.Mesh(new THREE.CircleGeometry(.7,32),new THREE.MeshBasicMaterial({color:0x66ff88,transparent:true,opacity:.3,depthWrite:false}));glow.rotation.x=-Math.PI/2;glow.position.y=1.63;FX.add(glow);
  const spots=[V3(0,1.65,0)];for(let k=0;k<6;k++)spots.push(V3(Math.cos(k*Math.PI/3)*.38,1.65,Math.sin(k*Math.PI/3)*.38));
  const sm=spots.map((s,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(i?.045:.08,10,8),new THREE.MeshBasicMaterial({color:0xcfffd8}));m.position.copy(s);FX.add(m);return m});
  const N=70,dt=dotsMk(FX,N,0x9be8ff,.12),ph=[],fr=[];for(let i=0;i<N;i++){ph.push(Math.random()*6.28);fr.push(Math.sqrt(Math.random()))}
  const rAt=y=>y>5.5?.03:y>4.8?.03+(5.5-y)/.7*.19:y>4.6?.22:y>4?.22-(4.6-y)/.6*.19:.03+(4-y)/2.4*.67;
  function run(t){const q=dt.geometry.attributes.position;
    for(let i=0;i<N;i++){const y=7-((i/N+t*.5)%1)*5.4,r=rAt(y)*fr[i];q.setXYZ(i,Math.cos(ph[i])*r,y,Math.sin(ph[i])*r)}q.needsUpdate=true;
    glow.material.opacity=.3+.12*Math.sin(t*4);sm.forEach((m,i)=>m.scale.setScalar(1+.25*Math.sin(t*5+i)));temS.set((t*.2)%1)}
  return {FX,run,show:()=>temS.set(1),steps:[
    ['gun','Electron gun','A hot or field-emission tip emits electrons that are accelerated to 80–300 kV.'],
    ['cond','Condenser lenses','Magnetic lenses form a narrow, nearly parallel beam on the sample.'],
    ['holder','Specimen holder','An ultra-thin sample (under 100 nm) is placed in the beam; electrons pass through it and are scattered by atoms.'],
    ['obj','Objective lens','Forms the first magnified image and the diffraction pattern of the sample.'],
    ['proj','Intermediate & projector lenses','Magnify the image further, up to about a million times.'],
    ['chamber','Screen and camera','Electrons hit the fluorescent screen or camera and form the final image or diffraction pattern.']]}
}

/* =====================================================================
   XRD
   ===================================================================== */
function buildXRD(){
  const A={},R=1.7,Y=1.75,th0=.3,piv=(g,r)=>{const p=new THREE.Group();p.position.y=Y;p.rotation.z=r;g.add(p);return p};
  part('base','Bench','Sturdy bench for the diffractometer, generator and computer.','',[0,-1,0],false,g=>benchTop(g,12,0));
  part('gen','X-ray generator & chiller','High-voltage supply for the tube; a water chiller carries away the heat.','Typical settings 40 kV and 30–40 mA.',[-2.8,.5,1.2],false,g=>{
    add(g,box(1.6,1.6,1.4,0x3d4a58,-4.6,1.36,.4,.3,.5),box(.6,.3,.02,0xf2c200,-4.6,1.7,1.12),cyl(.08,.08,1.8,0x111111,-3.6,1.2,.4,.1,.7));g.children[2].rotation.z=Math.PI/2});
  part('cabinet','Radiation shield cabinet','Lead-lined enclosure with a lead-glass window and door interlock; X-rays cannot escape while it is closed.','The interlock switches the beam off when the door opens.',[0,3.8,0],true,g=>{
    add(g,box(5.6,3.2,.08,0xe3e7eb,0,2.16,-1.66,.2,.4),box(.08,3.2,3.4,0xe3e7eb,-2.76,2.16,0,.2,.4),box(.08,3.2,3.4,0xe3e7eb,2.76,2.16,0,.2,.4),box(5.6,.08,3.4,0xe3e7eb,0,3.72,0,.2,.4),
      box(5.6,.15,.1,0xf2c200,0,.64,1.71,.2,.4),box(5.6,.12,.1,0xe3e7eb,0,3.68,1.71,.2,.4));
    g.add(glass(box(5.4,2.95,.04,0x9fd3c0,0,2.16,1.7,.1,.1),.22))});
  part('gonio','Goniometer','Precision rotary stage that moves the tube and detector in step to scan the angle θ.','Angular accuracy about 0.001°.',[0,1.6,-1.8],false,g=>{
    const arc=new THREE.Mesh(new THREE.TorusGeometry(R,.04,12,96,Math.PI),M(0xb8c0c8,.9,.25));arc.position.y=Y;g.add(arc);add(g,cyl(.6,.9,1.1,0x59636f,0,1.1,0,.5,.4))});
  part('sample','Sample holder (powder)','Flat holder with a thin layer of nanoparticle powder, level with the rotation axis.','About 100–500 mg of finely ground powder.',[0,1.6,2.4],false,g=>add(g,cyl(.45,.45,.1,0x888888,0,1.7,0,.6,.3),cyl(.36,.36,.02,0xe8e0cc,0,1.76,0,0,.9)));
  part('tube','X-ray tube (Cu Kα)','Electrons hit a copper target and produce X-rays of wavelength 0.154 nm.','Cu Kα λ = 0.15406 nm; other targets: Co, Mo.',[-2.6,.8,0],false,g=>{
    A.pT=piv(g,-th0);const h=cyl(.3,.3,1.0,0x4a5560,-(R+.35),0,0,.5,.4);h.rotation.z=Math.PI/2;const c=cyl(.2,.2,.1,0xd9a45b,-(R-.2),0,0,.8,.3);c.rotation.z=Math.PI/2;add(A.pT,h,c)});
  part('optics','Slits & monochromator','Divergence and receiving slits narrow the beam; a Ni filter or monochromator removes unwanted Kβ lines.','Slit width sets angular resolution and intensity.',[0,2.4,2],false,g=>{
    A.pO1=piv(g,-th0);add(A.pO1,box(.08,.5,.6,0x222,-1.1,0,0,.3,.5));A.pO2=piv(g,th0);add(A.pO2,box(.08,.5,.6,0x222,1.1,0,0,.3,.5),box(.3,.45,.45,0x8a6a2a,1.4,0,0,.6,.3))});
  part('det','Detector','Counts the diffracted X-ray photons at every angle.','Scintillation counter or fast silicon strip detector.',[2.6,.8,0],false,g=>{
    A.pD=piv(g,th0);add(A.pD,box(.9,.6,.6,0x2f7f96,R+.4,0,0,.4,.4),box(.1,.45,.45,0xdddddd,R-.02,0,0,.6,.3))});
  part('mon','Computer & diffractogram','Software records intensity versus 2θ and compares peaks with a database.',MON_INFO,[2.2,.8,1.8],false,g=>monitor(g,4.8,xrdS.tex,-.4,0));
  const FX=newFX(),b1=bm(0xffa24a,.03),b2=bm(0xffa24a,.03),dt=dotsMk(FX,30,0xffd9a0,.1),O=V3(0,Y,0);FX.add(b1,b2);
  function run(t){const p=(t*.1)%1,th=(10+50*p)*rad,c=Math.cos(th),s=Math.sin(th);
    A.pT.rotation.z=-th;A.pO1.rotation.z=-th;A.pO2.rotation.z=th;A.pD.rotation.z=th;
    const T=V3(-(R-.1)*c,Y+(R-.1)*s,0),D=V3((R-.1)*c,Y+(R-.1)*s,0);
    sg(b1,T,O);sg(b2,O,D);b2.material.opacity=.2+.8*Math.min(1,Math.max(0,(xrdF(p)-.06)/.7));along(dt,[T,O,D],t,.7);xrdS.set(p)}
  return {FX,run,show:()=>xrdS.set(1),steps:[
    ['tube','X-ray tube','Electrons strike a copper target and produce X-rays (Cu Kα, λ = 0.154 nm).'],
    ['optics','Slits and filter','Slits shape a narrow beam and a filter keeps one wavelength.'],
    ['sample','Sample','Crystal planes diffract the X-rays only when Bragg’s law nλ = 2d sinθ is satisfied.'],
    ['gonio','Goniometer','The tube and detector move together (θ–θ scan) so every angle is tested.'],
    ['det','Detector','Counts photons at each angle; strong signal appears only at Bragg angles.'],
    ['mon','Diffractogram','Peak positions identify the crystal phase; peak width gives crystallite size (Scherrer equation).']]}
}

/* =====================================================================
   FTIR
   ===================================================================== */
function buildFTIR(){
  const A={};
  part('base','Bench & optical tray','Stable bench with a sealed tray that keeps all optics in fixed alignment.','The interferometer is purged with dry air or N₂ to remove water and CO₂ bands.',[0,-1,0],false,trayPart);
  part('cover','Instrument cover','Lid that shields the optics from dust and moisture.','',[0,4,0],true,coverPart);
  part('source','IR source (globar)','A silicon-carbide rod heated to about 1200 °C glows and emits broadband infrared light.','Covers the mid-IR, about 4000–400 cm⁻¹.',[-2.5,1.5,1.5],false,g=>{
    add(g,box(.8,.6,.6,0x3a4450,-3.1,1.15,0,.4,.5));const r=cyl(.12,.12,.6,0xff7a2a,-2.6,1.15,0);r.rotation.z=Math.PI/2;g.add(r)});
  part('mirror','Collimating mirror','Concave mirror that turns the diverging light into a parallel beam.','Gold- or aluminium-coated.',[-2,2.2,2],false,g=>{const m=cyl(.4,.4,.08,0xe6c35a,-2.1,1.15,0,.95,.15);m.rotation.z=Math.PI/2;g.add(m)});
  part('bs','Beamsplitter','A coated KBr plate at 45° reflects half of the light and transmits half.','KBr for mid-IR; ZnSe or Ge coatings.',[0,2.4,-.6],false,g=>{const b=glass(box(.04,.8,.9,0x9fd3ff,-1,1.15,0,.2,.1),.55);b.rotation.y=Math.PI/4;g.add(b)});
  part('fixed','Fixed mirror','Reflects one half of the beam back to the beamsplitter over a constant path.','',[0,.8,-2.5],false,g=>add(g,box(.7,.7,.08,0xdfe3e8,-1,1.15,-1.6,.95,.15),box(.3,.25,.2,0x555555,-1,.92,-1.7)));
  part('moving','Moving mirror & rail','Slides back and forth. The changing path difference makes the interference pattern (interferogram).','Travel of a few millimetres, kept parallel to a fraction of the laser wavelength.',[2.4,1.4,-1.5],false,g=>{
    const r=cyl(.06,.06,2.4,0x9aa5b1,1.5,.95,0,.8,.3);r.rotation.z=Math.PI/2;g.add(r);A.mm=new THREE.Group();A.mm.position.set(1.4,1.15,0);g.add(A.mm);
    add(A.mm,box(.08,.7,.7,0xdfe3e8,0,0,0,.95,.15),box(.3,.2,.4,0x555555,.2,-.35,0),cyl(.16,.16,.5,0x884433,.6,0,0))});
  part('laser','HeNe reference laser','A red laser follows the same path; its fringes tell the instrument exactly where the moving mirror is.','632.8 nm, used as an internal ruler for accurate wavenumbers.',[3,.8,-2],false,g=>{
    const c=cyl(.2,.2,1.2,0x333333,-2.7,.95,-1.3,.4,.4);c.rotation.z=Math.PI/2;g.add(c);g.add(mesh(new THREE.SphereGeometry(.09,12,10),0xff2222,-2.05,.95,-1.3))});
  part('atr','ATR sample accessory','Diamond ATR crystal: IR light reflects inside it and probes a thin layer of the sample pressed on top.','A drop or powder of nanoparticles is pressed onto the crystal by the clamp.',[-2.5,2,3],false,g=>{
    add(g,box(1.4,.3,1.2,0x59636f,-1,1.0,1.1,.5,.4),glass(cyl(.3,.3,.1,0xaee6ff,-1,1.2,1.1,.3,.1),.8),cyl(.12,.12,.04,0x3ba55c,-1,1.27,1.1),cyl(.08,.08,.9,0x777777,-1.7,1.55,1.1,.7,.3),box(1.0,.12,.2,0x777777,-1.25,1.98,1.1,.7,.3),cyl(.1,.1,.6,0xbbbbbb,-1,1.65,1.1,.8,.3))});
  part('det','DTGS detector','Pyroelectric detector that turns the infrared power into an electrical signal.','Deuterated triglycine sulfate works at room temperature; MCT detectors need liquid N₂.',[-.5,1.2,3.5],false,g=>add(g,box(.8,.55,.8,0x2f7f96,-1,1.1,1.95,.4,.4),cyl(.2,.2,.1,0xaaaaaa,-1,1.1,1.55)));
  part('mon','Computer & spectrum','Software applies the Fourier transform and plots the IR spectrum.',MON_INFO,[2.4,.8,2],false,g=>monitor(g,5.2,ftirS.tex,-.5,0));
  const FX=newFX(),bs=[0,1,2,3,4].map(()=>bm(0xff8a3d)),red=bm(0xff2020,.02,.7),dt=dotsMk(FX,26,0xffc58a,.1);FX.add(...bs,red);
  const S0=V3(-2.55,1.15,0),O=V3(-1,1.15,0),FM=V3(-1,1.15,-1.55),AT=V3(-1,1.25,1.1),DT=V3(-1,1.15,1.6);
  function run(t){const p=(t*.1)%1,mx=1.5+.3*Math.sin(t*3);A.mm.position.x=mx;const I=.55+.45*Math.cos(t*6.6);
    sg(bs[0],S0,O);sg(bs[1],O,V3(mx-.05,1.15,0));sg(bs[2],O,FM);sg(bs[3],O,AT);sg(bs[4],AT,DT);bs[3].material.opacity=bs[4].material.opacity=.25+.7*I;
    sg(red,V3(-2.05,.95,-1.3),V3(-1,1.15,0));along(dt,[S0,O,AT,DT],t,.7);ftirS.set(p)}
  return {FX,run,show:()=>ftirS.set(1),steps:[
    ['source','IR source','A heated ceramic rod emits broadband infrared light.'],
    ['mirror','Collimating mirror','The mirror makes the beam parallel before it enters the interferometer.'],
    ['bs','Beamsplitter','The beam is divided into two halves.'],
    ['moving','Moving mirror','One half returns from a fixed mirror, the other from a moving mirror. Their path difference changes, so the recombined beam brightens and fades (interference).'],
    ['atr','ATR crystal & sample','The recombined beam probes the sample; bonds absorb at their own vibration frequencies.'],
    ['det','Detector','The detector records the interferogram (intensity versus mirror position).'],
    ['mon','Fourier transform','A Fourier transform converts the interferogram into the spectrum, with dips at the absorbed wavenumbers.']]}
}

/* =====================================================================
   UV-Vis
   ===================================================================== */
function buildUV(){
  const A={},BY=1.3;
  part('base','Bench & optical tray','Stable bench carrying the sealed optical bench.','',[0,-1,0],false,trayPart);
  part('cover','Instrument cover','Light-tight lid so room light does not reach the detector.','',[0,4,0],true,coverPart);
  part('lamp','Deuterium & tungsten lamps','Deuterium lamp covers the UV (190–360 nm); tungsten-halogen covers the visible and near-IR.','The instrument switches lamps automatically near 320–350 nm.',[-2.5,2.2,1.5],false,g=>{
    add(g,box(1.0,.2,1.6,0x39434f,-3.0,.95,0,.4,.5),glass(cyl(.28,.28,.7,0x8ab4ff,-3.0,1.35,-.45,.2,.1),.6),glass(mesh(new THREE.SphereGeometry(.28,24,16),0xffd48a,-3.0,1.3,.45,.2,.1),.6))});
  part('slits','Entrance & exit slits','Narrow slits control the width of the wavelength band that reaches the sample.','Narrow slit = better resolution but less light (bandwidth about 0.5–2 nm).',[0,2.4,2.5],false,g=>[-2.0,-.5].forEach(x=>add(g,box(.06,.26,.7,0x222222,x,BY+.27,0,.3,.5),box(.06,.26,.7,0x222222,x,BY-.27,0,.3,.5))));
  part('grating','Diffraction grating (monochromator)','Splits white light into its colours; rotating it selects one wavelength at a time.','About 1200 grooves per mm.',[-1.3,1.6,-2.4],false,g=>{
    A.grat=new THREE.Group();A.grat.position.set(-1.3,BY,0);g.add(A.grat);add(A.grat,box(.08,.8,.8,0x4a90b0,0,0,0,.9,.2));for(let i=0;i<9;i++)add(A.grat,box(.01,.8,.03,0xffffff,.05,0,-.35+i*.09,.9,.2))});
  part('chopper','Beam splitter / chopper','A spinning mirrored wheel sends the beam alternately through the sample and the reference cuvette.','Spins at tens of revolutions per second.',[.3,2.4,-2],false,g=>{
    A.chop=new THREE.Group();A.chop.position.set(.3,BY+.35,0);g.add(A.chop);
    [0,Math.PI].forEach(s=>{const m=mesh(new THREE.CylinderGeometry(.5,.5,.04,24,1,false,s,Math.PI/2),0xcfd6de,0,0,0,.9,.2);m.rotation.z=Math.PI/2;A.chop.add(m)})});
  part('cuv','Sample & reference cuvettes','Quartz cuvettes: one holds the nanoparticle dispersion, the other only the solvent.','Standard path length l = 1 cm; quartz is needed for UV.',[1.6,1.4,2.4],false,g=>{
    add(g,box(1.4,.18,1.8,0x59636f,1.6,.95,0,.5,.4),glass(box(.45,.9,.45,0xbfe6f0,1.6,1.49,.45,.2,.1),.3),glass(box(.38,.6,.38,0xb0204a,1.6,1.36,.45,0,.2),.85),
      glass(box(.45,.9,.45,0xbfe6f0,1.6,1.49,-.45,.2,.1),.3),glass(box(.38,.6,.38,0xcfeaf2,1.6,1.36,-.45,0,.2),.5))});
  part('det','Detectors (PMT / photodiode)','Measure the light that passes through the sample and the reference.','Ratio of the two signals gives transmittance; A = −log₁₀T.',[2.8,.8,0],false,g=>{
    [.45,-.45].forEach(z=>{const d=cyl(.22,.22,.7,0x2f7f96,3.0,BY,z,.4,.4);d.rotation.z=Math.PI/2;g.add(d)})});
  part('mon','Computer & spectrum','Software plots absorbance versus wavelength and finds peak positions.',MON_INFO,[2.4,.8,2],false,g=>monitor(g,5.2,uvS.tex,-.5,0));
  const FX=newFX(),b=[0,1,2,3,4,5].map(()=>bm(0xfff0c0,.03)),dt=dotsMk(FX,26,0xffffff,.09),col=new THREE.Color();FX.add(...b);
  const L=V3(-2.5,BY,0),G1=V3(-1.3,BY,0),C=V3(.3,BY,0),Si=V3(1.2,BY,.45),Ri=V3(1.2,BY,-.45),So=V3(2.75,BY,.45),Ro=V3(2.75,BY,-.45);
  function run(t){const p=(t*.08)%1,lam=200+600*p,hue=lam<400?.75:lam>700?0:(700-lam)/300*.75;col.setHSL(hue,lam<380||lam>720?.5:1,lam<380?.35:.55);
    A.grat.rotation.y=-.6+p;A.chop.rotation.x=t*10;
    sg(b[0],L,G1);sg(b[1],G1,C);sg(b[2],C,Si);sg(b[3],C,Ri);sg(b[4],Si,So);sg(b[5],Ri,Ro);
    for(let i=1;i<6;i++)b[i].material.color.copy(col);const on=Math.sin(t*10)>0;b[2].material.opacity=on?.9:.25;b[3].material.opacity=on?.25:.9;
    b[4].material.opacity=.1+.8*Math.pow(10,-uvF(p)*1.4);b[5].material.opacity=.9;along(dt,[L,G1,C,Si,So],t,.6);uvS.set(p)}
  return {FX,run,show:()=>uvS.set(1),steps:[
    ['lamp','Lamps','Deuterium (UV) and tungsten (visible) lamps give light across 200–800 nm.'],
    ['slits','Slits','Slits cut the light into a narrow band.'],
    ['grating','Monochromator','The grating spreads the light into colours; rotating it selects one wavelength at a time (watch the beam colour change).'],
    ['chopper','Beam splitter','The wheel sends the beam alternately to the sample and the reference.'],
    ['cuv','Cuvettes','Nanoparticles absorb or scatter some wavelengths, so the beam after the sample cuvette gets weaker.'],
    ['det','Detectors','Compare the light after sample and reference to get the absorbance.'],
    ['mon','Spectrum','Absorbance versus wavelength: gold nanoparticles show a surface plasmon peak near 520 nm (Beer–Lambert law A = ε·c·l).']]}
}

/* =====================================================================
   Registry
   ===================================================================== */
const SEMSTEPS=[['gun','Electron gun','Electrons are emitted from a heated filament or field-emission tip and accelerated down the column.'],
['cond','Condenser lens','The lens shrinks the beam and sets the spot size and current.'],
['coils','Scan coils','Magnetic fields sweep the beam line by line across the sample (raster).'],
['obj','Objective lens','The final lens focuses the beam to a spot a few nanometres wide.'],
['se','Detectors','Secondary electrons (yellow) and backscattered electrons (red) are collected; their signal brightens one screen pixel at a time.']];
const REG={
 sem:{n:'SEM',full:'Scanning Electron Microscope',build:buildSEM,x:-1.5,def:[.5,3.4,0],cam:[10,6.5,12],about:[
  ['Principle','A focused electron beam scans the surface. Secondary and backscattered electrons leaving the sample form the image.'],
  ['What it tells you','Surface morphology, particle size and shape, agglomeration. With an EDS detector it also gives elemental composition.'],
  ['For nanoparticles','Size distribution and shape of particles on a substrate (practical limit about 5–10 nm).'],
  ['Limits','Sample must be dry, vacuum-stable and conductive (or coated). Gives no height information.']]},
 afm:{n:'AFM',full:'Atomic Force Microscope',build:buildAFM,x:0,def:[0,2.5,0],cam:[8,5.5,10],about:[
  ['Principle','A sharp tip on a flexible cantilever feels forces from the surface. A laser reflected from the cantilever records its bending while the sample is scanned.'],
  ['What it tells you','3D topography, true height, roughness and mechanical properties, in air or even in liquid.'],
  ['For nanoparticles','Particle height (diameter) on mica or silicon, thickness of nanosheets, aggregation on a surface.'],
  ['Limits','Slow scanning; tip shape broadens lateral size; small scan area.']]},
 tem:{n:'TEM',full:'Transmission Electron Microscope',build:buildTEM,x:0,def:[1,4,0],cam:[11,6.5,10],about:[
  ['Principle','High-energy electrons (80–300 kV) pass through an ultra-thin sample. Electromagnetic lenses magnify the transmitted beam.'],
  ['What it tells you','Size and shape down to atomic resolution, lattice fringes, crystal structure from electron diffraction, core–shell structure.'],
  ['For nanoparticles','The reference method for size distribution; HRTEM measures lattice spacing of single particles.'],
  ['Limits','Needs a thin sample on a grid, expensive instrument, only tiny regions are viewed.']]},
 xrd:{n:'XRD',full:'X-ray Diffractometer',build:buildXRD,x:0,def:[0,2.2,0],cam:[8,5.5,10],about:[
  ['Principle','X-rays are diffracted by crystal planes at angles given by Bragg’s law, nλ = 2d sinθ.'],
  ['What it tells you','Crystal phase, lattice parameters, crystallinity and average crystallite size from peak width (Scherrer equation D = Kλ / β cosθ).'],
  ['For nanoparticles','Confirms the phase (e.g. fcc gold, wurtzite ZnO); broad peaks signal very small crystallites.'],
  ['Limits','Gives an average over the whole powder; amorphous material gives only broad humps.']]},
 ftir:{n:'FTIR',full:'Fourier-Transform Infrared Spectrometer',build:buildFTIR,x:0,def:[1,1.6,0],cam:[8,6,10],about:[
  ['Principle','Infrared light is absorbed at frequencies that match molecular bond vibrations. An interferometer plus a Fourier transform gives the whole spectrum in seconds.'],
  ['What it tells you','Functional groups, capping agents, ligands and surface chemistry.'],
  ['For nanoparticles','Shows which molecules (citrate, PVP, plant-extract biomolecules) coat the particles: O–H, C=O and C–N bands.'],
  ['Limits','Gives chemistry, not size. Water absorbs strongly.']]},
 uv:{n:'UV-Vis',full:'UV-Visible Spectrophotometer',build:buildUV,x:0,def:[1,1.6,0],cam:[8,6,10],about:[
  ['Principle','Samples absorb or scatter light at characteristic wavelengths; absorbance follows the Beer–Lambert law, A = ε·c·l.'],
  ['What it tells you','Formation and stability of nanoparticles from the surface plasmon resonance (SPR) peak; band gap of semiconductors (Tauc plot); concentration.'],
  ['For nanoparticles','Gold ≈ 520 nm, silver ≈ 400–420 nm. A red-shifted or broadened peak suggests larger or aggregated particles.'],
  ['Limits','Only indirect size information; overlapping bands in mixtures.']]}
};

/* =====================================================================
   UI
   ===================================================================== */
/* =====================================================================
   EXTENSION: more instruments + results & interpretation
   ===================================================================== */
const FIELD={
 height:afmH,
 atoms:(u,v)=>{const a=(.5+.5*Math.cos(u*Math.PI*28))*(.5+.5*Math.cos(v*Math.PI*24));return Math.max(0,Math.min(1,a*(1-.85*gs(Math.hypot(u-.55,v-.5),0,.05,1))))},
 optical:(u,v)=>Math.min(1,gs(u,.3,.05,.9)*gs(v,.4,.06,1)+gs(u,.62,.07,1)*gs(v,.65,.05,.8)+gs(u,.8,.04,.6)*gs(v,.25,.05,1)+.05),
 cell:(u,v)=>Math.min(1,gs(u,.3,.17,1)*gs(v,.45,.2,1)*.9+gs(u,.7,.14,1)*gs(v,.6,.16,1)*.6+.05),
 thermal:(u,v)=>Math.min(1,gs(u,.5,.15,.8)*gs(v,.5,.12,1)+gs(u,.2,.06,.6)*gs(v,.75,.06,1)+.08)};
const CMAP={height:s=>'hsl('+(20+s*45)+',90%,'+(15+s*58)+'%)',atoms:s=>'hsl('+(25+s*30)+',85%,'+(12+s*60)+'%)',optical:s=>'hsl('+(270-s*230)+',90%,'+(8+s*50)+'%)',
 cell:s=>'hsl('+(220-s*100)+',70%,'+(15+s*50)+'%)',thermal:s=>'hsl('+(s*55)+',100%,'+(8+s*55)+'%)'};
const mapScr=(k,lab)=>mkScr((x,p)=>{const rows=Math.floor(p*48);for(let j=0;j<rows;j++)for(let i=0;i<64;i++){x.fillStyle=CMAP[k](FIELD[k](i/64,j/48));x.fillRect(i*4,j*4,4,4)}
  x.fillStyle='#fff';x.font='9px sans-serif';x.fillText(lab,6,186)});
const stmS=mapScr('atoms','Bias 0.1 V · 1 nA · 5 × 5 nm'),snomS=mapScr('optical','Optical signal · 5 × 5 µm'),sicmS=mapScr('cell','Topography · 40 × 40 µm'),sthmS=mapScr('thermal','Thermal map · 2 × 2 µm');
function drawParticles(x,w,h,mode,seed){let s=seed;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  x.fillStyle=mode==='tem'?'#cfcfcf':mode==='sem'?'#3d3d3d':'#050505';x.fillRect(0,0,w,h);const pts=[];
  for(let k=0;k<500&&pts.length<(w>300?34:16);k++){const r=(.03+R()*.045)*w,px=r+R()*(w-2*r),py=r+R()*(h-2*r);if(pts.every(q=>Math.hypot(q[0]-px,q[1]-py)>q[2]+r+2))pts.push([px,py,r])}
  pts.forEach((q,i)=>{const px=q[0],py=q[1],r=q[2],gr=x.createRadialGradient(px-r*.35,py-r*.35,r*.1,px,py,r);
    if(mode==='sem'){gr.addColorStop(0,'#fff');gr.addColorStop(.6,'#aaa');gr.addColorStop(1,'#444')}
    else if(mode==='tem'){gr.addColorStop(0,'#555');gr.addColorStop(1,'#1c1c1c')}else{gr.addColorStop(0,'#fff');gr.addColorStop(1,'#778')}
    x.fillStyle=gr;x.beginPath();x.arc(px,py,r,0,7);x.fill();
    if(mode==='haadf'&&i%3===0){x.fillStyle='rgba(255,255,255,.95)';x.beginPath();x.arc(px,py,r*.55,0,7);x.fill()}})}
const stemImg=document.createElement('canvas');stemImg.width=256;stemImg.height=192;drawParticles(stemImg.getContext('2d'),256,192,'haadf',3);
const stemS=mkScr((x,p)=>{const h=Math.floor(p*192);if(h>0)x.drawImage(stemImg,0,0,256,h,0,0,256,h);x.fillStyle='#fff';x.font='9px sans-serif';x.fillText('HAADF · 200 kV',6,186)});
const sprF=u=>.5+.45/(1+Math.exp(-(u-.46)*40))-.82*gs(u,.69,.03,1);
const sprS=mkScr((x,p)=>{plot(x,sprF,p,'#7be0a6','Incident angle (°)','Reflectivity');x.fillStyle='#fff';x.font='10px sans-serif';x.fillText('θ = '+(45+35*p).toFixed(1)+'°',170,26)});
const dlsF=u=>.04+.96/(1+Math.exp((u-.45)*12));
const dlsS=mkScr((x,p)=>plot(x,dlsF,p,'#ffb347','Delay time τ (log scale)','Correlation g₂ − 1'));
const headFrame=(g,x0,yArm,w)=>add(g,box(.5,yArm-.2,.5,0x59636f,0,yArm/2+.2,-1.3,.5,.4),box(w,.3,1.8,0x59636f,0,yArm,-.5,.5,.4));

/* ---------------------------- STEM ---------------------------- */
function buildSTEM(){
  part('base','Plinth & console desk','Vibration-damped platform for the column and a desk for the operator.','Needs a room with very low vibration, stray magnetic fields and temperature drift.',[0,-1,0],false,g=>add(g,box(3.4,.5,3.4,DARK,0,.25,0,.2,.6),box(2.8,.8,2.0,DARK,4.2,.4,0,.2,.6)));
  part('eels','EELS spectrometer & camera','A magnetic prism spreads electrons by the energy they lost inside the sample.','Energy resolution about 0.3–1 eV; reveals elements, bonding and thickness.',[2.8,-.2,1.6],false,g=>add(g,box(1.3,.8,1.3,0x2d3a4a,0,1.0,0,.5,.5),box(1.32,.1,1.32,TEAL,0,1.0,0,.4,.3),box(.9,.5,.9,0x3a4756,1.4,.9,0,.4,.5),cyl(.28,.28,.4,0x7e8a96,0,1.6,0,.8,.3)));
  part('adf','HAADF & bright-field detectors','Annular detector collects electrons scattered to high angles; a central disc collects the unscattered beam.','HAADF brightness grows with atomic number Z (about Z^1.7) and thickness.',[0,-.3,2.6],false,g=>add(g,cyl(.28,.28,2.5,0x7e8a96,0,2.65,0,.8,.3),tor(.45,.1,0xc0392b,0,3.5,0,.4,.4),cyl(.2,.2,.25,0xe0a030,0,2.9,0,.5,.4)));
  part('eds','EDS X-ray detector','Silicon-drift detector next to the sample collects characteristic X-rays emitted by each element.','Gives elemental maps and line scans with about 1 nm spatial resolution.',[-2.8,.8,0],false,g=>{
    const c=cyl(.12,.32,1.45,0x8a95a1,-1.7,4.97,0,.7,.3);aim(c,V3(-2.4,5.17,0),V3(-1.0,4.77,0));g.add(c)});
  part('holder','Specimen holder','Side-entry rod that carries the thin sample into the objective lens.','Sample thinner than about 100 nm on a 3 mm grid.',[3.2,.8,0],false,g=>{
    const r=cyl(.12,.12,4,0xb8c0c8,2,4.5,0,.9,.25),h=cyl(.28,.28,.9,0x2b2b2b,3.9,4.5,0);r.rotation.z=h.rotation.z=Math.PI/2;add(g,r,h,box(.8,.8,.8,0x6f7a86,1.3,4.5,0,.6,.3),cyl(.18,.18,.02,0xd9a441,0,4.5,0,.9,.2))});
  part('obj','Objective (probe-forming) lens','Focuses the beam to a probe smaller than 0.1 nm; the sample sits inside the lens gap.','Aberration correctors can shrink the probe to about 50 pm.',[0,1.4,-2.4],true,g=>add(g,cyl(1,1,1.2,0x3a4756,0,4.5,0,.6,.35),cyl(1.03,1.03,.1,TEAL,0,4.5,0,.4,.3)));
  part('coils','Scan coils','Deflect the focused probe so that it rasters across the sample.','Scan is synchronised pixel by pixel with the detector signal.',[0,2.6,0],true,g=>add(g,cyl(.28,.28,.9,0x7e8a96,0,5.5,0,.8,.3),tor(.55,.14,COPPER,0,5.35,0,.7,.35),tor(.55,.14,COPPER,0,5.62,0,.7,.35)));
  part('cond','Condenser lenses','Set probe size and current.','Smaller probe means better resolution but less signal.',[0,3.6,0],true,g=>add(g,cyl(.28,.28,1.0,0x7e8a96,0,6.5,0,.8,.3),cyl(.8,.8,.5,0x3a4756,0,6.3,0,.6,.35),cyl(.83,.83,.08,TEAL,0,6.3,0,.4,.3)));
  part('gun','Electron gun','Field-emission gun gives a bright, narrow beam at 60–300 kV.','Very small energy spread (about 0.3–0.7 eV) is needed for good EELS.',[0,4.6,0],true,g=>{
    add(g,cyl(.65,.65,1.0,0x2d3a4a,0,7.4,0,.5,.4),cyl(.67,.67,.1,TEAL,0,7.1,0,.4,.3),mesh(new THREE.SphereGeometry(.5,24,16),0x394a5c,0,7.9,0,.5,.4));const c=cyl(.1,.1,1.8,0x151515,.9,8.2,0,.1,.7);c.rotation.z=Math.PI/3;g.add(c)});
  part('mon','Console & display','Shows the HAADF image, spectra and element maps as they are acquired.',MON_INFO,[2.4,.8,1.8],false,g=>monitor(g,4.2,stemS.tex,-.35,.24));
  const FX=newFX(),b=[0,1,2].map(()=>bm(0x66d9ff,.03)),sc=[0,1].map(()=>bm(0xffb347,.02,.5)),xr=bm(0xffe066,.015,.8),dt=dotsMk(FX,40,0x9be8ff,.11);FX.add(...b,...sc,xr);
  const G=V3(0,7,0),Cc=V3(0,5.5,0),BF=V3(0,2.95,0);
  function run(t){const p=(t*.1)%1,S=V3(Math.sin(t*14)*.15,4.5,(p*2-1)*.15);sg(b[0],G,Cc);sg(b[1],Cc,S);sg(b[2],S,BF);
    sg(sc[0],S,V3(.45,3.5,0));sg(sc[1],S,V3(-.45,3.5,0));sg(xr,S,V3(-1.0,4.77,0));xr.material.opacity=.3+.6*Math.abs(Math.sin(t*9));along(dt,[G,Cc,S,BF],t,.7);stemS.set(p)}
  return {FX,run,show:()=>stemS.set(1),steps:[
    ['gun','Electron gun','A field-emission tip gives a bright electron beam accelerated to 60–300 kV.'],
    ['cond','Condenser lenses','Lenses demagnify the beam into a fine probe.'],
    ['coils','Scan coils','The probe is scanned across the thin sample, one pixel at a time.'],
    ['obj','Objective lens','Focuses the probe to below 0.1 nm on the sample.'],
    ['eds','EDS detector','X-rays (yellow) produced at each pixel identify the elements present.'],
    ['adf','HAADF and BF detectors','Electrons scattered to high angles (orange) form the Z-contrast image; the unscattered beam hits the bright-field detector.'],
    ['eels','EELS spectrometer','Energy lost by transmitted electrons gives elements and bonding for the same pixel.']]}
}

/* ---------------------------- STM ---------------------------- */
function buildSTM(){
  const A={};
  part('base','Bench','Solid bench for the microscope and electronics.','',[0,-1,0],false,g=>benchTop(g,9,0));
  part('isol','Vibration isolation (springs & plate)','Soft springs and an eddy-current damped plate stop building vibrations reaching the tip.','Vibration must be well below 0.01 nm at the tip.',[0,-.5,2.2],false,g=>{
    [[-1.2,-.8],[1.2,-.8],[-1.2,.8],[1.2,.8]].forEach(a=>add(g,cyl(.08,.08,.35,0xb0b8c0,a[0],.74,a[1],.8,.3)));add(g,box(3,.15,2.2,0x59636f,0,.99,0,.6,.35))});
  part('sample','Conductive sample','Atomically flat conductive sample (graphite, Au(111) or a metal crystal) with nanoparticles on it.','Samples must conduct electricity; often cleaned in ultra-high vacuum.',[-2.6,.9,1.5],false,g=>{
    add(g,box(1.4,.4,1.4,0x6f7a86,0,1.265,0,.7,.3),box(.9,.1,.9,0x2c3540,0,1.52,0,.3,.5));for(let i=0;i<5;i++)for(let j=0;j<5;j++)add(g,mesh(new THREE.SphereGeometry(.035,10,8),0xd9a441,-.24+i*.12,1.59,-.24+j*.12,.9,.25))});
  part('tip','Tip','An atomically sharp tungsten or Pt–Ir wire; the last atom does the imaging.','Tip is brought within about 0.5–1 nm; tunnelling current ∝ e^(−2κd).',[1.2,1.6,1.8],false,g=>{
    A.tipg=new THREE.Group();g.add(A.tipg);add(A.tipg,cyl(.07,0,.4,0xdedede,0,1.84,0,.9,.2),cyl(.12,.12,.3,0x888888,0,2.19,0,.7,.3))});
  part('scanner','Piezo scanner tube','Segmented piezo tube bends to move the tip in X, Y and Z with picometre steps.','Applying voltage to the four outer electrodes scans; the inner electrode controls Z.',[0,1.6,2],false,g=>{
    add(g,cyl(.28,.28,1.9,0x2f7f96,0,3.29,0,.4,.4));for(let k=0;k<4;k++){const a=k*Math.PI/2;add(g,box(.04,1.5,.2,0xd9a441,Math.sin(a)*.29,3.29,Math.cos(a)*.29,.8,.3))}});
  part('head','Microscope frame','Rigid, compact frame so the tip and sample move together.','Small, stiff frames have high resonance frequency.',[0,2.4,-2.2],false,g=>headFrame(g,0,4.4,2.0));
  part('pre','Current preamplifier','Converts the tiny tunnelling current into a measurable voltage close to the tip.','Gain about 10⁹ V/A for currents of 0.01–10 nA.',[1.6,1.2,-1.5],false,g=>{
    add(g,box(.7,.5,.6,0x3a4450,1.2,4.1,-.45,.4,.5));const c=cyl(.03,.03,1.4,0x111111,.6,3.6,-.2,.1,.7);c.rotation.z=Math.PI/3;g.add(c)});
  part('ctrl','Controller & display','Feedback electronics hold the current constant by moving Z; the screen plots the surface.',MON_INFO,[2.6,.5,1.6],false,g=>{add(g,box(1.4,.5,1.0,0x3a4450,3.3,.8,1.5,.3,.5));monitor(g,3.2,stmS.tex,-.45,0)});
  const FX=newFX(),tun=bm(0x66d9ff,.02,.9),gl=new THREE.Mesh(new THREE.SphereGeometry(.06,12,10),new THREE.MeshBasicMaterial({color:0xcfffff,transparent:true,opacity:.9})),dt=dotsMk(FX,14,0xbff6ff,.09);FX.add(tun,gl);
  function run(t){const p=(t*.1)%1,sx=Math.sin(t*12)*.3,sz=(p*2-1)*.3,h=.5+.5*Math.cos(sx*52)*Math.cos(sz*52);
    A.tipg.position.set(sx,.05*h,sz);const a=V3(sx,1.64+.05*h,sz),b=V3(sx,1.585,sz);sg(tun,a,b);gl.position.copy(a);gl.scale.setScalar(.8+.4*h);along(dt,[b,a],t,2.2);stmS.set(p)}
  return {FX,run,show:()=>stmS.set(1),steps:[
    ['tip','Sharp tip','The tip is brought within about 1 nm of the surface without touching it.'],
    ['sample','Bias voltage','A small bias (e.g. 0.1 V) lets electrons tunnel across the gap, giving a current of a few nA.'],
    ['scanner','Piezo scanner','The scanner moves the tip line by line over the surface.'],
    ['pre','Preamplifier','The very small current is amplified.'],
    ['ctrl','Feedback and image','Feedback keeps the current constant by moving the tip up and down; those Z movements are drawn as an atomic-scale map.']]}
}

/* ---------------------------- SNOM ---------------------------- */
function buildSNOM(){
  const A={};
  part('base','Anti-vibration bench','The probe hovers only a few nanometres above the sample, so vibration must be blocked.','',[0,-1,0],false,g=>benchTop(g,9,0));
  part('stand','Stage platform with piezo scanner','Raised platform with a window so light can be collected from below; carries the XY piezo scanner.','Scan range typically 50–100 µm.',[0,-.2,2.8],false,g=>{
    [-1.1,1.1].forEach(x=>add(g,cyl(.2,.2,1.3,0x59636f,x,1.2,0,.6,.4)));add(g,box(1.0,.15,1.6,0x59636f,-.9,1.9,0,.6,.35),box(1.0,.15,1.6,0x59636f,.9,1.9,0,.6,.35),box(.8,.15,.4,0x59636f,0,1.9,.6,.6,.35),box(.8,.15,.4,0x59636f,0,1.9,-.6,.6,.35))});
  part('sample','Sample on glass slide','Nanoparticles or a thin film on a thin glass slide so light can pass through.','Typical slide thickness 0.15 mm.',[-2.8,1.0,1.2],false,g=>{
    A.slide=new THREE.Group();g.add(A.slide);A.slide.add(glass(box(1.0,.04,.7,0xaee6ff,0,2.0,0,.2,.1),.5));for(let i=0;i<7;i++)add(A.slide,mesh(new THREE.SphereGeometry(.03,10,8),0xd9a441,-.3+(i%4)*.2,2.05,-.2+Math.floor(i/4)*.3,.9,.25))});
  part('probe','Near-field probe & tuning fork','Tapered optical fibre coated with metal and an aperture of about 50–100 nm at the apex; a tuning fork senses the distance.','Shear-force feedback keeps the tip 5–10 nm above the surface.',[0,1.8,2.2],false,g=>{
    add(g,cyl(.12,0,.5,0xd4af37,0,2.35,0,.95,.2),cyl(.07,.07,1.5,0xcfd6de,0,3.35,0,.3,.4),box(.3,.45,.08,0xdddddd,.3,2.9,0,.6,.3),cyl(.12,.12,.6,0x888888,0,4.35,0,.6,.4))});
  part('laser','Laser & fibre','Laser light is coupled into the fibre that feeds the probe.','Visible laser (e.g. 532 or 633 nm); the aperture passes only about 10⁻⁴ of the light.',[-3,1.4,0],false,g=>{
    add(g,box(.8,.5,.5,0x222222,-2.3,4.1,0,.4,.5),mesh(new THREE.SphereGeometry(.07,10,8),0x44ff66,-1.9,4.1,0));const c=cyl(.05,.05,1.9,0x222222,-.95,4.1,0);c.rotation.z=Math.PI/2;g.add(c)});
  part('obj','Collection objective','Microscope objective below the sample gathers the light that passes through.','High numerical aperture (about 1.3) collects as much light as possible.',[0,-.2,-2.4],true,g=>add(g,cyl(.2,.32,.9,0x2b2b2b,0,1.35,0,.5,.4),cyl(.33,.33,.08,TEAL,0,1.1,0,.4,.3),cyl(.2,.2,.34,0x888888,0,.73,0,.7,.3)));
  part('apd','Detector (APD / PMT)','Avalanche photodiode that counts single photons.','Filters block laser light when measuring fluorescence.',[2.6,.5,0],false,g=>add(g,box(.9,.3,.9,0x2f7f96,0,.71,0,.4,.4),box(.5,.1,.5,0xaaaaaa,0,.9,0,.6,.3)));
  part('head','Scan head frame','Holds the probe stationary above the moving sample.','',[0,2.4,-2.4],false,g=>headFrame(g,0,4.75,4.6));
  part('ctrl','Controller & display','Records topography and optical signal at every pixel.',MON_INFO,[2.6,.5,1.6],false,g=>{add(g,box(1.4,.5,1.0,0x3a4450,3.3,.8,1.5,.3,.5));monitor(g,3.2,snomS.tex,-.45,0)});
  const FX=newFX(),b1=bm(0x44ff66,.025),b2=bm(0x44ff66,.025),b4=bm(0x44ff66,.03,.5),cn=new THREE.Mesh(new THREE.CylinderGeometry(.03,.3,.3,16,1,true),new THREE.MeshBasicMaterial({color:0x44ff66,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide})),
   gl=new THREE.Mesh(new THREE.SphereGeometry(.07,12,10),new THREE.MeshBasicMaterial({color:0xccffd5})),dt=dotsMk(FX,24,0xaaffbb,.1);cn.position.set(0,1.95,0);FX.add(b1,b2,b4,cn,gl);
  const Lp=V3(-1.9,4.1,0),T1=V3(0,4.1,0),Ap=V3(0,2.1,0),Ob=V3(0,1.8,0),Ap2=V3(0,.9,0);gl.position.copy(Ap);
  function run(t){const p=(t*.1)%1;A.slide.position.set(Math.sin(t*12)*.25,0,(p*2-1)*.25);sg(b1,Lp,T1);sg(b2,T1,Ap);sg(b4,Ob,Ap2);gl.scale.setScalar(.8+.4*Math.sin(t*9));along(dt,[Lp,T1,Ap,Ob,Ap2],t,.6);snomS.set(p)}
  return {FX,run,show:()=>snomS.set(1),steps:[
    ['laser','Laser and fibre','Laser light travels along the optical fibre.'],
    ['probe','Near-field probe','The tapered, metal-coated tip has an aperture far smaller than the wavelength; light leaks out only there.'],
    ['sample','Scanned sample','The sample is scanned under the probe while the tuning fork keeps the tip a few nm above it.'],
    ['obj','Collection objective','Light that passes through the sample is collected from below.'],
    ['apd','Detector','Photons are counted at every pixel.'],
    ['ctrl','Two images','Topography and optical images are recorded together, with resolution of 50–100 nm instead of about 250 nm.']]}
}

/* ---------------------------- SICM ---------------------------- */
function buildSICM(){
  const A={};
  part('base','Bench','Vibration-damped bench.','',[0,-1,0],false,g=>benchTop(g,9,0));
  part('stage','XY piezo stage','Moves the dish under the stationary pipette.','Typical range 100 µm.',[0,-.4,2.6],false,g=>add(g,box(2.6,.4,2.2,0x59636f,0,.76,0,.6,.35),box(2.62,.05,2.22,TEAL,0,.98,0,.4,.3)));
  part('dish','Petri dish with electrolyte','Glass-bottom dish filled with a conductive salt solution (e.g. PBS).','Ions must be able to flow; so the sample must be in liquid.',[0,.6,2.6],true,g=>add(g,glass(cyl(1.3,1.3,.7,0xbfe6f0,0,1.31,0,.2,.1),.35),glass(cyl(1.22,1.22,.6,0x6fb7e0,0,1.26,0,0,.2),.35)));
  part('cell','Sample (cell or nanostructure)','A soft living cell, membrane or nanoparticle film at the bottom of the dish.','Soft samples are not deformed because the pipette never touches them.',[-2.6,1.2,.8],false,g=>{
    const c=mesh(new THREE.SphereGeometry(.35,24,16),0xe57fa0,0,1.0,0,.1,.6);c.scale.y=.4;g.add(c)});
  part('pip','Nanopipette & Z piezo','Glass capillary pulled to a tip radius of 20–100 nm and filled with electrolyte; a Z piezo moves it up and down.','Tip radius sets the resolution (about 1–3 times the radius).',[0,1.8,-2],false,g=>{
    A.pip=new THREE.Group();g.add(A.pip);A.pip.add(glass(cyl(.12,.12,1.6,0xdff3ff,0,3.02,0,.1,.1),.45),glass(cyl(.12,.015,1.0,0xdff3ff,0,1.72,0,.1,.1),.45),cyl(.02,.02,2.6,0xb8c0c8,0,2.9,0,.9,.2),cyl(.3,.3,.6,0x2f7f96,0,4.12,0,.4,.4))});
  part('elec','Bath electrode (Ag/AgCl)','Second electrode in the bath; the ion current flows between it and the electrode inside the pipette.','A constant voltage (about 100–200 mV) drives the current.',[2.8,.8,0],false,g=>add(g,cyl(.03,.03,1.6,0xdddddd,1.0,1.7,0,.9,.2),box(.2,.2,.2,0x333333,1.0,2.55,0)));
  part('head','Scan head frame','Holds the pipette above the dish.','',[0,2.4,-2.6],false,g=>headFrame(g,0,4.9,3.4));
  part('amp','Current amplifier & display','Patch-clamp amplifier measures picoampere-level ion currents; display shows the topography.',MON_INFO,[2.6,.5,1.8],false,g=>{add(g,box(1.2,.7,1.0,0x3a4450,2.6,.91,1.4,.3,.5));monitor(g,3.8,sicmS.tex,-.45,0)});
  const FX=newFX(),dt=dotsMk(FX,30,0xffd24a,.1);
  function run(t){const p=(t*.1)%1,sx=Math.sin(t*2)*.5,sz=(p*2-1)*.3,h=Math.exp(-(sx*sx+sz*sz)/.12),y=h*.15+.08*Math.abs(Math.sin(t*8));A.pip.position.set(sx,y,sz);
    along(dt,[V3(sx,2.6,sz),V3(sx,1.24+y,sz),V3(sx+.35,1.1,sz),V3(1.0,1.15,0)],t,.6);sicmS.set(p)}
  return {FX,run,show:()=>sicmS.set(1),steps:[
    ['dish','Electrolyte bath','The sample sits in a salt solution that conducts ions.'],
    ['elec','Electrodes','A voltage between the two Ag/AgCl electrodes drives an ion current (yellow dots) through the pipette tip.'],
    ['pip','Nanopipette approaches','When the tip is about one tip-radius from the surface the current drops slightly; the Z piezo stops there.'],
    ['cell','Hopping scan','The pipette retracts, moves sideways and approaches again; each stop height gives one pixel.'],
    ['amp','Topography map','Stop heights are plotted as a 3D surface without ever touching the sample.']]}
}

/* ---------------------------- SThM (built from the AFM model) ---------------------------- */
function buildSThM(){
  const r=buildAFM(),Q=id=>byId(id),ed=(id,n,f,s)=>{const p=Q(id);p.name=n;p.func=f;p.spec=s};
  ed('cant','Thermal probe (resistive tip)','Cantilever with a tiny metal resistor at its apex. The tip is heated by a current and cools when it touches a material that conducts heat well.','Pd or Pt resistive element; probe resistance 100 Ω–1 kΩ; resolution 10–100 nm.');
  ed('laser','Contact laser','The usual AFM laser detects contact so the probe can scan with a steady force.','');ed('pd','Photodetector','Reads the cantilever deflection for force control.','');
  ed('ctrl','Thermal map display','Shows topography and the thermal map recorded together.','Colour represents tip temperature or thermal conductance.');ed('piezo','Piezo scanner','Moves the sample line by line under the heated tip.','');
  part('bridge','Wheatstone bridge & heating circuit','The probe is one arm of a bridge. Current heats the tip and its changing resistance is the signal.','Temperature resolution about 10 mK.',[2.8,.9,-1.6],false,g=>add(g,box(1.0,.5,.8,0x3a4450,1.2,.85,-1.6,.4,.5),box(1.02,.08,.82,0xe0653a,1.2,.85,-1.6)));
  P.forEach(p=>p.g.traverse(o=>{if(o.material&&o.material.map===afmS.tex){o.material.map=sthmS.tex}}));
  const hot=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),new THREE.MeshBasicMaterial({color:0xff7a2a,transparent:true,opacity:.9}));hot.position.set(.85,-.34,0);Q('cant').g.children[1].add(hot);
  return {FX:r.FX,run:t=>{r.run(t);hot.scale.setScalar(1+.25*Math.sin(t*6));sthmS.set((t*.1)%1)},show:()=>sthmS.set(1),steps:[
    ['bridge','Heated probe','A current heats the resistive tip above room temperature.'],
    ['cant','Tip in contact','The hot tip touches the surface; the more heat the material conducts away, the cooler the tip becomes.'],
    ['piezo','Scanning','The sample is rastered under the tip.'],
    ['pd','Force control','The laser and photodetector keep the contact force constant, as in AFM.'],
    ['ctrl','Thermal map','The bridge signal is plotted next to topography: cool = high thermal conductivity, hot = low.']]}
}

/* ---------------------------- SPR ---------------------------- */
function buildSPR(){
  const A={},R=2.4,Y=3.2,piv=(g,r)=>{const p=new THREE.Group();p.position.y=Y;p.rotation.z=r;g.add(p);return p},ph0=45*rad;
  part('base','Optical bench','Stable bench for the optics, pump and computer.','',[0,-1,0],false,g=>benchTop(g,11,0));
  part('prism','Glass prism','Couples light into the gold film at an angle above the critical angle (Kretschmann set-up).','High-index glass, n ≈ 1.5–1.8.',[0,1.2,-2.2],false,g=>{
    const p=glass(mesh(new THREE.CylinderGeometry(.9,.9,1.0,3),0x9fd3ff,0,2.75,0,.2,.1),.45);p.rotation.x=Math.PI/2;add(g,p,cyl(.2,.4,1.3,0x59636f,0,1.2,0,.6,.4))});
  part('chip','Gold sensor chip','Glass slide with a 50 nm gold film. Surface plasmons live on the gold surface and feel anything binding to it.','Often coated with a layer where molecules or nanoparticles bind.',[0,2.4,2.2],false,g=>add(g,glass(box(1.6,.05,.9,0xcfe9f5,0,3.175,0,.2,.1),.6),box(1.55,.015,.85,0xd4af37,0,3.2,0,.95,.2)));
  part('flow','Flow cell & tubing','Microfluidic channel on the chip; the sample flows over the gold film.','Volume of a few microlitres; flow 5–50 µL/min.',[0,3.2,0],false,g=>{
    add(g,box(1.0,.3,.5,0x59636f,0,3.4,0,.5,.4));const a=cyl(.06,.06,2.8,0xbbbbbb,2.0,3.45,.15,.2,.5),b=cyl(.06,.06,1.5,0xbbbbbb,-1.25,3.45,-.15,.2,.5);a.rotation.z=b.rotation.z=Math.PI/2;add(g,a,b)});
  part('pump','Pump & sample vial','Syringe or peristaltic pump delivers buffer and sample at a steady rate.','Constant flow avoids refractive-index and pressure artefacts.',[3,.4,1.8],false,g=>add(g,box(1.4,.9,1.0,0x3a4450,3.4,1.0,.15,.3,.5),box(1.42,.1,1.02,0xe0653a,3.4,1.0,.15),cyl(.06,.06,2.0,0xbbbbbb,3.4,2.45,.15,.2,.5)));
  part('src','Light source & polariser','Monochromatic p-polarised light (laser diode or LED, about 650–850 nm); only p-polarised light excites surface plasmons.','Light is focused on the gold film from the glass side.',[-2.6,.8,0],false,g=>{
    A.pS=piv(g,ph0);add(A.pS,box(.8,.5,.5,0x222222,-(R+.4),0,0,.4,.5),cyl(.3,.3,.04,0xcfd6de,-(R-.3),0,0,.6,.3));A.pS.children[1].rotation.z=Math.PI/2;add(A.pS,mesh(new THREE.SphereGeometry(.08,10,8),0xff3322,-(R-.05),0,0))});
  part('det','Detector (photodiode array)','Measures the reflected light intensity for each angle.','The resonance shows up as a dark dip in the reflected light.',[2.6,.8,0],false,g=>{
    A.pD=piv(g,-ph0);add(A.pD,box(.9,.6,.6,0x2f7f96,R+.4,0,0,.4,.4),box(.1,.45,.45,0xdddddd,R-.02,0,0,.6,.3))});
  part('mon','Computer & sensorgram','Software shows the reflectivity curve and the sensorgram (response against time).',MON_INFO,[2.4,.8,1.8],false,g=>monitor(g,4.9,sprS.tex,-.4,0));
  const FX=newFX(),b1=bm(0xff3322,.03),b2=bm(0xff3322,.03),ev=new THREE.Mesh(new THREE.SphereGeometry(.4,16,12),new THREE.MeshBasicMaterial({color:0x66ccff,transparent:true,opacity:.1,depthWrite:false})),dt=dotsMk(FX,26,0xff9a8a,.1),O=V3(0,Y,0);ev.scale.set(1.3,.12,.9);ev.position.set(0,Y+.05,0);FX.add(b1,b2,ev);
  function run(t){const p=(t*.1)%1,ph=(90-(45+35*p))*rad,c=Math.cos(ph),s=Math.sin(ph);A.pS.rotation.z=ph;A.pD.rotation.z=-ph;
    const S=V3(-(R-.1)*c,Y-(R-.1)*s,0),D=V3((R-.1)*c,Y-(R-.1)*s,0),Rf=sprF(p);sg(b1,S,O);sg(b2,O,D);b2.material.opacity=.12+.85*Rf;ev.material.opacity=.15+.7*(1-Rf);along(dt,[S,O,D],t,.7);sprS.set(p)}
  return {FX,run,show:()=>sprS.set(1),steps:[
    ['src','Light source','p-polarised monochromatic light is shone on the gold film from inside the prism.'],
    ['prism','Prism','The light is totally internally reflected, creating an evanescent field (blue) that reaches into the gold.'],
    ['chip','Gold film','At one special angle the evanescent field excites surface plasmons and energy is taken from the reflected beam.'],
    ['flow','Flow cell','Molecules or nanoparticles that bind to the surface change the refractive index near the gold.'],
    ['det','Detector','The reflected intensity drops sharply (dip) at the resonance angle.'],
    ['mon','Reading the signal','Binding moves the resonance angle; plotted against time this is the sensorgram.']]}
}

/* ---------------------------- DLS ---------------------------- */
function buildDLS(){
  part('base','Bench & optical tray','Stable bench carrying the sealed optics.','',[0,-1,0],false,trayPart);
  part('cover','Instrument cover','Keeps out dust and stray light.','',[0,4,0],true,coverPart);
  part('laser','Laser','Red laser (typically 633 nm) illuminates the sample.','He-Ne or diode laser, a few mW.',[-2.6,1.8,1.5],false,g=>add(g,cyl(.25,.25,1.2,0x222222,-3.0,1.3,0,.4,.5),mesh(new THREE.SphereGeometry(.09,10,8),0xff3322,-2.35,1.3,0)));
  part('optics','Attenuator & focusing lens','A filter wheel adjusts laser power; a lens focuses the beam in the cuvette.','Too much light saturates the detector; too little gives noisy results.',[-1.4,2.4,2],false,g=>{
    const d=cyl(.4,.4,.06,0x777777,-1.7,1.3,0,.5,.4);d.rotation.z=Math.PI/2;const l=glass(mesh(new THREE.SphereGeometry(.3,24,16),0xaee6ff,-1.1,1.3,0,.2,.1),.5);l.scale.x=.4;add(g,d,l)});
  part('cell','Cuvette in temperature-controlled holder','Dilute nanoparticle dispersion in a cuvette; a Peltier block keeps the temperature fixed.','Viscosity and temperature must be known exactly.',[0,2.0,2.6],false,g=>add(g,box(1.4,.35,1.4,0x59636f,0,.98,0,.5,.4),glass(box(.5,.9,.5,0xbfe6f0,0,1.6,0,.2,.1),.3),glass(box(.42,.6,.42,0xd98aa0,0,1.45,0,0,.2),.8)));
  part('apd','Detector (APD) at 90°','Counts scattered photons with nanosecond time resolution.','Many instruments also have a 173° backscatter detector.',[0,.8,-2.8],false,g=>{const t=cyl(.18,.18,.8,0x333333,0,1.3,-1.4);t.rotation.x=Math.PI/2;add(g,t,box(.7,.6,.6,0x2f7f96,0,1.3,-1.95,.4,.4))});
  part('trap','Beam stop','Absorbs the transmitted beam.','',[2.2,1.2,0],false,g=>add(g,box(.5,.5,.5,0x111111,2.9,1.3,0,.1,.7)));
  part('mon','Correlator & computer','Correlates the intensity signal and calculates size distributions.',MON_INFO,[2.4,.8,2],false,g=>{add(g,box(1.2,.5,1.0,0x3a4450,4.0,.95,1.3,.3,.5));monitor(g,5.4,dlsS.tex,-.5,0)});
  const FX=newFX(),bi=bm(0xff3030,.03),bo=bm(0xff3030,.03),sc=bm(0xff7070,.02,.6),N=22,dt=dotsMk(FX,N,0xe8a0b0,.09),q=Array.from({length:N},()=>[(Math.random()-.5)*.35,1.2+Math.random()*.5,(Math.random()-.5)*.35]);
  FX.add(bi,bo,sc);const Lp=V3(-2.35,1.3,0),Cp=V3(0,1.3,0),Tp=V3(2.65,1.3,0),Ap=V3(0,1.3,-1.7);
  function run(t){const p=(t*.1)%1,a=dt.geometry.attributes.position;sg(bi,Lp,Cp);sg(bo,Cp,Tp);sg(sc,Cp,Ap);sc.material.opacity=.15+.75*Math.abs(Math.sin(t*23)*Math.sin(t*7.1));
    q.forEach((s,i)=>{s[0]=Math.max(-.18,Math.min(.18,s[0]+(Math.random()-.5)*.03));s[1]=Math.max(1.2,Math.min(1.7,s[1]+(Math.random()-.5)*.03));s[2]=Math.max(-.18,Math.min(.18,s[2]+(Math.random()-.5)*.03));a.setXYZ(i,s[0],s[1],s[2])});a.needsUpdate=true;dlsS.set(p)}
  return {FX,run,show:()=>dlsS.set(1),steps:[
    ['laser','Laser','A laser beam passes through the sample.'],
    ['optics','Attenuator and lens','The beam is adjusted and focused in the cuvette.'],
    ['cell','Brownian motion','Particles in the liquid jiggle randomly. Small particles move quickly, large ones slowly.'],
    ['apd','Detector','Scattered light interferes and its intensity flickers (speckle).'],
    ['mon','Correlation function','The correlator measures how quickly the flicker fades. Fast decay means small particles; the Stokes–Einstein equation converts it to a hydrodynamic diameter.']]}
}

/* ---------- registry additions ---------- */
Object.assign(REG,{
 stem:{n:'STEM',full:'Scanning Transmission Electron Microscope',build:buildSTEM,x:0,def:[1,4,0],cam:[11,6.5,10],about:[
  ['Principle','A sub-nanometre electron probe is scanned across a thin sample. Detectors behind the sample record scattered electrons, X-rays and energy loss at each pixel.'],
  ['What it tells you','Atomic-resolution Z-contrast images (HAADF), element maps (EDS), bonding and oxidation state (EELS).'],
  ['For nanoparticles','Core–shell structure, alloy distribution, single atoms on supports, composition of individual particles.'],
  ['Limits','Needs very thin samples and a stable high-end instrument; beam damage and contamination.']]},
 stm:{n:'STM',full:'Scanning Tunnelling Microscope',build:buildSTM,x:0,def:[0,2.4,0],cam:[8,5.5,10],about:[
  ['Principle','A sharp metal tip is held about 1 nm above a conductive surface. A small bias makes electrons tunnel across the gap; the current changes extremely fast with distance.'],
  ['What it tells you','Individual atoms and defects, local electronic structure (dI/dV spectra).'],
  ['For nanoparticles','Single metal or semiconductor nanoparticles and clusters on conductive substrates, their height and electronic states.'],
  ['Limits','Sample must conduct; usually needs a very clean surface and often ultra-high vacuum.']]},
 snom:{n:'SNOM',full:'Scanning Near-field Optical Microscope',build:buildSNOM,x:0,def:[0,2.6,0],cam:[8,5.5,10],about:[
  ['Principle','Light is squeezed through an aperture much smaller than its wavelength and held a few nm above the sample, so the near field is used and the diffraction limit is beaten.'],
  ['What it tells you','Optical images with 50–100 nm resolution plus topography, fluorescence and local near-field strength.'],
  ['For nanoparticles','Plasmonic hot spots, local field enhancement and optical response of single particles.'],
  ['Limits','Very little light passes the aperture; tip wear; topography can leak into the optical image.']]},
 sicm:{n:'SICM',full:'Scanning Ion Conductance Microscope',build:buildSICM,x:0,def:[0,2.4,0],cam:[8,5.5,10],about:[
  ['Principle','A nanopipette filled with electrolyte scans just above a sample in liquid. The ion current through its tip drops slightly when the tip comes close, so the surface is found without touching it.'],
  ['What it tells you','Topography of soft samples in liquid, local ion conductance and surface charge.'],
  ['For nanoparticles','Nanoparticle films, nanopores and cells treated with nanoparticles, in their natural liquid environment.'],
  ['Limits','Needs conductive liquid; slow; pipette can clog.']]},
 sthm:{n:'SThM',full:'Scanning Thermal Microscope',build:buildSThM,x:0,def:[0,2.5,0],cam:[8,5.5,10],about:[
  ['Principle','An AFM-type probe with a tiny heated resistor at the tip scans the surface. The tip temperature changes with how well the sample conducts heat.'],
  ['What it tells you','Thermal conductivity contrast, hot spots and temperature maps together with topography, at 10–100 nm resolution.'],
  ['For nanoparticles','Heat transport in nanocomposites, thermal interfaces and nanoparticle-filled polymers.'],
  ['Limits','Contact area and humidity affect the signal; calibration is needed for absolute values.']]},
 spr:{n:'SPR',full:'Surface Plasmon Resonance Spectroscopy',build:buildSPR,x:0,def:[0,2.6,0],cam:[8,5.5,10],about:[
  ['Principle','Light totally reflected inside a prism excites surface plasmons in a thin gold film at one specific angle. That angle depends on the refractive index within about 200 nm of the gold.'],
  ['What it tells you','Real-time binding of molecules or nanoparticles to the surface, binding strength and rates, layer thickness.'],
  ['For nanoparticles','Nanoparticle–biomolecule binding, coating of surfaces, sensing. Localised SPR of nanoparticles in solution is measured with UV-Vis.'],
  ['Limits','Needs a reference channel; bulk refractive-index changes and non-specific binding cause artefacts.']]},
 dls:{n:'DLS',full:'Dynamic Light Scattering (Photon Correlation Spectroscopy)',build:buildDLS,x:0,def:[1,1.6,0],cam:[8,6,10],about:[
  ['Principle','Particles in a liquid move randomly (Brownian motion). Scattered laser light flickers, and how fast it flickers gives the diffusion coefficient and so the hydrodynamic size.'],
  ['What it tells you','Hydrodynamic size distribution, polydispersity index (PDI), aggregation and stability over time.'],
  ['For nanoparticles','Quick check of size in the real liquid, shelf life and aggregation; zeta potential is often measured on the same instrument.'],
  ['Limits','Not a microscope: gives no shape. Dust and large particles dominate the signal, and the size is larger than the dry core size.']]}
});

/* ---------- results & interpretation ---------- */
const auXrd=u=>.04+gs(u,.137,.011,.95)+gs(u,.24,.011,.45)+gs(u,.577,.014,.32)+gs(u,.792,.016,.36)+gs(u,.862,.016,.12);
const auUv=u=>.06+gs(u,.44,.075,.8)+.25*Math.exp(-u*7);
const ftirR=u=>.92-gs(u,.17,.06,.5)-gs(u,.31,.012,.2)-gs(u,.656,.012,.55)-gs(u,.722,.012,.4)-gs(u,.819,.015,.5);
const dlsD=u=>gs(u,.445,.075,.9)+gs(u,.9,.06,.12);
const PCT=['0','25','50','75','100'];
const RES={
 sem:{what:'An SEM gives a grey-scale image of the surface.',cap:'Illustration: nanoparticles on a substrate (secondary-electron image).',fig:{t:'img',style:'sem',sb:'200 nm'},items:[
  ['What you see','Brightness shows how many electrons reach the detector from each spot. In secondary-electron mode, edges and slopes look brighter (topography). In backscattered mode, heavier elements look brighter.'],
  ['Axes and scale','There are no numbered axes. Size is read from the scale bar and the data bar (magnification, voltage, e.g. ×20,000, 10 kV). Always measure against the scale bar, never the screen.'],
  ['Typical values','Accelerating voltage 1–30 kV; magnification ×10 to ×300,000; nanoparticles usually 20–500 nm.'],
  ['How to interpret','Measure 100–200 particles (e.g. with ImageJ), plot a histogram and report mean diameter ± standard deviation. Describe shape (spheres, rods, cubes) and whether particles are clustered.'],
  ['Watch out for','Bright streaks mean charging on non-conductive samples. Drying can clump particles that were separate in liquid. A metal coating adds about 2–5 nm.']]},
 afm:{what:'AFM gives a height map plus line profiles.',cap:'Illustration: height map of particles on a flat substrate; colour bar gives height.',fig:{t:'img',style:'height',sb:'500 nm',cb:['12 nm','0 nm']},items:[
  ['What you see','Each pixel is the surface height z at that x,y position, shown in false colour.'],
  ['Axes and scale','x and y are lateral distances (scan size, e.g. 2 × 2 µm); the colour bar gives height (here 0–12 nm). A line profile plots height (nm) against distance (nm).'],
  ['Typical values','Scan sizes 100 nm – 100 µm; height resolution below 0.1 nm; nanoparticle heights 1–100 nm.'],
  ['How to interpret','The height of an isolated particle above the flat substrate is its diameter, and is more reliable than its width. Roughness is given as Ra or Rq from the height data.'],
  ['Watch out for','Tip radius makes particles look wider (tip convolution). Repeated identical shapes mean a damaged tip. Soft particles may be squashed; drift distorts slow scans.']]},
 tem:{what:'A TEM gives a projection image, and a diffraction pattern of the same area.',cap:'Illustration: bright-field image, dark particles on a light background.',fig:{t:'img',style:'tem',sb:'50 nm'},items:[
  ['What you see','Bright-field: dense or thick regions scatter electrons and look dark; thin or empty regions look bright. High-resolution mode shows lattice fringes.'],
  ['Axes and scale','Scale bar and magnification only. For a diffraction pattern (SAED) the distance from the centre spot is inversely proportional to the plane spacing d.'],
  ['Typical values','80–300 kV; resolution 0.1–0.2 nm; lattice spacing of gold (111) is 0.235 nm.'],
  ['How to interpret','Size histogram from 200+ particles. Sharp spots in diffraction mean a single crystal; continuous rings mean many small crystals. Measure fringe spacing and compare with known d-spacings.'],
  ['Watch out for','Beam damage, thick or overlapping regions, and seeing only a tiny fraction of the sample. Drying on the grid can cause aggregation.']]},
 stem:{what:'STEM gives Z-contrast images plus spectra from every pixel.',cap:'Illustration: HAADF image. Heavier regions (cores) appear brighter.',fig:{t:'img',style:'haadf',sb:'20 nm'},items:[
  ['What you see','HAADF: bright = heavier atoms or thicker regions on a dark background. A core–shell particle shows a bright core and a darker shell.'],
  ['Axes and scale','Images use a scale bar. EDS spectra plot X-ray energy (keV) on x and counts on y; Au Mα is at 2.12 keV and Au Lα at 9.71 keV. EELS plots energy loss (eV) against intensity.'],
  ['Typical values','Probe 0.05–0.2 nm; EDS maps with about 1 nm pixels; EELS energy resolution 0.3–1 eV.'],
  ['How to interpret','Overlay element maps to see where each element sits. A line scan across a particle gives a composition profile. Peak positions in the spectrum identify the elements.'],
  ['Watch out for','Contamination builds up during long scans; beam damage; EDS quantification needs standards and thin samples.']]},
 xrd:{what:'An XRD pattern plots how strongly the sample diffracts X-rays at each angle.',cap:'Illustration: gold nanoparticles (fcc), Cu Kα radiation.',fig:{t:'plot',f:auXrd,xl:'2θ (degrees)',yl:'Intensity (counts)',xt:['30','45','60','75','90'],yt:['0','','','','max'],marks:[[.137,'(111)'],[.24,'(200)'],[.577,'(220)'],[.792,'(311)']]},items:[
  ['Axes','x is the diffraction angle 2θ in degrees; y is the number of counted photons (intensity, counts or arbitrary units).'],
  ['Typical values','Scan 10–90° with Cu Kα (λ = 0.154 nm). For fcc gold, peaks appear near 38.2°, 44.4°, 64.6° and 77.5°, indexed as (111), (200), (220), (311).'],
  ['Phase','Peak positions are matched with a reference database (ICDD/JCPDS). Bragg’s law gives the plane spacing: d = λ / (2 sinθ).'],
  ['Crystallite size','Scherrer equation: D = Kλ / (β cosθ), where β is the peak width (FWHM, in radians) and K ≈ 0.9. Broader peaks mean smaller crystallites.'],
  ['Watch out for','Subtract instrument broadening; strain also broadens peaks; D is crystallite size, not necessarily particle size. A broad hump means amorphous material.']]},
 ftir:{what:'An FTIR spectrum shows which infrared frequencies the sample absorbs.',cap:'Illustration: nanoparticles capped with a carboxylate-containing molecule (transmittance).',fig:{t:'plot',f:ftirR,xl:'Wavenumber (cm⁻¹)',yl:'Transmittance (%)',xt:['4000','3100','2200','1300','400'],yt:PCT,col:'#ff7a5c',marks:[[.17,'O–H'],[.656,'C=O',-2],[.722,'COO⁻',16],[.819,'C–O']]},items:[
  ['Axes','x is wavenumber in cm⁻¹ (number of waves per cm, usually drawn from high to low); y is transmittance (%) or absorbance. In transmittance, dips are absorptions.'],
  ['Where bands sit','3600–3200 broad: O–H or N–H. 3000–2850: C–H. 1750–1650: C=O. About 1640: amide or water bend. About 1400: COO⁻. 1300–1000: C–O and C–N. Below 700: metal–oxygen.'],
  ['How to interpret','Match band positions to bonds. Compare the free capping agent with the coated nanoparticles: shifts or missing bands show that the molecule is bound to the surface.'],
  ['Watch out for','Water vapour and CO₂ (about 2350 cm⁻¹) from the air, moisture in the sample and a sloping baseline. FTIR gives no size information.']]},
 uv:{what:'A UV-Vis spectrum plots absorbance against wavelength.',cap:'Illustration: spherical gold nanoparticles in water.',fig:{t:'plot',f:auUv,xl:'Wavelength (nm)',yl:'Absorbance (a.u.)',xt:['300','425','550','675','800'],yt:['0','0.25','0.5','0.75','1.0'],col:'#7be0a6',marks:[[.44,'λmax ≈ 520 nm (SPR)']]},items:[
  ['Axes','x is wavelength in nm (200–800 nm); y is absorbance, A = log₁₀(I₀/I), which has no unit. A = 1 means 10% of light passes through.'],
  ['Typical values','Spherical gold: 515–525 nm. Silver: 400–420 nm. Keep A below about 1 for reliable quantities.'],
  ['Position and shape','A shift of the peak to longer wavelengths (red-shift) suggests bigger particles. A broad peak means a wide size range. A second peak above 600 nm suggests rods or aggregation.'],
  ['Concentration and band gap','Peak height is proportional to concentration (Beer–Lambert law, A = ε·c·l). For semiconductors, the absorption edge gives the band gap using a Tauc plot.'],
  ['Watch out for','Subtract the solvent baseline. Large particles scatter light and add a sloping background.']]},
 snom:{what:'SNOM gives an optical map recorded together with a topography map.',cap:'Illustration: optical signal; bright spots are strong near-field regions.',fig:{t:'img',style:'optical',sb:'1 µm',cb:['high','low']},items:[
  ['What you see','Two images of the same area: topography (height) and optical signal (transmitted, reflected or fluorescence intensity).'],
  ['Axes and scale','x and y are positions in µm (e.g. 5 × 5 µm); colour shows optical intensity. Resolution is about 50–100 nm, set by the aperture.'],
  ['How to interpret','Bright hot spots are strong near fields (plasmonic particles, fluorescent molecules). Compare with the topography to check that bright spots are not just bumps.'],
  ['Watch out for','Topography leaking into the optical image, tip wear that changes the signal during a scan, and very low light levels.']]},
 stm:{what:'An STM image shows the electronic surface of a conductor, often with single atoms.',cap:'Illustration: atomic lattice with one missing atom (defect).',fig:{t:'img',style:'atoms',sb:'1 nm',cb:['+60 pm','0 pm']},items:[
  ['What you see','In constant-current mode, colour shows the height z the tip must adopt to keep the current constant. Bumps are atoms or molecules.'],
  ['Axes and scale','x and y in nm (e.g. 5 × 5 nm); colour bar in pm or Å. Typical settings: bias 0.01–2 V, current 0.1–10 nA.'],
  ['How to interpret','Bump spacing is the lattice constant (graphite 0.246 nm). A missing bump is a defect. Brightness reflects electron density, not only height. dI/dV spectra give electronic structure.'],
  ['Watch out for','Tip changes (sudden image changes), thermal drift, and the need for a clean conducting surface (often ultra-high vacuum).']]},
 sicm:{what:'SICM gives a 3D topography of samples in liquid.',cap:'Illustration: two soft cells; colour shows height.',fig:{t:'img',style:'cell',sb:'10 µm',cb:['3 µm','0']},items:[
  ['What you see','Height map of a soft sample immersed in liquid, recorded without touching the surface.'],
  ['Axes and scale','x and y in µm (e.g. 40 × 40 µm); colour bar in µm or nm. The approach curve plots ion current (pA) against distance; it drops by about 1–2% when the tip is one tip-radius from the surface.'],
  ['How to interpret','The tip stops where the current falls to the set value, and that height is recorded. Resolution is about 1–3 times the tip radius (20–100 nm).'],
  ['Watch out for','Pipette clogging, drift of the current, slow scans and the need for a conducting electrolyte.']]},
 sthm:{what:'SThM gives a map of how well each region conducts or produces heat.',cap:'Illustration: thermal map; colour shows temperature change of the probe.',fig:{t:'img',style:'thermal',sb:'500 nm',cb:['+5 K','0 K']},items:[
  ['What you see','Colour shows the probe temperature (or bridge voltage) while it scans; topography is recorded at the same time.'],
  ['Axes and scale','x and y in nm to µm; colour bar in K or mV. Resolution is 10–100 nm.'],
  ['How to interpret','In active mode, a region that conducts heat well takes heat from the tip, so the tip is cooler there. In passive mode, hot areas are heat sources (for example devices under power). Calibrate on known samples to convert to W/m·K.'],
  ['Watch out for','Topography crosstalk, water layers in humid air and changing contact area.']]},
 spr:{what:'SPR gives a reflectivity curve, or a sensorgram if monitored in real time.',cap:'Illustration: reflected intensity against incident angle for a gold film.',fig:{t:'plot',f:sprF,xl:'Incident angle (°)',yl:'Reflectivity (%)',xt:['45','54','63','71','80'],yt:PCT,col:'#7be0a6',marks:[[.486,'critical angle',-6],[.69,'resonance angle',-4]]},items:[
  ['Axes','x is the angle of incidence in degrees (or wavelength); y is reflected light intensity (%). A sensorgram plots response (RU, or angle shift) against time (s).'],
  ['Typical values','Resonance dip for gold in water about 60–75°. 1 RU = 10⁻⁶ refractive-index units, roughly 1 pg of protein per mm².'],
  ['How to interpret','The dip moves to larger angles when mass binds to the gold. In a sensorgram, a rising curve is binding (association), a plateau is equilibrium and a falling curve is release (dissociation). Fitting gives ka, kd and the affinity KD = kd/ka.'],
  ['Watch out for','Bulk refractive-index jumps from buffer changes, non-specific binding, temperature drift. Always subtract a reference channel.']]},
 dls:{what:'DLS gives a size distribution and a correlation curve.',cap:'Illustration: intensity-weighted size distribution on a log scale.',fig:{t:'plot',f:dlsD,xl:'Hydrodynamic diameter (nm, log scale)',yl:'Intensity (%)',xt:['1','10','100','1000','10000'],yt:PCT,col:'#ffb347',marks:[[.445,'≈ 60 nm'],[.9,'aggregates?']]},items:[
  ['Axes','x is the hydrodynamic diameter in nm on a logarithmic axis; y is intensity, volume or number (%). The correlogram plots the correlation g₂ − 1 against delay time; a faster decay means smaller particles.'],
  ['Key numbers','Z-average (mean size, nm); PDI (0 to 1): below 0.1 very uniform, 0.1–0.3 moderately uniform, above 0.5 very broad. Stokes–Einstein: d_H = kT / (3πηD).'],
  ['How to interpret','Hydrodynamic size includes the coating and a layer of solvent, so it is larger than the dry size from TEM. A second peak at larger sizes suggests aggregates. Intensity weighting exaggerates large particles, so compare with the volume and number distributions.'],
  ['Watch out for','Dust gives spikes. The sample must be dilute and not too coloured. Viscosity, temperature and refractive index must be entered correctly.']]}
};

/* ---------- figure renderer ---------- */
function drawFig(c,id){if(!c)return;const x=c.getContext('2d'),F=RES[id].fig,W=540,H=330;x.setTransform(c.width/W,0,0,c.height/H,0,0);x.fillStyle='#0b1117';x.fillRect(0,0,W,H);x.font='12px sans-serif';
  if(F.t==='plot'){const L=62,T=18,Rr=W-20,B=H-52,w=Rr-L,h=B-T;x.strokeStyle='#3a4d5e';x.lineWidth=1;x.strokeRect(L,T,w,h);x.fillStyle='#9ab';x.textAlign='center';
    F.xt.forEach((s,i)=>{const px=L+w*i/(F.xt.length-1);x.beginPath();x.moveTo(px,B);x.lineTo(px,B+5);x.stroke();x.fillText(s,px,B+19)});x.fillText(F.xl,L+w/2,H-8);
    x.textAlign='right';F.yt.forEach((s,i)=>{const py=B-h*i/(F.yt.length-1);x.beginPath();x.moveTo(L-5,py);x.lineTo(L,py);x.stroke();x.fillText(s,L-8,py+4)});
    x.save();x.translate(14,T+h/2);x.rotate(-Math.PI/2);x.textAlign='center';x.fillText(F.yl,0,0);x.restore();
    x.strokeStyle=F.col||'#3fd0c9';x.lineWidth=2;x.beginPath();for(let i=0;i<=300;i++){const u=i/300,py=B-Math.max(0,Math.min(1,F.f(u)))*h;i?x.lineTo(L+u*w,py):x.moveTo(L,py)}x.stroke();
    if(F.f2){x.strokeStyle='#f2b84b';x.lineWidth=2;x.beginPath();for(let i=0;i<=300;i++){const u=i/300,py=B-Math.max(0,Math.min(1,F.f2(u)))*h;i?x.lineTo(L+u*w,py):x.moveTo(L,py)}x.stroke()}
    x.textAlign='center';x.fillStyle='#f2b84b';F.marks.forEach(m=>{const px=L+m[0]*w,py=B-Math.max(0,Math.min(1,F.f(m[0])))*h;x.beginPath();x.arc(px,py,3.5,0,7);x.fill();x.fillText(m[1],px,Math.max(py-10,T+12)+(m[2]||0))})}
  else{const w=F.cb?400:470,h=300,x0=20,y0=15;x.save();x.translate(x0,y0);x.beginPath();x.rect(0,0,w,h);x.clip();
    if(FIELD[F.style]){const nx=96,ny=72;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){x.fillStyle=CMAP[F.style](FIELD[F.style](i/nx,j/ny));x.fillRect(i*w/nx,j*h/ny,w/nx+1,h/ny+1)}}else drawParticles(x,w,h,F.style,5);
    x.restore();x.fillStyle='#000';x.fillRect(x0+13,y0+h-25,72,7);x.fillStyle='#fff';x.fillRect(x0+14,y0+h-24,70,5);x.textAlign='left';x.fillStyle='#fff';x.fillText(F.sb,x0+14,y0+h-32);
    if(F.cb){for(let k=0;k<60;k++){x.fillStyle=CMAP[F.style](1-k/59);x.fillRect(440,y0+k*h/60,18,h/60+1)}x.fillStyle='#9ab';x.fillText(F.cb[0],464,y0+12);x.fillText(F.cb[1],464,y0+h)}}}



/* look up a part of the model currently being built/shown */
const byId=id=>P.find(p=>p.id===id);
