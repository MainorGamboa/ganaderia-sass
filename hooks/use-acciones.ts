'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  computeAcciones, 
  getAccionesSummary, 
  getAccionesPorCategoria,
  type Accion,
  type CategoriaAccion,
} from '@/lib/supabase/actions'

interface AccionesSummary {
  reproductivas: { total: number; partosEn7Dias: number; partosEn15Dias: number }
  sanitarias: { total: number; enTratamiento: number }
  productivas: { total: number }
  inventario: { total: number }
  atencion: { total: number }
  alertasCriticas: number
}

interface AccionesPorCategoria {
  reproductivas: Accion[]
  sanitarias: Accion[]
  productivas: Accion[]
  inventario: Accion[]
  atencion: Accion[]
}

interface UseAccionesReturn {
  acciones: Accion[]
  accionesPorCategoria: AccionesPorCategoria
  summary: AccionesSummary
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

const EMPTY_SUMMARY: AccionesSummary = {
  reproductivas: { total: 0, partosEn7Dias: 0, partosEn15Dias: 0 },
  sanitarias: { total: 0, enTratamiento: 0 },
  productivas: { total: 0 },
  inventario: { total: 0 },
  atencion: { total: 0 },
  alertasCriticas: 0,
}

const EMPTY_CATEGORIAS: AccionesPorCategoria = {
  reproductivas: [],
  sanitarias: [],
  productivas: [],
  inventario: [],
  atencion: [],
}

export function useAcciones(fincaId: string | null): UseAccionesReturn {
  const [acciones, setAcciones] = useState<Accion[]>([])
  const [accionesPorCategoria, setAccionesPorCategoria] = useState<AccionesPorCategoria>(EMPTY_CATEGORIAS)
  const [summary, setSummary] = useState<AccionesSummary>(EMPTY_SUMMARY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAcciones = useCallback(async () => {
    if (!fincaId) {
      setAcciones([])
      setAccionesPorCategoria(EMPTY_CATEGORIAS)
      setSummary(EMPTY_SUMMARY)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [accionesData, categoriasData, summaryData] = await Promise.all([
        computeAcciones(fincaId),
        getAccionesPorCategoria(fincaId),
        getAccionesSummary(fincaId),
      ])
      setAcciones(accionesData)
      setAccionesPorCategoria(categoriasData)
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
    accionesPorCategoria,
    summary,
    loading,
    error,
    refresh: loadAcciones,
  }
}

/**
 * Hook for filtered actions by category
 */
export function useAccionesPorCategoria(
  fincaId: string | null, 
  categoria: CategoriaAccion
): { acciones: Accion[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { accionesPorCategoria, loading, error, refresh } = useAcciones(fincaId)

  return {
    acciones: accionesPorCategoria[categoria] || [],
    loading,
    error,
    refresh,
  }
}

/**
 * Hook for filtered actions by type
 */
export function useAccionesPorTipo(
  fincaId: string | null, 
  tipos: Accion['tipo'][]
): { acciones: Accion[]; loading: boolean; error: string | null; refresh: () => Promise<void> } {
  const { acciones: allAcciones, loading, error, refresh } = useAcciones(fincaId)

  const acciones = allAcciones.filter(a => tipos.includes(a.tipo))

  return {
    acciones,
    loading,
    error,
    refresh,
  }
}
