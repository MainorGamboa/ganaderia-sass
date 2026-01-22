// === FINCA ===
export interface Finca {
  id: string
  nombre: string
  ubicacion: string
  fechaCreacion: string
}

// === USUARIO ===
export type RolUsuario = 'dueno' | 'peon'

export interface Usuario {
  id: string
  fincaId: string
  rol: RolUsuario
  nombre: string
  email?: string
}

// === ANIMAL ===
export type TipoAnimal = 'leche' | 'engorde' | 'mixto'
export type EstadoAnimal = 'lactando' | 'seca' | 'prenada' | 'engorde' | 'cria' | 'alerta'

export interface Animal {
  id: string
  fincaId: string
  arete: string
  nombre?: string
  tipo: TipoAnimal
  estadoActual: EstadoAnimal
  fechaAlta: string
  activo: boolean
  raza?: string
  peso?: number
  fechaNacimiento?: string
  madre?: string
  padre?: string
  notas?: string
}

// === LOTE ===
export interface Lote {
  id: string
  fincaId: string
  nombre: string
  tipo: 'engorde'
  fechaInicio: string
  activo: boolean
  pesoObjetivo?: number
}

export interface AnimalLote {
  animalId: string
  loteId: string
  fechaEntrada: string
  fechaSalida?: string
}

// === EVENTOS ===
export type TipoEvento =
  // Reproductivos
  | 'parto'
  | 'celo'
  | 'servicio'
  | 'destete'
  | 'secado'
  | 'confirmacion_prenez'
  // Sanitarios
  | 'vacuna'
  | 'desparasitacion'
  | 'tratamiento'
  // Productivos
  | 'pesaje'
  | 'produccion_leche'
  // Finales
  | 'venta'
  | 'muerte'
  | 'compra'

export interface Evento {
  id: string
  fincaId: string
  animalId?: string
  loteId?: string
  tipo: TipoEvento
  fecha: string
  nota?: string
  creadoPor: string
  // Datos específicos según tipo
  datos?: {
    // Pesaje
    peso?: number
    // Produccion leche
    litros?: number
    // Vacuna/Tratamiento
    medicamento?: string
    dosis?: string
    // Parto
    criaId?: string
    sexoCria?: 'macho' | 'hembra'
    // Servicio
    toroId?: string
    tipoServicio?: 'monta' | 'inseminacion'
    // Venta
    precio?: number
    comprador?: string
  }
}

// === INVENTARIO ===
export type TipoInventario = 'medicina' | 'alimento'

export interface InventarioItem {
  id: string
  fincaId: string
  tipo: TipoInventario
  nombre: string
  cantidad: number
  unidad: string
  minimo: number
  fechaVencimiento?: string
  proveedor?: string
}

export type TipoMovimiento = 'entrada' | 'uso'

export interface InventarioMovimiento {
  id: string
  itemId: string
  tipo: TipoMovimiento
  cantidad: number
  fecha: string
  nota?: string
  creadoPor: string
}

// === ALERTAS ===
export type TipoAlerta = 'parto_proximo' | 'vacuna_vencida' | 'inventario_bajo' | 'muerte' | 'animal_enfermo'

export interface Alerta {
  id: string
  fincaId: string
  tipo: TipoAlerta
  mensaje: string
  animalId?: string
  itemId?: string
  fecha: string
  leida: boolean
  prioridad: 'alta' | 'media' | 'baja'
}

// === PRODUCCION LECHE ===
export interface ProduccionDiaria {
  id: string
  fincaId: string
  fecha: string
  totalLitros: number
  animalesOrdenados: number
}
