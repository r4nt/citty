import { describe, expect, it } from 'vitest';
import {
  CameraBlockerBox,
  computeOccludedCameraDistance,
  findOccludingBlockerIndices,
  intersectRayAABB,
} from '../cameraOcclusion';

describe('3D Spring-Arm Camera Wall Occlusion', () => {
  const wallBox: CameraBlockerBox = {
    minX: -2,
    maxX: 2,
    minZ: 4,
    maxZ: 8,
    minY: 0,
    maxY: 6,
  };

  it('keeps full desired camera distance on an open street with no obstructing walls', () => {
    const dist = computeOccludedCameraDistance(
      { x: 0, y: 1.2, z: 0 },
      { x: 0, y: 0.45, z: -0.893 }, // camera behind looking North (away from wall at z=4..8)
      10.5,
      [wallBox],
    );
    expect(dist).toBe(10.5);
  });

  it('pulls the camera cleanly in front of a city wall blocking the sightline', () => {
    const pitch = 0.52;
    const dir = { x: 0, y: Math.sin(pitch), z: Math.cos(pitch) };
    const dist = computeOccludedCameraDistance(
      { x: 0, y: 1.2, z: 0 },
      dir,
      10.5,
      [wallBox],
    );
    // Wall front face is at z = 4.0 (minus 0.28 probe = 3.72); ray reaches z=3.72 at t = 3.72 / cos(0.52) ≈ 4.28
    expect(dist).toBeLessThan(4.1);
    expect(dist).toBeGreaterThanOrEqual(2.3);
    // Resulting camera Z stays strictly in front of wall face z = 4.0!
    expect(dir.z * dist).toBeLessThan(wallBox.minZ);
  });

  it('lets high camera rays pass cleanly over low walls without unnecessary zoom-in', () => {
    const lowWall: CameraBlockerBox = {
      minX: -2,
      maxX: 2,
      minZ: 4,
      maxZ: 8,
      minY: 0,
      maxY: 2.2,
    };
    const pitch = 0.85; // high pitch -> at z=4, ray y = 1.2 + 4*tan(0.85) ≈ 5.75 >> 2.2
    const dir = { x: 0, y: Math.sin(pitch), z: Math.cos(pitch) };
    const dist = computeOccludedCameraDistance({ x: 0, y: 1.2, z: 0 }, dir, 10.5, [lowWall]);
    expect(dist).toBe(10.5);
  });

  it('blocks camera outside an enterable shop, but skips it when kitty is inside (cutaway active)', () => {
    const shopBox: CameraBlockerBox = {
      minX: -6,
      maxX: 6,
      minZ: 3,
      maxZ: 11,
      minY: 0,
      maxY: 9,
      buildingIndex: 2,
    };
    const dir = { x: 0, y: 0.45, z: Math.sqrt(1 - 0.45 * 0.45) };

    // Outside shop (activeBuildingIndex = -1): shop exterior wall pulls camera forward!
    const outsideDist = computeOccludedCameraDistance(
      { x: 0, y: 1.2, z: 0 },
      dir,
      10.5,
      [shopBox],
      -1,
    );
    expect(outsideDist).toBeLessThan(3.5);

    // Inside shop 2 (activeBuildingIndex = 2): skipped so stable indoor wall-cutaway handles view!
    const insideDist = computeOccludedCameraDistance(
      { x: 0, y: 1.2, z: 0 },
      dir,
      9.2,
      [shopBox],
      2,
    );
    expect(insideDist).toBe(9.2);
  });

  it('clamps to minDistance when squeezed right next to a wall and handles overhead gatehouse lintels', () => {
    const closeWall: CameraBlockerBox = {
      minX: -3,
      maxX: 3,
      minZ: 1.0,
      maxZ: 5.0,
      minY: 0,
      maxY: 8,
    };
    const dir = { x: 0, y: 0.3, z: Math.sqrt(1 - 0.09) };
    const dist = computeOccludedCameraDistance({ x: 0, y: 1.2, z: 0 }, dir, 10.5, [closeWall], -1, {
      minDistance: 2.3,
    });
    expect(dist).toBe(2.3);

    // Overhead gatehouse arch (minY = 3.4, maxY = 9.6) blocks high camera rays
    const lintel: CameraBlockerBox = {
      minX: -2,
      maxX: 2,
      minZ: 2,
      maxZ: 6,
      minY: 3.4,
      maxY: 9.6,
    };
    const highDir = { x: 0, y: 0.7, z: Math.sqrt(1 - 0.49) };
    expect(intersectRayAABB({ x: 0, y: 1.2, z: 0 }, highDir, 10.5, lintel, 0.25)).not.toBeNull();
  });

  it('catches walls even when kitty hugs within probeRadius (0.1 m) and flags them for sightline cutaway', () => {
    const sidewalkWall: CameraBlockerBox = {
      minX: -3,
      maxX: 3,
      minZ: 0.1, // kitty at z=0 is only 0.1 m from wall face (< probeRadius 0.2)!
      maxZ: 4.1,
      minY: 0,
      maxY: 8,
    };
    const pitch = 0.52;
    const dir = { x: 0, y: Math.sin(pitch), z: Math.cos(pitch) };
    const dist = computeOccludedCameraDistance({ x: 0, y: 1.2, z: 0 }, dir, 10.5, [sidewalkWall]);
    // Must pull all the way in to minDistance (never ignore the wall and stay at 10.5!)
    expect(dist).toBe(1.65);

    // Because camera at dist=1.65 still sits inside the wall (z=1.43 in [0.1..4.1]), Layer 2 cutaway flags it!
    const camPos = { x: dir.x * dist, y: 1.2 + dir.y * dist, z: dir.z * dist };
    const occluded = findOccludingBlockerIndices({ x: 0, y: 1.2, z: 0 }, camPos, [sidewalkWall]);
    expect(occluded).toEqual([0]);
  });

  it('never jerks zoom on cutawayOnly trees/arches, yet hides them when blocking sightline', () => {
    const tree: CameraBlockerBox = {
      minX: -1.35,
      maxX: 1.35,
      minZ: 3.0,
      maxZ: 5.7,
      minY: 0.8,
      maxY: 7.2,
      cutawayOnly: true,
    };
    const pitch = 0.52;
    const dir = { x: 0, y: Math.sin(pitch), z: Math.cos(pitch) };
    expect(computeOccludedCameraDistance({ x: 0, y: 1.2, z: 0 }, dir, 10.5, [tree])).toBe(10.5);

    const camPos = { x: dir.x * 10.5, y: 1.2 + dir.y * 10.5, z: dir.z * 10.5 };
    expect(findOccludingBlockerIndices({ x: 0, y: 1.2, z: 0 }, camPos, [tree])).toEqual([0]);
  });
});
