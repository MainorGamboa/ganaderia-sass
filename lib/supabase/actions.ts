import { supabase } from './client'
import { ACTION_WINDOWS, getPriorityFromDays, getVaccinationReminderDays } from '../config/action-windows'
import type { DbAnimalConEstado, DbEvento } from './types'

/**
 * Canonical Spanish action types (aligned with idea.md spec)
 * 
 * Mapping from spec (English) -> Spanish domain:
 * - EXPECTED_BIRTH -> parto_esperado
 * - EXPECTED_HEAT -> celo_esperado
 * - EXPECTED_VACCINE -> vacuna_esperada
 * - EXPECTED_DEWORMING -> desparasitacion_esperada
 * - EXPECTED_WEIGHT_CHECK -> pesaje_pendiente
 * - INVENTORY_LOW -> inventario_bajo
 * - NO_RECENT_ACTIVITY -> sin_actividad
 * - (treatment status) -> animal_enfermo
 */
export type TipoAccion = 
  | 'parto_esperado'
  | 'celo_esperado'
  | 'vacuna_esperada'
  | 'desparasitacion_esperada'
  | 'pesaje_pendiente'
  | 'inventario_bajo'
  | 'sin_actividad'
  | 'animal_enfermo'

/**
 * Action category for grouping in UI (per idea.md Home Screen spec)
 */
export type CategoriaAccion = 'reproductiva' | 'sanitaria' | 'productiva' | 'inventario' | 'atencion'

export interface Accion {
  tipo: TipoAccion
  categoria: CategoriaAccion
  mensaje: string
  animal_id?: string
  animal_nombre?: string
  animal_arete?: string
  lote_id?: string
  item_id?: string
  prioridad: 'alta' | 'media' | 'baja'
  dias_restantes?: number
  fecha_limite?: string
}

// Map action types to categories
const ACCION_CATEGORIA: Record<TipoAccion, CategoriaAccion> = {
  parto_esperado: 'reproductiva',
  celo_esperado: 'reproductiva',
  vacuna_esperada: 'sanitaria',
  desparasitacion_esperada: 'sanitaria',
  animal_enfermo: 'sanitaria',
  pesaje_pendiente: 'productiva',
  inventario_bajo: 'inventario',
  sin_actividad: 'atencion',
}

/**
 * Compute all pending actions for a finca
 * Actions are computed on-the-fly, never stored
 */
export async function computeAcciones(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []

  // Run all computations in parallel
  const [
    partosEsperados,
    celosEsperados,
    vacunasEsperadas,
    desparasitacionesEsperadas,
    pesajesPendientes,
    inventarioBajo,
    animalesEnfermos,
    animalesSinActividad,
  ] = await Promise.all([
    computePartosEsperados(fincaId),
    computeCelosEsperados(fincaId),
    computeVacunasEsperadas(fincaId),
    computeDesparasitacionesEsperadas(fincaId),
    computePesajesPendientes(fincaId),
    computeInventarioBajo(fincaId),
    computeAnimalesEnfermos(fincaId),
    computeAnimalesSinActividad(fincaId),
  ])

  acciones.push(
    ...partosEsperados,
    ...celosEsperados,
    ...vacunasEsperadas,
    ...desparasitacionesEsperadas,
    ...pesajesPendientes,
    ...inventarioBajo,
    ...animalesEnfermos,
    ...animalesSinActividad,
  )

  // Sort by priority (alta first), then by dias_restantes
  return acciones.sort((a, b) => {
    const prioridadOrder = { alta: 0, media: 1, baja: 2 }
    const aPrio = prioridadOrder[a.prioridad]
    const bPrio = prioridadOrder[b.prioridad]
    
    if (aPrio !== bPrio) return aPrio - bPrio
    
    const aDias = a.dias_restantes ?? 999
    const bDias = b.dias_restantes ?? 999
    return aDias - bDias
  })
}

/**
 * PARTO_ESPERADO: Expected births from service/confirmacion_prenez events
 * Expectation rule: SERVICE -> BIRTH in ~280 days
 */
async function computePartosEsperados(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()

  // Get prenez confirmations and services
  const { data: confirmaciones } = await supabase
    .from('eventos')
    .select('*, animales:animal_id(*)')
    .eq('finca_id', fincaId)
    .in('tipo', ['confirmacion_prenez', 'servicio'])
    .order('fecha', { ascending: false })

  if (!confirmaciones) return acciones

  // Group by animal, keep only latest
  const ultimosPorAnimal = new Map<string, DbEvento & { animales: DbAnimalConEstado }>()
  for (const evento of confirmaciones) {
    if (!evento.animal_id || !evento.animales) continue
    if (!ultimosPorAnimal.has(evento.animal_id)) {
      ultimosPorAnimal.set(evento.animal_id, evento)
    }
  }

  for (const evento of ultimosPorAnimal.values()) {
    const animal = evento.animales
    if (!animal.activo) continue

    // Check if there's already a birth after this event
    const { data: partos } = await supabase
      .from('eventos')
      .select('id')
      .eq('animal_id', evento.animal_id)
      .eq('tipo', 'parto')
      .gt('fecha', evento.fecha)
      .limit(1)

    if (partos && partos.length > 0) continue

    // Calculate expected birth date
    const fechaServicio = new Date(evento.fecha)
    const fechaEsperada = new Date(fechaServicio)
    fechaEsperada.setDate(fechaEsperada.getDate() + ACTION_WINDOWS.EXPECTED_BIRTH_AFTER_SERVICE_DAYS)

    const diasRestantes = Math.ceil((fechaEsperada.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24))

    // Only show if within 30 days or overdue up to 7 days
    if (diasRestantes <= 30 && diasRestantes >= -7) {
      const mensaje = diasRestantes < 0
        ? `${animal.nombre || animal.arete} - Parto atrasado ${Math.abs(diasRestantes)} dias`
        : diasRestantes === 0
        ? `${animal.nombre || animal.arete} - Parto esperado hoy`
        : `${animal.nombre || animal.arete} - Parto en ${diasRestantes} dias`

      acciones.push({
        tipo: 'parto_esperado',
        categoria: 'reproductiva',
        mensaje,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: getPriorityFromDays(diasRestantes),
        dias_restantes: diasRestantes,
        fecha_limite: fechaEsperada.toISOString().split('T')[0],
      })
    }
  }

  return acciones
}

/**
 * CELO_ESPERADO: Expected heats after birth
 * Expectation rule: BIRTH -> HEAT in ~45-60 days
 */
async function computeCelosEsperados(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()
  const { min, max } = ACTION_WINDOWS.EXPECTED_HEAT_AFTER_BIRTH

  // Get recent births
  const { data: partos } = await supabase
    .from('eventos')
    .select('*, animales:animal_id(*)')
    .eq('finca_id', fincaId)
    .eq('tipo', 'parto')
    .order('fecha', { ascending: false })

  if (!partos) return acciones

  for (const parto of partos) {
    const animal = parto.animales as DbAnimalConEstado
    if (!animal || !animal.activo || animal.tipo === 'engorde') continue

    // Check if there's a service or heat after this birth (clears the expectation)
    const { data: siguientes } = await supabase
      .from('eventos')
      .select('id')
      .eq('animal_id', parto.animal_id)
      .in('tipo', ['celo', 'servicio', 'secado'])
      .gt('fecha', parto.fecha)
      .limit(1)

    if (siguientes && siguientes.length > 0) continue

    // Calculate expected heat window
    const fechaParto = new Date(parto.fecha)
    const diasDesdeParto = Math.ceil((hoy.getTime() - fechaParto.getTime()) / (1000 * 60 * 60 * 24))

    // Show if we're approaching or past the expected heat window
    if (diasDesdeParto >= min - 7) {
      const diasPasados = diasDesdeParto - max
      const mensaje = diasPasados > 0
        ? `${animal.nombre || animal.arete} - Celo atrasado (${diasDesdeParto} dias post-parto)`
        : `${animal.nombre || animal.arete} - Celo esperado (${diasDesdeParto} dias post-parto)`

      acciones.push({
        tipo: 'celo_esperado',
        categoria: 'reproductiva',
        mensaje,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: diasPasados > 0 ? 'alta' : diasPasados > -7 ? 'media' : 'baja',
        dias_restantes: Math.max(0, max - diasDesdeParto),
      })
    }
  }

  return acciones
}

/**
 * VACUNA_ESPERADA: Vaccination reminders
 * Expectation rule: VACCINATION -> next VACCINATION in X days (policy-based)
 */
async function computeVacunasEsperadas(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()

  const { data: vacunas } = await supabase
    .from('eventos')
    .select('*, animales:animal_id(*)')
    .eq('finca_id', fincaId)
    .eq('tipo', 'vacuna')
    .order('fecha', { ascending: false })

  if (!vacunas) return acciones

  // Group by animal + vaccine type, keep only latest
  const ultimasPorAnimal = new Map<string, DbEvento & { animales: DbAnimalConEstado }>()
  for (const vacuna of vacunas) {
    if (!vacuna.animal_id || !vacuna.animales) continue
    const key = `${vacuna.animal_id}-${vacuna.medicamento || 'general'}`
    if (!ultimasPorAnimal.has(key)) {
      ultimasPorAnimal.set(key, vacuna)
    }
  }

  for (const vacuna of ultimasPorAnimal.values()) {
    const animal = vacuna.animales
    if (!animal.activo) continue

    const diasDesdeVacuna = Math.ceil(
      (hoy.getTime() - new Date(vacuna.fecha).getTime()) / (1000 * 60 * 60 * 24)
    )
    const diasRecomendados = getVaccinationReminderDays(vacuna.medicamento || '')
    const diasRestantes = diasRecomendados - diasDesdeVacuna

    // Show if due within 30 days or overdue
    if (diasRestantes <= 30) {
      const mensaje = diasRestantes < 0
        ? `${animal.nombre || animal.arete} - ${vacuna.medicamento || 'Vacuna'} vencida`
        : `${animal.nombre || animal.arete} - ${vacuna.medicamento || 'Vacuna'} en ${diasRestantes} dias`

      acciones.push({
        tipo: 'vacuna_esperada',
        categoria: 'sanitaria',
        mensaje,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: diasRestantes < 0 ? 'alta' : getPriorityFromDays(diasRestantes),
        dias_restantes: diasRestantes,
      })
    }
  }

  return acciones
}

/**
 * DESPARASITACION_ESPERADA: Deworming reminders
 */
async function computeDesparasitacionesEsperadas(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()

  const { data: desparasitaciones } = await supabase
    .from('eventos')
    .select('*, animales:animal_id(*)')
    .eq('finca_id', fincaId)
    .eq('tipo', 'desparasitacion')
    .order('fecha', { ascending: false })

  if (!desparasitaciones) return acciones

  // Group by animal
  const ultimasPorAnimal = new Map<string, DbEvento & { animales: DbAnimalConEstado }>()
  for (const desp of desparasitaciones) {
    if (!desp.animal_id || !desp.animales) continue
    if (!ultimasPorAnimal.has(desp.animal_id)) {
      ultimasPorAnimal.set(desp.animal_id, desp)
    }
  }

  for (const desp of ultimasPorAnimal.values()) {
    const animal = desp.animales
    if (!animal.activo) continue

    const diasDesde = Math.ceil(
      (hoy.getTime() - new Date(desp.fecha).getTime()) / (1000 * 60 * 60 * 24)
    )
    const diasRestantes = ACTION_WINDOWS.DEWORMING_REMINDER_DAYS - diasDesde

    if (diasRestantes <= 14) {
      const mensaje = diasRestantes < 0
        ? `${animal.nombre || animal.arete} - Desparasitacion vencida`
        : `${animal.nombre || animal.arete} - Desparasitacion en ${diasRestantes} dias`

      acciones.push({
        tipo: 'desparasitacion_esperada',
        categoria: 'sanitaria',
        mensaje,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: diasRestantes < 0 ? 'media' : 'baja',
        dias_restantes: diasRestantes,
      })
    }
  }

  return acciones
}

/**
 * PESAJE_PENDIENTE: Weight check reminders for fattening animals
 * Expectation rule: WEIGHT -> next WEIGHT in X days
 */
async function computePesajesPendientes(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()

  // Get all active engorde animals
  const { data: animales } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('activo', true)
    .eq('tipo', 'engorde')

  if (!animales) return acciones

  for (const animal of animales) {
    // Get last pesaje for this animal
    const { data: pesajes } = await supabase
      .from('eventos')
      .select('fecha')
      .eq('animal_id', animal.id)
      .eq('tipo', 'pesaje')
      .order('fecha', { ascending: false })
      .limit(1)

    const ultimoPesaje = pesajes?.[0]
    
    let diasDesdePesaje: number
    if (ultimoPesaje) {
      diasDesdePesaje = Math.ceil(
        (hoy.getTime() - new Date(ultimoPesaje.fecha).getTime()) / (1000 * 60 * 60 * 24)
      )
    } else {
      // No pesaje ever, use fecha_alta
      diasDesdePesaje = Math.ceil(
        (hoy.getTime() - new Date(animal.fecha_alta).getTime()) / (1000 * 60 * 60 * 24)
      )
    }

    const diasRestantes = ACTION_WINDOWS.WEIGHT_CHECK_INTERVAL_DAYS - diasDesdePesaje

    // Show if due within 7 days or overdue
    if (diasRestantes <= 7) {
      const mensaje = diasRestantes < 0
        ? `${animal.nombre || animal.arete} - Pesaje pendiente (${Math.abs(diasRestantes)} dias atrasado)`
        : `${animal.nombre || animal.arete} - Pesaje en ${diasRestantes} dias`

      acciones.push({
        tipo: 'pesaje_pendiente',
        categoria: 'productiva',
        mensaje,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: diasRestantes < 0 ? 'media' : 'baja',
        dias_restantes: diasRestantes,
      })
    }
  }

  return acciones
}

/**
 * INVENTARIO_BAJO: Inventory items below minimum
 */
async function computeInventarioBajo(fincaId: string): Promise<Accion[]> {
  const { data } = await supabase
    .from('v_inventario_bajo')
    .select('*')
    .eq('finca_id', fincaId)

  if (!data) return []

  return data.map(item => ({
    tipo: 'inventario_bajo' as TipoAccion,
    categoria: 'inventario' as CategoriaAccion,
    mensaje: `${item.nombre} - Stock bajo (${item.cantidad} ${item.unidad})`,
    item_id: item.id,
    prioridad: item.cantidad === 0 ? 'alta' : 'media',
  }))
}

/**
 * ANIMAL_ENFERMO: Animals currently in treatment (derived state = alerta)
 */
async function computeAnimalesEnfermos(fincaId: string): Promise<Accion[]> {
  const { data } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('estado_derivado', 'alerta')
    .eq('activo', true)

  if (!data) return []

  return data.map(animal => ({
    tipo: 'animal_enfermo' as TipoAccion,
    categoria: 'sanitaria' as CategoriaAccion,
    mensaje: `${animal.nombre || animal.arete} - En tratamiento`,
    animal_id: animal.id,
    animal_nombre: animal.nombre || undefined,
    animal_arete: animal.arete,
    prioridad: 'alta',
  }))
}

/**
 * SIN_ACTIVIDAD: Animals with no activity in X days
 */
async function computeAnimalesSinActividad(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()
  const limite = new Date(hoy)
  limite.setDate(limite.getDate() - ACTION_WINDOWS.NO_ACTIVITY_WARNING_DAYS)

  const { data: animales } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('activo', true)

  if (!animales) return acciones

  for (const animal of animales) {
    const ultimaFecha = animal.ultimo_evento_fecha 
      ? new Date(animal.ultimo_evento_fecha) 
      : new Date(animal.fecha_alta)

    if (ultimaFecha < limite) {
      const diasSinActividad = Math.ceil(
        (hoy.getTime() - ultimaFecha.getTime()) / (1000 * 60 * 60 * 24)
      )

      acciones.push({
        tipo: 'sin_actividad',
        categoria: 'atencion',
        mensaje: `${animal.nombre || animal.arete} - Sin actividad hace ${diasSinActividad} dias`,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: 'baja',
        dias_restantes: diasSinActividad,
      })
    }
  }

  return acciones
}

/**
 * Get summary counts for dashboard cards, grouped by category
 */
export async function getAccionesSummary(fincaId: string): Promise<{
  reproductivas: { total: number; partosEn7Dias: number; partosEn15Dias: number }
  sanitarias: { total: number; enTratamiento: number }
  productivas: { total: number }
  inventario: { total: number }
  atencion: { total: number }
  alertasCriticas: number
}> {
  const acciones = await computeAcciones(fincaId)

  const reproductivas = acciones.filter(a => a.categoria === 'reproductiva')
  const partosEsperados = acciones.filter(a => a.tipo === 'parto_esperado')
  const sanitarias = acciones.filter(a => a.categoria === 'sanitaria')
  
  return {
    reproductivas: {
      total: reproductivas.length,
      partosEn7Dias: partosEsperados.filter(a => (a.dias_restantes ?? 999) <= 7).length,
      partosEn15Dias: partosEsperados.filter(a => (a.dias_restantes ?? 999) <= 15).length,
    },
    sanitarias: {
      total: sanitarias.length,
      enTratamiento: acciones.filter(a => a.tipo === 'animal_enfermo').length,
    },
    productivas: {
      total: acciones.filter(a => a.categoria === 'productiva').length,
    },
    inventario: {
      total: acciones.filter(a => a.categoria === 'inventario').length,
    },
    atencion: {
      total: acciones.filter(a => a.categoria === 'atencion').length,
    },
    alertasCriticas: acciones.filter(a => a.prioridad === 'alta').length,
  }
}

/**
 * Get actions grouped by category (for structured Home screen)
 */
export async function getAccionesPorCategoria(fincaId: string): Promise<{
  reproductivas: Accion[]
  sanitarias: Accion[]
  productivas: Accion[]
  inventario: Accion[]
  atencion: Accion[]
}> {
  const acciones = await computeAcciones(fincaId)

  return {
    reproductivas: acciones.filter(a => a.categoria === 'reproductiva'),
    sanitarias: acciones.filter(a => a.categoria === 'sanitaria'),
    productivas: acciones.filter(a => a.categoria === 'productiva'),
    inventario: acciones.filter(a => a.categoria === 'inventario'),
    atencion: acciones.filter(a => a.categoria === 'atencion'),
  }
}
