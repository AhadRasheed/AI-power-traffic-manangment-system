export enum Direction {
  NORTH = 'NORTH',
  SOUTH = 'SOUTH',
  EAST = 'EAST',
  WEST = 'WEST',
}

export enum SignalPhase {
  NS_GREEN = 'NS_GREEN',
  NS_YELLOW = 'NS_YELLOW',
  ALL_RED_TO_EW = 'ALL_RED_TO_EW',
  EW_GREEN = 'EW_GREEN',
  EW_YELLOW = 'EW_YELLOW',
  ALL_RED_TO_NS = 'ALL_RED_TO_NS',
  EMERGENCY_TRANSITION = 'EMERGENCY_TRANSITION',
  EMERGENCY_NS_GREEN = 'EMERGENCY_NS_GREEN',
  EMERGENCY_EW_GREEN = 'EMERGENCY_EW_GREEN',
}

export enum VehicleType {
  CAR = 'car',
  BUS = 'bus',
  TRUCK = 'truck',
  MOTORCYCLE = 'motorcycle',
  AMBULANCE = 'ambulance',
}

export enum SimMode {
  DQN_ADAPTIVE = 'DQN_ADAPTIVE',
  FIXED_TIME = 'FIXED_TIME',
}

export enum CameraPreset {
  OVERVIEW = 'OVERVIEW',
  ISOMETRIC = 'ISOMETRIC',
  STREET = 'STREET',
  TOP_DOWN = 'TOP_DOWN',
  FOLLOW_AMBULANCE = 'FOLLOW_AMBULANCE',
  FOCUS_AGENT = 'FOCUS_AGENT',
}

export type CommMessageType = 'density' | 'congestion' | 'decision' | 'emergency' | 'clear';

export interface AgentConfig {
  id: string; // e.g., "AGENT_01"
  index: number; // 0..24
  row: number; // 0..4 (north to south)
  col: number; // 0..4 (west to east)
  x: number;
  z: number;
  avenue: string;
  street: string;
  zone: string;
  cameraCount: number;
  neighbors: string[];
}

export interface AgentState {
  id: string;
  location: string;
  zone: string;
  x: number;
  z: number;
  counts: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  totalVehicles: number;
  queueLength: number;
  densityPercent: number;
  phase: SignalPhase;
  phaseTimer: number;
  greenDuration: number;
  targetAxis: 'NS' | 'EW';
  decision: string;
  decisionReason: string;
  status: 'Active' | 'Coordinating' | 'Congested' | 'Emergency Priority';
  lastDecisionTime: number;
  pulseAge: number; // seconds since last decision pulse for 3D visual ring
  emergencyLocked: boolean;
  cameraCount: number;
  modeUsed: SimMode;
}

export interface VehicleState {
  id: number;
  type: VehicleType;
  x: number;
  z: number;
  heading: number; // radians, 0 = +Z (south), Math.PI = -Z (north), Math.PI/2 = +X (east), -Math.PI/2 = -X (west)
  speed: number;
  maxSpeed: number;
  targetSpeed: number;
  axis: 'NS' | 'EW';
  dirSign: 1 | -1; // +1 means increasing coord (+Z south or +X east)
  laneCoord: number; // fixed x if axis=NS, fixed z if axis=EW
  gridLine: number; // row or col index 0..4
  color: number;
  length: number;
  width: number;
  height: number;
  waitingTime: number;
  isStopped: boolean;
  isEmergency: boolean;
  lastTurnIntersection: string | null;
  routeIndex: number; // for ambulance route following
}

export interface CommMessage {
  id: string;
  timestamp: string;
  simSeconds: number;
  from: string;
  to: string;
  text: string;
  type: CommMessageType;
}

export interface PacketAnimation {
  id: number;
  fromId: string;
  toId: string;
  progress: number; // 0..1
  speed: number;
  type: CommMessageType;
}

export interface AmbulanceRouteNode {
  agentId: string;
  x: number;
  z: number;
  status: 'pending' | 'preparing' | 'cleared' | 'passed';
}

export interface AmbulanceState {
  active: boolean;
  vehicleId: number | null;
  detectedByCnn: boolean;
  confidence: number;
  cameraId: string;
  x: number;
  z: number;
  speedKmh: number;
  headingDeg: number;
  directionLabel: string;
  currentLocationLabel: string;
  nextAgentId: string | null;
  route: AmbulanceRouteNode[];
  elapsedSeconds: number;
  priorityStatus: 'Idle' | 'Detecting' | 'Coordinating' | 'Active Corridor' | 'Clearing';
  transitionNote: string;
  screenBbox: {
    visible: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
  } | null;
}

export interface RoadSegmentInfo {
  id: string;
  name: string;
  fromAgentId: string;
  toAgentId: string;
  orientation: 'H' | 'V';
  row: number;
  col: number;
  vehicleCount: number;
  densityPercent: number;
  status: 'Low' | 'Moderate' | 'Heavy';
  travelCondition: string;
  avgSpeedKmh: number;
  lastUpdated: string;
}

export interface CityMetricsSnapshot {
  connectedIntersections: number;
  activeAgents: number;
  totalVehicles: number;
  avgDensityPercent: number;
  congestedRoads: number;
  activeEmergencies: number;
  avgWaitSeconds: number;
  totalVehiclesServed: number;
  activeCommPackets: number;
  agentsDecidingCount: number;
  simTimeFormatted: string;
  simSeconds: number;
  simMode: SimMode;
  running: boolean;
}

export interface SimSnapshot {
  metrics: CityMetricsSnapshot;
  agents: AgentState[];
  commLog: CommMessage[];
  ambulance: AmbulanceState;
  roadSegments: RoadSegmentInfo[];
}

export interface ExperimentalMetricRow {
  metric: string;
  unit: string;
  fixedBaseline: number;
  dqnDemo: number;
  measuredFixed?: number;
  measuredDqn?: number;
  lowerIsBetter: boolean;
}
