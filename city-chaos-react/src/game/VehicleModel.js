import * as THREE from 'three';

export const VehicleModel = {
  _m(c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.65 }); },
  _lam(c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.88, metalness: 0 }); },
  _bas(c) { return new THREE.MeshBasicMaterial({ color: c }); },
  _glass(c = 0x77aacc) {
    return new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.38, roughness: 0.03, metalness: 0.15 });
  },

  _box(g, w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; g.add(m); return m;
  },

  _wheel(g, x, y, z, r = 0.38) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.38, 14), this._lam(0x111111));
    tire.rotation.z = Math.PI / 2; tire.position.set(x, y, z); tire.castShadow = true; g.add(tire);
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.52, r * 0.52, 0.39, 10),
      new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.3, metalness: 0.8 })
    );
    rim.rotation.z = Math.PI / 2; rim.position.set(x, y, z); g.add(rim);
    return tire;
  },

  create(type = 'sedan', color = 0x2244cc, isPolice = false) {
    const g = new THREE.Group(); g.wheels = []; g.type = type;
    const bMat = this._m(isPolice ? 0xdddddd : color);
    if (type === 'sedan')       this._sedan(g, bMat, isPolice);
    else if (type === 'suv')    this._suv(g, bMat, isPolice);
    else if (type === 'sports') this._sports(g, bMat);
    else if (type === 'truck')  this._truck(g, bMat);
    return g;
  },

  _sedan(g, bMat, pol) {
    this._box(g, 2.2, 0.68, 4.6, bMat, 0, 0.52, 0);
    this._box(g, 2.0, 0.72, 2.5, bMat, -0.05, 0.96, -0.2);
    this._box(g, 1.88, 0.58, 0.12, this._glass(), 0, 0.92, 0.96);
    this._box(g, 1.88, 0.52, 0.12, this._glass(), 0, 0.9, -1.36);
    this._box(g, 2.1, 0.28, 0.5, this._lam(0x222222), 0, 0.3, 2.6);
    this._box(g, 2.1, 0.28, 0.5, this._lam(0x222222), 0, 0.3, -2.6);
    this._box(g, 0.4, 0.22, 0.1, this._bas(0xffffee), -0.65, 0.66, 2.35);
    this._box(g, 0.4, 0.22, 0.1, this._bas(0xffffee),  0.65, 0.66, 2.35);
    this._box(g, 0.4, 0.18, 0.1, this._bas(0xff2222), -0.65, 0.62, -2.35);
    this._box(g, 0.4, 0.18, 0.1, this._bas(0xff2222),  0.65, 0.62, -2.35);
    [[-1.12, 0.37, 1.4], [1.12, 0.37, 1.4], [-1.12, 0.37, -1.4], [1.12, 0.37, -1.4]]
      .forEach(([x, y, z]) => g.wheels.push(this._wheel(g, x, y, z)));
    if (pol) this._policeDetails(g);
  },

  _suv(g, bMat, pol) {
    this._box(g, 2.4, 0.85, 5.0, bMat, 0, 0.62, 0);
    this._box(g, 2.2, 0.88, 3.2, bMat, 0, 1.12, -0.1);
    this._box(g, 2.1, 0.7, 0.12, this._glass(), 0, 1.1, 1.14);
    this._box(g, 2.1, 0.6, 0.12, this._glass(), 0, 1.08, -1.52);
    this._box(g, 2.3, 0.3, 0.55, this._lam(0x222222), 0, 0.35, 2.7);
    this._box(g, 2.3, 0.3, 0.55, this._lam(0x222222), 0, 0.35, -2.7);
    this._box(g, 0.48, 0.24, 0.12, this._bas(0xffffee), -0.72, 0.82, 2.58);
    this._box(g, 0.48, 0.24, 0.12, this._bas(0xffffee),  0.72, 0.82, 2.58);
    this._box(g, 0.48, 0.2, 0.12, this._bas(0xff2222), -0.72, 0.8, -2.58);
    this._box(g, 0.48, 0.2, 0.12, this._bas(0xff2222),  0.72, 0.8, -2.58);
    this._box(g, 1.8, 0.1, 2.5, this._lam(0x333333), 0, 1.58, -0.1);
    [[-1.22, 0.44, 1.5], [1.22, 0.44, 1.5], [-1.22, 0.44, -1.5], [1.22, 0.44, -1.5]]
      .forEach(([x, y, z]) => g.wheels.push(this._wheel(g, x, y, z, 0.43)));
    if (pol) this._policeDetails(g, 1.6);
  },

  _sports(g, bMat) {
    this._box(g, 2.1, 0.52, 4.5, bMat, 0, 0.4, 0);
    this._box(g, 1.72, 0.5, 1.9, bMat, 0, 0.74, -0.35);
    this._box(g, 1.6, 0.5, 0.12, this._glass(), 0, 0.72, 0.72);
    this._box(g, 1.6, 0.42, 0.12, this._glass(), 0, 0.7, -1.1);
    this._box(g, 2.0, 0.22, 0.48, this._lam(0x222222), 0, 0.26, 2.5);
    this._box(g, 2.0, 0.22, 0.48, this._lam(0x222222), 0, 0.26, -2.5);
    this._box(g, 2.3, 0.08, 0.58, bMat, 0, 0.96, -2.32);
    [-1.02, 1.02].forEach(x => this._box(g, 0.1, 0.44, 0.1, bMat, x, 0.72, -2.32));
    this._box(g, 0.38, 0.2, 0.1, this._bas(0xffffee), -0.6, 0.5, 2.32);
    this._box(g, 0.38, 0.2, 0.1, this._bas(0xffffee),  0.6, 0.5, 2.32);
    this._box(g, 0.38, 0.16, 0.1, this._bas(0xff2222), -0.6, 0.48, -2.32);
    this._box(g, 0.38, 0.16, 0.1, this._bas(0xff2222),  0.6, 0.48, -2.32);
    [[-1.1, 0.34, 1.4], [1.1, 0.34, 1.4], [-1.1, 0.34, -1.4], [1.1, 0.34, -1.4]]
      .forEach(([x, y, z]) => g.wheels.push(this._wheel(g, x, y, z, 0.34)));
  },

  _truck(g, bMat) {
    this._box(g, 2.5, 0.9, 2.5, bMat, 0, 0.9, -1.2);
    this._box(g, 2.3, 0.8, 1.8, bMat, 0, 1.4, -1.2);
    this._box(g, 2.1, 0.7, 0.12, this._glass(), 0, 1.38, 0.68);
    this._box(g, 2.4, 0.35, 3.2, bMat, 0, 0.65, 1.4);
    this._box(g, 0.15, 0.9, 3.2, this._lam(0x555555), -1.15, 0.75, 1.4);
    this._box(g, 0.15, 0.9, 3.2, this._lam(0x555555),  1.15, 0.75, 1.4);
    this._box(g, 2.4, 0.9, 0.18, this._lam(0x555555), 0, 0.75, 2.88);
    this._box(g, 0.5, 0.26, 0.12, this._bas(0xffffee), -0.7, 0.86, -2.32);
    this._box(g, 0.5, 0.26, 0.12, this._bas(0xffffee),  0.7, 0.86, -2.32);
    this._box(g, 0.5, 0.2, 0.12, this._bas(0xff2222), -0.7, 0.84, 2.96);
    this._box(g, 0.5, 0.2, 0.12, this._bas(0xff2222),  0.7, 0.84, 2.96);
    [[-1.25, 0.45, 1.6], [1.25, 0.45, 1.6], [-1.25, 0.45, -1.6], [1.25, 0.45, -1.6]]
      .forEach(([x, y, z]) => g.wheels.push(this._wheel(g, x, y, z, 0.44)));
  },

  _policeDetails(g, roofY = 1.26) {
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.18, 1.1), this._lam(0x222222));
    barBase.position.set(0, roofY, -0.1); g.add(barBase);
    g.lightL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.48), this._bas(0xff0000));
    g.lightL.position.set(-0.52, roofY + 0.24, -0.1); g.add(g.lightL);
    g.lightR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.48), this._bas(0x0044ff));
    g.lightR.position.set(0.52, roofY + 0.24, -0.1); g.add(g.lightR);
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.2, 4.62), new THREE.MeshBasicMaterial({ color: 0x0000cc }));
    stripe1.position.set(0, 0.52, 0); g.add(stripe1);
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.1, 4.62), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    stripe2.position.set(0, 0.44, 0); g.add(stripe2);
  },
};
