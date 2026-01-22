'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DbEvento, InsertEvento } from '@/lib/supabase/types'
import {
  getEventosAnimal,
  getEventosLote,
  getEventosRecientes,
  insertEvento,
} from '@/lib/supabase/queries/eventos'

interface UseEventosReturn {
  eventos: DbEvento[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  agregarEvento: (evento: InsertEvento) => Promise<DbEvento | null>
}

/**
 * Hook for animal events
 */
export function useEventosAnimal(animalId: string | null): UseEventosReturn {
  const [eventos, setEventos] = useState<DbEvento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadEventos = useCallback(async () => {
    if (!animalId) {
      setEventos([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getEventosAnimal(animalId)
      setEventos(data)
    } catch (err) {
      console.error('Error loading eventos:', err)
      setError('Error al cargar eventos')
    } finally {
      setLoading(false)
    }
  }, [animalId])

  useEffect(() => {
    loadEventos()
  }, [loadEventos])

  const agregarEvento = useCallback(async (evento: InsertEvento): Promise<DbEvento | null> => {
    try {
      const nuevo = await insertEvento(evento)
      if (nuevo) {
        setEventos(prev => [nuevo, ...prev])
      }
      return nuevo
    } catch (err) {
      console.error('Error adding evento:', err)
      return null
    }
  }, [])

  return {
    eventos,
    loading,
    error,
    refresh: loadEventos,
    agregarEvento,
  }
}

/**
 * Hook for lote events
 */
export function useEventosLote(loteId: string | null): UseEventosReturn {
  const [eventos, setEventos] = useState<DbEvento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadEventos = useCallback(async () => {
    if (!loteId) {
      setEventos([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getEventosLote(loteId)
      setEventos(data)
    } catch (err) {
      console.error('Error loading eventos lote:', err)
      setError('Error al cargar eventos')
    } finally {
      setLoading(false)
    }
  }, [loteId])

  useEffect(() => {
    loadEventos()
  }, [loadEventos])

  const agregarEvento = useCallback(async (evento: InsertEvento): Promise<DbEvento | null> => {
    try {
      const nuevo = await insertEvento(evento)
      if (nuevo) {
        setEventos(prev => [nuevo, ...prev])
      }
      return nuevo
    } catch (err) {
      console.error('Error adding evento:', err)
      return null
    }
  }, [])

  return {
    eventos,
    loading,
    error,
    refresh: loadEventos,
    agregarEvento,
  }
}

/**
 * Hook for recent events (finca-wide)
 */
export function useEventosRecientes(fincaId: string | null, limit: number = 20): UseEventosReturn {
  const [eventos, setEventos] = useState<DbEvento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadEventos = useCallback(async () => {
    if (!fincaId) {
      setEventos([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const data = await getEventosRecientes(fincaId, limit)
      setEventos(data)
    } catch (err) {
      console.error('Error loading eventos recientes:', err)
      setError('Error al cargar eventos')
    } finally {
      setLoading(false)
    }
  }, [fincaId, limit])

  useEffect(() => {
    loadEventos()
  }, [loadEventos])

  const agregarEvento = useCallback(async (evento: InsertEvento): Promise<DbEvento | null> => {
    try {
      const nuevo = await insertEvento(evento)
      if (nuevo) {
        await loadEventos() // Refresh to maintain order
      }
      return nuevo
    } catch (err) {
      console.error('Error adding evento:', err)
      return null
    }
  }, [loadEventos])

  return {
    eventos,
    loading,
    error,
    refresh: loadEventos,
    agregarEvento,
  }
}
