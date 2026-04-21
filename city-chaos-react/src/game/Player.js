import * as THREE from 'three';
import { CFG } from './config.js';
import { CharacterModel } from './CharacterModel.js';

export class Player {
  constructor(scene, physics) {
    this.scene   = scene;
    this.physics = physics;

    this.pos     = new THREE.Vector3(0, 0, 0);
    this.angle   = 0;          // facing direction (radians)
    this.moving  = false;

    this.inVehicle = false;
    this.vehicle   = null;

    this.health   = 100;
    this.money    = 0;
    this.wanted   = 0;
    this.wantedTimer = 0;

    this.mesh = CharacterModel.create(0x2255cc, 0x112244, 0xffcc88);
    this.mesh.position.copy(this.pos);
    scene.add(this.mesh);
  }

  /**
   * @param {InputManager} input
   * @param {number}       dt       delta-time in seconds
   * @param {number}       camYaw   camera horizontal angle — movement is camera-relative
   */
  update(input, dt, camYaw = 0) {
    if (this.inVehicle) return;

    const fwd  = input.up    ? 1 : (input.down  ? -1 : 0);
    const side = input.right ? 1 : (input.left  ? -1 : 0);
    this.moving = fwd !== 0 || side !== 0;

    if (this.moving) {
      const speed = input.shift ? CFG.SPRINT_SPEED : CFG.PLAYER_SPEED;

      // Camera-relative: W = forward along camera look direction
      const sinY = Math.sin(camYaw);
      const cosY = Math.cos(camYaw);

      // Forward vector in XZ: (sinY, cosY)
      // Right vector in XZ:   (cosY, -sinY)
      const dx = fwd * sinY + side * cosY;
      const dz = fwd * cosY - side * sinY;

      this.pos.x += dx * speed * dt;
      this.pos.z += dz * speed * dt;

      // Face movement direction
      if (dx !== 0 || dz !== 0) this.angle = Math.atan2(dx, dz);

      this.physics.resolve(this.pos, 0.3, 0.3);
      this.physics.clamp(this.pos, CFG.HALF - 1);
    }

    // Wanted cooldown
    if (this.wanted > 0) {
      this.wantedTimer -= dt;
      if (this.wantedTimer <= 0) {
        this.wanted = Math.max(0, this.wanted - 1);
        this.wantedTimer = this.wanted > 0 ? 15 : 0;
      }
    }

    CharacterModel.animate(this.mesh, this.moving, CFG.PLAYER_SPEED, dt);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mesh.rotation.y = -this.angle;
    this.mesh.visible = true;
  }

  gainWanted(stars = 1) {
    this.wanted = Math.min(3, this.wanted + stars);
    this.wantedTimer = 20;
  }

  addMoney(n) { this.money += n; }

  takeDamage(n) { this.health = Math.max(0, this.health - n); }

  enterVehicle(vehicle) {
    this.inVehicle = true;
    this.vehicle   = vehicle;
    this.mesh.visible = false;
  }

  exitVehicle() {
    if (!this.vehicle) return;
    const vp = this.vehicle.mesh.position;
    this.pos.set(vp.x + 2.5, 0, vp.z);
    this.inVehicle = false;
    this.vehicle   = null;
    this.mesh.visible = true;
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
  }

  get worldPos() {
    return this.inVehicle ? this.vehicle.mesh.position : this.mesh.position;
  }

  dispose() { this.scene.remove(this.mesh); }
}
