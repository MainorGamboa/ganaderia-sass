import { supabase } from './client'
import { ACTION_WINDOWS, getPriorityFromDays, getVaccinationReminderDays } from '../config/action-windows'
import type { DbAnimalConEstado, DbEvento } from './types'

/**
 * Action/Alert types for the home dashboard
 */
export type TipoAccion = 
  | 'parto_proximo'
  | 'celo_esperado'
  | 'vacuna_vencida'
  | 'desparasitacion_vencida'
  | 'inventario_bajo'
  | 'sin_actividad'
  | 'animal_enfermo'

export interface Accion {
  tipo: TipoAccion
  mensaje: string
  animal_id?: string
  animal_nombre?: string
  animal_arete?: string
  item_id?: string
  prioridad: 'alta' | 'media' | 'baja'
  dias_restantes?: number
  fecha_limite?: string
}

/**
 * Compute all pending actions for a finca
 * Actions are computed on-the-fly, never stored
 */
export async function computeAcciones(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []

  // Run all computations in parallel
  const [
    partosProximos,
    celosEsperados,
    vacunasVencidas,
    desparasitacionesVencidas,
    inventarioBajo,
    animalesEnfermos,
    animalesSinActividad,
  ] = await Promise.all([
    computePartosProximos(fincaId),
    computeCelosEsperados(fincaId),
    computeVacunasVencidas(fincaId),
    computeDesparasitacionesVencidas(fincaId),
    computeInventarioBajo(fincaId),
    computeAnimalesEnfermos(fincaId),
    computeAnimalesSinActividad(fincaId),
  ])

  acciones.push(
    ...partosProximos,
    ...celosEsperados,
    ...vacunasVencidas,
    ...desparasitacionesVencidas,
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
 * Get expected births from service events
 */
async function computePartosProximos(fincaId: string): Promise<Accion[]> {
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

    // Only show if within 30 days
    if (diasRestantes <= 30 && diasRestantes >= -7) {
      acciones.push({
        tipo: 'parto_proximo',
        mensaje: `${animal.nombre || animal.arete} - Parto esperado en ${diasRestantes} dias`,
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
 * Get expected heats after birth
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

    // Check if there's a service or heat after this birth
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
    const fechaMinHeat = new Date(fechaParto)
    fechaMinHeat.setDate(fechaMinHeat.getDate() + min)
    const fechaMaxHeat = new Date(fechaParto)
    fechaMaxHeat.setDate(fechaMaxHeat.getDate() + max)

    const diasDesdeParto = Math.ceil((hoy.getTime() - fechaParto.getTime()) / (1000 * 60 * 60 * 24))

    // Show if we're in or past the expected heat window
    if (diasDesdeParto >= min - 7) {
      const diasPasados = diasDesdeParto - max
      acciones.push({
        tipo: 'celo_esperado',
        mensaje: `${animal.nombre || animal.arete} - Celo esperado (${diasDesdeParto} dias post-parto)`,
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
 * Get overdue vaccinations
 */
async function computeVacunasVencidas(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()

  // Get last vaccination for each animal
  const { data: vacunas } = await supabase
    .from('eventos')
    .select('*, animales:animal_id(*)')
    .eq('finca_id', fincaId)
    .eq('tipo', 'vacuna')
    .order('fecha', { ascending: false })

  if (!vacunas) return acciones

  // Group by animal, keep only latest per vaccine type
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

    const diasVencido = diasDesdeVacuna - diasRecomendados

    // Show if due within 30 days or overdue
    if (diasVencido >= -30) {
      acciones.push({
        tipo: 'vacuna_vencida',
        mensaje: `${animal.nombre || animal.arete} - ${vacuna.medicamento || 'Vacuna'} ${diasVencido > 0 ? 'vencida' : 'proxima'}`,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: diasVencido > 0 ? 'alta' : getPriorityFromDays(Math.abs(diasVencido)),
        dias_restantes: diasVencido > 0 ? -diasVencido : Math.abs(diasVencido),
      })
    }
  }

  return acciones
}

/**
 * Get overdue deworming
 */
async function computeDesparasitacionesVencidas(fincaId: string): Promise<Accion[]> {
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
    const diasVencido = diasDesde - ACTION_WINDOWS.DEWORMING_REMINDER_DAYS

    if (diasVencido >= -14) {
      acciones.push({
        tipo: 'desparasitacion_vencida',
        mensaje: `${animal.nombre || animal.arete} - Desparasitacion ${diasVencido > 0 ? 'vencida' : 'proxima'}`,
        animal_id: animal.id,
        animal_nombre: animal.nombre || undefined,
        animal_arete: animal.arete,
        prioridad: diasVencido > 0 ? 'media' : 'baja',
        dias_restantes: Math.abs(diasVencido),
      })
    }
  }

  return acciones
}

/**
 * Get inventory items below minimum
 */
async function computeInventarioBajo(fincaId: string): Promise<Accion[]> {
  const { data } = await supabase
    .from('v_inventario_bajo')
    .select('*')
    .eq('finca_id', fincaId)

  if (!data) return []

  return data.map(item => ({
    tipo: 'inventario_bajo' as TipoAccion,
    mensaje: `${item.nombre} - Stock bajo (${item.cantidad} ${item.unidad})`,
    item_id: item.id,
    prioridad: item.cantidad === 0 ? 'alta' : 'media',
  }))
}

/**
 * Get animals currently in treatment (alerta status)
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
    mensaje: `${animal.nombre || animal.arete} - En tratamiento`,
    animal_id: animal.id,
    animal_nombre: animal.nombre || undefined,
    animal_arete: animal.arete,
    prioridad: 'alta',
  }))
}

/**
 * Get animals with no activity in X days
 */
async function computeAnimalesSinActividad(fincaId: string): Promise<Accion[]> {
  const acciones: Accion[] = []
  const hoy = new Date()
  const limite = new Date(hoy)
  limite.setDate(limite.getDate() - ACTION_WINDOWS.NO_ACTIVITY_WARNING_DAYS)

  // Get all active animals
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
 * Get summary counts for dashboard cards
 */
export async function getAccionesSummary(fincaId: string): Promise<{
  partosProximos: { total: number; en7dias: number; en15dias: number }
  alertasCriticas: number
  inventarioBajo: number
  animalesEnTratamiento: number
}> {
  const acciones = await computeAcciones(fincaId)

  const partos = acciones.filter(a => a.tipo === 'parto_proximo')
  
  return {
    partosProximos: {
      total: partos.length,
      en7dias: partos.filter(a => (a.dias_restantes ?? 999) <= 7).length,
      en15dias: partos.filter(a => (a.dias_restantes ?? 999) <= 15).length,
    },
    alertasCriticas: acciones.filter(a => a.prioridad === 'alta').length,
    inventarioBajo: acciones.filter(a => a.tipo === 'inventario_bajo').length,
    animalesEnTratamiento: acciones.filter(a => a.tipo === 'animal_enfermo').length,
  }
}
