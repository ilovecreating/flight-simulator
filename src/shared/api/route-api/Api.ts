import type { GeoPoint, Route } from '@/shared/types';

class Api {
  getRoute(): Promise<Route> {
    return new Promise<Route>((resolve) => {
      setTimeout(() => {
        const points: GeoPoint[] = [
          { lat: 59.8678, lon: 30.1932 },
          { lat: 59.8112, lon: 30.3502 },
          { lat: 59.8615, lon: 30.5232 },
          { lat: 59.9536, lon: 30.5178 },
          { lat: 59.9928, lon: 30.2948 },
        ];
        resolve(points);
      }, 500);
    });
  }
}

export default new Api();
