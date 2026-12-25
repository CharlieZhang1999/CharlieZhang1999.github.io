import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildTree, TREE_HEIGHT } from './tree';
import { buildDecorations, buildGround, buildSnow } from './decorations';
import { hangPolaroids } from './polaroids';
import type { Photo } from '../cards';

export interface Stage {
  /** Grow the tree in (0..1) */
  setReveal(k: number): void;
  setSnow(on: boolean): void;
  onPhotoClick(handler: (index: number) => void): void;
  dispose(): void;
}

export async function createStage(canvas: HTMLCanvasElement, photos: Photo[], assetBase: string): Promise<Stage> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 2.6, 9.2);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, TREE_HEIGHT * 0.48, 0);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  controls.autoRotateSpeed = 1.1;
  controls.minDistance = 5;
  controls.maxDistance = 14;
  controls.minPolarAngle = 0.6;
  controls.maxPolarAngle = 1.6;

  // lights
  scene.add(new THREE.AmbientLight(0x6a4a7a, 0.9));
  const key = new THREE.DirectionalLight(0xffe6d0, 2.2);
  key.position.set(4, 7, 6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 1; key.shadow.camera.far = 25;
  key.shadow.camera.left = key.shadow.camera.bottom = -5;
  key.shadow.camera.right = key.shadow.camera.top = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xff9ac0, 1.1);
  rim.position.set(-5, 4, -4);
  scene.add(rim);
  const inner = new THREE.PointLight(0xffc98a, 10, 7, 1.6);
  inner.position.set(0, TREE_HEIGHT * 0.5, 0);
  scene.add(inner);

  // scene content
  const world = new THREE.Group();
  const tree = buildTree();
  const deco = buildDecorations();
  const polaroids = await hangPolaroids(photos, assetBase);
  world.add(tree, deco.group, polaroids.group, buildGround());
  world.visible = false;
  scene.add(world);
  const snow = buildSnow();
  scene.add(snow.points);

  // post: bloom makes the lights, star and sparkles glow
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.45, 0.9);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // layout: on wide screens the tree sits in the left part, the letter on the right
  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    const wide = w >= 820 || (w >= 600 && h <= 520);
    // wide: tree in the left part, letter on the right. Narrow: tree in the upper part, letter below.
    if (wide) camera.setViewOffset(w, h, w * 0.19, 0, w, h); else camera.setViewOffset(w, h, 0, h * 0.09, w, h);
    const dist = wide ? 9.2 * Math.max(1, 1.5 - camera.aspect * 0.55) : 9.2 * Math.max(1.3, 2.45 - camera.aspect * 1.6);
    camera.position.sub(controls.target).setLength(dist).add(controls.target);
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize);

  // picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let handler: ((i: number) => void) | null = null;
  let down: [number, number] | null = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(polaroids.cards, false)[0];
    if (hit && handler) handler(hit.object.userData.index as number);
  });
  canvas.addEventListener('pointermove', e => {
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    canvas.style.cursor = ray.intersectObjects(polaroids.cards, false).length ? 'pointer' : 'grab';
  });

  // loop
  let reveal = 0, target = 0, snowOn = true;
  const clock = new THREE.Clock();
  let raf = 0;
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    reveal += (target - reveal) * Math.min(1, dt * 1.6);
    world.visible = reveal > 0.002;
    const grow = easeOut(Math.max(reveal, 0.001));
    world.scale.set(grow, grow, grow);
    (deco.group.userData.setReveal as (k: number) => void)(reveal);
    deco.update(t);
    polaroids.update(t, camera);
    if (snowOn) snow.update(dt);
    controls.update();
    composer.render();
  };
  frame();

  return {
    setReveal: k => { target = k; },
    setSnow: on => { snowOn = on; snow.points.visible = on; },
    onPhotoClick: h => { handler = h; },
    dispose: () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); renderer.dispose(); },
  };
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
