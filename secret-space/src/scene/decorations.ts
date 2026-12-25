import * as THREE from 'three';
import { TREE_HEIGHT, foliageRadius, glowTexture } from './tree';

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** String lights, baubles and a spiral of additive sparkles. Returns the group and a per-frame updater. */
export function buildDecorations(): { group: THREE.Group; update: (t: number) => void } {
  const group = new THREE.Group();

  // string lights: emissive spheres along a spiral
  const LIGHTS = 140;
  const bulbGeo = new THREE.SphereGeometry(0.045, 10, 8);
  const bulbs = new THREE.InstancedMesh(bulbGeo, new THREE.MeshStandardMaterial({ emissive: 0xffffff, emissiveIntensity: 1.1, color: 0x222222, roughness: 0.4 }), LIGHTS);
  const palette = [new THREE.Color(0xffd27a), new THREE.Color(0xff6f9c), new THREE.Color(0xfff2d0), new THREE.Color(0x7ad7ff)];
  const m = new THREE.Matrix4();
  for (let i = 0; i < LIGHTS; i++) {
    const h = 0.04 + (i / LIGHTS) * 0.9, a = h * Math.PI * 2 * 6.5, r = foliageRadius(h) * 1.04;
    m.makeTranslation(Math.cos(a) * r, h * TREE_HEIGHT + rnd(-0.03, 0.03), Math.sin(a) * r);
    bulbs.setMatrixAt(i, m);
    bulbs.setColorAt(i, palette[i % palette.length]);
  }
  group.add(bulbs);

  // baubles
  const BAUBLES = 42;
  const baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 18, 14), new THREE.MeshStandardMaterial({ roughness: 0.2, metalness: 0.7 }), BAUBLES);
  const bcol = [new THREE.Color(0xc8203c), new THREE.Color(0xe8b04a), new THREE.Color(0xf4f0e6), new THREE.Color(0xb43a6a)];
  for (let i = 0; i < BAUBLES; i++) {
    const h = rnd(0.05, 0.92), a = Math.random() * Math.PI * 2, r = foliageRadius(h) * 1.0;
    m.makeTranslation(Math.cos(a) * r, h * TREE_HEIGHT, Math.sin(a) * r);
    baubles.setMatrixAt(i, m);
    baubles.setColorAt(i, bcol[i % bcol.length]);
  }
  baubles.castShadow = true;
  group.add(baubles);

  // sparkle garland: additive points wound round the tree, twinkling in the shader
  const N = 9000;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N), size = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const h = 1 - Math.pow(Math.random(), 0.7);
    const a = h * Math.PI * 2 * 6.5 + rnd(-0.25, 0.25), r = foliageRadius(h) * 1.07 + rnd(-0.03, 0.08);
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = h * TREE_HEIGHT + rnd(-0.06, 0.06);
    pos[i * 3 + 2] = Math.sin(a) * r;
    seed[i] = Math.random();
    size[i] = rnd(0.5, 1.6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, map: { value: glowTexture() }, scale: { value: 1 }, reveal: { value: 0 } },
    vertexShader: `
      attribute float seed; attribute float size;
      uniform float t, scale, reveal; varying float v;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        float tw = .35 + .65 * pow(.5 + .5 * sin(t * (1.5 + seed * 4.) + seed * 80.), 3.);
        v = tw * smoothstep(0., 1., reveal * 1.4 - seed * .4);
        gl_PointSize = size * scale * 9. * tw / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform sampler2D map; varying float v;
      void main(){ vec4 c = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vec3(1., .9, .78) * v, 1.) * c.a; }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const sparkles = new THREE.Points(geo, mat);
  group.add(sparkles);

  const update = (t: number) => {
    mat.uniforms.t.value = t;
    mat.uniforms.scale.value = Math.min(window.devicePixelRatio, 2) * (window.innerHeight / 800);
  };
  group.userData.setReveal = (k: number) => { mat.uniforms.reveal.value = k; };
  return { group, update };
}

/** Falling snow in a box around the tree. */
export function buildSnow(count = 1800): { points: THREE.Points; update: (dt: number) => void } {
  const pos = new Float32Array(count * 3), vel = new Float32Array(count);
  const box = { x: 14, y: 9, z: 10 };
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rnd(-box.x / 2, box.x / 2);
    pos[i * 3 + 1] = rnd(-1, box.y);
    pos[i * 3 + 2] = rnd(-box.z / 2, box.z / 2);
    vel[i] = rnd(0.25, 0.7);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ size: 0.07, map: glowTexture(), transparent: true, opacity: 0.8, depthWrite: false, color: 0xffffff, sizeAttenuation: true });
  const points = new THREE.Points(geo, mat);
  let t = 0;
  const update = (dt: number) => {
    t += dt;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) - vel[i] * dt;
      if (y < -1) y = box.y;
      a.setY(i, y);
      a.setX(i, a.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.08);
    }
    a.needsUpdate = true;
  };
  return { points, update };
}

/** Soft snowy ground under the tree. */
export function buildGround(): THREE.Mesh {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(3.4, 48),
    new THREE.MeshStandardMaterial({ color: 0xb9a4b8, roughness: 1, transparent: true, opacity: 0.45 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.22;
  ground.receiveShadow = true;
  return ground;
}
