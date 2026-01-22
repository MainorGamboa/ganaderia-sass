'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DbLote, DbAnimalConEstado, InsertLote, UpdateLote } from '@/lib/supabase/types'
import {
  getLotes,
  getLote,
  insertLote,
  updateLote,
  getAnimalesEnLote,
  getPesoPromedioLote,
  addAnimalToLote,
  removeAnimalFromLote,
} from '@/lib/supabase/queries/lotes'

interface UseLotesReturn {
  lotes: DbLote[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  agregarLote: (lote: InsertLote) => Promise<DbLote | null>
  actualizarLote: (id: string, updates: UpdateLote) => Promise<DbLote | null>
}

export function useLotes(fincaId: string | null): UseLotesReturn {
  const [lotes, setLotes] = useState<DbLote[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadLotes = useCallback(async () => {
    if (!fincaId) {
      setLotes([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getLotes(fincaId)
      setLotes(data)
    } catch (err) {
      console.error('Error loading lotes:', err)
      setError('Error al cargar lotes')
    } finally {
      setLoading(false)
    }
  }, [fincaId])

  useEffect(() => {
    loadLotes()
  }, [loadLotes])

  const agregarLote = useCallback(async (lote: InsertLote): Promise<DbLote | null> => {
    try {
      const nuevo = await insertLote(lote)
      if (nuevo) {
        setLotes(prev => [nuevo, ...prev])
      }
      return nuevo
    } catch (err) {
      console.error('Error adding lote:', err)
      return null
    }
  }, [])

  const actualizarLote = useCallback(async (
    id: string, 
    updates: UpdateLote
  ): Promise<DbLote | null> => {
    try {
      const updated = await updateLote(id, updates)
      if (updated) {
        setLotes(prev => prev.map(l => l.id === id ? updated : l))
      }
      return updated
    } catch (err) {
      console.error('Error updating lote:', err)
      return null
    }
  }, [])

  return {
    lotes,
    loading,
    error,
    refresh: loadLotes,
    agregarLote,
    actualizarLote,
  }
}

/**
 * Hook for a single lote with its animals
 */
interface UseLoteDetalleReturn {
  lote: DbLote | null
  animales: DbAnimalConEstado[]
  pesoPromedio: number
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  agregarAnimal: (animalId: string, fechaEntrada: string) => Promise<boolean>
  removerAnimal: (animalId: string, fechaSalida: string) => Promise<boolean>
}

export function useLoteDetalle(loteId: string | null): UseLoteDetalleReturn {
  const [lote, setLote] = useState<DbLote | null>(null)
  const [animales, setAnimales] = useState<DbAnimalConEstado[]>([])
  const [pesoPromedio, setPesoPromedio] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadLote = useCallback(async () => {
    if (!loteId) {
      setLote(null)
      setAnimales([])
      setPesoPromedio(0)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [loteData, animalesData, peso] = await Promise.all([
        getLote(loteId),
        getAnimalesEnLote(loteId),
        getPesoPromedioLote(loteId),
      ])
      setLote(loteData)
      setAnimales(animalesData)
      setPesoPromedio(peso)
    } catch (err) {
      console.error('Error loading lote:', err)
      setError('Error al cargar lote')
    } finally {
      setLoading(false)
    }
  }, [loteId])

  useEffect(() => {
    loadLote()
  }, [loadLote])

  const agregarAnimal = useCallback(async (
    animalId: string, 
    fechaEntrada: string
  ): Promise<boolean> => {
    if (!loteId) return false
    try {
      const result = await addAnimalToLote(animalId, loteId, fechaEntrada)
      if (result) {
        await loadLote()
      }
      return !!result
    } catch (err) {
      console.error('Error adding animal to lote:', err)
      return false
    }
  }, [loteId, loadLote])

  const removerAnimal = useCallback(async (
    animalId: string, 
    fechaSalida: string
  ): Promise<boolean> => {
    if (!loteId) return false
    try {
      const success = await removeAnimalFromLote(animalId, loteId, fechaSalida)
      if (success) {
        await loadLote()
      }
      return success
    } catch (err) {
      console.error('Error removing animal from lote:', err)
      return false
    }
  }, [loteId, loadLote])

  return {
    lote,
    animales,
    pesoPromedio,
    loading,
    error,
    refresh: loadLote,
    agregarAnimal,
    removerAnimal,
  }
}
