import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { departments, categories, kpis } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // === Domains ===
  app.get(api.domains.list.path, async (_req, res) => {
    const data = await storage.getDomains();
    res.json(data);
  });

  app.post(api.domains.create.path, async (req, res) => {
    try {
      const input = api.domains.create.input.parse(req.body);
      const data = await storage.createDomain(input.name);
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // === Departments ===
  app.get(api.departments_api.list.path, async (_req, res) => {
    const data = await storage.getDepartments();
    res.json(data);
  });

  app.post(api.departments_api.create.path, async (req, res) => {
    try {
      const input = api.departments_api.create.input.parse(req.body);
      const data = await storage.createDepartment({
        ...input,
        domainId: input.domainId ?? undefined
      });
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.departments_api.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.departments_api.update.input.extend({
        color: z.string().optional()
      }).parse(req.body);
      
      const data = await storage.updateDepartment(id, {
        ...input,
        domainId: input.domainId ?? undefined
      });
      res.json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.departments_api.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteDepartment(id);
    res.status(204).send();
  });

  // === Categories ===
  app.get(api.categories_api.list.path, async (req, res) => {
    const deptId = req.query.departmentId ? Number(req.query.departmentId) : undefined;
    const data = await storage.getCategories(deptId);
    res.json(data);
  });

  app.post(api.categories_api.create.path, async (req, res) => {
    try {
      const input = api.categories_api.create.input.parse(req.body);
      const data = await storage.createCategory(input);
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.patch(api.categories_api.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.categories_api.update.input.parse(req.body);
      const data = await storage.updateCategory(id, input);
      res.json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.categories_api.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteCategory(id);
    res.status(204).send();
  });

  // === KPIs ===
  app.get(api.kpis.list.path, async (req, res) => {
    const catId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
    const data = await storage.getKpis(catId);
    res.json(data);
  });

  app.post(api.kpis.create.path, async (req, res) => {
    try {
      const input = api.kpis.create.input.parse(req.body);
      const data = await storage.createKpi(input);
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });
  
  app.put(api.kpis.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.kpis.update.input.parse(req.body);
      const data = await storage.updateKpi(id, input);
      res.json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.kpis.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteKpi(id);
    res.status(204).send();
  });

  // === Entries ===
  app.post(api.entries.create.path, async (req, res) => {
    try {
      const input = api.entries.create.input.parse(req.body);
      
      // Calculate value if patient IDs are provided
      let finalValue = input.value;
      let finalPatientIds = input.patientIds;

      if (input.patientIds && input.patientIds.trim().length > 0) {
        // Split by comma or newline, trim, remove empty
        const ids = input.patientIds.split(/[\n,]+/).map(s => s.trim()).filter(s => s.length > 0);
        // Unique IDs
        const uniqueIds = Array.from(new Set(ids));
        finalValue = uniqueIds.length;
        finalPatientIds = uniqueIds.join(',');
      }

      const data = await storage.createEntry({
        ...input,
        value: finalValue,
        patientIds: finalPatientIds
      });
      res.status(201).json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  app.get(api.entries.list.path, async (req, res) => {
    const kpiId = req.query.kpiId ? Number(req.query.kpiId) : undefined;
    const year = req.query.year ? Number(req.query.year) : undefined;
    const month = req.query.month ? Number(req.query.month) : undefined;
    
    const data = await storage.getEntries({ kpiId, year, month });
    res.json(data);
  });

  app.patch(api.entries.update.path, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = api.entries.update.input.parse(req.body);
      
      let finalValue = input.value;
      let finalPatientIds = input.patientIds;

      if (input.patientIds !== undefined) {
        if (input.patientIds && input.patientIds.trim().length > 0) {
          const ids = input.patientIds.split(/[\n,]+/).map(s => s.trim()).filter(s => s.length > 0);
          const uniqueIds = Array.from(new Set(ids));
          finalValue = uniqueIds.length;
          finalPatientIds = uniqueIds.join(',');
        } else {
          finalValue = 0;
          finalPatientIds = '';
        }
      }

      const data = await storage.updateEntry(id, {
        ...input,
        value: finalValue,
        patientIds: finalPatientIds
      });
      res.json(data);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.delete(api.entries.delete.path, async (req, res) => {
    const id = Number(req.params.id);
    await storage.deleteEntry(id);
    res.status(204).send();
  });

  // === Stats / Aggregation ===
  app.get(api.stats.overview.path, async (req, res) => {
    const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
    
    const allKpis = await storage.getKpis();
    const allEntriesForYear = await storage.getEntries({ year });
    const depts = await storage.getDepartments();
    const cats = await storage.getCategories();
    const visibleCats = cats.filter(c => !c.hidden);
    const visibleCatIds = visibleCats.map(c => c.id);
    const visibleKpis = allKpis.filter(k => !k.hidden && visibleCatIds.includes(k.categoryId));
    const visibleKpiIds = visibleKpis.map(k => k.id);

    const filteredEntries = allEntriesForYear.filter(e => visibleKpiIds.includes(e.kpiId));
    
    // Group entries by KPI to find trends
    const recentStats = visibleKpis.slice(0, 5).map(k => {
      const kpiEntries = filteredEntries.filter(e => e.kpiId === k.id).sort((a, b) => b.month - a.month);
      const total = kpiEntries.reduce((sum, e) => sum + e.value, 0);
      const kpiDept = depts.find(d => d.id === visibleCats.find(c => c.id === k.categoryId)?.departmentId);
      return {
        kpiName: k.name,
        departmentName: kpiDept?.name,
        total,
        trend: 'stable' as const
      };
    });

    // Calculate category breakdown for pie chart
    const categoryBreakdown = visibleCats.map(cat => {
      const catKpis = visibleKpis.filter(k => k.categoryId === cat.id);
      const catKpiIds = catKpis.map(k => k.id);
      const total = filteredEntries
        .filter(e => catKpiIds.includes(e.kpiId))
        .reduce((sum, e) => sum + e.value, 0);
      const catDept = depts.find(d => d.id === cat.departmentId);
      return {
        name: cat.name,
        departmentName: catDept?.name,
        value: total
      };
    }).filter(c => c.value > 0); 

    // Quarterly aggregation
    const quarterlyData = [1, 2, 3, 4].map(q => {
      const startMonth = (q - 1) * 3 + 1;
      const endMonth = q * 3;
      const qEntries = filteredEntries.filter(e => e.month >= startMonth && e.month <= endMonth);
      
      // For quarterly, we can't easily map to one department if multiple are mixed,
      // but we'll provide the data and use default or first dept color if needed.
      return {
        name: `Q${q}`,
        value: qEntries.reduce((sum, e) => sum + e.value, 0)
      };
    });

    // Monthly aggregation for line chart
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyData = monthNames.map((name, i) => {
      const monthEntries = filteredEntries.filter(e => e.month === i + 1);
      return {
        name,
        value: monthEntries.reduce((sum, e) => sum + e.value, 0)
      };
    });

    const allDepts = await storage.getDepartments();
    const deptColors: Record<string, string> = {};
    allDepts.forEach(d => {
      if (d.color) deptColors[d.name] = d.color;
    });

    res.json({
      totalKpis: visibleKpis.length,
      totalEntries: filteredEntries.length,
      departmentsCount: depts.length,
      latestQuarterStats: recentStats,
      categoryBreakdown,
      quarterlyData: quarterlyData.map(q => ({
        ...q,
        // Color Q bars by name if we have a mapping
      })),
      monthlyData,
      departmentColors: deptColors
    });
  });

  app.get(api.stats.department.path, async (req, res) => {
    const deptId = Number(req.params.id);
    const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();
    
    const dept = await storage.getDepartment(deptId);
    if (!dept) return res.status(404).json({ message: "Department not found" });
    
    const cats = await storage.getCategories(deptId);
    const visibleCats = cats.filter(c => !c.hidden);
    
    // Build full hierarchy with entries
    const hierarchy = await Promise.all(visibleCats.map(async (cat) => {
      const catKpis = await storage.getKpis(cat.id);
      const visibleKpis = catKpis.filter(k => !k.hidden);
      
      const kpisWithData = await Promise.all(visibleKpis.map(async (kpi) => {
        const kpiEntries = await storage.getEntries({ kpiId: kpi.id, year });
        return {
          ...kpi,
          entries: kpiEntries
        };
      }));
      
      return {
        ...cat,
        kpis: kpisWithData
      };
    }));

    res.json({
      department: dept,
      year,
      categories: hierarchy
    });
  });

  // === Patient Repository ===
  app.get('/api/patients', async (_req, res) => {
    const allEntries = await storage.getEntries();
    const allKpis = await storage.getKpis();
    const allCats = await storage.getCategories();
    const allDepts = await storage.getDepartments();

    const patientRecords: any[] = [];

    for (const entry of allEntries) {
      if (entry.patientIds && entry.patientIds.trim().length > 0) {
        const kpi = allKpis.find(k => k.id === entry.kpiId);
        const cat = kpi ? allCats.find(c => c.id === kpi.categoryId) : null;
        const dept = cat ? allDepts.find(d => d.id === cat.departmentId) : null;

        const ids = entry.patientIds.split(',').map(id => id.trim()).filter(Boolean);
        
        for (const patientId of ids) {
          patientRecords.push({
            patientId,
            kpiName: kpi?.name || 'Unknown',
            kpiId: entry.kpiId,
            categoryName: cat?.name || 'Unknown',
            departmentName: dept?.name || 'Unknown',
            year: entry.year,
            month: entry.month,
            entryId: entry.id
          });
        }
      }
    }

    res.json(patientRecords);
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const depts = await storage.getDepartments();
  if (depts.length > 0) return; // Already seeded

  console.log("Seeding database...");

  // 1. Create Domain & Department
  const domain = await storage.createDomain("Clinical Operations");
  const dept = await storage.createDepartment({ name: "Male Ward", domainId: domain.id });

  // 2. Create Categories
  const catMandatory = await storage.createCategory({ name: "Mandatory KPIs", departmentId: dept.id });
  const catResp = await storage.createCategory({ name: "Respiratory", departmentId: dept.id });
  const catRenal = await storage.createCategory({ name: "Renal", departmentId: dept.id });

  // 3. Create KPIs
  // Mandatory
  const kpiPressure = await storage.createKpi({ 
    name: "Pressure Sore", 
    categoryId: catMandatory.id, 
    patientTracking: true,
    unit: "incidents",
    target: 0
  });
  const kpiFall = await storage.createKpi({ 
    name: "Fall Incidents", 
    categoryId: catMandatory.id, 
    patientTracking: true,
    unit: "incidents",
    target: 0
  });

  // Respiratory
  const kpiIntubated = await storage.createKpi({ 
    name: "Intubated Cases", 
    categoryId: catResp.id, 
    patientTracking: true,
    unit: "cases"
  });
  const kpiNiv = await storage.createKpi({ 
    name: "NIV Cases", 
    categoryId: catResp.id, 
    patientTracking: true,
    unit: "cases"
  });

  // Renal
  const kpiRdu = await storage.createKpi({ 
    name: "Number of RDU Sessions", 
    categoryId: catRenal.id, 
    patientTracking: false,
    unit: "sessions",
    target: 20
  });

  // 4. Create Entries (Q3 Data)
  const q3Data = [
    // NIV: Jul 2, Aug 3, Sep 6
    { kpiId: kpiNiv.id, month: 7, value: 2, patientIds: "P001, P002" },
    { kpiId: kpiNiv.id, month: 8, value: 3, patientIds: "P003, P004, P005" },
    { kpiId: kpiNiv.id, month: 9, value: 6, patientIds: "P006, P007, P008, P009, P010, P011" },
    
    // Intubation: Jul 1, Aug 0, Sep 0
    { kpiId: kpiIntubated.id, month: 7, value: 1, patientIds: "P012" },
    
    // Fall: 0, 0, 0 (No entries needed usually, but can add explicit 0s)
    { kpiId: kpiFall.id, month: 7, value: 0 },
    { kpiId: kpiFall.id, month: 8, value: 0 },
    { kpiId: kpiFall.id, month: 9, value: 0 },

    // Pressure Sore: 0, 0, 0
    { kpiId: kpiPressure.id, month: 7, value: 0 },
    { kpiId: kpiPressure.id, month: 8, value: 0 },
    { kpiId: kpiPressure.id, month: 9, value: 0 },

    // RDU: Jul 11, Aug 15, Sep 7 (Manual counts)
    { kpiId: kpiRdu.id, month: 7, value: 11 },
    { kpiId: kpiRdu.id, month: 8, value: 15 },
    { kpiId: kpiRdu.id, month: 9, value: 7 },
  ];

  for (const entry of q3Data) {
    await storage.createEntry({
      kpiId: entry.kpiId,
      year: 2024,
      month: entry.month,
      value: entry.value,
      patientIds: entry.patientIds
    });
  }

  console.log("Seeding complete.");
}
