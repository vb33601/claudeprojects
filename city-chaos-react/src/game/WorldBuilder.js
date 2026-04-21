import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { CFG, Z, CITY } from './config.js';

// ─── Seeded RNG ──────────────────────────────────────────────
function mkRng(seed) {
  let s = seed >>> 0;
  return () => { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}
function pick(arr, rng = Math.random) { return arr[Math.floor(rng() * arr.length)]; }

// ─── Canvas textures ─────────────────────────────────────────
function makeRoadTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0d1118'; g.fillRect(0, 0, 512, 128);
  const img = g.getImageData(0, 0, 512, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() * 16) | 0;
    img.data[i] = 13 + n; img.data[i+1] = 17 + n; img.data[i+2] = 24 + n; img.data[i+3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.fillStyle = '#c9b84a';
  for (let x = 0; x < 512; x += 56) g.fillRect(x, 62, 36, 3);
  g.fillStyle = 'rgba(210,210,210,.45)';
  g.fillRect(0, 5, 512, 2); g.fillRect(0, 121, 512, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

function makeWinTex(col = 0x9dd3ff, dens = 0.5) {
  const W = 512, H = 1024, cw = 8, ch = 12;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#1a1e2c'); gr.addColorStop(1, '#0c0f18');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const rc = (col>>16)&255, gc = (col>>8)&255, bc = col&255;
  const cols = (W/cw)|0, rows = (H/ch)|0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (Math.random() < dens) {
      const v = 0.55 + Math.random() * 0.45;
      g.fillStyle = `rgb(${(rc*v+Math.random()*30)|0},${(gc*v+Math.random()*30)|0},${(bc*v+Math.random()*30)|0})`;
    } else g.fillStyle = '#080b14';
    g.fillRect(x*cw+1, y*ch+1, cw-2, ch-2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

function makeWinEmi(col = 0x9dd3ff, dens = 0.5) {
  const W = 512, H = 1024, cw = 8, ch = 12;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const rc = (col>>16)&255, gc = (col>>8)&255, bc = col&255;
  const cols = (W/cw)|0, rows = (H/ch)|0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (Math.random() < dens) {
      const v = 0.7 + Math.random()*0.3;
      g.fillStyle = `rgb(${(rc*v)|0},${(gc*v)|0},${(bc*v)|0})`;
      g.fillRect(x*cw+1, y*ch+1, cw-2, ch-2);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

function makeGrassTex(r=80, g_=130, b=50) {
  const c = document.createElement('canvas'); c.width=256; c.height=256;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${r},${g_},${b})`; g.fillRect(0,0,256,256);
  const img = g.getImageData(0,0,256,256);
  for (let i=0; i<img.data.length; i+=4) {
    const n = (Math.random()*30-15)|0;
    img.data[i]   = Math.max(0,Math.min(255,img.data[i]+n));
    img.data[i+1] = Math.max(0,Math.min(255,img.data[i+1]+n));
    img.data[i+2] = Math.max(0,Math.min(255,img.data[i+2]+n));
  }
  g.putImageData(img,0,0);
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(6,6); t.anisotropy=4; return t;
}

function makeSandTex() {
  const c = document.createElement('canvas'); c.width=256; c.height=256;
  const g = c.getContext('2d');
  g.fillStyle = '#d4b880'; g.fillRect(0,0,256,256);
  const img = g.getImageData(0,0,256,256);
  for (let i=0; i<img.data.length; i+=4) {
    const n=(Math.random()*40-20)|0;
    img.data[i]=Math.max(0,Math.min(255,img.data[i]+n));
    img.data[i+1]=Math.max(0,Math.min(255,img.data[i+1]+n));
    img.data[i+2]=Math.max(0,Math.min(255,img.data[i+2]+n));
  }
  g.putImageData(img,0,0);
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(5,5); t.anisotropy=4; return t;
}

function makeSidewalkTex() {
  const c = document.createElement('canvas'); c.width=256; c.height=256;
  const g = c.getContext('2d');
  g.fillStyle='#2a2d36'; g.fillRect(0,0,256,256);
  g.strokeStyle='#1e2028'; g.lineWidth=1.5;
  for (let i=0; i<=256; i+=32) {
    g.beginPath(); g.moveTo(i,0); g.lineTo(i,256); g.stroke();
    g.beginPath(); g.moveTo(0,i); g.lineTo(256,i); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(4,4); t.anisotropy=4; return t;
}

// Window style palette (neon)
const WIN_PALETTE = [0x9dd3ff,0xffd99d,0xffb3ea,0xc7ffbd,0xfff2a8,0xa9b7ff,0xffd2a8,0xb6f0ff];
// Day window palette (warm)
const WIN_DAY     = [0xffe8c0,0xfffbe0,0xd0f0ff,0xffc8a0,0xf0ffe0,0xffffff,0xffeedd,0xeeffee];

// ─── WorldBuilder ─────────────────────────────────────────────
export class WorldBuilder {
  constructor(scene, physics) {
    this.scene = scene;
    this.phys  = physics;
    this._rng  = mkRng(31337);

    // Pre-build 8 neon window styles + 4 day styles
    this._neonWin = Array.from({length:8}, () => {
      const col=pick(WIN_PALETTE), d=0.4+Math.random()*0.45;
      const cw=pick([6,8,10]), ch=pick([10,12,14]);
      const m=makeWinTex(col,d), e=makeWinEmi(col,d);
      const ru=2+Math.floor(Math.random()*2), rv=3+Math.floor(Math.random()*3);
      m.repeat.set(ru,rv); e.repeat.set(ru,rv); return {m,e,col};
    });
    this._dayWin = Array.from({length:4}, () => {
      const col=pick(WIN_DAY), d=0.6+Math.random()*0.3;
      const m=makeWinTex(col,d), e=makeWinEmi(col,d);
      m.repeat.set(3,5); e.repeat.set(3,5); return {m,e,col};
    });
    this._swTex  = makeSidewalkTex();
    this._sandTex= makeSandTex();
    this._grassTex= makeGrassTex(70,120,42);
    this._golfTex = makeGrassTex(60,140,50);
    this._farmTex = makeGrassTex(90,110,40);
  }

  build() {
    this._ground();
    this._sky();
    this._lighting();
    for (let row=0; row<CFG.GRID; row++)
      for (let col=0; col<CFG.GRID; col++)
        this._buildCell(col, row, CITY[row][col]);
    this._roadSurfaces();
    this._roadMarkings();
    this._globalProps();
    this._boundary();
  }

  // ── Helpers ──────────────────────────────────────────────────
  _cellOrigin(col,row){ return {x:-CFG.HALF+col*CFG.CELL, z:-CFG.HALF+row*CFG.CELL}; }
  _blockCenter(col,row){
    const o=this._cellOrigin(col,row);
    return {x:o.x+CFG.ROAD+CFG.BLOCK/2, z:o.z+CFG.ROAD+CFG.BLOCK/2};
  }

  // Lean primitives
  _mesh(geo, col, rough=0.8, metal=0, emit=0) {
    const mat = new THREE.MeshStandardMaterial({
      color:col, roughness:rough, metalness:metal,
      ...(emit>0 ? {emissive:new THREE.Color(col), emissiveIntensity:emit} : {}),
    });
    return new THREE.Mesh(geo, mat);
  }
  _box(cx,cy,cz, w,h,d, col, rough=0.8, metal=0, emit=0) {
    const m=this._mesh(new THREE.BoxGeometry(w,h,d),col,rough,metal,emit);
    m.position.set(cx,cy+h/2,cz); m.castShadow=m.receiveShadow=true; this.scene.add(m); return m;
  }
  _cyl(cx,cy,cz, r,h,col,rough=0.8,segs=8) {
    const m=this._mesh(new THREE.CylinderGeometry(r,r,h,segs),col,rough);
    m.position.set(cx,cy+h/2,cz); m.castShadow=true; this.scene.add(m); return m;
  }
  _cone(cx,cy,cz, r,h,col,rough=0.85,segs=8) {
    const m=this._mesh(new THREE.ConeGeometry(r,h,segs),col,rough);
    m.position.set(cx,cy+h/2,cz); m.castShadow=true; this.scene.add(m); return m;
  }
  _sphere(cx,cy,cz, r,col,rough=0.85) {
    const m=this._mesh(new THREE.SphereGeometry(r,8,6),col,rough);
    m.position.set(cx,cy+r,cz); m.castShadow=true; this.scene.add(m); return m;
  }
  _plane(cx,cz, w,d, col, y=0.01, rough=0.95) {
    const m=this._mesh(new THREE.PlaneGeometry(w,d),col,rough);
    m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); m.receiveShadow=true; this.scene.add(m);
  }
  _planeTex(cx,cz, w,d, tex, y=0.01) {
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
      new THREE.MeshStandardMaterial({map:tex,roughness:0.95}));
    m.rotation.x=-Math.PI/2; m.position.set(cx,y,cz); m.receiveShadow=true; this.scene.add(m);
  }
  _basic(geo, col) { return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:col})); }

  // ── Ground ───────────────────────────────────────────────────
  _ground() {
    // Dark teal base — matches neon city feel, zones overlay their own colours
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, 1800),
      new THREE.MeshStandardMaterial({ color: 0x0c1810, roughness: 0.97, metalness: 0 })
    );
    m.rotation.x = -Math.PI / 2;
    m.receiveShadow = true;
    this.scene.add(m);
  }

  // ── Sky ──────────────────────────────────────────────────────
  _sky() {
    const sky=new Sky(); sky.scale.setScalar(6000); this.scene.add(sky);
    const u=sky.material.uniforms;
    // Slightly lighter than pure neon night — dusk/twilight feel with daylight visible
    u.turbidity.value=6; u.rayleigh.value=1.4;
    u.mieCoefficient.value=0.005; u.mieDirectionalG.value=0.82;
    const dir=new THREE.Vector3();
    dir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(72), THREE.MathUtils.degToRad(185));
    u.sunPosition.value.copy(dir);
    this._skyMesh=sky; this._skyUniforms=u;
  }

  // ── Lighting ─────────────────────────────────────────────────
  _lighting() {
    // Ambient: dark blue-tinted like neon city at dusk with some daylight
    this.scene.add(new THREE.AmbientLight(0x2a3a60, 0.45));
    // Hemisphere: sky=cool blue, ground=dark teal — neon nighttime feel
    this.scene.add(new THREE.HemisphereLight(0x5588cc, 0x112222, 0.38));
    // Sun: low warm light like late afternoon (not harsh noon)
    const sun=new THREE.DirectionalLight(0xffe8c0, 1.4);
    sun.position.set(160, 290, 120); sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    const sc=sun.shadow.camera;
    sc.near=1; sc.far=1100; sc.left=sc.bottom=-460; sc.right=sc.top=460;
    sun.shadow.bias=-0.0007;
    this.scene.add(sun);
    // Subtle fill from opposite side so shadows aren't pitch-black
    const fill=new THREE.DirectionalLight(0x3344aa, 0.25);
    fill.position.set(-160, 120, -120);
    this.scene.add(fill);
  }

  // ── Road Surfaces ─────────────────────────────────────────────
  _roadSurfaces() {
    const HALF=CFG.HALF;
    const rt=makeRoadTex(); rt.repeat.set(12,1);
    const matH=new THREE.MeshStandardMaterial({map:rt.clone(),roughness:0.9});
    const rtV=makeRoadTex(); rtV.repeat.set(12,1); rtV.rotation=Math.PI/2; rtV.center.set(0.5,0.5);
    const matV=new THREE.MeshStandardMaterial({map:rtV,roughness:0.9});
    for (let col=0; col<=CFG.GRID; col++) {
      const rx=-HALF+col*CFG.CELL;
      const r=new THREE.Mesh(new THREE.PlaneGeometry(CFG.ROAD,HALF*2),matV);
      r.rotation.x=-Math.PI/2; r.position.set(rx,0.008,0); r.receiveShadow=true; this.scene.add(r);
    }
    for (let row=0; row<=CFG.GRID; row++) {
      const rz=-HALF+row*CFG.CELL;
      const r=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,CFG.ROAD),matH);
      r.rotation.x=-Math.PI/2; r.position.set(0,0.008,rz); r.receiveShadow=true; this.scene.add(r);
    }
    const swMat=new THREE.MeshStandardMaterial({map:this._swTex,roughness:0.95});
    for (let row=0; row<CFG.GRID; row++) for (let col=0; col<CFG.GRID; col++) {
      const bc=this._blockCenter(col,row);
      const sw=new THREE.Mesh(new THREE.PlaneGeometry(CFG.BLOCK-0.5,CFG.BLOCK-0.5),swMat);
      sw.rotation.x=-Math.PI/2; sw.position.set(bc.x,0.012,bc.z); sw.receiveShadow=true; this.scene.add(sw);
    }
  }

  // ── Road Markings ─────────────────────────────────────────────
  _roadMarkings() {
    const HALF=CFG.HALF;
    const cen=new THREE.MeshBasicMaterial({color:0xffe066});
    const wht=new THREE.MeshBasicMaterial({color:0x889aaa});
    for (let col=0; col<=CFG.GRID; col++) {
      const rx=-HALF+col*CFG.CELL;
      const c=new THREE.Mesh(new THREE.PlaneGeometry(0.4,HALF*2),cen);
      c.rotation.x=-Math.PI/2; c.position.set(rx,0.02,0); this.scene.add(c);
      [-7,7].forEach(o => {
        const l=new THREE.Mesh(new THREE.PlaneGeometry(0.2,HALF*2),wht);
        l.rotation.x=-Math.PI/2; l.position.set(rx+o,0.02,0); this.scene.add(l);
      });
    }
    for (let row=0; row<=CFG.GRID; row++) {
      const rz=-HALF+row*CFG.CELL;
      const c=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,0.4),cen);
      c.rotation.x=-Math.PI/2; c.position.set(0,0.02,rz); this.scene.add(c);
      [-7,7].forEach(o => {
        const l=new THREE.Mesh(new THREE.PlaneGeometry(HALF*2,0.2),wht);
        l.rotation.x=-Math.PI/2; l.position.set(0,0.02,rz+o); this.scene.add(l);
      });
    }
  }

  // ── Cell Dispatcher ───────────────────────────────────────────
  _buildCell(col,row,zone) {
    const bc=this._blockCenter(col,row);
    const rng=mkRng(col*997+row*31+zone*17+11);
    const GC = {
      [Z.DOWN]:0x0b0f1a, [Z.COMM]:0x141820, [Z.RESI]:0x22401a,
      [Z.PARK]:0x1d3e22, [Z.INDU]:0x131518, [Z.TOWN]:0x2e2418,
      [Z.VILL]:0x243020, [Z.FOREST]:0x142410, [Z.BEACH]:null,
      [Z.CLUB]:0x080812, [Z.HOTEL]:0x1c2034, [Z.MARKET]:0x3a2e1a,
      [Z.FARM]:null, [Z.SUBURB]:0x2c4820, [Z.HARBOR]:0x141c22,
      [Z.CAMPUS]:0x284c1c, [Z.STADIUM]:0x181a18, [Z.HOSPITAL]:0x2a2e2a,
      [Z.CHINATOWN]:0x280808, [Z.WATERFRONT]:0x1a2838, [Z.CONSTRUCTION]:0x2a2218,
      [Z.SLUM]:0x141414, [Z.MALL]:0x1a1a1e, [Z.CEMETERY]:0x0e120a,
      [Z.MOUNTAIN]:0x383636, [Z.DESERT]:null, [Z.ZOO]:0x1e3c18,
      [Z.MARINA]:0x0c1c28, [Z.GOLF]:null,
    };
    const gc=GC[zone];
    if (gc != null) this._plane(bc.x,bc.z, CFG.BLOCK-0.5,CFG.BLOCK-0.5, gc, 0.015);

    // Special ground textures
    if (zone===Z.BEACH||zone===Z.DESERT)
      this._planeTex(bc.x,bc.z, CFG.BLOCK-0.5,CFG.BLOCK-0.5, this._sandTex, 0.015);
    else if (zone===Z.FARM)
      this._planeTex(bc.x,bc.z, CFG.BLOCK-0.5,CFG.BLOCK-0.5, this._farmTex, 0.015);
    else if (zone===Z.GOLF)
      this._planeTex(bc.x,bc.z, CFG.BLOCK-0.5,CFG.BLOCK-0.5, this._golfTex, 0.015);

    const M = {
      [Z.DOWN]:()=>this._downtown(bc.x,bc.z,rng),
      [Z.COMM]:()=>this._commercial(bc.x,bc.z,rng),
      [Z.RESI]:()=>this._residential(bc.x,bc.z,rng),
      [Z.PARK]:()=>this._park(bc.x,bc.z,rng),
      [Z.INDU]:()=>this._industrial(bc.x,bc.z,rng),
      [Z.TOWN]:()=>this._town(bc.x,bc.z,rng),
      [Z.VILL]:()=>this._village(bc.x,bc.z,rng),
      [Z.FOREST]:()=>this._forest(bc.x,bc.z,rng),
      [Z.BEACH]:()=>this._beach(bc.x,bc.z,rng),
      [Z.CLUB]:()=>this._club(bc.x,bc.z,rng),
      [Z.HOTEL]:()=>this._hotel(bc.x,bc.z,rng),
      [Z.MARKET]:()=>this._market(bc.x,bc.z,rng),
      [Z.FARM]:()=>this._farm(bc.x,bc.z,rng),
      [Z.SUBURB]:()=>this._suburb(bc.x,bc.z,rng),
      [Z.HARBOR]:()=>this._harbor(bc.x,bc.z,rng),
      [Z.CAMPUS]:()=>this._campus(bc.x,bc.z,rng),
      [Z.STADIUM]:()=>this._stadium(bc.x,bc.z,rng),
      [Z.HOSPITAL]:()=>this._hospital(bc.x,bc.z,rng),
      [Z.CHINATOWN]:()=>this._chinatown(bc.x,bc.z,rng),
      [Z.WATERFRONT]:()=>this._waterfront(bc.x,bc.z,rng),
      [Z.CONSTRUCTION]:()=>this._construction(bc.x,bc.z,rng),
      [Z.SLUM]:()=>this._slum(bc.x,bc.z,rng),
      [Z.MALL]:()=>this._mall(bc.x,bc.z,rng),
      [Z.CEMETERY]:()=>this._cemetery(bc.x,bc.z,rng),
      [Z.MOUNTAIN]:()=>this._mountain(bc.x,bc.z,rng),
      [Z.DESERT]:()=>this._desert(bc.x,bc.z,rng),
      [Z.ZOO]:()=>this._zoo(bc.x,bc.z,rng),
      [Z.MARINA]:()=>this._marina(bc.x,bc.z,rng),
      [Z.GOLF]:()=>this._golf(bc.x,bc.z,rng),
    };
    if (M[zone]) M[zone]();
  }

  // ──────────────────────────────────────────────────────────────
  //  ZONE METHODS
  // ──────────────────────────────────────────────────────────────

  // Downtown: neon glass towers, billboards
  _downtown(cx,cz,rng) {
    [{dx:-0.14,dz:-0.14,ws:0.54,ds:0.50},{dx:0.18,dz:0.15,ws:0.38,ds:0.36}].forEach(c=>{
      const bw=c.ws*CFG.BLOCK, bd=c.ds*CFG.BLOCK, bh=34+rng()*42;
      this._neonBuilding(cx+c.dx*CFG.BLOCK, cz+c.dz*CFG.BLOCK, bw,bh,bd, 'tower', rng);
    });
    // Neon point lights
    const pl=new THREE.PointLight(pick([0x5ef9ff,0xff5edc,0xffd966],rng), 1.2, 40, 2);
    pl.position.set(cx,5,cz); this.scene.add(pl);
  }

  // Commercial offices
  _commercial(cx,cz,rng) {
    const cnt=2+Math.floor(rng()*2);
    [[-0.22,-0.22],[0.22,-0.22],[-0.22,0.22],[0.22,0.22]].slice(0,cnt).forEach(([dx,dz])=>{
      const bw=(CFG.BLOCK/cnt)*(0.65+rng()*0.22);
      const bd=bw*(0.7+rng()*0.5); const bh=10+rng()*18;
      this._neonBuilding(cx+dx*CFG.BLOCK, cz+dz*CFG.BLOCK, bw,bh,bd, 'office', rng);
    });
  }

  // Residential low-rise
  _residential(cx,cz,rng) {
    const cnt=3+Math.floor(rng()*2);
    for (let i=0; i<cnt; i++) {
      const bw=9+rng()*7, bd=9+rng()*7, bh=5+rng()*9;
      const x=cx-CFG.BLOCK/2+bw/2+rng()*(CFG.BLOCK-bw);
      const z=cz-CFG.BLOCK/2+bd/2+rng()*(CFG.BLOCK-bd);
      this._dayBuilding(x,z,bw,bh,bd,'house',rng);
    }
  }

  // Park with fountain, trees, benches
  _park(cx,cz,rng) {
    this._plane(cx,cz, CFG.BLOCK-1,CFG.BLOCK-1, 0x2d5a1e, 0.016);
    for (let i=0; i<8+Math.floor(rng()*6); i++)
      this._tree(cx+(rng()-0.5)*(CFG.BLOCK-12), cz+(rng()-0.5)*(CFG.BLOCK-12), 4+rng()*6, rng);
    this._fountain(cx,cz);
    for (let i=0; i<4; i++) {
      const a=rng()*Math.PI*2, r=8+rng()*10;
      this._bench(cx+Math.cos(a)*r, cz+Math.sin(a)*r, a);
    }
    this._plane(cx,cz, 4,CFG.BLOCK-2, 0x2a2820, 0.018);
    this._plane(cx,cz, CFG.BLOCK-2,4, 0x2a2820, 0.018);
  }

  // Industrial sheds
  _industrial(cx,cz,rng) {
    [[0,0],[-0.2,0.2],[0.2,-0.2]].slice(0,1+Math.floor(rng()*2)).forEach(([dx,dz])=>{
      const bw=22+rng()*14, bd=26+rng()*16, bh=7+rng()*10;
      this._box(cx+dx*CFG.BLOCK, 0, cz+dz*CFG.BLOCK, bw,bh,bd, 0x1e2228, 0.9, 0.4);
      // Corrugated roof
      this._box(cx+dx*CFG.BLOCK, bh, cz+dz*CFG.BLOCK, bw+1,0.7,bd+1, 0x181c20, 0.85, 0.5);
      // Chimney
      this._cyl(cx+dx*CFG.BLOCK+bw*0.3, bh, cz+dz*CFG.BLOCK, 0.7,5+rng()*4, 0x222228,0.9);
      this.phys.addBox(cx+dx*CFG.BLOCK, cz+dz*CFG.BLOCK, bw/2+0.4, bd/2+0.4);
    });
  }

  // Town: warm European mid-rise
  _town(cx,cz,rng) {
    const cnt=1+Math.floor(rng()*3);
    [{dx:0,dz:0,ws:0.6,ds:0.48},{dx:0.25,dz:0.2,ws:0.3,ds:0.36},{dx:-0.28,dz:-0.18,ws:0.28,ds:0.34}]
      .slice(0,cnt).forEach(c=>{
        const bw=c.ws*CFG.BLOCK, bd=c.ds*CFG.BLOCK, bh=8+rng()*14;
        const col=pick([0x8a6a40,0x7a5c34,0x9a7448,0x6a5030,0xaa8850],rng);
        this._dayBuilding(cx+c.dx*CFG.BLOCK, cz+c.dz*CFG.BLOCK, bw,bh,bd, 'town', rng, col);
        // Awning
        const awCol=pick([0xff5edc,0x5ef9ff,0xffe35e,0x8affa8,0xff9944],rng);
        this._box(cx+c.dx*CFG.BLOCK, 2.8, cz+c.dz*CFG.BLOCK+bd/2-0.5, bw+0.6,0.2,2.4, awCol,0.5,0,0.2);
      });
  }

  // Village: cottages, nature
  _village(cx,cz,rng) {
    const cnt=1+Math.floor(rng()*2);
    for (let i=0; i<cnt; i++) {
      const x=cx+(rng()-0.5)*CFG.BLOCK*0.5, z=cz+(rng()-0.5)*CFG.BLOCK*0.5;
      this._cottage(x,z,rng);
    }
    for (let i=0; i<5+Math.floor(rng()*7); i++)
      this._tree(cx+(rng()-0.5)*CFG.BLOCK*0.88, cz+(rng()-0.5)*CFG.BLOCK*0.88, 4+rng()*7, rng);
    for (let i=0; i<4+Math.floor(rng()*4); i++) {
      const bh=0.8+rng()*0.9;
      this._sphere(cx+(rng()-0.5)*CFG.BLOCK*0.82, bh, cz+(rng()-0.5)*CFG.BLOCK*0.82,
        bh, pick([0x2a5020,0x3a6828,0x1e4018],rng));
    }
  }

  // Forest: dense trees, no buildings
  _forest(cx,cz,rng) {
    this._plane(cx,cz, CFG.BLOCK-0.5,CFG.BLOCK-0.5, 0x142414, 0.016);
    for (let i=0; i<12+Math.floor(rng()*10); i++) {
      const x=cx+(rng()-0.5)*(CFG.BLOCK-8), z=cz+(rng()-0.5)*(CFG.BLOCK-8);
      const h=6+rng()*9;
      this._tree(x,z,h,rng);
    }
    // Mushrooms
    for (let i=0; i<5; i++) {
      const x=cx+(rng()-0.5)*40, z=cz+(rng()-0.5)*40;
      this._cyl(x,0,z, 0.3,0.6, 0xe8d880, 0.85);
      this._cone(x,0.6,z, 0.8,0.7, pick([0xff4422,0xcc3311,0xee5533],rng), 0.8);
    }
    // Fallen log
    const lx=cx+(rng()-0.5)*30, lz=cz+(rng()-0.5)*30, la=rng()*Math.PI;
    const log=this._mesh(new THREE.CylinderGeometry(0.5,0.55,8+rng()*6,8),0x3a2010,0.9);
    log.rotation.z=Math.PI/2; log.rotation.y=la;
    log.position.set(lx,0.5,lz); log.castShadow=true; this.scene.add(log);
  }

  // Beach: sand, palm trees, umbrellas
  _beach(cx,cz,rng) {
    // Ocean edge shimmer
    this._box(cx, -0.3, cz+CFG.BLOCK*0.35, CFG.BLOCK,0.25,CFG.BLOCK*0.3, 0x2288cc, 0.05,0.2,0.05);
    for (let i=0; i<4+Math.floor(rng()*4); i++)
      this._palmTree(cx+(rng()-0.5)*40, cz+(rng()-0.5)*40, 6+rng()*5, rng);
    // Beach umbrellas
    for (let i=0; i<5+Math.floor(rng()*4); i++) {
      const x=cx+(rng()-0.5)*44, z=cz+(rng()-0.5)*30;
      const col=pick([0xff4444,0xffcc44,0x44aaff,0xff88cc,0x44ff88],rng);
      this._cyl(x,0,z, 0.08,2.2, 0xccaa88,0.9);
      this._cone(x,2.2,z, 2.2,0.8, col, 0.4, 12);
    }
    // Lifeguard tower
    this._box(cx+12,0,cz-10, 2.5,2.5,2.5, 0xeecc88,0.8);
    this._box(cx+12,2.5,cz-10, 3,1.8,3, 0xff4422,0.6);
    this._box(cx+12,4.3,cz-10, 3.2,0.2,3.2, 0xeecc88,0.8);
  }

  // Nightclub district: dark neon
  _club(cx,cz,rng) {
    const bw=20+rng()*16, bd=20+rng()*14, bh=6+rng()*8;
    const bodyMat=new THREE.MeshStandardMaterial({color:0x0a0a10,roughness:0.9,metalness:0.2});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),bodyMat);
    body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Neon sign band
    const nCol=pick([0xff00cc,0x00ccff,0xffcc00,0xff4488,0x88ffff],rng);
    this._box(cx,bh-0.5,cz+bd/2+0.05, bw,1.2,0.15, nCol, 0.1,0.5,2.5);
    // LED strip on roof
    this._box(cx,bh,cz, bw+0.5,0.25,bd+0.5, nCol, 0.1,0,1.8);
    // Queue barriers
    for (let i=-2; i<=2; i++) {
      this._cyl(cx+i*3, 0, cz+bd/2+3, 0.08,1, 0xccaa40,0.5,6);
      if (i<2) this._box(cx+i*3+1.5, 0.9, cz+bd/2+3, 3,0.08,0.08, 0xcc9922, 0.4,0.6);
    }
    // Neon point light
    const pl=new THREE.PointLight(nCol, 2.0, 30, 2);
    pl.position.set(cx, 10, cz); this.scene.add(pl);
  }

  // Hotel district: grand buildings
  _hotel(cx,cz,rng) {
    const bw=22+rng()*10, bd=18+rng()*10, bh=18+rng()*22;
    const ws=this._dayWin[Math.floor(rng()*this._dayWin.length)];
    const mat=new THREE.MeshStandardMaterial({
      map:ws.m, emissiveMap:ws.e, emissive:new THREE.Color(0xffd8a0),
      emissiveIntensity:0.35, roughness:0.5, metalness:0.15,
    });
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat);
    body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    // Pillars + awning
    [-bw/2+1.5, bw/2-1.5].forEach(dx=>{
      this._cyl(cx+dx, 0, cz+bd/2+0.5, 0.6,4, 0xe8dcc0,0.5);
    });
    this._box(cx, 4.2, cz+bd/2+1, bw*0.7,0.3,3, 0xcc9944, 0.5,0.2,0.15);
    // Fountain
    this._fountain(cx, cz+bd/2+7);
    // Name sign
    this._box(cx, bh+0.8, cz+bd/2+0.1, bw*0.55,1.2,0.15, 0xffe8a0, 0.2,0.6,0.8);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Warm glow
    const pl=new THREE.PointLight(0xffcc88, 0.9, 35, 1.5);
    pl.position.set(cx,6,cz+bd/2+6); this.scene.add(pl);
  }

  // Market / bazaar: stalls, awnings, crates
  _market(cx,cz,rng) {
    const cols=[0xff9944,0xffcc44,0xff6644,0x44cc88,0xff88bb,0xaaee44,0x44bbff];
    const rows=2, stallsPerRow=3;
    for (let r=0; r<rows; r++) for (let s=0; s<stallsPerRow; s++) {
      const x=cx+(s-1)*16+(rng()-0.5)*3, z=cz+(r-0.5)*14+(rng()-0.5)*3;
      const col=pick(cols,rng);
      this._box(x,0,z, 6,0.12,4, 0xcc9966,0.85); // table
      this._box(x,1.8,z, 6.5,0.18,4.5, col, 0.4); // canopy
      // Supports
      [-2.5,2.5].forEach(dx=>[-1.5,1.5].forEach(dz=>{
        this._cyl(x+dx, 0, z+dz, 0.1,1.9, 0x886644,0.8);
      }));
      // Crates
      for (let c=0; c<2+Math.floor(rng()*3); c++) {
        const col2=pick([0x885522,0x6a4418,0x774422],rng);
        this._box(x+(rng()-0.5)*4, 0.3, z+(rng()-0.5)*2, 0.9,0.6,0.9, col2, 0.9);
      }
    }
    // Point light (lantern warmth)
    const pl=new THREE.PointLight(0xffcc88, 1.0, 28, 1.8);
    pl.position.set(cx,8,cz); this.scene.add(pl);
  }

  // Farm: fields, barn, windmill, fence
  _farm(cx,cz,rng) {
    // Barn
    const bx=cx+(rng()-0.5)*20, bz=cz+(rng()-0.5)*20;
    this._box(bx, 0,bz, 14,6,20, 0xaa3322,0.9); // barn body
    this._pitchedRoof(bx,bz, 14,20, 4, 6, new THREE.MeshStandardMaterial({color:0x882211,roughness:0.9}));
    this._box(bx, 6, bz+10.1, 6,0.3,0.3, 0x662211, 0.9); // loft door
    this.phys.addBox(bx,bz,7.3,10.3);
    // Silo
    this._cyl(bx+10, 0, bz, 2.5,10, 0xd4c8a8,0.8,12);
    this._cone(bx+10, 10, bz, 2.7,2.5, 0xaa9966,0.8,12);
    // Windmill
    const wx=cx-(rng()-0.5)*24, wz=cz+(rng()-0.5)*24;
    this._cyl(wx,0,wz, 0.4,8, 0xcc9966,0.85);
    for (let b=0; b<4; b++) {
      const blade=this._mesh(new THREE.BoxGeometry(0.3,4,0.1),0xddcc88,0.8);
      blade.position.set(wx,9,wz);
      blade.rotation.z=b*Math.PI/2; this.scene.add(blade);
    }
    // Fence
    for (let i=0; i<12; i++) {
      this._box(cx-22+i*4, 0,cz-22, 0.3,1.2,0.3, 0xaa8844,0.9);
      if (i<11) this._box(cx-20+i*4, 0.8,cz-22, 4,0.15,0.15, 0xaa8844,0.9);
    }
    // Hay bales
    for (let i=0; i<3+Math.floor(rng()*3); i++) {
      const hx=cx+(rng()-0.5)*36, hz=cz+(rng()-0.5)*36;
      this._cyl(hx,0,hz, 1.5,2.2, 0xd4b840,0.95, 12);
    }
    // Crops (low rows)
    for (let i=0; i<5; i++) {
      this._box(cx-18+i*6, 0.2, cz+18, 5.5,0.4,2, 0x3a6a28,0.9);
    }
  }

  // Suburb: colorful houses with lawns
  _suburb(cx,cz,rng) {
    const houseColors=[0xeecc88,0xddaa66,0xcc9944,0xe8d4a0,0xd4b87a,0xf0dda0,0xc8a87c];
    const roofColors =[0x663322,0x552211,0x774433,0x442208,0x884422];
    const cnt=2+Math.floor(rng()*2);
    const positions=[[-0.22,-0.22],[0.22,-0.22],[-0.22,0.22],[0.22,0.22]].slice(0,cnt);
    positions.forEach(([dx,dz])=>{
      const bw=10+rng()*6, bd=10+rng()*5, bh=4.5+rng()*3;
      const x=cx+dx*CFG.BLOCK, z=cz+dz*CFG.BLOCK;
      const wCol=pick(houseColors,rng), rCol=pick(roofColors,rng);
      this._box(x,0,z, bw,bh,bd, wCol, 0.88);
      this._pitchedRoof(x,z, bw,bd, bh*0.45, bh,
        new THREE.MeshStandardMaterial({color:rCol,roughness:0.9}));
      // Garage
      this._box(x+bw/2+2.5,0,z+bd/4, 4.5,3.5,5, wCol, 0.88);
      this._box(x+bw/2+2.5,3.5,z+bd/4, 4.7,0.2,5.2, rCol, 0.88);
      // Lawn patch
      this._plane(x, z+bd/2+4, bw+3, 7, 0x3a7a28, 0.018);
      // Mailbox
      this._box(x+bw/2-1, 0.8, z+bd/2+7, 0.4,0.4,0.6, 0x334466,0.7,0.4);
      this._cyl(x+bw/2-1, 0, z+bd/2+7, 0.08,0.9, 0x444444,0.8);
      this.phys.addBox(x,z,bw/2+0.4,bd/2+0.4);
    });
    // Street tree
    for (let i=0; i<2; i++)
      this._tree(cx+(rng()-0.5)*CFG.BLOCK*0.7, cz+(rng()-0.5)*CFG.BLOCK*0.7, 4+rng()*4, rng);
  }

  // Harbor: warehouses, crane, dock
  _harbor(cx,cz,rng) {
    // Dock planks
    this._plane(cx,cz, CFG.BLOCK-0.5,CFG.BLOCK-0.5, 0x1c1408, 0.018);
    for (let i=0; i<8; i++) this._box(cx-20+i*6, 0.2, cz, 5.5,0.3,CFG.BLOCK*0.85, 0x3a2810,0.95);
    // Warehouse
    this._box(cx-10, 0, cz-10, 22,7,16, 0x1e2830,0.9,0.3);
    this._box(cx-10, 7, cz-10, 23,0.6,17, 0x181e26,0.8,0.4);
    this.phys.addBox(cx-10,cz-10,11.3,8.3);
    // Crane
    const kx=cx+12, kz=cz;
    this._box(kx,0,kz, 1.2,18,1.2, 0xeedd22,0.6,0.4);
    this._box(kx+7,18,kz, 14,0.8,0.8, 0xeedd22,0.6,0.4);
    this._cyl(kx+8,10,kz, 0.08,9, 0xcccc00,0.5,4);
    // Crates
    [[4,2,0xcc6622],[2,-4,0x886622],[-4,-2,0xaa7744],[0,6,0xcc7722]].forEach(([dx,dz,col])=>{
      this._box(cx+dx, 0, cz+dz, 2.5,2.5,2.5, col, 0.88);
    });
    // Point light
    const pl=new THREE.PointLight(0xffe8a0, 1.0, 40, 1.5);
    pl.position.set(cx,20,cz); this.scene.add(pl);
  }

  // Marina: sailboats, lighthouse, pier
  _marina(cx,cz,rng) {
    this._plane(cx,cz, CFG.BLOCK-0.5,CFG.BLOCK-0.5, 0x1a3a5a, 0.018);
    // Water
    this._plane(cx+10,cz, CFG.BLOCK*0.45,CFG.BLOCK-1, 0x2266aa, 0.02, 0.15);
    // Pier
    for (let i=0; i<5; i++) this._box(cx-8+i*3.5, 0.3, cz, 3.2,0.3,CFG.BLOCK*0.7, 0x3a2c18,0.9);
    // Sailboats
    for (let i=0; i<3; i++) {
      const bx=cx+8+i*7, bz=cz+(rng()-0.5)*25;
      this._box(bx,0.4,bz, 3,0.8,7, 0xeeddcc,0.5,0.1);
      this._cyl(bx,1,bz, 0.1,8, 0x885522,0.8);
      // Sail (simple plane tilted like a triangle)
      const sail=new THREE.Mesh(new THREE.PlaneGeometry(2.2,5),
        new THREE.MeshBasicMaterial({color:0xf5f5e8,side:THREE.DoubleSide}));
      sail.position.set(bx,4,bz); sail.rotation.y=rng()*0.4; sail.rotation.z=0.18; this.scene.add(sail);
    }
    // Lighthouse
    this._cyl(cx-18,0,cz, 1.4,14, 0xf0eeee,0.5,12);
    this._cone(cx-18,14,cz, 2.2,3, 0xcc2222,0.5,12);
    this._box(cx-18,14,cz, 1.5,1.5,1.5, 0xffe8a0,0.1,0.5,2);
    const pl=new THREE.PointLight(0xffffcc,1.5,50,1.8);
    pl.position.set(cx-18,16,cz); this.scene.add(pl);
  }

  // Waterfront promenade
  _waterfront(cx,cz,rng) {
    this._plane(cx+14,cz, CFG.BLOCK*0.45,CFG.BLOCK-1, 0x1a6aaa, 0.018, 0.15);
    // Railing
    for (let i=0; i<10; i++) {
      const rz=cz-22+i*5;
      this._cyl(cx+18, 0, rz, 0.12, 1.1, 0xaaaacc, 0.5, 6);
      if (i<9) this._box(cx+18, 1.05, rz+2.5, 0.08,0.08,5, 0xaaaacc, 0.5, 0.5);
    }
    // Benches + lamps alternating
    for (let i=0; i<5; i++) {
      const rz=cz-20+i*9;
      this._bench(cx+10, rz, Math.PI/2);
      this._streetLamp(cx+14, rz+4, 0xffffff);
    }
    // Kiosk
    this._box(cx-10, 0, cz, 4,3.5,4, 0xddcc88,0.8);
    this._box(cx-10, 3.5, cz, 5,0.3,5, 0xff6644,0.5);
  }

  // Chinatown: pagoda style, red/gold
  _chinatown(cx,cz,rng) {
    // Main pagoda building
    const bw=18, bh=12, bd=16;
    this._box(cx,0,cz, bw,bh,bd, 0xcc2211,0.75);
    // Tiered roof
    [[bw+3,bh+0.5],[bw+6,bh+2.5],[bw+2,bh+4.5]].forEach(([rw,ry],i)=>{
      this._box(cx,ry,cz, rw,0.7,bd+3-i, 0x880000,0.7);
    });
    // Gold trim
    this._box(cx,bh-1,cz, bw+0.2,0.5,bd+0.2, 0xffcc00,0.4,0.5,0.3);
    this.phys.addBox(cx,cz,9.3,8.3);
    // Side buildings
    [[-16,0],[16,0],[0,-14]].forEach(([dx,dz])=>{
      const sh=5+rng()*4;
      this._box(cx+dx,0,cz+dz, 8,sh,8, pick([0xcc2211,0xaa1a08,0xbb2218],rng),0.75);
      this._box(cx+dx,sh,cz+dz, 9.5,0.6,9.5, 0x880000,0.7);
      this.phys.addBox(cx+dx,cz+dz,4.3,4.3);
    });
    // Lanterns
    for (let i=0; i<8; i++) {
      const x=cx+(rng()-0.5)*36, z=cz+(rng()-0.5)*30;
      this._sphere(x, 3.8, z, 0.55, 0xff4400, 0.1);
      const l=this._basic(new THREE.SphereGeometry(0.5,8,6), 0xff4400);
      l.material.transparent=true; l.material.opacity=0.8;
      l.position.set(x,4.3,z); this.scene.add(l);
    }
    // Gate arch
    this._box(cx,0,cz+bd/2+4, 10,0.5,0.5, 0xcc2211,0.7);
    this._box(cx,0,cz+bd/2+4, 10,5,0.4, 0xcc2211,0.7);
    this._box(cx,4.5,cz+bd/2+4, 12,0.7,1.2, 0x880000,0.7);
    // Neon red glow
    const pl=new THREE.PointLight(0xff2200,1.5,45,1.8);
    pl.position.set(cx,8,cz); this.scene.add(pl);
  }

  // Campus: academic buildings, green lawn
  _campus(cx,cz,rng) {
    // Main hall
    const bw=20, bh=10, bd=16;
    this._dayBuilding(cx,cz, bw,bh,bd,'campus',rng, 0xe8dcc0);
    // Columns
    [-bw/2+2, bw/2-2].forEach(dx=>{
      for (let i=0; i<3; i++) this._cyl(cx+dx, 0, cz-6+i*4, 0.55,bh*0.85, 0xf0ead8,0.5);
    });
    // Side buildings
    [[-18,0],[18,0]].forEach(([dx,dz])=>{
      this._dayBuilding(cx+dx,cz+dz, 10,7,12,'campus',rng, 0xddd0b0);
    });
    // Statue
    this._cyl(cx, 0, cz+bd/2+7, 0.6,2, 0xcccccc,0.6,8);
    this._sphere(cx, 2, cz+bd/2+7, 0.9, 0xbbbbbb, 0.5);
    // Fountain
    this._fountain(cx, cz+bd/2+14);
    // Benches + trees
    for (let i=0; i<5; i++) {
      this._bench(cx+(i-2)*8, cz+bd/2+8, 0);
      this._tree(cx+(i-2)*8+3, cz+bd/2+3, 4+rng()*3, rng);
    }
    // Flag pole
    this._cyl(cx+20, 0, cz, 0.15,10, 0xaaaaaa,0.5,6);
    this._box(cx+20+1, 9, cz, 3,1.8,0.15, 0xff3333,0.4);
    const pl=new THREE.PointLight(0xfff4d0,0.8,40,1.5);
    pl.position.set(cx,12,cz); this.scene.add(pl);
  }

  // Stadium: big oval, floodlights
  _stadium(cx,cz,rng) {
    const R=20, H=10, segs=24;
    // Outer ring
    const outerMat=new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:0.9,metalness:0.2});
    const outer=new THREE.Mesh(new THREE.CylinderGeometry(R,R,H,segs,1,true),outerMat);
    outer.position.set(cx,H/2,cz); outer.castShadow=true; this.scene.add(outer);
    // Field
    this._plane(cx,cz, R*1.4,R*1.1, 0x2a7a20, 0.016);
    // Field markings
    this._plane(cx,cz, R*1.2,0.4, 0xffffff, 0.02);
    this._plane(cx,cz, 0.4,R*0.9, 0xffffff, 0.02);
    // Seating tier
    const seatMat=new THREE.MeshStandardMaterial({color:0x3355cc,roughness:0.8});
    const seats=new THREE.Mesh(new THREE.CylinderGeometry(R-1,R-1,H*0.6,segs,1,true),seatMat);
    seats.position.set(cx,H*0.3,cz); this.scene.add(seats);
    // Floodlight towers
    [0,Math.PI/2,Math.PI,3*Math.PI/2].forEach(a=>{
      const fx=cx+Math.cos(a)*(R+3), fz=cz+Math.sin(a)*(R+3);
      this._cyl(fx,H,fz, 0.4,14, 0xccaa44,0.6,6);
      this._box(fx,H+14,fz, 4,1.2,2, 0xffffee,0.2,0.5,1.5);
      const fl=new THREE.PointLight(0xfff8e0,1.2,60,1.5);
      fl.position.set(fx,H+15,fz); this.scene.add(fl);
    });
    this.phys.addBox(cx,cz,R+0.5,R+0.5);
  }

  // Hospital: white/clean
  _hospital(cx,cz,rng) {
    const bw=22, bh=14, bd=18;
    this._box(cx,0,cz, bw,bh,bd, 0xf4f4f2,0.55,0.05);
    this._box(cx,bh,cz, bw+1,0.6,bd+1, 0xe8e8e6,0.55);
    // Red cross sign
    this._box(cx,bh-1,cz+bd/2+0.1, 3.5,0.6,0.2, 0xff3333,0.3,0,0.8);
    this._box(cx,bh-1,cz+bd/2+0.1, 0.6,3.5,0.2, 0xff3333,0.3,0,0.8);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Side wing
    this._box(cx+bw/2+7,0,cz-4, 14,bh*0.6,12, 0xf0f0ee,0.55);
    this.phys.addBox(cx+bw/2+7,cz-4,7.4,6.4);
    // Helipad
    this._plane(cx,cz, bw,bd, 0x3355aa, bh+0.05);
    this._plane(cx,cz, 6,6, 0xffffff, bh+0.1);
    this._plane(cx,cz, 6,1, 0xff4444, bh+0.11);
    this._plane(cx,cz, 1,6, 0xff4444, bh+0.11);
    // Bright lighting
    const pl=new THREE.PointLight(0xffffff,1.1,45,1.5);
    pl.position.set(cx,18,cz); this.scene.add(pl);
  }

  // Construction site: scaffolding, crane
  _construction(cx,cz,rng) {
    // Skeleton building (exposed floors)
    const bw=20, bd=18, floors=4;
    for (let f=0; f<floors; f++) {
      this._box(cx,f*3+0.1,cz, bw,0.3,bd, 0x9a9090,0.9,0.2);
      [-bw/2+1,bw/2-1].forEach(dx=>[-bd/2+1,bd/2-1].forEach(dz=>{
        this._box(cx+dx,f*3,cz+dz, 0.8,3,0.8, 0x888080,0.8,0.3);
      }));
    }
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Scaffolding
    this._box(cx+bw/2+2,0,cz, 0.3,floors*3+2,0.3, 0xaaaa88,0.6,0.4);
    this._box(cx+bw/2+6,0,cz, 0.3,floors*3+2,0.3, 0xaaaa88,0.6,0.4);
    for (let f=0; f<=floors; f++)
      this._box(cx+bw/2+4,f*3,cz, 4,0.15,0.15, 0xaaaa88,0.6,0.4);
    // Tower crane
    const kx=cx-bw/2-5, kz=cz;
    this._box(kx,0,kz, 1.5,20,1.5, 0xffcc00,0.6,0.3);
    this._box(kx+8,20,kz, 16,0.8,0.8, 0xffcc00,0.6,0.3);
    this._box(kx-3,20,kz, 6,0.8,0.8, 0xffcc00,0.6,0.3);
    this._cyl(kx+15, 12, kz, 0.08,10, 0xddcc00,0.5,4);
    // Materials piles
    for (let i=0; i<5; i++)
      this._box(cx+(rng()-0.5)*20, 0.5, cz+(rng()-0.5)*16, 1.5,1,1.5, 0x888888,0.95);
    // Mud ground
    this._plane(cx,cz, CFG.BLOCK-1,CFG.BLOCK-1, 0x4a3828, 0.016);
  }

  // Slum: rundown dark buildings
  _slum(cx,cz,rng) {
    for (let i=0; i<3+Math.floor(rng()*2); i++) {
      const bw=7+rng()*8, bd=7+rng()*6, bh=3+rng()*5;
      const x=cx+(rng()-0.5)*CFG.BLOCK*0.7, z=cz+(rng()-0.5)*CFG.BLOCK*0.7;
      const col=pick([0x1a1612,0x141210,0x1c1814,0x181410],rng);
      this._box(x,0,z, bw,bh,bd, col, 0.97);
      // Crumbling roof
      this._box(x+(rng()-0.5)*bw*0.2, bh, z+(rng()-0.5)*bd*0.2, bw*0.8,0.3,bd*0.8, 0x111008,0.97);
      this.phys.addBox(x,z,bw/2+0.3,bd/2+0.3);
    }
    // Debris
    for (let i=0; i<6; i++) {
      const col=pick([0x442211,0x332208,0x3a2218],rng);
      this._box(cx+(rng()-0.5)*40, 0.2, cz+(rng()-0.5)*40, 1+rng()*2,0.6+rng(),0.8+rng()*1.5, col,0.97);
    }
    // Dim warm light
    const pl=new THREE.PointLight(0xff6622,0.8,25,2);
    pl.position.set(cx,5,cz); this.scene.add(pl);
  }

  // Shopping mall: large structure
  _mall(cx,cz,rng) {
    const bw=34, bh=8, bd=28;
    const ws=this._dayWin[Math.floor(rng()*this._dayWin.length)];
    const mat=new THREE.MeshStandardMaterial({map:ws.m,roughness:0.6,metalness:0.1});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat);
    body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Glass atrium dome
    const dome=this._mesh(new THREE.SphereGeometry(8,16,12,0,Math.PI*2,0,Math.PI*0.5),0x88bbdd,0.05,0.2);
    dome.position.set(cx,bh,cz); dome.material.transparent=true; dome.material.opacity=0.5; this.scene.add(dome);
    // Awning entrance
    this._box(cx, 7.5, cz+bd/2+1.5, bw*0.4,0.3,3, 0x3355aa,0.5,0.2,0.15);
    // Parking lot lines
    for (let i=-3; i<=3; i++) {
      this._plane(cx+i*5, cz+bd/2+12, 0.3,7, 0xffffff, 0.018);
    }
    // Mall sign
    this._box(cx, bh+0.6, cz+bd/2+0.1, bw*0.6,1.4,0.2, 0xff4422,0.4,0,0.5);
    const pl=new THREE.PointLight(0xffffff,1.0,50,1.5);
    pl.position.set(cx,12,cz); this.scene.add(pl);
  }

  // Cemetery: headstones, chapel, crosses
  _cemetery(cx,cz,rng) {
    this._plane(cx,cz, CFG.BLOCK-0.5,CFG.BLOCK-0.5, 0x0e1208, 0.016);
    // Headstones
    for (let i=0; i<12+Math.floor(rng()*8); i++) {
      const x=cx+(rng()-0.5)*46, z=cz+(rng()-0.5)*46;
      const h=0.8+rng()*0.8;
      this._box(x,0,z, 0.6,h,0.18, pick([0x666666,0x555555,0x777766],rng),0.95);
    }
    // Crosses
    for (let i=0; i<5; i++) {
      const x=cx+(rng()-0.5)*40, z=cz+(rng()-0.5)*38;
      this._box(x,0,z, 0.2,1.5,0.2, 0x888888,0.9);
      this._box(x,0.9,z, 0.7,0.2,0.2, 0x888888,0.9);
    }
    // Chapel
    const chx=cx+10, chz=cz-10;
    this._box(chx,0,chz, 8,5,10, 0x888878,0.9);
    this._pitchedRoof(chx,chz, 8,10, 3,5, new THREE.MeshStandardMaterial({color:0x666658,roughness:0.9}));
    this._box(chx,6.5,chz-5.2, 1.5,3,0.15, 0x555548,0.9);
    this.phys.addBox(chx,chz,4.3,5.3);
    // Gate arch
    this._box(cx,0,cz+CFG.BLOCK/2-4, 0.4,3.5,0.4, 0x333330,0.85,0.4);
    this._box(cx+5,0,cz+CFG.BLOCK/2-4, 0.4,3.5,0.4, 0x333330,0.85,0.4);
    this._box(cx+2.5,3.5,cz+CFG.BLOCK/2-4, 10.4,0.5,0.4, 0x333330,0.85,0.4);
    // Willow-like tree
    for (let i=0; i<3; i++) {
      const tx=cx+(rng()-0.5)*30, tz=cz+(rng()-0.5)*30;
      this._cyl(tx,0,tz, 0.22,5, 0x2a2218,0.9,6);
      for (let j=0; j<6; j++) {
        const a=j*Math.PI/3+rng()*0.3, r=1.5+rng()*1.5;
        const droop=this._mesh(new THREE.CylinderGeometry(0.06,0.04,3+rng()*2,4),0x2a3a18,0.9);
        droop.position.set(tx+Math.cos(a)*r,4,tz+Math.sin(a)*r);
        droop.rotation.z=Math.PI*0.15*Math.sin(a+0.5);
        this.scene.add(droop);
      }
    }
    // Eerie light
    const pl=new THREE.PointLight(0x88aa66,0.8,35,2);
    pl.position.set(cx,6,cz); this.scene.add(pl);
  }

  // Mountain: rocky terrain
  _mountain(cx,cz,rng) {
    this._plane(cx,cz, CFG.BLOCK-0.5,CFG.BLOCK-0.5, 0x363230, 0.016);
    // Rock formations
    for (let i=0; i<5+Math.floor(rng()*4); i++) {
      const rx=cx+(rng()-0.5)*46, rz=cz+(rng()-0.5)*46;
      const rw=4+rng()*10, rh=5+rng()*15, rd=4+rng()*10;
      const rock=new THREE.Mesh(
        new THREE.DodecahedronGeometry(Math.min(rw,rd)/2*0.9),
        new THREE.MeshStandardMaterial({color:pick([0x555048,0x484440,0x606058,0x4a4844],rng),roughness:0.97})
      );
      rock.scale.set(rw/3.5,rh/3.5,rd/3.5);
      rock.position.set(rx,rh/4,rz); rock.rotation.y=rng()*Math.PI; rock.castShadow=true; this.scene.add(rock);
      this.phys.addBox(rx,rz,rw/2,rd/2);
    }
    // Snow caps
    for (let i=0; i<3; i++) {
      const sx=cx+(rng()-0.5)*30, sz=cz+(rng()-0.5)*30;
      const sh=8+rng()*12;
      this._cone(sx,sh*0.4,sz, 3+rng()*3,sh, 0x363230,0.95);
      this._cone(sx,sh*0.95,sz, 2+rng()*2,sh*0.2, 0xf0f0f8,0.2); // snow
    }
    // Pine trees
    for (let i=0; i<5; i++)
      this._tree(cx+(rng()-0.5)*40, cz+(rng()-0.5)*40, 5+rng()*5, rng);
  }

  // Desert: cacti, rocks, sand
  _desert(cx,cz,rng) {
    // Cacti
    for (let i=0; i<4+Math.floor(rng()*4); i++) {
      const dx=cx+(rng()-0.5)*44, dz=cz+(rng()-0.5)*44;
      const h=3+rng()*4;
      this._cyl(dx,0,dz, 0.4,h, 0x3a6a22,0.85,8);
      // Arms
      if (rng()>0.4) {
        const ah=h*0.5, ar=h*0.3;
        this._cyl(dx+ar,ah,dz, 0.28,ar*0.8, 0x3a6a22,0.85,6);
        this._cyl(dx+ar,ah+ar*0.7,dz, 0.28,ar*0.4, 0x3a6a22,0.85,6);
      }
      if (rng()>0.5) {
        const ah=h*0.65, ar=h*0.25;
        this._cyl(dx-ar,ah,dz, 0.24,ar*0.7, 0x3a6a22,0.85,6);
        this._cyl(dx-ar,ah+ar*0.65,dz, 0.24,ar*0.35, 0x3a6a22,0.85,6);
      }
    }
    // Rocks
    for (let i=0; i<5+Math.floor(rng()*4); i++) {
      const rx=cx+(rng()-0.5)*44, rz=cz+(rng()-0.5)*44, rs=0.6+rng()*2;
      this._sphere(rx, rs*0.3, rz, rs, pick([0xb8a070,0xc4a868,0xa89060],rng));
    }
    // Tumbleweed
    for (let i=0; i<3; i++) {
      this._sphere(cx+(rng()-0.5)*40, 0.6, cz+(rng()-0.5)*40, 0.7, 0xaa8840, 0.98);
    }
    // Mesa plateau
    if (rng()>0.5) {
      const mx=cx+(rng()-0.5)*20, mz=cz+(rng()-0.5)*20, mh=4+rng()*5;
      this._box(mx,0,mz, 12+rng()*8,mh,10+rng()*8, pick([0xb88050,0xc49060,0xaa7848],rng),0.95);
      this.phys.addBox(mx,mz,7,6);
    }
    // Sun light (intense yellow)
    const pl=new THREE.PointLight(0xffe880,1.2,55,1.5);
    pl.position.set(cx,20,cz); this.scene.add(pl);
  }

  // Zoo: animal enclosures, trees, signs
  _zoo(cx,cz,rng) {
    this._plane(cx,cz, CFG.BLOCK-0.5,CFG.BLOCK-0.5, 0x1e3a16, 0.016);
    const encCols=[0x334422,0x2a3c1e,0x304028,0x283820];
    [[0.2,-0.2],[-.2,0.15],[0.1,0.22],[-0.15,-0.12]].forEach(([dx,dz])=>{
      const ex=cx+dx*CFG.BLOCK, ez=cz+dz*CFG.BLOCK;
      const ew=10+rng()*6, ed=8+rng()*5;
      // Enclosure walls
      const wMat=new THREE.MeshStandardMaterial({color:pick(encCols,rng),roughness:0.9});
      [[-ew/2,0,0,1.8,ed],[ew/2,0,0,1.8,ed],[0,0,-ed/2,ew,1.8,0.5],[0,0,ed/2,ew,1.8,0.5]].forEach(([px,py,pz,w,h,d])=>{
        const m=new THREE.Mesh(new THREE.BoxGeometry(w||0.5,h,d||0.5),wMat);
        m.position.set(ex+px,py+h/2,ez+pz); this.scene.add(m);
      });
      // Grass inside
      this._plane(ex,ez, ew-0.5,ed-0.5, 0x2a6020, 0.018);
      // Rocks inside
      for (let r=0; r<2; r++) this._sphere(ex+(rng()-0.5)*ew*0.6, 0.5, ez+(rng()-0.5)*ed*0.6, 0.7, 0x888066,0.9);
      // Sign
      this._box(ex+ew/2+0.5, 0, ez-ed/2+2, 0.15,1.6,0.15, 0x886644,0.8);
      this._box(ex+ew/2+0.5, 1.6, ez-ed/2+2, 1.2,0.7,0.15, pick([0xffcc44,0xff8844,0x88ccff],rng),0.4,0,0.3);
    });
    // Trees
    for (let i=0; i<5; i++) this._tree(cx+(rng()-0.5)*46, cz+(rng()-0.5)*46, 4+rng()*4, rng);
  }

  // Golf course: green, sand bunkers, flags
  _golf(cx,cz,rng) {
    // Sand bunkers
    for (let i=0; i<2+Math.floor(rng()*2); i++) {
      const bx=cx+(rng()-0.5)*40, bz=cz+(rng()-0.5)*40;
      this._plane(bx,bz, 6+rng()*4,5+rng()*3, 0xd4b870, 0.018);
    }
    // Holes with flags
    for (let i=0; i<3; i++) {
      const hx=cx+(rng()-0.5)*40, hz=cz+(rng()-0.5)*40;
      this._plane(hx,hz, 1.5,1.5, 0x111111, 0.02);
      this._cyl(hx,0,hz, 0.06,2.5, 0xcccccc,0.5,6);
      this._box(hx,2.5,hz+0.6, 1.4,0.8,0.12, pick([0xff3333,0x3333ff,0x33cc33],rng),0.4,0,0.3);
    }
    // Club house
    this._box(cx-20, 0, cz-20, 12,5,10, 0xeedd88,0.7);
    this._pitchedRoof(cx-20,cz-20, 12,10, 3,5,
      new THREE.MeshStandardMaterial({color:0x553322,roughness:0.9}));
    this.phys.addBox(cx-20,cz-20,6.3,5.3);
    // Trees around
    for (let i=0; i<6; i++) this._tree(cx+(rng()-0.5)*52, cz+(rng()-0.5)*52, 4+rng()*4, rng);
  }

  // ──────────────────────────────────────────────────────────────
  //  SHARED HELPERS
  // ──────────────────────────────────────────────────────────────

  // Neon building (downtown/commercial)
  _neonBuilding(cx,cz, bw,bh,bd, style, rng) {
    const wsIdx=Math.floor(rng()*this._neonWin.length);
    const ws=this._neonWin[wsIdx];
    const mat=new THREE.MeshStandardMaterial({
      map:ws.m, emissiveMap:ws.e, emissive:new THREE.Color(ws.col),
      emissiveIntensity: style==='tower'?1.1:0.6, roughness:0.85, metalness:0.08,
    });
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat);
    body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    const roofMat=new THREE.MeshStandardMaterial({color:0x0c1018,roughness:0.9,metalness:0.1});
    if (style==='tower') {
      this._box(cx,bh,cz, bw+0.9,1.6,bd+0.9, 0x0c1018,0.9,0.1);
      this._cyl(cx,bh+1.6,cz, 0.18,6, 0x1a2030,0.6,0.5,6);
      const warn=this._basic(new THREE.SphereGeometry(0.32,8,6),0xff2255);
      warn.position.set(cx,bh+8,cz); this.scene.add(warn);
      // Billboard
      if (rng()>0.35) {
        const nCol=pick([0xff5edc,0x5ef9ff,0xffe35e,0x8affa8,0xb585ff],rng);
        const nw=Math.min(bw,bd)*0.55, nh=3+rng()*4;
        const nm=this._basic(new THREE.PlaneGeometry(nw,nh),nCol);
        const yp=bh*0.45+rng()*bh*0.38;
        const side=Math.floor(rng()*4);
        if (side===0) nm.position.set(cx,yp,cz+bd/2+0.03);
        else if (side===1){nm.position.set(cx,yp,cz-bd/2-0.03);nm.rotation.y=Math.PI;}
        else if (side===2){nm.position.set(cx+bw/2+0.03,yp,cz);nm.rotation.y=-Math.PI/2;}
        else{nm.position.set(cx-bw/2-0.03,yp,cz);nm.rotation.y=Math.PI/2;}
        this.scene.add(nm);
      }
    } else {
      this._box(cx,bh,cz, bw+1,0.8,bd+1, 0x0c1018,0.9,0.1);
    }
    this.phys.addBox(cx,cz,bw/2+0.45,bd/2+0.45);
  }

  // Day building (warm/residential/campus)
  _dayBuilding(cx,cz, bw,bh,bd, style, rng, col=0xe8d8b0) {
    const ws=this._dayWin[Math.floor(rng()*this._dayWin.length)];
    const mat=new THREE.MeshStandardMaterial({
      map:ws.m, emissiveMap:ws.e, emissive:new THREE.Color(0xffe8c0),
      emissiveIntensity:0.1, roughness:0.75, metalness:0.05, color:col,
    });
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat);
    body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    const roofMat=new THREE.MeshStandardMaterial({color:0x7a5030,roughness:0.9});
    if (style==='house'||style==='town'||style==='campus')
      this._pitchedRoof(cx,cz,bw,bd,bh*(style==='campus'?0.28:0.42),bh,roofMat);
    else this._box(cx,bh,cz, bw+0.8,0.7,bd+0.8, 0x885030,0.9);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
  }

  // Cottage (village)
  _cottage(cx,cz,rng) {
    const bw=7+rng()*5, bd=8+rng()*4, bh=3.5+rng()*2;
    const wCol=pick([0xddccaa,0xc8b888,0xd4c090,0xe0d0a0,0xc0b070],rng);
    this._box(cx,0,cz, bw,bh,bd, wCol, 0.88);
    const rCol=pick([0x663322,0x552211,0x884422,0x7a3318],rng);
    this._pitchedRoof(cx,cz,bw,bd,bh*0.55,bh,
      new THREE.MeshStandardMaterial({color:rCol,roughness:0.92}));
    // Chimney
    const chH=bh*0.5+rng()*0.8;
    this._box(cx+bw*0.2, bh, cz, 0.7,chH,0.9, 0x3a2c20,0.92);
    // Glowing windows
    const winCol=pick([0xffd080,0xffe0a0,0xffc060],rng);
    [-0.28,0.28].forEach(ox=>{
      const win=this._mesh(new THREE.BoxGeometry(0.9,0.75,0.12),winCol,0.05,0.1);
      win.material.emissive=new THREE.Color(winCol); win.material.emissiveIntensity=0.8;
      win.material.transparent=true; win.material.opacity=0.85;
      win.position.set(cx+ox*bw, bh*0.52, cz+bd/2+0.06); this.scene.add(win);
    });
    this.phys.addBox(cx,cz,bw/2+0.35,bd/2+0.35);
    // Warm light
    const pl=new THREE.PointLight(0xffc860,0.8,15,2);
    pl.position.set(cx,bh+1,cz); this.scene.add(pl);
  }

  // Pitched roof
  _pitchedRoof(cx,cz, bw,bd, rh, baseY, mat) {
    const slabW=Math.sqrt(rh*rh+(bw/2)*(bw/2))+0.5;
    [bw/4,-bw/4].forEach((dx,i)=>{
      const s=new THREE.Mesh(new THREE.BoxGeometry(slabW,0.22,bd+0.7),mat);
      s.position.set(cx+dx,baseY+rh/2,cz);
      s.rotation.z=i===0?Math.atan2(rh,bw/2):-Math.atan2(rh,bw/2);
      s.castShadow=true; this.scene.add(s);
    });
    const ridge=new THREE.Mesh(new THREE.BoxGeometry(0.26,0.26,bd+0.9),mat);
    ridge.position.set(cx,baseY+rh,cz); this.scene.add(ridge);
  }

  // Fountain
  _fountain(cx,cz) {
    const sMat=new THREE.MeshStandardMaterial({color:0x2a2e38,roughness:0.7,metalness:0.2});
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(2.8,3.1,0.65,18,1,true),sMat);
    basin.position.set(cx,0.32,cz); this.scene.add(basin);
    const floor=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,0.1,18),sMat);
    floor.position.set(cx,0.04,cz); this.scene.add(floor);
    const water=this._mesh(new THREE.CircleGeometry(2.7,18),0x5ef9ff,0.04,0.1);
    water.material.transparent=true; water.material.opacity=0.72;
    water.material.emissive=new THREE.Color(0x5ef9ff); water.material.emissiveIntensity=0.25;
    water.rotation.x=-Math.PI/2; water.position.set(cx,0.62,cz); this.scene.add(water);
    const pil=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.22,1.8,8),sMat);
    pil.position.set(cx,0.65,cz); this.scene.add(pil);
    const top=new THREE.Mesh(new THREE.SphereGeometry(0.4,8,6),sMat);
    top.position.set(cx,1.7,cz); this.scene.add(top);
  }

  // Tree (conifer)
  _tree(x,z,h=5,rng=Math.random) {
    const tH=h*0.42, tR=0.16+rng()*0.08;
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(tR*0.6,tR+0.05,tH,7),
      new THREE.MeshStandardMaterial({color:0x2e1a0a,roughness:0.92}));
    trunk.position.set(x,tH/2,z); trunk.castShadow=true; this.scene.add(trunk);
    const leafCols=[0x1a4820,0x1e5522,0x224e26,0x1a4018,0x267030];
    for (let i=0; i<4; i++) {
      const lh=h*0.36+i*0.36, lr=1.2+i*0.24-i*0.04;
      const ly=tH+lh/2*(1-0.08*i)+i*0.25;
      const leaf=new THREE.Mesh(new THREE.ConeGeometry(lr*(1-0.1*i),lh,9),
        new THREE.MeshStandardMaterial({color:leafCols[i%5],roughness:0.92}));
      leaf.position.set(x,ly-i*0.16,z); leaf.castShadow=true; this.scene.add(leaf);
    }
    this.phys.addBox(x,z,tR+0.1,tR+0.1);
  }

  // Palm tree (beach/tropical)
  _palmTree(x,z,h=7,rng=Math.random) {
    // Curved trunk (approximate with segments)
    const tilt=rng()*0.25-0.12;
    for (let i=0; i<3; i++) {
      const seg=new THREE.Mesh(new THREE.CylinderGeometry(0.28-i*0.05,0.32-i*0.04,h/3,8),
        new THREE.MeshStandardMaterial({color:0xaa8844,roughness:0.9}));
      seg.position.set(x+tilt*i*h/3, i*h/3+h/6, z);
      seg.rotation.z=tilt*0.4; seg.castShadow=true; this.scene.add(seg);
    }
    // Fronds
    for (let f=0; f<8; f++) {
      const a=f*Math.PI/4, fr=rng()*0.3;
      const frond=new THREE.Mesh(new THREE.ConeGeometry(0.15,3.5+rng()*2,5),
        new THREE.MeshStandardMaterial({color:pick([0x2a6820,0x336a1a,0x287020],rng),roughness:0.85}));
      frond.position.set(x+Math.cos(a)*1.2+tilt*2, h-0.5, z+Math.sin(a)*1.2);
      frond.rotation.set(-0.8+rng()*0.3, a, -0.4+rng()*0.2); frond.castShadow=true; this.scene.add(frond);
    }
    // Coconuts
    for (let i=0; i<3; i++) {
      const ca=rng()*Math.PI*2;
      this._sphere(x+Math.cos(ca)*0.6+tilt*2, h-1.2, z+Math.sin(ca)*0.6, 0.28, 0x885522,0.9);
    }
  }

  // Park bench
  _bench(x,z,angle) {
    const g=new THREE.Group();
    const wMat=new THREE.MeshStandardMaterial({color:0x4a3820,roughness:0.85});
    const mMat=new THREE.MeshStandardMaterial({color:0x333844,roughness:0.5,metalness:0.4});
    const seat=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.14,0.82),wMat);
    seat.position.y=0.55; g.add(seat);
    const back=new THREE.Mesh(new THREE.BoxGeometry(2.4,0.62,0.12),wMat);
    back.position.set(0,0.88,0.35); g.add(back);
    [-0.9,0.9].forEach(lx=>{
      const leg=new THREE.Mesh(new THREE.BoxGeometry(0.12,0.55,0.82),mMat);
      leg.position.set(lx,0.27,0); g.add(leg);
    });
    g.position.set(x,0,z); g.rotation.y=angle; this.scene.add(g);
  }

  // Street lamp
  _streetLamp(x,z,col=0xffe8a0) {
    const poleMat=new THREE.MeshStandardMaterial({color:0x2e3240,metalness:0.6,roughness:0.4});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,6,6),poleMat);
    pole.position.set(x,3,z); this.scene.add(pole);
    const head=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.35,0.85),
      new THREE.MeshBasicMaterial({color:col}));
    head.position.set(x,6.18,z); this.scene.add(head);
    const pl=new THREE.PointLight(col,0.8,12,2);
    pl.position.set(x,6,z); this.scene.add(pl);
  }

  // ── Global Props ──────────────────────────────────────────────
  _globalProps() {
    const rng=this._rng;
    const HALF=CFG.HALF;
    // Street lamps along all roads
    for (let col=0; col<=CFG.GRID; col++) {
      for (let row=0; row<CFG.GRID; row++) {
        const zone=CITY[row]?.[Math.min(col,CFG.GRID-1)];
        if (zone===Z.FOREST||zone===Z.MOUNTAIN) continue;
        const rx=-HALF+col*CFG.CELL, rz=-HALF+row*CFG.CELL+CFG.CELL/2;
        const lamCol=zone===Z.CLUB?0xff44cc:zone===Z.CHINATOWN?0xff4400:0xffe8a0;
        [-10,10].forEach(off=>this._streetLamp(rx+off, rz, lamCol));
      }
    }
    // Fire hydrants
    const hydMat=new THREE.MeshStandardMaterial({color:0xff2222,roughness:0.6,metalness:0.3});
    for (let i=0; i<30; i++) {
      const col=Math.floor(rng()*CFG.GRID), row=Math.floor(rng()*CFG.GRID);
      const rx=-HALF+col*CFG.CELL+(rng()-0.5)*10;
      const rz=-HALF+row*CFG.CELL+CFG.CELL/2+(rng()-0.5)*CFG.CELL*0.6;
      const hyd=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.27,0.58,8),hydMat);
      hyd.position.set(rx,0.29,rz); this.scene.add(hyd);
    }
  }

  // ── Boundary ──────────────────────────────────────────────────
  _boundary() {
    const HALF=CFG.HALF+6;
    [[HALF,0,5,HALF],[-HALF,0,5,HALF],[0,HALF,HALF,5],[0,-HALF,HALF,5]]
      .forEach(([cx,cz,hw,hd])=>this.phys.addBox(cx,cz,hw,hd));
  }
}
