import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { CreateEntryRequest } from "@shared/schema";

export function useEntries(filters?: { kpiId?: number; year?: number; month?: number }) {
  return useQuery({
    queryKey: [api.entries.list.path, filters],
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      if (filters?.kpiId) queryParams.set("kpiId", filters.kpiId.toString());
      if (filters?.year) queryParams.set("year", filters.year.toString());
      if (filters?.month) queryParams.set("month", filters.month.toString());
      
      const url = `${api.entries.list.path}?${queryParams.toString()}`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch entries");
      return api.entries.list.responses[200].parse(await res.json());
    },
    enabled: !!filters, // Only fetch if filters object is provided
  });
}

export function useCreateEntry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateEntryRequest) => {
      const res = await fetch(api.entries.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to create entry");
      }
      return api.entries.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.entries.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.stats.overview.path] });
    },
  });
}
