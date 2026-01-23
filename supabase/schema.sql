-- ============================================
-- GANADERIA SAAS - SUPABASE SCHEMA
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- 1. FINCAS (Farms)
-- ============================================
CREATE TABLE IF NOT EXISTS fincas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  ubicacion TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 2. USUARIOS (Users) - Links to Supabase Auth
-- ============================================
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  rol TEXT CHECK (rol IN ('dueno', 'peon')) NOT NULL,
  nombre TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 3. ANIMALES (Animals) - Genetics-lite with dam_id/sire_id
-- ============================================
CREATE TABLE IF NOT EXISTS animales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  arete TEXT NOT NULL,
  nombre TEXT,
  tipo TEXT CHECK (tipo IN ('leche', 'engorde', 'mixto')) NOT NULL,
  fecha_nacimiento DATE,
  fecha_alta DATE DEFAULT CURRENT_DATE,
  activo BOOLEAN DEFAULT true,
  raza TEXT,
  dam_id UUID REFERENCES animales(id) ON DELETE SET NULL,
  sire_id UUID REFERENCES animales(id) ON DELETE SET NULL,
  notas TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(finca_id, arete)
);

-- ============================================
-- 4. LOTES (Batches for fattening)
-- ============================================
CREATE TABLE IF NOT EXISTS lotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  nombre TEXT NOT NULL,
  fecha_inicio DATE DEFAULT CURRENT_DATE,
  peso_objetivo NUMERIC,
  activo BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 5. ANIMAL_LOTES (Time-based membership)
-- ============================================
CREATE TABLE IF NOT EXISTS animal_lotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  animal_id UUID REFERENCES animales(id) ON DELETE CASCADE NOT NULL,
  lote_id UUID REFERENCES lotes(id) ON DELETE CASCADE NOT NULL,
  fecha_entrada DATE NOT NULL,
  fecha_salida DATE,
  UNIQUE(animal_id, lote_id, fecha_entrada)
);

-- ============================================
-- 6. EVENTOS (Events - APPEND ONLY)
-- ============================================
CREATE TABLE IF NOT EXISTS eventos (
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
  
  -- Explicit value columns (instead of JSONB)
  peso NUMERIC,
  litros NUMERIC,
  medicamento TEXT,
  dosis TEXT,
  cria_id UUID REFERENCES animales(id),
  sexo_cria TEXT CHECK (sexo_cria IN ('macho', 'hembra')),
  toro_id UUID REFERENCES animales(id),
  tipo_servicio TEXT CHECK (tipo_servicio IN ('monta', 'inseminacion')),
  precio NUMERIC,
  comprador TEXT,
  
  nota TEXT,
  creado_por UUID REFERENCES usuarios(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- At least animal_id OR lote_id must exist
  CONSTRAINT evento_target_check CHECK (animal_id IS NOT NULL OR lote_id IS NOT NULL)
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_eventos_animal ON eventos(animal_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_finca_fecha ON eventos(finca_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_eventos_tipo ON eventos(tipo);

-- ============================================
-- 7. INVENTARIO (Inventory items)
-- ============================================
CREATE TABLE IF NOT EXISTS inventario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  tipo TEXT CHECK (tipo IN ('medicina', 'alimento')) NOT NULL,
  nombre TEXT NOT NULL,
  cantidad NUMERIC NOT NULL DEFAULT 0,
  unidad TEXT NOT NULL,
  minimo NUMERIC NOT NULL DEFAULT 0,
  costo_unitario NUMERIC,
  moneda TEXT DEFAULT 'CRC',
  fecha_vencimiento DATE,
  proveedor TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- 8. INVENTARIO_MOVIMIENTOS (Inventory movements)
-- ============================================
CREATE TABLE IF NOT EXISTS inventario_movimientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID REFERENCES inventario(id) ON DELETE CASCADE NOT NULL,
  tipo TEXT CHECK (tipo IN ('entrada', 'uso')) NOT NULL,
  cantidad NUMERIC NOT NULL,
  fecha TIMESTAMPTZ DEFAULT NOW(),
  nota TEXT,
  creado_por UUID REFERENCES usuarios(id)
);

-- ============================================
-- 9. PRODUCCION_DIARIA (Daily milk production)
-- ============================================
CREATE TABLE IF NOT EXISTS produccion_diaria (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  fecha DATE NOT NULL,
  total_litros NUMERIC NOT NULL,
  animales_ordenados INTEGER NOT NULL,
  UNIQUE(finca_id, fecha)
);

-- ============================================
-- 10. SUPLEMENTACIONES (Feed/supplement plans)
-- ============================================
CREATE TABLE IF NOT EXISTS suplementaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  finca_id UUID REFERENCES fincas(id) ON DELETE CASCADE NOT NULL,
  lote_id UUID REFERENCES lotes(id) ON DELETE SET NULL,
  animal_id UUID REFERENCES animales(id) ON DELETE SET NULL,
  fecha DATE NOT NULL,
  peso_promedio NUMERIC,
  animales_count INTEGER DEFAULT 1,
  nota TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  -- Either lote_id or animal_id must exist
  CONSTRAINT suplementacion_target_check CHECK (lote_id IS NOT NULL OR animal_id IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_suplementaciones_finca ON suplementaciones(finca_id, fecha DESC);
CREATE INDEX IF NOT EXISTS idx_suplementaciones_lote ON suplementaciones(lote_id);
CREATE INDEX IF NOT EXISTS idx_suplementaciones_animal ON suplementaciones(animal_id);

-- ============================================
-- 11. SUPLEMENTACION_ITEMS (Items in a supplement plan)
-- ============================================
CREATE TABLE IF NOT EXISTS suplementacion_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  suplementacion_id UUID REFERENCES suplementaciones(id) ON DELETE CASCADE NOT NULL,
  inventario_item_id UUID REFERENCES inventario(id) ON DELETE SET NULL,
  materia_prima TEXT NOT NULL,
  cantidad_por_animal NUMERIC NOT NULL,
  costo_unitario_override NUMERIC,
  porcentaje NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- VIEWS FOR DERIVED DATA
-- ============================================

-- View: Get latest event per animal (for deriving status)
CREATE OR REPLACE VIEW v_ultimo_evento_animal AS
SELECT DISTINCT ON (animal_id)
  animal_id,
  tipo as ultimo_evento_tipo,
  fecha as ultimo_evento_fecha,
  peso as ultimo_peso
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
  ue.ultimo_peso
FROM animales a
LEFT JOIN v_ultimo_evento_animal ue ON a.id = ue.animal_id;

-- View: Inventory alerts (stock below minimum)
CREATE OR REPLACE VIEW v_inventario_bajo AS
SELECT * FROM inventario WHERE cantidad <= minimo;

-- ============================================
-- SEED DATA
-- ============================================

-- Finca
INSERT INTO fincas (id, nombre, ubicacion) VALUES
  ('f1000000-0000-0000-0000-000000000001', 'Finca La Esperanza', 'Vereda El Roble, Antioquia')
ON CONFLICT DO NOTHING;

-- Animales
INSERT INTO animales (id, finca_id, arete, nombre, tipo, fecha_nacimiento, fecha_alta, raza, notas) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', '001', 'Luna', 'leche', '2019-03-15', '2021-03-15', 'Holstein', NULL),
  ('a1000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', '002', 'Estrella', 'leche', '2018-08-22', '2020-08-22', 'Jersey', 'Parto esperado en 15 dias'),
  ('a1000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', '003', 'Mancha', 'engorde', '2024-01-10', '2025-06-10', 'Brahman', NULL),
  ('a1000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', '004', 'Bella', 'leche', '2017-11-05', '2019-11-05', 'Holstein', 'En tratamiento por mastitis'),
  ('a1000000-0000-0000-0000-000000000005', 'f1000000-0000-0000-0000-000000000001', '005', 'Paloma', 'leche', '2019-06-18', '2021-06-18', 'Holstein', NULL),
  ('a1000000-0000-0000-0000-000000000006', 'f1000000-0000-0000-0000-000000000001', '006', 'Torito', 'engorde', '2024-03-01', '2025-03-01', 'Angus', NULL),
  ('a1000000-0000-0000-0000-000000000007', 'f1000000-0000-0000-0000-000000000001', '007', 'Rosita', 'leche', '2018-02-14', '2020-02-14', 'Jersey', NULL),
  ('a1000000-0000-0000-0000-000000000008', 'f1000000-0000-0000-0000-000000000001', '008', 'Negra', 'engorde', '2024-04-20', '2025-04-20', 'Brahman', NULL),
  ('a1000000-0000-0000-0000-000000000009', 'f1000000-0000-0000-0000-000000000001', '009', 'Clarita', 'leche', '2019-09-10', '2021-09-10', 'Holstein', 'Parto esperado en 7 dias'),
  ('a1000000-0000-0000-0000-000000000010', 'f1000000-0000-0000-0000-000000000001', '010', 'Mora', 'leche', '2020-01-05', '2022-01-05', 'Jersey', NULL)
ON CONFLICT DO NOTHING;

-- Lotes
INSERT INTO lotes (id, finca_id, nombre, fecha_inicio, peso_objetivo, activo) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'Lote Engorde Enero 2026', '2026-01-05', 500, true),
  ('b1000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'Lote Engorde Navidad 2025', '2025-09-01', 480, true)
ON CONFLICT DO NOTHING;

-- Animal-Lotes
INSERT INTO animal_lotes (animal_id, lote_id, fecha_entrada) VALUES
  ('a1000000-0000-0000-0000-000000000003', 'b1000000-0000-0000-0000-000000000001', '2026-01-05'),
  ('a1000000-0000-0000-0000-000000000006', 'b1000000-0000-0000-0000-000000000001', '2026-01-05'),
  ('a1000000-0000-0000-0000-000000000008', 'b1000000-0000-0000-0000-000000000002', '2025-09-01')
ON CONFLICT DO NOTHING;

-- Eventos (to establish derived states)
INSERT INTO eventos (finca_id, animal_id, tipo, fecha, litros, peso, medicamento, dosis, nota, tipo_servicio) VALUES
  -- Luna lactando (last event is parto)
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'parto', '2025-12-01', NULL, NULL, NULL, NULL, 'Parto normal', NULL),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'produccion_leche', '2026-01-22', 18, NULL, NULL, NULL, NULL, NULL),
  -- Estrella prenada
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002', 'servicio', '2025-04-15', NULL, NULL, NULL, NULL, 'Inseminacion artificial', 'inseminacion'),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000002', 'confirmacion_prenez', '2025-10-15', NULL, NULL, NULL, NULL, 'Confirmado por veterinario', NULL),
  -- Bella en tratamiento (alerta)
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000004', 'tratamiento', '2026-01-20', NULL, NULL, 'Oxitetraciclina', '10ml', 'Inicio tratamiento mastitis', NULL),
  -- Mancha pesaje
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000003', 'pesaje', '2026-01-15', NULL, 380, NULL, NULL, NULL, NULL),
  -- Paloma lactando y vacunada
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000005', 'parto', '2025-11-15', NULL, NULL, NULL, NULL, NULL, NULL),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000005', 'vacuna', '2025-12-01', NULL, NULL, 'Vacuna Aftosa', '5ml', NULL, NULL),
  -- Rosita seca
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000007', 'secado', '2025-12-20', NULL, NULL, NULL, NULL, 'Secado para descanso', NULL),
  -- Clarita prenada
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000009', 'servicio', '2025-04-20', NULL, NULL, NULL, NULL, 'Inseminacion artificial', 'inseminacion'),
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000009', 'confirmacion_prenez', '2025-06-20', NULL, NULL, NULL, NULL, NULL, NULL),
  -- Mora lactando
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000010', 'parto', '2025-11-01', NULL, NULL, NULL, NULL, NULL, NULL),
  -- Torito pesaje
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000006', 'pesaje', '2026-01-10', NULL, 420, NULL, NULL, NULL, NULL),
  -- Negra pesaje
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000008', 'pesaje', '2026-01-12', NULL, 350, NULL, NULL, NULL, NULL),
  -- Desparasitacion Luna
  ('f1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'desparasitacion', '2025-11-15', NULL, NULL, 'Ivermectina', '10ml', NULL, NULL)
ON CONFLICT DO NOTHING;

-- Inventario (with costo_unitario)
INSERT INTO inventario (id, finca_id, tipo, nombre, cantidad, unidad, minimo, costo_unitario, moneda, fecha_vencimiento, proveedor) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Oxitetraciclina', 8, 'frascos', 5, 12500, 'CRC', '2026-08-15', 'VetFarma'),
  ('c1000000-0000-0000-0000-000000000002', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Vacuna Aftosa', 25, 'dosis', 20, 3500, 'CRC', '2026-03-20', 'Agrovac'),
  ('c1000000-0000-0000-0000-000000000003', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Ivermectina', 3, 'frascos', 5, 8900, 'CRC', '2027-01-10', 'VetFarma'),
  ('c1000000-0000-0000-0000-000000000004', 'f1000000-0000-0000-0000-000000000001', 'medicina', 'Complejo B', 12, 'frascos', 10, 5600, 'CRC', '2026-12-01', 'NutriVet'),
  ('c1000000-0000-0000-0000-000000000005', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Concentrado Lechero', 45, 'bultos', 30, 18500, 'CRC', NULL, 'NutriGanado'),
  ('c1000000-0000-0000-0000-000000000006', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Sal Mineral', 8, 'bultos', 10, 9200, 'CRC', NULL, 'MineralVet'),
  ('c1000000-0000-0000-0000-000000000007', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Heno de Alfalfa', 120, 'pacas', 50, 4500, 'CRC', NULL, 'AgroSur'),
  ('c1000000-0000-0000-0000-000000000008', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Melaza', 15, 'galones', 20, 2800, 'CRC', NULL, 'Local'),
  -- Additional feed items for supplementation (from the image)
  ('c1000000-0000-0000-0000-000000000009', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Maiz Molido', 50, 'kg', 20, 195, 'CRC', NULL, 'Dospinos'),
  ('c1000000-0000-0000-0000-000000000010', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Destilado de maiz', 30, 'kg', 15, 210, 'CRC', NULL, 'Local'),
  ('c1000000-0000-0000-0000-000000000011', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Harina de Soya', 25, 'kg', 10, 350, 'CRC', NULL, 'AgroSur'),
  ('c1000000-0000-0000-0000-000000000012', 'f1000000-0000-0000-0000-000000000001', 'alimento', 'Pollinaza', 40, 'kg', 20, 75, 'CRC', NULL, 'Local')
ON CONFLICT DO NOTHING;

-- Produccion diaria
INSERT INTO produccion_diaria (finca_id, fecha, total_litros, animales_ordenados) VALUES
  ('f1000000-0000-0000-0000-000000000001', '2026-01-22', 72, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-21', 68, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-20', 75, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-19', 70, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-18', 73, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-17', 69, 4),
  ('f1000000-0000-0000-0000-000000000001', '2026-01-16', 71, 4)
ON CONFLICT DO NOTHING;
