import * as THREE from 'three';

/**
 * Low-poly stylized 3D Kitty matching Kenney's vibrant geometric style.
 * Faces +Z in local space.
 */
export class KittyCharacter {
  readonly root = new THREE.Group();
  private readonly visual = new THREE.Group();
  private readonly head = new THREE.Group();
  private readonly tailPivot = new THREE.Group();
  private readonly hatSlot = new THREE.Group();
  private readonly hatMeshes = new Map<string, THREE.Group>();
  private readonly legs: THREE.Mesh[] = [];
  private readonly bellMat: THREE.MeshStandardMaterial;
  private readonly collarHalo: THREE.Mesh;

  private walkPhase = 0;
  private meowBounce = 0;

  constructor() {
    this.root.add(this.visual);

    const orange = new THREE.MeshStandardMaterial({
      color: 0xf4973c,
      roughness: 0.78,
    });
    const orangeDark = new THREE.MeshStandardMaterial({
      color: 0xd97324,
      roughness: 0.8,
    });
    const cream = new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      roughness: 0.82,
    });
    const pink = new THREE.MeshStandardMaterial({
      color: 0xff8da1,
      roughness: 0.75,
    });
    const dark = new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      roughness: 0.4,
    });
    const eyeGlow = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffbf47,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xe84158,
      roughness: 0.55,
    });
    const bellMat = new THREE.MeshStandardMaterial({
      color: 0xffd32a,
      roughness: 0.3,
      metalness: 0.35,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    this.bellMat = bellMat;

    const makeBox = (
      w: number,
      h: number,
      d: number,
      mat: THREE.Material,
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    // Body
    const body = makeBox(0.56, 0.42, 0.86, orange);
    body.position.set(0, 0.44, 0);
    this.visual.add(body);

    // Cream chest & belly patch
    const belly = makeBox(0.42, 0.24, 0.58, cream);
    belly.position.set(0, 0.34, 0.12);
    this.visual.add(belly);

    // Tabby back stripes
    for (const zOff of [-0.22, -0.02, 0.16]) {
      const stripe = makeBox(0.58, 0.08, 0.1, orangeDark);
      stripe.position.set(0, 0.62, zOff);
      this.visual.add(stripe);
    }

    // Collar + bell
    const collar = makeBox(0.46, 0.1, 0.14, collarMat);
    collar.position.set(0, 0.54, 0.38);
    this.visual.add(collar);

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), bellMat);
    bell.position.set(0, 0.46, 0.46);
    bell.castShadow = true;
    this.visual.add(bell);

    this.collarHalo = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({
        color: 0x62ffd0,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
    );
    this.collarHalo.position.copy(bell.position);
    this.collarHalo.visible = false;
    this.visual.add(this.collarHalo);

    // Head group
    this.head.position.set(0, 0.72, 0.44);
    this.visual.add(this.head);

    const cranium = makeBox(0.56, 0.46, 0.5, orange);
    this.head.add(cranium);

    // Muzzle
    const muzzle = makeBox(0.32, 0.18, 0.16, cream);
    muzzle.position.set(0, -0.09, 0.24);
    this.head.add(muzzle);

    // Nose
    const nose = makeBox(0.09, 0.06, 0.06, pink);
    nose.position.set(0, -0.04, 0.32);
    this.head.add(nose);

    // Eyes
    for (const side of [-1, 1]) {
      const eye = makeBox(0.09, 0.11, 0.06, dark);
      eye.position.set(side * 0.14, 0.04, 0.24);
      this.head.add(eye);

      const glint = makeBox(0.042, 0.042, 0.025, eyeGlow);
      glint.position.set(side * 0.15, 0.06, 0.27);
      this.head.add(glint);

      // Pointy ears
      const earGeo = new THREE.ConeGeometry(0.13, 0.25, 4);
      const ear = new THREE.Mesh(earGeo, orangeDark);
      ear.position.set(side * 0.18, 0.31, 0.0);
      ear.rotation.y = Math.PI / 4;
      ear.rotation.z = -side * 0.14;
      ear.castShadow = true;
      this.head.add(ear);

      const innerEarGeo = new THREE.ConeGeometry(0.07, 0.16, 4);
      const innerEar = new THREE.Mesh(innerEarGeo, pink);
      innerEar.position.set(side * 0.18, 0.29, 0.04);
      innerEar.rotation.y = Math.PI / 4;
      innerEar.rotation.z = -side * 0.14;
      this.head.add(innerEar);

      // Whiskers
      for (const yOff of [-0.07, -0.12]) {
        const whisker = makeBox(0.22, 0.02, 0.02, cream);
        whisker.position.set(side * 0.26, yOff, 0.24);
        whisker.rotation.z = side * (yOff === -0.07 ? 0.12 : -0.1);
        this.head.add(whisker);
      }
    }

    // Wearable 3D hat slot attached to kitty's head!
    this.hatSlot.position.set(0, 0.24, 0.02);
    this.head.add(this.hatSlot);
    this.buildHats();

    // Legs (FL, FR, BL, BR)
    const legPositions: [number, number][] = [
      [-0.17, 0.26],
      [0.17, 0.26],
      [-0.17, -0.26],
      [0.17, -0.26],
    ];
    for (const [lx, lz] of legPositions) {
      const leg = makeBox(0.16, 0.28, 0.16, orange);
      leg.position.set(lx, 0.14, lz);
      const paw = makeBox(0.17, 0.08, 0.19, cream);
      paw.position.set(0, -0.1, 0.02);
      leg.add(paw);
      this.visual.add(leg);
      this.legs.push(leg);
    }

    // Tail
    this.tailPivot.position.set(0, 0.56, -0.42);
    this.visual.add(this.tailPivot);

    const tailBase = makeBox(0.12, 0.42, 0.12, orangeDark);
    tailBase.position.set(0, 0.18, -0.08);
    tailBase.rotation.x = -0.35;
    this.tailPivot.add(tailBase);

    const tailTip = makeBox(0.13, 0.14, 0.13, cream);
    tailTip.position.set(0, 0.37, -0.15);
    this.tailPivot.add(tailTip);
  }

  private buildHats(): void {
    // 1. Tiny Witch Hat
    const witch = new THREE.Group();
    const hatDark = new THREE.MeshStandardMaterial({ color: 0x241936, roughness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd25a, roughness: 0.35, metalness: 0.35 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.05, 10), hatDark);
    brim.position.y = 0.02;
    witch.add(brim);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 8), hatDark);
    cone.position.set(0, 0.3, -0.03);
    cone.rotation.x = -0.14;
    witch.add(cone);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.08), goldMat);
    band.position.set(0, 0.08, 0.2);
    witch.add(band);
    witch.visible = false;
    this.hatSlot.add(witch);
    this.hatMeshes.set('witch-hat', witch);

    // 2. Golden Crown
    const crown = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.14, 6), goldMat);
    base.position.y = 0.07;
    crown.add(base);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.14, 4), goldMat);
      tip.position.set(Math.cos(a) * 0.18, 0.19, Math.sin(a) * 0.18);
      crown.add(tip);
    }
    crown.visible = false;
    this.hatSlot.add(crown);
    this.hatMeshes.set('crown', crown);

    // 3. Wizard Spectacles
    const glasses = new THREE.Group();
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xffd25a, metalness: 0.5, roughness: 0.3 });
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 12), rimMat);
      ring.position.set(s * 0.14, -0.2, 0.27);
      glasses.add(ring);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.025), rimMat);
    bridge.position.set(0, -0.2, 0.27);
    glasses.add(bridge);
    glasses.visible = false;
    this.hatSlot.add(glasses);
    this.hatMeshes.set('glasses', glasses);

    // 4. Glowing Moon Halo
    const halo = new THREE.Group();
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.04, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0x62ffd0 }),
    );
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 0.28;
    halo.add(haloRing);
    halo.visible = false;
    this.hatSlot.add(halo);
    this.hatMeshes.set('moon-halo', halo);
  }

  setHat(hatId: string | null): void {
    for (const [id, group] of this.hatMeshes) {
      group.visible = id === hatId;
    }
  }

  setCollarLevel(level: number): void {
    if (level <= 0) {
      this.bellMat.emissive.setHex(0x000000);
      this.bellMat.emissiveIntensity = 0;
      this.collarHalo.visible = false;
    } else if (level === 1) {
      this.bellMat.emissive.setHex(0x62ffd0);
      this.bellMat.emissiveIntensity = 0.9;
      (this.collarHalo.material as THREE.MeshBasicMaterial).color.setHex(0x62ffd0);
      this.collarHalo.visible = true;
    } else {
      this.bellMat.emissive.setHex(0xffd25a);
      this.bellMat.emissiveIntensity = 1.1;
      (this.collarHalo.material as THREE.MeshBasicMaterial).color.setHex(0xffd25a);
      this.collarHalo.visible = true;
    }
  }

  triggerMeow(): void {
    this.meowBounce = 1.0;
  }

  update(dt: number, speed: number, isGrounded: boolean, time: number): void {
    const normalizedSpeed = Math.min(speed / 7, 1.4);

    if (normalizedSpeed > 0.05 && isGrounded) {
      this.walkPhase += dt * (9 + normalizedSpeed * 7);
    } else {
      this.walkPhase *= Math.max(0, 1 - dt * 8);
    }

    const stride = Math.sin(this.walkPhase) * 0.55 * Math.min(normalizedSpeed, 1);
    this.legs[0].rotation.x = stride;
    this.legs[1].rotation.x = -stride;
    this.legs[2].rotation.x = -stride;
    this.legs[3].rotation.x = stride;

    // Gentle body bob while moving, squash-and-stretch while airborne
    const walkBob = isGrounded ? Math.abs(Math.sin(this.walkPhase)) * 0.06 * Math.min(normalizedSpeed, 1) : 0;
    this.visual.position.y = walkBob;

    if (!isGrounded) {
      this.visual.scale.set(0.92, 1.12, 0.96);
    } else {
      this.visual.scale.lerp(new THREE.Vector3(1, 1, 1), Math.min(1, dt * 14));
    }

    // Happy wagging tail
    const tailWagFreq = 3.2 + normalizedSpeed * 4;
    this.tailPivot.rotation.z = Math.sin(time * tailWagFreq) * 0.32;
    this.tailPivot.rotation.x = 0.25 + Math.cos(time * 2.5) * 0.08;

    // Head perk on meow
    if (this.meowBounce > 0) {
      this.meowBounce = Math.max(0, this.meowBounce - dt * 3.2);
      const lift = Math.sin(this.meowBounce * Math.PI);
      this.head.rotation.x = -lift * 0.35;
      this.head.scale.setScalar(1 + lift * 0.08);
    } else {
      this.head.rotation.x = Math.sin(time * 2.1) * 0.04;
      this.head.scale.setScalar(1);
    }
  }
}
