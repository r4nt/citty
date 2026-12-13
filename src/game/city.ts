import * as THREE from 'three';
import { AssetLibrary, ModelKey } from './assets';

export const TILE_SIZE = 4;
export const GROUND_Y = 0.2;

export interface BoxCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** World Y of the top surface; Infinity for full-height walls/buildings. */
  topY: number;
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
 * 13x13 Retro Fantasy Walled Town ("Citty"):
 *   T = corner castle tower
 *   W = fortified castle wall with battlements
 *   G = walkable castle gatehouse archway
 *   A = stone cottage with gable roof
 *   B = painted 2-story timber townhouse
 *   C = tall inn with hanging pulley crate
 *   K = painted round keep tower
 *   R = cobblestone street
 *   P = market square plaza
 *   M = central town fountain gazebo
 *   ~ = canal water
 *   = = wooden bridge over canal
 *   b = climbable market crates & barrels
 *   g = meadow grass
 *   t = large tree
 *   s = woodland shrub
 */
const CITY_MAP: readonly string[] = [
  'tggtggRggtgst',
  'gTWWWWGWWWWTg',
  'gWBRAPRPRCKWg',
  'gWRRRPPPRRRWg',
  'gWARPPPPPRbWg',
  'gWPPPPMppppWg',
  'RGRRPPPPPRRGR',
  'gWbRRRRRRRCWg',
  'gWAR~~=~~RBWg',
  'gWRR~~=~~RRWg',
  'gWKbPRRRPRAWg',
  'gTWWWWGWWWWTg',
  'tgstggRggtsgt',
];

function cellAt(row: number, col: number): string {
  if (row < 0 || row >= CITY_MAP.length) return 'g';
  const line = CITY_MAP[row];
  if (col < 0 || col >= line.length) return 'g';
  return line[col];
}

function isWalkablePath(row: number, col: number): boolean {
  const ch = cellAt(row, col);
  return ch === 'R' || ch === 'P' || ch === 'p' || ch === 'G' || ch === '=';
}

/**
 * Retro Fantasy Kit doors/windows face -Z in local space.
 * Returns Y rotation so -Z faces the nearest walkable street/plaza.
 */
function faceNearestPath(row: number, col: number): number {
  if (isWalkablePath(row - 1, col)) return 0; // face -Z (North)
  if (isWalkablePath(row + 1, col)) return Math.PI; // face +Z (South)
  if (isWalkablePath(row, col + 1)) return -Math.PI / 2; // face +X (East)
  if (isWalkablePath(row, col - 1)) return Math.PI / 2; // face -X (West)
  return ((row * 3 + col * 5) % 4) * (Math.PI / 2);
}

/** Creates a crisp 32x32 pixel-art grass texture harmonizing with Kenney's Retro Fantasy palette. */
function createRetroGrassTexture(): THREE.CanvasTexture {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const palette = ['#567247', '#5d7b4d', '#648353', '#4e6940', '#6c8b59'];
  // Deterministic retro pixel noise with subtle grass tufts
  let seed = 1337;
  const rand = (): number => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = Math.floor(rand() * palette.length);
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // A few darker pixel grass blades & tiny wildflower specks
  for (let i = 0; i < 28; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    ctx.fillStyle = i % 7 === 0 ? '#d8cf8e' : '#3f5934';
    ctx.fillRect(x, y, 1, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(42, 42);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CoinPlacement {
  row: number;
  col: number;
  extraY?: number;
}

const COIN_PLACEMENTS: readonly CoinPlacement[] = [
  // Market square & fountain
  { row: 5, col: 6, extraY: 0.95 }, // Above the central town fountain!
  { row: 3, col: 5 },
  { row: 3, col: 7 },
  // Climbable crate clusters
  { row: 4, col: 10, extraY: 1.25 },
  { row: 7, col: 2, extraY: 1.25 },
  { row: 10, col: 3, extraY: 1.25 },
  // Streets & corners inside the walls
  { row: 2, col: 3 },
  { row: 2, col: 8 },
  { row: 7, col: 5 },
  { row: 7, col: 8 },
  // Wooden canal bridge
  { row: 8, col: 6, extraY: 0.45 },
  // South quay
  { row: 10, col: 6 },
  // Walkable gatehouses & outer woodland clearings
  { row: 0, col: 6 },
  { row: 6, col: 0 },
  { row: 6, col: 12 },
  { row: 12, col: 6 },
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

  const place = (
    key: ModelKey,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    scale = TILE_SIZE,
  ): THREE.Group => {
    const obj = assets.clone(key);
    obj.scale.setScalar(scale);
    obj.position.set(x, y, z);
    obj.rotation.y = rotY;
    group.add(obj);
    return obj;
  };

  const addBox = (
    cx: number,
    cz: number,
    halfW: number,
    halfD: number,
    topY = Infinity,
  ): void => {
    colliders.push({
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      topY,
    });
  };

  // Outer lush retro pixel-textured meadow
  const grassTex = createRetroGrassTexture();
  const meadow = new THREE.Mesh(
    new THREE.PlaneGeometry(210, 210),
    new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.95,
      metalness: 0,
    }),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.position.y = GROUND_Y - 0.18;
  meadow.receiveShadow = true;
  group.add(meadow);

  const half = TILE_SIZE * 0.5;
  const solidPad = TILE_SIZE * 0.48;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const rawCh = CITY_MAP[row][col];
      const ch = rawCh === 'p' ? 'P' : rawCh;
      const [wx, wz] = cellToWorld(row, col);

      // Lay cobblestone beneath town interior tiles (rows 1..11, cols 1..11) except canal
      const insideTown = row >= 1 && row <= rows - 2 && col >= 1 && col <= cols - 2;
      if ((insideTown && ch !== '~' && ch !== '=') || ch === 'R') {
        const floorKey: ModelKey =
          ch === 'P' || ch === 'M' ? 'floor' : ch === 'R' ? 'floor' : 'floor-flat';
        const floorRot = ((row + col) % 4) * (Math.PI / 2);
        place(floorKey, wx, 0, wz, floorRot);
      }

      if (ch === 'T') {
        // Corner castle watchtower (2.3 stories tall)
        place('tower-base', wx, 0, wz);
        place('tower', wx, TILE_SIZE, wz);
        place('tower-top', wx, TILE_SIZE * 2, wz);
        addBox(wx, wz, solidPad, solidPad);
      } else if (ch === 'W') {
        // Fortified castle perimeter wall + outward battlements
        const isNorth = row === 1;
        const isSouth = row === rows - 2;
        const isWest = col === 1;
        const isEast = col === cols - 2;
        const wallRot = isNorth
          ? 0
          : isSouth
            ? Math.PI
            : isWest
              ? Math.PI / 2
              : -Math.PI / 2;
        place('wall-fortified', wx, 0, wz, wallRot);
        place('battlement', wx, TILE_SIZE, wz, wallRot);
        // Add subtle second battlement on the inner side for a chunky castle parapet
        if (isNorth || isSouth || isWest || isEast) {
          place('battlement', wx, TILE_SIZE, wz, wallRot + Math.PI);
        }
        addBox(wx, wz, solidPad, solidPad);
      } else if (ch === 'G') {
        // Walkable castle gatehouse archway!
        // Open tunnel runs along local Z; rotate 90deg for East/West gates.
        const eastWest = col === 1 || col === cols - 2;
        const gateRot = eastWest ? Math.PI / 2 : 0;
        place('wall-fortified-gate', wx, 0, wz, gateRot);
        place('wall-window', wx, TILE_SIZE, wz, gateRot);
        place('battlement', wx, TILE_SIZE * 2, wz, gateRot);
        place('battlement', wx, TILE_SIZE * 2, wz, gateRot + Math.PI);

        // Colliders ONLY on the two side pillars so kitty can sprint straight through!
        const pillarHalfThick = TILE_SIZE * 0.13;
        const pillarOffset = TILE_SIZE * 0.37;
        if (eastWest) {
          addBox(wx, wz - pillarOffset, half, pillarHalfThick);
          addBox(wx, wz + pillarOffset, half, pillarHalfThick);
        } else {
          addBox(wx - pillarOffset, wz, pillarHalfThick, half);
          addBox(wx + pillarOffset, wz, pillarHalfThick, half);
        }
      } else if (ch === 'A') {
        // Cozy 1-story stone cottage with pitched gable roof
        const rot = faceNearestPath(row, col);
        place('wall-door', wx, 0, wz, rot);
        place('roof', wx, TILE_SIZE, wz, rot);
        addBox(wx, wz, solidPad, solidPad);
      } else if (ch === 'B') {
        // 2-story painted timber townhouse with wooden awning + gable roof
        const rot = faceNearestPath(row, col);
        place('wall-paint-door', wx, 0, wz, rot);
        place('wall-paint-window', wx, TILE_SIZE, wz, rot);
        place('roof', wx, TILE_SIZE * 2, wz, rot);
        // Cute wooden overhang above the front door (local -Z face)
        const fwdX = -Math.sin(rot);
        const fwdZ = -Math.cos(rot);
        place(
          'overhang',
          wx + fwdX * (TILE_SIZE * 0.52),
          TILE_SIZE * 0.72,
          wz + fwdZ * (TILE_SIZE * 0.52),
          rot,
        );
        addBox(wx, wz, solidPad, solidPad);
      } else if (ch === 'C') {
        // 2-story guildhall / tavern inn with hanging pulley crate
        const rot = faceNearestPath(row, col);
        place('wall-door', wx, 0, wz, rot);
        place('wall-paint-window', wx, TILE_SIZE, wz, rot);
        place('roof', wx, TILE_SIZE * 2, wz, rot);
        const fwdX = -Math.sin(rot);
        const fwdZ = -Math.cos(rot);
        place(
          'pulley-crate',
          wx + fwdX * (TILE_SIZE * 0.45),
          TILE_SIZE * 2.15,
          wz + fwdZ * (TILE_SIZE * 0.45),
          rot,
          TILE_SIZE * 0.85,
        );
        addBox(wx, wz, solidPad, solidPad);
      } else if (ch === 'K') {
        // Tall painted round keep tower with wooden parapet overhang
        place('tower-paint-base', wx, 0, wz);
        place('tower-paint', wx, TILE_SIZE, wz);
        place('overhang-round', wx, TILE_SIZE * 1.95, wz);
        place('tower-top', wx, TILE_SIZE * 2.08, wz);
        addBox(wx, wz, solidPad, solidPad);
      } else if (ch === 'M') {
        // Central town fountain gazebo — climbable stone rim!
        // wall-low maxY=0.5; scale 2.16 => top at 1.08 (= GROUND_Y + 0.88)
        place('wall-low', wx, 0, wz, 0, 2.16);
        // Sparkling water surface nestled inside the rim (water.glb maxY=0.2)
        const wScale = 1.88;
        place('water', wx + wScale * 0.5, 1.04 - 0.2 * wScale, wz - wScale * 0.5, 0, wScale);
        // 4 corner stone columns supporting a round timber gazebo roof
        const colOff = 0.86;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            place('column', wx + sx * colOff, 1.06, wz + sz * colOff, 0, 2.6);
          }
        }
        place('overhang-round', wx, 3.6, wz, 0, 2.75);
        // Climbable stone basin platform!
        addBox(wx, wz, 1.08, 1.08, GROUND_Y + 0.88);
      } else if (ch === '~') {
        // Canal water (pivot is [-1..0, 0..1], maxY=0.2 => at y=-0.78 top sits at +0.02 inside stone curbs)
        place('water', wx + half, -0.78, wz - half);
        // Timber canal safety fences along north/south cobblestone banks
        if (cellAt(row - 1, col) !== '~' && cellAt(row - 1, col) !== '=') {
          place('fence-wood', wx, GROUND_Y, wz - half + 0.2, 0);
        }
        if (cellAt(row + 1, col) !== '~' && cellAt(row + 1, col) !== '=') {
          place('fence-wood', wx, GROUND_Y, wz + half - 0.2, 0);
        }
        // Keep kitty dry on the embankments & bridges
        addBox(wx, wz, half, half);
      } else if (ch === '=') {
        // Wooden bridge over the canal!
        place('water', wx + half, -0.78, wz - half);
        // wood-floor maxY=0.13 => at y = GROUND_Y - 0.13*TILE_SIZE (-0.32) deck is flush at GROUND_Y
        place('wood-floor', wx, GROUND_Y - 0.13 * TILE_SIZE, wz, 0);
        // Side timber railings on the West & East bridge edges
        place('fence-wood', wx - half + 0.2, GROUND_Y, wz, Math.PI / 2);
        place('fence-wood', wx + half - 0.2, GROUND_Y, wz, Math.PI / 2);
        // Narrow railing colliders so kitty stays on the bridge
        addBox(wx - half + 0.15, wz, 0.18, half);
        addBox(wx + half - 0.15, wz, 0.18, half);
      } else if (ch === 'b') {
        // Climbable market crates & barrel stack! (crate top at GROUND_Y + 1.2)
        place('detail-crate', wx - 0.55, GROUND_Y, wz - 0.35, 0.2, TILE_SIZE);
        place('detail-crate-small', wx + 0.55, GROUND_Y, wz + 0.45, -0.3, TILE_SIZE);
        place('barrels', wx + 0.45, GROUND_Y, wz - 0.5, 0.4, TILE_SIZE * 0.65);
        place('detail-barrel', wx - 0.65, GROUND_Y, wz + 0.55, 0, TILE_SIZE);
        // Single clean climbable platform box (top at GROUND_Y + 1.2)
        addBox(wx, wz, TILE_SIZE * 0.34, TILE_SIZE * 0.34, GROUND_Y + 1.2);
      } else if (ch === 't') {
        // Large retro fantasy tree
        const rot = ((row * 7 + col * 3) % 8) * (Math.PI / 4);
        place('tree-large', wx, GROUND_Y - 0.18, wz, rot, TILE_SIZE * 0.95);
        addBox(wx, wz, 0.65, 0.65);
      } else if (ch === 's') {
        // Woodland shrub
        const rot = ((row * 5 + col * 2) % 8) * (Math.PI / 4);
        place('tree-shrub', wx, GROUND_Y - 0.18, wz, rot, TILE_SIZE * 0.85);
      }
    }
  }

  // Extra decorative trees framing the outer meadow horizon so the town feels nestled in a valley
  const outerTrees: [number, number, number][] = [
    [-32, -26, 4.4],
    [-20, -32, 4.0],
    [16, -33, 4.6],
    [32, -24, 4.1],
    [34, 8, 4.5],
    [31, 28, 4.2],
    [14, 34, 4.0],
    [-18, 33, 4.4],
    [-33, 22, 4.6],
    [-34, -8, 3.9],
  ];
  for (const [tx, tz, sc] of outerTrees) {
    place('tree-large', tx, GROUND_Y - 0.18, tz, (tx + tz) * 0.3, sc);
  }

  // Spinning golden coins around Citty (ground, bridge, fountain, and crate tops!)
  COIN_PLACEMENTS.forEach((p, index) => {
    const [wx, wz] = cellToWorld(p.row, p.col);
    const coinMesh = assets.clone('coin');
    coinMesh.scale.setScalar(2.1);
    const baseY = GROUND_Y + 0.68 + (p.extraY ?? 0);
    coinMesh.position.set(wx, baseY, wz);
    group.add(coinMesh);

    coins.push({
      mesh: coinMesh,
      position: new THREE.Vector3(wx, baseY, wz),
      baseY,
      collected: false,
      phase: index * 0.55,
    });
  });

  // Fluffy drifting clouds high above the castle towers
  const cloudConfigs: [number, number, number, number, number][] = [
    [-22, 19, -18, 4.0, 0.52],
    [6, 21, -22, 4.5, 0.4],
    [24, 18.5, -5, 3.6, 0.62],
    [-16, 20, 16, 4.1, 0.46],
    [14, 22, 20, 4.8, 0.34],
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

  // Spawn kitty on the main cobblestone street just south of the town fountain facing North
  const [spawnX, spawnZ] = cellToWorld(6, 6);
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
