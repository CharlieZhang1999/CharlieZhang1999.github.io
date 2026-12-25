import * as THREE from 'three';

/** Height of the tree from trunk base to the top of the foliage, in world units. */
export const TREE_HEIGHT = 4.2;
export const TREE_BASE_RADIUS = 1.55;

/** Radius of the foliage cone at a height fraction 0..1 (0 = base). */
export function foliageRadius(h: number): number {
  return TREE_BASE_RADIUS * Math.pow(1 - h, 0.95);
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** A solid fir: stacked, ragged cone tiers plus a fringe of branch tips, trunk and a glowing star. */
export function buildTree(): THREE.Group {
  const tree = new THREE.Group();

  const needle = new THREE.MeshStandardMaterial({ color: 0x1e7a46, roughness: 0.9, metalness: 0, flatShading: true });
  const needleDark = new THREE.MeshStandardMaterial({ color: 0x155c35, roughness: 0.95, flatShading: true });

  // tiers
  const TIERS = 7;
  for (let i = 0; i < TIERS; i++) {
    const h0 = i / TIERS, h1 = (i + 1) / TIERS;
    const r = foliageRadius(h0) * 1.08;
    const height = (h1 - h0) * TREE_HEIGHT * 1.55;
    const geo = new THREE.ConeGeometry(r, height, 28, 3, true);
    // ragged lower edge and a little droop
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < pos.count; v++) {
      const y = pos.getY(v);
      const t = (y + height / 2) / height; // 0 at rim, 1 at tip
      const k = 1 + (1 - t) * rnd(-0.1, 0.14);
      pos.setX(v, pos.getX(v) * k);
      pos.setZ(v, pos.getZ(v) * k);
      pos.setY(v, y - (1 - t) * (1 - t) * height * 0.18 + rnd(-0.02, 0.02));
    }
    geo.computeVertexNormals();
    const cone = new THREE.Mesh(geo, i % 2 ? needleDark : needle);
    cone.position.y = h0 * TREE_HEIGHT + height / 2 - height * 0.12;
    cone.castShadow = cone.receiveShadow = true;
    tree.add(cone);
  }

  // branch tips around every tier's rim give the silhouette its fir fringe
  const tipGeo = new THREE.ConeGeometry(0.09, 0.42, 5, 1);
  tipGeo.translate(0, 0.21, 0);
  tipGeo.rotateX(Math.PI / 2);
  const tips = new THREE.InstancedMesh(tipGeo, needle, 620);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const look = new THREE.Object3D();
  for (let i = 0; i < tips.count; i++) {
    const tier = i % TIERS, h = tier / TIERS + rnd(0, 0.03);
    const a = Math.random() * Math.PI * 2, r = foliageRadius(h) * 1.02;
    p.set(Math.cos(a) * r, h * TREE_HEIGHT + rnd(-0.05, 0.15), Math.sin(a) * r);
    look.position.copy(p);
    look.lookAt(Math.cos(a) * (r + 1), p.y - 0.55, Math.sin(a) * (r + 1));
    q.copy(look.quaternion);
    const k = rnd(0.8, 1.4);
    s.set(k, k, k * rnd(0.9, 1.5));
    tips.setMatrixAt(i, m.compose(p, q, s));
  }
  tips.castShadow = true;
  tree.add(tips);

  // trunk
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.9, 10),
    new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 1 }),
  );
  trunk.position.y = 0.2;
  tree.add(trunk);

  // star
  const star = buildStar();
  star.position.y = TREE_HEIGHT + 0.22;
  tree.add(star);

  tree.userData.star = star;
  return tree;
}

function buildStar(): THREE.Group {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.13 : 0.32, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? shape.lineTo(x, y) : shape.moveTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffc24a, emissiveIntensity: 1.4, roughness: 0.3, metalness: 0.6 });
  const mesh = new THREE.Mesh(geo, mat);
  g.add(mesh);
  const light = new THREE.PointLight(0xffd9a0, 4, 6, 1.5);
  g.add(light);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe9b0, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(1.5);
  g.add(glow);
  return g;
}

let glowTex: THREE.Texture | null = null;
export function glowTexture(): THREE.Texture {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const grd = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}
