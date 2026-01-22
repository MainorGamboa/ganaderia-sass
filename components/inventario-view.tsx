"use client"

import { useState } from "react"
import { useApp } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { Plus, Minus, Package, Pill, AlertTriangle, Check, Loader2 } from "lucide-react"
import type { InventarioItem } from "@/lib/store"
import { cn } from "@/lib/utils"

export function InventarioView() {
  const { inventario, actualizarInventario, agregarInventarioItem, esDueno } = useApp()
  const [itemSeleccionado, setItemSeleccionado] = useState<InventarioItem | null>(null)
  const [cantidad, setCantidad] = useState("")
  const [tipoMovimiento, setTipoMovimiento] = useState<"entrada" | "uso">("uso")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [guardado, setGuardado] = useState(false)
  
  // New item dialog state
  const [showNuevoItem, setShowNuevoItem] = useState(false)
  const [nuevoTipo, setNuevoTipo] = useState<"medicina" | "alimento">("medicina")
  const [nuevoNombre, setNuevoNombre] = useState("")
  const [nuevaCantidad, setNuevaCantidad] = useState("")
  const [nuevaUnidad, setNuevaUnidad] = useState("")
  const [nuevoMinimo, setNuevoMinimo] = useState("")
  const [nuevoProveedor, setNuevoProveedor] = useState("")
  const [nuevaFechaVencimiento, setNuevaFechaVencimiento] = useState("")
  const [guardandoNuevo, setGuardandoNuevo] = useState(false)

  const medicinas = inventario.filter((i) => i.tipo === "medicina")
  const alimentos = inventario.filter((i) => i.tipo === "alimento")

  const handleMovimiento = () => {
    if (!itemSeleccionado || !cantidad) return

    actualizarInventario(itemSeleccionado.id, Number(cantidad), tipoMovimiento)
    setGuardado(true)
    setTimeout(() => {
      setGuardado(false)
      setDialogOpen(false)
      setCantidad("")
      setItemSeleccionado(null)
    }, 800)
  }

  const openDialog = (item: InventarioItem, tipo: "entrada" | "uso") => {
    setItemSeleccionado(item)
    setTipoMovimiento(tipo)
    setCantidad("")
    setDialogOpen(true)
  }

  const resetNuevoItemForm = () => {
    setNuevoTipo("medicina")
    setNuevoNombre("")
    setNuevaCantidad("")
    setNuevaUnidad("")
    setNuevoMinimo("")
    setNuevoProveedor("")
    setNuevaFechaVencimiento("")
  }

  const handleCrearItem = async () => {
    if (!nuevoNombre.trim() || !nuevaCantidad || !nuevaUnidad.trim() || !nuevoMinimo) return

    setGuardandoNuevo(true)
    try {
      await agregarInventarioItem({
        tipo: nuevoTipo,
        nombre: nuevoNombre.trim(),
        cantidad: Number(nuevaCantidad),
        unidad: nuevaUnidad.trim(),
        minimo: Number(nuevoMinimo),
        proveedor: nuevoProveedor.trim() || undefined,
        fechaVencimiento: nuevaFechaVencimiento || undefined,
      })
      setShowNuevoItem(false)
      resetNuevoItemForm()
    } catch (err) {
      console.error("Error creando item:", err)
    } finally {
      setGuardandoNuevo(false)
    }
  }

  const renderItem = (item: InventarioItem) => {
    const esBajo = item.cantidad <= item.minimo
    const diasParaVencer = item.fechaVencimiento
      ? Math.ceil((new Date(item.fechaVencimiento).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null
    const proximoAVencer = diasParaVencer !== null && diasParaVencer <= 60 && diasParaVencer > 0
    const vencido = diasParaVencer !== null && diasParaVencer <= 0

    return (
      <Card key={item.id} className={cn(esBajo && "border-destructive/50", vencido && "border-destructive")}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-foreground">{item.nombre}</h3>
                {esBajo && (
                  <Badge variant="destructive" className="text-xs gap-1">
                    <AlertTriangle className="w-3 h-3" />
                    Bajo
                  </Badge>
                )}
                {vencido && (
                  <Badge variant="destructive" className="text-xs">
                    Vencido
                  </Badge>
                )}
                {proximoAVencer && !vencido && (
                  <Badge variant="secondary" className="text-xs">
                    Vence en {diasParaVencer}d
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {item.proveedor && `${item.proveedor} • `}
                Min. {item.minimo} {item.unidad}
              </p>
            </div>
            <div className="text-right">
              <p className={cn("text-2xl font-bold", esBajo ? "text-destructive" : "text-foreground")}>
                {item.cantidad}
              </p>
              <p className="text-xs text-muted-foreground">{item.unidad}</p>
            </div>
          </div>

          {esDueno() && (
            <div className="flex gap-2 mt-3 pt-3 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 gap-1 bg-transparent"
                onClick={() => openDialog(item, "entrada")}
              >
                <Plus className="w-3 h-3" />
                Entrada
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 gap-1 bg-transparent"
                onClick={() => openDialog(item, "uso")}
              >
                <Minus className="w-3 h-3" />
                Uso
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  const renderResumen = (items: InventarioItem[], tipo: "medicina" | "alimento") => {
    const bajos = items.filter((i) => i.cantidad <= i.minimo).length
    const total = items.length

    return (
      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
        <span>{total} productos</span>
        {bajos > 0 && (
          <span className="text-destructive font-medium flex items-center gap-1">
            <AlertTriangle className="w-3 h-3" />
            {bajos} con stock bajo
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-20">
      <Tabs defaultValue="medicinas" className="w-full">
        <TabsList className="w-full grid grid-cols-2">
          <TabsTrigger value="medicinas" className="gap-2">
            <Pill className="w-4 h-4" />
            Medicinas
          </TabsTrigger>
          <TabsTrigger value="alimentos" className="gap-2">
            <Package className="w-4 h-4" />
            Alimentos
          </TabsTrigger>
        </TabsList>

        <TabsContent value="medicinas" className="mt-4 space-y-3">
          {renderResumen(medicinas, "medicina")}
          {medicinas.map(renderItem)}
          {medicinas.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Pill className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
              <p>No hay medicinas registradas</p>
              {esDueno() && (
                <Button variant="link" onClick={() => { setNuevoTipo("medicina"); setShowNuevoItem(true) }}>
                  Agregar medicina
                </Button>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="alimentos" className="mt-4 space-y-3">
          {renderResumen(alimentos, "alimento")}
          {alimentos.map(renderItem)}
          {alimentos.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="w-10 h-10 mx-auto text-muted-foreground/50 mb-2" />
              <p>No hay alimentos registrados</p>
              {esDueno() && (
                <Button variant="link" onClick={() => { setNuevoTipo("alimento"); setShowNuevoItem(true) }}>
                  Agregar alimento
                </Button>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialog para movimientos */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {tipoMovimiento === "entrada" ? "Registrar entrada" : "Registrar uso"}
            </DialogTitle>
          </DialogHeader>
          {itemSeleccionado && (
            <div className="space-y-4">
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium text-foreground">{itemSeleccionado.nombre}</p>
                <p className="text-sm text-muted-foreground">
                  Stock actual: {itemSeleccionado.cantidad} {itemSeleccionado.unidad}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cantidad">Cantidad ({itemSeleccionado.unidad})</Label>
                <Input
                  id="cantidad"
                  type="number"
                  placeholder="Ej: 10"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                  className="h-12 text-lg"
                />
              </div>

              <Button
                onClick={handleMovimiento}
                disabled={!cantidad || guardado}
                className="w-full h-12"
              >
                {guardado ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Guardado
                  </>
                ) : tipoMovimiento === "entrada" ? (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Agregar {cantidad && `${cantidad} ${itemSeleccionado.unidad}`}
                  </>
                ) : (
                  <>
                    <Minus className="w-4 h-4 mr-2" />
                    Descontar {cantidad && `${cantidad} ${itemSeleccionado.unidad}`}
                  </>
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog para nuevo item */}
      <Dialog open={showNuevoItem} onOpenChange={setShowNuevoItem}>
        <DialogContent className="max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Agregar al inventario</DialogTitle>
            <DialogDescription>
              Registra un nuevo producto en el inventario
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="tipo-item">Tipo *</Label>
              <Select value={nuevoTipo} onValueChange={(v) => setNuevoTipo(v as "medicina" | "alimento")}>
                <SelectTrigger id="tipo-item">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="medicina">Medicina</SelectItem>
                  <SelectItem value="alimento">Alimento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="nombre-item">Nombre *</Label>
              <Input
                id="nombre-item"
                placeholder="Ej: Ivermectina, Concentrado Lechero"
                value={nuevoNombre}
                onChange={(e) => setNuevoNombre(e.target.value)}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="cantidad-item">Cantidad *</Label>
                <Input
                  id="cantidad-item"
                  type="number"
                  placeholder="10"
                  value={nuevaCantidad}
                  onChange={(e) => setNuevaCantidad(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unidad-item">Unidad *</Label>
                <Input
                  id="unidad-item"
                  placeholder="frascos, bultos, kg"
                  value={nuevaUnidad}
                  onChange={(e) => setNuevaUnidad(e.target.value)}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="minimo-item">Stock minimo *</Label>
              <Input
                id="minimo-item"
                type="number"
                placeholder="5"
                value={nuevoMinimo}
                onChange={(e) => setNuevoMinimo(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Alerta cuando el stock baje de este nivel
              </p>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="proveedor-item">Proveedor</Label>
              <Input
                id="proveedor-item"
                placeholder="Nombre del proveedor"
                value={nuevoProveedor}
                onChange={(e) => setNuevoProveedor(e.target.value)}
              />
            </div>
            
            {nuevoTipo === "medicina" && (
              <div className="space-y-2">
                <Label htmlFor="vencimiento-item">Fecha de vencimiento</Label>
                <Input
                  id="vencimiento-item"
                  type="date"
                  value={nuevaFechaVencimiento}
                  onChange={(e) => setNuevaFechaVencimiento(e.target.value)}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNuevoItem(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={handleCrearItem} 
              disabled={
                !nuevoNombre.trim() || 
                !nuevaCantidad || 
                !nuevaUnidad.trim() || 
                !nuevoMinimo || 
                guardandoNuevo
              }
            >
              {guardandoNuevo ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Agregar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Boton agregar nuevo */}
      {esDueno() && (
        <div className="fixed bottom-20 right-4">
          <Button 
            size="lg" 
            className="rounded-full w-14 h-14 shadow-lg"
            onClick={() => setShowNuevoItem(true)}
          >
            <Plus className="w-6 h-6" />
          </Button>
        </div>
      )}
    </div>
  )
}
