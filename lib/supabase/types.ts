// Database Types for Supabase
// These match the schema in supabase/schema.sql

export type TipoAnimal = 'leche' | 'engorde' | 'mixto'
export type RolUsuario = 'dueno' | 'peon'
export type TipoEvento =
  | 'parto'
  | 'celo'
  | 'servicio'
  | 'destete'
  | 'secado'
  | 'confirmacion_prenez'
  | 'vacuna'
  | 'desparasitacion'
  | 'tratamiento'
  | 'pesaje'
  | 'produccion_leche'
  | 'venta'
  | 'muerte'
  | 'compra'

export type TipoServicio = 'monta' | 'inseminacion'
export type SexoCria = 'macho' | 'hembra'
export type TipoInventario = 'medicina' | 'alimento'
export type TipoMovimiento = 'entrada' | 'uso'

// Derived states (computed from last event)
export type EstadoDerivado =
  | 'lactando'
  | 'seca'
  | 'prenada'
  | 'engorde'
  | 'alerta'
  | 'activo'
  | 'inactivo'
  | 'muerto'
  | 'vendido'

// ==========================================
// Database Row Types
// ==========================================

export interface DbFinca {
  id: string
  nombre: string
  ubicacion: string | null
  created_at: string
}

export interface DbUsuario {
  id: string
  auth_user_id: string | null
  finca_id: string
  rol: RolUsuario
  nombre: string
  email: string | null
  created_at: string
}

export interface DbAnimal {
  id: string
  finca_id: string
  arete: string
  nombre: string | null
  tipo: TipoAnimal
  fecha_nacimiento: string | null
  fecha_alta: string
  activo: boolean
  raza: string | null
  dam_id: string | null
  sire_id: string | null
  notas: string | null
  created_at: string
}

export interface DbLote {
  id: string
  finca_id: string
  nombre: string
  fecha_inicio: string
  peso_objetivo: number | null
  activo: boolean
  created_at: string
}

export interface DbAnimalLote {
  id: string
  animal_id: string
  lote_id: string
  fecha_entrada: string
  fecha_salida: string | null
}

export interface DbEvento {
  id: string
  finca_id: string
  animal_id: string | null
  lote_id: string | null
  tipo: TipoEvento
  fecha: string
  peso: number | null
  litros: number | null
  medicamento: string | null
  dosis: string | null
  cria_id: string | null
  sexo_cria: SexoCria | null
  toro_id: string | null
  tipo_servicio: TipoServicio | null
  precio: number | null
  comprador: string | null
  nota: string | null
  creado_por: string | null
  created_at: string
}

export interface DbInventario {
  id: string
  finca_id: string
  tipo: TipoInventario
  nombre: string
  cantidad: number
  unidad: string
  minimo: number
  costo_unitario: number | null
  moneda: string | null
  fecha_vencimiento: string | null
  proveedor: string | null
  created_at: string
}

export interface DbInventarioMovimiento {
  id: string
  item_id: string
  tipo: TipoMovimiento
  cantidad: number
  fecha: string
  nota: string | null
  creado_por: string | null
}

export interface DbProduccionDiaria {
  id: string
  finca_id: string
  fecha: string
  total_litros: number
  animales_ordenados: number
}

export interface DbSuplementacion {
  id: string
  finca_id: string
  lote_id: string | null
  animal_id: string | null
  fecha: string
  peso_promedio: number | null
  animales_count: number
  nota: string | null
  created_at: string
}

export interface DbSuplementacionItem {
  id: string
  suplementacion_id: string
  inventario_item_id: string | null
  materia_prima: string
  cantidad_por_animal: number
  costo_unitario_override: number | null
  porcentaje: number | null
  created_at: string
}

// Suplementacion with items joined (for display)
export interface DbSuplementacionConItems extends DbSuplementacion {
  items: (DbSuplementacionItem & { inventario?: DbInventario | null })[]
}

// ==========================================
// View Types (with derived data)
// ==========================================

export interface DbAnimalConEstado extends DbAnimal {
  estado_derivado: EstadoDerivado
  ultimo_evento_fecha: string | null
  ultimo_peso: number | null
}

// ==========================================
// Insert Types (omit generated fields)
// ==========================================

export type InsertFinca = Omit<DbFinca, 'id' | 'created_at'>
export type InsertUsuario = Omit<DbUsuario, 'id' | 'created_at'>
export type InsertAnimal = Omit<DbAnimal, 'id' | 'created_at'>
export type InsertLote = Omit<DbLote, 'id' | 'created_at'>
export type InsertAnimalLote = Omit<DbAnimalLote, 'id'>
export type InsertEvento = Omit<DbEvento, 'id' | 'created_at'>
export type InsertInventario = Omit<DbInventario, 'id' | 'created_at'>
export type InsertInventarioMovimiento = Omit<DbInventarioMovimiento, 'id'>
export type InsertProduccionDiaria = Omit<DbProduccionDiaria, 'id'>
export type InsertSuplementacion = Omit<DbSuplementacion, 'id' | 'created_at'>
export type InsertSuplementacionItem = Omit<DbSuplementacionItem, 'id' | 'created_at'>

// ==========================================
// Update Types (partial updates)
// ==========================================

export type UpdateAnimal = Partial<Omit<DbAnimal, 'id' | 'finca_id' | 'created_at'>>
export type UpdateLote = Partial<Omit<DbLote, 'id' | 'finca_id' | 'created_at'>>
export type UpdateInventario = Partial<Omit<DbInventario, 'id' | 'finca_id' | 'created_at'>>

// ==========================================
// Supabase Database Type (for client)
// ==========================================

export interface Database {
  public: {
    Tables: {
      fincas: {
        Row: DbFinca
        Insert: InsertFinca & { id?: string }
        Update: Partial<InsertFinca>
      }
      usuarios: {
        Row: DbUsuario
        Insert: InsertUsuario & { id?: string }
        Update: Partial<InsertUsuario>
      }
      animales: {
        Row: DbAnimal
        Insert: InsertAnimal & { id?: string }
        Update: UpdateAnimal
      }
      lotes: {
        Row: DbLote
        Insert: InsertLote & { id?: string }
        Update: UpdateLote
      }
      animal_lotes: {
        Row: DbAnimalLote
        Insert: InsertAnimalLote & { id?: string }
        Update: Partial<InsertAnimalLote>
      }
      eventos: {
        Row: DbEvento
        Insert: InsertEvento & { id?: string }
        Update: never // Events are append-only
      }
      inventario: {
        Row: DbInventario
        Insert: InsertInventario & { id?: string }
        Update: UpdateInventario
      }
      inventario_movimientos: {
        Row: DbInventarioMovimiento
        Insert: InsertInventarioMovimiento & { id?: string }
        Update: never // Movements are append-only
      }
      produccion_diaria: {
        Row: DbProduccionDiaria
        Insert: InsertProduccionDiaria & { id?: string }
        Update: Partial<InsertProduccionDiaria>
      }
      suplementaciones: {
        Row: DbSuplementacion
        Insert: InsertSuplementacion & { id?: string }
        Update: Partial<InsertSuplementacion>
      }
      suplementacion_items: {
        Row: DbSuplementacionItem
        Insert: InsertSuplementacionItem & { id?: string }
        Update: Partial<InsertSuplementacionItem>
      }
    }
    Views: {
      v_animales_con_estado: {
        Row: DbAnimalConEstado
      }
      v_inventario_bajo: {
        Row: DbInventario
      }
    }
  }
}
