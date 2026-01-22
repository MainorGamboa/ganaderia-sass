'use client'

import { useState, useEffect, useCallback } from 'react'
import { computeAcciones, getAccionesSummary, type Accion } from '@/lib/supabase/actions'

interface AccionesSummary {
  partosProximos: { total: number; en7dias: number; en15dias: number }
  alertasCriticas: number
  inventarioBajo: number
  animalesEnTratamiento: number
}

interface UseAccionesReturn {
  acciones: Accion[]
  summary: AccionesSummary
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

export function useAcciones(fincaId: string | null): UseAccionesReturn {
  const [acciones, setAcciones] = useState<Accion[]>([])
  const [summary, setSummary] = useState<AccionesSummary>({
    partosProximos: { total: 0, en7dias: 0, en15dias: 0 },
    alertasCriticas: 0,
    inventarioBajo: 0,
    animalesEnTratamiento: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAcciones = useCallback(async () => {
    if (!fincaId) {
      setAcciones([])
      setSummary({
        partosProximos: { total: 0, en7dias: 0, en15dias: 0 },
        alertasCriticas: 0,
        inventarioBajo: 0,
        animalesEnTratamiento: 0,
      })
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [accionesData, summaryData] = await Promise.all([
        computeAcciones(fincaId),
        getAccionesSummary(fincaId),
      ])
      setAcciones(accionesData)
      setSummary(summaryData)
    } catch (err) {
      console.error('Error loading acciones:', err)
      setError('Error al cargar acciones')
    } finally {
      setLoading(false)
    }
  }, [fincaId])

  useEffect(() => {
    loadAcciones()
  }, [loadAcciones])

  return {
    acciones,
    summary,
    loading,
    error,
    refresh: loadAcciones,
  }
}

/**
 * Hook for filtered actions by type
 */
export function useAccionesPorTipo(
  fincaId: string | null, 
  tipos: Accion['tipo'][]
): UseAccionesReturn {
  const { acciones: allAcciones, summary, loading, error, refresh } = useAcciones(fincaId)

  const acciones = allAcciones.filter(a => tipos.includes(a.tipo))

  return {
    acciones,
    summary,
    loading,
    error,
    refresh,
  }
}
