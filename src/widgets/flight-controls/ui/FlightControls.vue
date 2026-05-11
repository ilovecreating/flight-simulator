<script setup lang="ts">
import { computed } from 'vue';
import type { FlightPosition, FlightStatus } from '@/shared/lib/flight-simulator';

const props = defineProps<{
  status: FlightStatus;
  speedKmh: number;
  position: FlightPosition | null;
  hasRoute: boolean;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'load-route'): void;
  (e: 'start'): void;
  (e: 'pause'): void;
  (e: 'resume'): void;
  (e: 'reset'): void;
  (e: 'update:speedKmh', value: number): void;
}>();

const elapsed = computed(() => {
  const ms = props.position?.elapsedMs ?? 0;
  const total = Math.floor(ms / 1000);
  const hh = String(Math.floor(total / 3600)).padStart(2, '0');
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
});

const lat = computed(() => props.position?.coord.lat.toFixed(5) ?? '—');
const lon = computed(() => props.position?.coord.lon.toFixed(5) ?? '—');

const canStart = computed(() => props.hasRoute && (props.status === 'idle' || props.status === 'finished'));
const canPause = computed(() => props.status === 'running');
const canResume = computed(() => props.status === 'paused');
const canReset = computed(() => props.hasRoute && props.status !== 'idle');

const onSpeedInput = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const value = Number(target.value);
  if (!Number.isFinite(value)) return;
  emit('update:speedKmh', Math.max(0, value));
};
</script>

<template>
  <div class="flight-controls">
    <section class="panel panel--top">
      <div class="row">
        <span class="label">Время</span>
        <span class="value mono">{{ elapsed }}</span>
      </div>
      <div class="row">
        <span class="label">Скорость</span>
        <input
          class="speed-input"
          type="number"
          min="0"
          step="10"
          :value="speedKmh"
          @input="onSpeedInput"
        />
        <span class="unit">км/ч</span>
      </div>
      <div class="row buttons">
        <button class="btn" :disabled="loading" @click="emit('load-route')">
          {{ loading ? 'Загрузка…' : 'Загрузить маршрут' }}
        </button>
        <button class="btn btn--primary" :disabled="!canStart" @click="emit('start')">
          Старт
        </button>
        <button class="btn" :disabled="!canPause" @click="emit('pause')">Пауза</button>
        <button class="btn" :disabled="!canResume" @click="emit('resume')">Продолжить</button>
        <button class="btn" :disabled="!canReset" @click="emit('reset')">Сброс</button>
      </div>
      <div class="row status">
        <span class="label">Статус</span>
        <span class="value">{{ status }}</span>
      </div>
    </section>

    <section class="panel panel--bottom mono">
      <div>lat: {{ lat }}</div>
      <div>lon: {{ lon }}</div>
    </section>
  </div>
</template>

<style scoped>
.flight-controls {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}

.panel {
  position: absolute;
  background: rgba(20, 20, 24, 0.85);
  color: #f3f4f6;
  border-radius: 8px;
  padding: 12px 14px;
  pointer-events: auto;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  font-size: 13px;
  line-height: 1.4;
}

.panel--top {
  top: 12px;
  left: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 280px;
}

.panel--bottom {
  bottom: 12px;
  right: 12px;
  text-align: right;
}

.row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.row.buttons {
  flex-wrap: wrap;
}

.label {
  color: #a3a8b3;
  min-width: 64px;
}

.value {
  color: #f3f4f6;
}

.mono {
  font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
}

.unit {
  color: #a3a8b3;
}

.speed-input {
  width: 80px;
  padding: 4px 6px;
  border-radius: 4px;
  border: 1px solid #3a3f4b;
  background: #14161b;
  color: #f3f4f6;
  font: inherit;
}

.btn {
  appearance: none;
  border: 1px solid #3a3f4b;
  background: #1f2330;
  color: #f3f4f6;
  padding: 6px 10px;
  border-radius: 4px;
  cursor: pointer;
  font: inherit;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn:hover:not(:disabled) {
  background: #2a3040;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn--primary {
  background: #1e88ff;
  border-color: #1e88ff;
}

.btn--primary:hover:not(:disabled) {
  background: #1976d2;
  border-color: #1976d2;
}

.status .value {
  text-transform: uppercase;
  font-size: 12px;
  letter-spacing: 0.04em;
  color: #1e88ff;
}
</style>
