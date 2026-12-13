import * as THREE from 'three';
import { AssetLibrary, ModelKey } from './assets';
import type { BoxCollider } from './city';

export type ShopTheme =
  | 'tavern'
  | 'apothecary'
  | 'witch'
  | 'curiosity'
  | 'fishmonger'
  | 'caretaker';

export type CardinalFacing = 'south' | 'north' | 'east' | 'west';

export interface EnterableBuildingSpec {
  name: string;
  theme: ShopTheme;
  /** Top-left grid cell (row, col) of the 2x2 footprint in CITY_MAP. */
  row: number;
  col: number;
  facing: CardinalFacing;
}

export interface AnimatedInteriorProp {
  kind: 'candle' | 'bubble' | 'crystal' | 'ember';
  mesh: THREE.Object3D;
  baseY: number;
  phase: number;
}

export interface EnterableBuilding {
  name: string;
  center: THREE.Vector3;
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  roofGroup: THREE.Group;
  roofBaseY: number;
  roofLift: number;
  interiorLight: THREE.PointLight;
  baseLightIntensity: number;
  signLightColor: number;
  animatedProps: AnimatedInteriorProp[];
}

const FACING_ROT_Y: Record<CardinalFacing, number> = {
  south: 0,
  north: Math.PI,
  east: Math.PI / 2,
  west: -Math.PI / 2,
};

interface ThemePalette {
  wallPlain: ModelKey;
  wallWindow: ModelKey;
  stoneFloor: boolean;
  signColor: number;
  lightColor: number;
  lightIntensity: number;
  rugColor: number;
}

const THEME_PALETTES: Record<ShopTheme, ThemePalette> = {
  tavern: {
    wallPlain: 'wall-pane-painted-wood',
    wallWindow: 'wall-pane-painted-wood-window',
    stoneFloor: false,
    signColor: 0xffa838,
    lightColor: 0xff9a3c,
    lightIntensity: 4.8,
    rugColor: 0x7c262b,
  },
  apothecary: {
    wallPlain: 'wall-pane-wood',
    wallWindow: 'wall-pane-wood-window',
    stoneFloor: false,
    signColor: 0x56f5a8,
    lightColor: 0x6bffb8,
    lightIntensity: 4.4,
    rugColor: 0x2c4b44,
  },
  witch: {
    wallPlain: 'wall-pane-paint',
    wallWindow: 'wall-pane-paint-window',
    stoneFloor: false,
    signColor: 0xc578ff,
    lightColor: 0xb56cff,
    lightIntensity: 4.4,
    rugColor: 0x452759,
  },
  curiosity: {
    wallPlain: 'wall-pane-painted-wood',
    wallWindow: 'wall-pane-painted-wood-window',
    stoneFloor: false,
    signColor: 0xffd25a,
    lightColor: 0xffc65c,
    lightIntensity: 4.5,
    rugColor: 0x3b3360,
  },
  fishmonger: {
    wallPlain: 'wall-pane-wood',
    wallWindow: 'wall-pane-wood-window',
    stoneFloor: false,
    signColor: 0xff8b4d,
    lightColor: 0xffa458,
    lightIntensity: 4.5,
    rugColor: 0x2f4d5e,
  },
  caretaker: {
    wallPlain: 'wall-pane',
    wallWindow: 'wall-pane-window',
    stoneFloor: true,
    signColor: 0x62ffd0,
    lightColor: 0x5af0be,
    lightIntensity: 4.2,
    rugColor: 0x2e3640,
  },
};

export function buildEnterableBuilding(
  spec: EnterableBuildingSpec,
  cx: number,
  cz: number,
  tileSize: number,
  groundY: number,
  assets: AssetLibrary,
  parentGroup: THREE.Group,
  colliders: BoxCollider[],
): EnterableBuilding {
  const palette = THEME_PALETTES[spec.theme];
  const rotY = FACING_ROT_Y[spec.facing];
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);

  const bGroup = new THREE.Group();
  bGroup.position.set(cx, 0, cz);
  bGroup.rotation.y = rotY;
  parentGroup.add(bGroup);

  const roofGroup = new THREE.Group();
  roofGroup.position.y = tileSize;
  bGroup.add(roofGroup);

  const animatedProps: AnimatedInteriorProp[] = [];

  const placeLocal = (
    target: THREE.Group,
    key: ModelKey,
    lx: number,
    ly: number,
    lz: number,
    lRotY = 0,
    scale = tileSize,
  ): THREE.Group => {
    const obj = assets.clone(key);
    obj.scale.setScalar(scale);
    obj.position.set(lx, ly, lz);
    obj.rotation.y = lRotY;
    target.add(obj);
    return obj;
  };

  // Transform a local AABB (at 90-deg facing rotation) into an exact world BoxCollider
  const addLocalBox = (
    lx: number,
    lz: number,
    halfW: number,
    halfD: number,
    topY = Infinity,
  ): void => {
    const wx = cx + lx * cos + lz * sin;
    const wz = cz - lx * sin + lz * cos;
    const wHalfX = Math.abs(halfW * cos) + Math.abs(halfD * sin);
    const wHalfZ = Math.abs(halfW * sin) + Math.abs(halfD * cos);
    colliders.push({
      minX: wx - wHalfX,
      maxX: wx + wHalfX,
      minZ: wz - wHalfZ,
      maxZ: wz + wHalfZ,
      topY,
    });
  };

  const makeBoxMesh = (
    w: number,
    h: number,
    d: number,
    color: number,
    emissive = 0x000000,
    emissiveIntensity = 0,
  ): THREE.Mesh => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0.05,
      emissive,
      emissiveIntensity,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  const addCandle = (lx: number, ly: number, lz: number, color = 0xffbe55, tall = false): void => {
    const h = tall ? 0.42 : 0.24;
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.075, h, 6),
      new THREE.MeshStandardMaterial({ color: 0xeee5cf, roughness: 0.85 }),
    );
    wax.position.set(lx, ly + h * 0.5, lz);
    bGroup.add(wax);

    const flame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 0),
      new THREE.MeshBasicMaterial({ color }),
    );
    flame.position.set(lx, ly + h + 0.09, lz);
    bGroup.add(flame);
    animatedProps.push({
      kind: 'candle',
      mesh: flame,
      baseY: flame.position.y,
      phase: lx * 1.7 + lz * 2.3,
    });
  };

  const addBookshelf = (lx: number, lz: number, shelfRotY = 0): void => {
    const shelf = new THREE.Group();
    shelf.position.set(lx, groundY, lz);
    shelf.rotation.y = shelfRotY;

    const frame = makeBoxMesh(2.0, 2.5, 0.55, 0x473122);
    frame.position.y = 1.25;
    shelf.add(frame);

    const bookColors = [0x8b2e3b, 0x2f5e4e, 0x3b4d7c, 0x8a6429, 0x5c366e, 0x704328];
    for (let row = 0; row < 3; row++) {
      const sy = 0.58 + row * 0.72;
      for (let b = 0; b < 5; b++) {
        const bw = 0.28;
        const bh = 0.36 + ((row * 3 + b) % 3) * 0.07;
        const book = makeBoxMesh(bw, bh, 0.36, bookColors[(row * 5 + b) % bookColors.length]);
        book.position.set(-0.68 + b * 0.34, sy + bh * 0.5, 0.14);
        shelf.add(book);
      }
    }
    bGroup.add(shelf);
  };

  const addCauldron = (lx: number, lz: number, brewColor: number): void => {
    const cauldron = new THREE.Group();
    cauldron.position.set(lx, groundY, lz);

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.48, 0.82, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e2026, roughness: 0.7, metalness: 0.35 }),
    );
    pot.position.y = 0.44;
    pot.castShadow = true;
    cauldron.add(pot);

    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.08, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0x292c34, roughness: 0.6, metalness: 0.4 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.84;
    cauldron.add(rim);

    const brew = new THREE.Mesh(
      new THREE.CircleGeometry(0.54, 8),
      new THREE.MeshBasicMaterial({ color: brewColor }),
    );
    brew.rotation.x = -Math.PI / 2;
    brew.position.y = 0.8;
    cauldron.add(brew);

    for (let i = 0; i < 3; i++) {
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 6, 6),
        new THREE.MeshBasicMaterial({ color: brewColor }),
      );
      const ang = (i / 3) * Math.PI * 2;
      bubble.position.set(Math.cos(ang) * 0.24, 0.9, Math.sin(ang) * 0.24);
      cauldron.add(bubble);
      animatedProps.push({
        kind: 'bubble',
        mesh: bubble,
        baseY: 0.9,
        phase: i * 2.1 + lx,
      });
    }

    bGroup.add(cauldron);
  };

  // --- 1. Interior Flooring (2x2 tiles spanning [-4..+4, -4..+4]) ---
  const half = tileSize * 0.5;
  const floorOffsets: [number, number][] = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  for (const [fx, fz] of floorOffsets) {
    if (palette.stoneFloor) {
      placeLocal(bGroup, 'floor', fx, 0, fz, 0);
    } else {
      // Flush wooden floorboards at GROUND_Y (wood-floor maxY=0.13)
      placeLocal(bGroup, 'wood-floor', fx, groundY - 0.13 * tileSize, fz, 0);
    }
  }

  // Cozy woven floor rug (except witch gets a glowing arcane spell circle!)
  if (spec.theme !== 'witch') {
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.04, 3.0),
      new THREE.MeshStandardMaterial({ color: palette.rugColor, roughness: 0.96 }),
    );
    rug.position.set(-0.4, groundY + 0.02, 0.4);
    rug.receiveShadow = true;
    bGroup.add(rug);
  }

  // --- 2. Thin Double-Sided Perimeter Walls + Open Arched Doorway ---
  // Back wall (z = -4)
  placeLocal(bGroup, palette.wallWindow, -half, 0, -tileSize, Math.PI);
  placeLocal(bGroup, palette.wallPlain, half, 0, -tileSize, Math.PI);
  addLocalBox(0, -tileSize, tileSize, 0.22);

  // Left wall (x = -4)
  placeLocal(bGroup, palette.wallPlain, -tileSize, 0, -half, -Math.PI / 2);
  placeLocal(bGroup, palette.wallWindow, -tileSize, 0, half, -Math.PI / 2);
  addLocalBox(-tileSize, 0, 0.22, tileSize);

  // Right wall (x = +4)
  placeLocal(bGroup, palette.wallWindow, tileSize, 0, -half, Math.PI / 2);
  placeLocal(bGroup, palette.wallPlain, tileSize, 0, half, Math.PI / 2);
  addLocalBox(tileSize, 0, 0.22, tileSize);

  // Front wall (z = +4, facing street!)
  // Left side: windowed wall
  placeLocal(bGroup, palette.wallWindow, -half, 0, tileSize, 0);
  addLocalBox(-half, tileSize, half, 0.22);

  // Right side: OPEN ARCHED DOORWAY (wall-flat-gate, clear 2.2-unit opening!)
  placeLocal(bGroup, 'wall-flat-gate', half, 0, tileSize, 0);
  addLocalBox(0.45, tileSize, 0.45, 0.22);
  addLocalBox(3.55, tileSize, 0.45, 0.22);

  // --- 3. Exterior Hanging Shop Sign, Doorway Lantern & Threshold Welcome Glow ---
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f28,
    roughness: 0.65,
    metalness: 0.4,
  });
  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.05), ironMat);
  bracket.position.set(0.35, 3.45, tileSize + 0.5);
  bGroup.add(bracket);

  const signBoard = makeBoxMesh(0.14, 0.62, 0.84, 0x4f3524);
  signBoard.position.set(0.35, 3.0, tileSize + 0.62);
  bGroup.add(signBoard);

  // Glowing painted shop emblem on both faces of the hanging sign
  const signEmblem = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.34, 0.48),
    new THREE.MeshBasicMaterial({ color: palette.signColor }),
  );
  signEmblem.position.set(0.35, 3.0, tileSize + 0.62);
  bGroup.add(signEmblem);

  // Glowing lantern hanging over the open archway
  const doorLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.36, 0.28),
    new THREE.MeshBasicMaterial({ color: palette.signColor }),
  );
  doorLamp.position.set(half, 3.45, tileSize + 0.32);
  bGroup.add(doorLamp);

  const doorHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 10, 10),
    new THREE.MeshBasicMaterial({
      color: palette.signColor,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    }),
  );
  doorHalo.position.copy(doorLamp.position);
  bGroup.add(doorHalo);

  // Soft glowing light spill on the doorstep so players immediately spot enterable doors
  const doorstepGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.4),
    new THREE.MeshBasicMaterial({
      color: palette.signColor,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  doorstepGlow.rotation.x = -Math.PI / 2;
  doorstepGlow.position.set(half, groundY + 0.03, tileSize + 0.45);
  bGroup.add(doorstepGlow);

  // --- 4. Cutaway 2x2 Pitched Roof (lifts & hides when kitty steps inside!) ---
  placeLocal(roofGroup, 'roof-high-side-corner', -half, 0, -half, 0);
  placeLocal(roofGroup, 'roof-high-side-corner', half, 0, -half, -Math.PI / 2);
  placeLocal(roofGroup, 'roof-high-side-corner', half, 0, half, Math.PI);
  placeLocal(roofGroup, 'roof-high-side-corner', -half, 0, half, Math.PI / 2);
  // Chimney peeking out of the roof
  placeLocal(roofGroup, 'column', -1.8, 1.5, -1.5, 0, 2.5);

  // --- 5. Cozy Interior PointLight (enabled dynamically when kitty is nearby/inside) ---
  const interiorLight = new THREE.PointLight(
    palette.lightColor,
    palette.lightIntensity,
    18,
    1.5,
  );
  interiorLight.position.set(0, 3.1, 0);
  bGroup.add(interiorLight);

  // --- 6. Themed Spooky Shop & House Interiors (with climbable counters & tables!) ---
  if (spec.theme === 'tavern') {
    // Crackling stone fireplace at back-right
    const hearth = makeBoxMesh(2.0, 2.2, 1.0, 0x524c48);
    hearth.position.set(1.8, groundY + 1.1, -3.2);
    bGroup.add(hearth);
    const fireHole = makeBoxMesh(1.1, 0.9, 0.5, 0x151010);
    fireHole.position.set(1.8, groundY + 0.55, -2.75);
    bGroup.add(fireHole);
    const embers = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.34, 0.38),
      new THREE.MeshBasicMaterial({ color: 0xff7b29 }),
    );
    embers.position.set(1.8, groundY + 0.25, -2.7);
    bGroup.add(embers);
    animatedProps.push({ kind: 'ember', mesh: embers, baseY: embers.position.y, phase: 0.7 });
    addLocalBox(1.8, -3.2, 1.0, 0.55);

    // Climbable oak tavern bar counter along the left wall
    const bar = makeBoxMesh(1.15, 0.95, 4.0, 0x5d3d28);
    bar.position.set(-2.6, groundY + 0.475, -0.5);
    bGroup.add(bar);
    // Tankards & candle on the bar
    for (const tz of [-1.7, -0.8, 0.6]) {
      const mug = makeBoxMesh(0.22, 0.28, 0.22, 0xc7954a);
      mug.position.set(-2.5, groundY + 1.09, tz);
      bGroup.add(mug);
    }
    addCandle(-2.6, groundY + 0.95, 0.0, 0xffc65c);
    addLocalBox(-2.6, -0.5, 0.6, 2.0, groundY + 0.95);

    // Barrels behind the bar
    placeLocal(bGroup, 'detail-barrel', -3.3, groundY, -2.9, 0, 3.0);
    placeLocal(bGroup, 'detail-barrel', -1.8, groundY, -3.2, 0.5, 3.0);

    // Climbable round tavern table in the center-right
    const tblTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0x6b472f, roughness: 0.85 }),
    );
    tblTop.position.set(0.9, groundY + 0.82, 0.4);
    tblTop.castShadow = true;
    bGroup.add(tblTop);
    const tblLeg = makeBoxMesh(0.26, 0.8, 0.26, 0x4a3120);
    tblLeg.position.set(0.9, groundY + 0.4, 0.4);
    bGroup.add(tblLeg);
    addCandle(0.9, groundY + 0.89, 0.4, 0xffbe55);
    addLocalBox(0.9, 0.4, 0.92, 0.92, groundY + 0.89);
  } else if (spec.theme === 'apothecary') {
    // Climbable apothecary shop counter loaded with glowing potion bottles!
    const counter = makeBoxMesh(3.8, 0.92, 1.1, 0x4b3526);
    counter.position.set(-0.9, groundY + 0.46, -1.4);
    bGroup.add(counter);
    const potionColors = [0x4fff9e, 0xd46bff, 0xff5a6e, 0x56d8ff, 0xffd252];
    potionColors.forEach((col, i) => {
      const bottle = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 7, 7),
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.8,
          roughness: 0.3,
        }),
      );
      bottle.position.set(-2.2 + i * 0.65, groundY + 1.06, -1.4 + (i % 2 === 0 ? 0.12 : -0.14));
      bGroup.add(bottle);
    });
    addCandle(-2.4, groundY + 0.92, -1.1, 0x7effb2);
    addLocalBox(-0.9, -1.4, 1.9, 0.56, groundY + 0.92);

    // Bubbling emerald cauldron in the back-right corner
    addCauldron(2.4, -2.3, 0x55ffb0);
    addLocalBox(2.4, -2.3, 0.72, 0.72);

    // Potion bookshelves along the back & left walls
    addBookshelf(-1.2, -3.45, 0);
    addBookshelf(-3.45, 1.1, Math.PI / 2);
    addLocalBox(-1.2, -3.45, 1.0, 0.35);
    addLocalBox(-3.45, 1.1, 0.35, 1.0);

    // Spice crate & barrels
    placeLocal(bGroup, 'detail-crate-small', 2.8, groundY, 0.2, 0.3, 3.4);
    addLocalBox(2.8, 0.2, 0.42, 0.42, groundY + 0.7);
  } else if (spec.theme === 'witch') {
    // Glowing arcane spell circle on the wooden floor!
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.72, 24),
      new THREE.MeshBasicMaterial({ color: 0xc272ff, side: THREE.DoubleSide }),
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.set(-0.3, groundY + 0.03, 0.2);
    bGroup.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 0.98, 6),
      new THREE.MeshBasicMaterial({ color: 0xe3a8ff, side: THREE.DoubleSide }),
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.set(-0.3, groundY + 0.035, 0.2);
    bGroup.add(ringInner);

    // 4 ritual candles around the spell circle
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addCandle(-0.3 + Math.cos(a) * 1.65, groundY, 0.2 + Math.sin(a) * 1.65, 0xd88cff, true);
    }

    // Bubbling purple cauldron
    addCauldron(-2.4, -2.4, 0xc96dff);
    addLocalBox(-2.4, -2.4, 0.72, 0.72);

    // Cozy plush velvet cat bed (climbable!) in the corner
    const catBed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.92, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0x6f2d8c, roughness: 0.95 }),
    );
    catBed.position.set(2.3, groundY + 0.17, -2.2);
    bGroup.add(catBed);
    addLocalBox(2.3, -2.2, 0.85, 0.85, groundY + 0.35);

    // Witch's bookcase & leaning broom
    addBookshelf(0.2, -3.45, 0);
    addLocalBox(0.2, -3.45, 1.0, 0.35);
    const broomStick = makeBoxMesh(0.09, 2.1, 0.09, 0x6e4a2e);
    broomStick.position.set(3.2, groundY + 1.0, -0.4);
    broomStick.rotation.z = 0.24;
    bGroup.add(broomStick);
    const broomHead = makeBoxMesh(0.32, 0.5, 0.24, 0xb8964e);
    broomHead.position.set(2.96, groundY + 0.26, -0.4);
    broomHead.rotation.z = 0.24;
    bGroup.add(broomHead);
  } else if (spec.theme === 'curiosity') {
    // Tall dark bookshelves framing the shop
    addBookshelf(-1.5, -3.45, 0);
    addBookshelf(1.2, -3.45, 0);
    addBookshelf(-3.45, -0.5, Math.PI / 2);
    addLocalBox(-0.15, -3.45, 2.35, 0.35);
    addLocalBox(-3.45, -0.5, 0.35, 1.0);

    // Climbable velvet display table with a FLOATING CRYSTAL BALL!
    const pedTable = makeBoxMesh(1.9, 0.88, 1.4, 0x452b4f);
    pedTable.position.set(-0.6, groundY + 0.44, 0.3);
    bGroup.add(pedTable);
    const crystal = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.32, 1),
      new THREE.MeshStandardMaterial({
        color: 0xaef6ff,
        emissive: 0x5be6ff,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      }),
    );
    crystal.position.set(-0.6, groundY + 1.42, 0.3);
    bGroup.add(crystal);
    animatedProps.push({
      kind: 'crystal',
      mesh: crystal,
      baseY: crystal.position.y,
      phase: 1.2,
    });
    addCandle(-1.3, groundY + 0.88, 0.75, 0xffd25a);
    addLocalBox(-0.6, 0.3, 0.96, 0.72, groundY + 0.88);

    // Mysterious stacked crates in back-right
    placeLocal(bGroup, 'detail-crate', 2.6, groundY, -1.2, 0.25, 3.2);
    addLocalBox(2.6, -1.2, 0.52, 0.52, groundY + 0.96);
  } else if (spec.theme === 'fishmonger') {
    // Climbable fishmonger & bakery market counter!
    const stall = makeBoxMesh(4.0, 0.92, 1.25, 0x5f402a);
    stall.position.set(-0.8, groundY + 0.46, -1.6);
    bGroup.add(stall);

    // Silvery fish arranged on ice/wood trays (kitty's favorite!)
    const fishMat = new THREE.MeshStandardMaterial({
      color: 0xa4c6de,
      roughness: 0.35,
      metalness: 0.4,
    });
    for (let i = 0; i < 4; i++) {
      const fish = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.2), fishMat);
      fish.position.set(-2.2 + i * 0.52, groundY + 0.98, -1.55 + (i % 2) * 0.25);
      fish.rotation.y = 0.25 - i * 0.12;
      bGroup.add(fish);
    }
    // Warm crusty bread loaves on the right side of the counter
    for (const bx of [0.25, 0.85]) {
      const loaf = makeBoxMesh(0.42, 0.24, 0.28, 0xc98a42);
      loaf.position.set(bx, groundY + 1.04, -1.6);
      bGroup.add(loaf);
    }
    addCandle(1.0, groundY + 0.92, -1.25, 0xffb352);
    addLocalBox(-0.8, -1.6, 2.0, 0.65, groundY + 0.92);

    // Warm brick baker's oven in the back-right corner
    const oven = makeBoxMesh(1.7, 2.0, 1.3, 0x614c44);
    oven.position.set(2.4, groundY + 1.0, -2.7);
    bGroup.add(oven);
    const ovenGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.45, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xff8030 }),
    );
    ovenGlow.position.set(2.4, groundY + 0.72, -2.02);
    bGroup.add(ovenGlow);
    animatedProps.push({ kind: 'ember', mesh: ovenGlow, baseY: ovenGlow.position.y, phase: 1.9 });
    addLocalBox(2.4, -2.7, 0.88, 0.68);

    // Fish barrels & crates along left wall
    placeLocal(bGroup, 'barrels', -2.7, groundY, 1.2, 0.4, 2.6);
    addLocalBox(-2.7, 1.2, 0.78, 0.55, groundY + 1.15);
  } else if (spec.theme === 'caretaker') {
    // Spooky Caretaker's Crypt House: ajar wooden coffin with eerie emerald light peeking out!
    const coffinBase = makeBoxMesh(1.3, 0.68, 2.5, 0x3b2820);
    coffinBase.position.set(-1.8, groundY + 0.34, -1.1);
    bGroup.add(coffinBase);
    const coffinGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.14, 2.1),
      new THREE.MeshBasicMaterial({ color: 0x5effc4 }),
    );
    coffinGlow.position.set(-1.8, groundY + 0.68, -1.1);
    bGroup.add(coffinGlow);
    const coffinLid = makeBoxMesh(1.32, 0.14, 2.52, 0x4b3328);
    coffinLid.position.set(-1.55, groundY + 0.76, -1.1);
    coffinLid.rotation.y = 0.22;
    bGroup.add(coffinLid);
    addLocalBox(-1.75, -1.1, 0.72, 1.3, groundY + 0.84);

    // Caretaker's grimoire desk at back-right (climbable!)
    const desk = makeBoxMesh(2.0, 0.88, 1.1, 0x3e2d24);
    desk.position.set(1.5, groundY + 0.44, -2.6);
    bGroup.add(desk);
    const grimoire = makeBoxMesh(0.55, 0.1, 0.42, 0x2f4d43);
    grimoire.position.set(1.4, groundY + 0.93, -2.6);
    bGroup.add(grimoire);
    addCandle(2.2, groundY + 0.88, -2.6, 0x6bffcc, true);
    addLocalBox(1.5, -2.6, 1.0, 0.58, groundY + 0.88);

    // Tall iron candle stands & dusty crate
    addCandle(-3.1, groundY, 1.8, 0x6bffcc, true);
    addCandle(3.1, groundY, -0.5, 0x6bffcc, true);
    placeLocal(bGroup, 'detail-crate', -2.8, groundY, 1.0, 0.15, 3.0);
    addLocalBox(-2.8, 1.0, 0.48, 0.48, groundY + 0.9);
  }

  return {
    name: spec.name,
    center: new THREE.Vector3(cx, groundY, cz),
    bounds: {
      minX: cx - tileSize + 0.25,
      maxX: cx + tileSize - 0.25,
      minZ: cz - tileSize + 0.25,
      maxZ: cz + tileSize - 0.25,
    },
    roofGroup,
    roofBaseY: tileSize,
    roofLift: 0,
    interiorLight,
    baseLightIntensity: palette.lightIntensity,
    signLightColor: palette.signColor,
    animatedProps,
  };
}
