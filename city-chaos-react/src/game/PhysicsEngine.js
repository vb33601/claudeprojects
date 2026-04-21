export class PhysicsEngine {
  constructor() { this.boxes = []; }

  addBox(cx, cz, hw, hd) {
    this.boxes.push({ x0: cx - hw, x1: cx + hw, z0: cz - hd, z1: cz + hd });
  }

  resolve(pos, hw, hd) {
    const ITER = 3;
    for (let it = 0; it < ITER; it++) {
      for (const b of this.boxes) {
        const ex0 = pos.x - hw, ex1 = pos.x + hw;
        const ez0 = pos.z - hd, ez1 = pos.z + hd;
        if (ex1 > b.x0 && ex0 < b.x1 && ez1 > b.z0 && ez0 < b.z1) {
          const ox = Math.min(ex1 - b.x0, b.x1 - ex0);
          const oz = Math.min(ez1 - b.z0, b.z1 - ez0);
          if (ox < oz) pos.x += (ex0 + hw < (b.x0 + b.x1) / 2) ? -ox : ox;
          else         pos.z += (ez0 + hd < (b.z0 + b.z1) / 2) ? -oz : oz;
        }
      }
    }
  }

  clamp(pos, r = 315) {
    pos.x = Math.max(-r, Math.min(r, pos.x));
    pos.z = Math.max(-r, Math.min(r, pos.z));
  }
}
