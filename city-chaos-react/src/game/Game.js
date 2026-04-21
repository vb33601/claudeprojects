import * as THREE from 'three';
import { EffectComposer }  from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass }      from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass }      from 'three/addons/postprocessing/ShaderPass.js';
import { FXAAShader }      from 'three/addons/shaders/FXAAShader.js';

import { CFG }           from './config.js';
import { InputManager }  from './InputManager.js';
import { AudioSystem }   from './AudioSystem.js';
import { PhysicsEngine } from './PhysicsEngine.js';
import { WorldBuilder }  from './WorldBuilder.js';
import { Player }        from './Player.js';
import { Vehicle }       from './Vehicle.js';
import { NPC }           from './NPC.js';
import { PoliceSystem }  from './PoliceSystem.js';
import { Collectible }   from './Collectible.js';
import { GameCamera }    from './GameCamera.js';

export class Game {
  /**
   * @param {HTMLElement} container  – the div to render into
   * @param {Function}    onHUD      – callback({ health, money, wanted, speed, inVehicle })
   * @param {Function}    onMinimap  – callback(minimapCanvas)
   * @param {Function}    onWin      – called when player reaches WIN_MONEY
   * @param {Function}    onWasted   – called when player health hits 0
   */
  constructor(container, onHUD, onMinimap, onWin, onWasted) {
    this.container = container;
    this.onHUD     = onHUD;
    this.onMinimap = onMinimap;
    this.onWin     = onWin;
    this.onWasted  = onWasted;
    this._running  = false;
    this._raf      = null;
    this._lastT    = 0;

    this._initRenderer();
    this._initScene();
    this._initPostProcessing();
    this._initMinimap();
    this._initGame();
  }

  /* ─────────────────────────────────────────── */
  /*  Renderer                                    */
  /* ─────────────────────────────────────────── */
  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    const w = this.container.clientWidth  || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.85;
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(
      70, (this.container.clientWidth || window.innerWidth) / (this.container.clientHeight || window.innerHeight), 0.1, 2000
    );
    this.camera.position.set(0, 20, -30);

    this._onResize = () => {
      const w = this.container.clientWidth  || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
      // Update FXAA resolution uniform
      if (this.fxaaPass) {
        this.fxaaPass.material.uniforms['resolution'].value.set(1 / w, 1 / h);
      }
    };
    window.addEventListener('resize', this._onResize);
  }

  /* ─────────────────────────────────────────── */
  /*  Scene                                       */
  /* ─────────────────────────────────────────── */
  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x0d1a2e, 100, 680);
  }

  /* ─────────────────────────────────────────── */
  /*  Post-processing                             */
  /* ─────────────────────────────────────────── */
  _initPostProcessing() {
    const w = this.container.clientWidth  || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Neon bloom — strong on emissive surfaces, controlled threshold
    const bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.5, 0.45, 0.78);
    this.composer.addPass(bloom);

    // FXAA anti-aliasing
    this.fxaaPass = new ShaderPass(FXAAShader);
    this.fxaaPass.material.uniforms['resolution'].value.set(1 / w, 1 / h);
    this.composer.addPass(this.fxaaPass);
  }

  /* ─────────────────────────────────────────── */
  /*  Minimap canvas (128×128, updated each frame) */
  /* ─────────────────────────────────────────── */
  _initMinimap() {
    this.mmCanvas = document.createElement('canvas');
    this.mmCanvas.width  = 128;
    this.mmCanvas.height = 128;
    this.mmCtx = this.mmCanvas.getContext('2d');
  }

  /* ─────────────────────────────────────────── */
  /*  Game objects                                */
  /* ─────────────────────────────────────────── */
  _initGame() {
    this.audio   = new AudioSystem();
    this.audio.init();
    this.input   = new InputManager(this.container);
    this.physics = new PhysicsEngine();

    // World (buildings, roads, sky, lights)
    this.world = new WorldBuilder(this.scene, this.physics);
    this.world.build();   // ← actually construct all geometry + lighting

    // Player
    this.player  = new Player(this.scene, this.physics);

    // Parked vehicles
    this.vehicles = Vehicle.spawnParked(this.scene, this.physics, 90);

    // NPCs
    this.npcs = NPC.spawnGroup(this.scene, this.physics, 45);

    // Collectibles
    this.collectibles = Collectible.spawnRandom(this.scene, 28);

    // Police
    this.police = new PoliceSystem(this.scene, this.physics, this.audio);

    // Camera controller
    this.gameCamera = new GameCamera(this.camera);
    this.gameCamera.snap(this.player);

    // Engine sound node (created per vehicle when player enters)
    this.engineNode = null;

    // Wire mouse to camera
    this.input.onMouseMove = (dx, dy) => {
      this.gameCamera.applyMouseDelta(dx, dy);
    };
  }

  /* ─────────────────────────────────────────── */
  /*  Start / Stop                                */
  /* ─────────────────────────────────────────── */
  start() {
    this._running = true;
    this._lastT   = performance.now();
    this._loop();
  }

  stop() {
    this._running = false;
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
  }

  dispose() {
    this.stop();
    this.input.dispose();
    this.police.dispose();
    this.collectibles.forEach(c => c.dispose());
    this.npcs.forEach(n => n.dispose());
    this.vehicles.forEach(v => v.dispose());
    this.player.dispose();
    window.removeEventListener('resize', this._onResize);
    this.container.removeChild(this.renderer.domElement);
    this.renderer.dispose();
  }

  /* ─────────────────────────────────────────── */
  /*  Main loop                                   */
  /* ─────────────────────────────────────────── */
  _loop() {
    if (!this._running) return;
    this._raf = requestAnimationFrame(t => {
      const dt = Math.min((t - this._lastT) / 1000, 0.05);
      this._lastT = t;
      this._update(dt);
      this.composer.render();
      this._updateMinimap();
      this.onHUD(this._hudState());
      this.onMinimap(this.mmCanvas);
      this._loop();
    });
  }

  /* ─────────────────────────────────────────── */
  /*  Update                                      */
  /* ─────────────────────────────────────────── */
  _update(dt) {
    const inp = this.input;
    const pl  = this.player;

    /* ── Enter / exit vehicle (F key) ── */
    if (inp.justPressed('f')) {
      if (pl.inVehicle) {
        // Exit
        if (this.engineNode) {
          this.audio.driveEngine(this.engineNode, 0, false);
          this.engineNode = null;
        }
        pl.exitVehicle();
        this.gameCamera.snap(pl);
      } else {
        // Find nearest vehicle
        const nearV = this._nearestVehicle(pl.pos, 5);
        if (nearV) {
          nearV.occupied = true;
          nearV.driver   = pl;
          pl.enterVehicle(nearV);
          this.engineNode = this.audio.createEngine();
          this.gameCamera.snap(pl);
        }
      }
    }

    /* ── Player on foot ── */
    if (!pl.inVehicle) {
      pl.update(inp, dt, this.gameCamera.yaw);
    }

    /* ── Player in vehicle ── */
    if (pl.inVehicle && pl.vehicle) {
      const v = pl.vehicle;
      v.driveUpdate(inp, dt);
      // Sync player visual pos
      pl.pos.copy(v.pos);

      // Engine sound
      if (this.engineNode) {
        this.audio.driveEngine(this.engineNode, v.speed, true);
      }

      // Horn
      if (inp.justPressed('h')) {
        this.audio.beep(420, 0.4, 0.22);
      }

      // Bump into NPCs — add wanted
      for (const npc of this.npcs) {
        const dx = npc.pos.x - v.pos.x;
        const dz = npc.pos.z - v.pos.z;
        if (dx * dx + dz * dz < 4 && Math.abs(v.speed) > 5) {
          pl.gainWanted(1);
          break;
        }
      }
    }

    /* ── NPCs ── */
    const playerWorldPos = pl.worldPos;
    for (const npc of this.npcs) npc.update(playerWorldPos, dt);

    /* ── Police ── */
    this.police.update(pl, dt);

    /* ── Collectibles ── */
    for (const c of this.collectibles) {
      c.update(dt);
      const result = c.checkCollect(playerWorldPos);
      if (result) {
        if (result.id === 'money')  { pl.addMoney(result.value); this.audio.beep(660, 0.12); }
        if (result.id === 'health') { pl.health = Math.min(100, pl.health + result.value); this.audio.beep(880, 0.12); }
        if (result.id === 'star')   { pl.addMoney(result.value); this.audio.beep(1100, 0.15); }
      }
    }

    /* ── Camera ── */
    this.gameCamera.update(pl, dt);

    /* ── Win / Wasted ── */
    if (pl.money >= CFG.WIN_MONEY) { this.stop(); this.onWin(); }
    if (pl.health <= 0)            { this.stop(); this.onWasted(); }

    /* ── Flush just-pressed state ── */
    this.input.flush();
  }

  /* ─────────────────────────────────────────── */
  /*  Minimap                                     */
  /* ─────────────────────────────────────────── */
  _updateMinimap() {
    const ctx  = this.mmCtx;
    const size = 128;
    const HALF = CFG.HALF;
    const scale = size / (HALF * 2);

    ctx.fillStyle = '#0a0e16';
    ctx.fillRect(0, 0, size, size);

    const wx = p => (p + HALF) * scale;
    const wz = p => (p + HALF) * scale;

    // Roads (simple grid)
    ctx.strokeStyle = '#1a2540';
    ctx.lineWidth = 2;
    const CELL = CFG.CELL * scale;
    for (let i = 0; i <= CFG.GRID; i++) {
      const off = i * CELL;
      ctx.beginPath(); ctx.moveTo(off, 0); ctx.lineTo(off, size); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, off); ctx.lineTo(size, off); ctx.stroke();
    }

    // Collectibles
    for (const c of this.collectibles) {
      if (!c.alive) continue;
      ctx.fillStyle = c.def.id === 'money' ? '#ffd700' : c.def.id === 'health' ? '#ff4444' : '#00ccff';
      ctx.fillRect(wx(c.pos.x) - 1.5, wz(c.pos.z) - 1.5, 3, 3);
    }

    // Parked vehicles
    ctx.fillStyle = '#334466';
    for (const v of this.vehicles) {
      if (v.occupied) continue;
      ctx.fillRect(wx(v.pos.x) - 1.5, wz(v.pos.z) - 1.5, 3, 3);
    }

    // Police
    for (const cop of this.police.cops) {
      ctx.fillStyle = '#ff3344';
      ctx.fillRect(wx(cop.pos.x) - 2, wz(cop.pos.z) - 2, 4, 4);
    }

    // NPCs
    ctx.fillStyle = '#aabbcc';
    for (const npc of this.npcs) {
      ctx.fillRect(wx(npc.pos.x) - 1, wz(npc.pos.z) - 1, 2, 2);
    }

    // Player
    const pp = this.player.worldPos;
    ctx.fillStyle = '#5ef9ff';
    ctx.beginPath();
    ctx.arc(wx(pp.x), wz(pp.z), 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Border
    ctx.strokeStyle = '#9dd3ff44';
    ctx.lineWidth = 1;
    ctx.strokeRect(0, 0, size, size);
  }

  /* ─────────────────────────────────────────── */
  /*  Helpers                                     */
  /* ─────────────────────────────────────────── */
  _nearestVehicle(pos, maxDist) {
    let best = null, bestDist = maxDist * maxDist;
    for (const v of this.vehicles) {
      if (v.occupied) continue;
      const dx = v.pos.x - pos.x;
      const dz = v.pos.z - pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDist) { bestDist = d2; best = v; }
    }
    return best;
  }

  _hudState() {
    const pl = this.player;
    return {
      health:    Math.round(pl.health),
      money:     pl.money,
      wanted:    pl.wanted,
      speed:     pl.inVehicle ? Math.round(Math.abs(pl.vehicle.speed)) : 0,
      inVehicle: pl.inVehicle,
    };
  }
}
