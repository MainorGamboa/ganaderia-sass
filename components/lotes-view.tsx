"use client"

import { useState } from "react"
import { useApp } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ChevronRight, Plus, Scale, Target, Calculator, Beef, X } from "lucide-react"
import { getAnimalesLote, getPesoPromedioLote } from "@/lib/mock-data"
import { cn } from "@/lib/utils"

export function LotesView() {
  const { lotes, seleccionarLote } = useApp()
  const [showCalculadora, setShowCalculadora] = useState(false)
  const [pesoActual, setPesoActual] = useState("")
  const [pesoObjetivo, setPesoObjetivo] = useState("")

  const lotesActivos = lotes.filter((l) => l.activo)

  // Calculadora simple de racion
  const calcularRacion = () => {
    const actual = Number(pesoActual)
    const objetivo = Number(pesoObjetivo)
    if (!actual || !objetivo || objetivo <= actual) return null

    const diferencia = objetivo - actual
    // Estimacion simple: 1.5% del peso corporal en materia seca/dia
    // Ganancia promedio de 1kg/dia con buena alimentacion
    const diasEstimados = Math.round(diferencia / 1)
    const racionDiaria = Math.round(actual * 0.025 * 10) / 10 // 2.5% del peso en kg
    const concentrado = Math.round(actual * 0.01 * 10) / 10 // 1% del peso

    return {
      diasEstimados,
      racionDiaria,
      concentrado,
    }
  }

  const resultado = calcularRacion()

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-foreground">Lotes de engorde</h2>
          <p className="text-sm text-muted-foreground">{lotesActivos.length} lotes activos</p>
        </div>
        <Button size="sm" className="gap-1">
          <Plus className="w-4 h-4" />
          Nuevo lote
        </Button>
      </div>

      {/* Calculadora de racion */}
      <Card className={cn("transition-all", showCalculadora && "border-primary")}>
        <CardHeader className="pb-2">
          <button
            onClick={() => setShowCalculadora(!showCalculadora)}
            className="flex items-center justify-between w-full"
          >
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Calculator className="w-4 h-4 text-primary" />
              Calculadora de racion
            </CardTitle>
            {showCalculadora ? (
              <X className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            )}
          </button>
        </CardHeader>
        {showCalculadora && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="peso-actual" className="text-xs">
                  Peso actual (kg)
                </Label>
                <Input
                  id="peso-actual"
                  type="number"
                  placeholder="350"
                  value={pesoActual}
                  onChange={(e) => setPesoActual(e.target.value)}
                  className="h-10"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="peso-objetivo" className="text-xs">
                  Peso objetivo (kg)
                </Label>
                <Input
                  id="peso-objetivo"
                  type="number"
                  placeholder="500"
                  value={pesoObjetivo}
                  onChange={(e) => setPesoObjetivo(e.target.value)}
                  className="h-10"
                />
              </div>
            </div>

            {resultado && (
              <div className="p-3 bg-primary/5 rounded-lg space-y-2">
                <p className="text-sm font-medium text-foreground">Estimacion:</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div>
                    <p className="text-lg font-bold text-primary">{resultado.diasEstimados}</p>
                    <p className="text-xs text-muted-foreground">dias aprox.</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-chart-2">{resultado.racionDiaria}</p>
                    <p className="text-xs text-muted-foreground">kg forraje/dia</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-chart-4">{resultado.concentrado}</p>
                    <p className="text-xs text-muted-foreground">kg concentrado</p>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Estimacion basica. Consulta con un experto para planes detallados.
                </p>
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Lista de lotes */}
      <div className="space-y-3">
        {lotesActivos.map((lote) => {
          const animalesLote = getAnimalesLote(lote.id)
          const pesoPromedio = getPesoPromedioLote(lote.id)
          const progreso = lote.pesoObjetivo ? Math.min(100, Math.round((pesoPromedio / lote.pesoObjetivo) * 100)) : 0

          return (
            <Card
              key={lote.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => seleccionarLote(lote)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-foreground">{lote.nombre}</h3>
                      <Badge variant="secondary" className="text-xs">
                        Activo
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Inicio: {new Date(lote.fechaInicio).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                </div>

                <div className="grid grid-cols-3 gap-3 mt-4">
                  <div className="flex items-center gap-2">
                    <Beef className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-lg font-bold text-foreground">{animalesLote.length}</p>
                      <p className="text-xs text-muted-foreground">animales</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-lg font-bold text-foreground">{pesoPromedio || "-"}</p>
                      <p className="text-xs text-muted-foreground">kg prom.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-lg font-bold text-foreground">{lote.pesoObjetivo || "-"}</p>
                      <p className="text-xs text-muted-foreground">kg objetivo</p>
                    </div>
                  </div>
                </div>

                {lote.pesoObjetivo && pesoPromedio > 0 && (
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                      <span>Progreso</span>
                      <span>{progreso}%</span>
                    </div>
                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${progreso}%` }}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {lotesActivos.length === 0 && (
        <div className="text-center py-12">
          <Beef className="w-12 h-12 mx-auto text-muted-foreground/50" />
          <p className="text-muted-foreground mt-4">No hay lotes de engorde activos</p>
          <Button variant="link">Crear primer lote</Button>
        </div>
      )}
    </div>
  )
}
