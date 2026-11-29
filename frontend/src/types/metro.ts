// SMART METRO AI — Shared TypeScript Types
// Mirrors shared/schemas/data_contracts.py

export type SourceType = "LIVE_VIDEO" | "RECORDED_VIDEO" | "SIMULATION" | "MANUAL";
export type CrowdLevel = "LOW" | "MODERATE" | "HIGH" | "UNKNOWN";
export type MovementState = "STATIONARY" | "MOVING_TOWARD_DOOR" | "NEAR_DOOR" | "MOVING_AWAY" | "UNKNOWN";
export type PredictionStatus = "UNAVAILABLE" | "EXPERIMENTAL" | "VALIDATED";
export type ConnectionHealth = "CONNECTED" | "DEGRADED" | "DISCONNECTED";

export interface CarriageDisplay {
  carriage_number: number;
  estimated_occupancy: number;
  capacity: number;
  available_capacity: number;
  occupancy_pct: number;
  crowd_level: CrowdLevel;
  predicted_exits: number | null;
  prediction_status: PredictionStatus;
  stale: boolean;
}

export interface StationDisplayData {
  train_id: string;
  train_name: string;
  destination: string;
  next_station: string;
  carriages: CarriageDisplay[];
  source_type: SourceType;
  connection_health: ConnectionHealth;
  last_update: string;
  is_demo: boolean;
}

export interface OccupancyUpdate {
  train_id: string;
  carriage_id: string;
  timestamp: string;
  source_type: SourceType;
  visible_person_count: number;
  total_entries: number;
  total_exits: number;
  estimated_occupancy: number;
  capacity: number;
  available_capacity: number;
  crowd_level: CrowdLevel;
  stale: boolean;
}

export interface MovementUpdate {
  train_id: string;
  carriage_id: string;
  timestamp: string;
  approach_count: number;
  near_door_count: number;
  moving_away_count: number;
}

export interface PredictionUpdate {
  train_id: string;
  carriage_id: string;
  timestamp: string;
  approach_count: number;
  experimental_estimated_alighting: number;
  prediction_method: string;
  prediction_status: PredictionStatus;
  confidence_status: string;
}

export interface WSMessage {
  type: "occupancy_update" | "movement_update" | "prediction_update" | "system_event";
  payload: Record<string, unknown>;
}

export interface TrainConfig {
  train_id: string;
  name: string;
  destination: string;
  current_station: string;
  next_station: string;
  carriages: CarriageConfig[];
}

export interface CarriageConfig {
  carriage_id: string;
  carriage_number: number;
  capacity: number;
  camera_ids: string[];
}

export interface CameraStatus {
  camera_id: string;
  source: string;
  source_type: SourceType;
  is_active: boolean;
  fps_actual: number;
  inference_latency_ms: number;
  active_tracks: number;
}
