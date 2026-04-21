import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { EffectComposer }      from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass }          from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass }     from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass }          from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader }          from 'three/examples/jsm/shaders/FXAAShader.js';

// ── Constants ───────────────────────────────────────────────────────────
const WALL_H      = 4.0;
const PLAYER_H    = 1.7;
const PLAYER_R    = 0.38;
const PLAYER_SPD  = 5.5;
const GRAVITY     = 12;
const JUMP_V      = 5.5;
const INTERACT_R  = 2.2;

// ── Room definitions ─────────────────────────────────────────────────────
// Each room: { name, cx, cz, hw, hd, color }
// hw = half-width (X), hd = half-depth (Z)
const ROOMS = [
  { name:'Entrance Hall',   cx:0,  cz:0,   hw:8,  hd:8,  color:0x8B6914 },
  { name:'Guard Chamber',   cx:0,  cz:-20, hw:10, hd:10, color:0x4a4a6a },
  { name:'Final Sanctum',   cx:24, cz:-20, hw:12, hd:12, color:0x6a1a1a },
];

// Doorways (openings in walls)
// Each: { ax, az, bx, bz }  — two points on the shared wall, gap centred between
const DOORS_OPEN = [
  // Room 0 north <-> Room 1 south  (Z = -8, X gap: -1.6..1.6)
  { wallZ:-8, gapCx:0, gapW:3.2, axis:'Z', wall:'north', rA:0, rB:1 },
];

// Locked door: Room 1 east <-> Room 2 west  (X = 10, Z gap: -21.6..-18.4)
const LOCKED_DOOR = { wallX:10, gapCz:-20, gapW:3.2, axis:'X', rA:1, rB:2 };

// ── Enemy templates ──────────────────────────────────────────────────────
const ENEMY_DEF = {
  slime: {
    label:'Slime', hp:40, spd:2.5, detect:10, dmg:8,
    atkRate:1.5, atkRange:1.2, color:0x44cc44, scale:[0.7,0.5,0.7],
  },
  skeleton: {
    label:'Skeleton', hp:70, spd:4.0, detect:14, dmg:15,
    atkRate:1.0, atkRange:1.4, color:0xddddcc, scale:[0.6,1.6,0.6],
  },
  boss: {
    label:'Skeleton Boss', hp:200, spd:3.5, detect:18, dmg:25,
    atkRate:0.9, atkRange:1.6, color:0xcc2222, scale:[1.1,1.9,1.1],
  },
};

// ── Spawn list ───────────────────────────────────────────────────────────
const SPAWNS = [
  { type:'slime',    room:0, lx:-4,  lz:4   },
  { type:'slime',    room:0, lx:4,   lz:-4  },
  { type:'skeleton', room:1, lx:-6,  lz:-14 },
  { type:'skeleton', room:1, lx:5,   lz:-24 },
  { type:'slime',    room:1, lx:-2,  lz:-20 },
  { type:'skeleton', room:2, lx:18,  lz:-14 },
  { type:'skeleton', room:2, lx:30,  lz:-24 },
  { type:'boss',     room:2, lx:24,  lz:-20 },
];

// ── Vignette / damage flash shader ───────────────────────────────────────
const DamageShader = {
  uniforms: {
    tDiffuse:  { value:null },
    uDamage:   { value:0.0 },
  },
  vertexShader:`
    varying vec2 vUv;
    void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }
  `,
  fragmentShader:`
    uniform sampler2D tDiffuse;
    uniform float uDamage;
    varying vec2 vUv;
    void main(){
      vec4 col = texture2D(tDiffuse,vUv);
      float v = length(vUv-0.5)*2.0;
      col.rgb = mix(col.rgb, vec3(0.0), smoothstep(0.4,1.0,v)*0.35);
      col.rgb = mix(col.rgb, vec3(1.0,0.0,0.0), uDamage*0.55);
      gl_FragColor = col;
    }
  `,
};

// ════════════════════════════════════════════════════════════════════════
export class DungeonGame {
  constructor(container, onHUD, onFinish) {
    this.container = container;
    this.onHUD     = onHUD;
    this.onFinish  = onFinish;
    this._disposed = false;
    this._started  = false;

    this._initRenderer();
    this._initScene();
    this._initPlayer();
    this._initRooms();
    this._initEnemies();
    this._initPickups();
    this._initPost();
    this._initControls();
    this._initInput();
    this._loop();
  }

  // ── Renderer ────────────────────────────────────────────────────────
  _initRenderer() {
    const { offsetWidth:W, offsetHeight:H } = this.container;
    this.renderer = new THREE.WebGLRenderer({ antialias:false, powerPreference:'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.setSize(W, H);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping       = THREE.ReinhardToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.container.appendChild(this.renderer.domElement);

    this._onResize = () => {
      const W2 = this.container.offsetWidth, H2 = this.container.offsetHeight;
      this.camera.aspect = W2/H2;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(W2,H2);
      this.composer.setSize(W2,H2);
    };
    window.addEventListener('resize', this._onResize);
  }

  // ── Scene + Camera ──────────────────────────────────────────────────
  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x000000, 0.04);
    this.scene.background = new THREE.Color(0x000000);

    const W = this.container.offsetWidth, H = this.container.offsetHeight;
    this.camera = new THREE.PerspectiveCamera(75, W/H, 0.05, 80);

    // Ambient
    this.scene.add(new THREE.AmbientLight(0x111122, 0.4));
  }

  // ── Player state ─────────────────────────────────────────────────────
  _initPlayer() {
    this.player = {
      pos:   new THREE.Vector3(0, PLAYER_H, 6),
      vel:   new THREE.Vector3(),
      onGround: true,
      hp:    100,
      maxHp: 100,
      keys:  [],      // collected key ids
      room:  0,
      invincibleUntil: 0,
    };
    this.camera.position.copy(this.player.pos);
    this.keys = {};   // keyboard state
    this._dmgFlash = 0;
    this._elapsed  = 0;
    this._won      = false;
  }

  // ── Room geometry ────────────────────────────────────────────────────
  _initRooms() {
    this.walls = [];    // AABB collision rects { x1,z1,x2,z2 }
    this.floors = [];

    const floorMat = new THREE.MeshStandardMaterial({ color:0x222222, roughness:0.9, metalness:0.1 });
    const ceilMat  = new THREE.MeshStandardMaterial({ color:0x1a1a22, roughness:1.0, metalness:0.0 });

    ROOMS.forEach((r, ri) => {
      const wallMat = new THREE.MeshStandardMaterial({
        color: r.color, roughness:0.85, metalness:0.05
      });

      const x1=r.cx-r.hw, x2=r.cx+r.hw;
      const z1=r.cz-r.hd, z2=r.cz+r.hd;
      const W=r.hw*2, D=r.hd*2;

      // Floor
      const floor = new THREE.Mesh(
        new THREE.BoxGeometry(W, 0.2, D),
        floorMat
      );
      floor.position.set(r.cx, -0.1, r.cz);
      floor.receiveShadow = true;
      this.scene.add(floor);
      this.floors.push({ x1, z1, x2, z2, y:0 });

      // Ceiling
      const ceil = new THREE.Mesh(
        new THREE.BoxGeometry(W, 0.2, D),
        ceilMat
      );
      ceil.position.set(r.cx, WALL_H+0.1, r.cz);
      this.scene.add(ceil);

      // Torch lights
      this._addTorch(r.cx - r.hw*0.6, r.cz - r.hd*0.6);
      this._addTorch(r.cx + r.hw*0.6, r.cz + r.hd*0.6);

      // Build walls with door gaps
      this._buildWalls(r, ri, wallMat);
    });

    // Locked door mesh
    this._buildLockedDoor();
  }

  _buildWalls(r, ri, mat) {
    const x1=r.cx-r.hw, x2=r.cx+r.hw;
    const z1=r.cz-r.hd, z2=r.cz+r.hd;

    // Gather openings for each face
    const openN=[], openS=[], openE=[], openW=[];

    DOORS_OPEN.forEach(d => {
      if (d.rA===ri || d.rB===ri) {
        if (d.axis==='Z') {
          // north/south wall (constant Z)
          if (Math.abs(d.wallZ - z1) < 0.5) {
            openN.push({ cx:d.gapCx, hw:d.gapW/2 });
          } else if (Math.abs(d.wallZ - z2) < 0.5) {
            openS.push({ cx:d.gapCx, hw:d.gapW/2 });
          }
        }
      }
    });

    // Locked door axis X — only add gap on the rooms it touches
    const ld = LOCKED_DOOR;
    if (ri===1) openE.push({ cz:ld.gapCz, hd:ld.gapW/2, wallX:x2 });
    if (ri===2) openW.push({ cz:ld.gapCz, hd:ld.gapW/2, wallX:x1 });

    const wT = 0.3; // wall thickness

    // North wall (z = z1)
    this._wallSegmentsX(x1, x2, z1, wT, mat, openN);
    // South wall (z = z2)
    this._wallSegmentsX(x1, x2, z2, wT, mat, openS);

    // West wall (x = x1)
    this._wallSegmentsZ(z1, z2, x1, wT, mat, openW);
    // East wall (x = x2)
    this._wallSegmentsZ(z1, z2, x2, wT, mat, openE);
  }

  // Build segments along X axis at constant Z, leaving gaps
  _wallSegmentsX(x1, x2, z, t, mat, gaps) {
    // gaps: [{cx, hw}]  in world X coords
    const segs = this._cutSegments(x1, x2, gaps.map(g=>({ a: g.cx-g.hw, b: g.cx+g.hw })));
    segs.forEach(([a,b]) => {
      const W = b-a;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(W, WALL_H, t), mat);
      mesh.position.set((a+b)/2, WALL_H/2, z);
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.walls.push({ x1:a, z1:z-t/2, x2:b, z2:z+t/2 });
    });
    // also solid corner fillers handled by perpendicular walls
  }

  // Build segments along Z axis at constant X, leaving gaps
  _wallSegmentsZ(z1, z2, x, t, mat, gaps) {
    const segs = this._cutSegments(z1, z2, gaps.map(g=>({ a: g.cz-g.hd, b: g.cz+g.hd })));
    segs.forEach(([a,b]) => {
      const D = b-a;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(t, WALL_H, D), mat);
      mesh.position.set(x, WALL_H/2, (a+b)/2);
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.walls.push({ x1:x-t/2, z1:a, x2:x+t/2, z2:b });
    });
  }

  // Cut gaps out of a 1D segment [lo,hi]
  _cutSegments(lo, hi, gaps) {
    let points = [lo, hi];
    gaps.forEach(g => {
      const na = Math.max(lo, g.a), nb = Math.min(hi, g.b);
      if (na < nb) { points.push(na); points.push(nb); }
    });
    points = [...new Set(points)].sort((a,b)=>a-b);
    const out = [];
    for (let i=0; i<points.length-1; i++) {
      const mid = (points[i]+points[i+1])/2;
      const inGap = gaps.some(g => mid >= g.a && mid <= g.b);
      if (!inGap) out.push([points[i], points[i+1]]);
    }
    return out;
  }

  // ── Locked door ──────────────────────────────────────────────────────
  _buildLockedDoor() {
    const ld = LOCKED_DOOR;
    const mat = new THREE.MeshStandardMaterial({
      color:0xcc9900, roughness:0.3, metalness:0.8, emissive:0x332200
    });
    const t = 0.3;
    // Two segments above and below the gap along Z
    const z1 = ROOMS[1].cz - ROOMS[1].hd;
    const z2 = ROOMS[1].cz + ROOMS[1].hd;
    const gapA = ld.gapCz - ld.gapW/2;
    const gapB = ld.gapCz + ld.gapW/2;

    const segs = this._cutSegments(z1, z2, [{ a:gapA, b:gapB }]);
    this._doorMeshes = [];
    segs.forEach(([a,b]) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(t, WALL_H, b-a), mat);
      mesh.position.set(ld.wallX, WALL_H/2, (a+b)/2);
      mesh.castShadow = mesh.receiveShadow = true;
      this.scene.add(mesh);
      this._doorMeshes.push(mesh);
    });
    // Collision for door (treated as a full wall segment when locked)
    this._doorWall = { x1:ld.wallX-t/2, z1:z1, x2:ld.wallX+t/2, z2:z2, isDoor:true };
    this.walls.push(this._doorWall);
    this._doorOpen = false;

    // Glow
    const glow = new THREE.PointLight(0xffaa00, 1.5, 5);
    glow.position.set(ld.wallX, WALL_H/2, ld.gapCz);
    this.scene.add(glow);
    this._doorGlow = glow;
  }

  // ── Torch ────────────────────────────────────────────────────────────
  _addTorch(x, z) {
    const mat = new THREE.MeshStandardMaterial({ color:0x884400, emissive:0xff6600, emissiveIntensity:1.5 });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,0.4,6), mat);
    mesh.position.set(x, 1.8, z);
    this.scene.add(mesh);

    const light = new THREE.PointLight(0xff8822, 2.5, 9);
    light.position.set(x, 2.1, z);
    light.castShadow = false;
    this.scene.add(light);

    if (!this._torches) this._torches = [];
    this._torches.push({ light, base:light.intensity, phase:Math.random()*Math.PI*2 });
  }

  // ── Enemies ──────────────────────────────────────────────────────────
  _initEnemies() {
    this.enemies = [];
    SPAWNS.forEach((sp, i) => {
      const def  = ENEMY_DEF[sp.type];
      const geom = new THREE.BoxGeometry(...def.scale);
      const mat  = new THREE.MeshStandardMaterial({
        color: def.color, roughness:0.8, metalness:0.05, emissive: def.color, emissiveIntensity:0.08
      });
      const mesh = new THREE.Mesh(geom, mat);
      const r  = ROOMS[sp.room];
      const px = sp.lx !== undefined ? sp.lx : r.cx;
      const pz = sp.lz !== undefined ? sp.lz : r.cz;
      mesh.position.set(px, def.scale[1]/2, pz);
      mesh.castShadow = true;
      this.scene.add(mesh);

      // eye-glow
      const eye = new THREE.PointLight(sp.type==='boss' ? 0xff0000 : 0xffff00, 0.8, 3);
      eye.position.copy(mesh.position);
      eye.position.y += def.scale[1]*0.35;
      this.scene.add(eye);

      this.enemies.push({
        id:i, type:sp.type, def,
        mesh, eye,
        hp: def.hp, maxHp: def.hp,
        pos: mesh.position,
        vel: new THREE.Vector3(),
        state: 'idle',      // idle | patrol | chase | attack | dead
        atkCooldown: 0,
        patrolTarget: new THREE.Vector3(px + (Math.random()-0.5)*4, def.scale[1]/2, pz + (Math.random()-0.5)*4),
        patrolTimer: 0,
        stunnedUntil: 0,
        room: sp.room,
      });
    });
  }

  // ── Pickups ──────────────────────────────────────────────────────────
  _initPickups() {
    this.pickups = [];

    // Golden Key in Room 1
    const keyMat = new THREE.MeshStandardMaterial({ color:0xffcc00, metalness:0.9, roughness:0.15, emissive:0xffaa00, emissiveIntensity:0.5 });
    const keyMesh = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.08, 8, 16), keyMat);
    keyMesh.position.set(-3, 0.8, -20);
    keyMesh.rotation.x = Math.PI/2;
    this.scene.add(keyMesh);
    const keyLight = new THREE.PointLight(0xffcc00, 1.2, 4);
    keyLight.position.copy(keyMesh.position);
    this.scene.add(keyLight);
    this.pickups.push({ id:'golden_key', label:'Golden Key', mesh:keyMesh, light:keyLight, collected:false });

    // Victory orb in Room 2
    const orbMat = new THREE.MeshStandardMaterial({ color:0x00ccff, metalness:0.6, roughness:0.2, emissive:0x0088cc, emissiveIntensity:1.0 });
    const orbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), orbMat);
    orbMesh.position.set(24, 1.0, -20);
    this.scene.add(orbMesh);
    const orbLight = new THREE.PointLight(0x00ccff, 2.0, 6);
    orbLight.position.copy(orbMesh.position);
    this.scene.add(orbLight);
    this.pickups.push({ id:'victory_orb', label:'Victory Orb', mesh:orbMesh, light:orbLight, collected:false });

    // Health packs
    this._addHealthPack(5, -5);
    this._addHealthPack(-5, -22);
    this._addHealthPack(20, -14);
  }

  _addHealthPack(x, z) {
    const mat  = new THREE.MeshStandardMaterial({ color:0xff2244, emissive:0xcc0022, emissiveIntensity:0.6 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), mat);
    mesh.position.set(x, 0.4, z);
    mesh.rotation.y = Math.PI/4;
    this.scene.add(mesh);
    const light = new THREE.PointLight(0xff0033, 0.8, 3);
    light.position.copy(mesh.position);
    this.scene.add(light);
    this.pickups.push({ id:'health_' + x + '_' + z, label:'Health Pack', mesh, light, collected:false, isHealth:true, healAmt:30 });
  }

  // ── Post-processing ──────────────────────────────────────────────────
  _initPost() {
    const W = this.container.offsetWidth, H = this.container.offsetHeight;
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    const bloom = new UnrealBloomPass(new THREE.Vector2(W,H), 0.55, 0.4, 0.7);
    this.composer.addPass(bloom);

    this._damagePass = new ShaderPass(DamageShader);
    this._damagePass.renderToScreen = false;
    this.composer.addPass(this._damagePass);

    const fxaa = new ShaderPass(FXAAShader);
    fxaa.uniforms.resolution.value.set(1/W, 1/H);
    fxaa.renderToScreen = true;
    this.composer.addPass(fxaa);
  }

  // ── PointerLock controls ─────────────────────────────────────────────
  _initControls() {
    this.controls = new PointerLockControls(this.camera, this.container);
    this.scene.add(this.controls.getObject());

    this._onLock   = () => { this._started = true; };
    this._onUnlock = () => {};
    this.controls.addEventListener('lock',   this._onLock);
    this.controls.addEventListener('unlock', this._onUnlock);
  }

  // ── Input ────────────────────────────────────────────────────────────
  _initInput() {
    this._onKeyDown = (e) => {
      this.keys[e.code] = true;
      if (e.code==='KeyE') this._tryInteract();
      if (e.code==='Space') this._tryJump();
      e.preventDefault();
    };
    this._onKeyUp = (e) => { this.keys[e.code] = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup',   this._onKeyUp);
  }

  lock() { this.controls.lock(); }

  // ── Main loop ────────────────────────────────────────────────────────
  _loop() {
    if (this._disposed) return;
    this._raf = requestAnimationFrame(() => this._loop());
    const now = performance.now() / 1000;
    const dt  = Math.min(now - (this._lastT || now), 0.05);
    this._lastT = now;
    this._elapsed += dt;

    if (this._started && !this._won) {
      this._updatePlayer(dt);
      this._updateEnemies(dt);
      this._updatePickups();
      this._updateTorches(dt);
      this._updateHUD();
    }

    // Damage flash decay
    this._dmgFlash = Math.max(0, this._dmgFlash - dt * 2.5);
    this._damagePass.uniforms.uDamage.value = this._dmgFlash;

    this.composer.render();
  }

  // ── Player update ────────────────────────────────────────────────────
  _updatePlayer(dt) {
    const p   = this.player;
    const cam = this.controls.getObject();

    // Movement direction
    const fwd  = new THREE.Vector3();
    const right = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    fwd.y = 0; fwd.normalize();
    right.crossVectors(fwd, new THREE.Vector3(0,1,0)).normalize();

    let mv = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp'])    mv.add(fwd);
    if (this.keys['KeyS'] || this.keys['ArrowDown'])  mv.sub(fwd);
    if (this.keys['KeyA'] || this.keys['ArrowLeft'])  mv.sub(right);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) mv.add(right);
    if (mv.length() > 0) mv.normalize().multiplyScalar(PLAYER_SPD);

    p.vel.x = mv.x;
    p.vel.z = mv.z;

    // Gravity
    if (!p.onGround) p.vel.y -= GRAVITY * dt;
    else p.vel.y = Math.max(p.vel.y, 0);

    // Integrate
    const delta = p.vel.clone().multiplyScalar(dt);
    p.pos.addScaledVector(new THREE.Vector3(delta.x, 0, 0), 1);
    this._resolveWalls(p.pos);
    p.pos.addScaledVector(new THREE.Vector3(0, 0, delta.z), 1);
    this._resolveWalls(p.pos);
    p.pos.y += delta.y;

    // Floor clamp
    if (p.pos.y <= PLAYER_H) { p.pos.y = PLAYER_H; p.vel.y = 0; p.onGround = true; }
    else p.onGround = false;

    // Ceiling clamp
    if (p.pos.y >= WALL_H - 0.3) { p.pos.y = WALL_H - 0.3; p.vel.y = 0; }

    cam.position.copy(p.pos);

    // Room detect
    ROOMS.forEach((r,i) => {
      if (p.pos.x > r.cx-r.hw && p.pos.x < r.cx+r.hw &&
          p.pos.z > r.cz-r.hd && p.pos.z < r.cz+r.hd) {
        p.room = i;
      }
    });
  }

  _tryJump() {
    if (this.player.onGround) {
      this.player.vel.y = JUMP_V;
      this.player.onGround = false;
    }
  }

  // AABB wall push-out
  _resolveWalls(pos) {
    this.walls.forEach(w => {
      if (w.isDoor && this._doorOpen) return;
      const cx = (w.x1+w.x2)/2, cz=(w.z1+w.z2)/2;
      const hw = (w.x2-w.x1)/2,  hd=(w.z2-w.z1)/2;
      const dx = pos.x - cx, dz = pos.z - cz;
      const ox = hw + PLAYER_R - Math.abs(dx);
      const oz = hd + PLAYER_R - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) pos.x += ox * Math.sign(dx);
        else         pos.z += oz * Math.sign(dz);
      }
    });
  }

  // ── Interact (E key) ─────────────────────────────────────────────────
  _tryInteract() {
    const pp = this.player.pos;

    // Check door unlock
    const ld = LOCKED_DOOR;
    if (!this._doorOpen && this.player.keys.includes('golden_key')) {
      const dx = pp.x - ld.wallX, dz = pp.z - ld.gapCz;
      if (Math.sqrt(dx*dx+dz*dz) < INTERACT_R + 1) {
        this._openDoor();
      }
    }
  }

  _openDoor() {
    this._doorOpen = true;
    this._doorMeshes.forEach(m => this.scene.remove(m));
    // Remove door from collision list
    const idx = this.walls.indexOf(this._doorWall);
    if (idx >= 0) this.walls.splice(idx, 1);
    // Dim glow
    this._doorGlow.intensity = 0.3;
    this.onHUD(this._hudState(), { text:'DOOR UNLOCKED', col:'#ffcc00', dur:2000 });
  }

  // ── Enemy update ─────────────────────────────────────────────────────
  _updateEnemies(dt) {
    const pp = this.player.pos;
    const now = performance.now() / 1000;

    this.enemies.forEach(en => {
      if (en.state==='dead') return;

      const dx = pp.x - en.pos.x;
      const dz = pp.z - en.pos.z;
      const dist = Math.sqrt(dx*dx+dz*dz);

      en.atkCooldown = Math.max(0, en.atkCooldown - dt);

      // FSM
      switch (en.state) {
        case 'idle':
          en.patrolTimer -= dt;
          if (en.patrolTimer <= 0) {
            en.state = 'patrol';
            const r = ROOMS[en.room];
            en.patrolTarget.set(
              r.cx + (Math.random()-0.5)*(r.hw*1.5),
              en.def.scale[1]/2,
              r.cz + (Math.random()-0.5)*(r.hd*1.5)
            );
            en.patrolTimer = 3 + Math.random()*3;
          }
          if (dist < en.def.detect) en.state = 'chase';
          break;

        case 'patrol': {
          const tx = en.patrolTarget.x - en.pos.x;
          const tz = en.patrolTarget.z - en.pos.z;
          const td = Math.sqrt(tx*tx+tz*tz);
          if (td > 0.4) {
            en.pos.x += (tx/td) * en.def.spd * 0.5 * dt;
            en.pos.z += (tz/td) * en.def.spd * 0.5 * dt;
          } else {
            en.state = 'idle';
            en.patrolTimer = 2 + Math.random()*2;
          }
          if (dist < en.def.detect) en.state = 'chase';
          break;
        }

        case 'chase':
          if (dist > en.def.detect * 1.4) { en.state = 'idle'; en.patrolTimer = 1; break; }
          if (dist < en.def.atkRange) { en.state = 'attack'; break; }
          if (now > (en.stunnedUntil||0)) {
            en.pos.x += (dx/dist) * en.def.spd * dt;
            en.pos.z += (dz/dist) * en.def.spd * dt;
          }
          break;

        case 'attack':
          if (dist > en.def.atkRange * 1.5) { en.state = 'chase'; break; }
          if (en.atkCooldown <= 0) {
            en.atkCooldown = en.def.atkRate;
            this._damagePlayer(en.def.dmg, en);
          }
          break;
      }

      // Sync mesh
      en.mesh.position.copy(en.pos);
      en.mesh.rotation.y = Math.atan2(dx, dz);
      en.eye.position.copy(en.pos);
      en.eye.position.y += en.def.scale[1]*0.35;

      // Bobbing for living
      en.mesh.position.y = en.def.scale[1]/2 + Math.sin(this._elapsed*3 + en.id)*0.06;
    });
  }

  _damagePlayer(dmg, source) {
    const now = performance.now()/1000;
    if (now < this.player.invincibleUntil) return;
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.invincibleUntil = now + 0.6;
    this._dmgFlash = 1.0;
    if (this.player.hp <= 0) {
      this._started = false;
      setTimeout(() => this.onFinish({ won:false, time:this._elapsed }), 600);
    }
  }

  _damageEnemy(en, dmg) {
    en.hp -= dmg;
    en.stunnedUntil = performance.now()/1000 + 0.2;
    en.mesh.material.emissiveIntensity = 0.8;
    setTimeout(() => {
      if (en.mesh.material) en.mesh.material.emissiveIntensity = 0.08;
    }, 120);
    if (en.hp <= 0) {
      en.state = 'dead';
      en.mesh.visible = false;
      en.eye.intensity = 0;
    }
    return en.hp <= 0;
  }

  // ── Pickups update ───────────────────────────────────────────────────
  _updatePickups() {
    const pp = this.player.pos;
    this.pickups.forEach(pk => {
      if (pk.collected) return;
      pk.mesh.rotation.y += 0.02;

      const dx = pp.x - pk.mesh.position.x;
      const dz = pp.z - pk.mesh.position.z;
      const dy = pp.y - pk.mesh.position.y;
      if (Math.sqrt(dx*dx+dz*dz+dy*dy) < INTERACT_R) {
        pk.collected = true;
        this.scene.remove(pk.mesh);
        this.scene.remove(pk.light);

        if (pk.isHealth) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + pk.healAmt);
          this.onHUD(this._hudState(), { text:'+30 HP', col:'#ff4466', dur:1500 });
        } else {
          this.player.keys.push(pk.id);
          if (pk.id === 'victory_orb') {
            this._won = true;
            this._started = false;
            setTimeout(() => this.onFinish({ won:true, time:this._elapsed, roomsCleared:3 }), 800);
          }
          this.onHUD(this._hudState(), { text:'Picked up ' + pk.label, col:'#ffcc00', dur:2000 });
        }
      }
    });
  }

  // ── Torch flicker ────────────────────────────────────────────────────
  _updateTorches(dt) {
    if (!this._torches) return;
    this._torches.forEach(t => {
      t.phase += dt * (3 + Math.random()*2);
      t.light.intensity = t.base + Math.sin(t.phase)*0.4 + Math.sin(t.phase*2.3)*0.15;
    });
  }

  // ── HUD state ────────────────────────────────────────────────────────
  _hudState() {
    const p = this.player;
    const alive = this.enemies.filter(e => e.state !== 'dead').length;
    const hasKey = p.keys.includes('golden_key');
    return {
      hp: p.hp, maxHp: p.maxHp,
      room: ROOMS[p.room].name,
      roomIdx: p.room,
      keys: p.keys,
      hasKey,
      doorOpen: this._doorOpen,
      enemiesLeft: alive,
      totalEnemies: this.enemies.length,
      time: this._elapsed,
    };
  }

  _updateHUD() {
    this.onHUD(this._hudState(), null);
  }

  // ── Dispose ──────────────────────────────────────────────────────────
  dispose() {
    this._disposed = true;
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize',  this._onResize);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup',   this._onKeyUp);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode)
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
  }
}
