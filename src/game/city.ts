import * as THREE from 'three';
import { AssetLibrary, ModelKey } from './assets';

export const TILE_SIZE = 4;
export const GROUND_Y = 0.22;

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CoinEntity {
  mesh: THREE.Group;
  position: THREE.Vector3;
  baseY: number;
  collected: boolean;
  phase: number;
}

export interface CloudEntity {
  mesh: THREE.Group;
  speed: number;
  baseY: number;
}

export interface BuiltCity {
  group: THREE.Group;
  colliders: BoxCollider[];
  coins: CoinEntity[];
  clouds: CloudEntity[];
  spawnPoint: THREE.Vector3;
  worldHalfSize: number;
}

/**
 * 11x11 modular Citty neighborhood:
 *   R = road, L = road with streetlamps
 *   A/B/C/D = small buildings, G = garage
 *   P = pavement plaza, F = central fountain plaza
 *   g = open grass, t = grass with trees, T = tall trees
 */
const CITY_MAP: readonly string[] = [
  'TtgBtgCtgAt',
  'tRLLLRLLLRt',
  'gLAtPPLBtLg',
  'ALPPPFPPPLB',
  'gLGtPPLDtLg',
  'tRLLLRLLLRt',
  'gLCPtGtgDLg',
  'CLgttPPtGLD',
  'gLBtPFPtALg',
  'tRLLLRLLLRt',
  'tTtgAtBtgTt',
];

function isRoadCell(row: number, col: number): boolean {
  if (row < 0 || row >= CITY_MAP.length) return false;
  const line = CITY_MAP[row];
  if (col < 0 || col >= line.length) return false;
  const ch = line[col];
  return ch === 'R' || ch === 'L';
}

function resolveRoadTile(
  row: number,
  col: number,
  preferLightposts: boolean,
): { model: ModelKey; rotY: number } {
  const n = isRoadCell(row - 1, col); // -Z
  const s = isRoadCell(row + 1, col); // +Z
  const e = isRoadCell(row, col + 1); // +X
  const w = isRoadCell(row, col - 1); // -X
  const count = Number(n) + Number(s) + Number(e) + Number(w);

  if (count >= 4) {
    return { model: 'road-intersection', rotY: 0 };
  }
  if (count === 3) {
    // Base road-split is closed on -Z (North)
    if (!n) return { model: 'road-split', rotY: 0 };
    if (!w) return { model: 'road-split', rotY: Math.PI / 2 };
    if (!s) return { model: 'road-split', rotY: Math.PI };
    return { model: 'road-split', rotY: -Math.PI / 2 };
  }
  if (count === 2) {
    const straightModel: ModelKey = preferLightposts
      ? 'road-straight-lightposts'
      : 'road-straight';
    if (n && s) return { model: straightModel, rotY: 0 };
    if (e && w) return { model: straightModel, rotY: Math.PI / 2 };
    // Base road-corner connects -X (West) and +Z (South)
    if (w && s) return { model: 'road-corner', rotY: 0 };
    if (s && e) return { model: 'road-corner', rotY: Math.PI / 2 };
    if (e && n) return { model: 'road-corner', rotY: Math.PI };
    return { model: 'road-corner', rotY: -Math.PI / 2 };
  }
  // Single or isolated road segment
  const straightModel: ModelKey = preferLightposts
    ? 'road-straight-lightposts'
    : 'road-straight';
  if (e || w) return { model: straightModel, rotY: Math.PI / 2 };
  return { model: straightModel, rotY: 0 };
}

function faceNearestRoad(row: number, col: number): number {
  if (isRoadCell(row + 1, col)) return 0; // face +Z
  if (isRoadCell(row - 1, col)) return Math.PI; // face -Z
  if (isRoadCell(row, col + 1)) return Math.PI / 2; // face +X
  if (isRoadCell(row, col - 1)) return -Math.PI / 2; // face -X
  return ((row * 3 + col * 5) % 4) * (Math.PI / 2);
}

const BUILDING_CHARS: Record<string, ModelKey> = {
  A: 'building-small-a',
  B: 'building-small-b',
  C: 'building-small-c',
  D: 'building-small-d',
  G: 'building-garage',
};

const COIN_CELLS: readonly [number, number][] = [
  [1, 1],
  [1, 5],
  [1, 9],
  [3, 3],
  [3, 7],
  [5, 2],
  [5, 8],
  [7, 5],
  [8, 3],
  [8, 7],
  [9, 1],
  [9, 9],
];

export function buildCity(assets: AssetLibrary): BuiltCity {
  const group = new THREE.Group();
  const colliders: BoxCollider[] = [];
  const coins: CoinEntity[] = [];
  const clouds: CloudEntity[] = [];

  const rows = CITY_MAP.length;
  const cols = CITY_MAP[0].length;
  const halfRows = (rows - 1) / 2;
  const halfCols = (cols - 1) / 2;

  const cellToWorld = (row: number, col: number): [number, number] => [
    (col - halfCols) * TILE_SIZE,
    (row - halfRows) * TILE_SIZE,
  ];

  // Outer lush meadow base beyond city edge
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 180),
    new THREE.MeshStandardMaterial({ color: 0x7ec868, roughness: 0.95 }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = -0.02;
  meadow.receiveShadow = true;
  group.add(meadow);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const ch = CITY_MAP[row][col];
      const [wx, wz] = cellToWorld(row, col);

      let modelKey: ModelKey = 'grass';
      let rotY = 0;
      let solidPadding = -1;

      if (ch === 'R' || ch === 'L') {
        const resolved = resolveRoadTile(row, col, ch === 'L');
        modelKey = resolved.model;
        rotY = resolved.rotY;
      } else if (ch in BUILDING_CHARS) {
        modelKey = BUILDING_CHARS[ch];
        rotY = faceNearestRoad(row, col);
        solidPadding = TILE_SIZE * 0.44;
      } else if (ch === 'P') {
        modelKey = 'pavement';
      } else if (ch === 'F') {
        modelKey = 'pavement-fountain';
        solidPadding = TILE_SIZE * 0.28;
      } else if (ch === 't') {
        modelKey = 'grass-trees';
        rotY = ((row + col) % 4) * (Math.PI / 2);
      } else if (ch === 'T') {
        modelKey = 'grass-trees-tall';
        rotY = ((row * 2 + col) % 4) * (Math.PI / 2);
      } else {
        modelKey = 'grass';
      }

      const tile = assets.clone(modelKey);
      tile.scale.setScalar(TILE_SIZE);
      tile.position.set(wx, 0, wz);
      tile.rotation.y = rotY;
      group.add(tile);

      if (solidPadding > 0) {
        colliders.push({
          minX: wx - solidPadding,
          maxX: wx + solidPadding,
          minZ: wz - solidPadding,
          maxZ: wz + solidPadding,
        });
      }
    }
  }

  // Spinning Kenney coins to collect around Citty
  COIN_CELLS.forEach(([row, col], index) => {
    const [wx, wz] = cellToWorld(row, col);
    const coinMesh = assets.clone('coin');
    coinMesh.scale.setScalar(2.1);
    const baseY = GROUND_Y + 0.65;
    coinMesh.position.set(wx, baseY, wz);
    group.add(coinMesh);

    coins.push({
      mesh: coinMesh,
      position: new THREE.Vector3(wx, baseY, wz),
      baseY,
      collected: false,
      phase: index * 0.65,
    });
  });

  // Fluffy Kenney clouds drifting overhead
  const cloudConfigs: [number, number, number, number, number][] = [
    [-16, 15, -14, 3.6, 0.55],
    [4, 17, -18, 4.2, 0.42],
    [18, 14.5, -4, 3.2, 0.65],
    [-12, 16, 12, 3.8, 0.48],
    [10, 18, 16, 4.5, 0.36],
  ];
  for (const [cx, cy, cz, scale, speed] of cloudConfigs) {
    const cloudMesh = assets.clone('cloud');
    cloudMesh.scale.set(scale * 1.4, scale * 0.75, scale);
    cloudMesh.position.set(cx, cy, cz);
    cloudMesh.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    group.add(cloudMesh);
    clouds.push({ mesh: cloudMesh, speed, baseY: cy });
  }

  // Spawn kitty on the central road intersection facing North toward the main plaza
  const [spawnX, spawnZ] = cellToWorld(5, 5);
  const spawnPoint = new THREE.Vector3(spawnX, GROUND_Y, spawnZ);

  return {
    group,
    colliders,
    coins,
    clouds,
    spawnPoint,
    worldHalfSize: (Math.max(rows, cols) * TILE_SIZE) / 2 - 0.5,
  };
}
