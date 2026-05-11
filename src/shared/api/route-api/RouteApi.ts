import type { GeoPoint, Route } from '@/shared/types';
import api from './Api';

export interface IRouteApi {
  getRoute(): Promise<Route>;
}

export class RouteApi implements IRouteApi {
  async getRoute(): Promise<Route> {
    const points = await api.getRoute();
    return points.map((p): GeoPoint => ({ lat: p.lat, lon: p.lon }));
  }
}

export const routeApi: IRouteApi = new RouteApi();
