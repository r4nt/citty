import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type ModelKey =
  | 'building-garage'
  | 'building-small-a'
  | 'building-small-b'
  | 'building-small-c'
  | 'building-small-d'
  | 'grass'
  | 'grass-trees'
  | 'grass-trees-tall'
  | 'pavement'
  | 'pavement-fountain'
  | 'road-corner'
  | 'road-intersection'
  | 'road-split'
  | 'road-straight'
  | 'road-straight-lightposts'
  | 'coin'
  | 'cloud';

const MODEL_PATHS: Record<ModelKey, string> = {
  'building-garage': 'assets/kenney/models/building-garage.glb',
  'building-small-a': 'assets/kenney/models/building-small-a.glb',
  'building-small-b': 'assets/kenney/models/building-small-b.glb',
  'building-small-c': 'assets/kenney/models/building-small-c.glb',
  'building-small-d': 'assets/kenney/models/building-small-d.glb',
  grass: 'assets/kenney/models/grass.glb',
  'grass-trees': 'assets/kenney/models/grass-trees.glb',
  'grass-trees-tall': 'assets/kenney/models/grass-trees-tall.glb',
  pavement: 'assets/kenney/models/pavement.glb',
  'pavement-fountain': 'assets/kenney/models/pavement-fountain.glb',
  'road-corner': 'assets/kenney/models/road-corner.glb',
  'road-intersection': 'assets/kenney/models/road-intersection.glb',
  'road-split': 'assets/kenney/models/road-split.glb',
  'road-straight': 'assets/kenney/models/road-straight.glb',
  'road-straight-lightposts': 'assets/kenney/models/road-straight-lightposts.glb',
  coin: 'assets/kenney/platformer/coin.glb',
  cloud: 'assets/kenney/platformer/cloud.glb',
};

export class AssetLibrary {
  private readonly templates = new Map<ModelKey, THREE.Group>();

  async loadAll(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    const loader = new GLTFLoader();
    const entries = Object.entries(MODEL_PATHS) as [ModelKey, string][];
    const total = entries.length;
    let loaded = 0;

    const base = import.meta.env.BASE_URL;

    await Promise.all(
      entries.map(async ([key, relativePath]) => {
        const url = `${base}${relativePath}`;
        const gltf = await loader.loadAsync(url);
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const materials = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];
            for (const mat of materials) {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.roughness = Math.max(mat.roughness, 0.72);
                mat.metalness = Math.min(mat.metalness, 0.1);
                if (mat.map) {
                  mat.map.colorSpace = THREE.SRGBColorSpace;
                }
              }
            }
          }
        });
        this.templates.set(key, gltf.scene);
        loaded += 1;
        onProgress?.(loaded, total);
      }),
    );
  }

  clone(key: ModelKey): THREE.Group {
    const template = this.templates.get(key);
    if (!template) {
      throw new Error(`Model not loaded: ${key}`);
    }
    return template.clone(true);
  }
}
