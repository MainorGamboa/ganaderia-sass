Include seed data in the SQL schema2. Let users choose between Email/Password OR Magic Link in the login screen
3. Use explicit columns for common event data fields instead of JSONB
4. Review the plan with updates from ./idea.md
The idea.md file provides key insights that should update my plan:
1. Events are append-only - Never update or delete events (only add corrections)
2. Actions are computed, not stored - Generated on read, never persisted long-term
3. Animal status is derived, not stored - ACTIVE, SOLD, DEAD computed from events
4. Genetics structure - damId/sireId for family tree (parents optional)
5. Value field on events - For weight, milk liters, etc. (explicit columns as user requested)
6. Soft constraints - No blocking logic, missing data acceptable
7. Mobile-first, 2-3 taps - Critical UX principle
Let me revise my plan with these insights.
Excellent! The idea.md provides crucial context. Let me revise the plan based on these key insights:
---
Updated Migration Plan: Supabase Integration
Key Insights from idea.md
| Principle | Impact on Design |
|-----------|------------------|
| Events are append-only | Never UPDATE/DELETE events, add corrections instead |
| Actions computed, not stored | Generate alerts/actions on-the-fly from events |
| Animal status is DERIVED | No estado_actual column - compute from last event |
| Genetics-lite | Add dam_id / sire_id for family tree |
| Value field on events | Replace JSONB datos with explicit columns |
| 2-3 taps for any action | Auth must persist session, quick flows |
---
Revised Database Schema
-- ============================================
-- GANADERIA SAAS - SUPABASE SCHEMA
-- ============================================
-- 1. FINCAS (Farms)
CREATE TABLE fincas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  ubicacion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- 2. USUARIOS (Users) - Links to Supabase Auth
CREATE TABLE usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  rol TEXT CHECK (rol IN ('dueno', 'peon')) NOT NULL,
  nombre TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- 3. ANIMALES (Animals) - Genetics-lite with dam_id/sire_id
CREATE TABLE animales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  arete TEXT NOT NULL,
  nombre TEXT,
  tipo TEXT CHECK (tipo IN ('leche', 'engorde', 'mixto')) NOT NULL,
  fecha_nacimiento DATE,
  fecha_alta DATE DEFAULT CURRENT_DATE,
  activo BOOLEAN DEFAULT true,  -- false = SOLD or DEAD (from events)
  raza TEXT,
  dam_id UUID REFERENCES animales(id) ON DELETE SET NULL,  -- mother
  sire_id UUID REFERENCES animales(id) ON DELETE SET NULL, -- father (often unknown)
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(finca_id, arete)
);
-- 4. LOTES (Batches for fattening)
CREATE TABLE lotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  fecha_inicio DATE DEFAULT CURRENT_DATE,
  peso_objetivo NUMERIC,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- 5. ANIMAL_LOTES (Time-based membership)
CREATE TABLE animal_lotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id UUID REFERENCES animales(id) ON DELETE CASCADE NOT NULL,
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE NOT NULL,
  fecha_entrada DATE NOT NULL,
  fecha_salida DATE,
  UNIQUE(animal_id, lote_id, fecha_entrada)
);
-- 6. EVENTOS (Events - APPEND ONLY, never update/delete)
CREATE TABLE eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  animal_id UUID REFERENCES animales(id) ON DELETE SET NULL,
  lote_id UUID REFERENCES lotes(id) ON DELETE SET NULL,
  tipo TEXT CHECK (tipo IN (
    -- Reproductivos
    'parto', 'celo', 'servicio', 'destete', 'secado', 'confirmacion_prenez',
    -- Sanitarios  
    'vacuna', 'desparasitacion', 'tratamiento',
    -- Productivos
    'pesaje', 'produccion_leche',
    -- Finales
    'venta', 'muerte', 'compra'
  )) NOT NULL,
  fecha DATE NOT NULL,
  
  -- Explicit value columns (replacing JSONB)
  peso NUMERIC,                    -- for pesaje
  litros NUMERIC,                  -- for produccion_leche
  medicamento TEXT,                -- for vacuna, desparasitacion, tratamiento
  dosis TEXT,                      -- for vacuna, desparasitacion, tratamiento
  cria_id UUID REFERENCES animales(id),  -- for parto (newborn animal)
  sexo_cria TEXT CHECK (sexo_cria IN ('macho', 'hembra')),  -- for parto
  toro_id UUID REFERENCES animales(id),  -- for servicio
  tipo_servicio TEXT CHECK (tipo_servicio IN ('monta', 'inseminacion')),  -- for servicio
  precio NUMERIC,                  -- for venta, compra
  comprador TEXT,                  -- for venta
  
  nota TEXT,
  creado_por UUID REFERENCES usuarios(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraint: at least animal_id OR lote_id must exist
  CONSTRAINT evento_target_check CHECK (animal_id IS NOT NULL OR lote_id IS NOT NULL)
);
-- Index for common queries
CREATE INDEX idx_eventos_animal ON eventos(animal_id, fecha DESC);
CREATE INDEX idx_eventos_finca_fecha ON eventos(finca_id, fecha DESC);
CREATE INDEX idx_eventos_tipo ON eventos(tipo);
-- 7. INVENTARIO (Inventory items)
CREATE TABLE inventario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  tipo TEXT CHECK (tipo IN ('medicina', 'alimento')) NOT NULL,
  nombre TEXT NOT NULL,
  cantidad NUMERIC NOT NULL DEFAULT 0,
  unidad TEXT NOT NULL,
  minimo NUMERIC NOT NULL DEFAULT 0,
  fecha_vencimiento DATE,
  proveedor TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
-- 8. INVENTARIO_MOVIMIENTOS (Inventory movements)
CREATE TABLE inventario_movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID REFERENCES inventario(id) ON DELETE CASCADE NOT NULL,
  tipo TEXT CHECK (tipo IN ('entrada', 'uso')) NOT NULL,
  cantidad NUMERIC NOT NULL,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  nota TEXT,
  creado_por UUID REFERENCES usuarios(id)
);
-- 9. PRODUCCION_DIARIA (Daily milk production - aggregated view)
CREATE TABLE produccion_diaria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  fecha DATE NOT NULL,
  total_litros NUMERIC NOT NULL,
  animales_ordenados INTEGER NOT NULL,
  UNIQUE(finca_id, fecha)
);
-- ============================================
-- VIEWS FOR DERIVED DATA (computed, not stored)
-- ============================================
-- View: Get latest event per animal (for deriving status)
CREATE OR REPLACE VIEW v_ultimo_evento_animal AS
SELECT DISTINCT ON (animal_id)
  animal_id,
  tipo as ultimo_evento_tipo,
  fecha as ultimo_evento_fecha
FROM eventos
WHERE animal_id IS NOT NULL
ORDER BY animal_id, fecha DESC, created_at DESC;
-- View: Animals with derived status
CREATE OR REPLACE VIEW v_animales_con_estado AS
SELECT 
  a.*,
  CASE 
    WHEN NOT a.activo THEN 'inactivo'
    WHEN ue.ultimo_evento_tipo = 'muerte' THEN 'muerto'
    WHEN ue.ultimo_evento_tipo = 'venta' THEN 'vendido'
    WHEN ue.ultimo_evento_tipo = 'parto' THEN 'lactando'
    WHEN ue.ultimo_evento_tipo = 'secado' THEN 'seca'
    WHEN ue.ultimo_evento_tipo = 'confirmacion_prenez' THEN 'prenada'
    WHEN ue.ultimo_evento_tipo = 'tratamiento' THEN 'alerta'
    WHEN a.tipo = 'engorde' THEN 'engorde'
    ELSE 'activo'
  END as estado_derivado,
  ue.ultimo_evento_fecha,
  -- Get last weight
  (SELECT peso FROM eventos WHERE animal_id = a.id AND peso IS NOT NULL ORDER BY fecha DESC LIMIT 1) as ultimo_peso
FROM animales a
LEFT JOIN v_ultimo_evento_animal ue ON a.id = ue.animal_id;
-- View: Inventory alerts (stock below minimum)
CREATE OR REPLACE VIEW v_inventario_bajo AS
SELECT * FROM inventario WHERE cantidad <= minimo;
-- ============================================
-- SEED DATA (from mock-data.ts)
-- ============================================
-- Finca
INSERT INTO fincas (id, nombre, ubicacion) VALUES
  ('f1000000-0000-0000-0000-000000000001', 'Finca La Esperanza', 'Vereda El Roble, Antioquia');
-- Note: Users will be created through Supabase Auth flow
-- After auth signup, insert into usuarios table with the auth_user_id
-- Animales (seed data)
INSERT INTO animales (id, finca_id, arete, nombre, tipo, fecha_nacimiento, fecha_alta, raza, notas) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', '001', 'Luna', 'leche', '2019-03-15', '2021-03-15', 'Holstein', NULL),
  ('a1000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', '002', 'Estrella', 'leche', '2018-08-22', '2020-08-22', 'Jersey', 'Parto esperado en 15 días'),
  ('a1000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', '003', 'Mancha', 'engorde', '2024-01-10', '2025-06-10', 'Brahman', NULL),
  ('a1000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', '004', 'Bella', 'leche', '2017-11-05', '2019-11-05', 'Holstein', 'En tratamiento por mastitis'),
  ('a1000000-0000-0000-0000-000000000005', 'f1000000-0000-0000-0000-000000000001', '005', 'Paloma', 'leche', '2019-06-18', '2021-06-18', 'Holstein', NULL),
  ('a1000000-0000-0000-0000-000000000006', 'f1000000-0000-0000-0000-000000000001', '006', 'Torito', 'engorde', '2024-03-01', '2025-03-01', 'Angus', NULL),
  ('a1000000-0000-0000-0000-000000000007', 'f1000000-0000-0000-0000-000000000001', '007', 'Rosita', 'leche', '2018-02-14', '2020-02-14', 'Jersey', NULL),
  ('a1000000-0000-0000-0000-000000000008', 'f1000000-0000-0000-0000-000000000001', '008', 'Negra', 'engorde', '2024-04-20', '2025-04-20', 'Brahman', NULL),
  ('a1000000-0000-0000-0000-000000000009', 'f1000000-0000-0000-0000-000000000001', '009', 'Clarita', 'leche', '2019-09-10', '2021-09-10', 'Holstein', 'Parto esperado en 7 días'),
  ('a1000000-0000-0000-0000-000000000010', 'f1000000-0000-0000-0000-000000000001', '010', 'Mora', 'leche', '2020-01-05', '2022-01-05', 'Jersey', NULL);
-- Lotes
INSERT INTO lotes (id, finca_id, nombre, fecha_inicio, peso_objetivo, activo) VALUES
  ('l1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Lote Engorde Enero 2026', '2026-01-05', 500, true),
  ('l1000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'Lote Engorde Navidad 2025', '2025-09-01', 480, true);
-- Animal-Lotes
INSERT INTO animal_lotes (animal_id, lote_id, fecha_entrada) VALUES
  ('a1000000-0000-0000-0000-000000000003', 'l1000000-0000-0000-0000-000000000001', '2026-01-05'),
  ('a1000000-0000-0000-0000-000000000006', 'l1000000-0000-0000-0000-000000000001', '2026-01-05'),
  ('a1000000-0000-0000-0000-000000000008', 'l1000000-0000-0000-0000-000000000002', '2025-09-01');
-- Eventos (to establish derived states)
INSERT INTO eventos (finca_id, animal_id, tipo, fecha, litros, peso, medicamento, dosis, nota) VALUES
  -- Luna lactando
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'parto', '2025-12-01', NULL, NULL, NULL, NULL, 'Parto normal'),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'produccion_leche', '2026-01-22', 18, NULL, NULL, NULL, NULL),
  -- Estrella prenada
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002', 'confirmacion_prenez', '2025-10-15', NULL, NULL, NULL, NULL, 'Confirmado por veterinario'),
  -- Bella en tratamiento (alerta)
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000004', 'tratamiento', '2026-01-20', NULL, NULL, 'Oxitetraciclina', '10ml', 'Inicio tratamiento mastitis'),
  -- Mancha pesaje
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000003', 'pesaje', '2026-01-15', NULL, 380, NULL, NULL, NULL),
  -- Paloma vacunada
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000005', 'parto', '2025-11-15', NULL, NULL, NULL, NULL, NULL),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000005', 'vacuna', '2025-12-01', NULL, NULL, 'Vacuna Aftosa', '5ml', NULL),
  -- Rosita seca
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000007', 'secado', '2025-12-20', NULL, NULL, NULL, NULL, 'Secado para descanso'),
  -- Clarita prenada
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000009', 'servicio', '2025-04-20', NULL, NULL, NULL, NULL, 'Inseminación artificial'),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000009', 'confirmacion_prenez', '2025-06-20', NULL, NULL, NULL, NULL, NULL),
  -- Mora lactando
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000010', 'parto', '2025-11-01', NULL, NULL, NULL, NULL, NULL);
-- Inventario
INSERT INTO inventario (id, finca_id, tipo, nombre, cantidad, unidad, minimo, fecha_vencimiento, proveedor) VALUES
  ('i1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Oxitetraciclina', 8, 'frascos', 5, '2026-08-15', 'VetFarma'),
  ('i1000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Vacuna Aftosa', 25, 'dosis', 20, '2026-03-20', 'Agrovac'),
  ('i1000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Ivermectina', 3, 'frascos', 5, '2027-01-10', 'VetFarma'),
  ('i1000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Complejo B', 12, 'frascos', 10, '2026-12-01', 'NutriVet'),
  ('i1000000-0000-0000-0000-000000000005', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Concentrado Lechero', 45, 'bultos', 30, NULL, 'NutriGanado'),
  ('i1000000-0000-0000-0000-000000000006', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Sal Mineral', 8, 'bultos', 10, NULL, 'MineralVet'),
  ('i1000000-0000-0000-0000-000000000007', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Heno de Alfalfa', 120, 'pacas', 50, NULL, 'AgroSur'),
  ('i1000000-0000-0000-0000-000000000008', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Melaza', 15, 'galones', 20, NULL, 'Local');
-- Produccion diaria
INSERT INTO produccion_diaria (finca_id, fecha, total_litros, animales_ordenados) VALUES
  ('f1000000-0000-0000-0000-000000000001', '2026-01-22', 72, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-21', 68, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-20', 75, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-19', 70, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-18', 73, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-17', 69, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-16', 71, 4);
---
Updated Project Structure
lib/
  supabase/
    client.ts           # Supabase client singleton
    types.ts            # Generated types from Supabase
    queries/
      animales.ts       # Animal CRUD operations
      eventos.ts        # Event operations (insert only!)
      lotes.ts          # Lot operations
      inventario.ts     # Inventory operations
      produccion.ts     # Production operations
    actions.ts          # Computed actions/alerts (from events)
  
  types.ts              # Keep existing types, add DB types
  utils.ts              # Keep as-is
  store.tsx             # Refactor to use Supabase hooks
hooks/
  use-auth.ts           # NEW: Auth state + login/logout
  use-finca.ts          # NEW: Current finca context
  use-animales.ts       # NEW: Animals with derived state
  use-eventos.ts        # NEW: Events (append-only)
  use-acciones.ts       # NEW: Computed actions for home screen
  use-inventario.ts     # NEW: Inventory management
  use-lotes.ts          # NEW: Lotes management
  
components/
  login-screen.tsx      # UPDATE: Dual auth (email/password OR magic link)
  ...existing views     # UPDATE: Use new hooks instead of store
---
Implementation Tasks (Ordered)
| # | Task | Priority | Complexity |
|---|------|----------|------------|
| 1 | Install @supabase/supabase-js | High | Low |
| 2 | Create .env.local with Supabase keys | High | Low |
| 3 | Run SQL schema in Supabase Dashboard | High | Medium |
| 4 | Create lib/supabase/client.ts | High | Low |
| 5 | Create hooks/use-auth.ts with dual login | High | Medium |
| 6 | Update LoginScreen - toggle Email/Password OR Magic Link | High | Medium |
| 7 | Create hooks/use-finca.ts for finca context | High | Low |
| 8 | Create hooks/use-animales.ts using view v_animales_con_estado | High | Medium |
| 9 | Create hooks/use-eventos.ts (insert-only operations) | High | Low |
| 10 | Create hooks/use-acciones.ts for computed alerts | High | High |
| 11 | Create hooks/use-inventario.ts | Medium | Low |
| 12 | Create hooks/use-lotes.ts | Medium | Low |
| 13 | Refactor store.tsx to use Supabase hooks | High | High |
| 14 | Update all view components | High | Medium |
| 15 | Delete lib/mock-data.ts | Low | Low |
| 16 | Test auth flow end-to-end | High | Medium |
| 17 | Test data persistence | High | Medium |
---
Login Screen Design
User chooses between two methods:
┌─────────────────────────────────────┐
│        🐄 AgroGestión               │
│                                     │
│  ┌─────────────┬─────────────┐     │
│  │ Contraseña  │ Magic Link  │     │
│  └─────────────┴─────────────┘     │
│                                     │
│  [If Password tab selected:]        │
│  ┌─────────────────────────────┐   │
│  │ Email                       │   │
│  └─────────────────────────────┘   │
│  ┌─────────────────────────────┐   │
│  │ Contraseña                  │   │
│  └─────────────────────────────┘   │
│  [Entrar]                          │
│                                     │
│  [If Magic Link tab selected:]     │
│  ┌─────────────────────────────┐   │
│  │ Email                       │   │
│  └─────────────────────────────┘   │
│  [Enviar enlace]                   │
│  "Revisa tu correo"                │
│                                     │
│  ───────────────────────────────   │
│  ¿No tienes cuenta? Regístrate     │
└─────────────────────────────────────┘
---
Actions Engine (Computed Alerts)
Based on idea.md, actions are computed on read, not stored:
// lib/supabase/actions.ts
interface Accion {
  tipo: 'parto_proximo' | 'vacuna_vencida' | 'inventario_bajo' | 'sin_actividad'
  mensaje: string
  animal_id?: string
  item_id?: string
  prioridad: 'alta' | 'media' | 'baja'
  fecha_limite?: Date
}
// Compute from events:
// 1. SERVICE event → expect BIRTH in ~280 days
// 2. BIRTH event → expect HEAT in ~45-60 days  
// 3. VACCINATION event → expect next in X days (configurable)
// 4. No activity in 90 days → flag
---
Questions / Clarifications Needed
1. User registration flow: Should new users be able to self-register, or should the finca owner invite them via supabase.auth.admin.inviteUserByEmail()?
2. Offline support: The idea.md mentions "señal intermitente" - do you want to add any offline caching (like storing pending events in localStorage)?
3. Action time windows: What should be the default time windows for alerts?
   - Expected birth after service: 280 days?
   - Expected heat after birth: 45-60 days?
   - Vaccination reminder: configurable per vaccine type?
Would you like me to proceed with implementation, or do you want to clarify any of these points first?
▣  Plan · antigravity-claude-opus-4-5-thinking · 2m 49s
finca owner invite them via supabase.auth.admin.inviteUserByEmail()?  do you want to add any offline caching (like storing pending events in localStorage)? not yet Action time windows: What should be the default time windows for alerts?
   - Expected birth after service: 280 days?
   - Expected heat after birth: 45-60 days?
   - Vaccination reminder: configurable per vaccine type? use those but configurable
Thinking: The user has clarified:
1. Finca owner invites users via supabase.auth.admin.inviteUserByEmail()
2. No offline caching for now
3. Use the suggested time windows but make them configurable
I'm in PLAN MODE - I cannot make any edits. I need to finalize the plan and present it clearly to the user for approval before implementation.
Let me compile the final comprehensive plan.
Final Implementation Plan
Based on all requirements and clarifications, here's the complete plan:
---
Architecture Summary
| Aspect | Decision |
|--------|----------|
| Auth | Email/Password OR Magic Link (user choice) |
| User Invitation | Owner invites via supabase.auth.admin.inviteUserByEmail() |
| RLS | No (app-level authorization) |
| Offline | Not yet (future feature) |
| Event storage | Append-only, explicit columns (no JSONB) |
| Animal status | Derived from last event via SQL view |
| Actions/Alerts | Computed on-read, configurable time windows |
---
Configurable Time Windows (defaults)
// lib/config/action-windows.ts
export const ACTION_WINDOWS = {
  // Reproduction
  EXPECTED_BIRTH_AFTER_SERVICE_DAYS: 280,
  EXPECTED_HEAT_AFTER_BIRTH_DAYS: { min: 45, max: 60 },
  
  // Health - per type (configurable per finca in future)
  VACCINATION_REMINDER_DAYS: {
    'aftosa': 180,        // 6 months
    'brucelosis': 365,    // yearly
    'default': 180
  },
  DEWORMING_REMINDER_DAYS: 90,
  
  // Alerts
  NO_ACTIVITY_WARNING_DAYS: 90,
  UPCOMING_BIRTH_WARNING_DAYS: [7, 15, 30], // show in 7, 15, 30 day buckets
}
---
Implementation Phases
Phase 1: Infrastructure Setup
| File | Action | Description |
|------|--------|-------------|
| package.json | UPDATE | Add @supabase/supabase-js |
| .env.local | CREATE | Supabase URL + publishable key |
| .env.local.example | CREATE | Template for other devs |
| lib/supabase/client.ts | CREATE | Supabase client singleton |
| Supabase Dashboard | RUN SQL | Complete schema + seed data |
Phase 2: Authentication System
| File | Action | Description |
|------|--------|-------------|
| lib/supabase/auth.ts | CREATE | Auth helper functions |
| hooks/use-auth.ts | CREATE | Auth state hook with session persistence |
| components/login-screen.tsx | UPDATE | Dual auth tabs (Password / Magic Link) |
| components/invite-user-dialog.tsx | CREATE | Owner can invite peones |
Phase 3: Data Layer
| File | Action | Description |
|------|--------|-------------|
| lib/supabase/types.ts | CREATE | TypeScript types matching DB schema |
| lib/supabase/queries/animales.ts | CREATE | Animal CRUD using v_animales_con_estado view |
| lib/supabase/queries/eventos.ts | CREATE | Insert-only event operations |
| lib/supabase/queries/lotes.ts | CREATE | Lot CRUD operations |
| lib/supabase/queries/inventario.ts | CREATE | Inventory operations |
| lib/supabase/queries/produccion.ts | CREATE | Daily production operations |
| lib/config/action-windows.ts | CREATE | Configurable time windows |
| lib/supabase/actions.ts | CREATE | Computed actions engine |
Phase 4: React Hooks
| File | Action | Description |
|------|--------|-------------|
| hooks/use-finca.ts | CREATE | Current finca context |
| hooks/use-animales.ts | CREATE | Animals with derived state |
| hooks/use-eventos.ts | CREATE | Event insertion + history |
| hooks/use-lotes.ts | CREATE | Lotes management |
| hooks/use-inventario.ts | CREATE | Inventory management |
| hooks/use-acciones.ts | CREATE | Computed actions for dashboard |
| hooks/use-produccion.ts | CREATE | Production data |
Phase 5: Refactor Components
| File | Action | Description |
|------|--------|-------------|
| lib/store.tsx | UPDATE | Replace mock data with Supabase hooks |
| components/home-view.tsx | UPDATE | Use useAcciones() for dashboard |
| components/animales-view.tsx | UPDATE | Use useAnimales() |
| components/perfil-animal-view.tsx | UPDATE | Use Supabase data |
| components/registrar-evento-view.tsx | UPDATE | Insert events to Supabase |
| components/agregar-animal-view.tsx | UPDATE | Insert animals to Supabase |
| components/lotes-view.tsx | UPDATE | Use useLotes() |
| components/detalle-lote-view.tsx | UPDATE | Use Supabase data |
| components/inventario-view.tsx | UPDATE | Use useInventario() |
| components/reportes-view.tsx | UPDATE | Use Supabase data |
Phase 6: Cleanup
| File | Action | Description |
|------|--------|-------------|
| lib/mock-data.ts | DELETE | No longer needed |
| AGENTS.md | UPDATE | Add Supabase info |
---
Key Code Patterns
1. Supabase Client
// lib/supabase/client.ts
import { createClient } from '@supabase/supabase-js'
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_KEY!
export const supabase = createClient(supabaseUrl, supabaseKey)
2. Auth Hook with Session Persistence
// hooks/use-auth.ts
export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    // Check existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })
    
    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setUser(session?.user ?? null)
    )
    
    return () => subscription.unsubscribe()
  }, [])
  
  return { user, loading, signIn, signInWithOtp, signOut, inviteUser }
}
3. User Invitation (Owner only, requires service key on server)
// This needs a server action or API route because it uses service_role key
// app/api/invite/route.ts
export async function POST(req: Request) {
  const { email } = await req.json()
  const supabaseAdmin = createClient(url, process.env.SUPABASE_SERVICE_KEY!)
  
  const { data, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email)
  // ...
}
4. Animals with Derived State
// hooks/use-animales.ts
export function useAnimales(fincaId: string) {
  const [animales, setAnimales] = useState<AnimalConEstado[]>([])
  
  useEffect(() => {
    // Use the view that has derived estado
    supabase
      .from('v_animales_con_estado')
      .select('*')
      .eq('finca_id', fincaId)
      .eq('activo', true)
      .then(({ data }) => setAnimales(data ?? []))
  }, [fincaId])
  
  return { animales, loading, agregarAnimal, actualizarAnimal }
}
5. Actions Engine (Computed Alerts)
// lib/supabase/actions.ts
export async function computeAcciones(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  
  // 1. Expected births (service events without birth within 280 days)
  const { data: servicios } = await supabase
    .from('eventos')
    .select('*, animales(*)')
    .eq('finca_id', fincaId)
    .eq('tipo', 'servicio')
    .gte('fecha', subDays(new Date(), ACTION_WINDOWS.EXPECTED_BIRTH_AFTER_SERVICE_DAYS))
  
  for (const servicio of servicios ?? []) {
    const expectedDate = addDays(new Date(servicio.fecha), 280)
    const daysUntil = differenceInDays(expectedDate, new Date())
    
    if (daysUntil <= 30 && daysUntil >= 0) {
      // Check if birth already happened
      const { data: parto } = await supabase
        .from('eventos')
        .select('id')
        .eq('animal_id', servicio.animal_id)
        .eq('tipo', 'parto')
        .gte('fecha', servicio.fecha)
        .limit(1)
      
      if (!parto?.length) {
        acciones.push({
          tipo: 'parto_proximo',
          mensaje: `${servicio.animales.nombre} - Parto esperado en ${daysUntil} días`,
          animal_id: servicio.animal_id,
          prioridad: daysUntil <= 7 ? 'alta' : daysUntil <= 15 ? 'media' : 'baja'
        })
      }
    }
  }
  
  // 2. Vaccination reminders
  // 3. Inventory alerts
  // 4. No activity warnings
  // ...
  
  return acciones
}
---
Login Screen Tabs Specification
┌────────────────────────────────────────┐
│            🐄 AgroGestión              │
│                                        │
│   ┌──────────────┬──────────────┐     │
│   │  Contraseña  │  Magic Link  │     │
│   └──────────────┴──────────────┘     │
│                                        │
│   [Tab 1: Email/Password]              │
│   ┌────────────────────────────────┐  │
│   │ 📧 Email                       │  │
│   └────────────────────────────────┘  │
│   ┌────────────────────────────────┐  │
│   │ 🔒 Contraseña                  │  │
│   └────────────────────────────────┘  │
│   [ Entrar ]                           │
│                                        │
│   [Tab 2: Magic Link]                  │
│   ┌────────────────────────────────┐  │
│   │ 📧 Email                       │  │
│   └────────────────────────────────┘  │
│   [ Enviar enlace mágico ]             │
│   ✓ Revisa tu correo                  │
│                                        │
└────────────────────────────────────────┘
---
Files to Create/Modify Count
| Action | Count |
|--------|-------|
| CREATE | 18 files |
| UPDATE | 13 files |
| DELETE | 1 file |
---
Estimated Effort
| Phase | Estimated Time |
|-------|---------------|
| Phase 1: Infrastructure | 30 min |
| Phase 2: Authentication | 1.5 hours |
| Phase 3: Data Layer | 2 hours |
| Phase 4: React Hooks | 1.5 hours |
| Phase 5: Refactor Components | 2 hours |
| Phase 6: Cleanup + Testing | 1 hour |
| Total | ~8 hours |