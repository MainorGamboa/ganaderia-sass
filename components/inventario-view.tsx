"use client"

import { useState } from "react"
import { useApp } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, Minus, Package, Pill, AlertTriangle, Check } from "lucide-react"
import type { InventarioItem } from "@/lib/types"
import { cn } from "@/lib/utils"

export function InventarioView() {
  const { inventario, actualizarInventario, esDueno } = useApp()
  const [itemSeleccionado, setItemSeleccionado] = useState<InventarioItem | null>(null)
  const [cantidad, setCantidad] = useState("")
  const [tipoMovimiento, setTipoMovimiento] = useState<"entrada" | "uso">("uso")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [guardado, setGuardado] = useState(false)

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
              No hay medicinas registradas
            </div>
          )}
        </TabsContent>

        <TabsContent value="alimentos" className="mt-4 space-y-3">
          {renderResumen(alimentos, "alimento")}
          {alimentos.map(renderItem)}
          {alimentos.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No hay alimentos registrados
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

      {/* Boton agregar nuevo */}
      {esDueno() && (
        <div className="fixed bottom-20 right-4">
          <Button size="lg" className="rounded-full w-14 h-14 shadow-lg">
            <Plus className="w-6 h-6" />
          </Button>
        </div>
      )}
    </div>
  )
}
