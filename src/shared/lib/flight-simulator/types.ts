import type { GeoPoint, Route } from '@/shared/types';

export type FlightStatus = 'idle' | 'running' | 'paused' | 'finished';

export interface FlightPosition {
  coord: GeoPoint;
  bearing: number;
  segmentIndex: number;
  progressOnSegment: number;
  traveledKm: number;
  totalKm: number;
  elapsedMs: number;
}

export type FlightSimulatorEvents = {
  start: { route: Route; speedKmh: number };
  update: FlightPosition;
  pause: FlightPosition;
  resume: FlightPosition;
  reset: void;
  finish: FlightPosition;
  speedChange: { speedKmh: number };
  statusChange: { status: FlightStatus };
};
