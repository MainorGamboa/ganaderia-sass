import { supabase } from '../client'
import type { DbEvento, InsertEvento } from '../types'

/**
 * Get all events for an animal (newest first)
 */
export async function getEventosAnimal(animalId: string): Promise<DbEvento[]> {
  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('animal_id', animalId)
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching eventos:', error)
    return []
  }

  return data || []
}

/**
 * Get all events for a lote (newest first)
 */
export async function getEventosLote(loteId: string): Promise<DbEvento[]> {
  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('lote_id', loteId)
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching eventos lote:', error)
    return []
  }

  return data || []
}

/**
 * Get recent events for a finca
 */
export async function getEventosRecientes(
  fincaId: string, 
  limit: number = 20
): Promise<DbEvento[]> {
  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('finca_id', fincaId)
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching eventos recientes:', error)
    return []
  }

  return data || []
}

/**
 * Get events by type for a finca
 */
export async function getEventosByTipo(
  fincaId: string, 
  tipo: string
): Promise<DbEvento[]> {
  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('tipo', tipo)
    .order('fecha', { ascending: false })

  if (error) {
    console.error('Error fetching eventos by tipo:', error)
    return []
  }

  return data || []
}

/**
 * Insert a new event (APPEND ONLY - never update or delete events)
 */
export async function insertEvento(evento: InsertEvento): Promise<DbEvento | null> {
  const { data, error } = await supabase
    .from('eventos')
    .insert(evento)
    .select()
    .single()

  if (error) {
    console.error('Error inserting evento:', error)
    return null
  }

  return data
}

/**
 * Get last event of a specific type for an animal
 */
export async function getUltimoEventoTipo(
  animalId: string, 
  tipo: string
): Promise<DbEvento | null> {
  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('animal_id', animalId)
    .eq('tipo', tipo)
    .order('fecha', { ascending: false })
    .limit(1)
    .single()

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
    console.error('Error fetching ultimo evento:', error)
  }

  return data || null
}

/**
 * Get events in a date range
 */
export async function getEventosEnRango(
  fincaId: string,
  fechaInicio: string,
  fechaFin: string
): Promise<DbEvento[]> {
  const { data, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('finca_id', fincaId)
    .gte('fecha', fechaInicio)
    .lte('fecha', fechaFin)
    .order('fecha', { ascending: false })

  if (error) {
    console.error('Error fetching eventos en rango:', error)
    return []
  }

  return data || []
}

/**
 * Get service events that might expect a birth (no birth event after)
 */
export async function getServiciosSinParto(fincaId: string): Promise<DbEvento[]> {
  // Get all service events
  const { data: servicios, error } = await supabase
    .from('eventos')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('tipo', 'servicio')
    .order('fecha', { ascending: false })

  if (error) {
    console.error('Error fetching servicios:', error)
    return []
  }

  // Filter out those that have a subsequent birth event
  const result: DbEvento[] = []
  
  for (const servicio of servicios || []) {
    if (!servicio.animal_id) continue
    
    // Check if there's a birth after this service
    const { data: partos } = await supabase
      .from('eventos')
      .select('id')
      .eq('animal_id', servicio.animal_id)
      .eq('tipo', 'parto')
      .gt('fecha', servicio.fecha)
      .limit(1)

    if (!partos || partos.length === 0) {
      result.push(servicio)
    }
  }

  return result
}
