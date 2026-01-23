"use client"

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useAnimales } from "@/hooks/use-animales"
import { useLotes, useLoteDetalle } from "@/hooks/use-lotes"
import { useInventario } from "@/hooks/use-inventario"
import { useProduccion } from "@/hooks/use-produccion"
import { useAcciones } from "@/hooks/use-acciones"
import { useEventosAnimal } from "@/hooks/use-eventos"
import { insertEvento } from "@/lib/supabase/queries/eventos"
import { getAnimalesEnLote, getPesoPromedioLote } from "@/lib/supabase/queries/lotes"
import type { 
  DbAnimalConEstado, 
  DbLote, 
  DbInventario, 
  DbProduccionDiaria, 
  DbEvento,
  DbUsuario,
  DbFinca,
  InsertEvento,
  InsertAnimal,
  UpdateAnimal,
  InsertLote,
  InsertInventario,
  TipoEvento,
} from "@/lib/supabase/types"
import type { Accion } from "@/lib/supabase/actions"

// ==========================================
// Legacy types for compatibility
// ==========================================

export type { TipoEvento } from "@/lib/supabase/types"

export type EstadoAnimal = 'lactando' | 'seca' | 'prenada' | 'engorde' | 'cria' | 'alerta'

// Mapped animal type for view compatibility
export interface Animal {
  id: string
  fincaId: string
  arete: string
  nombre?: string
  tipo: 'leche' | 'engorde' | 'mixto'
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

export interface Lote {
  id: string
  fincaId: string
  nombre: string
  tipo: 'engorde'
  fechaInicio: string
  activo: boolean
  pesoObjetivo?: number
}

export interface InventarioItem {
  id: string
  fincaId: string
  tipo: 'medicina' | 'alimento'
  nombre: string
  cantidad: number
  unidad: string
  minimo: number
  fechaVencimiento?: string
  proveedor?: string
}

export interface Alerta {
  id: string
  fincaId: string
  tipo: string
  mensaje: string
  animalId?: string
  itemId?: string
  fecha: string
  leida: boolean
  prioridad: 'alta' | 'media' | 'baja'
}

export interface ProduccionDiaria {
  id: string
  fincaId: string
  fecha: string
  totalLitros: number
  animalesOrdenados: number
}

export interface Evento {
  id: string
  fincaId: string
  animalId?: string
  loteId?: string
  tipo: TipoEvento
  fecha: string
  nota?: string
  creadoPor: string
  datos?: {
    peso?: number
    litros?: number
    medicamento?: string
    dosis?: string
    criaId?: string
    sexoCria?: 'macho' | 'hembra'
    toroId?: string
    tipoServicio?: 'monta' | 'inseminacion'
    precio?: number
    comprador?: string
  }
}

// ==========================================
// Mapping functions
// ==========================================

function mapAnimal(db: DbAnimalConEstado): Animal {
  // Map derived estado to legacy estadoActual
  let estadoActual: EstadoAnimal = 'lactando'
  switch (db.estado_derivado) {
    case 'lactando': estadoActual = 'lactando'; break
    case 'seca': estadoActual = 'seca'; break
    case 'prenada': estadoActual = 'prenada'; break
    case 'engorde': estadoActual = 'engorde'; break
    case 'alerta': estadoActual = 'alerta'; break
    default: estadoActual = db.tipo === 'engorde' ? 'engorde' : 'lactando'
  }

  return {
    id: db.id,
    fincaId: db.finca_id,
    arete: db.arete,
    nombre: db.nombre || undefined,
    tipo: db.tipo,
    estadoActual,
    fechaAlta: db.fecha_alta,
    activo: db.activo,
    raza: db.raza || undefined,
    peso: db.ultimo_peso || undefined,
    fechaNacimiento: db.fecha_nacimiento || undefined,
    madre: db.dam_id || undefined,
    padre: db.sire_id || undefined,
    notas: db.notas || undefined,
  }
}

function mapLote(db: DbLote): Lote {
  return {
    id: db.id,
    fincaId: db.finca_id,
    nombre: db.nombre,
    tipo: 'engorde',
    fechaInicio: db.fecha_inicio,
    activo: db.activo,
    pesoObjetivo: db.peso_objetivo || undefined,
  }
}

function mapInventario(db: DbInventario): InventarioItem {
  return {
    id: db.id,
    fincaId: db.finca_id,
    tipo: db.tipo,
    nombre: db.nombre,
    cantidad: db.cantidad,
    unidad: db.unidad,
    minimo: db.minimo,
    fechaVencimiento: db.fecha_vencimiento || undefined,
    proveedor: db.proveedor || undefined,
  }
}

function mapProduccion(db: DbProduccionDiaria): ProduccionDiaria {
  return {
    id: db.id,
    fincaId: db.finca_id,
    fecha: db.fecha,
    totalLitros: db.total_litros,
    animalesOrdenados: db.animales_ordenados,
  }
}

function mapAccionToAlerta(accion: Accion, fincaId: string): Alerta {
  return {
    id: `accion-${accion.tipo}-${accion.animal_id || accion.item_id || Date.now()}`,
    fincaId,
    tipo: accion.tipo,
    mensaje: accion.mensaje,
    animalId: accion.animal_id,
    itemId: accion.item_id,
    fecha: new Date().toISOString().split('T')[0],
    leida: false,
    prioridad: accion.prioridad,
  }
}

function mapEvento(db: DbEvento): Evento {
  return {
    id: db.id,
    fincaId: db.finca_id,
    animalId: db.animal_id || undefined,
    loteId: db.lote_id || undefined,
    tipo: db.tipo,
    fecha: db.fecha,
    nota: db.nota || undefined,
    creadoPor: db.creado_por || '',
    datos: {
      peso: db.peso || undefined,
      litros: db.litros || undefined,
      medicamento: db.medicamento || undefined,
      dosis: db.dosis || undefined,
      criaId: db.cria_id || undefined,
      sexoCria: db.sexo_cria || undefined,
      toroId: db.toro_id || undefined,
      tipoServicio: db.tipo_servicio || undefined,
      precio: db.precio || undefined,
      comprador: db.comprador || undefined,
    },
  }
}

// ==========================================
// Context Types
// ==========================================

interface AppState {
  // Auth
  usuario: { id: string; fincaId: string; rol: 'dueno' | 'peon'; nombre: string; email?: string } | null
  fincaActual: { id: string; nombre: string; ubicacion: string } | null
  isLoggedIn: boolean
  loading: boolean
  // Data
  animales: Animal[]
  lotes: Lote[]
  animalLotes: { animalId: string; loteId: string; fechaEntrada: string; fechaSalida?: string }[]
  eventos: Evento[]
  inventario: InventarioItem[]
  alertas: Alerta[]
  produccion: ProduccionDiaria[]
  // Navigation
  vistaActual: string
  animalSeleccionado: Animal | null
  loteSeleccionado: Lote | null
  animalesFiltro: string
}

interface AppActions {
  // Auth (handled by useAuth hook now)
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  // Navigation
  setVista: (vista: string) => void
  seleccionarAnimal: (animal: Animal | null) => void
  seleccionarLote: (lote: Lote | null) => void
  setAnimalesFiltro: (filtro: string) => void
  // Data mutations
  agregarEvento: (evento: Omit<Evento, "id" | "fincaId" | "creadoPor">) => Promise<void>
  agregarAnimal: (animal: Omit<Animal, "id" | "fincaId">) => Promise<void>
  actualizarAnimal: (id: string, data: Partial<Animal>) => Promise<void>
  actualizarInventario: (id: string, cantidad: number, tipo: "entrada" | "uso") => Promise<void>
  agregarLote: (nombre: string, pesoObjetivo?: number) => Promise<Lote | null>
  agregarInventarioItem: (item: Omit<InventarioItem, "id" | "fincaId">) => Promise<InventarioItem | null>
  getLoteStats: (loteId: string) => Promise<{ animalesCount: number; pesoPromedio: number }>
  marcarAlertaLeida: (id: string) => void
  agregarProduccion: (litros: number, animalesOrdenados: number) => Promise<void>
  // Helpers
  getRol: () => 'dueno' | 'peon' | null
  esDueno: () => boolean
  // Refresh
  refreshData: () => Promise<void>
}

type AppContextType = AppState & AppActions

const AppContext = createContext<AppContextType | null>(null)

// ==========================================
// Provider Component
// ==========================================

export function AppProvider({ children }: { children: ReactNode }) {
  // Auth hook
  const auth = useAuth()
  
  // Get finca ID from auth
  const fincaId = auth.finca?.id || null
  const usuarioId = auth.usuario?.id || null

  // Data hooks
  const animalesHook = useAnimales(fincaId)
  const lotesHook = useLotes(fincaId)
  const inventarioHook = useInventario(fincaId, usuarioId || undefined)
  const produccionHook = useProduccion(fincaId)
  const accionesHook = useAcciones(fincaId)

  // Navigation state
  const [vistaActual, setVistaActual] = useState("home")
  const [animalSeleccionado, setAnimalSeleccionado] = useState<Animal | null>(null)
  const [loteSeleccionado, setLoteSeleccionado] = useState<Lote | null>(null)
  const [animalesFiltro, setAnimalesFiltro] = useState("todos")
  const [alertasLeidas, setAlertasLeidas] = useState<Set<string>>(new Set())

  // Map data to legacy format
  const animales = animalesHook.animales.map(mapAnimal)
  const lotes = lotesHook.lotes.map(mapLote)
  const inventario = inventarioHook.inventario.map(mapInventario)
  const produccion = produccionHook.produccion.map(mapProduccion)
  
  // Map acciones to alertas
  const alertas = accionesHook.acciones
    .filter(a => !alertasLeidas.has(`accion-${a.tipo}-${a.animal_id || a.item_id}`))
    .map(a => mapAccionToAlerta(a, fincaId || ''))

  // Usuario and Finca mapped
  const usuario = auth.usuario ? {
    id: auth.usuario.id,
    fincaId: auth.usuario.finca_id,
    rol: auth.usuario.rol,
    nombre: auth.usuario.nombre,
    email: auth.usuario.email || undefined,
  } : null

  const fincaActual = auth.finca ? {
    id: auth.finca.id,
    nombre: auth.finca.nombre,
    ubicacion: auth.finca.ubicacion || '',
  } : null

  // ==========================================
  // Actions
  // ==========================================

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const result = await auth.signInWithEmail(email, password)
    return result.success
  }, [auth])

  const logout = useCallback(async () => {
    await auth.signOut()
    setVistaActual("home")
    setAnimalSeleccionado(null)
    setLoteSeleccionado(null)
  }, [auth])

  const setVista = useCallback((vista: string) => {
    setVistaActual(vista)
    if (vista !== "perfil-animal") setAnimalSeleccionado(null)
    if (vista !== "detalle-lote") setLoteSeleccionado(null)
  }, [])

  const seleccionarAnimal = useCallback((animal: Animal | null) => {
    setAnimalSeleccionado(animal)
    if (animal) setVistaActual("perfil-animal")
  }, [])

  const seleccionarLote = useCallback((lote: Lote | null) => {
    setLoteSeleccionado(lote)
    if (lote) setVistaActual("detalle-lote")
  }, [])

  const agregarEvento = useCallback(async (evento: Omit<Evento, "id" | "fincaId" | "creadoPor">) => {
    if (!fincaId) return

    const insertData: InsertEvento = {
      finca_id: fincaId,
      animal_id: evento.animalId || null,
      lote_id: evento.loteId || null,
      tipo: evento.tipo,
      fecha: evento.fecha,
      nota: evento.nota || null,
      creado_por: usuarioId || null,
      peso: evento.datos?.peso || null,
      litros: evento.datos?.litros || null,
      medicamento: evento.datos?.medicamento || null,
      dosis: evento.datos?.dosis || null,
      cria_id: evento.datos?.criaId || null,
      sexo_cria: evento.datos?.sexoCria || null,
      toro_id: evento.datos?.toroId || null,
      tipo_servicio: evento.datos?.tipoServicio || null,
      precio: evento.datos?.precio || null,
      comprador: evento.datos?.comprador || null,
    }

    await insertEvento(insertData)
    
    // Refresh animals to get updated derived state
    await animalesHook.refresh()
    await accionesHook.refresh()
  }, [fincaId, usuarioId, animalesHook, accionesHook])

  const agregarAnimal = useCallback(async (animal: Omit<Animal, "id" | "fincaId">) => {
    if (!fincaId) return

    const insertData: InsertAnimal = {
      finca_id: fincaId,
      arete: animal.arete,
      nombre: animal.nombre || null,
      tipo: animal.tipo,
      fecha_alta: animal.fechaAlta || new Date().toISOString().split('T')[0],
      activo: animal.activo ?? true,
      raza: animal.raza || null,
      fecha_nacimiento: animal.fechaNacimiento || null,
      dam_id: animal.madre || null,
      sire_id: animal.padre || null,
      notas: animal.notas || null,
    }

    await animalesHook.agregarAnimal(insertData)
  }, [fincaId, animalesHook])

  const actualizarAnimal = useCallback(async (id: string, data: Partial<Animal>) => {
    const updates: UpdateAnimal = {}
    if (data.nombre !== undefined) updates.nombre = data.nombre || null
    if (data.raza !== undefined) updates.raza = data.raza || null
    if (data.notas !== undefined) updates.notas = data.notas || null
    if (data.activo !== undefined) updates.activo = data.activo

    await animalesHook.actualizarAnimal(id, updates)

    // Update selected animal if it's the same one
    if (animalSeleccionado?.id === id) {
      const updated = await animalesHook.getAnimalById(id)
      if (updated) {
        setAnimalSeleccionado(mapAnimal(updated))
      }
    }
  }, [animalesHook, animalSeleccionado])

  const actualizarInventario = useCallback(async (
    id: string, 
    cantidad: number, 
    tipo: "entrada" | "uso"
  ) => {
    if (tipo === "entrada") {
      await inventarioHook.registrarEntrada(id, cantidad)
    } else {
      await inventarioHook.registrarUso(id, cantidad)
    }
  }, [inventarioHook])

  const marcarAlertaLeida = useCallback((id: string) => {
    setAlertasLeidas(prev => new Set([...prev, id]))
  }, [])

  const agregarProduccion = useCallback(async (litros: number, animalesOrdenados: number) => {
    await produccionHook.registrar(litros, animalesOrdenados)
  }, [produccionHook])

  const agregarLote = useCallback(async (nombre: string, pesoObjetivo?: number): Promise<Lote | null> => {
    if (!fincaId) return null
    const insertData: InsertLote = {
      finca_id: fincaId,
      nombre,
      peso_objetivo: pesoObjetivo || null,
      fecha_inicio: new Date().toISOString().split('T')[0],
      activo: true,
    }
    const result = await lotesHook.agregarLote(insertData)
    return result ? mapLote(result) : null
  }, [fincaId, lotesHook])

  const agregarInventarioItem = useCallback(async (item: Omit<InventarioItem, "id" | "fincaId">): Promise<InventarioItem | null> => {
    if (!fincaId) return null
    const insertData: InsertInventario = {
      finca_id: fincaId,
      tipo: item.tipo,
      nombre: item.nombre,
      cantidad: item.cantidad,
      unidad: item.unidad,
      minimo: item.minimo,
      fecha_vencimiento: item.fechaVencimiento || null,
      proveedor: item.proveedor || null,
    }
    const result = await inventarioHook.agregarItem(insertData)
    return result ? mapInventario(result) : null
  }, [fincaId, inventarioHook])

  const getLoteStats = useCallback(async (loteId: string): Promise<{ animalesCount: number; pesoPromedio: number }> => {
    try {
      const [animales, peso] = await Promise.all([
        getAnimalesEnLote(loteId),
        getPesoPromedioLote(loteId),
      ])
      return { animalesCount: animales.length, pesoPromedio: peso }
    } catch (err) {
      console.error('Error getting lote stats:', err)
      return { animalesCount: 0, pesoPromedio: 0 }
    }
  }, [])

  const getRol = useCallback(() => usuario?.rol || null, [usuario])
  const esDueno = useCallback(() => usuario?.rol === "dueno", [usuario])

  const refreshData = useCallback(async () => {
    await Promise.all([
      animalesHook.refresh(),
      lotesHook.refresh(),
      inventarioHook.refresh(),
      produccionHook.refresh(),
      accionesHook.refresh(),
    ])
  }, [animalesHook, lotesHook, inventarioHook, produccionHook, accionesHook])

  // ==========================================
  // Context Value
  // ==========================================

  const isLoading = auth.loading || animalesHook.loading || lotesHook.loading

  const value: AppContextType = {
    usuario,
    fincaActual,
    isLoggedIn: !!auth.user && !!auth.usuario,
    loading: isLoading,
    animales,
    lotes,
    animalLotes: [], // TODO: Implement if needed
    eventos: [], // Eventos are loaded per-animal now
    inventario,
    alertas,
    produccion,
    vistaActual,
    animalSeleccionado,
    loteSeleccionado,
    animalesFiltro,
    login,
    logout,
    setVista,
    seleccionarAnimal,
    seleccionarLote,
    setAnimalesFiltro,
    agregarEvento,
    agregarAnimal,
    actualizarAnimal,
    actualizarInventario,
    agregarLote,
    agregarInventarioItem,
    getLoteStats,
    marcarAlertaLeida,
    agregarProduccion,
    getRol,
    esDueno,
    refreshData,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error("useApp debe usarse dentro de AppProvider")
  }
  return context
}
