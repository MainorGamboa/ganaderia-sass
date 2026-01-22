import { supabase } from '../client'
import type { DbLote, DbAnimalLote, InsertLote, UpdateLote, DbAnimalConEstado } from '../types'

/**
 * Get all active lotes for a finca
 */
export async function getLotes(fincaId: string): Promise<DbLote[]> {
  const { data, error } = await supabase
    .from('lotes')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('activo', true)
    .order('fecha_inicio', { ascending: false })

  if (error) {
    console.error('Error fetching lotes:', error)
    return []
  }

  return data || []
}

/**
 * Get a single lote by ID
 */
export async function getLote(loteId: string): Promise<DbLote | null> {
  const { data, error } = await supabase
    .from('lotes')
    .select('*')
    .eq('id', loteId)
    .single()

  if (error) {
    console.error('Error fetching lote:', error)
    return null
  }

  return data
}

/**
 * Insert a new lote
 */
export async function insertLote(lote: InsertLote): Promise<DbLote | null> {
  const { data, error } = await supabase
    .from('lotes')
    .insert(lote)
    .select()
    .single()

  if (error) {
    console.error('Error inserting lote:', error)
    return null
  }

  return data
}

/**
 * Update a lote
 */
export async function updateLote(loteId: string, updates: UpdateLote): Promise<DbLote | null> {
  const { data, error } = await supabase
    .from('lotes')
    .update(updates)
    .eq('id', loteId)
    .select()
    .single()

  if (error) {
    console.error('Error updating lote:', error)
    return null
  }

  return data
}

/**
 * Deactivate a lote (soft delete)
 */
export async function deactivateLote(loteId: string): Promise<boolean> {
  const { error } = await supabase
    .from('lotes')
    .update({ activo: false })
    .eq('id', loteId)

  if (error) {
    console.error('Error deactivating lote:', error)
    return false
  }

  return true
}

/**
 * Get animals currently in a lote (no fecha_salida)
 */
export async function getAnimalesEnLote(loteId: string): Promise<DbAnimalConEstado[]> {
  // First get the animal_lote records
  const { data: animalLotes, error: alError } = await supabase
    .from('animal_lotes')
    .select('animal_id')
    .eq('lote_id', loteId)
    .is('fecha_salida', null)

  if (alError) {
    console.error('Error fetching animal_lotes:', alError)
    return []
  }

  if (!animalLotes || animalLotes.length === 0) {
    return []
  }

  const animalIds = animalLotes.map(al => al.animal_id)

  // Get the animals with derived state
  const { data: animales, error } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .in('id', animalIds)
    .eq('activo', true)

  if (error) {
    console.error('Error fetching animales en lote:', error)
    return []
  }

  return animales || []
}

/**
 * Add an animal to a lote
 */
export async function addAnimalToLote(
  animalId: string, 
  loteId: string, 
  fechaEntrada: string
): Promise<DbAnimalLote | null> {
  const { data, error } = await supabase
    .from('animal_lotes')
    .insert({
      animal_id: animalId,
      lote_id: loteId,
      fecha_entrada: fechaEntrada,
    })
    .select()
    .single()

  if (error) {
    console.error('Error adding animal to lote:', error)
    return null
  }

  return data
}

/**
 * Remove an animal from a lote (set fecha_salida)
 */
export async function removeAnimalFromLote(
  animalId: string, 
  loteId: string, 
  fechaSalida: string
): Promise<boolean> {
  const { error } = await supabase
    .from('animal_lotes')
    .update({ fecha_salida: fechaSalida })
    .eq('animal_id', animalId)
    .eq('lote_id', loteId)
    .is('fecha_salida', null)

  if (error) {
    console.error('Error removing animal from lote:', error)
    return false
  }

  return true
}

/**
 * Calculate average weight of animals in a lote
 */
export async function getPesoPromedioLote(loteId: string): Promise<number> {
  const animales = await getAnimalesEnLote(loteId)
  
  const animalesConPeso = animales.filter(a => a.ultimo_peso != null)
  
  if (animalesConPeso.length === 0) {
    return 0
  }

  const totalPeso = animalesConPeso.reduce((sum, a) => sum + (a.ultimo_peso || 0), 0)
  return Math.round(totalPeso / animalesConPeso.length)
}
