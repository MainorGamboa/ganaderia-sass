'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DbAnimalConEstado, InsertAnimal, UpdateAnimal } from '@/lib/supabase/types'
import {
  getAnimales,
  getAnimal,
  getAnimalesByEstado,
  searchAnimales,
  insertAnimal,
  updateAnimal,
  countAnimalesByEstado,
} from '@/lib/supabase/queries/animales'

interface UseAnimalesReturn {
  animales: DbAnimalConEstado[]
  loading: boolean
  error: string | null
  contadores: Record<string, number>
  refresh: () => Promise<void>
  buscar: (term: string) => Promise<void>
  filtrarPorEstado: (estado: string | null) => Promise<void>
  agregarAnimal: (animal: InsertAnimal) => Promise<DbAnimalConEstado | null>
  actualizarAnimal: (id: string, updates: UpdateAnimal) => Promise<DbAnimalConEstado | null>
  getAnimalById: (id: string) => Promise<DbAnimalConEstado | null>
}

export function useAnimales(fincaId: string | null): UseAnimalesReturn {
  const [animales, setAnimales] = useState<DbAnimalConEstado[]>([])
  const [contadores, setContadores] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAnimales = useCallback(async () => {
    if (!fincaId) {
      setAnimales([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [data, counts] = await Promise.all([
        getAnimales(fincaId),
        countAnimalesByEstado(fincaId),
      ])
      setAnimales(data)
      setContadores(counts)
    } catch (err) {
      console.error('Error loading animales:', err)
      setError('Error al cargar animales')
    } finally {
      setLoading(false)
    }
  }, [fincaId])

  useEffect(() => {
    loadAnimales()
  }, [loadAnimales])

  const buscar = useCallback(async (term: string) => {
    if (!fincaId) return

    if (!term.trim()) {
      await loadAnimales()
      return
    }

    setLoading(true)
    try {
      const data = await searchAnimales(fincaId, term)
      setAnimales(data)
    } catch (err) {
      console.error('Error searching animales:', err)
    } finally {
      setLoading(false)
    }
  }, [fincaId, loadAnimales])

  const filtrarPorEstado = useCallback(async (estado: string | null) => {
    if (!fincaId) return

    if (!estado || estado === 'todos') {
      await loadAnimales()
      return
    }

    setLoading(true)
    try {
      const data = await getAnimalesByEstado(fincaId, estado)
      setAnimales(data)
    } catch (err) {
      console.error('Error filtering animales:', err)
    } finally {
      setLoading(false)
    }
  }, [fincaId, loadAnimales])

  const agregarAnimal = useCallback(async (animal: InsertAnimal): Promise<DbAnimalConEstado | null> => {
    try {
      const nuevo = await insertAnimal(animal)
      if (nuevo) {
        await loadAnimales() // Refresh list
      }
      return nuevo
    } catch (err) {
      console.error('Error adding animal:', err)
      return null
    }
  }, [loadAnimales])

  const actualizarAnimal = useCallback(async (
    id: string, 
    updates: UpdateAnimal
  ): Promise<DbAnimalConEstado | null> => {
    try {
      const updated = await updateAnimal(id, updates)
      if (updated) {
        setAnimales(prev => prev.map(a => a.id === id ? updated : a))
      }
      return updated
    } catch (err) {
      console.error('Error updating animal:', err)
      return null
    }
  }, [])

  const getAnimalById = useCallback(async (id: string): Promise<DbAnimalConEstado | null> => {
    return getAnimal(id)
  }, [])

  return {
    animales,
    loading,
    error,
    contadores,
    refresh: loadAnimales,
    buscar,
    filtrarPorEstado,
    agregarAnimal,
    actualizarAnimal,
    getAnimalById,
  }
}
