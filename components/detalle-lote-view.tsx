"use client"

import { useState, useEffect } from "react"
import { useApp } from "@/lib/store"
import { useLoteDetalle } from "@/hooks/use-lotes"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ChevronRight, Scale, Target, Beef, Plus, Calendar, Loader2, X } from "lucide-react"
import { SuplementacionSection } from "@/components/suplementacion-section"
import type { Animal } from "@/lib/store"

// Map DB animal to store Animal type
function mapDbAnimalToAnimal(db: {
  id: string
  finca_id: string
  arete: string
  nombre?: string | null
  tipo: 'leche' | 'engorde' | 'mixto'
  estado_derivado?: string | null
  fecha_alta?: string | null
  activo?: boolean | null
  raza?: string | null
  ultimo_peso?: number | null
  fecha_nacimiento?: string | null
  dam_id?: string | null
  sire_id?: string | null
  notas?: string | null
}): Animal {
  return {
    id: db.id,
    fincaId: db.finca_id,
    arete: db.arete,
    nombre: db.nombre || undefined,
    tipo: db.tipo,
    estadoActual: (db.estado_derivado as Animal['estadoActual']) || 'engorde',
    fechaAlta: db.fecha_alta || new Date().toISOString().split('T')[0],
    activo: db.activo ?? true,
    raza: db.raza || undefined,
    peso: db.ultimo_peso || undefined,
    fechaNacimiento: db.fecha_nacimiento || undefined,
    madre: db.dam_id || undefined,
    padre: db.sire_id || undefined,
    notas: db.notas || undefined,
  }
}

export function DetalleLoteView() {
  const { loteSeleccionado, seleccionarAnimal, animales, inventario, agregarEvento, esDueno, fincaActual } = useApp()
  
  // Use the lote detail hook for real data
  const loteDetalle = useLoteDetalle(loteSeleccionado?.id || null)
  
  // Dialog states
  const [showPesajeDialog, setShowPesajeDialog] = useState(false)
  const [showAgregarDialog, setShowAgregarDialog] = useState(false)
  const [pesoInput, setPesoInput] = useState("")
  const [guardandoPesaje, setGuardandoPesaje] = useState(false)
  const [guardandoAgregar, setGuardandoAgregar] = useState(false)
  const [animalesSeleccionados, setAnimalesSeleccionados] = useState<Set<string>>(new Set())

  // Get animals that are not in the lote for adding
  const animalesDisponibles = animales.filter(a => 
    a.activo && 
    a.tipo === 'engorde' && 
    !loteDetalle.animales.some(la => la.id === a.id)
  )

  if (!loteSeleccionado) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Selecciona un lote</p>
      </div>
    )
  }

  const { animales: animalesLote, pesoPromedio, loading } = loteDetalle

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("es", { day: "numeric", month: "short" })
  }

  const handleRegistrarPesaje = async () => {
    if (!pesoInput || !loteSeleccionado) return
    
    const peso = Number(pesoInput)
    if (peso <= 0) return

    setGuardandoPesaje(true)
    try {
      // Register pesaje event for the lote
      await agregarEvento({
        loteId: loteSeleccionado.id,
        tipo: 'pesaje',
        fecha: new Date().toISOString().split('T')[0],
        datos: { peso },
        nota: `Pesaje promedio del lote: ${peso} kg`,
      })
      
      setShowPesajeDialog(false)
      setPesoInput("")
      await loteDetalle.refresh()
    } catch (err) {
      console.error("Error registrando pesaje:", err)
    } finally {
      setGuardandoPesaje(false)
    }
  }

  const handleAgregarAnimales = async () => {
    if (animalesSeleccionados.size === 0 || !loteSeleccionado) return

    setGuardandoAgregar(true)
    try {
      const hoy = new Date().toISOString().split('T')[0]
      for (const animalId of animalesSeleccionados) {
        await loteDetalle.agregarAnimal(animalId, hoy)
      }
      
      setShowAgregarDialog(false)
      setAnimalesSeleccionados(new Set())
    } catch (err) {
      console.error("Error agregando animales:", err)
    } finally {
      setGuardandoAgregar(false)
    }
  }

  const toggleAnimalSeleccionado = (animalId: string) => {
    setAnimalesSeleccionados(prev => {
      const next = new Set(prev)
      if (next.has(animalId)) {
        next.delete(animalId)
      } else {
        next.add(animalId)
      }
      return next
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-20">
      {/* Info del lote */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <Badge variant="secondary">Lote activo</Badge>
            <span className="text-sm text-muted-foreground">
              Desde {formatDate(loteSeleccionado.fechaInicio)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="w-10 h-10 mx-auto bg-muted rounded-full flex items-center justify-center mb-1">
                <Beef className="w-5 h-5 text-muted-foreground" />
              </div>
              <p className="text-2xl font-bold text-foreground">{animalesLote.length}</p>
              <p className="text-xs text-muted-foreground">Animales</p>
            </div>
            <div>
              <div className="w-10 h-10 mx-auto bg-primary/10 rounded-full flex items-center justify-center mb-1">
                <Scale className="w-5 h-5 text-primary" />
              </div>
              <p className="text-2xl font-bold text-primary">{pesoPromedio || "-"}</p>
              <p className="text-xs text-muted-foreground">kg promedio</p>
            </div>
            <div>
              <div className="w-10 h-10 mx-auto bg-chart-2/10 rounded-full flex items-center justify-center mb-1">
                <Target className="w-5 h-5 text-chart-2" />
              </div>
              <p className="text-2xl font-bold text-chart-2">{loteSeleccionado.pesoObjetivo || "-"}</p>
              <p className="text-xs text-muted-foreground">kg objetivo</p>
            </div>
          </div>

          {loteSeleccionado.pesoObjetivo && pesoPromedio > 0 && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm mb-2">
                <span className="text-muted-foreground">Progreso al objetivo</span>
                <span className="font-medium text-foreground">
                  {Math.round((pesoPromedio / loteSeleccionado.pesoObjetivo) * 100)}%
                </span>
              </div>
              <div className="h-3 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${Math.min(100, (pesoPromedio / loteSeleccionado.pesoObjetivo) * 100)}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Faltan {loteSeleccionado.pesoObjetivo - pesoPromedio} kg promedio para el objetivo
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Boton registrar pesaje */}
      {esDueno() && (
        <Button 
          className="w-full h-12 gap-2" 
          size="lg"
          onClick={() => setShowPesajeDialog(true)}
        >
          <Scale className="w-4 h-4" />
          Registrar pesaje del lote
        </Button>
      )}

      {/* Animales en el lote */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Animales en el lote</CardTitle>
            {esDueno() && (
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-8 gap-1"
                onClick={() => setShowAgregarDialog(true)}
              >
                <Plus className="w-3 h-3" />
                Agregar
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {animalesLote.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Beef className="w-8 h-8 mx-auto text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">No hay animales en este lote</p>
              {esDueno() && (
                <Button 
                  variant="link" 
                  size="sm" 
                  className="mt-1"
                  onClick={() => setShowAgregarDialog(true)}
                >
                  Agregar animales
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {animalesLote.map((animal) => (
                <button
                  key={animal.id}
                  onClick={() => seleccionarAnimal(mapDbAnimalToAnimal(animal))}
                  className="w-full px-4 py-3 flex items-center justify-between hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                      <span className="font-bold text-sm text-muted-foreground">{animal.arete}</span>
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-foreground">
                        {animal.nombre || `Animal ${animal.arete}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {animal.raza} {animal.ultimo_peso && `• ${animal.ultimo_peso} kg`}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Suplementacion */}
      {fincaActual && loteSeleccionado && (
        <SuplementacionSection
          fincaId={fincaActual.id}
          loteId={loteSeleccionado.id}
          pesoPromedio={pesoPromedio}
          animalesCount={animalesLote.length}
          inventario={inventario.map(i => ({
            id: i.id,
            finca_id: fincaActual.id,
            tipo: i.tipo as 'medicina' | 'alimento',
            nombre: i.nombre,
            cantidad: i.cantidad,
            unidad: i.unidad,
            minimo: i.minimo,
            costo_unitario: null,
            moneda: 'CRC',
            fecha_vencimiento: i.fechaVencimiento || null,
            proveedor: i.proveedor || null,
            created_at: new Date().toISOString(),
          }))}
          esDueno={esDueno()}
        />
      )}

      {/* Dialog para pesaje */}
      <Dialog open={showPesajeDialog} onOpenChange={setShowPesajeDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Registrar pesaje del lote</DialogTitle>
            <DialogDescription>
              Ingresa el peso promedio actual del lote
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <Label htmlFor="peso-lote">Peso promedio (kg)</Label>
              <Input
                id="peso-lote"
                type="number"
                placeholder="420"
                value={pesoInput}
                onChange={(e) => setPesoInput(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPesajeDialog(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleRegistrarPesaje} 
              disabled={!pesoInput || Number(pesoInput) <= 0 || guardandoPesaje}
            >
              {guardandoPesaje ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Registrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog para agregar animales */}
      <Dialog open={showAgregarDialog} onOpenChange={setShowAgregarDialog}>
        <DialogContent className="max-w-sm max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Agregar animales al lote</DialogTitle>
            <DialogDescription>
              Selecciona los animales de engorde para agregar
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto py-4">
            {animalesDisponibles.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No hay animales de engorde disponibles
              </p>
            ) : (
              <div className="space-y-2">
                {animalesDisponibles.map((animal) => (
                  <div 
                    key={animal.id}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
                    onClick={() => toggleAnimalSeleccionado(animal.id)}
                  >
                    <Checkbox 
                      checked={animalesSeleccionados.has(animal.id)}
                      onCheckedChange={() => toggleAnimalSeleccionado(animal.id)}
                    />
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                      <span className="font-bold text-xs text-muted-foreground">{animal.arete}</span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm text-foreground">
                        {animal.nombre || `Animal ${animal.arete}`}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {animal.raza} {animal.peso && `• ${animal.peso} kg`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAgregarDialog(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleAgregarAnimales} 
              disabled={animalesSeleccionados.size === 0 || guardandoAgregar}
            >
              {guardandoAgregar ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Agregar ({animalesSeleccionados.size})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
