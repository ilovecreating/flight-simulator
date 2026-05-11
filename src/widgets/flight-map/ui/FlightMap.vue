<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import OSM from 'ol/source/OSM';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import Feature from 'ol/Feature';
import LineString from 'ol/geom/LineString';
import Point from 'ol/geom/Point';
import { fromLonLat } from 'ol/proj';
import Style from 'ol/style/Style';
import Stroke from 'ol/style/Stroke';
import Icon from 'ol/style/Icon';
import 'ol/ol.css';

import type { GeoPoint, Route } from '@/shared/types';
import type { FlightPosition } from '@/shared/lib/flight-simulator';

const props = defineProps<{
  route: Route;
  position: FlightPosition | null;
}>();

const mapEl = ref<HTMLDivElement | null>(null);

let map: Map | null = null;
let traveledFeature: Feature<LineString> | null = null;
let remainingFeature: Feature<LineString> | null = null;
let planeFeature: Feature<Point> | null = null;
let planeIcon: Icon | null = null;

const toMapCoord = (p: GeoPoint): [number, number] =>
  fromLonLat([p.lon, p.lat]) as [number, number];

onMounted(() => {
  const traveledStyle = new Style({
    stroke: new Stroke({ color: '#1e88ff', width: 4 }),
  });
  const remainingStyle = new Style({
    stroke: new Stroke({ color: '#1e88ff', width: 3, lineDash: [6, 8] }),
  });

  traveledFeature = new Feature<LineString>();
  traveledFeature.setStyle(traveledStyle);

  remainingFeature = new Feature<LineString>();
  remainingFeature.setStyle(remainingStyle);

  planeIcon = new Icon({
    src: `${import.meta.env.BASE_URL}plane.png`,
    anchor: [0.5, 0.5],
    rotateWithView: false,
    rotation: 0,
  });
  planeFeature = new Feature<Point>();
  planeFeature.setStyle(new Style({ image: planeIcon }));

  const source = new VectorSource({
    features: [remainingFeature, traveledFeature, planeFeature],
  });

  map = new Map({
    target: mapEl.value!,
    layers: [
      new TileLayer({ source: new OSM() }),
      new VectorLayer({ source }),
    ],
    view: new View({
      center: fromLonLat([30.3, 59.9]),
      zoom: 10,
    }),
    controls: [],
  });

  applyRoute(props.route);
  if (props.position) applyPosition(props.position);
});

onBeforeUnmount(() => {
  map?.setTarget(undefined);
  map = null;
  traveledFeature = null;
  remainingFeature = null;
  planeFeature = null;
  planeIcon = null;
});

const applyRoute = (route: Route) => {
  if (!map || !traveledFeature || !remainingFeature || !planeFeature) return;
  if (route.length < 2) {
    traveledFeature.setGeometry(undefined);
    remainingFeature.setGeometry(undefined);
    planeFeature.setGeometry(undefined);
    return;
  }
  const coords = route.map(toMapCoord);
  const fullLine = new LineString(coords);
  remainingFeature.setGeometry(fullLine);
  traveledFeature.setGeometry(new LineString([coords[0]!, coords[0]!]));
  planeFeature.setGeometry(new Point(coords[0]!));
  map.getView().fit(fullLine.getExtent(), {
    padding: [60, 60, 60, 60],
    duration: 400,
    maxZoom: 13,
  });
};

const applyPosition = (pos: FlightPosition) => {
  if (!map || !traveledFeature || !remainingFeature || !planeFeature || !planeIcon) return;
  if (props.route.length < 2) return;

  const routeCoords = props.route.map(toMapCoord);
  const planeCoord = toMapCoord(pos.coord);

  const traveled: [number, number][] = [];
  for (let i = 0; i <= pos.segmentIndex; i++) traveled.push(routeCoords[i]!);
  traveled.push(planeCoord);

  const remaining: [number, number][] = [planeCoord];
  for (let i = pos.segmentIndex + 1; i < routeCoords.length; i++) remaining.push(routeCoords[i]!);

  traveledFeature.setGeometry(new LineString(traveled));
  remainingFeature.setGeometry(new LineString(remaining));
  planeFeature.setGeometry(new Point(planeCoord));

  planeIcon.setRotation(((pos.bearing - 90) * Math.PI) / 180);
};

watch(
  () => props.route,
  (route) => applyRoute(route),
);

watch(
  () => props.position,
  (pos) => {
    if (pos) applyPosition(pos);
  },
);
</script>

<template>
  <div ref="mapEl" class="flight-map" />
</template>

<style scoped>
.flight-map {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
