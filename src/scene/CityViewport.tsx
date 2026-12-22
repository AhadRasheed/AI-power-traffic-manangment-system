import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AMBULANCE_WAYPOINTS,
  AGENT_BY_ID,
  BLOCK_SIZE,
  CITY_AGENTS,
  COMM_EDGES,
  GRID_SIZE,
  ROAD_WIDTH,
  WORLD_HALF_EXTENT,
  gridIndexToCoord,
} from '../simulation/cityConfig';
import { TrafficSimulationEngine } from '../simulation/trafficEngine';
import { CameraPreset, SignalPhase } from '../types/traffic';
import {
  AgentNodeRig,
  BuiltVehicle,
  TrafficSignalRig,
  buildAgentNodeRig,
  buildIntersectionSignalRig,
  buildVehicleModel,
} from './modelBuilders';
import { createCityTexturePack } from './proceduralTextures';

interface CityViewportProps {
  engine: TrafficSimulationEngine;
  selectedAgentId: string | null;
  onSelectAgent: (agentId: string) => void;
  cameraPreset: CameraPreset;
  zoomTrigger: { dir: 'in' | 'out'; seq: number } | null;
  showCommNetwork: boolean;
  onAmbulanceDetectedClick?: () => void;
}

// Reusable scratch math objects to prevent GC churn in the animation loop
const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _tmpMatrix = new THREE.Matrix4();
const _dummy = new THREE.Object3D();

const SIGNAL_GREEN = 0x22c55e;
const SIGNAL_GREEN_DIM = 0x0d2616;
const SIGNAL_YELLOW = 0xf59e0b;
const SIGNAL_YELLOW_DIM = 0x2b1e0a;
const SIGNAL_RED = 0xef4444;
const SIGNAL_RED_DIM = 0x2b0e0e;

const NODE_CYAN = 0x22d3ee;
const NODE_CYAN_EM = 0x0ea5e9;
const NODE_AMBER = 0xf59e0b;
const NODE_AMBER_EM = 0xd97706;
const NODE_RED = 0xef4444;
const NODE_RED_EM = 0xdc2626;

export const CityViewport: React.FC<CityViewportProps> = ({
  engine,
  selectedAgentId,
  onSelectAgent,
  cameraPreset,
  zoomTrigger,
  showCommNetwork,
  onAmbulanceDetectedClick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bboxRef = useRef<HTMLDivElement | null>(null);
  const bboxLabelRef = useRef<HTMLSpanElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Refs to read live React props inside the single WebGL lifecycle effect
  const selectedIdRef = useRef<string | null>(selectedAgentId);
  const onSelectRef = useRef(onSelectAgent);
  const cameraPresetRef = useRef(cameraPreset);
  const showCommRef = useRef(showCommNetwork);
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(98, 74, 118),
    target: new THREE.Vector3(0, 0, 0),
  });

  useEffect(() => {
    selectedIdRef.current = selectedAgentId;
  }, [selectedAgentId]);

  useEffect(() => {
    onSelectRef.current = onSelectAgent;
  }, [onSelectAgent]);

  useEffect(() => {
    showCommRef.current = showCommNetwork;
  }, [showCommNetwork]);

  // Trigger smooth camera preset glides
  useEffect(() => {
    cameraPresetRef.current = cameraPreset;
    const t = camTransitionRef.current;

    if (cameraPreset === CameraPreset.OVERVIEW) {
      t.pos.set(96, 72, 116);
      t.target.set(0, 2, 0);
      t.active = true;
    } else if (cameraPreset === CameraPreset.ISOMETRIC) {
      t.pos.set(112, 82, 112);
      t.target.set(0, 0, 0);
      t.active = true;
    } else if (cameraPreset === CameraPreset.TOP_DOWN) {
      t.pos.set(0, 178, 18);
      t.target.set(0, 0, 0);
      t.active = true;
    } else if (cameraPreset === CameraPreset.STREET) {
      t.pos.set(24, 15, 42);
      t.target.set(-4, 4, -8);
      t.active = true;
    } else if (cameraPreset === CameraPreset.FOCUS_AGENT && selectedAgentId) {
      const cfg = AGENT_BY_ID.get(selectedAgentId);
      if (cfg) {
        t.pos.set(cfg.x + 26, 28, cfg.z + 32);
        t.target.set(cfg.x, 4, cfg.z);
        t.active = true;
      }
    } else if (cameraPreset === CameraPreset.FOLLOW_AMBULANCE) {
      t.active = false; // dynamic chase inside loop
    }
  }, [cameraPreset, selectedAgentId]);

  // Handle zoom in / zoom out button triggers
  const zoomSeqRef = useRef<number>(0);
  const zoomRequestRef = useRef<'in' | 'out' | null>(null);
  useEffect(() => {
    if (zoomTrigger && zoomTrigger.seq !== zoomSeqRef.current) {
      zoomSeqRef.current = zoomTrigger.seq;
      zoomRequestRef.current = zoomTrigger.dir;
    }
  }, [zoomTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard per Three.js directive
    const isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x040914);
    scene.fog = new THREE.FogExp2(0x040914, 0.0031);

    // Mandatory studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 580);
    camera.position.set(96, 72, 116);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.12;
    controls.minPolarAngle = 0.16;
    controls.minDistance = 24;
    controls.maxDistance = 260;
    controls.target.set(0, 2, 0);
    controls.update();

    const cancelAutoCam = () => {
      camTransitionRef.current.active = false;
    };
    controls.addEventListener('start', cancelAutoCam);

    // Lighting rig: warm key + cool hemisphere + electric blue rim
    const hemiLight = new THREE.HemisphereLight(0x3b82f6, 0x0b1220, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.85);
    keyLight.position.set(85, 130, 75);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 340;
    const sd = 115;
    keyLight.shadow.camera.left = -sd;
    keyLight.shadow.camera.right = sd;
    keyLight.shadow.camera.top = sd;
    keyLight.shadow.camera.bottom = -sd;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 0.85);
    rimLight.position.set(-90, 55, -100);
    scene.add(rimLight);

    // Procedural PBR textures
    const textures = createCityTexturePack(renderer.capabilities.getMaxAnisotropy());

    // Extended outdoor ground plane (prevents floating void)
    const groundMat = new THREE.MeshStandardMaterial({
      map: textures.groundGrid,
      roughness: 0.9,
      metalness: 0.15,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.06;
    ground.receiveShadow = true;
    scene.add(ground);

    // Build interconnected 5x5 road network
    const roadGroup = new THREE.Group();
    const roadMat = new THREE.MeshStandardMaterial({
      map: textures.roadAsphalt,
      roughness: 0.82,
      metalness: 0.1,
    });
    const laneLineMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 });
    const yellowDashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.6 });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x162235,
      roughness: 0.85,
      metalness: 0.12,
    });

    const roadLen = WORLD_HALF_EXTENT * 2;
    for (let i = 0; i < GRID_SIZE; i++) {
      const coord = gridIndexToCoord(i);

      // North-South road (runs along Z at x = coord)
      const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, roadLen), roadMat);
      nsRoad.rotation.x = -Math.PI / 2;
      nsRoad.position.set(coord, 0.01, 0);
      nsRoad.receiveShadow = true;
      roadGroup.add(nsRoad);

      // East-West road (runs along X at z = coord)
      const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, ROAD_WIDTH), roadMat);
      ewRoad.rotation.x = -Math.PI / 2;
      ewRoad.position.set(0, 0.015, coord);
      ewRoad.receiveShadow = true;
      roadGroup.add(ewRoad);

      // Subtle dashed lane divider lines along roads
      const nsDiv = new THREE.Mesh(new THREE.PlaneGeometry(0.16, roadLen), yellowDashMat);
      nsDiv.rotation.x = -Math.PI / 2;
      nsDiv.position.set(coord, 0.03, 0);
      roadGroup.add(nsDiv);

      const ewDiv = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, 0.16), yellowDashMat);
      ewDiv.rotation.x = -Math.PI / 2;
      ewDiv.position.set(0, 0.032, coord);
      roadGroup.add(ewDiv);

      // Electric curb accent strips
      for (const side of [-1, 1]) {
        const curbNS = new THREE.Mesh(new THREE.PlaneGeometry(0.12, roadLen), laneLineMat);
        curbNS.rotation.x = -Math.PI / 2;
        curbNS.position.set(coord + side * (ROAD_WIDTH / 2 + 0.08), 0.03, 0);
        roadGroup.add(curbNS);

        const curbEW = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, 0.12), laneLineMat);
        curbEW.rotation.x = -Math.PI / 2;
        curbEW.position.set(0, 0.032, coord + side * (ROAD_WIDTH / 2 + 0.08));
        roadGroup.add(curbEW);
      }
    }

    // Pedestrian crosswalk intersection tiles
    const crosswalkMat = new THREE.MeshStandardMaterial({
      map: textures.crosswalk,
      roughness: 0.78,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const cwGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 0.8, ROAD_WIDTH + 0.8);
    for (const a of CITY_AGENTS) {
      const tile = new THREE.Mesh(cwGeo, crosswalkMat);
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(a.x, 0.04, a.z);
      tile.receiveShadow = true;
      roadGroup.add(tile);
    }
    scene.add(roadGroup);

    // City blocks, skyscrapers, hospital & medical tower, trees, and streetlights
    const cityGroup = new THREE.Group();
    const towerMatA = new THREE.MeshStandardMaterial({
      map: textures.towerFacadeA,
      emissiveMap: textures.towerEmissiveA,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.9,
      roughness: 0.28,
      metalness: 0.72,
    });
    const towerMatB = new THREE.MeshStandardMaterial({
      map: textures.towerFacadeB,
      emissiveMap: textures.towerEmissiveB,
      emissive: new THREE.Color(0xfbbf24),
      emissiveIntensity: 0.55,
      roughness: 0.45,
      metalness: 0.42,
    });
    const crownMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const podiumMat = new THREE.MeshStandardMaterial({
      color: 0x101d32,
      roughness: 0.65,
      metalness: 0.35,
    });

    const treePositions: [number, number, number][] = [];
    const lampPositions: [number, number][] = [];

    // Populate blocks between intersections (4x4 interior + ring)
    for (let r = -1; r < GRID_SIZE; r++) {
      for (let c = -1; c < GRID_SIZE; c++) {
        // Skip far outer corner voids sparingly for nicer silhouette
        const bx = gridIndexToCoord(c) + BLOCK_SIZE / 2;
        const bz = gridIndexToCoord(r) + BLOCK_SIZE / 2;
        const isInterior = r >= 0 && r < GRID_SIZE - 1 && c >= 0 && c < GRID_SIZE - 1;
        const distFromCenter = Math.hypot(bx, bz);

        // Raised sidewalk plaza pad
        const padSize = BLOCK_SIZE - ROAD_WIDTH - 1.2;
        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(padSize, 0.28, padSize),
          sidewalkMat
        );
        pad.position.set(bx, 0.14, bz);
        pad.receiveShadow = true;
        cityGroup.add(pad);

        // Corner streetlights
        if (isInterior) {
          const lo = padSize / 2 - 0.7;
          lampPositions.push([bx - lo, bz - lo], [bx + lo, bz + lo]);
        }

        // Special Hospital District landmark (row 3, col 0 near AGENT_22)
        if (r === 3 && c === 0) {
          const hBase = new THREE.Mesh(
            new THREE.BoxGeometry(16, 11, 14),
            new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.45, metalness: 0.2 })
          );
          hBase.position.set(bx, 5.7, bz);
          hBase.castShadow = true;
          cityGroup.add(hBase);

          const hWing = new THREE.Mesh(
            new THREE.BoxGeometry(9, 17, 9),
            new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 })
          );
          hWing.position.set(bx - 1.5, 8.7, bz - 1);
          hWing.castShadow = true;
          cityGroup.add(hWing);

          // Glowing red medical cross beacon on roof
          const medMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
          const cV = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 5.2), medMat);
          cV.position.set(bx - 1.5, 17.5, bz - 1);
          const cH = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.6, 1.4), medMat);
          cH.position.set(bx - 1.5, 17.5, bz - 1);
          cityGroup.add(cV, cH);
          continue;
        }

        // East Medical Tower near AGENT_15
        if (r === 1 && c === 4) {
          const tBase = new THREE.Mesh(
            new THREE.BoxGeometry(14, 22, 14),
            new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.5 })
          );
          tBase.position.set(bx, 11.2, bz);
          cityGroup.add(tBase);
          const beacon = new THREE.Mesh(
            new THREE.BoxGeometry(14.3, 0.6, 14.3),
            new THREE.MeshBasicMaterial({ color: 0xef4444 })
          );
          beacon.position.set(bx, 22.1, bz);
          cityGroup.add(beacon);
          continue;
        }

        // Central Civic Park plaza for breathability & visual clarity
        if (r === 1 && c === 1) {
          const grass = new THREE.Mesh(
            new THREE.BoxGeometry(padSize - 2.4, 0.16, padSize - 2.4),
            new THREE.MeshStandardMaterial({ color: 0x0d3328, roughness: 0.92, metalness: 0.05 })
          );
          grass.position.set(bx, 0.34, bz);
          cityGroup.add(grass);
          // Central smart-city monument ring
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(4.2, 0.25, 10, 32),
            new THREE.MeshStandardMaterial({
              color: 0x0ea5e9,
              emissive: 0x0284c7,
              emissiveIntensity: 1.2,
              roughness: 0.2,
              metalness: 0.8,
            })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(bx, 0.7, bz);
          cityGroup.add(ring);
          for (const [tx, tz] of [
            [-6.5, -6.5],
            [6.5, -6.5],
            [-6.5, 6.5],
            [6.5, 6.5],
            [0, -7.2],
            [0, 7.2],
          ]) {
            treePositions.push([bx + tx, 0.4, bz + tz]);
          }
          continue;
        }

        // Deterministic skyscraper / commercial / residential cluster
        const seed = Math.abs((r + 3) * 31 + (c + 5) * 17);
        const subCount = isInterior ? 2 : 1;
        for (let s = 0; s < subCount; s++) {
          const hFactor = Math.max(0.35, 1.35 - distFromCenter / 120);
          const isGlass = (seed + s) % 3 !== 0;
          const bw = 6.2 + ((seed + s * 5) % 4) * 1.1;
          const bd = 6.0 + ((seed + s * 7) % 4) * 1.1;
          const bh = (11 + ((seed * 13 + s * 19) % 24)) * hFactor;

          const ox = subCount === 2 ? (s === 0 ? -4.2 : 4.2) : 0;
          const oz = subCount === 2 ? (s === 0 ? -3.2 : 3.2) : 0;

          // Podium base
          const podium = new THREE.Mesh(
            new THREE.BoxGeometry(bw + 1.0, 2.2, bd + 1.0),
            podiumMat
          );
          podium.position.set(bx + ox, 1.35, bz + oz);
          cityGroup.add(podium);

          // Main tower shaft
          const shaft = new THREE.Mesh(
            new THREE.BoxGeometry(bw, bh, bd),
            isGlass ? towerMatA : towerMatB
          );
          shaft.position.set(bx + ox, 2.4 + bh / 2, bz + oz);
          shaft.castShadow = !isSoftwareGl;
          shaft.receiveShadow = true;
          cityGroup.add(shaft);

          // Stepped upper crown for architectural silhouette
          if (bh > 18) {
            const capH = 2.6 + (seed % 4);
            const cap = new THREE.Mesh(
              new THREE.BoxGeometry(bw * 0.68, capH, bd * 0.68),
              podiumMat
            );
            cap.position.set(bx + ox, 2.4 + bh + capH / 2, bz + oz);
            cityGroup.add(cap);

            const rim = new THREE.Mesh(
              new THREE.BoxGeometry(bw * 0.7, 0.24, bd * 0.7),
              crownMat
            );
            rim.position.set(bx + ox, 2.4 + bh + capH + 0.12, bz + oz);
            cityGroup.add(rim);
          }
        }

        // Add subtle greenery around interior block corners
        if (isInterior) {
          treePositions.push([bx + padSize * 0.38, 0.28, bz - padSize * 0.38]);
          treePositions.push([bx - padSize * 0.38, 0.28, bz + padSize * 0.38]);
        }
      }
    }
    scene.add(cityGroup);

    // Instanced Trees (trunk + canopy)
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.5, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2f, roughness: 0.9 });
    const canopyGeo = new THREE.DodecahedronGeometry(1.15, 0);
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x155e43, roughness: 0.82 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treePositions.length);
    treePositions.forEach(([tx, ty, tz], i) => {
      const sc = 0.88 + (i % 5) * 0.08;
      _dummy.position.set(tx, ty + 0.75 * sc, tz);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      trunks.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tx, ty + 2.0 * sc, tz);
      _dummy.scale.set(sc * 1.05, sc * 1.15, sc * 1.05);
      _dummy.updateMatrix();
      canopies.setMatrixAt(i, _dummy.matrix);
    });
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    scene.add(trunks, canopies);

    // Instanced Streetlights
    const lpGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.4, 6);
    const lpMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.8 });
    const lbGeo = new THREE.BoxGeometry(0.45, 0.14, 0.45);
    const lbMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });

    const lampPoles = new THREE.InstancedMesh(lpGeo, lpMat, lampPositions.length);
    const lampBulbs = new THREE.InstancedMesh(lbGeo, lbMat, lampPositions.length);
    lampPositions.forEach(([lx, lz], i) => {
      _dummy.position.set(lx, 2.2, lz);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      lampPoles.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(lx, 4.42, lz);
      _dummy.updateMatrix();
      lampBulbs.setMatrixAt(i, _dummy.matrix);
    });
    lampPoles.instanceMatrix.needsUpdate = true;
    lampBulbs.instanceMatrix.needsUpdate = true;
    lampPoles.computeBoundingSphere();
    lampBulbs.computeBoundingSphere();
    scene.add(lampPoles, lampBulbs);

    // Build 25 traffic signal rigs + 25 AI Agent floating nodes
    const signalRigs: TrafficSignalRig[] = [];
    const agentRigs: AgentNodeRig[] = [];
    const pickables: THREE.Object3D[] = [];

    for (const cfg of CITY_AGENTS) {
      const sigRig = buildIntersectionSignalRig();
      sigRig.group.position.set(cfg.x, 0, cfg.z);
      scene.add(sigRig.group);
      signalRigs.push(sigRig);

      const nodeRig = buildAgentNodeRig(cfg.id);
      nodeRig.group.position.set(cfg.x, 0, cfg.z);
      scene.add(nodeRig.group);
      agentRigs.push(nodeRig);
      pickables.push(nodeRig.pickProxy);
    }

    // Build glowing AI-to-AI Communication Network lines connecting neighboring agents
    const commGroup = new THREE.Group();
    const commLineMat = new THREE.LineBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.42,
    });
    const edgeVerts: number[] = [];
    for (const edge of COMM_EDGES) {
      edgeVerts.push(edge.from.x, 11.4, edge.from.z, edge.to.x, 11.4, edge.to.z);
    }
    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeVerts, 3));
    const commLines = new THREE.LineSegments(edgeGeo, commLineMat);
    commGroup.add(commLines);
    scene.add(commGroup);

    // Pre-allocate packet pool for animated M2M message packets traveling along lines
    const PACKET_POOL_SIZE = 32;
    const packetGeo = new THREE.SphereGeometry(0.46, 10, 8);
    const packetMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < PACKET_POOL_SIZE; i++) {
      const pm = new THREE.Mesh(
        packetGeo,
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      pm.visible = false;
      commGroup.add(pm);
      packetMeshes.push(pm);
    }

    // Build Emergency Corridor Glowing Red Route ribbon (shown only when ambulance active)
    const routePts = AMBULANCE_WAYPOINTS.map((w) => new THREE.Vector3(w.x, 0.35, w.z));
    const routeCurve = new THREE.CatmullRomCurve3(routePts, false, 'catmullrom', 0.12);
    const routeTubeGeo = new THREE.TubeGeometry(routeCurve, 96, 0.72, 6, false);
    const routeTubeMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.78,
    });
    const routeMesh = new THREE.Mesh(routeTubeGeo, routeTubeMat);
    routeMesh.visible = false;
    scene.add(routeMesh);

    // Vehicle 3D mesh registry mapped by simulation vehicle ID
    const vehicleMeshes = new Map<number, BuiltVehicle>();
    const vehicleGroup = new THREE.Group();
    scene.add(vehicleGroup);

    // Raycasting for clicking intersections
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // was orbiting
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0) {
        const aid = hits[0].object.userData?.agentId as string | undefined;
        if (aid) onSelectRef.current(aid);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Pre-compile shaders on hardware GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize observer
    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Animation loop with software WebGL pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncVisuals(dt: number, nowSec: number) {
      // 1. Sync zoom button impulse
      if (zoomRequestRef.current) {
        const dir = zoomRequestRef.current;
        zoomRequestRef.current = null;
        _tmpVec.subVectors(camera.position, controls.target);
        const len = _tmpVec.length();
        const nextLen = THREE.MathUtils.clamp(dir === 'in' ? len * 0.78 : len * 1.26, 24, 250);
        _tmpVec.setLength(nextLen);
        camTransitionRef.current.pos.copy(controls.target).add(_tmpVec);
        camTransitionRef.current.target.copy(controls.target);
        camTransitionRef.current.active = true;
      }

      // 2. Smooth camera preset transitions or ambulance chase cam
      if (cameraPresetRef.current === CameraPreset.FOLLOW_AMBULANCE && engine.ambulance.active) {
        _tmpVec.set(engine.ambulance.x + 22, 22, engine.ambulance.z + 28);
        _tmpVec2.set(engine.ambulance.x, 2, engine.ambulance.z);
        camera.position.lerp(_tmpVec, 1 - Math.exp(-3.2 * dt));
        controls.target.lerp(_tmpVec2, 1 - Math.exp(-4.0 * dt));
      } else if (camTransitionRef.current.active) {
        const t = camTransitionRef.current;
        const k = 1 - Math.exp(-4.8 * dt);
        camera.position.lerp(t.pos, k);
        controls.target.lerp(t.target, k);
        if (
          camera.position.distanceTo(t.pos) < 0.25 &&
          controls.target.distanceTo(t.target) < 0.25
        ) {
          t.active = false;
        }
      }

      controls.update();

      // 3. Sync 25 traffic lights & AI Agent floating nodes
      for (let i = 0; i < engine.agents.length; i++) {
        const ag = engine.agents[i];
        const sig = signalRigs[i];
        const node = agentRigs[i];

        const nsG = ag.phase === SignalPhase.NS_GREEN || ag.phase === SignalPhase.EMERGENCY_NS_GREEN;
        const nsY = ag.phase === SignalPhase.NS_YELLOW;
        const ewG = ag.phase === SignalPhase.EW_GREEN || ag.phase === SignalPhase.EMERGENCY_EW_GREEN;
        const ewY = ag.phase === SignalPhase.EW_YELLOW;

        sig.nsGreen.color.setHex(nsG ? SIGNAL_GREEN : SIGNAL_GREEN_DIM);
        sig.nsYellow.color.setHex(nsY ? SIGNAL_YELLOW : SIGNAL_YELLOW_DIM);
        sig.nsRed.color.setHex(!nsG && !nsY ? SIGNAL_RED : SIGNAL_RED_DIM);

        sig.ewGreen.color.setHex(ewG ? SIGNAL_GREEN : SIGNAL_GREEN_DIM);
        sig.ewYellow.color.setHex(ewY ? SIGNAL_YELLOW : SIGNAL_YELLOW_DIM);
        sig.ewRed.color.setHex(!ewG && !ewY ? SIGNAL_RED : SIGNAL_RED_DIM);

        // Node animation & semantic color
        node.core.rotation.y = nowSec * 1.15 + i * 0.4;
        node.core.position.y = 11.4 + Math.sin(nowSec * 2.2 + i) * 0.35;
        node.ringOuter.rotation.z = -nowSec * 1.4 + i * 0.3;
        node.ringOuter.position.y = node.core.position.y;

        if (ag.emergencyLocked) {
          node.coreMat.color.setHex(NODE_RED);
          node.coreMat.emissive.setHex(NODE_RED_EM);
          node.ringMat.color.setHex(NODE_RED);
          node.pulseMat.color.setHex(NODE_RED);
        } else if (ag.densityPercent >= 65) {
          node.coreMat.color.setHex(NODE_AMBER);
          node.coreMat.emissive.setHex(NODE_AMBER_EM);
          node.ringMat.color.setHex(NODE_AMBER);
          node.pulseMat.color.setHex(NODE_AMBER);
        } else {
          node.coreMat.color.setHex(NODE_CYAN);
          node.coreMat.emissive.setHex(NODE_CYAN_EM);
          node.ringMat.color.setHex(NODE_CYAN);
          node.pulseMat.color.setHex(NODE_CYAN);
        }

        // Decision ripple ring animation
        if (ag.pulseAge < 1.6) {
          const p = ag.pulseAge / 1.6;
          node.pulseRing.scale.setScalar(1 + p * 2.4);
          node.pulseMat.opacity = (1 - p) * 0.72;
        } else {
          node.pulseMat.opacity = 0;
        }

        node.selectionRing.visible = selectedIdRef.current === ag.id;
      }

      // 4. Sync communication lines & animated M2M message packets
      commGroup.visible = showCommRef.current;
      if (showCommRef.current) {
        const activePackets = engine.packets;
        for (let i = 0; i < PACKET_POOL_SIZE; i++) {
          const pm = packetMeshes[i];
          if (i < activePackets.length) {
            const pk = activePackets[i];
            const fromA = AGENT_BY_ID.get(pk.fromId);
            const toA = AGENT_BY_ID.get(pk.toId);
            if (fromA && toA) {
              pm.visible = true;
              pm.position.set(
                THREE.MathUtils.lerp(fromA.x, toA.x, pk.progress),
                11.4 + Math.sin(pk.progress * Math.PI) * 1.4,
                THREE.MathUtils.lerp(fromA.z, toA.z, pk.progress)
              );
              const mat = pm.material as THREE.MeshBasicMaterial;
              if (pk.type === 'emergency') mat.color.setHex(0xef4444);
              else if (pk.type === 'congestion') mat.color.setHex(0xf59e0b);
              else if (pk.type === 'clear') mat.color.setHex(0x22c55e);
              else mat.color.setHex(0x38bdf8);
              continue;
            }
          }
          pm.visible = false;
        }
      }

      // 5. Sync emergency route corridor visibility
      routeMesh.visible = engine.ambulance.active;
      if (engine.ambulance.active) {
        routeTubeMat.opacity = 0.52 + Math.sin(nowSec * 6.5) * 0.25;
      }

      // 6. Sync vehicles (create/update/remove)
      const aliveIds = new Set<number>();
      let ambWorldPos: THREE.Vector3 | null = null;
      for (const v of engine.vehicles) {
        aliveIds.add(v.id);
        let built = vehicleMeshes.get(v.id);
        if (!built) {
          built = buildVehicleModel(v.type, v.color);
          vehicleGroup.add(built.group);
          vehicleMeshes.set(v.id, built);
        }
        built.group.position.set(v.x, 0.05, v.z);
        built.group.rotation.y = v.heading;

        if (v.isEmergency) {
          ambWorldPos = _tmpVec.set(v.x, 1.5, v.z);
          if (built.redBeacon && built.blueBeacon) {
            const flash = Math.floor(nowSec * 8) % 2 === 0;
            (built.redBeacon.material as THREE.MeshBasicMaterial).color.setHex(
              flash ? 0xff2233 : 0x450a0a
            );
            (built.blueBeacon.material as THREE.MeshBasicMaterial).color.setHex(
              flash ? 0x172554 : 0x38bdf8
            );
          }
        }
      }

      for (const [id, built] of vehicleMeshes.entries()) {
        if (!aliveIds.has(id)) {
          vehicleGroup.remove(built.group);
          vehicleMeshes.delete(id);
        }
      }

      // 7. Project 3D ambulance position to 2D CNN Computer Vision bounding box overlay
      const bboxEl = bboxRef.current;
      if (bboxEl && container) {
        if (engine.ambulance.active && ambWorldPos) {
          _tmpMatrix.copy(camera.matrixWorldInverse);
          ambWorldPos.project(camera);
          const cw = container.clientWidth;
          const ch = container.clientHeight;
          const sx = (ambWorldPos.x * 0.5 + 0.5) * cw;
          const sy = (-ambWorldPos.y * 0.5 + 0.5) * ch;
          const onScreen = ambWorldPos.z < 1 && sx > 20 && sx < cw - 20 && sy > 20 && sy < ch - 20;
          if (onScreen) {
            const camDist = camera.position.distanceTo(
              _tmpVec2.set(engine.ambulance.x, 1.5, engine.ambulance.z)
            );
            const size = THREE.MathUtils.clamp(3800 / Math.max(20, camDist), 44, 118);
            bboxEl.style.display = 'block';
            bboxEl.style.transform = `translate(${sx - size / 2}px, ${sy - size * 0.55}px)`;
            bboxEl.style.width = `${size}px`;
            bboxEl.style.height = `${size * 0.88}px`;
            if (bboxLabelRef.current) {
              bboxLabelRef.current.textContent = `AMBULANCE · ${Math.round(
                engine.ambulance.confidence * 100
              )}%`;
            }
          } else {
            bboxEl.style.display = 'none';
          }
        } else {
          bboxEl.style.display = 'none';
        }
      }
    }

    function tick(now: number) {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      engine.step(dt);
      syncVisuals(dt, now / 1000);
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(() => tick(performance.now()));
      else frameId = requestAnimationFrame(tick);
    }

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', cancelAutoCam);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      textures.dispose();
      envTex.dispose();
      routeTubeGeo.dispose();
      routeTubeMat.dispose();
      edgeGeo.dispose();
      commLineMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [engine]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#040914]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Projected CNN Computer Vision Bounding Box over live 3D Ambulance */}
      <div
        ref={bboxRef}
        onClick={onAmbulanceDetectedClick}
        style={{ display: 'none' }}
        className="pointer-events-auto cursor-pointer absolute top-0 left-0 border-2 border-red-500 rounded-sm z-20"
        title="Simulated CNN Ambulance Detection — Click to inspect emergency panel"
      >
        <div className="absolute -top-6 left-0 whitespace-nowrap bg-red-600 text-white text-[10px] font-mono-tabular font-semibold px-1.5 py-0.5 tracking-wide">
          <span ref={bboxLabelRef}>AMBULANCE · 98%</span>
        </div>
        <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 border-t-2 border-l-2 border-white" />
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 border-t-2 border-r-2 border-white" />
        <span className="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 border-b-2 border-l-2 border-white" />
        <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 border-b-2 border-r-2 border-white" />
      </div>

      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#040914]/95 z-30 text-center p-6">
          <div>
            <p className="font-display text-lg text-white">WebGL context paused</p>
            <p className="text-sm text-slate-400 mt-1">
              Graphics hardware context was interrupted. Reloading automatically when restored.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
