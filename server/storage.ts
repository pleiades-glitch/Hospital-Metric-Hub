import { db } from "./db";
import {
  domains, departments, categories, kpis, entries,
  type Domain, type Department, type Category, type Kpi, type Entry,
  type CreateEntryRequest,
  type KpiWithHierarchy
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Hierarchy
  getDomains(): Promise<Domain[]>;
  createDomain(name: string): Promise<Domain>;
  
  getDepartments(): Promise<Department[]>;
  createDepartment(dept: { name: string, domainId?: number }): Promise<Department>;
  getDepartment(id: number): Promise<Department | undefined>;
  updateDepartment(id: number, dept: Partial<typeof departments.$inferInsert>): Promise<Department>;
  deleteDepartment(id: number): Promise<void>;

  getCategories(departmentId?: number): Promise<Category[]>;
  createCategory(cat: { name: string, departmentId: number }): Promise<Category>;
  updateCategory(id: number, cat: Partial<typeof categories.$inferInsert>): Promise<Category>;
  deleteCategory(id: number): Promise<void>;

  getKpis(categoryId?: number): Promise<Kpi[]>;
  getKpi(id: number): Promise<Kpi | undefined>;
  createKpi(kpi: typeof kpis.$inferInsert): Promise<Kpi>;
  updateKpi(id: number, kpi: Partial<typeof kpis.$inferInsert>): Promise<Kpi>;
  deleteKpi(id: number): Promise<void>;
  
  getFullKpiHierarchy(): Promise<KpiWithHierarchy[]>;

  // Entries
  createEntry(entry: typeof entries.$inferInsert): Promise<Entry>;
  getEntries(filters?: { kpiId?: number, year?: number, month?: number }): Promise<Entry[]>;
  getEntry(id: number): Promise<Entry | undefined>;
  updateEntry(id: number, entry: Partial<typeof entries.$inferInsert>): Promise<Entry>;
  deleteEntry(id: number): Promise<void>;
  getEntriesForDepartment(departmentId: number, year: number): Promise<(Entry & { kpi: Kpi })[]>;
}

export class DatabaseStorage implements IStorage {
  async getDomains(): Promise<Domain[]> {
    return await db.select().from(domains);
  }

  async createDomain(name: string): Promise<Domain> {
    const [domain] = await db.insert(domains).values({ name }).returning();
    return domain;
  }

  async getDepartments(): Promise<Department[]> {
    return await db.select().from(departments);
  }

  async createDepartment(dept: { name: string, domainId?: number }): Promise<Department> {
    const [newDept] = await db.insert(departments).values(dept).returning();
    return newDept;
  }
  
  async getDepartment(id: number): Promise<Department | undefined> {
    const [dept] = await db.select().from(departments).where(eq(departments.id, id));
    return dept;
  }

  async updateDepartment(id: number, deptData: Partial<typeof departments.$inferInsert>): Promise<Department> {
    const [updated] = await db.update(departments).set(deptData).where(eq(departments.id, id)).returning();
    return updated;
  }

  async deleteDepartment(id: number): Promise<void> {
    await db.delete(departments).where(eq(departments.id, id));
  }

  async getCategories(departmentId?: number): Promise<Category[]> {
    if (departmentId) {
      return await db.select().from(categories).where(eq(categories.departmentId, departmentId));
    }
    return await db.select().from(categories);
  }

  async createCategory(cat: { name: string, departmentId: number }): Promise<Category> {
    const [newCat] = await db.insert(categories).values(cat).returning();
    return newCat;
  }

  async updateCategory(id: number, catData: Partial<typeof categories.$inferInsert>): Promise<Category> {
    const [updated] = await db.update(categories).set(catData).where(eq(categories.id, id)).returning();
    return updated;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  async getKpis(categoryId?: number): Promise<Kpi[]> {
    if (categoryId) {
      return await db.select().from(kpis).where(eq(kpis.categoryId, categoryId));
    }
    return await db.select().from(kpis);
  }

  async getKpi(id: number): Promise<Kpi | undefined> {
    const [kpi] = await db.select().from(kpis).where(eq(kpis.id, id));
    return kpi;
  }

  async createKpi(kpi: typeof kpis.$inferInsert): Promise<Kpi> {
    const [newKpi] = await db.insert(kpis).values(kpi).returning();
    return newKpi;
  }
  
  async updateKpi(id: number, kpiData: Partial<typeof kpis.$inferInsert>): Promise<Kpi> {
    const [updated] = await db.update(kpis).set(kpiData).where(eq(kpis.id, id)).returning();
    return updated;
  }

  async deleteKpi(id: number): Promise<void> {
    await db.delete(kpis).where(eq(kpis.id, id));
  }

  async getFullKpiHierarchy(): Promise<KpiWithHierarchy[]> {
    const result = await db.query.kpis.findMany({
      with: {
        category: {
          with: {
            department: {
              with: {
                domain: true
              }
            }
          }
        }
      }
    });
    return result;
  }

  async createEntry(entry: typeof entries.$inferInsert): Promise<Entry> {
    const [newEntry] = await db.insert(entries).values(entry).returning();
    return newEntry;
  }

  async getEntries(filters?: { kpiId?: number, year?: number, month?: number }): Promise<Entry[]> {
    const conditions = [];
    if (filters?.kpiId) conditions.push(eq(entries.kpiId, filters.kpiId));
    if (filters?.year) conditions.push(eq(entries.year, filters.year));
    if (filters?.month) conditions.push(eq(entries.month, filters.month));

    return await db.select().from(entries)
      .where(and(...conditions))
      .orderBy(desc(entries.year), desc(entries.month));
  }

  async getEntry(id: number): Promise<Entry | undefined> {
    const [entry] = await db.select().from(entries).where(eq(entries.id, id));
    return entry;
  }

  async updateEntry(id: number, entryData: Partial<typeof entries.$inferInsert>): Promise<Entry> {
    const [updated] = await db.update(entries)
      .set({ ...entryData, updatedAt: new Date() })
      .where(eq(entries.id, id))
      .returning();
    return updated;
  }

  async deleteEntry(id: number): Promise<void> {
    await db.delete(entries).where(eq(entries.id, id));
  }

  async getEntriesForDepartment(departmentId: number, year: number): Promise<(Entry & { kpi: Kpi })[]> {
    // Join from Entry -> KPI -> Category -> Department
    const rows = await db.select({
        entry: entries,
        kpi: kpis
      })
      .from(entries)
      .innerJoin(kpis, eq(entries.kpiId, kpis.id))
      .innerJoin(categories, eq(kpis.categoryId, categories.id))
      .where(and(
        eq(categories.departmentId, departmentId),
        eq(entries.year, year)
      ));
      
    return rows.map(r => ({ ...r.entry, kpi: r.kpi }));
  }
}

export const storage = new DatabaseStorage();
