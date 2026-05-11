import mitt, { type Emitter } from 'mitt';
import type { Route, Unsubscribe } from '@/shared/types';
import { bearingDeg, distanceKm, interpolate } from '@/shared/lib/geo';
import type { FlightPosition, FlightSimulatorEvents, FlightStatus } from './types';

export interface FlightSimulatorOptions {
  speedKmh?: number;
  route?: Route;
}

export class FlightSimulator<
  E extends FlightSimulatorEvents = FlightSimulatorEvents,
> {
  protected readonly emitter: Emitter<E>;
  protected _route: Route = [];
  protected _speedKmh: number;
  protected _status: FlightStatus = 'idle';

  protected segmentLengths: number[] = [];
  protected _totalKm = 0;

  protected rafId: number | null = null;
  protected lastTickAt = 0;
  protected elapsedMs = 0;
  protected traveledKm = 0;

  constructor(options: FlightSimulatorOptions = {}) {
    this.emitter = mitt<E>();
    this._speedKmh = options.speedKmh ?? 300;
    if (options.route && options.route.length > 0) {
      this.setRoute(options.route);
    }
  }

  get status(): FlightStatus {
    return this._status;
  }

  get speedKmh(): number {
    return this._speedKmh;
  }

  get route(): Route {
    return this._route;
  }

  get totalKm(): number {
    return this._totalKm;
  }

  setRoute(route: Route): void {
    this._route = route.slice();
    this.recomputeRouteMetrics();
    this.reset();
  }

  setSpeed(kmh: number): void {
    const next = Math.max(0, kmh);
    if (next === this._speedKmh) return;
    this._speedKmh = next;
    this.emit('speedChange', { speedKmh: next });
  }

  start(): void {
    if (this._status === 'running') return;
    if (this._route.length < 2) return;
    if (this._status === 'finished') {
      this.elapsedMs = 0;
      this.traveledKm = 0;
      this.emit('update', this.computePosition());
    }
    this.lastTickAt = this.now();
    this.setStatus('running');
    this.emit('start', { route: this._route, speedKmh: this._speedKmh });
    this.scheduleTick();
  }

  pause(): void {
    if (this._status !== 'running') return;
    this.cancelTick();
    this.setStatus('paused');
    this.emit('pause', this.computePosition());
  }

  resume(): void {
    if (this._status !== 'paused') return;
    this.lastTickAt = this.now();
    this.setStatus('running');
    this.emit('resume', this.computePosition());
    this.scheduleTick();
  }

  reset(): void {
    this.cancelTick();
    this.elapsedMs = 0;
    this.traveledKm = 0;
    this.setStatus('idle');
    this.emit('reset', undefined as E['reset']);
    if (this._route.length > 0) {
      this.emit('update', this.computePosition());
    }
  }

  destroy(): void {
    this.cancelTick();
    this.emitter.all.clear();
  }

  on<K extends keyof E>(event: K, handler: (payload: E[K]) => void): Unsubscribe {
    this.emitter.on(event, handler);
    return () => this.emitter.off(event, handler);
  }

  off<K extends keyof E>(event: K, handler: (payload: E[K]) => void): void {
    this.emitter.off(event, handler);
  }

  protected emit<K extends keyof E>(event: K, payload: E[K]): void {
    this.emitter.emit(event, payload);
  }

  protected setStatus(next: FlightStatus): void {
    if (this._status === next) return;
    this._status = next;
    this.emit('statusChange', { status: next });
  }

  protected recomputeRouteMetrics(): void {
    this.segmentLengths = [];
    this._totalKm = 0;
    for (let i = 0; i < this._route.length - 1; i++) {
      const len = distanceKm(this._route[i]!, this._route[i + 1]!);
      this.segmentLengths.push(len);
      this._totalKm += len;
    }
  }

  protected scheduleTick(): void {
    this.rafId = requestAnimationFrame(() => this.tick());
  }

  protected cancelTick(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  protected now(): number {
    return performance.now();
  }

  protected tick(): void {
    if (this._status !== 'running') return;
    const now = this.now();
    const dtMs = now - this.lastTickAt;
    this.lastTickAt = now;
    this.elapsedMs += dtMs;

    const deltaKm = (this._speedKmh / 3_600_000) * dtMs;
    this.traveledKm = Math.min(this.traveledKm + deltaKm, this._totalKm);

    const pos = this.computePosition();
    this.emit('update', pos);

    if (this.traveledKm >= this._totalKm) {
      this.setStatus('finished');
      this.emit('finish', pos);
      return;
    }

    this.scheduleTick();
  }

  protected computePosition(): FlightPosition {
    if (this._route.length === 0) {
      return {
        coord: { lat: 0, lon: 0 },
        bearing: 0,
        segmentIndex: 0,
        progressOnSegment: 0,
        traveledKm: 0,
        totalKm: 0,
        elapsedMs: this.elapsedMs,
      };
    }
    if (this._route.length === 1) {
      return {
        coord: this._route[0]!,
        bearing: 0,
        segmentIndex: 0,
        progressOnSegment: 0,
        traveledKm: 0,
        totalKm: 0,
        elapsedMs: this.elapsedMs,
      };
    }

    let acc = 0;
    for (let i = 0; i < this.segmentLengths.length; i++) {
      const segLen = this.segmentLengths[i]!;
      const segEnd = acc + segLen;
      const isLast = i === this.segmentLengths.length - 1;
      if (this.traveledKm <= segEnd || isLast) {
        const t = segLen > 0 ? Math.max(0, Math.min(1, (this.traveledKm - acc) / segLen)) : 0;
        const a = this._route[i]!;
        const b = this._route[i + 1]!;
        return {
          coord: interpolate(a, b, t),
          bearing: bearingDeg(a, b),
          segmentIndex: i,
          progressOnSegment: t,
          traveledKm: this.traveledKm,
          totalKm: this._totalKm,
          elapsedMs: this.elapsedMs,
        };
      }
      acc = segEnd;
    }

    const last = this._route[this._route.length - 1]!;
    return {
      coord: last,
      bearing: 0,
      segmentIndex: Math.max(0, this._route.length - 2),
      progressOnSegment: 1,
      traveledKm: this._totalKm,
      totalKm: this._totalKm,
      elapsedMs: this.elapsedMs,
    };
  }
}
