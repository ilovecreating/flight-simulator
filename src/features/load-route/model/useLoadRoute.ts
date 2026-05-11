import { ref, shallowRef } from 'vue';
import { routeApi, type IRouteApi } from '@/shared/api/route-api';
import type { Route } from '@/shared/types';

export const useLoadRoute = (api: IRouteApi = routeApi) => {
  const route = shallowRef<Route>([]);
  const loading = ref(false);
  const error = shallowRef<Error | null>(null);

  const load = async (): Promise<Route> => {
    loading.value = true;
    error.value = null;
    try {
      const result = await api.getRoute();
      route.value = result;
      return result;
    } catch (e) {
      const err = e instanceof Error ? e : new Error(String(e));
      error.value = err;
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return { route, loading, error, load };
};
