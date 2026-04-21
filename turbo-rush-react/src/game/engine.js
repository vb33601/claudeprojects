// ═══════════════════════════════════════════════════════════════
//  TURBO RUSH 3D  —  React-ready game engine
//  Three.js r160 | Sky addon | Bloom | FXAA | Speed-blur | PBR
// ═══════════════════════════════════════════════════════════════
import * as THREE from 'three';
import { Sky }            from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass }     from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass }from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass }     from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader }     from 'three/examples/jsm/shaders/FXAAShader.js';

// ── Track definitions ──────────────────────────────────────────
export const TRACKS = [
  {
    name:'GRAND PRIX', type:'F1 Circuit', diff:3, color:'#ff5500', trackW:24, aiSpeed:66,
    pts:[[0,-225],[55,-215],[115,-185],[170,-130],[210,-50],[225,35],[200,115],
         [145,175],[65,215],[-25,228],[-105,205],[-165,148],[-205,65],
         [-215,-25],[-192,-110],[-140,-178],[-65,-218]],
    sky:{ turbidity:4, rayleigh:1.5, mie:0.004, sunEl:68, azimuth:185 },
    fog:{ color:0x87ceeb, density:0.0022 },
    ground:0x3d8b3d, deco:'forest'
  },
  {
    name:'CITY SPRINT', type:'Street Circuit', diff:4, color:'#22aaff', trackW:19, aiSpeed:58,
    pts:[[0,-185],[75,-182],[130,-155],[155,-95],[125,-30],[155,18],
         [120,68],[55,92],[18,145],[-22,160],[-65,142],[-82,82],
         [-115,22],[-95,-52],[-115,-115],[-62,-165]],
    sky:{ turbidity:14, rayleigh:0.5, mie:0.015, sunEl:50, azimuth:200 },
    fog:{ color:0x888898, density:0.0035 },
    ground:0x4a5548, deco:'city'
  },
  {
    name:'OVAL SPEEDWAY', type:'High-Speed Oval', diff:2, color:'#ffdd00', trackW:32, aiSpeed:82,
    pts:[[0,-205],[85,-200],[162,-168],[208,-105],[222,-22],[222,22],
         [208,105],[162,168],[85,200],[0,205],[-85,200],[-162,168],
         [-208,105],[-222,22],[-222,-22],[-208,-105],[-162,-168],[-85,-200]],
    sky:{ turbidity:3, rayleigh:2.0, mie:0.003, sunEl:75, azimuth:170 },
    fog:{ color:0x77bbf0, density:0.0018 },
    ground:0x9c8860, deco:'speedway'
  },
  {
    name:'DESERT TWISTER', type:'Technical Hairpins', diff:5, color:'#ff8800', trackW:20, aiSpeed:60,
    pts:[[0,-195],[62,-165],[85,-92],[32,-48],[-35,-68],
         [-8,-18],[65,22],[88,82],[32,112],[-35,90],
         [-65,28],[-32,-22],[-82,-72],[-102,-145],[-52,-188]],
    sky:{ turbidity:8, rayleigh:1.2, mie:0.025, sunEl:35, azimuth:220 },
    fog:{ color:0xc08850, density:0.003 },
    ground:0xc4a060, deco:'desert'
  },
];

// ── Speed-blur + vignette custom shader ────────────────────────
const SpeedBlurShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSpeed:   { value: 0.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSpeed;
    varying vec2 vUv;
    void main(){
      vec2 center = vec2(0.5, 0.45);
      vec2 dir    = vUv - center;
      float blur  = uSpeed * 0.02;
      vec4  col   = vec4(0.0);
      for(int i=0;i<12;i++){
        float t = float(i)/11.0 - 0.5;
        col += texture2D(tDiffuse, vUv + dir*blur*t);
      }
      col /= 12.0;
      float vign = 1.0 - smoothstep(0.38, 1.15, length(dir)*(1.4+uSpeed*0.7));
      gl_FragColor = vec4(col.rgb*vign, 1.0);
    }
  `
};

// ── Chromatic-aberration flicker on hard corners ───────────────
const ChromaShader = {
  uniforms: { tDiffuse:{value:null}, uAmount:{value:0.0} },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uAmount; varying vec2 vUv;
    void main(){
      vec2 d = (vUv - 0.5) * uAmount;
      float r = texture2D(tDiffuse, vUv + d).r;
      float g = texture2D(tDiffuse, vUv    ).g;
      float b = texture2D(tDiffuse, vUv - d).b;
      gl_FragColor = vec4(r, g, b, 1.0);
    }
  `
};

// ── Seeded RNG ─────────────────────────────────────────────────
const mkRNG = s => () => { s^=s<<13; s^=s>>17; s^=s<<5; return (s>>>0)/4294967296; };

const SAMPLES_N = 480;
const PROG_N    = 800;
const TOTAL_LAPS = 3;

// ══════════════════════════════════════════════════════════════
//  DRAW TRACK PREVIEW (2-D canvas, no Three.js needed)
// ══════════════════════════════════════════════════════════════
export function drawTrackPreview(canvas, trackIdx) {
  const def = TRACKS[trackIdx];
  const pts = def.pts;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0,0,W,H);

  // Simple Catmull-Rom interpolation in 2-D
  function catmullPts(raw, closed=true, steps=120) {
    const out = [];
    const n = raw.length;
    for (let i=0; i<n; i++) {
      const p0 = raw[(i-1+n)%n], p1=raw[i], p2=raw[(i+1)%n], p3=raw[(i+2)%n];
      for (let s=0; s<steps; s++) {
        const t=s/steps, t2=t*t, t3=t2*t;
        const x = 0.5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3);
        const z = 0.5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3);
        out.push([x,z]);
      }
    }
    return out;
  }
  const cpts = catmullPts(pts);
  const xs=cpts.map(p=>p[0]), zs=cpts.map(p=>p[1]);
  const minX=Math.min(...xs), maxX=Math.max(...xs), minZ=Math.min(...zs), maxZ=Math.max(...zs);
  const pad=10, sc=Math.min((W-pad*2)/(maxX-minX),(H-pad*2)/(maxZ-minZ));
  const ox=W/2-(minX+maxX)/2*sc, oz=H/2-(minZ+maxZ)/2*sc;
  const tx=p=>ox+p[0]*sc, tz=p=>oz+p[1]*sc;

  ctx.strokeStyle='rgba(255,255,255,0.12)'; ctx.lineWidth=6; ctx.lineCap='round';
  ctx.beginPath(); cpts.forEach((p,i)=>i===0?ctx.moveTo(tx(p),tz(p)):ctx.lineTo(tx(p),tz(p))); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle=def.color; ctx.lineWidth=2.5;
  ctx.beginPath(); cpts.forEach((p,i)=>i===0?ctx.moveTo(tx(p),tz(p)):ctx.lineTo(tx(p),tz(p))); ctx.closePath(); ctx.stroke();
  ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(tx(cpts[0]),tz(cpts[0]),3.5,0,Math.PI*2); ctx.fill();
}

// ══════════════════════════════════════════════════════════════
//  RACING GAME CLASS
// ══════════════════════════════════════════════════════════════
export class RacingGame {
  constructor(container, onHUD, onFinish) {
    this._container = container;
    this._onHUD     = onHUD;
    this._onFinish  = onFinish;
    this._running   = false;
    this._raf       = null;
    this._lastT     = 0;

    this._initRenderer();
    this._initScene();
    this._initPost();
    this._initInput();
    this._initAudio();
    this._buildIdleWorld(0);
    this._loop();
  }

  // ── Renderer ────────────────────────────────────────────────
  _initRenderer() {
    const w = this._container.clientWidth  || window.innerWidth;
    const h = this._container.clientHeight || window.innerHeight;
    this._renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference:'high-performance' });
    this._renderer.setSize(w, h);
    this._renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this._renderer.shadowMap.enabled = true;
    this._renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this._renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this._renderer.toneMappingExposure = 1.1;
    this._renderer.outputColorSpace  = THREE.SRGBColorSpace;
    this._container.appendChild(this._renderer.domElement);

    this._camera = new THREE.PerspectiveCamera(65, w/h, 0.1, 900);
    this._camPos  = new THREE.Vector3(80,35,100);
    this._camLook = new THREE.Vector3();
    this._camera.position.copy(this._camPos);

    this._onResize = () => {
      const w2 = this._container.clientWidth  || window.innerWidth;
      const h2 = this._container.clientHeight || window.innerHeight;
      this._renderer.setSize(w2, h2);
      this._camera.aspect = w2/h2; this._camera.updateProjectionMatrix();
      this._composer.setSize(w2, h2);
      if (this._fxaaPass) this._fxaaPass.material.uniforms['resolution'].value.set(1/w2, 1/h2);
    };
    window.addEventListener('resize', this._onResize);
  }

  // ── Scene ───────────────────────────────────────────────────
  _initScene() {
    this._scene = new THREE.Scene();
    this._scene.fog = new THREE.FogExp2(0x87ceeb, 0.0022);
  }

  // ── Post-processing ─────────────────────────────────────────
  _initPost() {
    const w = this._container.clientWidth  || window.innerWidth;
    const h = this._container.clientHeight || window.innerHeight;
    this._composer = new EffectComposer(this._renderer);
    this._composer.addPass(new RenderPass(this._scene, this._camera));

    // Bloom — only emissive objects (brake lights, headlights, exhausts) glow
    const bloom = new UnrealBloomPass(new THREE.Vector2(w,h), 0.65, 0.5, 0.82);
    this._composer.addPass(bloom);
    this._bloomPass = bloom;

    // Speed blur
    this._speedBlurPass = new ShaderPass(SpeedBlurShader);
    this._composer.addPass(this._speedBlurPass);

    // Chromatic aberration
    this._chromaPass = new ShaderPass(ChromaShader);
    this._composer.addPass(this._chromaPass);

    // FXAA last
    this._fxaaPass = new ShaderPass(FXAAShader);
    this._fxaaPass.material.uniforms['resolution'].value.set(1/w, 1/h);
    this._composer.addPass(this._fxaaPass);
  }

  // ── Sky & lights (per-track) ─────────────────────────────────
  _buildSkyAndLights(def) {
    // Remove old sky / lights
    if (this._sky)   this._scene.remove(this._sky);
    if (this._sun)   this._scene.remove(this._sun);
    if (this._hemi)  this._scene.remove(this._hemi);
    if (this._amb)   this._scene.remove(this._amb);

    // Atmospheric sky
    this._sky = new Sky(); this._sky.scale.setScalar(750); this._scene.add(this._sky);
    const su = this._sky.material.uniforms;
    su.turbidity.value       = def.sky.turbidity;
    su.rayleigh.value        = def.sky.rayleigh;
    su.mieCoefficient.value  = def.sky.mie;
    su.mieDirectionalG.value = 0.8;
    const sunDir = new THREE.Vector3();
    sunDir.setFromSphericalCoords(1,
      THREE.MathUtils.degToRad(90 - def.sky.sunEl),
      THREE.MathUtils.degToRad(def.sky.azimuth));
    su.sunPosition.value.copy(sunDir);

    // Fog
    this._scene.fog.color.setHex(def.fog.color);
    this._scene.fog.density = def.fog.density;

    // Lights
    this._amb  = new THREE.AmbientLight(0xffffff, 0.4); this._scene.add(this._amb);
    this._sun  = new THREE.DirectionalLight(0xfffbe6, 1.6);
    this._sun.position.set(150, 280, 80); this._sun.castShadow = true;
    this._sun.shadow.mapSize.set(2048,2048);
    const sc = this._sun.shadow.camera;
    sc.near=1; sc.far=800; sc.left=sc.bottom=-400; sc.right=sc.top=400;
    this._scene.add(this._sun);
    this._hemi = new THREE.HemisphereLight(0xb0d8ff, 0x4a8c3f, 0.45);
    this._scene.add(this._hemi);
  }

  // ── World geometry ────────────────────────────────────────────
  _buildIdleWorld(trackIdx) {
    this._buildWorld(trackIdx);
  }

  _buildWorld(trackIdx) {
    // Dispose old world
    if (this._worldGroup) {
      this._disposeGroup(this._worldGroup);
      this._scene.remove(this._worldGroup);
    }
    this._worldGroup = new THREE.Group(); this._scene.add(this._worldGroup);

    const def = TRACKS[trackIdx];
    this._currentDef = def;
    this._trackW = def.trackW;

    // Curve
    this._trackCurve   = new THREE.CatmullRomCurve3(def.pts.map(([x,z])=>new THREE.Vector3(x,0,z)), true, 'catmullrom', 0.5);
    this._trackSampled = this._trackCurve.getSpacedPoints(SAMPLES_N);
    this._sampleRights = [];
    for (let i=0; i<=SAMPLES_N; i++) {
      const a=this._trackSampled[i], b=this._trackSampled[(i+1)%this._trackSampled.length];
      const fwd=new THREE.Vector3().subVectors(b,a).normalize();
      this._sampleRights.push(new THREE.Vector3(-fwd.z, 0, fwd.x));
    }
    this._progPts = this._trackCurve.getSpacedPoints(PROG_N);

    this._buildSkyAndLights(def);
    this._addGrass(def.ground);
    this._addRoad(def.trackW);
    this._addKerbs(def.trackW);
    this._addBarriers(def.trackW, def.deco==='city' ? 0xdddddd : null);
    this._addStartFinish(def.trackW);
    if      (def.deco==='forest')   this._addForestDeco();
    else if (def.deco==='city')     this._addCityDeco();
    else if (def.deco==='speedway') this._addSpeedwayDeco();
    else if (def.deco==='desert')   this._addDesertDeco();
  }

  _buildStrip(samples, rights, lOff, rOff, y=0) {
    const verts=[],uvs=[],idxs=[]; const n=samples.length-1;
    for (let i=0;i<=n;i++) {
      const p=samples[i], r=rights[i];
      const L=p.clone().addScaledVector(r,lOff), R=p.clone().addScaledVector(r,rOff);
      verts.push(L.x,y,L.z, R.x,y,R.z); uvs.push(0,i/n*10, 1,i/n*10);
    }
    for (let i=0;i<n;i++){const b=i*2;idxs.push(b,b+2,b+1,b+1,b+2,b+3);}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    g.setIndex(idxs); g.computeVertexNormals(); return g;
  }

  _wMesh(geo, mat, px, py, pz, ry, cast, recv) {
    const m=new THREE.Mesh(geo,mat); m.position.set(px,py,pz);
    if (ry!==undefined) m.rotation.y=ry;
    if (cast) m.castShadow=true; if (recv) m.receiveShadow=true;
    this._worldGroup.add(m); return m;
  }

  _addGrass(color) {
    const m=new THREE.Mesh(new THREE.PlaneGeometry(1500,1500),
      new THREE.MeshStandardMaterial({color, roughness:0.95}));
    m.rotation.x=-Math.PI/2; m.position.y=-0.01; m.receiveShadow=true;
    this._worldGroup.add(m);
  }

  _addRoad(tw) {
    const roadMat = new THREE.MeshStandardMaterial({color:0x252525, roughness:0.88, metalness:0.0});
    const road=new THREE.Mesh(this._buildStrip(this._trackSampled,this._sampleRights,-tw/2,tw/2), roadMat);
    road.receiveShadow=true; this._worldGroup.add(road);
    const lineMat = new THREE.MeshStandardMaterial({color:0xffffff, roughness:0.6, emissive:0x222222});
    [-1.2,1.2].forEach(o=>{
      this._worldGroup.add(new THREE.Mesh(this._buildStrip(this._trackSampled,this._sampleRights,o-.25,o+.25,.02),lineMat));
    });
    [-tw/2+1.2, tw/2-1.2].forEach(o=>{
      this._worldGroup.add(new THREE.Mesh(this._buildStrip(this._trackSampled,this._sampleRights,o-.9,o+.9,.02),lineMat));
    });
  }

  _addKerbs(tw, N=160) {
    const segL=this._trackCurve.getLength()/N;
    for (let i=0;i<N;i++) {
      const t=i/N, t2=(i+.6)/N;
      const p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint(t2);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      const ang=Math.atan2(fwd.x,fwd.z);
      const col=i%2===0?0xff2222:0xffffff;
      const mat=new THREE.MeshStandardMaterial({color:col, roughness:0.5});
      [-tw/2-1, tw/2+1].forEach(o=>{
        const pos=p.clone().addScaledVector(rt,o);
        this._wMesh(new THREE.BoxGeometry(3,.22,segL+.4),mat,pos.x,.11,pos.z,ang,false,true);
      });
    }
  }

  _addBarriers(tw, barrierCol=null, N=260) {
    const segL=this._trackCurve.getLength()/N;
    for (let i=0;i<N;i++) {
      const t=i/N, t2=(i+1)/N;
      const p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint(t2);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      const ang=Math.atan2(fwd.x,fwd.z);
      const col=barrierCol||(i%6<3?0xbbbbbb:0x888888);
      const mat=new THREE.MeshStandardMaterial({color:col, roughness:0.4, metalness:0.3});
      [-tw/2-4, tw/2+4].forEach(o=>{
        const pos=p.clone().addScaledVector(rt,o);
        this._wMesh(new THREE.BoxGeometry(.75,1.4,segL+.3),mat,pos.x,.7,pos.z,ang,true,true);
      });
    }
  }

  _addStartFinish(tw) {
    const p=this._trackCurve.getPoint(0), p2=this._trackCurve.getPoint(.005);
    const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
    const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
    const ang=Math.atan2(fwd.x,fwd.z);
    const lineMat=new THREE.MeshStandardMaterial({color:0xffffff, emissive:0x666666, roughness:0.3});
    this._wMesh(new THREE.BoxGeometry(tw,.06,2.6),lineMat,p.x,.03,p.z,ang);
    // Chequered squares
    for (let cx=0;cx<10;cx++) for (let cz=0;cz<2;cz++) {
      if ((cx+cz)%2===0) {
        const offR=(-tw/2)+(cx+.5)*(tw/10), offF=(cz-.5)*(2.6/2);
        const wp=p.clone().addScaledVector(rt,offR).addScaledVector(fwd,offF);
        this._wMesh(new THREE.BoxGeometry(tw/10,.07,1.3),
          new THREE.MeshStandardMaterial({color:0,roughness:0.5}),wp.x,.04,wp.z,ang);
      }
    }
    // Gantry arch
    const archMat=new THREE.MeshStandardMaterial({color:0x333333,metalness:0.7,roughness:0.3});
    [-tw/2-1, tw/2+1].forEach(sx=>{
      const wp=p.clone().addScaledVector(rt,sx);
      this._wMesh(new THREE.CylinderGeometry(.4,.4,8,8),archMat,wp.x,4,wp.z,0,true,false);
    });
    const top=p.clone();
    this._wMesh(new THREE.BoxGeometry(tw+6,.6,.6),archMat,top.x,8,top.z,ang,false,false);
  }

  // ── Decorations ─────────────────────────────────────────────
  _addGrandstand(x,z,ry) {
    const g=new THREE.Group();
    const stand=new THREE.Mesh(new THREE.BoxGeometry(58,10,16),
      new THREE.MeshStandardMaterial({color:0xcccccc,roughness:0.7}));
    stand.position.set(0,5,0); stand.castShadow=true; g.add(stand);
    const roof=new THREE.Mesh(new THREE.BoxGeometry(60,1.2,19),
      new THREE.MeshStandardMaterial({color:0x3344aa,metalness:0.3,roughness:0.5}));
    roof.position.set(0,10.6,0); g.add(roof);
    const rowCols=[0xcc2222,0x2244cc,0x22aa44,0xdd8800,0xaa22cc];
    for (let row=0;row<5;row++) for (let s=-12;s<=12;s++) {
      const seat=new THREE.Mesh(new THREE.BoxGeometry(2.2,.55,1.6),
        new THREE.MeshStandardMaterial({color:rowCols[row]}));
      seat.position.set(s*2.4,row*1.7+1.5,row*1.4-7); g.add(seat);
    }
    g.position.set(x,0,z); g.rotation.y=ry; this._worldGroup.add(g);
  }

  _addForestDeco() {
    const rng=mkRNG(42);
    const trunkMat=new THREE.MeshStandardMaterial({color:0x5a3a1a,roughness:0.9});
    const leafMat =new THREE.MeshStandardMaterial({color:0x2d6e2d,roughness:0.85});
    for (let i=0;i<60;i++) {
      const t=i/60, p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint((t+.01)%1);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      const side=rng()<.5?-1:1, off=this._trackW/2+8+rng()*26;
      const tp=p.clone().addScaledVector(rt,off*side);
      const h=4.5+rng()*5, r=1.8+rng()*1.8;
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,h*.55,6),trunkMat);
      trunk.position.set(tp.x,h*.275,tp.z); trunk.castShadow=true; this._worldGroup.add(trunk);
      const foliage=new THREE.Mesh(new THREE.ConeGeometry(r,h*.8,7),leafMat);
      foliage.position.set(tp.x,h*.55+h*.4,tp.z); foliage.castShadow=true; this._worldGroup.add(foliage);
    }
    this._addGrandstand(0,-285,0); this._addGrandstand(275,0,-Math.PI/2);
    this._wMesh(new THREE.BoxGeometry(62,7,12),new THREE.MeshStandardMaterial({color:0xaaaaaa,roughness:0.6}),0,3.5,-270,0,true,false);
  }

  _addCityDeco() {
    const rng=mkRNG(77);
    const bCols=[0x7777aa,0x99887a,0xaa9966,0x8888bb,0xaabb99,0x777788];
    for (let i=0;i<52;i++) {
      const t=i/52, p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint((t+.01)%1);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      const side=i%2===0?-1:1, off=this._trackW/2+7+rng()*4;
      const pos=p.clone().addScaledVector(rt,off*side);
      const w=5+rng()*14, d=5+rng()*10, h=12+rng()*48;
      const col=bCols[Math.floor(rng()*bCols.length)];
      this._wMesh(new THREE.BoxGeometry(w,h,d),
        new THREE.MeshStandardMaterial({color:col,roughness:0.6,metalness:0.1}),
        pos.x,h/2,pos.z,undefined,true,false);
      // Emissive windows
      const winRows=Math.min(Math.floor(h/5),8);
      const winMat=new THREE.MeshStandardMaterial({color:0xffffcc,emissive:new THREE.Color(0xffffcc),emissiveIntensity:rng()<0.6?0.6:0.05,roughness:0.5});
      const win=new THREE.Mesh(new THREE.BoxGeometry(w*.55,1.1,.08),winMat);
      win.position.set(pos.x, Math.floor(winRows/2)*5+4, pos.z+d/2+.05);
      this._worldGroup.add(win);
    }
    // Street lamps with emissive heads
    const lampMat=new THREE.MeshStandardMaterial({color:0x888888,metalness:0.5,roughness:0.4});
    const bulbMat=new THREE.MeshStandardMaterial({color:0xffffcc,emissive:new THREE.Color(0xffffcc),emissiveIntensity:1.0,roughness:0.5});
    for (let i=0;i<24;i++) {
      const t=i/24, p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint((t+.01)%1);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      [-1,1].forEach(side=>{
        const pos=p.clone().addScaledVector(rt,(this._trackW/2+3.5)*side);
        this._wMesh(new THREE.CylinderGeometry(.2,.2,8,5),lampMat,pos.x,4,pos.z,undefined,true,false);
        this._wMesh(new THREE.SphereGeometry(.5,6,6),bulbMat,pos.x,8.5,pos.z);
      });
    }
  }

  _addSpeedwayDeco() {
    [[0,-265,0],[265,0,-Math.PI/2],[0,265,Math.PI],[-265,0,Math.PI/2]]
      .forEach(([x,z,ry])=>this._addGrandstand(x,z,ry));
    const poleMat=new THREE.MeshStandardMaterial({color:0x888888,metalness:0.6,roughness:0.3});
    const bulbMat=new THREE.MeshStandardMaterial({color:0xffffee,emissive:new THREE.Color(0xffffee),emissiveIntensity:1.2,roughness:0.4});
    for (let i=0;i<18;i++) {
      const t=i/18, p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint((t+.01)%1);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      [-1,1].forEach(side=>{
        const pos=p.clone().addScaledVector(rt,(this._trackW/2+10)*side);
        this._wMesh(new THREE.CylinderGeometry(.55,.55,30,6),poleMat,pos.x,15,pos.z,undefined,true,false);
        this._wMesh(new THREE.BoxGeometry(7,1.5,3),bulbMat,pos.x,30,pos.z);
      });
    }
    this._wMesh(new THREE.TorusGeometry(100,3,8,60),
      new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.5}),0,.1,0,undefined,false,true);
  }

  _addDesertDeco() {
    const rng=mkRNG(111);
    const rockCols=[0xbb9966,0xaa8855,0xcc9977,0x997755,0xbbaa88];
    for (let i=0;i<65;i++) {
      const t=i/65, p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint((t+.01)%1);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      const side=rng()<.5?-1:1, off=this._trackW/2+5+rng()*24;
      const pos=p.clone().addScaledVector(rt,off*side);
      const r=2+rng()*4.5, col=rockCols[Math.floor(rng()*rockCols.length)];
      const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),
        new THREE.MeshStandardMaterial({color:col,roughness:0.85}));
      rock.position.set(pos.x,r*.4,pos.z); rock.rotation.y=rng()*Math.PI;
      rock.castShadow=true; this._worldGroup.add(rock);
    }
    const cactMat=new THREE.MeshStandardMaterial({color:0x2e6618,roughness:0.8});
    for (let i=0;i<28;i++) {
      const t=(i+.5)/28, p=this._trackCurve.getPoint(t), p2=this._trackCurve.getPoint((t+.01)%1);
      const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
      const rt=new THREE.Vector3(-fwd.z,0,fwd.x);
      const side=rng()<.5?-1:1, off=this._trackW/2+9+rng()*18;
      const pos=p.clone().addScaledVector(rt,off*side);
      const h=3+rng()*4;
      this._wMesh(new THREE.CylinderGeometry(.6,.9,h,6),cactMat,pos.x,h/2,pos.z,undefined,true,false);
      this._wMesh(new THREE.SphereGeometry(1.1,6,6),cactMat,pos.x,h,pos.z,undefined,true,false);
    }
    for (let i=0;i<12;i++) {
      const ang=rng()*Math.PI*2, rad=250+rng()*200;
      const dw=30+rng()*60, dd=20+rng()*40, dh=2+rng()*6;
      this._wMesh(new THREE.BoxGeometry(dw,dh,dd),
        new THREE.MeshStandardMaterial({color:0xdbb870,roughness:0.95}),
        Math.cos(ang)*rad,dh/2,Math.sin(ang)*rad,rng()*Math.PI,false,true);
    }
  }

  // ── Car factory (PBR materials + emissive lights) ────────────
  _createCar(bodyColor) {
    const grp=new THREE.Group();
    const bMat=new THREE.MeshStandardMaterial({color:bodyColor, metalness:0.7, roughness:0.25});
    const dMat=new THREE.MeshStandardMaterial({color:0x111111, metalness:0.3, roughness:0.5});
    const gMat=new THREE.MeshStandardMaterial({color:0x4488cc, transparent:true, opacity:0.45, metalness:0.1, roughness:0.05});
    const wMat=new THREE.MeshStandardMaterial({color:0x181818, roughness:0.8});
    const rMat=new THREE.MeshStandardMaterial({color:0xc0c0c0, metalness:0.8, roughness:0.2});

    const addPart=(geo,mat,x,y,z,cast=true)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); if(cast)m.castShadow=true; grp.add(m); return m; };
    addPart(new THREE.BoxGeometry(2.3,.7,4.6),bMat,0,.75,0);
    addPart(new THREE.BoxGeometry(1.9,.38,1.4),bMat,0,.56,2.7);
    addPart(new THREE.BoxGeometry(1.55,.62,2.1),dMat,0,1.26,.05);
    addPart(new THREE.BoxGeometry(1.45,.52,.1),gMat,0,1.28,1.02,false);
    addPart(new THREE.BoxGeometry(2.6,.09,.75),bMat,0,1.35,-2.5,false);
    [-1.15,1.15].forEach(x=>addPart(new THREE.BoxGeometry(.12,.6,.12),bMat,x,1.02,-2.5,false));
    addPart(new THREE.BoxGeometry(3.0,.08,.52),bMat,0,.4,3.1,false);
    [-1.0,1.0].forEach(x=>addPart(new THREE.BoxGeometry(.45,.55,2.4),bMat,x,.68,.2));

    // Emissive headlights
    const hlMat=new THREE.MeshStandardMaterial({color:0xffffee,emissive:new THREE.Color(0xffffee),emissiveIntensity:1.5,roughness:0.3});
    [-0.8,0.8].forEach(x=>addPart(new THREE.BoxGeometry(.45,.22,.08),hlMat,x,.72,3.18,false));

    // Emissive brake lights (stored for dynamic update)
    const blMat=new THREE.MeshStandardMaterial({color:0xff1111,emissive:new THREE.Color(0xff0000),emissiveIntensity:0.2,roughness:0.3});
    const bl1=addPart(new THREE.BoxGeometry(.55,.2,.08),blMat,-0.75,.75,-2.62,false);
    const bl2=addPart(new THREE.BoxGeometry(.55,.2,.08),blMat,0.75,.75,-2.62,false);
    grp.brakeLights=[bl1,bl2]; grp.brakeMat=blMat;

    // Exhaust glow
    const exMat=new THREE.MeshStandardMaterial({color:0xff4400,emissive:new THREE.Color(0xff3300),emissiveIntensity:0.5,roughness:0.5});
    const ex=addPart(new THREE.SphereGeometry(.18,8,8),exMat,0,.62,-2.45,false);
    grp.exhaustMesh=ex; grp.exhaustMat=exMat;

    // Wheels
    const wGeo=new THREE.CylinderGeometry(.55,.55,.48,16);
    const rGeo=new THREE.CylinderGeometry(.28,.28,.5,10);
    grp.wheels=[];
    [[-1.3,.55,1.7],[1.3,.55,1.7],[-1.3,.55,-1.7],[1.3,.55,-1.7]].forEach(([x,y,z])=>{
      const w=new THREE.Mesh(wGeo,wMat); w.rotation.z=Math.PI/2; w.position.set(x,y,z); w.castShadow=true; grp.add(w); grp.wheels.push(w);
      const rim=new THREE.Mesh(rGeo,rMat); rim.rotation.z=Math.PI/2; rim.position.set(x,y,z); grp.add(rim);
    });
    return grp;
  }

  // ── Tire-smoke particle system ───────────────────────────────
  _initParticles() {
    const N=300;
    const pos=new Float32Array(N*3);
    const col=new Float32Array(N*3);
    const life=new Float32Array(N);
    for (let i=0;i<N;i++) { life[i]=-1; pos[i*3]=pos[i*3+1]=pos[i*3+2]=0; col[i*3]=col[i*3+1]=col[i*3+2]=0.8; }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.BufferAttribute(col,3));
    const mat=new THREE.PointsMaterial({size:1.2,vertexColors:true,transparent:true,opacity:0.55,depthWrite:false,sizeAttenuation:true});
    this._smoke=new THREE.Points(geo,mat);
    this._scene.add(this._smoke);
    this._smokePos=pos; this._smokeLife=life; this._smokeMat=mat;
    this._smokeVel=new Array(N).fill(null).map(()=>new THREE.Vector3());
  }

  _emitSmoke(px,py,pz, count=4) {
    let emitted=0;
    for (let i=0;i<this._smokeLife.length && emitted<count;i++) {
      if (this._smokeLife[i]<=0) {
        this._smokeLife[i]=1.0;
        this._smokePos[i*3]=px; this._smokePos[i*3+1]=py+0.2; this._smokePos[i*3+2]=pz;
        this._smokeVel[i].set((Math.random()-.5)*3,(Math.random()*.5+.5),(Math.random()-.5)*3);
        emitted++;
      }
    }
  }

  _updateParticles(dt) {
    let needsUpdate=false;
    for (let i=0;i<this._smokeLife.length;i++) {
      if (this._smokeLife[i]>0) {
        this._smokeLife[i]-=dt*0.7;
        this._smokePos[i*3]  +=this._smokeVel[i].x*dt;
        this._smokePos[i*3+1]+=this._smokeVel[i].y*dt;
        this._smokePos[i*3+2]+=this._smokeVel[i].z*dt;
        const a=this._smokeLife[i];
        this._smokePos[i*3+1]+=dt*0.8;
        this._smoke.geometry.attributes.color.array[i*3]=this._smoke.geometry.attributes.color.array[i*3+1]=this._smoke.geometry.attributes.color.array[i*3+2]=a*.8+.2;
        needsUpdate=true;
      }
    }
    if (needsUpdate) {
      this._smoke.geometry.attributes.position.needsUpdate=true;
      this._smoke.geometry.attributes.color.needsUpdate=true;
    }
  }

  // ── Input ────────────────────────────────────────────────────
  _initInput() {
    this._keys={};
    this._onKeyDown=e=>{ this._keys[e.key]=true;  if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))e.preventDefault(); };
    this._onKeyUp  =e=>{ this._keys[e.key]=false; };
    window.addEventListener('keydown',this._onKeyDown);
    window.addEventListener('keyup',  this._onKeyUp);
  }

  // ── Audio ─────────────────────────────────────────────────────
  _initAudio() {
    this._audioCtx=null; this._engOsc=null; this._engGain=null;
  }
  _startAudio() {
    try {
      this._audioCtx=new(window.AudioContext||window.webkitAudioContext)();
      this._engOsc=this._audioCtx.createOscillator();
      this._engGain=this._audioCtx.createGain();
      const f=this._audioCtx.createBiquadFilter(); f.type='lowpass'; f.frequency.value=900;
      this._engOsc.connect(f); f.connect(this._engGain); this._engGain.connect(this._audioCtx.destination);
      this._engOsc.type='sawtooth'; this._engOsc.frequency.value=120; this._engGain.gain.value=0; this._engOsc.start();
    } catch(e) {}
  }
  _updateAudio() {
    if (!this._audioCtx||!this._player) return;
    this._engOsc.frequency.setTargetAtTime(120+this._player.speed*2.8, this._audioCtx.currentTime, .08);
    this._engGain.gain.setTargetAtTime(this._running?.065:0, this._audioCtx.currentTime, .08);
  }

  // ── Entities ─────────────────────────────────────────────────
  _makeEntity(color, startT, isPlayer) {
    const mesh=this._createCar(color); this._scene.add(mesh);
    const p=this._trackCurve.getPoint(startT), p2=this._trackCurve.getPoint((startT+.006)%1);
    const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
    return {
      mesh, isPlayer,
      pos:new THREE.Vector3(p.x,0,p.z),
      velocity:new THREE.Vector3(),
      angle:Math.atan2(fwd.x,fwd.z),
      trackT:startT, lastT:startT,
      lap:1, finished:false, finishTime:0,
      wheelRot:0, speed:0,
      turbo:0, turboCooldown:0,
    };
  }

  _initEntities() {
    if (this._player) this._scene.remove(this._player.mesh);
    (this._aiCars||[]).forEach(ai=>this._scene.remove(ai.mesh));
    this._player=this._makeEntity(0xff2200, .012, true);
    this._aiCars=[this._makeEntity(0x1155ff,.005,false),this._makeEntity(0x11cc44,.0,false)];
    const offsets=[-6,6];
    this._aiCars.forEach((ai,i)=>{
      const p2=this._trackCurve.getPoint(ai.trackT+.005);
      const fwd=new THREE.Vector3().subVectors(p2,ai.pos).normalize();
      ai.pos.addScaledVector(new THREE.Vector3(-fwd.z,0,fwd.x),offsets[i]);
    });
    [this._player,...this._aiCars].forEach(e=>this._syncMesh(e));
  }

  _syncMesh(e) { e.mesh.position.set(e.pos.x,0,e.pos.z); e.mesh.rotation.y=e.angle; }

  // ── Physics ──────────────────────────────────────────────────
  _updatePlayer(dt) {
    if (!this._running||this._player.finished) return;
    const K=this._keys;
    const pl=this._player;
    const fwd=new THREE.Vector3(Math.sin(pl.angle),0,Math.cos(pl.angle));
    const rt =new THREE.Vector3(Math.cos(pl.angle),0,-Math.sin(pl.angle));
    const gas   =K['ArrowUp']  ||K['w']||K['W'];
    const brake =K['ArrowDown']||K['s']||K['S'];
    const left  =K['ArrowLeft']||K['a']||K['A'];
    const right =K['ArrowRight']||K['d']||K['D'];
    const hbrake=K[' '];
    const turboKey=K['Shift']||K['ShiftLeft']||K['ShiftRight'];

    // Turbo boost
    pl.turboCooldown=Math.max(0,pl.turboCooldown-dt);
    if (turboKey && pl.turbo>0) { pl.turbo=Math.max(0,pl.turbo-dt); }
    else if (!turboKey && pl.turboCooldown===0) { pl.turbo=Math.min(3,pl.turbo+dt*.25); }
    const boostFactor=turboKey&&pl.turbo>0?1.45:1.0;

    const MAX_SPEED=85*boostFactor;
    const ACCEL=52, BRAKE_F=78, FRICTION=16, LAT_GRIP=7.5, TURN_SPD=1.75;

    const longV=fwd.dot(pl.velocity), latV=rt.dot(pl.velocity), spd=pl.velocity.length();
    if (gas)   pl.velocity.addScaledVector(fwd,ACCEL*boostFactor*dt);
    if (brake) pl.velocity.addScaledVector(fwd,-BRAKE_F*dt);
    const sf=Math.min(Math.abs(longV)/30,1)*dt;
    if (left  &&longV>.5)  pl.angle+=TURN_SPD*sf;
    if (right &&longV>.5)  pl.angle-=TURN_SPD*sf;
    if (left  &&longV<-.5) pl.angle-=TURN_SPD*sf*.7;
    if (right &&longV<-.5) pl.angle+=TURN_SPD*sf*.7;
    const grip=hbrake?2.2:LAT_GRIP;
    pl.velocity.addScaledVector(rt,-latV*grip*dt);
    pl.velocity.addScaledVector(fwd,-longV*FRICTION*dt*.12);
    if (spd>MAX_SPEED) pl.velocity.multiplyScalar(MAX_SPEED/spd);
    pl.pos.addScaledVector(pl.velocity,dt); pl.pos.y=0;
    if (isNaN(pl.pos.x)){const pp=this._trackCurve.getPoint(pl.trackT);pl.pos.set(pp.x,0,pp.z);pl.velocity.set(0,0,0);}

    pl.wheelRot+=longV*dt*3;
    pl.mesh.wheels.forEach(w=>w.rotation.x=pl.wheelRot);
    pl.speed=Math.abs(longV)*3.4;

    // Emissive brake lights
    const brakeIntensity=brake?2.2:0.15;
    pl.mesh.brakeMat.emissiveIntensity=brakeIntensity;

    // Exhaust glow — turbo boost flare
    const exInt=gas?(turboKey&&pl.turbo>0?2.5:.5+Math.random()*.4):.1;
    pl.mesh.exhaustMat.emissiveIntensity=exInt;
    pl.mesh.exhaustMesh.scale.setScalar(gas?(.8+Math.random()*.5):.3);

    // Tire smoke when drifting/braking hard
    const driftAmt=Math.abs(latV)*0.08 + (hbrake?0.8:0);
    if (driftAmt>0.3 || (brake&&spd>15)) {
      pl.mesh.wheels.forEach((w,i)=>{
        if (i>=2) {
          const wp=new THREE.Vector3(); wp.setFromMatrixPosition(w.matrixWorld);
          this._emitSmoke(wp.x,wp.y,wp.z, Math.ceil(driftAmt*2));
        }
      });
    }

    this._syncMesh(pl);
  }

  _updateAI(ai, dt) {
    if (!this._running||ai.finished) return;
    const aiSpd=this._currentDef.aiSpeed;
    const AI_LOOK=0.026;
    const targetT=(ai.trackT+AI_LOOK)%1;
    const target=this._trackCurve.getPoint(targetT);
    const toTarget=new THREE.Vector3(target.x-ai.pos.x,0,target.z-ai.pos.z);
    const tAngle=Math.atan2(toTarget.x,toTarget.z);
    let diff=tAngle-ai.angle;
    while(diff>Math.PI)  diff-=Math.PI*2;
    while(diff<-Math.PI) diff+=Math.PI*2;
    const TURN_SPD=1.75;
    ai.angle+=Math.sign(diff)*Math.min(Math.abs(diff),TURN_SPD*1.3*dt);
    const fwd=new THREE.Vector3(Math.sin(ai.angle),0,Math.cos(ai.angle));
    const rt =new THREE.Vector3(Math.cos(ai.angle),0,-Math.sin(ai.angle));
    const longV=fwd.dot(ai.velocity), latV=rt.dot(ai.velocity);
    if (longV<aiSpd) ai.velocity.addScaledVector(fwd,52*.88*dt);
    ai.velocity.addScaledVector(rt,-latV*7.5*dt);
    ai.velocity.addScaledVector(fwd,-longV*16*dt*.12);
    const spd=ai.velocity.length();
    if (spd>aiSpd) ai.velocity.multiplyScalar(aiSpd/spd);
    ai.pos.addScaledVector(ai.velocity,dt); ai.pos.y=0;
    ai.wheelRot=(ai.wheelRot||0)+longV*dt*3;
    ai.mesh.wheels.forEach(w=>w.rotation.x=ai.wheelRot);
    this._syncMesh(ai);
  }

  _getTrackT(pos, lastT) {
    const win=0.1, steps=70; let bestT=lastT, minD=Infinity;
    for (let i=0;i<=steps;i++){
      const t=((lastT-win+2*win*i/steps)+1)%1;
      const idx=Math.floor(t*PROG_N)%PROG_N;
      const p=this._progPts[idx];
      const d=(p.x-pos.x)**2+(p.z-pos.z)**2;
      if (d<minD){minD=d;bestT=t;}
    }
    return bestT;
  }

  _updateProgress(e) {
    const newT=this._getTrackT(e.pos,e.lastT);
    if (e.lastT>.9&&newT<.1) {
      e.lap++;
      if (e.isPlayer) {
        if (e.lap<=TOTAL_LAPS) this._showMsg('LAP '+e.lap,1800,'#ffdd00');
        if (e.lap>TOTAL_LAPS) { e.finished=true; e.finishTime=(Date.now()-this._raceStart)/1000; this._endRace(true); }
      } else if (e.lap>TOTAL_LAPS&&!e.finished) {
        e.finished=true; e.finishTime=(Date.now()-this._raceStart)/1000;
        if (!this._finished) this._endRace(false);
      }
    }
    e.lastT=newT; e.trackT=newT;
  }

  // ── Camera ─────────────────────────────────────────────────────
  _updateCamera(dt) {
    const pl=this._player;
    const fwd=new THREE.Vector3(Math.sin(pl.angle),0,Math.cos(pl.angle));
    const camDist=14+pl.speed*.035, camH=5.5+pl.speed*.012;
    this._camPos.lerp(pl.pos.clone().addScaledVector(fwd,-camDist).add(new THREE.Vector3(0,camH,0)),Math.min(5*dt,.1));
    this._camera.position.copy(this._camPos);
    this._camLook.lerp(pl.pos.clone().addScaledVector(fwd,6).add(new THREE.Vector3(0,1.5,0)),Math.min(8*dt,.15));
    this._camera.lookAt(this._camLook);
  }

  // ── HUD data ─────────────────────────────────────────────────
  _getHUDState(mmCanvas) {
    const pl=this._player;
    const elapsed=(Date.now()-this._raceStart)/1000;
    const all=[pl,...this._aiCars].sort((a,b)=>((b.lap-1)+b.trackT)-((a.lap-1)+a.trackT));
    this._drawMinimap(mmCanvas);
    return {
      speed:   Math.round(pl.speed),
      lap:     Math.min(pl.lap, TOTAL_LAPS),
      totalLaps: TOTAL_LAPS,
      pos:     all.indexOf(pl)+1,
      time:    elapsed,
      turbo:   pl.turbo/3,
      trackName: this._currentDef.name,
      mmCanvas,
    };
  }

  _drawMinimap(canvas) {
    if (!canvas||!this._trackCurve) return;
    const ctx=canvas.getContext('2d'), W=canvas.width, H=canvas.height;
    ctx.clearRect(0,0,W,H);
    const pts=this._trackCurve.getPoints(200);
    const xs=pts.map(p=>p.x), zs=pts.map(p=>p.z);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    const sc=Math.min((W-16)/(maxX-minX),(H-16)/(maxZ-minZ));
    const ox=W/2-(minX+maxX)/2*sc, oz=H/2-(minZ+maxZ)/2*sc;
    const tx=p=>ox+p.x*sc, tz=p=>oz+p.z*sc;
    ctx.strokeStyle='#555'; ctx.lineWidth=7;
    ctx.beginPath(); pts.forEach((p,i)=>i===0?ctx.moveTo(tx(p),tz(p)):ctx.lineTo(tx(p),tz(p))); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle='#333'; ctx.lineWidth=3;
    ctx.beginPath(); pts.forEach((p,i)=>i===0?ctx.moveTo(tx(p),tz(p)):ctx.lineTo(tx(p),tz(p))); ctx.closePath(); ctx.stroke();
    const sp=this._trackCurve.getPoint(0);
    ctx.fillStyle='#fff'; ctx.fillRect(tx(sp)-3,tz(sp)-3,6,6);
    ['#4488ff','#44ff88'].forEach((col,i)=>{
      ctx.fillStyle=col; ctx.beginPath(); ctx.arc(tx(this._aiCars[i].pos),tz(this._aiCars[i].pos),3.5,0,Math.PI*2); ctx.fill();
    });
    ctx.save(); ctx.translate(tx(this._player.pos),tz(this._player.pos)); ctx.rotate(-this._player.angle);
    ctx.fillStyle='#ff4400'; ctx.beginPath(); ctx.moveTo(0,-7); ctx.lineTo(4,5); ctx.lineTo(-4,5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // ── Message overlay ───────────────────────────────────────────
  _showMsg(text, dur=2000, col='#fff') {
    this._msg={ text, col, until:Date.now()+dur };
    if (this._onMsg) this._onMsg(text, col, dur);
  }

  // ── Race flow ─────────────────────────────────────────────────
  startRace(trackIdx) {
    this._trackIdx=trackIdx;
    this._buildWorld(trackIdx);
    this._initEntities();
    this._initParticles();

    const p=this._trackCurve.getPoint(.012), p2=this._trackCurve.getPoint(.02);
    const fwd=new THREE.Vector3().subVectors(p2,p).normalize();
    this._camPos.set(p.x-fwd.x*15,7,p.z-fwd.z*15);
    this._camLook.set(p.x,1.5,p.z);

    this._running=false; this._finished=false;
    if (!this._audioCtx) this._startAudio();

    let count=3;
    const tick=()=>{
      if (count>0) {
        this._showMsg(String(count),900,'#ffdd00');
        count--; setTimeout(tick,1000);
      } else {
        this._showMsg('GO!',900,'#44ff88');
        this._running=true; this._raceStart=Date.now();
      }
    };
    tick();
  }

  _endRace(won) {
    this._finished=true; this._running=false;
    const el=(Date.now()-this._raceStart)/1000;
    const mm=Math.floor(el/60).toString().padStart(2,'0');
    const ss=(el%60).toFixed(2).padStart(5,'0');
    setTimeout(()=>{
      this._onFinish({won, time:`${mm}:${ss}`, trackName:this._currentDef.name});
    }, 2200);
  }

  // ── Main loop ─────────────────────────────────────────────────
  _loop() {
    this._raf=requestAnimationFrame(now=>{
      const dt=Math.min((now-this._lastT)/1000,.05); this._lastT=now;

      if (this._player) {
        this._updatePlayer(dt);
        this._aiCars.forEach(ai=>this._updateAI(ai,dt));
        if (this._running) [this._player,...this._aiCars].forEach(e=>this._updateProgress(e));
        this._updateCamera(dt);
        this._updateParticles(dt);
        this._updateAudio();

        // Post-processing uniforms
        const normSpd=Math.min(this._player.speed/290, 1);
        this._speedBlurPass.uniforms.uSpeed.value=normSpd;
        const K=this._keys;
        const latV=new THREE.Vector3(Math.cos(this._player.angle),0,-Math.sin(this._player.angle)).dot(this._player.velocity);
        this._chromaPass.uniforms.uAmount.value=Math.min(Math.abs(latV)*0.0006, 0.008);

        if (this._running) {
          const mmCv=this._mmCanvas||(this._mmCanvas=Object.assign(document.createElement('canvas'),{width:145,height:145}));
          this._onHUD(this._getHUDState(mmCv), this._msg);
          this._msg=null;
        }
      } else {
        // Idle orbit
        this._idleAngle=(this._idleAngle||0)+dt*.22;
        this._camera.position.set(Math.sin(this._idleAngle)*120,35,Math.cos(this._idleAngle)*120);
        this._camera.lookAt(0,0,0);
      }

      this._composer.render();
      this._loop();
    });
  }

  // ── Dispose ───────────────────────────────────────────────────
  dispose() {
    if (this._raf) cancelAnimationFrame(this._raf);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup',   this._onKeyUp);
    window.removeEventListener('resize',  this._onResize);
    if (this._player)  this._scene.remove(this._player.mesh);
    (this._aiCars||[]).forEach(ai=>this._scene.remove(ai.mesh));
    if (this._worldGroup) this._disposeGroup(this._worldGroup);
    if (this._smoke) this._scene.remove(this._smoke);
    this._renderer.dispose();
    if (this._container.contains(this._renderer.domElement))
      this._container.removeChild(this._renderer.domElement);
    if (this._audioCtx) this._audioCtx.close();
  }

  _disposeGroup(group) {
    group.traverse(obj=>{
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m=>m.dispose());
        else obj.material.dispose();
      }
    });
  }
}
