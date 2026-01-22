# AGENTS.md - Ganaderia SaaS

This document provides guidance for AI coding agents working in this codebase.

## Project Overview

A livestock management SaaS application ("AgroGestion") built with Next.js 16, React 19,
TypeScript, and Tailwind CSS 4. The app manages cattle inventory, health events, milk
production, and inventory tracking for farms (fincas). UI uses Spanish for domain terms.

## Tech Stack

- **Framework**: Next.js 16.0.10 (App Router)
- **React**: 19.2.0
- **Language**: TypeScript 5 (strict mode enabled)
- **Styling**: Tailwind CSS 4 with shadcn/ui components
- **Database**: Supabase (PostgreSQL)
- **Auth**: Supabase Auth (Email/Password + Magic Link)
- **UI Components**: Radix UI primitives + class-variance-authority
- **Forms**: react-hook-form + zod validation
- **Date handling**: date-fns
- **Icons**: lucide-react

## Build & Development Commands

```bash
# Development server
npm run dev

# Production build
npm run build

# Run production server
npm run start

# Lint codebase
npm run lint
```

## Database Setup

1. Run `supabase/schema.sql` in Supabase SQL Editor to create tables and seed data
2. Configure `.env.local` with Supabase credentials (see `.env.local.example`)

## Testing

No test framework is currently configured. When adding tests, consider Vitest.

## Project Structure

```
app/                      # Next.js App Router pages
  layout.tsx              # Root layout (server component)
  page.tsx                # Main page (client component with AppProvider)
  globals.css             # Global styles and CSS variables

components/               # React components
  ui/                     # shadcn/ui primitive components
  *-view.tsx              # View components (animales-view, home-view, etc.)

lib/
  supabase/               # Supabase integration
    client.ts             # Supabase client singleton
    types.ts              # Database types (matches schema.sql)
    auth.ts               # Auth helper functions
    actions.ts            # Computed actions/alerts engine
    queries/              # Query modules per entity
      animales.ts
      eventos.ts
      lotes.ts
      inventario.ts
      produccion.ts
  config/
    action-windows.ts     # Configurable time windows for alerts
  types.ts                # Legacy TypeScript type definitions
  utils.ts                # Utility functions (cn helper)
  store.tsx               # React Context (wraps Supabase hooks)

hooks/                    # Custom React hooks
  use-auth.ts             # Authentication state and actions
  use-animales.ts         # Animals with derived state
  use-eventos.ts          # Event operations (append-only)
  use-lotes.ts            # Lotes management
  use-inventario.ts       # Inventory management
  use-produccion.ts       # Daily production
  use-acciones.ts         # Computed alerts for dashboard

supabase/
  schema.sql              # Complete database schema + seed data
```

## Code Style Guidelines

### TypeScript

- Strict mode is enabled (`"strict": true` in tsconfig.json)
- Use `import type { ... }` for type-only imports
- Database types in `lib/supabase/types.ts` use snake_case (matching PostgreSQL)
- App types in `lib/types.ts` use camelCase (legacy compatibility)

### Database Conventions

- Tables use snake_case: `animal_lotes`, `produccion_diaria`
- Events are **append-only** - never UPDATE or DELETE events
- Animal status is **derived** from last event via SQL view `v_animales_con_estado`
- Use views for computed data: `v_animales_con_estado`, `v_inventario_bajo`

### Imports

- Use path alias `@/*` for absolute imports from project root
- Order: React/external libraries first, then internal imports
- Example:
  ```typescript
  import { useState } from "react"
  import { useAuth } from "@/hooks/use-auth"
  import { supabase } from "@/lib/supabase/client"
  import type { DbAnimal } from "@/lib/supabase/types"
  ```

### Component Patterns

- Use `"use client"` directive for client components
- Export components as named exports using function declarations
- Use hooks from `hooks/` directory for data access

### Naming Conventions

- **Components**: PascalCase (`AnimalesView`, `PerfilAnimalView`)
- **Files**: kebab-case (`animales-view.tsx`, `use-animales.ts`)
- **DB columns**: snake_case (`fecha_nacimiento`, `finca_id`)
- **JS variables**: camelCase (`animalesFiltrados`, `setVista`)
- **Domain terms**: Spanish (finca, animal, lote, evento, arete)

### State Management

- Uses React Context (`AppProvider` in `lib/store.tsx`)
- Store wraps Supabase hooks for backward compatibility
- Direct hook usage recommended for new components:
  ```typescript
  import { useAnimales } from "@/hooks/use-animales"
  const { animales, loading, agregarAnimal } = useAnimales(fincaId)
  ```

### Authentication

- Dual auth: Email/Password OR Magic Link (user choice)
- Session persists across browser refreshes
- Auth state managed by `useAuth()` hook
- User must be linked to a `finca` via `usuarios` table

### Actions/Alerts Engine

- Alerts are **computed on-the-fly**, never stored
- Configurable time windows in `lib/config/action-windows.ts`
- Action types: parto_proximo, vacuna_vencida, inventario_bajo, etc.

## Important Notes

- `next.config.mjs` has `typescript.ignoreBuildErrors: true`
- Events are append-only - create correction events instead of editing
- Animal state (lactando, prenada, etc.) is derived from last event
- Mobile-first design with max-width container (`max-w-lg mx-auto`)

## Adding New Features

1. Add tables/columns to `supabase/schema.sql`
2. Add types to `lib/supabase/types.ts`
3. Create query functions in `lib/supabase/queries/`
4. Create hook in `hooks/`
5. Update `lib/store.tsx` if legacy compatibility needed
6. Create view component in `components/`

## Domain Model (Spanish Terms)

- **Finca**: Farm/Ranch
- **Animal**: Cattle (identified by `arete` - ear tag number)
- **Lote**: Batch/Group of animals (for fattening)
- **Evento**: Event (births, vaccinations, treatments, weighings)
- **Inventario**: Inventory (medicines, feed)
- **Alerta/Accion**: Computed alert (not stored)
- **Produccion**: Milk production records

## Event Types

Reproductivos: parto, celo, servicio, destete, secado, confirmacion_prenez
Sanitarios: vacuna, desparasitacion, tratamiento
Productivos: pesaje, produccion_leche
Finales: venta, muerte, compra
