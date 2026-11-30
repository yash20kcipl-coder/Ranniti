import { MapGisQueries, type MapAnalyticsParams } from '../../queries/mapGis.queries';

export class MapGisService {
  static async getElections(tenantDbName?: string | null) {
    return await MapGisQueries.getMapElections(tenantDbName);
  }

  static async getAnalytics(params: MapAnalyticsParams, tenantDbName?: string | null) {
    return await MapGisQueries.getMapAnalytics(params, tenantDbName);
  }

  static async searchEntities(q: string, tenantDbName?: string | null) {
    return await MapGisQueries.searchMapEntities(q, tenantDbName);
  }
}
