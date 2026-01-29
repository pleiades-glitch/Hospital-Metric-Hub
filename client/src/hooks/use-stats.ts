import { useQuery } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";

export function useOverviewStats(year?: number) {
  return useQuery({
    queryKey: [api.stats.overview.path, { year }],
    queryFn: async () => {
      const url = year 
        ? `${api.stats.overview.path}?year=${year}` 
        : api.stats.overview.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch overview stats");
      // Note: Response schema is simplified in routes as 'any' but contains DashboardStats
      return await res.json();
    },
  });
}

export function useDepartmentStats(departmentId: number, year?: number) {
  return useQuery({
    queryKey: [api.stats.department.path, departmentId, { year }],
    queryFn: async () => {
      const baseUrl = buildUrl(api.stats.department.path, { id: departmentId });
      const url = year ? `${baseUrl}?year=${year}` : baseUrl;
      
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch department stats");
      return await res.json(); // Returns DepartmentWithHierarchy + agg stats
    },
    enabled: !!departmentId,
  });
}
