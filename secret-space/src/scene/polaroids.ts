import * as THREE from 'three';
import type { Photo } from '../cards';
import { TREE_HEIGHT, foliageRadius } from './tree';
import { photoUrl } from '../crypto';

const W = 0.78, H = 0.92; // world size of one polaroid

/** Draw a polaroid (white frame, photo, handwritten caption) into a texture. */
async function polaroidTexture(photo: Photo, base: string): Promise<THREE.CanvasTexture> {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 604;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fffaf2';
  ctx.fillRect(0, 0, c.width, c.height);
  const pad = 32, side = c.width - pad * 2;
  ctx.fillStyle = '#d9c5bd';
  ctx.fillRect(pad, pad, side, side);
  try {
    const img = await loadImage(await photoUrl(base + photo.src));
    // cover-fit the photo into the square
    const s = Math.max(side / img.width, side / img.height);
    const w = img.width * s, h = img.height * s;
    ctx.save();
    ctx.beginPath(); ctx.rect(pad, pad, side, side); ctx.clip();
    ctx.drawImage(img, pad + (side - w) / 2, pad + (side - h) / 2, w, h);
    ctx.restore();
  } catch {
    // leave the grey square: the photo path is wrong or not yet added
  }
  ctx.fillStyle = '#46222b';
  ctx.font = '48px "La Belle Aurore", "Segoe Script", cursive';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(photo.caption, c.width / 2, pad + side + (c.height - pad - side) / 2, side);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('image failed: ' + src));
    img.src = src;
  });
}

export interface Hanging { group: THREE.Group; index: number }

/**
 * Hang the photos around the tree: each is a card on a short string that always faces the viewer,
 * so every photo stays readable while the tree turns.
 */
export async function hangPolaroids(photos: Photo[], base: string): Promise<{ group: THREE.Group; cards: THREE.Mesh[]; update: (t: number, camera: THREE.Camera) => void }> {
  const group = new THREE.Group();
  const cards: THREE.Mesh[] = [];
  const textures = await Promise.all(photos.map(p => polaroidTexture(p, base)));
  const n = photos.length;
  const pivots: { pivot: THREE.Group; phase: number }[] = [];

  photos.forEach((_, i) => {
    const h = n > 1 ? 0.14 + (0.62 * i) / (n - 1) : 0.4;
    const a = i * 2.4 + 0.9; // golden-ish spread around the trunk
    const r = foliageRadius(h) * 1.2 + 0.3;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(a) * r, h * TREE_HEIGHT + 0.25, Math.sin(a) * r);

    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 4), new THREE.MeshBasicMaterial({ color: 0xf6d9b4 }));
    string.position.y = -0.11;
    pivot.add(string);

    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.03), new THREE.MeshStandardMaterial({ color: 0xc9924f, roughness: 0.6 }));
    clip.position.set(0, -0.24, 0.02);
    pivot.add(clip);

    const mat = new THREE.MeshStandardMaterial({ map: textures[i], roughness: 0.85, side: THREE.DoubleSide });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
    card.position.set(0, -0.24 - H / 2, 0);
    card.rotation.z = (i % 2 ? 1 : -1) * 0.05;
    card.castShadow = true;
    card.userData.index = i;
    pivot.add(card);
    cards.push(card);
    pivots.push({ pivot, phase: Math.random() * Math.PI * 2 });
    group.add(pivot);
  });

  // every card faces the camera (like a photo pinned to the front), and swings a little on its string
  const update = (t: number, camera: THREE.Camera) => {
    for (const { pivot, phase } of pivots) {
      pivot.quaternion.copy(camera.quaternion);
      pivot.rotateZ(Math.sin(t * 1.1 + phase) * 0.05);
    }
  };
  return { group, cards, update };
}
