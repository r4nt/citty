import * as THREE from 'three';
import { AssetLibrary } from './assets';
import { SoundFX } from './audio';
import { buildCity, BuiltCity, GROUND_Y } from './city';
import { KittyCharacter } from './kitty';

export interface HudCallbacks {
  onCoinsChanged: (collected: number, total: number) => void;
  onTimerChanged: (seconds: number) => void;
  onVictory: (seconds: number, totalCoins: number) => void;
}

interface SparkleParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export class CittyGame {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly kitty = new KittyCharacter();
  private readonly sound = new SoundFX();
  private readonly keys = new Set<string>();
  private readonly sparkles: SparkleParticle[] = [];
  private readonly sparkleGeo = new THREE.OctahedronGeometry(0.14, 0);
  private readonly sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffd32a });

  private city!: BuiltCity;
  private rafId = 0;
  private lastTime = 0;
  private elapsedTime = 0;
  private runTimer = 0;
  private runFinished = false;
  private collectedCount = 0;

  // Kitty physics
  private readonly velocity = new THREE.Vector3();
  private readonly kittyRadius = 0.48;
  private isGrounded = true;
  private facingYaw = Math.PI;

  // Touch / external input state
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;
  private touchJumpHeld = false;
  private jumpBufferTimer = 0;

  // Orbiting follow camera (multi-touch aware)
  private camYaw = 0;
  private camPitch = 0.52;
  private camDistance = 10.5;
  private readonly canvasPointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;
  private lastPinchMid: { x: number; y: number } | null = null;
  private readonly camTarget = new THREE.Vector3();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly hud: HudCallbacks,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bc8e8);
    this.scene.fog = new THREE.Fog(0x9bc8e8, 42, 118);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      200,
    );

    this.setupLighting();
    this.bindEvents();
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xdff2ff, 0x567247, 1.0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffeed0, 1.65);
    sun.position.set(28, 40, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 4;
    sun.shadow.camera.far = 110;
    const d = 36;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0008;
    this.scene.add(sun);
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    window.addEventListener('keydown', (e) => {
      this.sound.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!this.keys.has(e.code)) {
        if (e.code === 'Space') this.triggerJump();
        if (e.code === 'KeyM') this.meow();
        if (e.code === 'KeyR') this.resetRun();
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.canvasPointers.clear();
      this.lastPinchDist = null;
      this.lastPinchMid = null;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchJumpHeld = false;
    });

    window.addEventListener(
      'pointerdown',
      () => {
        this.sound.unlock();
      },
      { passive: true },
    );

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.canvasPointers.size === 2) {
        this.syncPinchState();
      }
    });

    window.addEventListener('pointermove', (e) => {
      const prev = this.canvasPointers.get(e.pointerId);
      if (!prev) return;

      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      prev.x = e.clientX;
      prev.y = e.clientY;

      if (this.canvasPointers.size === 1) {
        const yawSens = e.pointerType === 'touch' ? 0.0075 : 0.0065;
        const pitchSens = e.pointerType === 'touch' ? 0.0055 : 0.005;
        this.camYaw -= dx * yawSens;
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * pitchSens, 0.22, 1.15);
      } else if (this.canvasPointers.size >= 2) {
        const [a, b] = Array.from(this.canvasPointers.values());
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const midX = (a.x + b.x) * 0.5;
        const midY = (a.y + b.y) * 0.5;

        if (this.lastPinchDist !== null) {
          const deltaDist = dist - this.lastPinchDist;
          this.camDistance = THREE.MathUtils.clamp(
            this.camDistance - deltaDist * 0.035,
            5.5,
            20,
          );
        }
        if (this.lastPinchMid !== null) {
          const mdx = midX - this.lastPinchMid.x;
          const mdy = midY - this.lastPinchMid.y;
          this.camYaw -= mdx * 0.005;
          this.camPitch = THREE.MathUtils.clamp(this.camPitch + mdy * 0.004, 0.22, 1.15);
        }
        this.lastPinchDist = dist;
        this.lastPinchMid = { x: midX, y: midY };
      }
    });

    const onPointerEnd = (e: PointerEvent): void => {
      if (!this.canvasPointers.delete(e.pointerId)) return;
      if (this.canvasPointers.size >= 2) {
        this.syncPinchState();
      } else {
        this.lastPinchDist = null;
        this.lastPinchMid = null;
      }
    };
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.camDistance = THREE.MathUtils.clamp(
          this.camDistance + e.deltaY * 0.008,
          5.5,
          20,
        );
      },
      { passive: false },
    );
  }

  async init(onProgress?: (loaded: number, total: number) => void): Promise<void> {
    const assets = new AssetLibrary();
    await assets.loadAll(onProgress);

    this.city = buildCity(assets);
    this.scene.add(this.city.group);
    this.scene.add(this.kitty.root);

    this.resetRun();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private syncPinchState(): void {
    const [a, b] = Array.from(this.canvasPointers.values());
    if (!a || !b) {
      this.lastPinchDist = null;
      this.lastPinchMid = null;
      return;
    }
    this.lastPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
    this.lastPinchMid = { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
  }

  setTouchMove(x: number, z: number): void {
    this.touchMoveX = x;
    this.touchMoveZ = z;
  }

  setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  setTouchJumpHeld(held: boolean): void {
    this.touchJumpHeld = held;
  }

  triggerJump(): void {
    this.jumpBufferTimer = 0.14;
  }

  meow(): void {
    this.kitty.triggerMeow();
    this.sound.playMeow();
  }

  toggleMute(): boolean {
    return this.sound.toggleMute();
  }

  resetRun(): void {
    this.kitty.root.position.copy(this.city.spawnPoint);
    this.velocity.set(0, 0, 0);
    this.isGrounded = true;
    this.facingYaw = Math.PI;
    this.kitty.root.rotation.y = this.facingYaw;
    this.camYaw = 0;
    this.camTarget.copy(this.city.spawnPoint);

    this.collectedCount = 0;
    this.runTimer = 0;
    this.runFinished = false;

    for (const coin of this.city.coins) {
      coin.collected = false;
      coin.mesh.visible = true;
    }

    this.hud.onCoinsChanged(0, this.city.coins.length);
    this.hud.onTimerChanged(0);
  }

  private spawnSparkles(origin: THREE.Vector3): void {
    for (let i = 0; i < 10; i++) {
      const mesh = new THREE.Mesh(this.sparkleGeo, this.sparkleMat);
      mesh.position.copy(origin);
      const angle = (i / 10) * Math.PI * 2;
      const speed = 2.2 + Math.random() * 2.2;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        2.6 + Math.random() * 2.4,
        Math.sin(angle) * speed,
      );
      this.scene.add(mesh);
      this.sparkles.push({ mesh, vel, life: 0.6 });
    }
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsedTime += dt;

    this.updateKitty(dt);
    this.updateCoins(dt);
    this.updateClouds(dt);
    this.updateSparkles(dt);
    this.updateCamera(dt);

    if (!this.runFinished) {
      this.runTimer += dt;
      this.hud.onTimerChanged(this.runTimer);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private updateKitty(dt: number): void {
    let kbX = 0;
    let kbZ = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kbZ -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kbZ += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kbX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kbX += 1;

    if (kbX !== 0 || kbZ !== 0) {
      const kbLen = Math.hypot(kbX, kbZ);
      kbX /= kbLen;
      kbZ /= kbLen;
    }

    let inputX = kbX + this.touchMoveX;
    let inputZ = kbZ + this.touchMoveZ;
    let inputMag = Math.hypot(inputX, inputZ);
    if (inputMag > 1) {
      inputX /= inputMag;
      inputZ /= inputMag;
      inputMag = 1;
    }

    const sprinting =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;
    const maxSpeed = sprinting ? 10.5 : 6.5;

    const moveDir = new THREE.Vector3();
    if (inputMag > 0.001) {
      // Move relative to camera horizontal heading
      const forward = new THREE.Vector3(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw));
      const right = new THREE.Vector3(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw));
      moveDir.addScaledVector(forward, -inputZ).addScaledVector(right, inputX).normalize();

      const targetYaw = Math.atan2(moveDir.x, moveDir.z);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 13);
    }

    const targetVx = moveDir.x * maxSpeed * inputMag;
    const targetVz = moveDir.z * maxSpeed * inputMag;
    const accel = this.isGrounded ? 15 : 6;
    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, Math.min(1, dt * accel));
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, Math.min(1, dt * accel));

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    const wantsJump =
      this.jumpBufferTimer > 0 || this.keys.has('Space') || this.touchJumpHeld;
    if (wantsJump && this.isGrounded) {
      this.velocity.y = 8.4;
      this.isGrounded = false;
      this.jumpBufferTimer = 0;
      this.sound.playJump();
    }

    // Gravity
    this.velocity.y -= 23 * dt;

    const pos = this.kitty.root.position;
    const prevY = pos.y;
    pos.x += this.velocity.x * dt;
    pos.z += this.velocity.z * dt;
    pos.y += this.velocity.y * dt;

    // Clamp to city bounds
    const limit = this.city.worldHalfSize;
    pos.x = THREE.MathUtils.clamp(pos.x, -limit, limit);
    pos.z = THREE.MathUtils.clamp(pos.z, -limit, limit);

    // Resolve circle-vs-AABB collisions against walls, buildings, and climbable platforms
    let supportY = GROUND_Y;
    for (const box of this.city.colliders) {
      const closestX = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < this.kittyRadius * this.kittyRadius) {
        // Climbable platform (crates, barrels, town fountain): stand on top if above rim
        if (
          box.topY < Infinity &&
          (prevY >= box.topY - 0.25 || (this.velocity.y <= 0 && pos.y >= box.topY - 0.22))
        ) {
          supportY = Math.max(supportY, box.topY);
          continue;
        }
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = this.kittyRadius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // Center inside box fallback
          pos.z = box.maxZ + this.kittyRadius;
        }
      }
    }

    if (pos.y <= supportY) {
      pos.y = supportY;
      if (this.velocity.y < 0) this.velocity.y = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    this.kitty.root.rotation.y = this.facingYaw;
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.kitty.update(dt, horizontalSpeed, this.isGrounded, this.elapsedTime);
  }

  private updateCoins(dt: number): void {
    const kittyPos = this.kitty.root.position;
    for (const coin of this.city.coins) {
      if (coin.collected) continue;
      coin.mesh.rotation.y += dt * 2.4;
      coin.mesh.position.y =
        coin.baseY + Math.sin(this.elapsedTime * 3.1 + coin.phase) * 0.18;

      const dx = kittyPos.x - coin.position.x;
      const dz = kittyPos.z - coin.position.z;
      const dy = kittyPos.y + 0.5 - coin.mesh.position.y;
      if (dx * dx + dz * dz + dy * dy < 1.25 * 1.25) {
        coin.collected = true;
        coin.mesh.visible = false;
        this.collectedCount += 1;
        this.spawnSparkles(coin.mesh.position);
        this.sound.playCoin();
        this.hud.onCoinsChanged(this.collectedCount, this.city.coins.length);

        if (this.collectedCount === this.city.coins.length && !this.runFinished) {
          this.runFinished = true;
          this.sound.playVictory();
          this.hud.onVictory(this.runTimer, this.city.coins.length);
        }
      }
    }
  }

  private updateClouds(dt: number): void {
    for (const cloud of this.city.clouds) {
      cloud.mesh.position.x += cloud.speed * dt;
      if (cloud.mesh.position.x > 44) {
        cloud.mesh.position.x = -44;
      }
      cloud.mesh.position.y =
        cloud.baseY + Math.sin(this.elapsedTime * 0.6 + cloud.mesh.position.z) * 0.25;
    }
  }

  private updateSparkles(dt: number): void {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const p = this.sparkles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.sparkles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 6;
      p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.6));
    }
  }

  private updateCamera(dt: number): void {
    const desiredTarget = new THREE.Vector3(
      this.kitty.root.position.x,
      this.kitty.root.position.y + 1.0,
      this.kitty.root.position.z,
    );
    this.camTarget.lerp(desiredTarget, Math.min(1, dt * 8));

    const horiz = Math.cos(this.camPitch) * this.camDistance;
    const vert = Math.sin(this.camPitch) * this.camDistance;
    const camPos = new THREE.Vector3(
      this.camTarget.x + Math.sin(this.camYaw) * horiz,
      this.camTarget.y + vert,
      this.camTarget.z + Math.cos(this.camYaw) * horiz,
    );

    this.camera.position.copy(camPos);
    this.camera.lookAt(this.camTarget);
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
  }
}
