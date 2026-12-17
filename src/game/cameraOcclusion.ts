export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface CameraBlockerBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
  /** Ignored while the player is inside this enterable building (indoor cutaway handles it). */
  buildingIndex?: number;
}

export interface CameraOcclusionOptions {
  /** Minimum allowed camera distance from target so the camera never clips inside the player. */
  minDistance?: number;
  /** Extra padding pushed forward in front of the hit wall to protect the camera near plane. */
  wallMargin?: number;
  /** Slight box inflation radius simulating a camera probe sphere against wall corners. */
  probeRadius?: number;
}

/**
 * Exact 3D slab ray-vs-AABB intersection returning the nearest positive entry distance `t`
 * along `origin + dir * t` (where `dir` is unit-length), or `null` if no hit within `[0, maxDist]`.
 */
export function intersectRayAABB(
  origin: Vec3Like,
  dir: Vec3Like,
  maxDist: number,
  box: CameraBlockerBox,
  pad = 0,
): number | null {
  const minX = box.minX - pad;
  const maxX = box.maxX + pad;
  const minY = box.minY - pad;
  const maxY = box.maxY + pad;
  const minZ = box.minZ - pad;
  const maxZ = box.maxZ + pad;

  let tMin = 0;
  let tMax = maxDist;

  // X slab
  if (Math.abs(dir.x) < 1e-8) {
    if (origin.x < minX || origin.x > maxX) return null;
  } else {
    const inv = 1 / dir.x;
    let t1 = (minX - origin.x) * inv;
    let t2 = (maxX - origin.x) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  // Y slab
  if (Math.abs(dir.y) < 1e-8) {
    if (origin.y < minY || origin.y > maxY) return null;
  } else {
    const inv = 1 / dir.y;
    let t1 = (minY - origin.y) * inv;
    let t2 = (maxY - origin.y) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  // Z slab
  if (Math.abs(dir.z) < 1e-8) {
    if (origin.z < minZ || origin.z > maxZ) return null;
  } else {
    const inv = 1 / dir.z;
    let t1 = (minZ - origin.z) * inv;
    let t2 = (maxZ - origin.z) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  // Only treat walls strictly in front of the origin along the camera ray as occluders
  // (avoids collapsing the camera when the player brushes right against an exterior wall).
  return tMin > 0.01 ? tMin : null;
}

/**
 * Spring-arm camera occlusion solver: casts a 3D ray from `target` toward the desired camera
 * position and pulls the camera smoothly in front of any city wall, tower, or building blocking
 * the player's view (while skipping the active shop interior handled by wall cutaway).
 */
export function computeOccludedCameraDistance(
  target: Vec3Like,
  unitDirToCamera: Vec3Like,
  desiredDistance: number,
  blockers: readonly CameraBlockerBox[],
  activeBuildingIndex = -1,
  options: CameraOcclusionOptions = {},
): number {
  const minDistance = options.minDistance ?? 2.3;
  const wallMargin = options.wallMargin ?? 0.45;
  const probeRadius = options.probeRadius ?? 0.28;

  let bestDist = desiredDistance;
  for (let i = 0; i < blockers.length; i++) {
    const b = blockers[i];
    if (b.buildingIndex !== undefined && b.buildingIndex === activeBuildingIndex) {
      continue;
    }
    const hit = intersectRayAABB(target, unitDirToCamera, bestDist, b, probeRadius);
    if (hit !== null) {
      const pulled = Math.max(minDistance, hit - wallMargin);
      if (pulled < bestDist) {
        bestDist = pulled;
      }
    }
  }
  return bestDist;
}
