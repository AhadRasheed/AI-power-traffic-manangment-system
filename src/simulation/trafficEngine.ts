import {
  AMBULANCE_CORRIDOR_IDS,
  AMBULANCE_WAYPOINTS,
  AGENT_BY_ID,
  BLOCK_SIZE,
  CITY_AGENTS,
  COMM_EDGES,
  GRID_SIZE,
  LANE_OFFSET,
  ROAD_WIDTH,
  WORLD_HALF_EXTENT,
  getAgentId,
  gridIndexToCoord,
} from './cityConfig';
import {
  AgentState,
  AmbulanceState,
  CommMessage,
  CommMessageType,
  PacketAnimation,
  RoadSegmentInfo,
  SignalPhase,
  SimMode,
  SimSnapshot,
  VehicleState,
  VehicleType,
} from '../types/traffic';

const VEHICLE_PALETTE = [
  0xdbeafe, // ice silver
  0x94a3b8, // slate metallic
  0x38bdf8, // electric blue
  0x1e293b, // obsidian
  0x64748b, // steel gray
  0xf59e0b, // taxi amber
  0xe2e8f0, // pearl white
  0x0ea5e9, // sky metallic
];

const BUS_COLORS = [0x0284c7, 0x0f766e, 0x2563eb];
const TRUCK_COLORS = [0xe2e8f0, 0x94a3b8, 0x475569];

const YELLOW_DURATION = 2.4;
const ALL_RED_DURATION = 1.0;
const FIXED_GREEN_DURATION = 16;
const STOP_LINE_DIST = ROAD_WIDTH / 2 + 1.3;
const SENSE_RANGE = BLOCK_SIZE - ROAD_WIDTH / 2;

function formatClock(sec: number): string {
  const baseMin = 14 * 60 + 15; // 14:15
  const totalSec = Math.floor(baseMin * 60 + sec);
  const hh = Math.floor(totalSec / 3600) % 24;
  const mm = Math.floor((totalSec % 3600) / 60);
  const ss = totalSec % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

export class TrafficSimulationEngine {
  public agents: AgentState[] = [];
  public vehicles: VehicleState[] = [];
  public packets: PacketAnimation[] = [];
  public commLog: CommMessage[] = [];
  public ambulance: AmbulanceState;
  public simMode: SimMode = SimMode.DQN_ADAPTIVE;
  public running = true;
  public simSeconds = 0;

  private nextVehicleId = 1;
  private nextPacketId = 1;
  private totalServed = 0;
  private totalWaitAccum = 0;
  private waitSampleCount = 0;
  private lastBroadcastTimer = 0;
  private lastAmbLogTimer = 0;
  private ambWaypointIdx = 0;

  // Track which intersections were alerted for the current ambulance run
  private alertedAgents = new Set<string>();
  private clearedAgents = new Set<string>();

  constructor() {
    this.ambulance = this.createIdleAmbulance();
    this.reset();
  }

  private createIdleAmbulance(): AmbulanceState {
    return {
      active: false,
      vehicleId: null,
      detectedByCnn: false,
      confidence: 0,
      cameraId: 'CAM-022-N',
      x: 0,
      z: 0,
      speedKmh: 0,
      headingDeg: 0,
      directionLabel: 'Northbound',
      currentLocationLabel: 'Standby — Hospital Depot',
      nextAgentId: null,
      route: AMBULANCE_CORRIDOR_IDS.map((agentId) => {
        const cfg = AGENT_BY_ID.get(agentId)!;
        return { agentId, x: cfg.x, z: cfg.z, status: 'pending' };
      }),
      elapsedSeconds: 0,
      priorityStatus: 'Idle',
      transitionNote: 'Awaiting emergency dispatch',
      screenBbox: null,
    };
  }

  public reset(): void {
    this.simSeconds = 0;
    this.totalServed = 0;
    this.totalWaitAccum = 0;
    this.waitSampleCount = 0;
    this.lastBroadcastTimer = 0;
    this.lastAmbLogTimer = 0;
    this.ambWaypointIdx = 0;
    this.alertedAgents.clear();
    this.clearedAgents.clear();
    this.packets = [];
    this.commLog = [];
    this.vehicles = [];
    this.ambulance = this.createIdleAmbulance();

    this.agents = CITY_AGENTS.map((cfg, idx) => {
      const startNS = (cfg.row + cfg.col) % 2 === 0;
      const phase = startNS ? SignalPhase.NS_GREEN : SignalPhase.EW_GREEN;
      const greenDur = this.simMode === SimMode.FIXED_TIME ? FIXED_GREEN_DURATION : 12 + (idx % 5) * 2;
      return {
        id: cfg.id,
        location: `${cfg.avenue} & ${cfg.street}`,
        zone: cfg.zone,
        x: cfg.x,
        z: cfg.z,
        counts: { north: 0, south: 0, east: 0, west: 0 },
        totalVehicles: 0,
        queueLength: 0,
        densityPercent: 18,
        phase,
        phaseTimer: greenDur * (0.35 + ((idx * 17) % 10) * 0.05),
        greenDuration: greenDur,
        targetAxis: startNS ? 'NS' : 'EW',
        decision: startNS ? 'Prioritize North-South movement.' : 'Prioritize East-West movement.',
        decisionReason: 'Balanced baseline demand',
        status: 'Active',
        lastDecisionTime: 0,
        pulseAge: 10,
        emergencyLocked: false,
        cameraCount: cfg.cameraCount,
        modeUsed: this.simMode,
      };
    });

    // Spawn a lively, realistic initial fleet across the 25 intersections (~92 vehicles)
    // Intentionally bias Central Meridian (col 2) & Metro Park St (row 2) heavier so DQN adaptive timing shines immediately
    for (let i = 0; i < 92; i++) {
      this.spawnVehicle(true, i);
    }

    // Seed initial machine-to-machine log entries
    this.pushComm('AGENT_01', 'AGENT_02', 'Traffic density telemetry synced across Northgate St.', 'density');
    this.pushComm('AGENT_07', 'AGENT_12', 'Moderate queue forming southbound on Civic Blvd.', 'congestion');
    this.pushComm('AGENT_13', 'AGENT_14', 'Adaptive green phase extended (+8s) for Central Meridian.', 'decision');
    this.pushComm('AGENT_18', 'AGENT_19', 'Normal signal coordination active. All lanes nominal.', 'density');

    // Compute initial counts for immediate HUD realism
    this.updateAgentObservations();
  }

  public setMode(mode: SimMode): void {
    this.simMode = mode;
    for (const agent of this.agents) {
      agent.modeUsed = mode;
      if (mode === SimMode.FIXED_TIME) {
        agent.decision = 'Fixed schedule active (16s cycle).';
        agent.decisionReason = 'Legacy fixed-time baseline';
        agent.greenDuration = FIXED_GREEN_DURATION;
      } else {
        agent.decisionReason = 'Re-evaluating live lane queues';
      }
      agent.pulseAge = 0;
    }
    this.pushComm(
      'AGENT_13',
      'AGENT_12',
      mode === SimMode.DQN_ADAPTIVE
        ? 'Switched network to DQN adaptive reinforcement learning mode.'
        : 'Switched network to fixed-time baseline comparison mode.',
      'decision'
    );
  }

  public setRunning(running: boolean): void {
    this.running = running;
  }

  private pushComm(from: string, to: string, text: string, type: CommMessageType): void {
    const msg: CommMessage = {
      id: `${Date.now()}-${this.nextPacketId}`,
      timestamp: formatClock(this.simSeconds),
      simSeconds: this.simSeconds,
      from,
      to,
      text,
      type,
    };
    this.commLog.unshift(msg);
    if (this.commLog.length > 48) {
      this.commLog.length = 48;
    }

    // Spawn 3D animated packet along the edge if agents are neighbors
    const fromCfg = AGENT_BY_ID.get(from);
    if (fromCfg && fromCfg.neighbors.includes(to)) {
      this.packets.push({
        id: this.nextPacketId++,
        fromId: from,
        toId: to,
        progress: 0,
        speed: type === 'emergency' ? 1.55 : 0.85,
        type,
      });
    } else if (fromCfg && fromCfg.neighbors.length > 0) {
      // fallback to nearest neighbor visually
      this.packets.push({
        id: this.nextPacketId++,
        fromId: from,
        toId: fromCfg.neighbors[0],
        progress: 0,
        speed: 0.9,
        type,
      });
    }
  }

  public triggerEmergency(): void {
    // Clear any prior emergency ambulance
    if (this.ambulance.active && this.ambulance.vehicleId !== null) {
      this.clearEmergencyState();
    }

    const startWp = AMBULANCE_WAYPOINTS[0];
    this.ambWaypointIdx = 1;
    this.alertedAgents.clear();
    this.clearedAgents.clear();

    const ambVehicle: VehicleState = {
      id: this.nextVehicleId++,
      type: VehicleType.AMBULANCE,
      x: startWp.x,
      z: startWp.z,
      heading: Math.PI, // facing -Z (north)
      speed: 13,
      maxSpeed: 17.5,
      targetSpeed: 17.5,
      axis: 'NS',
      dirSign: -1,
      laneCoord: startWp.x,
      gridLine: 1,
      color: 0xffffff,
      length: 5.4,
      width: 2.35,
      height: 2.65,
      waitingTime: 0,
      isStopped: false,
      isEmergency: true,
      lastTurnIntersection: null,
      routeIndex: 0,
    };

    this.vehicles.push(ambVehicle);

    this.ambulance = {
      active: true,
      vehicleId: ambVehicle.id,
      detectedByCnn: true,
      confidence: 0.984,
      cameraId: 'CAM-022-S',
      x: ambVehicle.x,
      z: ambVehicle.z,
      speedKmh: 58,
      headingDeg: 0,
      directionLabel: 'Northbound · Civic Blvd',
      currentLocationLabel: 'Approaching AGENT_22 (Hospital District)',
      nextAgentId: 'AGENT_22',
      route: AMBULANCE_CORRIDOR_IDS.map((agentId, idx) => {
        const cfg = AGENT_BY_ID.get(agentId)!;
        return {
          agentId,
          x: cfg.x,
          z: cfg.z,
          status: idx <= 1 ? 'preparing' : 'pending',
        };
      }),
      elapsedSeconds: 0,
      priorityStatus: 'Detecting',
      transitionNote: 'CNN bounding box locked — broadcasting priority vector',
      screenBbox: null,
    };

    this.pushComm(
      'AGENT_22',
      'AGENT_17',
      'Emergency vehicle detected (CNN 98.4%). Prepare priority route northbound.',
      'emergency'
    );
    this.pushComm(
      'AGENT_17',
      'AGENT_12',
      'Corridor alert received. Queuing safe yellow/all-red clearance.',
      'emergency'
    );
    this.alertedAgents.add('AGENT_22');
    this.alertedAgents.add('AGENT_17');
  }

  public clearEmergencyState(): void {
    if (this.ambulance.vehicleId !== null) {
      this.vehicles = this.vehicles.filter((v) => v.id !== this.ambulance.vehicleId);
    }
    for (const agent of this.agents) {
      if (agent.emergencyLocked) {
        agent.emergencyLocked = false;
        agent.status = agent.densityPercent >= 65 ? 'Congested' : 'Active';
        agent.decisionReason = 'Restored to normal DQN control';
        agent.pulseAge = 0;
      }
    }
    this.ambulance = this.createIdleAmbulance();
    this.alertedAgents.clear();
    this.clearedAgents.clear();
  }

  private pickVehicleType(seed: number): VehicleType {
    const r = ((seed * 37) % 100) / 100;
    if (r < 0.64) return VehicleType.CAR;
    if (r < 0.77) return VehicleType.MOTORCYCLE;
    if (r < 0.89) return VehicleType.TRUCK;
    return VehicleType.BUS;
  }

  private getDimensions(type: VehicleType): { l: number; w: number; h: number; maxSpeed: number; color: number } {
    switch (type) {
      case VehicleType.BUS:
        return {
          l: 7.4,
          w: 2.4,
          h: 2.8,
          maxSpeed: 8.8 + Math.random() * 1.4,
          color: BUS_COLORS[Math.floor(Math.random() * BUS_COLORS.length)],
        };
      case VehicleType.TRUCK:
        return {
          l: 6.4,
          w: 2.3,
          h: 2.9,
          maxSpeed: 9.2 + Math.random() * 1.5,
          color: TRUCK_COLORS[Math.floor(Math.random() * TRUCK_COLORS.length)],
        };
      case VehicleType.MOTORCYCLE:
        return {
          l: 2.3,
          w: 0.9,
          h: 1.45,
          maxSpeed: 12.5 + Math.random() * 2.2,
          color: 0x22d3ee,
        };
      default:
        return {
          l: 4.1,
          w: 1.85,
          h: 1.45,
          maxSpeed: 10.6 + Math.random() * 2.6,
          color: VEHICLE_PALETTE[Math.floor(Math.random() * VEHICLE_PALETTE.length)],
        };
    }
  }

  private spawnVehicle(randomPos: boolean, seedIdx?: number): void {
    const axis: 'NS' | 'EW' =
      seedIdx !== undefined
        ? seedIdx % 10 < 5
          ? 'NS'
          : 'EW'
        : Math.random() < 0.5
        ? 'NS'
        : 'EW';

    // Bias heavier demand on central corridor so DQN dynamic timing visibly shines
    let gridLine: number;
    const r = Math.random();
    if (r < 0.34) gridLine = 2;
    else if (r < 0.56) gridLine = 1;
    else if (r < 0.78) gridLine = 3;
    else if (r < 0.89) gridLine = 0;
    else gridLine = 4;

    const dirSign: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const roadCenter = gridIndexToCoord(gridLine);
    // Right-hand traffic:
    // Moving +Z (south): lane on -X side of road center (offset -LANE_OFFSET)
    // Moving -Z (north): lane on +X side of road center (offset +LANE_OFFSET)
    // Moving +X (east): lane on +Z side of road center (offset +LANE_OFFSET)
    // Moving -X (west): lane on -Z side of road center (offset -LANE_OFFSET)
    const laneCoord =
      axis === 'NS'
        ? roadCenter + (dirSign === 1 ? -LANE_OFFSET : LANE_OFFSET)
        : roadCenter + (dirSign === 1 ? LANE_OFFSET : -LANE_OFFSET);

    const posAlong = randomPos
      ? (Math.random() * 2 - 1) * (WORLD_HALF_EXTENT - 8)
      : dirSign === 1
      ? -WORLD_HALF_EXTENT + 3
      : WORLD_HALF_EXTENT - 3;

    const x = axis === 'NS' ? laneCoord : posAlong;
    const z = axis === 'NS' ? posAlong : laneCoord;

    // Avoid spawning right on top of another vehicle in the same lane
    for (const v of this.vehicles) {
      if (Math.hypot(v.x - x, v.z - z) < 9.5) return;
    }

    const type = this.pickVehicleType(seedIdx ?? this.nextVehicleId);
    const dims = this.getDimensions(type);
    const heading =
      axis === 'NS'
        ? dirSign === 1
          ? 0
          : Math.PI
        : dirSign === 1
        ? Math.PI / 2
        : -Math.PI / 2;

    this.vehicles.push({
      id: this.nextVehicleId++,
      type,
      x,
      z,
      heading,
      speed: dims.maxSpeed * 0.7,
      maxSpeed: dims.maxSpeed,
      targetSpeed: dims.maxSpeed,
      axis,
      dirSign,
      laneCoord,
      gridLine,
      color: dims.color,
      length: dims.l,
      width: dims.w,
      height: dims.h,
      waitingTime: 0,
      isStopped: false,
      isEmergency: false,
      lastTurnIntersection: null,
      routeIndex: 0,
    });
  }

  public step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    if (!this.running) return;

    this.simSeconds += dt;

    // 1. Update ambulance route progression & notify upcoming intersection agents
    if (this.ambulance.active) {
      this.updateAmbulance(dt);
    }

    // 2. Update vehicle counts & densities per intersection approach
    this.updateAgentObservations();

    // 3. Update each intersection AI agent phase state machine & DQN decisions
    this.updateAgents(dt);

    // 4. Advance all regular vehicles respecting traffic lights & car-following spacing
    this.updateVehicles(dt);

    // 5. Maintain fleet size around ~94 vehicles
    if (this.vehicles.filter((v) => !v.isEmergency).length < 94 && Math.random() < dt * 4.5) {
      this.spawnVehicle(false);
    }

    // 6. Animate active M2M packets
    for (let i = this.packets.length - 1; i >= 0; i--) {
      this.packets[i].progress += dt * this.packets[i].speed;
      if (this.packets[i].progress >= 1) {
        this.packets.splice(i, 1);
      }
    }

    // 7. Periodic cooperative telemetry broadcasts
    this.lastBroadcastTimer += dt;
    if (this.lastBroadcastTimer > 2.4) {
      this.lastBroadcastTimer = 0;
      const edge = COMM_EDGES[Math.floor(Math.random() * COMM_EDGES.length)];
      const fromAgent = this.agents[edge.from.index];
      const toAgent = this.agents[edge.to.index];
      if (fromAgent && toAgent && !this.ambulance.active) {
        if (fromAgent.densityPercent >= 58) {
          this.pushComm(
            fromAgent.id,
            toAgent.id,
            `High traffic density (${fromAgent.densityPercent}%) detected. Coordinating inflow.`,
            'congestion'
          );
        } else {
          this.pushComm(
            fromAgent.id,
            toAgent.id,
            `Shared lane telemetry (${fromAgent.totalVehicles} vehicles · ${fromAgent.targetAxis} green).`,
            'density'
          );
        }
      }
    }
  }

  private updateAmbulance(dt: number): void {
    const amb = this.vehicles.find((v) => v.id === this.ambulance.vehicleId);
    if (!amb) return;

    this.ambulance.elapsedSeconds += dt;
    this.lastAmbLogTimer += dt;

    const targetWp = AMBULANCE_WAYPOINTS[this.ambWaypointIdx];
    if (!targetWp) {
      // Completed full emergency corridor safely
      this.pushComm(
        'AGENT_15',
        'AGENT_14',
        'Emergency vehicle exited corridor. Returning all intersections to DQN control.',
        'clear'
      );
      this.clearEmergencyState();
      return;
    }

    const dx = targetWp.x - amb.x;
    const dz = targetWp.z - amb.z;
    const dist = Math.hypot(dx, dz);

    // Coordinate upcoming intersections safely ahead of the ambulance
    let nextPendingAgent: string | null = null;
    for (let i = 0; i < AMBULANCE_CORRIDOR_IDS.length; i++) {
      const aid = AMBULANCE_CORRIDOR_IDS[i];
      const cfg = AGENT_BY_ID.get(aid)!;
      const dToAgent = Math.hypot(cfg.x - amb.x, cfg.z - amb.z);
      const rNode = this.ambulance.route[i];

      if (this.clearedAgents.has(aid)) {
        rNode.status = 'passed';
        continue;
      }

      if (!nextPendingAgent) nextPendingAgent = aid;

      // Determine needed axis for this agent on the ambulance route
      const needAxis: 'NS' | 'EW' =
        aid === 'AGENT_22' || aid === 'AGENT_17' ? 'NS' : 'EW';

      // When ambulance is within 68 units, alert & request safe emergency transition
      if (dToAgent < 68 && !this.clearedAgents.has(aid)) {
        const agent = this.agents[cfg.index];
        agent.emergencyLocked = true;
        agent.status = 'Emergency Priority';
        agent.targetAxis = needAxis;
        agent.decision = `Emergency corridor: ${needAxis === 'NS' ? 'North-South' : 'East-West'} priority.`;
        agent.decisionReason = 'CNN ambulance detection priority';

        const desiredGreen =
          needAxis === 'NS' ? SignalPhase.EMERGENCY_NS_GREEN : SignalPhase.EMERGENCY_EW_GREEN;

        if (agent.phase !== desiredGreen) {
          // Safe sequence: if currently opposite green, go yellow then all-red first
          if (
            agent.phase === SignalPhase.NS_GREEN ||
            agent.phase === SignalPhase.EW_GREEN
          ) {
            agent.phase =
              agent.phase === SignalPhase.NS_GREEN
                ? SignalPhase.NS_YELLOW
                : SignalPhase.EW_YELLOW;
            agent.phaseTimer = 1.1; // brisk safe yellow
            rNode.status = 'preparing';
            this.ambulance.priorityStatus = 'Coordinating';
            this.ambulance.transitionNote = `${aid}: Yellow clearance active for cross-traffic`;
          } else if (
            agent.phase === SignalPhase.ALL_RED_TO_EW ||
            agent.phase === SignalPhase.ALL_RED_TO_NS
          ) {
            rNode.status = 'preparing';
            this.ambulance.transitionNote = `${aid}: All-red pedestrian safety buffer active`;
          } else if (agent.phaseTimer <= 0.1) {
            agent.phase = desiredGreen;
            agent.phaseTimer = 15;
            agent.pulseAge = 0;
            rNode.status = 'cleared';
          }
        } else {
          rNode.status = 'cleared';
          this.ambulance.priorityStatus = 'Active Corridor';
          this.ambulance.transitionNote = `${aid} green priority locked — conflicting movements red`;
        }

        if (!this.alertedAgents.has(aid)) {
          this.alertedAgents.add(aid);
          const nextId = AMBULANCE_CORRIDOR_IDS[i + 1];
          this.pushComm(
            aid,
            nextId ?? 'AGENT_15',
            `Intersection ${aid} ready for emergency coordination (${needAxis} priority).`,
            'emergency'
          );
        }
      }
    }

    // Check if ambulance passed an agent center
    for (let i = 0; i < AMBULANCE_CORRIDOR_IDS.length; i++) {
      const aid = AMBULANCE_CORRIDOR_IDS[i];
      if (this.clearedAgents.has(aid)) continue;
      if (targetWp.agentId === aid && dist < 4.5) {
        this.clearedAgents.add(aid);
        const cfg = AGENT_BY_ID.get(aid)!;
        const ag = this.agents[cfg.index];
        ag.emergencyLocked = false;
        ag.status = 'Active';
        ag.decisionReason = 'Emergency cleared — resumed DQN control';
        ag.pulseAge = 0;
        this.ambulance.route[i].status = 'passed';
        this.pushComm(
          aid,
          AMBULANCE_CORRIDOR_IDS[i + 1] ?? 'AGENT_14',
          `Ambulance passed ${aid}. Restoring normal AI traffic management.`,
          'clear'
        );
      }
    }

    // Move ambulance toward waypoint smoothly
    const desiredSpeed = dist < 10 ? 11.5 : 16.5;
    amb.speed += (desiredSpeed - amb.speed) * Math.min(1, dt * 3.5);
    if (dist > 0.2) {
      const nx = dx / dist;
      const nz = dz / dist;
      amb.x += nx * amb.speed * dt;
      amb.z += nz * amb.speed * dt;
      const targetHeading = Math.atan2(nx, nz);
      // Smooth heading interpolation
      let hDiff = targetHeading - amb.heading;
      while (hDiff > Math.PI) hDiff -= Math.PI * 2;
      while (hDiff < -Math.PI) hDiff += Math.PI * 2;
      amb.heading += hDiff * Math.min(1, dt * 6);
    }

    if (dist < 2.2) {
      this.ambWaypointIdx++;
    }

    // Keep telemetry fresh
    this.ambulance.x = amb.x;
    this.ambulance.z = amb.z;
    this.ambulance.speedKmh = Math.round(amb.speed * 3.6 + 6);
    this.ambulance.headingDeg = Math.round(((amb.heading * 180) / Math.PI + 360) % 360);
    this.ambulance.nextAgentId = nextPendingAgent;
    this.ambulance.confidence = 0.968 + Math.sin(this.simSeconds * 4.5) * 0.018;

    const movingEast = Math.abs(dx) > Math.abs(dz) && dx > 0;
    this.ambulance.directionLabel = movingEast ? 'Eastbound · Metro Park St' : 'Northbound · Civic Blvd';
    this.ambulance.cameraId = nextPendingAgent
      ? `CAM-${nextPendingAgent.replace('AGENT_', '0')}-${movingEast ? 'W' : 'S'}`
      : 'CAM-015-E';
    this.ambulance.currentLocationLabel = nextPendingAgent
      ? `En route to ${nextPendingAgent} (${AGENT_BY_ID.get(nextPendingAgent)?.avenue})`
      : 'Exiting to East Medical Tower';

    // Occasional camera tracking log
    if (this.lastAmbLogTimer > 3.2) {
      this.lastAmbLogTimer = 0;
      if (nextPendingAgent) {
        this.pushComm(
          nextPendingAgent,
          AGENT_BY_ID.get(nextPendingAgent)?.neighbors[0] ?? nextPendingAgent,
          `Tracking ambulance at ${this.ambulance.speedKmh} km/h (${this.ambulance.directionLabel}).`,
          'emergency'
        );
      }
    }
  }

  private updateAgentObservations(): void {
    for (const agent of this.agents) {
      agent.counts.north = 0;
      agent.counts.south = 0;
      agent.counts.east = 0;
      agent.counts.west = 0;
      agent.queueLength = 0;
    }

    for (const v of this.vehicles) {
      if (v.isEmergency) continue;
      for (const agent of this.agents) {
        const dx = v.x - agent.x;
        const dz = v.z - agent.z;

        if (v.axis === 'NS' && Math.abs(dx) < ROAD_WIDTH * 0.65) {
          if (dz < -ROAD_WIDTH / 2 && dz > -SENSE_RANGE && v.dirSign === 1) {
            agent.counts.north++;
            if (v.isStopped) agent.queueLength++;
          } else if (dz > ROAD_WIDTH / 2 && dz < SENSE_RANGE && v.dirSign === -1) {
            agent.counts.south++;
            if (v.isStopped) agent.queueLength++;
          }
        } else if (v.axis === 'EW' && Math.abs(dz) < ROAD_WIDTH * 0.65) {
          if (dx > ROAD_WIDTH / 2 && dx < SENSE_RANGE && v.dirSign === -1) {
            agent.counts.east++;
            if (v.isStopped) agent.queueLength++;
          } else if (dx < -ROAD_WIDTH / 2 && dx > -SENSE_RANGE && v.dirSign === 1) {
            agent.counts.west++;
            if (v.isStopped) agent.queueLength++;
          }
        }
      }
    }

    for (const agent of this.agents) {
      const total =
        agent.counts.north + agent.counts.south + agent.counts.east + agent.counts.west;
      agent.totalVehicles = total;
      agent.densityPercent = Math.min(100, Math.round((total / 12) * 100));
      if (!agent.emergencyLocked) {
        if (agent.densityPercent >= 65) {
          agent.status = 'Congested';
        } else if (agent.pulseAge < 2.2) {
          agent.status = 'Coordinating';
        } else {
          agent.status = 'Active';
        }
      }
    }
  }

  private updateAgents(dt: number): void {
    for (const agent of this.agents) {
      agent.pulseAge += dt;
      agent.phaseTimer -= dt;

      if (agent.emergencyLocked) {
        // Handle safe transition from yellow -> all-red -> emergency green
        if (agent.phaseTimer <= 0) {
          if (agent.phase === SignalPhase.NS_YELLOW) {
            agent.phase = SignalPhase.ALL_RED_TO_EW;
            agent.phaseTimer = 0.85;
          } else if (agent.phase === SignalPhase.EW_YELLOW) {
            agent.phase = SignalPhase.ALL_RED_TO_NS;
            agent.phaseTimer = 0.85;
          } else {
            agent.phase =
              agent.targetAxis === 'NS'
                ? SignalPhase.EMERGENCY_NS_GREEN
                : SignalPhase.EMERGENCY_EW_GREEN;
            agent.phaseTimer = 15;
            agent.pulseAge = 0;
          }
        }
        continue;
      }

      if (agent.phaseTimer > 0) continue;

      // Safe phase progression: Green -> Yellow -> All-Red -> Next Green
      if (agent.phase === SignalPhase.NS_GREEN || agent.phase === SignalPhase.EMERGENCY_NS_GREEN) {
        agent.phase = SignalPhase.NS_YELLOW;
        agent.phaseTimer = YELLOW_DURATION;
      } else if (agent.phase === SignalPhase.NS_YELLOW) {
        agent.phase = SignalPhase.ALL_RED_TO_EW;
        agent.phaseTimer = ALL_RED_DURATION;
      } else if (agent.phase === SignalPhase.ALL_RED_TO_EW) {
        this.assignNextGreen(agent, 'EW');
      } else if (agent.phase === SignalPhase.EW_GREEN || agent.phase === SignalPhase.EMERGENCY_EW_GREEN) {
        agent.phase = SignalPhase.EW_YELLOW;
        agent.phaseTimer = YELLOW_DURATION;
      } else if (agent.phase === SignalPhase.EW_YELLOW) {
        agent.phase = SignalPhase.ALL_RED_TO_NS;
        agent.phaseTimer = ALL_RED_DURATION;
      } else if (agent.phase === SignalPhase.ALL_RED_TO_NS) {
        this.assignNextGreen(agent, 'NS');
      }
    }
  }

  private assignNextGreen(agent: AgentState, axis: 'NS' | 'EW'): void {
    const nsDemand = agent.counts.north + agent.counts.south;
    const ewDemand = agent.counts.east + agent.counts.west;
    const chosenDemand = axis === 'NS' ? nsDemand : ewDemand;
    const otherDemand = axis === 'NS' ? ewDemand : nsDemand;

    let dur = FIXED_GREEN_DURATION;
    let reason = 'Fixed-time schedule (non-adaptive)';

    if (this.simMode === SimMode.DQN_ADAPTIVE) {
      // Adaptive DQN-inspired duration calculation
      dur = Math.max(7, Math.min(35, 8 + chosenDemand * 3.2 - otherDemand * 0.4));
      dur = Math.round(dur);
      if (chosenDemand > otherDemand + 2) {
        reason = `Higher vehicle demand (${chosenDemand} vs ${otherDemand} queued)`;
      } else if (chosenDemand === 0 && otherDemand > 0) {
        dur = 6;
        reason = 'Minimal demand — short clearance before switching back';
      } else {
        reason = 'Balanced demand across approaches';
      }
    }

    agent.targetAxis = axis;
    agent.greenDuration = dur;
    agent.phaseTimer = dur;
    agent.phase = axis === 'NS' ? SignalPhase.NS_GREEN : SignalPhase.EW_GREEN;
    agent.decision = `Prioritize ${axis === 'NS' ? 'North-South' : 'East-West'} movement.`;
    agent.decisionReason = reason;
    agent.lastDecisionTime = this.simSeconds;
    agent.pulseAge = 0;

    // Occasionally broadcast meaningful DQN decision message
    if (this.simMode === SimMode.DQN_ADAPTIVE && chosenDemand >= 4 && Math.random() < 0.35) {
      const cfg = AGENT_BY_ID.get(agent.id)!;
      const peer = cfg.neighbors[Math.floor(Math.random() * cfg.neighbors.length)];
      this.pushComm(
        agent.id,
        peer,
        `DQN green duration set to ${dur}s (${axis === 'NS' ? 'North-South' : 'East-West'}) — ${chosenDemand} vehicles.`,
        'decision'
      );
    }
  }

  private getSignalForVehicle(agent: AgentState, v: VehicleState): 'green' | 'yellow' | 'red' {
    if (v.axis === 'NS') {
      if (agent.phase === SignalPhase.NS_GREEN || agent.phase === SignalPhase.EMERGENCY_NS_GREEN) {
        return 'green';
      }
      if (agent.phase === SignalPhase.NS_YELLOW) return 'yellow';
      return 'red';
    } else {
      if (agent.phase === SignalPhase.EW_GREEN || agent.phase === SignalPhase.EMERGENCY_EW_GREEN) {
        return 'green';
      }
      if (agent.phase === SignalPhase.EW_YELLOW) return 'yellow';
      return 'red';
    }
  }

  private updateVehicles(dt: number): void {
    const toRemove: number[] = [];

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.isEmergency) continue; // ambulance managed by updateAmbulance

      let mustStop = false;
      let targetSpd = v.maxSpeed;

      // 1. Check distance to vehicle directly ahead in the same lane
      for (let j = 0; j < this.vehicles.length; j++) {
        if (i === j) continue;
        const other = this.vehicles[j];
        if (other.axis !== v.axis || other.dirSign !== v.dirSign) continue;
        if (Math.abs(other.laneCoord - v.laneCoord) > 1.2) continue;

        const gap =
          v.axis === 'NS'
            ? (other.z - v.z) * v.dirSign - (v.length + other.length) * 0.5
            : (other.x - v.x) * v.dirSign - (v.length + other.length) * 0.5;

        if (gap > -0.5 && gap < 3.6) {
          mustStop = true;
          targetSpd = 0;
          break;
        } else if (gap >= 3.6 && gap < 10.5) {
          targetSpd = Math.min(targetSpd, other.speed * 0.85);
        }
      }

      // 2. Check upcoming traffic light stop line
      if (!mustStop) {
        for (const agent of this.agents) {
          if (v.axis === 'NS' && Math.abs(v.x - agent.x) < ROAD_WIDTH * 0.65) {
            const distToCenter = (agent.z - v.z) * v.dirSign;
            const distToStop = distToCenter - STOP_LINE_DIST - v.length * 0.45;
            if (distToStop > -1.2 && distToStop < 9.0) {
              const sig = this.getSignalForVehicle(agent, v);
              if (sig === 'red' || (sig === 'yellow' && distToStop > 1.5)) {
                if (distToStop < 2.2) {
                  mustStop = true;
                  targetSpd = 0;
                } else {
                  targetSpd = Math.min(targetSpd, (distToStop / 9.0) * v.maxSpeed);
                }
              }
            }
          } else if (v.axis === 'EW' && Math.abs(v.z - agent.z) < ROAD_WIDTH * 0.65) {
            const distToCenter = (agent.x - v.x) * v.dirSign;
            const distToStop = distToCenter - STOP_LINE_DIST - v.length * 0.45;
            if (distToStop > -1.2 && distToStop < 9.0) {
              const sig = this.getSignalForVehicle(agent, v);
              if (sig === 'red' || (sig === 'yellow' && distToStop > 1.5)) {
                if (distToStop < 2.2) {
                  mustStop = true;
                  targetSpd = 0;
                } else {
                  targetSpd = Math.min(targetSpd, (distToStop / 9.0) * v.maxSpeed);
                }
              }
            }
          }
        }
      }

      // Accelerate / decelerate smoothly
      const accel = mustStop ? 15.0 : 5.5;
      if (v.speed < targetSpd) {
        v.speed = Math.min(targetSpd, v.speed + accel * dt);
      } else {
        v.speed = Math.max(targetSpd, v.speed - accel * dt);
      }

      v.isStopped = v.speed < 0.4;
      if (v.isStopped) {
        v.waitingTime += dt;
        this.totalWaitAccum += dt;
        this.waitSampleCount += dt * 0.1;
      }

      if (v.axis === 'NS') {
        v.z += v.dirSign * v.speed * dt;
        v.heading = v.dirSign === 1 ? 0 : Math.PI;
      } else {
        v.x += v.dirSign * v.speed * dt;
        v.heading = v.dirSign === 1 ? Math.PI / 2 : -Math.PI / 2;
      }

      // Check exit bounds -> respawn
      if (Math.abs(v.x) > WORLD_HALF_EXTENT + 6 || Math.abs(v.z) > WORLD_HALF_EXTENT + 6) {
        toRemove.push(i);
        this.totalServed++;
      }
    }

    for (let k = toRemove.length - 1; k >= 0; k--) {
      this.vehicles.splice(toRemove[k], 1);
    }
  }

  public computeRoadSegments(): RoadSegmentInfo[] {
    const segs: RoadSegmentInfo[] = [];
    const nowStr = formatClock(this.simSeconds);

    // Horizontal segments (between adjacent columns on each row)
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE - 1; col++) {
        const fromId = getAgentId(row, col);
        const toId = getAgentId(row, col + 1);
        const x1 = gridIndexToCoord(col);
        const x2 = gridIndexToCoord(col + 1);
        const z = gridIndexToCoord(row);
        let count = 0;
        let spdSum = 0;
        for (const v of this.vehicles) {
          if (v.axis === 'EW' && Math.abs(v.z - z) < ROAD_WIDTH * 0.65 && v.x >= x1 && v.x <= x2) {
            count++;
            spdSum += v.speed;
          }
        }
        const density = Math.min(100, Math.round((count / 6) * 100));
        const status: 'Low' | 'Moderate' | 'Heavy' =
          density >= 65 ? 'Heavy' : density >= 33 ? 'Moderate' : 'Low';
        segs.push({
          id: `H-${row}-${col}`,
          name: `${CITY_AGENTS[row * GRID_SIZE + col].street} (${fromId.slice(6)}–${toId.slice(6)})`,
          fromAgentId: fromId,
          toAgentId: toId,
          orientation: 'H',
          row,
          col,
          vehicleCount: count,
          densityPercent: density,
          status,
          travelCondition:
            status === 'Heavy'
              ? 'Slow moving — consider alternate route'
              : status === 'Moderate'
              ? 'Steady flow with minor signal delays'
              : 'Clear lanes — optimal travel speed',
          avgSpeedKmh: count > 0 ? Math.max(8, Math.round((spdSum / count) * 3.6)) : 46,
          lastUpdated: nowStr,
        });
      }
    }

    // Vertical segments (between adjacent rows on each column)
    for (let col = 0; col < GRID_SIZE; col++) {
      for (let row = 0; row < GRID_SIZE - 1; row++) {
        const fromId = getAgentId(row, col);
        const toId = getAgentId(row + 1, col);
        const z1 = gridIndexToCoord(row);
        const z2 = gridIndexToCoord(row + 1);
        const x = gridIndexToCoord(col);
        let count = 0;
        let spdSum = 0;
        for (const v of this.vehicles) {
          if (v.axis === 'NS' && Math.abs(v.x - x) < ROAD_WIDTH * 0.65 && v.z >= z1 && v.z <= z2) {
            count++;
            spdSum += v.speed;
          }
        }
        const density = Math.min(100, Math.round((count / 6) * 100));
        const status: 'Low' | 'Moderate' | 'Heavy' =
          density >= 65 ? 'Heavy' : density >= 33 ? 'Moderate' : 'Low';
        segs.push({
          id: `V-${row}-${col}`,
          name: `${CITY_AGENTS[row * GRID_SIZE + col].avenue} (${fromId.slice(6)}–${toId.slice(6)})`,
          fromAgentId: fromId,
          toAgentId: toId,
          orientation: 'V',
          row,
          col,
          vehicleCount: count,
          densityPercent: density,
          status,
          travelCondition:
            status === 'Heavy'
              ? 'Congested corridor — delays expected'
              : status === 'Moderate'
              ? 'Moderate traffic — normal progression'
              : 'Free flowing — minimal waits',
          avgSpeedKmh: count > 0 ? Math.max(8, Math.round((spdSum / count) * 3.6)) : 48,
          lastUpdated: nowStr,
        });
      }
    }

    return segs;
  }

  public getSnapshot(): SimSnapshot {
    const roadSegments = this.computeRoadSegments();
    const avgDensity = Math.round(
      this.agents.reduce((s, a) => s + a.densityPercent, 0) / this.agents.length
    );
    const congestedRoads = roadSegments.filter((r) => r.status === 'Heavy').length;
    const avgWait =
      this.waitSampleCount > 0.1
        ? Number(Math.min(62, this.totalWaitAccum / Math.max(1, this.vehicles.length) * 0.45 + 6).toFixed(1))
        : 11.4;

    return {
      metrics: {
        connectedIntersections: this.agents.length,
        activeAgents: this.agents.length,
        totalVehicles: this.vehicles.length,
        avgDensityPercent: avgDensity,
        congestedRoads,
        activeEmergencies: this.ambulance.active ? 1 : 0,
        avgWaitSeconds: avgWait,
        totalVehiclesServed: this.totalServed,
        activeCommPackets: this.packets.length,
        agentsDecidingCount: this.agents.filter((a) => a.pulseAge < 2.2).length,
        simTimeFormatted: formatClock(this.simSeconds),
        simSeconds: this.simSeconds,
        simMode: this.simMode,
        running: this.running,
      },
      agents: this.agents.map((a) => ({ ...a, counts: { ...a.counts } })),
      commLog: [...this.commLog],
      ambulance: {
        ...this.ambulance,
        route: this.ambulance.route.map((r) => ({ ...r })),
      },
      roadSegments,
    };
  }
}
