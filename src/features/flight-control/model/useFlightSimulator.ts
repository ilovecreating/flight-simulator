import { onBeforeUnmount, ref, shallowRef } from 'vue';
import {
  FlightSimulator,
  type FlightPosition,
  type FlightSimulatorOptions,
  type FlightStatus,
} from '@/shared/lib/flight-simulator';

export const useFlightSimulator = (
  source: FlightSimulator | FlightSimulatorOptions = {},
) => {
  const simulator = source instanceof FlightSimulator ? source : new FlightSimulator(source);

  const status = ref<FlightStatus>(simulator.status);
  const speedKmh = ref<number>(simulator.speedKmh);
  const position = shallowRef<FlightPosition | null>(null);

  const offUpdate = simulator.on('update', (p) => (position.value = p));
  const offStatus = simulator.on('statusChange', (e) => (status.value = e.status));
  const offSpeed = simulator.on('speedChange', (e) => (speedKmh.value = e.speedKmh));
  const offReset = simulator.on('reset', () => (position.value = null));

  onBeforeUnmount(() => {
    offUpdate();
    offStatus();
    offSpeed();
    offReset();
    simulator.destroy();
  });

  return { simulator, status, speedKmh, position };
};
