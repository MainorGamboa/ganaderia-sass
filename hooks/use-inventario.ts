'use client'

import { useState, useEffect, useCallback } from 'react'
import type { DbInventario, InsertInventario, UpdateInventario } from '@/lib/supabase/types'
import {
  getInventario,
  getInventarioByTipo,
  getInventarioBajo,
  insertInventario,
  updateInventario,
  registrarMovimiento,
} from '@/lib/supabase/queries/inventario'

interface UseInventarioReturn {
  inventario: DbInventario[]
  inventarioBajo: DbInventario[]
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  filtrarPorTipo: (tipo: 'medicina' | 'alimento' | null) => Promise<void>
  agregarItem: (item: InsertInventario) => Promise<DbInventario | null>
  actualizarItem: (id: string, updates: UpdateInventario) => Promise<DbInventario | null>
  registrarEntrada: (itemId: string, cantidad: number, nota?: string) => Promise<boolean>
  registrarUso: (itemId: string, cantidad: number, nota?: string) => Promise<boolean>
}

export function useInventario(
  fincaId: string | null, 
  usuarioId?: string
): UseInventarioReturn {
  const [inventario, setInventario] = useState<DbInventario[]>([])
  const [inventarioBajo, setInventarioBajo] = useState<DbInventario[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadInventario = useCallback(async () => {
    if (!fincaId) {
      setInventario([])
      setInventarioBajo([])
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [items, bajo] = await Promise.all([
        getInventario(fincaId),
        getInventarioBajo(fincaId),
      ])
      setInventario(items)
      setInventarioBajo(bajo)
    } catch (err) {
      console.error('Error loading inventario:', err)
      setError('Error al cargar inventario')
    } finally {
      setLoading(false)
    }
  }, [fincaId])

  useEffect(() => {
    loadInventario()
  }, [loadInventario])

  const filtrarPorTipo = useCallback(async (tipo: 'medicina' | 'alimento' | null) => {
    if (!fincaId) return

    if (!tipo) {
      await loadInventario()
      return
    }

    setLoading(true)
    try {
      const data = await getInventarioByTipo(fincaId, tipo)
      setInventario(data)
    } catch (err) {
      console.error('Error filtering inventario:', err)
    } finally {
      setLoading(false)
    }
  }, [fincaId, loadInventario])

  const agregarItem = useCallback(async (item: InsertInventario): Promise<DbInventario | null> => {
    try {
      const nuevo = await insertInventario(item)
      if (nuevo) {
        await loadInventario()
      }
      return nuevo
    } catch (err) {
      console.error('Error adding inventario item:', err)
      return null
    }
  }, [loadInventario])

  const actualizarItem = useCallback(async (
    id: string, 
    updates: UpdateInventario
  ): Promise<DbInventario | null> => {
    try {
      const updated = await updateInventario(id, updates)
      if (updated) {
        setInventario(prev => prev.map(i => i.id === id ? updated : i))
      }
      return updated
    } catch (err) {
      console.error('Error updating inventario item:', err)
      return null
    }
  }, [])

  const registrarEntrada = useCallback(async (
    itemId: string, 
    cantidad: number, 
    nota?: string
  ): Promise<boolean> => {
    try {
      const success = await registrarMovimiento(itemId, 'entrada', cantidad, usuarioId, nota)
      if (success) {
        await loadInventario()
      }
      return success
    } catch (err) {
      console.error('Error registering entrada:', err)
      return false
    }
  }, [usuarioId, loadInventario])

  const registrarUso = useCallback(async (
    itemId: string, 
    cantidad: number, 
    nota?: string
  ): Promise<boolean> => {
    try {
      const success = await registrarMovimiento(itemId, 'uso', cantidad, usuarioId, nota)
      if (success) {
        await loadInventario()
      }
      return success
    } catch (err) {
      console.error('Error registering uso:', err)
      return false
    }
  }, [usuarioId, loadInventario])

  return {
    inventario,
    inventarioBajo,
    loading,
    error,
    refresh: loadInventario,
    filtrarPorTipo,
    agregarItem,
    actualizarItem,
    registrarEntrada,
    registrarUso,
  }
}
