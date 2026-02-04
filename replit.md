# MediMetric - Clinical Governance KPI Dashboard

## Overview

MediMetric is a clinical governance application for tracking healthcare Key Performance Indicators (KPIs) across hospital departments. The system provides a hierarchical structure for organizing metrics (Domains → Departments → Categories → KPIs) with data entry capabilities, patient tracking, and visual dashboards with RAG (Red/Amber/Green) status indicators.

The application enables healthcare administrators to:
- Define organizational hierarchies and KPI structures
- Enter monthly KPI data with optional patient ID tracking
- View departmental dashboards with trend charts and performance metrics
- Monitor system-wide overview statistics with quarterly breakdowns

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state, with custom hooks per data domain
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (clinical blue palette)
- **Charts**: Recharts library for data visualization (line, bar, pie charts)
- **Forms**: React Hook Form with Zod validation

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints defined in `shared/routes.ts` with Zod schemas for type-safe request/response handling
- **Development**: Vite dev server with HMR proxied through Express
- **Production**: esbuild bundles server code, Vite builds static client assets

### Data Layer
- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: Defined in `shared/schema.ts` with relations between domains, departments, categories, KPIs, and entries
- **Validation**: drizzle-zod generates Zod schemas from database tables
- **Migrations**: Drizzle Kit for schema push (`db:push` command)

### Code Organization
```
client/src/
  ├── components/     # Reusable UI components
  ├── hooks/          # Data fetching hooks (use-hierarchy, use-entries, use-stats)
  ├── pages/          # Route components
  └── lib/            # Utilities and query client setup

server/
  ├── index.ts        # Express app setup
  ├── routes.ts       # API route handlers
  ├── storage.ts      # Database access layer (IStorage interface)
  └── db.ts           # Drizzle database connection

shared/
  ├── schema.ts       # Database schema and type exports
  └── routes.ts       # API route definitions with Zod schemas
```

### Key Design Decisions

1. **Shared Types**: The `shared/` directory contains schema and route definitions used by both client and server, ensuring type consistency across the stack.

2. **Storage Interface**: `IStorage` interface in `storage.ts` abstracts database operations, making it easier to swap implementations or add caching.

3. **Hierarchical Data Model**: Four-level hierarchy (Domain → Department → Category → KPI) with entries containing monthly values and optional patient IDs for drill-down analysis.

4. **RAG Status Calculation**: KPIs have configurable thresholds for green/amber/red status, supporting both "higher is better" and "lower is better" metrics.

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **connect-pg-simple**: Session storage for Express sessions (if authentication added)

### UI Libraries
- **Radix UI**: Headless component primitives for accessibility
- **Recharts**: Charting library for dashboard visualizations
- **date-fns**: Date formatting utilities
- **Lucide React**: Icon library

### Build Tools
- **Vite**: Frontend build and dev server
- **esbuild**: Server bundling for production
- **Drizzle Kit**: Database migration tooling

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Error overlay in development
- **@replit/vite-plugin-cartographer**: Development tooling
- **@replit/vite-plugin-dev-banner**: Development banner