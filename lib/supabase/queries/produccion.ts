import { supabase } from '../client'
import type { DbProduccionDiaria, InsertProduccionDiaria } from '../types'

/**
 * Get production records for a finca (newest first)
 */
export async function getProduccion(
  fincaId: string, 
  limit: number = 30
): Promise<DbProduccionDiaria[]> {
  const { data, error } = await supabase
    .from('produccion_diaria')
    .select('*')
    .eq('finca_id', fincaId)
    .order('fecha', { ascending: false })
    .limit(limit)

  if (error) {
    console.error('Error fetching produccion:', error)
    return []
  }

  return data || []
}

/**
 * Get production for a specific date
 */
export async function getProduccionFecha(
  fincaId: string, 
  fecha: string
): Promise<DbProduccionDiaria | null> {
  const { data, error } = await supabase
    .from('produccion_diaria')
    .select('*')
    .eq('finca_id', fincaId)
    .eq('fecha', fecha)
    .single()

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
    console.error('Error fetching produccion fecha:', error)
  }

  return data || null
}

/**
 * Get production in a date range
 */
export async function getProduccionRango(
  fincaId: string,
  fechaInicio: string,
  fechaFin: string
): Promise<DbProduccionDiaria[]> {
  const { data, error } = await supabase
    .from('produccion_diaria')
    .select('*')
    .eq('finca_id', fincaId)
    .gte('fecha', fechaInicio)
    .lte('fecha', fechaFin)
    .order('fecha', { ascending: true })

  if (error) {
    console.error('Error fetching produccion rango:', error)
    return []
  }

  return data || []
}

/**
 * Register or update daily production
 * Uses upsert - if record exists for date, it updates; otherwise inserts
 */
export async function registrarProduccion(
  fincaId: string,
  fecha: string,
  totalLitros: number,
  animalesOrdenados: number
): Promise<DbProduccionDiaria | null> {
  // Check if exists
  const existing = await getProduccionFecha(fincaId, fecha)

  if (existing) {
    // Update - add to existing
    const { data, error } = await supabase
      .from('produccion_diaria')
      .update({
        total_litros: existing.total_litros + totalLitros,
        animales_ordenados: Math.max(existing.animales_ordenados, animalesOrdenados),
      })
      .eq('id', existing.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating produccion:', error)
      return null
    }

    return data
  } else {
    // Insert new
    const produccion: InsertProduccionDiaria = {
      finca_id: fincaId,
      fecha,
      total_litros: totalLitros,
      animales_ordenados: animalesOrdenados,
    }

    const { data, error } = await supabase
      .from('produccion_diaria')
      .insert(produccion)
      .select()
      .single()

    if (error) {
      console.error('Error inserting produccion:', error)
      return null
    }

    return data
  }
}

/**
 * Get production summary for dashboard
 */
export async function getProduccionResumen(fincaId: string): Promise<{
  hoy: DbProduccionDiaria | null
  ayer: DbProduccionDiaria | null
  diferencia: number
  promedioSemana: number
}> {
  const hoy = new Date().toISOString().split('T')[0]
  const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0]
  const hace7Dias = new Date(Date.now() - 7 * 86400000).toISOString().split('T')[0]

  const [produccionHoy, produccionAyer, produccionSemana] = await Promise.all([
    getProduccionFecha(fincaId, hoy),
    getProduccionFecha(fincaId, ayer),
    getProduccionRango(fincaId, hace7Dias, hoy),
  ])

  const diferencia = (produccionHoy?.total_litros || 0) - (produccionAyer?.total_litros || 0)
  
  const totalSemana = produccionSemana.reduce((sum, p) => sum + p.total_litros, 0)
  const promedioSemana = produccionSemana.length > 0 
    ? Math.round(totalSemana / produccionSemana.length) 
    : 0

  return {
    hoy: produccionHoy,
    ayer: produccionAyer,
    diferencia,
    promedioSemana,
  }
}
