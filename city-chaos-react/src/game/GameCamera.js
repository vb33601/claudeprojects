import * as THREE from 'three';

const FOOT_DIST    = 10;
const FOOT_HEIGHT  = 6;
const CAR_DIST     = 18;
const CAR_HEIGHT   = 9;
const LERP_SPEED   = 5;
const MOUSE_SENS   = 0.0025;

export class GameCamera {
  constructor(camera) {
    this.camera = camera;
    this.yaw    = 0;     // horizontal look (radians, mouse-controlled)
    this.pitch  = -0.28; // vertical look (clamped)
    this._target = new THREE.Vector3();
    this._pos    = new THREE.Vector3();
  }

  applyMouseDelta(dx, dy) {
    this.yaw   -= dx * MOUSE_SENS;
    this.pitch -= dy * MOUSE_SENS;
    this.pitch  = Math.max(-0.55, Math.min(0.12, this.pitch));
  }

  update(player, dt) {
    const inCar  = player.inVehicle;
    const anchor = player.worldPos;

    // Effective camera yaw: mouse offset applied on top of vehicle heading
    const baseYaw = inCar ? player.vehicle.angle : 0;
    const yaw     = inCar ? baseYaw + this.yaw : this.yaw;

    const dist   = inCar ? CAR_DIST   : FOOT_DIST;
    const height = inCar ? CAR_HEIGHT  : FOOT_HEIGHT;

    // Desired camera position: behind + above the anchor
    const desiredX = anchor.x - Math.sin(yaw) * dist;
    const desiredZ = anchor.z - Math.cos(yaw) * dist;
    const desiredY = anchor.y + height + Math.sin(-this.pitch) * dist * 0.5;

    this._pos.set(desiredX, desiredY, desiredZ);

    // Lerp smoothly
    const alpha = 1 - Math.exp(-LERP_SPEED * dt);
    this.camera.position.lerp(this._pos, alpha);

    // Look at point slightly above character/vehicle
    this._target.set(anchor.x, anchor.y + (inCar ? 2.5 : 1.2), anchor.z);
    this.camera.lookAt(this._target);
  }

  /** Hard-snap (used on vehicle enter/exit) */
  snap(player) {
    const anchor = player.worldPos;
    const inCar  = player.inVehicle;
    const yaw    = inCar ? (player.vehicle.angle + this.yaw) : this.yaw;
    const dist   = inCar ? CAR_DIST   : FOOT_DIST;
    const height = inCar ? CAR_HEIGHT  : FOOT_HEIGHT;
    this.camera.position.set(
      anchor.x - Math.sin(yaw) * dist,
      anchor.y + height,
      anchor.z - Math.cos(yaw) * dist,
    );
    this._target.set(anchor.x, anchor.y + 1.5, anchor.z);
    this.camera.lookAt(this._target);
  }
}
