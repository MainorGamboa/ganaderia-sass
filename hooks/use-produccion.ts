'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DbProduccionDiaria } from '@/lib/supabase/types'
import {
  getProduccion,
  getProduccionResumen,
  registrarProduccion,
} from '@/lib/supabase/queries/produccion'

interface ProduccionResumen {
  hoy: DbProduccionDiaria | null
  ayer: DbProduccionDiaria | null
  diferencia: number
  promedioSemana: number
}

interface UseProduccionReturn {
  produccion: DbProduccionDiaria[]
  resumen: ProduccionResumen
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  registrar: (litros: number, animalesOrdenados: number, fecha?: string) => Promise<boolean>
}

export function useProduccion(fincaId: string | null): UseProduccionReturn {
  const [produccion, setProduccion] = useState<DbProduccionDiaria[]>([])
  const [resumen, setResumen] = useState<ProduccionResumen>({
    hoy: null,
    ayer: null,
    diferencia: 0,
    promedioSemana: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadProduccion = useCallback(async () => {
    if (!fincaId) {
      setProduccion([])
      setResumen({ hoy: null, ayer: null, diferencia: 0, promedioSemana: 0 })
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [data, resumenData] = await Promise.all([
        getProduccion(fincaId, 30),
        getProduccionResumen(fincaId),
      ])
      setProduccion(data)
      setResumen(resumenData)
    } catch (err) {
      console.error('Error loading produccion:', err)
      setError('Error al cargar produccion')
    } finally {
      setLoading(false)
    }
  }, [fincaId])

  useEffect(() => {
    loadProduccion()
  }, [loadProduccion])

  const registrar = useCallback(async (
    litros: number, 
    animalesOrdenados: number,
    fecha?: string
  ): Promise<boolean> => {
    if (!fincaId) return false

    try {
      const fechaRegistro = fecha || new Date().toISOString().split('T')[0]
      const result = await registrarProduccion(fincaId, fechaRegistro, litros, animalesOrdenados)
      if (result) {
        await loadProduccion()
      }
      return !!result
    } catch (err) {
      console.error('Error registering produccion:', err)
      return false
    }
  }, [fincaId, loadProduccion])

  return {
    produccion,
    resumen,
    loading,
    error,
    refresh: loadProduccion,
    registrar,
  }
}
