"use client"

import { useApp } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ChevronRight, Scale, Target, Beef, Plus, Calendar } from "lucide-react"
import { getAnimalesLote, getPesoPromedioLote } from "@/lib/mock-data"

export function DetalleLoteView() {
  const { loteSeleccionado, seleccionarAnimal, eventos } = useApp()

  if (!loteSeleccionado) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Selecciona un lote</p>
      </div>
    )
  }

  const animalesLote = getAnimalesLote(loteSeleccionado.id)
  const pesoPromedio = getPesoPromedioLote(loteSeleccionado.id)

  // Obtener ultimos pesajes del lote
  const pesajesLote = eventos
    .filter((e) => e.loteId === loteSeleccionado.id && e.tipo === "pesaje")
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .slice(0, 5)

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("es", { day: "numeric", month: "short" })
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
              <p className="text-2xl font-bold text-primary">{pesoPromedio}</p>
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
      <Button className="w-full h-12 gap-2" size="lg">
        <Scale className="w-4 h-4" />
        Registrar pesaje del lote
      </Button>

      {/* Animales en el lote */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Animales en el lote</CardTitle>
            <Button variant="ghost" size="sm" className="h-8 gap-1">
              <Plus className="w-3 h-3" />
              Agregar
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {animalesLote.map((animal) => (
              <button
                key={animal.id}
                onClick={() => seleccionarAnimal(animal)}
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
                      {animal.raza} {animal.peso && `• ${animal.peso} kg`}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Historial de pesajes */}
      {pesajesLote.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Ultimos pesajes</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {pesajesLote.map((pesaje) => (
                <div key={pesaje.id} className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm text-foreground">{formatDate(pesaje.fecha)}</span>
                  </div>
                  {pesaje.datos?.peso && (
                    <span className="font-medium text-foreground">{pesaje.datos.peso} kg</span>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
