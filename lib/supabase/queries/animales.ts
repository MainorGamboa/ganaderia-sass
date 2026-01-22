import { supabase } from '../client'
import type { DbAnimalConEstado, InsertAnimal, UpdateAnimal } from '../types'

/**
 * Get all active animals for a finca with derived state
 */
export async function getAnimales(fincaId: string): Promise<DbAnimalConEstado[]> {
  const { data, error } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('activo', true)
    .order('arete', { ascending: true })

  if (error) {
    console.error('Error fetching animales:', error)
    return []
  }

  return data || []
}

/**
 * Get a single animal by ID with derived state
 */
export async function getAnimal(animalId: string): Promise<DbAnimalConEstado | null> {
  const { data, error } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('id', animalId)
    .single()

  if (error) {
    console.error('Error fetching animal:', error)
    return null
  }

  return data
}

/**
 * Get animals by estado derivado
 */
export async function getAnimalesByEstado(
  fincaId: string, 
  estado: string
): Promise<DbAnimalConEstado[]> {
  const { data, error } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('activo', true)
    .eq('estado_derivado', estado)
    .order('arete', { ascending: true })

  if (error) {
    console.error('Error fetching animales by estado:', error)
    return []
  }

  return data || []
}

/**
 * Search animals by arete, nombre, or raza
 */
export async function searchAnimales(
  fincaId: string, 
  searchTerm: string
): Promise<DbAnimalConEstado[]> {
  const term = `%${searchTerm}%`
  
  const { data, error } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('activo', true)
    .or(`arete.ilike.${term},nombre.ilike.${term},raza.ilike.${term}`)
    .order('arete', { ascending: true })

  if (error) {
    console.error('Error searching animales:', error)
    return []
  }

  return data || []
}

/**
 * Insert a new animal
 */
export async function insertAnimal(animal: InsertAnimal): Promise<DbAnimalConEstado | null> {
  const { data, error } = await supabase
    .from('animales')
    .insert(animal)
    .select()
    .single()

  if (error) {
    console.error('Error inserting animal:', error)
    return null
  }

  // Return with derived state
  return getAnimal(data.id)
}

/**
 * Update an animal
 */
export async function updateAnimal(
  animalId: string, 
  updates: UpdateAnimal
): Promise<DbAnimalConEstado | null> {
  const { error } = await supabase
    .from('animales')
    .update(updates)
    .eq('id', animalId)

  if (error) {
    console.error('Error updating animal:', error)
    return null
  }

  // Return updated animal with derived state
  return getAnimal(animalId)
}

/**
 * Deactivate an animal (soft delete)
 */
export async function deactivateAnimal(animalId: string): Promise<boolean> {
  const { error } = await supabase
    .from('animales')
    .update({ activo: false })
    .eq('id', animalId)

  if (error) {
    console.error('Error deactivating animal:', error)
    return false
  }

  return true
}

/**
 * Get offspring of an animal (by dam_id or sire_id)
 */
export async function getOffspring(animalId: string): Promise<DbAnimalConEstado[]> {
  const { data, error } = await supabase
    .from('v_animales_con_estado')
    .select('*')
    .or(`dam_id.eq.${animalId},sire_id.eq.${animalId}`)
    .eq('activo', true)
    .order('fecha_nacimiento', { ascending: false })

  if (error) {
    console.error('Error fetching offspring:', error)
    return []
  }

  return data || []
}

/**
 * Count animals by estado for dashboard
 */
export async function countAnimalesByEstado(fincaId: string): Promise<Record<string, number>> {
  const { data, error } = await supabase
    .from('v_animales_con_estado')
    .select('estado_derivado')
    .eq('finca_id', fincaId)
    .eq('activo', true)

  if (error) {
    console.error('Error counting animales:', error)
    return {}
  }

  const counts: Record<string, number> = {}
  for (const row of data || []) {
    const estado = row.estado_derivado || 'activo'
    counts[estado] = (counts[estado] || 0) + 1
  }

  return counts
}
