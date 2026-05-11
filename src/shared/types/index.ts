export interface GeoPoint {
  lat: number;
  lon: number;
}

export type Route = ReadonlyArray<GeoPoint>;

export type Unsubscribe = () => void;
