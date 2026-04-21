import * as THREE from 'three';
import { CFG } from './config.js';
import { Vehicle } from './Vehicle.js';

const MAX_COPS = 4;

export class PoliceSystem {
  constructor(scene, physics, audio) {
    this.scene   = scene;
    this.physics = physics;
    this.audio   = audio;
    this.cops    = [];          // Vehicle[]
    this.active  = false;
    this.sirenOn = false;
    this.spawnTimer = 0;
  }

  update(player, dt) {
    const wanted = player.wanted;
    const playerPos = player.worldPos;

    // Toggle siren audio
    if (wanted > 0 && this.cops.length > 0) {
      if (!this.sirenOn) { this.audio.updateSiren(true, 0); this.sirenOn = true; }
      this.audio.updateSiren(true, dt);
    } else {
      if (this.sirenOn) { this.audio.updateSiren(false, 0); this.sirenOn = false; }
    }

    // Spawn cops when wanted
    if (wanted > 0) {
      this.spawnTimer -= dt;
      const maxCops = wanted; // 1 per star, up to 3
      if (this.spawnTimer <= 0 && this.cops.length < Math.min(maxCops, MAX_COPS)) {
        this._spawnCop(playerPos);
        this.spawnTimer = 8 - wanted * 1.5;  // faster respawn at higher wanted
      }
    }

    // Despawn all if wanted clears
    if (wanted === 0 && this.cops.length > 0) {
      this._despawnAll();
    }

    // Update each cop
    for (const cop of this.cops) {
      cop.npcUpdate(playerPos, dt);
      this._flashLights(cop, dt);

      // Collision with player vehicle
      if (player.inVehicle && player.vehicle) {
        const pv = player.vehicle;
        const dx = cop.pos.x - pv.pos.x;
        const dz = cop.pos.z - pv.pos.z;
        if (Math.sqrt(dx * dx + dz * dz) < 4) {
          player.takeDamage(8 * dt);
        }
      }

      // Collision with player on foot
      if (!player.inVehicle) {
        const dx = cop.pos.x - playerPos.x;
        const dz = cop.pos.z - playerPos.z;
        if (Math.sqrt(dx * dx + dz * dz) < 3) {
          player.takeDamage(15 * dt);
        }
      }
    }
  }

  _spawnCop(nearPos) {
    const angle = Math.random() * Math.PI * 2;
    const dist  = 60 + Math.random() * 40;
    const x = nearPos.x + Math.sin(angle) * dist;
    const z = nearPos.z + Math.cos(angle) * dist;
    const cop = new Vehicle(this.scene, this.physics, 'suv', 0xdddddd, true, x, z);
    cop.speed = 20;
    this.cops.push(cop);
  }

  _despawnAll() {
    this.cops.forEach(c => c.dispose());
    this.cops = [];
  }

  _flashLights(cop, dt) {
    if (!cop.mesh.lightL || !cop.mesh.lightR) return;
    // Alternate red/blue every 0.25s
    const on = Math.floor(Date.now() / 250) % 2 === 0;
    cop.mesh.lightL.material.color.setHex(on  ? 0xff2222 : 0x330000);
    cop.mesh.lightR.material.color.setHex(!on ? 0x2244ff : 0x001133);
  }

  dispose() {
    this._despawnAll();
    if (this.sirenOn) this.audio.updateSiren(false, 0);
  }
}
