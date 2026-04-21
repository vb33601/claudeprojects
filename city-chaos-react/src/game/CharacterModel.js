import * as THREE from 'three';

export const CharacterModel = {
  create(bodyColor = 0x2244aa, pantColor = 0x223366, skinColor = 0xffcc99) {
    const g = new THREE.Group();
    const s = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0 });

    g.head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), s(skinColor));
    g.head.position.y = 1.65; g.head.castShadow = true; g.add(g.head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 6), s(0x222211));
    hair.position.y = 1.75; hair.scale.y = 0.55; g.head.add(hair);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.26), s(bodyColor));
    torso.position.y = 1.18; torso.castShadow = true; g.add(torso);
    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.24), s(0x111111));
    waist.position.y = 0.88; g.add(waist);

    g.legL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.2), s(pantColor));
    g.legL.position.set(-0.12, 0.52, 0); g.add(g.legL);
    g.legR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.2), s(pantColor));
    g.legR.position.set(0.12, 0.52, 0); g.add(g.legR);

    [-0.12, 0.12].forEach(x => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.24), s(0x111111));
      shoe.position.set(x, 0.24, 0.02); g.add(shoe);
    });

    g.armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.16), s(bodyColor));
    g.armL.position.set(-0.32, 1.1, 0); g.add(g.armL);
    g.armR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.16), s(bodyColor));
    g.armR.position.set(0.32, 1.1, 0); g.add(g.armR);

    [-0.22, 0.22].forEach(x => {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.06), s(skinColor));
      ear.position.set(x, 1.65, 0); g.add(ear);
    });

    g.walkT = 0; g.castShadow = true;
    return g;
  },

  animate(mesh, moving, speed, dt) {
    mesh.walkT = (mesh.walkT || 0) + (moving ? dt * speed * 2.5 : 0);
    const sw = moving ? Math.sin(mesh.walkT) * 0.55 : 0;
    if (mesh.legL) mesh.legL.rotation.x = sw;
    if (mesh.legR) mesh.legR.rotation.x = -sw;
    if (mesh.armL) mesh.armL.rotation.x = -sw * 0.7;
    if (mesh.armR) mesh.armR.rotation.x = sw * 0.7;
    const bob = moving ? Math.abs(Math.sin(mesh.walkT)) * 0.04 : 0;
    if (mesh.head) mesh.head.position.y = 1.65 + bob;
  },
};
