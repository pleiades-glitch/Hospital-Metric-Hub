import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import type { 
  Domain, Department, Category, Kpi,
  InsertDomain, InsertDepartment, InsertCategory, InsertKpi 
} from "@shared/schema";

// === DOMAINS ===
export function useDomains() {
  return useQuery({
    queryKey: [api.domains.list.path],
    queryFn: async () => {
      const res = await fetch(api.domains.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch domains");
      return api.domains.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateDomain() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertDomain) => {
      const res = await fetch(api.domains.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create domain");
      return api.domains.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.domains.list.path] }),
  });
}

// === DEPARTMENTS ===
export function useDepartments() {
  return useQuery({
    queryKey: [api.departments_api.list.path],
    queryFn: async () => {
      const res = await fetch(api.departments_api.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch departments");
      return api.departments_api.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertDepartment) => {
      const res = await fetch(api.departments_api.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create department");
      return api.departments_api.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.departments_api.list.path] }),
  });
}

// === CATEGORIES ===
export function useCategories(departmentId?: number) {
  return useQuery({
    queryKey: [api.categories_api.list.path, { departmentId }],
    queryFn: async () => {
      const url = departmentId 
        ? buildUrl(api.categories_api.list.path) + `?departmentId=${departmentId}`
        : api.categories_api.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch categories");
      return api.categories_api.list.responses[200].parse(await res.json());
    },
    enabled: departmentId !== undefined || !departmentId, // If param provided, must be defined
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertCategory) => {
      const res = await fetch(api.categories_api.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create category");
      return api.categories_api.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.categories_api.list.path] });
      // Also helpful to invalidate queries specific to this department if we were caching by ID
      queryClient.invalidateQueries({ queryKey: [api.categories_api.list.path, { departmentId: variables.departmentId }] });
    },
  });
}

// === KPIs ===
export function useKpis(categoryId?: number) {
  return useQuery({
    queryKey: [api.kpis.list.path, { categoryId }],
    queryFn: async () => {
      const url = categoryId
        ? buildUrl(api.kpis.list.path) + `?categoryId=${categoryId}`
        : api.kpis.list.path;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch KPIs");
      return api.kpis.list.responses[200].parse(await res.json());
    },
    enabled: categoryId !== undefined || !categoryId,
  });
}

export function useCreateKpi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertKpi) => {
      const res = await fetch(api.kpis.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to create KPI");
      return api.kpis.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.kpis.list.path] }),
  });
}

export function useUpdateKpi() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertKpi>) => {
      const url = buildUrl(api.kpis.update.path, { id });
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update KPI");
      return api.kpis.update.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.kpis.list.path] }),
  });
}
