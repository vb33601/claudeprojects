import * as THREE from 'three';
import { CFG } from './config.js';

const TYPES = [
  { id: 'money',  color: 0xffd700, emissive: 0xaa8800, value: 250,  size: 0.7, label: '$' },
  { id: 'health', color: 0xff3333, emissive: 0x880000, value: 30,   size: 0.7, label: '+' },
  { id: 'star',   color: 0x00ccff, emissive: 0x006688, value: 500,  size: 0.65, label: '*' },
];

export class Collectible {
  constructor(scene, type, x, z) {
    this.scene   = scene;
    this.def     = type;
    this.pos     = new THREE.Vector3(x, 0, z);
    this.alive   = true;

    const geo  = new THREE.OctahedronGeometry(type.size, 0);
    const mat  = new THREE.MeshStandardMaterial({
      color:    type.color,
      emissive: new THREE.Color(type.emissive),
      emissiveIntensity: 1.2,
      roughness: 0.1,
      metalness: 0.6,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(x, type.size * 1.4, z);
    this.mesh.castShadow = true;
    scene.add(this.mesh);

    // Point light for glow
    this.light = new THREE.PointLight(type.color, 0.9, 6);
    this.light.position.copy(this.mesh.position);
    scene.add(this.light);

    this._t = Math.random() * Math.PI * 2;
  }

  static spawnRandom(scene, count = 30) {
    const items = [];
    const R = CFG.HALF - 12;
    for (let i = 0; i < count; i++) {
      const t  = TYPES[Math.floor(Math.random() * TYPES.length)];
      const x  = (Math.random() * 2 - 1) * R;
      const z  = (Math.random() * 2 - 1) * R;
      items.push(new Collectible(scene, t, x, z));
    }
    return items;
  }

  update(dt) {
    if (!this.alive) return;
    this._t += dt * 1.8;
    const base = this.def.size * 1.4;
    this.mesh.position.y = base + Math.sin(this._t) * 0.18;
    this.mesh.rotation.y = this._t * 0.9;
    this.light.position.y = this.mesh.position.y;
    // Pulse emissive
    this.mesh.material.emissiveIntensity = 0.9 + Math.sin(this._t * 2) * 0.3;
  }

  /** returns type id + value if collected, else null */
  checkCollect(playerPos, radius = 2.2) {
    if (!this.alive) return null;
    const dx = this.pos.x - playerPos.x;
    const dz = this.pos.z - playerPos.z;
    if (dx * dx + dz * dz < radius * radius) {
      this.collect();
      return { id: this.def.id, value: this.def.value };
    }
    return null;
  }

  collect() {
    this.alive = false;
    this.scene.remove(this.mesh);
    this.scene.remove(this.light);
  }

  dispose() {
    if (this.alive) this.collect();
  }
}
