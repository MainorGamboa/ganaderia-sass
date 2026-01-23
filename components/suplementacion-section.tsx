"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Trash2, Loader2, Wheat, DollarSign, ChevronRight } from "lucide-react"
import { useSuplementaciones, useSuplementacionDetalle, calcularCostoItem } from "@/hooks/use-suplementacion"
import { formatCurrency } from "@/lib/config/currency"
import type { DbInventario, InsertSuplementacion, InsertSuplementacionItem } from "@/lib/supabase/types"

interface SuplementacionSectionProps {
  fincaId: string
  loteId?: string
  animalId?: string
  pesoPromedio?: number
  animalesCount?: number
  inventario: DbInventario[]
  esDueno: boolean
}

export function SuplementacionSection({
  fincaId,
  loteId,
  animalId,
  pesoPromedio,
  animalesCount = 1,
  inventario,
  esDueno,
}: SuplementacionSectionProps) {
  const { suplementaciones, loading, agregarSuplementacion, eliminarSuplementacion } = useSuplementaciones(
    fincaId,
    loteId,
    animalId
  )
  const destinoLabel = animalId ? "animal" : "lote"
  const animalesLabel = (count: number) => (count === 1 ? "animal" : "animales")

  // Dialog states
  const [showNuevoDialog, setShowNuevoDialog] = useState(false)
  const [showDetalleDialog, setShowDetalleDialog] = useState(false)
  const [suplementacionSeleccionada, setSuplementacionSeleccionada] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)

  // New suplementacion form
  const [nuevoPeso, setNuevoPeso] = useState(pesoPromedio?.toString() || "")
  const [nuevoAnimales, setNuevoAnimales] = useState(animalesCount.toString())
  const [nuevaNota, setNuevaNota] = useState("")

  const handleCrearSuplementacion = async () => {
    setGuardando(true)
    try {
      const data: InsertSuplementacion = {
        finca_id: fincaId,
        lote_id: loteId || null,
        animal_id: animalId || null,
        fecha: new Date().toISOString().split('T')[0],
        peso_promedio: nuevoPeso ? Number(nuevoPeso) : null,
        animales_count: Number(nuevoAnimales) || 1,
        nota: nuevaNota || null,
      }
      const result = await agregarSuplementacion(data)
      if (result) {
        setShowNuevoDialog(false)
        setSuplementacionSeleccionada(result.id)
        setShowDetalleDialog(true)
        setNuevoPeso("")
        setNuevoAnimales(animalesCount.toString())
        setNuevaNota("")
      }
    } catch (err) {
      console.error("Error creando suplementacion:", err)
    } finally {
      setGuardando(false)
    }
  }

  const handleVerDetalle = (id: string) => {
    setSuplementacionSeleccionada(id)
    setShowDetalleDialog(true)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("es", { 
      day: "numeric", 
      month: "short",
      year: "numeric"
    })
  }

  // Filter alimentos from inventario for supplements
  const alimentosDisponibles = inventario.filter(i => i.tipo === 'alimento')

  return (
    <>
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Wheat className="w-4 h-4" />
              Suplementacion
            </CardTitle>
            {esDueno && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 gap-1"
                onClick={() => setShowNuevoDialog(true)}
              >
                <Plus className="w-3 h-3" />
                Nuevo plan
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="px-4 py-8 text-center">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
            </div>
          ) : suplementaciones.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Wheat className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No hay planes de suplementacion</p>
              {esDueno && (
                <Button 
                  variant="link" 
                  size="sm" 
                  className="mt-1"
                  onClick={() => setShowNuevoDialog(true)}
                >
                  Crear plan
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {suplementaciones.slice(0, 3).map((sup) => (
                <button
                  key={sup.id}
                  onClick={() => handleVerDetalle(sup.id)}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
                >
                  <div className="text-left">
                    <p className="font-medium text-foreground text-sm">
                      Plan {formatDate(sup.fecha)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {sup.animales_count} {animalesLabel(sup.animales_count)}
                      {sup.peso_promedio && ` • ${sup.peso_promedio} kg prom.`}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
              {suplementaciones.length > 3 && (
                <div className="px-4 py-2 text-center">
                  <Button variant="link" size="sm">
                    Ver todos ({suplementaciones.length})
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog para nuevo plan */}
      <Dialog open={showNuevoDialog} onOpenChange={setShowNuevoDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nuevo plan de suplementacion</DialogTitle>
            <DialogDescription>
              Crea un plan de alimentacion para el {destinoLabel}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="peso-prom">Peso promedio (kg)</Label>
                <Input
                  id="peso-prom"
                  type="number"
                  placeholder="400"
                  value={nuevoPeso}
                  onChange={(e) => setNuevoPeso(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="num-animales">Animales</Label>
                <Input
                  id="num-animales"
                  type="number"
                  placeholder="10"
                  value={nuevoAnimales}
                  onChange={(e) => setNuevoAnimales(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="nota-sup">Nota (opcional)</Label>
              <Input
                id="nota-sup"
                placeholder="Ej: Plan de engorde intensivo"
                value={nuevaNota}
                onChange={(e) => setNuevaNota(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNuevoDialog(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleCrearSuplementacion} 
              disabled={!nuevoAnimales || guardando}
            >
              {guardando ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Crear plan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para detalle */}
      {suplementacionSeleccionada && (
        <SuplementacionDetalleDialog
          suplementacionId={suplementacionSeleccionada}
          open={showDetalleDialog}
          onOpenChange={setShowDetalleDialog}
          alimentosDisponibles={alimentosDisponibles}
          esDueno={esDueno}
          onDelete={async () => {
            await eliminarSuplementacion(suplementacionSeleccionada)
            setShowDetalleDialog(false)
            setSuplementacionSeleccionada(null)
          }}
        />
      )}
    </>
  )
}

interface SuplementacionDetalleDialogProps {
  suplementacionId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  alimentosDisponibles: DbInventario[]
  esDueno: boolean
  onDelete: () => Promise<void>
}

function SuplementacionDetalleDialog({
  suplementacionId,
  open,
  onOpenChange,
  alimentosDisponibles,
  esDueno,
  onDelete,
}: SuplementacionDetalleDialogProps) {
  const { suplementacion, totales, loading, agregarItem, eliminarItem, refresh } = useSuplementacionDetalle(suplementacionId)
  
  const [showAgregarItem, setShowAgregarItem] = useState(false)
  const [itemInventarioId, setItemInventarioId] = useState<string>("")
  const [materiaPrima, setMateriaPrima] = useState("")
  const [cantidadPorAnimal, setCantidadPorAnimal] = useState("")
  const [costoOverride, setCostoOverride] = useState("")
  const [guardandoItem, setGuardandoItem] = useState(false)
  const [eliminando, setEliminando] = useState(false)

  const handleAgregarItem = async () => {
    if (!cantidadPorAnimal) return

    setGuardandoItem(true)
    try {
      const inventarioItem = alimentosDisponibles.find(a => a.id === itemInventarioId)
      
      await agregarItem({
        inventario_item_id: itemInventarioId || null,
        materia_prima: materiaPrima || inventarioItem?.nombre || 'Item',
        cantidad_por_animal: Number(cantidadPorAnimal),
        costo_unitario_override: costoOverride ? Number(costoOverride) : null,
        porcentaje: null,
      })
      
      setShowAgregarItem(false)
      setItemInventarioId("")
      setMateriaPrima("")
      setCantidadPorAnimal("")
      setCostoOverride("")
    } catch (err) {
      console.error("Error agregando item:", err)
    } finally {
      setGuardandoItem(false)
    }
  }

  const handleSelectInventario = (id: string) => {
    setItemInventarioId(id)
    const item = alimentosDisponibles.find(a => a.id === id)
    if (item) {
      setMateriaPrima(item.nombre)
    }
  }

  const handleEliminar = async () => {
    setEliminando(true)
    await onDelete()
    setEliminando(false)
  }

  if (loading || !suplementacion) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-md">
          <div className="py-8 text-center">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground" />
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("es", { 
      day: "numeric", 
      month: "long",
      year: "numeric"
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wheat className="w-5 h-5" />
            Plan de Suplementacion
          </DialogTitle>
          <DialogDescription>
            {formatDate(suplementacion.fecha)}
            {suplementacion.nota && ` - ${suplementacion.nota}`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3 p-3 bg-muted/50 rounded-lg">
            <div className="text-center">
              <p className="text-lg font-bold text-foreground">{suplementacion.animales_count}</p>
              <p className="text-xs text-muted-foreground">
                {suplementacion.animales_count === 1 ? "animal" : "animales"}
              </p>
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-foreground">{suplementacion.peso_promedio || "-"}</p>
              <p className="text-xs text-muted-foreground">kg promedio</p>
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium">Materias primas</h4>
              {esDueno && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-7 gap-1 text-xs"
                  onClick={() => setShowAgregarItem(true)}
                >
                  <Plus className="w-3 h-3" />
                  Agregar
                </Button>
              )}
            </div>

            {suplementacion.items.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay items. Agrega materias primas.
              </p>
            ) : (
              <div className="space-y-2">
                {suplementacion.items.map((item) => {
                  const costos = calcularCostoItem(item, suplementacion.animales_count)
                  return (
                    <div key={item.id} className="p-3 border rounded-lg">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium text-sm">{item.materia_prima}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.cantidad_por_animal} kg/animal
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-sm">
                            {formatCurrency(costos.costoPorAnimal)}
                          </p>
                          <p className="text-xs text-muted-foreground">/animal</p>
                        </div>
                      </div>
                      {esDueno && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs text-destructive hover:text-destructive mt-2"
                          onClick={() => eliminarItem(item.id)}
                        >
                          <Trash2 className="w-3 h-3 mr-1" />
                          Eliminar
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Totals */}
          {totales && suplementacion.items.length > 0 && (
            <div className="p-3 bg-primary/5 rounded-lg space-y-2">
              <h4 className="text-sm font-medium flex items-center gap-2">
                <DollarSign className="w-4 h-4" />
                Totales
              </h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-muted-foreground">Cantidad/animal:</p>
                  <p className="font-medium">{totales.cantidadTotalPorAnimal.toFixed(1)} kg</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Costo/animal:</p>
                  <p className="font-medium">{formatCurrency(totales.costoTotalPorAnimal)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Costo diario:</p>
                  <p className="font-medium">{formatCurrency(totales.costoTotalDiario)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Costo semanal:</p>
                  <p className="font-bold text-primary">{formatCurrency(totales.costoSemanal)}</p>
                </div>
                <div className="col-span-2 pt-2 border-t">
                  <p className="text-muted-foreground">Costo mensual:</p>
                  <p className="text-lg font-bold text-primary">{formatCurrency(totales.costoMensual)}</p>
                </div>
              </div>
            </div>
          )}

          {/* Add item form */}
          {showAgregarItem && (
            <div className="p-3 border rounded-lg space-y-3">
              <h4 className="text-sm font-medium">Agregar materia prima</h4>
              
              <div className="space-y-2">
                <Label htmlFor="inv-select" className="text-xs">Del inventario (opcional)</Label>
                <Select value={itemInventarioId} onValueChange={handleSelectInventario}>
                  <SelectTrigger id="inv-select">
                    <SelectValue placeholder="Seleccionar del inventario..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">-- Manual --</SelectItem>
                    {alimentosDisponibles.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.nombre} ({formatCurrency(item.costo_unitario || 0)}/{item.unidad})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!itemInventarioId && (
                <div className="space-y-2">
                  <Label htmlFor="materia-prima" className="text-xs">Nombre</Label>
                  <Input
                    id="materia-prima"
                    placeholder="Ej: Maiz molido"
                    value={materiaPrima}
                    onChange={(e) => setMateriaPrima(e.target.value)}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="cant-animal" className="text-xs">Cantidad/animal (kg)</Label>
                  <Input
                    id="cant-animal"
                    type="number"
                    step="0.1"
                    placeholder="1.5"
                    value={cantidadPorAnimal}
                    onChange={(e) => setCantidadPorAnimal(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="costo-override" className="text-xs">Costo/unidad (override)</Label>
                  <Input
                    id="costo-override"
                    type="number"
                    placeholder="Auto"
                    value={costoOverride}
                    onChange={(e) => setCostoOverride(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="flex-1"
                  onClick={() => setShowAgregarItem(false)}
                >
                  Cancelar
                </Button>
                <Button 
                  size="sm" 
                  className="flex-1"
                  onClick={handleAgregarItem}
                  disabled={!cantidadPorAnimal || (!itemInventarioId && !materiaPrima) || guardandoItem}
                >
                  {guardandoItem ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                  Agregar
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="flex-row justify-between border-t pt-4">
          {esDueno && (
            <Button 
              variant="destructive" 
              size="sm"
              onClick={handleEliminar}
              disabled={eliminando}
            >
              {eliminando ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Trash2 className="w-3 h-3 mr-1" />}
              Eliminar plan
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
