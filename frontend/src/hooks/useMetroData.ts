/**
 * Aggregates WebSocket updates into a single StationDisplayData object.
 * Falls back to demo data when backend is not connected.
 */
import { useEffect, useState, useRef, useCallback } from "react";
import type {
  CarriageDisplay,
  CrowdLevel,
  StationDisplayData,
  WSMessage,
} from "../types/metro";
import { useWebSocket } from "./useWebSocket";

interface CarriageState {
  carriage_id: string;
  estimated_occupancy: number;
  capacity: number;
  total_entries: number;
  total_exits: number;
  crowd_level: CrowdLevel;
  approach_count: number;
  predicted_exits: number | null;
  prediction_status: "UNAVAILABLE" | "EXPERIMENTAL" | "VALIDATED";
  stale: boolean;
  last_update: number; // timestamp ms
}

function crowdLevel(occ: number, cap: number): CrowdLevel {
  if (cap <= 0) return "UNKNOWN";
  const ratio = occ / cap;
  if (ratio < 0.5) return "LOW";
  if (ratio < 0.8) return "MODERATE";
  return "HIGH";
}

function toCarriageDisplay(s: CarriageState, num: number): CarriageDisplay {
  const avail = Math.max(0, s.capacity - s.estimated_occupancy);
  const pct = s.capacity > 0 ? (s.estimated_occupancy / s.capacity) * 100 : 0;
  return {
    carriage_number: num,
    estimated_occupancy: s.estimated_occupancy,
    capacity: s.capacity,
    available_capacity: avail,
    occupancy_pct: pct,
    crowd_level: s.crowd_level,
    predicted_exits: s.predicted_exits,
    prediction_status: s.prediction_status,
    stale: s.stale || Date.now() - s.last_update > 10_000,
  };
}

// Demo fallback
function demoData(): StationDisplayData {
  const carriages: CarriageDisplay[] = [1, 2, 3, 4, 5].map((n) => {
    const occ = Math.floor(Math.random() * 160) + 20;
    const cap = 180;
    return {
      carriage_number: n,
      estimated_occupancy: occ,
      capacity: cap,
      available_capacity: Math.max(0, cap - occ),
      occupancy_pct: (occ / cap) * 100,
      crowd_level: crowdLevel(occ, cap),
      predicted_exits: Math.floor(Math.random() * 15) + 2,
      prediction_status: "EXPERIMENTAL" as const,
      stale: false,
    };
  });
  return {
    train_id: "DEMO-001",
    train_name: "Poyezd 001",
    destination: "Buyuk Ipak Yo'li",
    next_station: "Tinchlik",
    carriages,
    source_type: "SIMULATION",
    connection_health: "DISCONNECTED",
    last_update: new Date().toISOString(),
    is_demo: true,
  };
}

export function useMetroData() {
  const { connected, lastMessage } = useWebSocket();
  const carriagesRef = useRef<Map<string, CarriageState>>(new Map());
  const trainInfoRef = useRef({ train_id: "", train_name: "" });
  const [data, setData] = useState<StationDisplayData>(demoData);

  // Process WS messages
  const processMessage = useCallback((msg: WSMessage) => {
    const p = msg.payload as Record<string, unknown>;
    const carriageId = (p.carriage_id as string) || "";
    const trainId = (p.train_id as string) || "";
    const capacity = (p.capacity as number) || 180;

    if (trainId) {
      trainInfoRef.current.train_id = trainId;
    }

    // Get or create carriage state
    let cs = carriagesRef.current.get(carriageId);
    if (!cs) {
      cs = {
        carriage_id: carriageId,
        estimated_occupancy: 0,
        capacity,
        total_entries: 0,
        total_exits: 0,
        crowd_level: "UNKNOWN",
        approach_count: 0,
        predicted_exits: null,
        prediction_status: "UNAVAILABLE",
        stale: false,
        last_update: Date.now(),
      };
      carriagesRef.current.set(carriageId, cs);
    }

    cs.last_update = Date.now();
    cs.stale = (p.stale as boolean) || false;

    if (msg.type === "occupancy_update") {
      const visible = (p.visible_person_count as number) ?? 0;
      const estimated = (p.estimated_occupancy as number) ?? 0;
      cs.estimated_occupancy = visible > 0 ? Math.max(visible, estimated) : estimated;
      cs.capacity = (p.capacity as number) ?? 180;
      cs.total_entries = (p.total_entries as number) ?? 0;
      cs.total_exits = (p.total_exits as number) ?? 0;
      cs.crowd_level = (p.crowd_level as CrowdLevel) ?? crowdLevel(cs.estimated_occupancy, cs.capacity);
    } else if (msg.type === "movement_update") {
      cs.approach_count = (p.approach_count as number) ?? 0;
    } else if (msg.type === "prediction_update") {
      cs.predicted_exits = (p.experimental_estimated_alighting as number) ?? null;
      cs.prediction_status = (p.prediction_status as "UNAVAILABLE" | "EXPERIMENTAL" | "VALIDATED") ?? "UNAVAILABLE";
    }
  }, []);

  // Build display data from accumulated state
  const buildDisplayData = useCallback((): StationDisplayData => {
    const carriageEntries = [...carriagesRef.current.entries()].sort(
      ([a], [b]) => a.localeCompare(b)
    );

    if (carriageEntries.length === 0) return demoData();

    const carriages = carriageEntries.map(([, cs], i) =>
      toCarriageDisplay(cs, i + 1)
    );

    return {
      train_id: trainInfoRef.current.train_id || "TRAIN-001",
      train_name: `Poyezd ${trainInfoRef.current.train_id?.replace(/\D/g, "") || "001"}`,
      destination: "Buyuk Ipak Yo'li",
      next_station: "Tinchlik",
      carriages,
      source_type: "SIMULATION",
      connection_health: "CONNECTED",
      last_update: new Date().toISOString(),
      is_demo: false,
    };
  }, []);

  // Handle incoming WS messages
  useEffect(() => {
    if (!lastMessage || !connected) return;
    processMessage(lastMessage);
    setData(buildDisplayData());
  }, [lastMessage, connected, processMessage, buildDisplayData]);

  // Demo fallback when disconnected
  useEffect(() => {
    if (!connected) {
      carriagesRef.current.clear();
      const t = setInterval(() => setData(demoData()), 3000);
      return () => clearInterval(t);
    }
  }, [connected]);

  return { data, connected };
}
