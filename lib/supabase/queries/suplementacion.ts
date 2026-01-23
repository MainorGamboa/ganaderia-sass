import { supabase } from '../client'
import type {
  DbSuplementacion,
  DbSuplementacionItem,
  DbSuplementacionConItems,
  DbInventario,
  InsertSuplementacion,
  InsertSuplementacionItem,
} from '../types'

/**
 * Get all suplementaciones for a finca
 */
export async function getSuplementaciones(
  fincaId: string,
  loteId?: string,
  animalId?: string
): Promise<DbSuplementacion[]> {
  let query = supabase
    .from('suplementaciones')
    .select('*')
    .eq('finca_id', fincaId)
    .order('fecha', { ascending: false })

  if (loteId) {
    query = query.eq('lote_id', loteId)
  }
  if (animalId) {
    query = query.eq('animal_id', animalId)
  }

  const { data, error } = await query

  if (error) {
    console.error('Error fetching suplementaciones:', error)
    return []
  }

  return data || []
}

/**
 * Get a single suplementacion with its items
 */
export async function getSuplementacionDetalle(
  suplementacionId: string
): Promise<DbSuplementacionConItems | null> {
  // Get the suplementacion
  const { data: sup, error: supError } = await supabase
    .from('suplementaciones')
    .select('*')
    .eq('id', suplementacionId)
    .single()

  if (supError || !sup) {
    console.error('Error fetching suplementacion:', supError)
    return null
  }

  // Get items with inventory data
  const { data: items, error: itemsError } = await supabase
    .from('suplementacion_items')
    .select('*, inventario:inventario_item_id(*)')
    .eq('suplementacion_id', suplementacionId)

  if (itemsError) {
    console.error('Error fetching suplementacion items:', itemsError)
    return { ...sup, items: [] }
  }

  return {
    ...sup,
    items: items || [],
  }
}

/**
 * Create a new suplementacion
 */
export async function insertSuplementacion(
  data: InsertSuplementacion
): Promise<DbSuplementacion | null> {
  const { data: result, error } = await supabase
    .from('suplementaciones')
    .insert(data)
    .select()
    .single()

  if (error) {
    console.error('Error inserting suplementacion:', error)
    return null
  }

  return result
}

/**
 * Add an item to a suplementacion
 */
export async function insertSuplementacionItem(
  data: InsertSuplementacionItem
): Promise<DbSuplementacionItem | null> {
  const { data: result, error } = await supabase
    .from('suplementacion_items')
    .insert(data)
    .select()
    .single()

  if (error) {
    console.error('Error inserting suplementacion item:', error)
    return null
  }

  return result
}

/**
 * Delete a suplementacion (cascades to items)
 */
export async function deleteSuplementacion(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('suplementaciones')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting suplementacion:', error)
    return false
  }

  return true
}

/**
 * Delete a suplementacion item
 */
export async function deleteSuplementacionItem(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('suplementacion_items')
    .delete()
    .eq('id', id)

  if (error) {
    console.error('Error deleting suplementacion item:', error)
    return false
  }

  return true
}

/**
 * Calculate cost for an item
 * Uses inventory price unless override is provided
 */
export function calcularCostoItem(
  item: DbSuplementacionItem & { inventario?: DbInventario | null },
  animalesCount: number = 1
): {
  costoUnitario: number
  costoPorAnimal: number
  costoTotal: number
  costoSemanal: number
  costoMensual: number
} {
  // Priority: override > inventory price > 0
  const costoUnitario =
    item.costo_unitario_override ??
    item.inventario?.costo_unitario ??
    0

  const costoPorAnimal = item.cantidad_por_animal * costoUnitario
  const costoTotal = costoPorAnimal * animalesCount
  const costoSemanal = costoTotal * 7
  const costoMensual = costoTotal * 30

  return {
    costoUnitario,
    costoPorAnimal,
    costoTotal,
    costoSemanal,
    costoMensual,
  }
}

/**
 * Calculate totals for a suplementacion
 */
export function calcularTotalesSuplementacion(
  suplementacion: DbSuplementacionConItems
): {
  cantidadTotalPorAnimal: number
  costoTotalPorAnimal: number
  costoTotalDiario: number
  costoSemanal: number
  costoMensual: number
} {
  const animalesCount = suplementacion.animales_count || 1

  let cantidadTotalPorAnimal = 0
  let costoTotalPorAnimal = 0

  for (const item of suplementacion.items) {
    const costos = calcularCostoItem(item, 1)
    cantidadTotalPorAnimal += item.cantidad_por_animal
    costoTotalPorAnimal += costos.costoPorAnimal
  }

  const costoTotalDiario = costoTotalPorAnimal * animalesCount
  const costoSemanal = costoTotalDiario * 7
  const costoMensual = costoTotalDiario * 30

  return {
    cantidadTotalPorAnimal,
    costoTotalPorAnimal,
    costoTotalDiario,
    costoSemanal,
    costoMensual,
  }
}
