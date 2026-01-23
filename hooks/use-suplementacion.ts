'use client'

import { useState, useEffect, useCallback } from 'react'
import type {
  DbSuplementacion,
  DbSuplementacionItem,
  DbSuplementacionConItems,
  InsertSuplementacion,
  InsertSuplementacionItem,
} from '@/lib/supabase/types'
import {
  getSuplementaciones,
  getSuplementacionDetalle,
  insertSuplementacion,
  insertSuplementacionItem,
  deleteSuplementacion,
  deleteSuplementacionItem,
  calcularTotalesSuplementacion,
  calcularCostoItem,
} from '@/lib/supabase/queries/suplementacion'

interface UseSuplementacionesReturn {
  suplementaciones: DbSuplementacion[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  agregarSuplementacion: (data: InsertSuplementacion) => Promise<DbSuplementacion | null>
  eliminarSuplementacion: (id: string) => Promise<boolean>
}

/**
 * Hook for managing suplementaciones (list view)
 */
export function useSuplementaciones(
  fincaId: string | null,
  loteId?: string,
  animalId?: string
): UseSuplementacionesReturn {
  const [suplementaciones, setSuplementaciones] = useState<DbSuplementacion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSuplementaciones = useCallback(async () => {
    if (!fincaId) {
      setSuplementaciones([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getSuplementaciones(fincaId, loteId, animalId)
      setSuplementaciones(data)
    } catch (err) {
      console.error('Error loading suplementaciones:', err)
      setError('Error al cargar suplementaciones')
    } finally {
      setLoading(false)
    }
  }, [fincaId, loteId, animalId])

  useEffect(() => {
    loadSuplementaciones()
  }, [loadSuplementaciones])

  const agregarSuplementacion = useCallback(async (
    data: InsertSuplementacion
  ): Promise<DbSuplementacion | null> => {
    try {
      const nuevo = await insertSuplementacion(data)
      if (nuevo) {
        setSuplementaciones(prev => [nuevo, ...prev])
      }
      return nuevo
    } catch (err) {
      console.error('Error adding suplementacion:', err)
      return null
    }
  }, [])

  const eliminarSuplementacion = useCallback(async (id: string): Promise<boolean> => {
    try {
      const success = await deleteSuplementacion(id)
      if (success) {
        setSuplementaciones(prev => prev.filter(s => s.id !== id))
      }
      return success
    } catch (err) {
      console.error('Error deleting suplementacion:', err)
      return false
    }
  }, [])

  return {
    suplementaciones,
    loading,
    error,
    refresh: loadSuplementaciones,
    agregarSuplementacion,
    eliminarSuplementacion,
  }
}

interface UseSuplementacionDetalleReturn {
  suplementacion: DbSuplementacionConItems | null
  totales: {
    cantidadTotalPorAnimal: number
    costoTotalPorAnimal: number
    costoTotalDiario: number
    costoSemanal: number
    costoMensual: number
  } | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  agregarItem: (data: Omit<InsertSuplementacionItem, 'suplementacion_id'>) => Promise<DbSuplementacionItem | null>
  eliminarItem: (itemId: string) => Promise<boolean>
}

/**
 * Hook for a single suplementacion with items and computed costs
 */
export function useSuplementacionDetalle(
  suplementacionId: string | null
): UseSuplementacionDetalleReturn {
  const [suplementacion, setSuplementacion] = useState<DbSuplementacionConItems | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSuplementacion = useCallback(async () => {
    if (!suplementacionId) {
      setSuplementacion(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getSuplementacionDetalle(suplementacionId)
      setSuplementacion(data)
    } catch (err) {
      console.error('Error loading suplementacion:', err)
      setError('Error al cargar suplementacion')
    } finally {
      setLoading(false)
    }
  }, [suplementacionId])

  useEffect(() => {
    loadSuplementacion()
  }, [loadSuplementacion])

  const totales = suplementacion ? calcularTotalesSuplementacion(suplementacion) : null

  const agregarItem = useCallback(async (
    data: Omit<InsertSuplementacionItem, 'suplementacion_id'>
  ): Promise<DbSuplementacionItem | null> => {
    if (!suplementacionId) return null

    try {
      const nuevo = await insertSuplementacionItem({
        ...data,
        suplementacion_id: suplementacionId,
      })
      if (nuevo) {
        await loadSuplementacion() // Refresh to get updated items
      }
      return nuevo
    } catch (err) {
      console.error('Error adding item:', err)
      return null
    }
  }, [suplementacionId, loadSuplementacion])

  const eliminarItem = useCallback(async (itemId: string): Promise<boolean> => {
    try {
      const success = await deleteSuplementacionItem(itemId)
      if (success) {
        await loadSuplementacion() // Refresh to get updated items
      }
      return success
    } catch (err) {
      console.error('Error deleting item:', err)
      return false
    }
  }, [loadSuplementacion])

  return {
    suplementacion,
    totales,
    loading,
    error,
    refresh: loadSuplementacion,
    agregarItem,
    eliminarItem,
  }
}

// Re-export cost calculation helpers
export { calcularCostoItem, calcularTotalesSuplementacion }
