import { supabase } from '../client'
import type { DbInventario, DbInventarioMovimiento, InsertInventario, UpdateInventario, InsertInventarioMovimiento } from '../types'

/**
 * Get all inventory items for a finca
 */
export async function getInventario(fincaId: string): Promise<DbInventario[]> {
  const { data, error } = await supabase
    .from('inventario')
    .select('*')
    .eq('finca_id', fincaId)
    .order('tipo', { ascending: true })
    .order('nombre', { ascending: true })

  if (error) {
    console.error('Error fetching inventario:', error)
    return []
  }

  return data || []
}

/**
 * Get inventory items by type
 */
export async function getInventarioByTipo(
  fincaId: string, 
  tipo: 'medicina' | 'alimento'
): Promise<DbInventario[]> {
  const { data, error } = await supabase
    .from('inventario')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('tipo', tipo)
    .order('nombre', { ascending: true })

  if (error) {
    console.error('Error fetching inventario by tipo:', error)
    return []
  }

  return data || []
}

/**
 * Get inventory items below minimum (alerts)
 */
export async function getInventarioBajo(fincaId: string): Promise<DbInventario[]> {
  const { data, error } = await supabase
    .from('v_inventario_bajo')
    .select('*')
    .eq('finca_id', fincaId)

  if (error) {
    console.error('Error fetching inventario bajo:', error)
    return []
  }

  return data || []
}

/**
 * Get a single inventory item
 */
export async function getInventarioItem(itemId: string): Promise<DbInventario | null> {
  const { data, error } = await supabase
    .from('inventario')
    .select('*')
    .eq('id', itemId)
    .single()

  if (error) {
    console.error('Error fetching inventario item:', error)
    return null
  }

  return data
}

/**
 * Insert a new inventory item
 */
export async function insertInventario(item: InsertInventario): Promise<DbInventario | null> {
  const { data, error } = await supabase
    .from('inventario')
    .insert(item)
    .select()
    .single()

  if (error) {
    console.error('Error inserting inventario:', error)
    return null
  }

  return data
}

/**
 * Update an inventory item
 */
export async function updateInventario(
  itemId: string, 
  updates: UpdateInventario
): Promise<DbInventario | null> {
  const { data, error } = await supabase
    .from('inventario')
    .update(updates)
    .eq('id', itemId)
    .select()
    .single()

  if (error) {
    console.error('Error updating inventario:', error)
    return null
  }

  return data
}

/**
 * Delete an inventory item
 */
export async function deleteInventario(itemId: string): Promise<boolean> {
  const { error } = await supabase
    .from('inventario')
    .delete()
    .eq('id', itemId)

  if (error) {
    console.error('Error deleting inventario:', error)
    return false
  }

  return true
}

/**
 * Register an inventory movement and update quantity
 */
export async function registrarMovimiento(
  itemId: string,
  tipo: 'entrada' | 'uso',
  cantidad: number,
  creadoPor?: string,
  nota?: string
): Promise<boolean> {
  // Get current item
  const item = await getInventarioItem(itemId)
  if (!item) return false

  // Calculate new quantity
  const nuevaCantidad = tipo === 'entrada' 
    ? item.cantidad + cantidad 
    : Math.max(0, item.cantidad - cantidad)

  // Insert movement
  const movimiento: InsertInventarioMovimiento = {
    item_id: itemId,
    tipo,
    cantidad,
    fecha: new Date().toISOString(),
    nota: nota || null,
    creado_por: creadoPor || null,
  }

  const { error: movError } = await supabase
    .from('inventario_movimientos')
    .insert(movimiento)

  if (movError) {
    console.error('Error inserting movimiento:', movError)
    return false
  }

  // Update item quantity
  const { error: updateError } = await supabase
    .from('inventario')
    .update({ cantidad: nuevaCantidad })
    .eq('id', itemId)

  if (updateError) {
    console.error('Error updating cantidad:', updateError)
    return false
  }

  return true
}

/**
 * Get movements for an inventory item
 */
export async function getMovimientos(itemId: string): Promise<DbInventarioMovimiento[]> {
  const { data, error } = await supabase
    .from('inventario_movimientos')
    .select('*')
    .eq('item_id', itemId)
    .order('fecha', { ascending: false })

  if (error) {
    console.error('Error fetching movimientos:', error)
    return []
  }

  return data || []
}
