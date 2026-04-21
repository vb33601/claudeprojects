import * as THREE from 'three';
import { CFG } from './config.js';
import { CharacterModel } from './CharacterModel.js';

const SKIN_TONES = [0xffcc88, 0xf4a460, 0xc68642, 0x8d5524, 0xffe4b5];
const SHIRT_COLS = [0xcc3322, 0x2255cc, 0x33aa55, 0xaa33cc, 0xff9900, 0x22cccc, 0x999999];
const PANT_COLS  = [0x223366, 0x333333, 0x665522, 0x224433, 0x111111];

export class NPC {
  constructor(scene, physics) {
    this.scene   = scene;
    this.physics = physics;

    const R = CFG.HALF - 10;
    this.pos   = new THREE.Vector3((Math.random() * 2 - 1) * R, 0, (Math.random() * 2 - 1) * R);
    this.angle = Math.random() * Math.PI * 2;
    this.speed = 2.5 + Math.random() * 2;
    this.moving = true;

    // Wander state
    this.wanderTimer = 0;
    this.wanderDir   = new THREE.Vector2(Math.random() - 0.5, Math.random() - 0.5).normalize();
    this.fleeing     = false;

    const skin  = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
    const shirt = SHIRT_COLS[Math.floor(Math.random() * SHIRT_COLS.length)];
    const pant  = PANT_COLS[Math.floor(Math.random() * PANT_COLS.length)];

    this.mesh = CharacterModel.create(shirt, pant, skin);
    this.mesh.position.copy(this.pos);
    scene.add(this.mesh);
  }

  static spawnGroup(scene, physics, count = 40) {
    const npcs = [];
    for (let i = 0; i < count; i++) npcs.push(new NPC(scene, physics));
    return npcs;
  }

  update(playerPos, dt) {
    this.wanderTimer -= dt;

    // Check proximity to player — flee if too close (wanted behaviour)
    const pdx = playerPos.x - this.pos.x;
    const pdz = playerPos.z - this.pos.z;
    const distSq = pdx * pdx + pdz * pdz;

    if (distSq < 64) {   // 8 m radius → flee
      this.fleeing = true;
      this.wanderDir.set(-pdx, -pdz).normalize();
      this.wanderTimer = 2;
    } else {
      this.fleeing = false;
    }

    if (this.wanderTimer <= 0) {
      this.wanderTimer = 2 + Math.random() * 3;
      if (!this.fleeing) {
        // pick new random direction
        const a = Math.random() * Math.PI * 2;
        this.wanderDir.set(Math.sin(a), Math.cos(a));
        // occasionally stop briefly
        this.moving = Math.random() > 0.15;
      }
    }

    if (this.moving) {
      const spd = this.fleeing ? this.speed * 2.2 : this.speed;
      this.pos.x += this.wanderDir.x * spd * dt;
      this.pos.z += this.wanderDir.y * spd * dt;
      this.physics.resolve(this.pos, 0.28, 0.28);
      this.physics.clamp(this.pos, CFG.HALF - 2);
      this.angle = Math.atan2(this.wanderDir.x, this.wanderDir.y);
    }

    CharacterModel.animate(this.mesh, this.moving, this.speed, dt);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mesh.rotation.y = -this.angle;
  }

  dispose() {
    this.scene.remove(this.mesh);
  }
}
