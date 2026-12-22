import { AgentConfig } from '../types/traffic';

export const GRID_SIZE = 5; // 5x5 = 25 intersections
export const BLOCK_SIZE = 32; // distance between intersection centers
export const ROAD_WIDTH = 9.2;
export const LANE_OFFSET = 2.15; // offset from road centerline to lane center
export const SIDEWALK_WIDTH = 2.2;
export const WORLD_HALF_EXTENT = ((GRID_SIZE - 1) * BLOCK_SIZE) / 2 + BLOCK_SIZE; // edge of spawned roads

export const AVENUE_NAMES = [
  'Harbor Ave',
  'Civic Blvd',
  'Central Meridian',
  'Innovation Way',
  'Skyline Ave',
];

export const STREET_NAMES = [
  'Northgate St',
  'Exchange St',
  'Metro Park St',
  'Commerce St',
  'Medical Center Rd',
];

export function gridIndexToCoord(idx: number): number {
  return (idx - (GRID_SIZE - 1) / 2) * BLOCK_SIZE;
}

export function getAgentId(row: number, col: number): string {
  const num = row * GRID_SIZE + col + 1;
  return `AGENT_${String(num).padStart(2, '0')}`;
}

function getZoneName(row: number, col: number): string {
  if (row >= 3 && col <= 1) return 'Hospital District';
  if (row >= 1 && row <= 3 && col >= 1 && col <= 3) return 'Financial Core';
  if (row === 0) return 'North Innovation Park';
  if (col === 4) return 'East Medical & Tech';
  if (row === 4) return 'South Civic Gateway';
  return 'Metro Mixed District';
}

export const CITY_AGENTS: AgentConfig[] = (() => {
  const list: AgentConfig[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const id = getAgentId(row, col);
      const neighbors: string[] = [];
      if (row > 0) neighbors.push(getAgentId(row - 1, col));
      if (row < GRID_SIZE - 1) neighbors.push(getAgentId(row + 1, col));
      if (col > 0) neighbors.push(getAgentId(row, col - 1));
      if (col < GRID_SIZE - 1) neighbors.push(getAgentId(row, col + 1));

      const isCore = row >= 1 && row <= 3 && col >= 1 && col <= 3;
      list.push({
        id,
        index: row * GRID_SIZE + col,
        row,
        col,
        x: gridIndexToCoord(col),
        z: gridIndexToCoord(row),
        avenue: AVENUE_NAMES[col],
        street: STREET_NAMES[row],
        zone: getZoneName(row, col),
        cameraCount: isCore ? 4 : 3,
        neighbors,
      });
    }
  }
  return list;
})();

export const AGENT_BY_ID: Map<string, AgentConfig> = new Map(
  CITY_AGENTS.map((a) => [a.id, a])
);

export interface CommEdge {
  id: string;
  from: AgentConfig;
  to: AgentConfig;
}

export const COMM_EDGES: CommEdge[] = (() => {
  const edges: CommEdge[] = [];
  for (let row = 0; row < GRID_SIZE; row++) {
    for (let col = 0; col < GRID_SIZE; col++) {
      const curr = AGENT_BY_ID.get(getAgentId(row, col))!;
      if (col < GRID_SIZE - 1) {
        const right = AGENT_BY_ID.get(getAgentId(row, col + 1))!;
        edges.push({ id: `${curr.id}-${right.id}`, from: curr, to: right });
      }
      if (row < GRID_SIZE - 1) {
        const down = AGENT_BY_ID.get(getAgentId(row + 1, col))!;
        edges.push({ id: `${curr.id}-${down.id}`, from: curr, to: down });
      }
    }
  }
  return edges;
})();

// Predefined emergency ambulance corridor through the heart of the city:
// Starts south of AGENT_21 (West Hospital) -> north up Civic Blvd (row 4->3->2)
// -> east along Metro Park St (col 1->2->3->4) to East Medical Tower.
export const AMBULANCE_CORRIDOR_IDS: string[] = [
  'AGENT_22', // (row 4, col 1)
  'AGENT_17', // (row 3, col 1)
  'AGENT_12', // (row 2, col 1)
  'AGENT_13', // (row 2, col 2) - Central intersection
  'AGENT_14', // (row 2, col 3)
  'AGENT_15', // (row 2, col 4)
];

// Explicit waypoints defining the exact turning path of the ambulance in world space
export interface RouteWaypoint {
  x: number;
  z: number;
  axis: 'NS' | 'EW';
  dirSign: 1 | -1;
  agentId?: string;
}

export const AMBULANCE_WAYPOINTS: RouteWaypoint[] = (() => {
  const xCol1 = gridIndexToCoord(1);
  const zRow4 = gridIndexToCoord(4);
  const zRow2 = gridIndexToCoord(2);
  const xCol4 = gridIndexToCoord(4);

  return [
    { x: xCol1 + LANE_OFFSET, z: zRow4 + 28, axis: 'NS', dirSign: -1 },
    { x: xCol1 + LANE_OFFSET, z: zRow4, axis: 'NS', dirSign: -1, agentId: 'AGENT_22' },
    { x: xCol1 + LANE_OFFSET, z: gridIndexToCoord(3), axis: 'NS', dirSign: -1, agentId: 'AGENT_17' },
    { x: xCol1 + LANE_OFFSET, z: zRow2 + LANE_OFFSET, axis: 'NS', dirSign: -1, agentId: 'AGENT_12' },
    { x: gridIndexToCoord(2), z: zRow2 + LANE_OFFSET, axis: 'EW', dirSign: 1, agentId: 'AGENT_13' },
    { x: gridIndexToCoord(3), z: zRow2 + LANE_OFFSET, axis: 'EW', dirSign: 1, agentId: 'AGENT_14' },
    { x: xCol4, z: zRow2 + LANE_OFFSET, axis: 'EW', dirSign: 1, agentId: 'AGENT_15' },
    { x: xCol4 + 28, z: zRow2 + LANE_OFFSET, axis: 'EW', dirSign: 1 },
  ];
})();
