import * as THREE from 'three';
import { CFG } from './config.js';
import { VehicleModel } from './VehicleModel.js';

const TYPES  = ['sedan', 'suv', 'sports', 'truck'];
const COLORS = [0xcc2222, 0x22aacc, 0xccaa22, 0x55cc44, 0xaa44cc, 0xff6600, 0x0066ff, 0xffcc00];

export class Vehicle {
  constructor(scene, physics, type, color, isPolice, x, z) {
    this.scene    = scene;
    this.physics  = physics;
    this.type     = type   || TYPES[Math.floor(Math.random() * TYPES.length)];
    this.color    = color  ?? COLORS[Math.floor(Math.random() * COLORS.length)];
    this.isPolice = isPolice || false;

    this.pos   = new THREE.Vector3(x || 0, 0, z || 0);
    this.speed = 0;
    this.angle = 0;

    this.hw = 1.3;
    this.hd = 2.5;

    this.occupied = false;
    this.driver   = null;

    this.mesh = VehicleModel.create(this.type, this.color, this.isPolice);
    this.mesh.position.set(x || 0, 0, z || 0);
    scene.add(this.mesh);
  }

  static spawnParked(scene, physics, count = 80) {
    const vehicles = [];
    const R = CFG.HALF - 10;
    for (let i = 0; i < count; i++) {
      const x = (Math.random() * 2 - 1) * R;
      const z = (Math.random() * 2 - 1) * R;
      const v = new Vehicle(scene, physics, null, null, false, x, z);
      v.angle = Math.floor(Math.random() * 4) * (Math.PI / 2); // snap to road grid
      v.mesh.rotation.y = v.angle;
      vehicles.push(v);
    }
    return vehicles;
  }

  driveUpdate(input, dt) {
    const accel  = CFG.CAR_ACCEL;
    const brake  = CFG.CAR_BRAKE;
    const fric   = CFG.CAR_FRICTION;
    const maxSpd = this.isPolice ? CFG.POLICE_MAX : CFG.CAR_MAX;
    const turn   = CFG.CAR_TURN;

    if (input.up) {
      this.speed += accel * dt;
    } else if (input.down) {
      if (this.speed > 1) this.speed -= brake * dt;
      else                this.speed -= (accel * 0.55) * dt; // reverse
    } else {
      // Strong friction — no sliding when key released
      const f = Math.abs(this.speed) > 8 ? fric : fric * 3;
      this.speed -= Math.sign(this.speed) * f * dt;
      if (Math.abs(this.speed) < 0.5) this.speed = 0; // hard stop
    }

    this.speed = Math.max(-maxSpd * 0.35, Math.min(maxSpd, this.speed));

    // Steering scales with speed for realism
    const steerFactor = Math.min(1, Math.abs(this.speed) / 10);
    const steerDir = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    if (steerDir !== 0 && steerFactor > 0.05) {
      this.angle += turn * steerDir * steerFactor * dt * Math.sign(this.speed || 1);
    }

    this._applyMovement(dt);
  }

  npcUpdate(targetPos, dt) {
    if (!targetPos) return;
    const dx = targetPos.x - this.pos.x;
    const dz = targetPos.z - this.pos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    if (dist < 3) return;

    const desired = Math.atan2(dx, dz);
    let diff = desired - this.angle;
    while (diff >  Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.angle += Math.sign(diff) * Math.min(Math.abs(diff), CFG.CAR_TURN * 1.2 * dt);

    const targetSpeed = CFG.POLICE_MAX * 0.55;
    this.speed += (targetSpeed - this.speed) * 2 * dt;
    this._applyMovement(dt);
  }

  _applyMovement(dt) {
    this.pos.x += Math.sin(this.angle) * this.speed * dt;
    this.pos.z += Math.cos(this.angle) * this.speed * dt;

    this.physics.resolve(this.pos, this.hw, this.hd);
    this.physics.clamp(this.pos, CFG.HALF - 2);

    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mesh.rotation.y = this.angle;

    if (this.mesh.wheels) {
      const wr = this.speed * dt * 0.55;
      this.mesh.wheels.forEach(w => { w.rotation.x += wr; });
    }
  }

  dispose() { this.scene.remove(this.mesh); }
}
