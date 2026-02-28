import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const domains = pgTable("domains", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
});

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  domainId: integer("domain_id").references(() => domains.id),
  color: text("color").default("#1a80bb"), // Default blue from palette
});

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  departmentId: integer("department_id").references(() => departments.id).notNull(),
  hidden: boolean("hidden").default(false).notNull(),
});

export const kpis = pgTable("kpis", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  categoryId: integer("category_id").references(() => categories.id).notNull(),
  patientTracking: boolean("patient_tracking").default(false).notNull(),
  target: integer("target"), // Optional target value for RAG status
  thresholdGreen: integer("threshold_green"), // Value to be considered 'Green'
  thresholdAmber: integer("threshold_amber"), // Value to be considered 'Amber'
  unit: text("unit").default("count"), // e.g., 'count', 'rate', 'days'
  owner: text("owner"), // KPI Owner
  description: text("description"),
  hidden: boolean("hidden").default(false).notNull(),
});

export const entries = pgTable("entries", {
  id: serial("id").primaryKey(),
  kpiId: integer("kpi_id").references(() => kpis.id).notNull(),
  year: integer("year").notNull(),
  month: integer("month").notNull(), // 1-12
  value: integer("value").notNull(), // The calculated count
  patientIds: text("patient_ids"), // Comma-separated or JSON string of IDs
  updatedAt: timestamp("updated_at").defaultNow(),
});

// === RELATIONS ===

export const domainsRelations = relations(domains, ({ many }) => ({
  departments: many(departments),
}));

export const departmentsRelations = relations(departments, ({ one, many }) => ({
  domain: one(domains, {
    fields: [departments.domainId],
    references: [domains.id],
  }),
  categories: many(categories),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  department: one(departments, {
    fields: [categories.departmentId],
    references: [departments.id],
  }),
  kpis: many(kpis),
}));

export const kpisRelations = relations(kpis, ({ one, many }) => ({
  category: one(categories, {
    fields: [kpis.categoryId],
    references: [categories.id],
  }),
  entries: many(entries),
}));

export const entriesRelations = relations(entries, ({ one }) => ({
  kpi: one(kpis, {
    fields: [entries.kpiId],
    references: [kpis.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertDomainSchema = createInsertSchema(domains).omit({ id: true });
export const insertDepartmentSchema = createInsertSchema(departments).omit({ id: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true });
export const insertKpiSchema = createInsertSchema(kpis).omit({ id: true });
export const insertEntrySchema = createInsertSchema(entries).omit({ id: true, updatedAt: true });

// === EXPLICIT API CONTRACT TYPES ===

export type Domain = typeof domains.$inferSelect;
export type Department = typeof departments.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Kpi = typeof kpis.$inferSelect;
export type Entry = typeof entries.$inferSelect;

// Composite types for the UI
export type KpiWithHierarchy = Kpi & {
  category: Category & {
    department: Department & {
      domain: Domain | null
    }
  }
};

export type DepartmentWithHierarchy = Department & {
  categories: (Category & {
    kpis: Kpi[]
  })[]
};

export type EntryWithKpi = Entry & {
  kpi: Kpi
};

// Request Types
export type CreateEntryRequest = z.infer<typeof insertEntrySchema>;
export type UpdateEntryRequest = Partial<CreateEntryRequest>;

// Dashboard Aggregation Types
export interface DashboardStats {
  totalKpis: number;
  totalEntries: number;
  departmentsCount: number;
  latestQuarterStats: {
    kpiName: string;
    total: number;
    trend: 'up' | 'down' | 'stable';
  }[];
}

export interface KpiTrendData {
  kpiName: string;
  monthlyData: { month: string; value: number }[];
  quarterlyData: { quarter: string; value: number }[];
  yearlyTotal: number;
}
