import * as THREE from 'three';
import { VehicleType } from '../types/traffic';

// Shared low-overhead geometries reused across composite vehicles
const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
wheelGeo.rotateZ(Math.PI / 2);

const tireMat = new THREE.MeshStandardMaterial({
  color: 0x0b1018,
  roughness: 0.92,
  metalness: 0.05,
});

const glassMat = new THREE.MeshStandardMaterial({
  color: 0x0c1e35,
  roughness: 0.12,
  metalness: 0.85,
});

const headlightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
const taillightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
const ambRedMat = new THREE.MeshBasicMaterial({ color: 0xff2233 });
const ambBlueMat = new THREE.MeshBasicMaterial({ color: 0x2288ff });

export interface BuiltVehicle {
  group: THREE.Group;
  redBeacon?: THREE.Mesh;
  blueBeacon?: THREE.Mesh;
}

export function buildVehicleModel(type: VehicleType, bodyColor: number): BuiltVehicle {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.32,
    metalness: 0.65,
  });

  if (type === VehicleType.CAR) {
    // Primary chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 4.0), bodyMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    group.add(chassis);

    // Sculpted cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.05), bodyMat);
    cabin.position.set(0, 1.15, -0.18);
    group.add(cabin);

    // Window band
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.36, 1.88), glassMat);
    glass.position.set(0, 1.16, -0.18);
    group.add(glass);

    // 4 wheels grounded at y = 0
    const wheelOffsets: [number, number][] = [
      [-0.88, 1.25],
      [0.88, 1.25],
      [-0.88, -1.25],
      [0.88, -1.25],
    ];
    for (const [wx, wz] of wheelOffsets) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.36, wz);
      group.add(w);
    }

    // Front headlights (+Z forward)
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headlightMat);
    hlL.position.set(-0.6, 0.62, 2.02);
    const hlR = hlL.clone();
    hlR.position.x = 0.6;
    group.add(hlL, hlR);

    // Rear taillights (-Z)
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.08), taillightMat);
    tlL.position.set(-0.56, 0.64, -2.02);
    const tlR = tlL.clone();
    tlR.position.x = 0.56;
    group.add(tlL, tlR);

    return { group };
  }

  if (type === VehicleType.BUS) {
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.25, 7.2), bodyMat);
    body.position.y = 1.48;
    body.castShadow = true;
    group.add(body);

    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.4,
      metalness: 0.3,
    });
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.22, 7.22), trimMat);
    stripe.position.y = 0.85;
    group.add(stripe);

    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.78, 6.75), glassMat);
    windows.position.y = 1.82;
    group.add(windows);

    // Roof AC pod
    const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 2.2), trimMat);
    ac.position.set(0, 2.74, 0.2);
    group.add(ac);

    // 4 wheels
    for (const [wx, wz] of [
      [-1.15, 2.2],
      [1.15, 2.2],
      [-1.15, -2.2],
      [1.15, -2.2],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.scale.set(1.15, 1.25, 1.25);
      w.position.set(wx, 0.45, wz);
      group.add(w);
    }

    // Lights
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.08), headlightMat);
    hlL.position.set(-0.78, 0.75, 3.62);
    const hlR = hlL.clone();
    hlR.position.x = 0.78;
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.08), taillightMat);
    tlL.position.set(-0.78, 0.78, -3.62);
    const tlR = tlL.clone();
    tlR.position.x = 0.78;
    group.add(hlL, hlR, tlL, tlR);

    return { group };
  }

  if (type === VehicleType.TRUCK) {
    const cabMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.38,
      metalness: 0.55,
    });
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.85, 2.0), cabMat);
    cab.position.set(0, 1.32, 2.0);
    cab.castShadow = true;
    group.add(cab);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 0.14), glassMat);
    windshield.position.set(0, 1.65, 3.0);
    group.add(windshield);

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.4, 4.3), bodyMat);
    cargo.position.set(0, 1.62, -1.25);
    cargo.castShadow = true;
    group.add(cargo);

    // 6 wheels
    for (const [wx, wz] of [
      [-1.06, 2.1],
      [1.06, 2.1],
      [-1.06, -0.8],
      [1.06, -0.8],
      [-1.06, -2.2],
      [1.06, -2.2],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.scale.set(1.1, 1.2, 1.2);
      w.position.set(wx, 0.43, wz);
      group.add(w);
    }

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.08), headlightMat);
    hlL.position.set(-0.75, 0.72, 3.04);
    const hlR = hlL.clone();
    hlR.position.x = 0.75;
    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.08), taillightMat);
    tlL.position.set(-0.75, 0.68, -3.44);
    const tlR = tlL.clone();
    tlR.position.x = 0.75;
    group.add(hlL, hlR, tlL, tlR);

    return { group };
  }

  if (type === VehicleType.MOTORCYCLE) {
    const bikeMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.25,
      metalness: 0.75,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 1.9), bikeMat);
    frame.position.y = 0.58;
    group.add(frame);

    const riderMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.42), riderMat);
    torso.position.set(0, 1.12, -0.1);
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.5 })
    );
    helmet.position.set(0, 1.65, -0.05);
    group.add(torso, helmet);

    const fw = new THREE.Mesh(wheelGeo, tireMat);
    fw.scale.set(0.55, 0.85, 0.85);
    fw.position.set(0, 0.31, 0.78);
    const rw = fw.clone();
    rw.position.z = -0.78;
    group.add(fw, rw);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.08), headlightMat);
    hl.position.set(0, 0.86, 0.98);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), taillightMat);
    tl.position.set(0, 0.8, -0.98);
    group.add(hl, tl);

    return { group };
  }

  // AMBULANCE (Composite hero emergency vehicle)
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.26,
    metalness: 0.35,
  });
  const redStripeMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.3,
    metalness: 0.2,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.45,
  });

  // Medical box compartment
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.05, 3.6), whiteMat);
  box.position.set(0, 1.48, -0.85);
  box.castShadow = true;
  group.add(box);

  // Red reflective emergency stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.28, 3.64), redStripeMat);
  stripe.position.set(0, 1.25, -0.85);
  group.add(stripe);

  // Side medical crosses
  const crossV = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.72, 0.22), redStripeMat);
  crossV.position.set(0, 1.75, -0.85);
  const crossH = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.22, 0.72), redStripeMat);
  crossH.position.set(0, 1.75, -0.85);
  group.add(crossV, crossH);

  // Front cab
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.48, 1.75), whiteMat);
  cab.position.set(0, 1.18, 1.72);
  cab.castShadow = true;
  group.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.56, 0.14), glassMat);
  windshield.position.set(0, 1.56, 2.6);
  group.add(windshield);

  // Flashing roof emergency lightbar
  const barBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.14, 0.48),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 })
  );
  barBase.position.set(0, 2.58, 0.6);
  group.add(barBase);

  const redBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.24, 0.36),
    ambRedMat.clone()
  );
  redBeacon.position.set(-0.48, 2.7, 0.6);
  const blueBeacon = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.24, 0.36),
    ambBlueMat.clone()
  );
  blueBeacon.position.set(0.48, 2.7, 0.6);
  group.add(redBeacon, blueBeacon);

  // Wheels
  for (const [wx, wz] of [
    [-1.08, 1.7],
    [1.08, 1.7],
    [-1.08, -1.65],
    [1.08, -1.65],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.scale.set(1.15, 1.25, 1.25);
    w.position.set(wx, 0.44, wz);
    group.add(w);
  }

  // Bright headlights
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.08), headlightMat);
  hlL.position.set(-0.74, 0.78, 2.62);
  const hlR = hlL.clone();
  hlR.position.x = 0.74;
  group.add(hlL, hlR);

  return { group, redBeacon, blueBeacon };
}

export interface TrafficSignalRig {
  group: THREE.Group;
  nsGreen: THREE.MeshBasicMaterial;
  nsYellow: THREE.MeshBasicMaterial;
  nsRed: THREE.MeshBasicMaterial;
  ewGreen: THREE.MeshBasicMaterial;
  ewYellow: THREE.MeshBasicMaterial;
  ewRed: THREE.MeshBasicMaterial;
}

export function buildIntersectionSignalRig(): TrafficSignalRig {
  const group = new THREE.Group();

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.8,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.5,
    metalness: 0.6,
  });

  const nsGreen = new THREE.MeshBasicMaterial({ color: 0x22c55e });
  const nsYellow = new THREE.MeshBasicMaterial({ color: 0x2b2410 });
  const nsRed = new THREE.MeshBasicMaterial({ color: 0x2d1111 });

  const ewGreen = new THREE.MeshBasicMaterial({ color: 0x112b18 });
  const ewYellow = new THREE.MeshBasicMaterial({ color: 0x2b2410 });
  const ewRed = new THREE.MeshBasicMaterial({ color: 0xef4444 });

  const addPole = (
    px: number,
    pz: number,
    armDirX: number,
    armDirZ: number,
    axis: 'NS' | 'EW'
  ) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 5.4, 8), poleMat);
    post.position.set(px, 2.7, pz);
    group.add(post);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(armDirX) * 3.8 + 0.18, 0.16, Math.abs(armDirZ) * 3.8 + 0.18), poleMat);
    arm.position.set(px + armDirX * 1.9, 5.2, pz + armDirZ * 1.9);
    group.add(arm);

    const hx = px + armDirX * 3.0;
    const hz = pz + armDirZ * 3.0;
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(axis === 'NS' ? 0.58 : 0.42, 1.48, axis === 'NS' ? 0.42 : 0.58),
      housingMat
    );
    box.position.set(hx, 4.95, hz);
    group.add(box);

    const rMat = axis === 'NS' ? nsRed : ewRed;
    const yMat = axis === 'NS' ? nsYellow : ewYellow;
    const gMat = axis === 'NS' ? nsGreen : ewGreen;

    const lensGeo = new THREE.SphereGeometry(0.18, 8, 8);
    const lRed = new THREE.Mesh(lensGeo, rMat);
    const lYel = new THREE.Mesh(lensGeo, yMat);
    const lGrn = new THREE.Mesh(lensGeo, gMat);
    lRed.position.set(hx, 5.38, hz);
    lYel.position.set(hx, 4.95, hz);
    lGrn.position.set(hx, 4.52, hz);
    // slight offset along axis so lenses show prominently from both sides
    const scaleBias = axis === 'NS' ? [1.0, 1.0, 1.55] : [1.55, 1.0, 1.0];
    lRed.scale.set(scaleBias[0], scaleBias[1], scaleBias[2]);
    lYel.scale.set(scaleBias[0], scaleBias[1], scaleBias[2]);
    lGrn.scale.set(scaleBias[0], scaleBias[1], scaleBias[2]);

    group.add(lRed, lYel, lGrn);
  };

  // Place 4 signal heads neatly on the 4 corners of the intersection
  addPole(-5.2, -5.2, 1, 0, 'NS');
  addPole(5.2, 5.2, -1, 0, 'NS');
  addPole(5.2, -5.2, 0, 1, 'EW');
  addPole(-5.2, 5.2, 0, -1, 'EW');

  return { group, nsGreen, nsYellow, nsRed, ewGreen, ewYellow, ewRed };
}

export interface AgentNodeRig {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  ringOuter: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  pulseRing: THREE.Mesh;
  pulseMat: THREE.MeshBasicMaterial;
  selectionRing: THREE.Mesh;
  pickProxy: THREE.Mesh;
}

export function buildAgentNodeRig(agentId: string): AgentNodeRig {
  const group = new THREE.Group();

  // Subtle vertical light tether from intersection center to AI agent floating node
  const tether = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.14, 11.2, 8),
    new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  tether.position.y = 5.6;
  group.add(tether);

  // Floating octahedron AI core
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.15,
    roughness: 0.15,
    metalness: 0.85,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), coreMat);
  core.position.y = 11.4;
  group.add(core);

  // Orbital rotating ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.08, 8, 28), ringMat);
  ringOuter.position.y = 11.4;
  ringOuter.rotation.x = Math.PI / 2;
  group.add(ringOuter);

  // Ground-level expanding decision pulse ring
  const pulseMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pulseRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.1, 32), pulseMat);
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.22;
  group.add(pulseRing);

  // Highlight ring when user selects this intersection
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 6.45, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.26;
  selectionRing.visible = false;
  group.add(selectionRing);

  // Invisible generous raycast hit box for effortless intersection clicking
  const pickProxy = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 16, 10.5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  pickProxy.position.y = 8;
  pickProxy.userData = { agentId };
  pickProxy.layers.set(1);
  group.add(pickProxy);

  return { group, core, coreMat, ringOuter, ringMat, pulseRing, pulseMat, selectionRing, pickProxy };
}
