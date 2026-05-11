<script setup lang="ts">
import { watch } from 'vue';
import { FlightMap } from '@/widgets/flight-map';
import { FlightControls } from '@/widgets/flight-controls';
import { useLoadRoute } from '@/features/load-route';
import { useFlightSimulator } from '@/features/flight-control';

const { route, loading, load } = useLoadRoute();
const { simulator, status, speedKmh, position } = useFlightSimulator({ speedKmh: 300 });

watch(route, (next) => {
  if (next.length > 0) simulator.setRoute(next);
});

const handleLoad = async () => {
  try {
    await load();
  } catch (e) {
    console.error('Не удалось загрузить маршрут:', e);
  }
};

const handleStart = () => {
  if (status.value === 'paused') simulator.resume();
  else simulator.start();
};

const handleSpeed = (value: number) => {
  simulator.setSpeed(value);
};
</script>

<template>
  <main class="flight-page">
    <FlightMap :route="route" :position="position" />
    <FlightControls
      :status="status"
      :speed-kmh="speedKmh"
      :position="position"
      :has-route="route.length > 0"
      :loading="loading"
      @load-route="handleLoad"
      @start="handleStart"
      @pause="simulator.pause()"
      @resume="simulator.resume()"
      @reset="simulator.reset()"
      @update:speed-kmh="handleSpeed"
    />
  </main>
</template>

<style scoped>
.flight-page {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}
</style>
