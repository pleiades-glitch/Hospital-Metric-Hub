import { z } from 'zod';
import { 
  insertDomainSchema, 
  insertDepartmentSchema, 
  insertCategorySchema, 
  insertKpiSchema, 
  insertEntrySchema,
  domains,
  departments,
  categories,
  kpis,
  entries
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  // === Hierarchy Builder Routes ===
  domains: {
    list: {
      method: 'GET' as const,
      path: '/api/domains',
      responses: {
        200: z.array(z.custom<typeof domains.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/domains',
      input: insertDomainSchema,
      responses: {
        201: z.custom<typeof domains.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  departments: {
    list: {
      method: 'GET' as const,
      path: '/api/departments',
      responses: {
        200: z.array(z.custom<typeof departments.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/departments',
      input: insertDepartmentSchema,
      responses: {
        201: z.custom<typeof departments.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  categories: {
    list: {
      method: 'GET' as const,
      path: '/api/categories', // Can filter by ?departmentId=
      input: z.object({ departmentId: z.coerce.number().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof categories.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/categories',
      input: insertCategorySchema,
      responses: {
        201: z.custom<typeof categories.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  kpis: {
    list: {
      method: 'GET' as const,
      path: '/api/kpis', // Can filter by ?categoryId=
      input: z.object({ categoryId: z.coerce.number().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof kpis.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/kpis',
      input: insertKpiSchema,
      responses: {
        201: z.custom<typeof kpis.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/kpis/:id',
      input: insertKpiSchema.partial(),
      responses: {
        200: z.custom<typeof kpis.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/kpis/:id',
      responses: {
        204: z.null(),
        404: errorSchemas.notFound,
      },
    }
  },
  departments_api: {
    list: {
      method: 'GET' as const,
      path: '/api/departments',
      responses: {
        200: z.array(z.custom<typeof departments.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/departments',
      input: insertDepartmentSchema,
      responses: {
        201: z.custom<typeof departments.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/departments/:id',
      input: insertDepartmentSchema.partial(),
      responses: {
        200: z.custom<typeof departments.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/departments/:id',
      responses: {
        204: z.null(),
        404: errorSchemas.notFound,
      },
    }
  },
  categories_api: {
    list: {
      method: 'GET' as const,
      path: '/api/categories', // Can filter by ?departmentId=
      input: z.object({ departmentId: z.coerce.number().optional() }).optional(),
      responses: {
        200: z.array(z.custom<typeof categories.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/categories',
      input: insertCategorySchema,
      responses: {
        201: z.custom<typeof categories.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/categories/:id',
      input: insertCategorySchema.partial(),
      responses: {
        200: z.custom<typeof categories.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/categories/:id',
      responses: {
        204: z.null(),
        404: errorSchemas.notFound,
      },
    }
  },
  // === Data Entry Routes ===
  entries: {
    create: {
      method: 'POST' as const,
      path: '/api/entries',
      input: insertEntrySchema.extend({
        // Override patientIds to be optional string, backend logic will handle parsing
        patientIds: z.string().optional(), 
      }),
      responses: {
        201: z.custom<typeof entries.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    list: {
      method: 'GET' as const,
      path: '/api/entries',
      input: z.object({
        kpiId: z.coerce.number().optional(),
        year: z.coerce.number().optional(),
        month: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof entries.$inferSelect>()),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/entries/:id',
      input: insertEntrySchema.partial().extend({
        patientIds: z.string().optional(),
      }),
      responses: {
        200: z.custom<typeof entries.$inferSelect>(),
        400: errorSchemas.validation,
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/entries/:id',
      responses: {
        204: z.null(),
        404: errorSchemas.notFound,
      },
    }
  },

  // === Dashboard / Analytics Routes ===
  stats: {
    overview: {
      method: 'GET' as const,
      path: '/api/stats/overview',
      input: z.object({ year: z.coerce.number().optional() }).optional(),
      responses: {
        200: z.any(), // Returns DashboardStats complex object
      },
    },
    department: {
      method: 'GET' as const,
      path: '/api/stats/department/:id',
      input: z.object({ year: z.coerce.number().optional() }).optional(),
      responses: {
        200: z.any(), // Returns nested hierarchy with stats
      },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
