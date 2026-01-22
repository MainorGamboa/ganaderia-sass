"use client"

import { useApp } from "@/lib/store"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Baby, Syringe, AlertTriangle, Milk, ChevronRight } from "lucide-react"

export function HomeView() {
  const { animales, alertas, produccion, inventario, setVista } = useApp()

  // Calculos para tarjetas
  const animalesPreñadas = animales.filter((a) => a.estadoActual === "prenada")
  const proximosPartos7 = animalesPreñadas.filter((a) => a.notas?.includes("7 días")).length
  const proximosPartos15 = animalesPreñadas.filter((a) => a.notas?.includes("15 días")).length
  const proximosPartosTotal = animalesPreñadas.length

  const animalesConAlerta = animales.filter((a) => a.estadoActual === "alerta")
  const alertasNoLeidas = alertas.filter((a) => !a.leida)
  const alertasCriticas = alertasNoLeidas.filter((a) => a.prioridad === "alta")

  const inventarioBajo = inventario.filter((i) => i.cantidad <= i.minimo)

  const produccionHoy = produccion[0]
  const produccionAyer = produccion[1]
  const diferenciaProduccion = produccionHoy && produccionAyer ? produccionHoy.totalLitros - produccionAyer.totalLitros : 0

  const animalesLactando = animales.filter((a) => a.estadoActual === "lactando")

  return (
    <div className="space-y-4 pb-20">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-foreground">Hoy en tu finca</h2>
        <p className="text-sm text-muted-foreground">¿Que tienes que atender?</p>
      </div>

      {/* Tarjeta Proximos Partos */}
      <Card
        className="cursor-pointer hover:bg-muted/50 transition-colors border-l-4 border-l-primary"
        onClick={() => setVista("animales")}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Baby className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Proximos partos</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {proximosPartosTotal > 0
                    ? `${proximosPartosTotal} vaca${proximosPartosTotal > 1 ? "s" : ""} preñada${proximosPartosTotal > 1 ? "s" : ""}`
                    : "Sin partos proximos"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {proximosPartos7 > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {proximosPartos7} en 7d
                </Badge>
              )}
              {proximosPartos15 > 0 && (
                <Badge variant="secondary" className="text-xs">
                  {proximosPartos15} en 15d
                </Badge>
              )}
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tarjeta Alertas Criticas */}
      <Card
        className={`cursor-pointer hover:bg-muted/50 transition-colors border-l-4 ${
          alertasCriticas.length > 0 ? "border-l-destructive" : "border-l-accent"
        }`}
        onClick={() => setVista("animales")}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                  alertasCriticas.length > 0 ? "bg-destructive/10" : "bg-accent/20"
                }`}
              >
                <AlertTriangle
                  className={`w-5 h-5 ${alertasCriticas.length > 0 ? "text-destructive" : "text-accent-foreground"}`}
                />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Alertas</h3>
                <div className="text-sm text-muted-foreground mt-0.5 space-y-0.5">
                  {animalesConAlerta.length > 0 && (
                    <p>{animalesConAlerta.length} animal(es) con alerta</p>
                  )}
                  {inventarioBajo.length > 0 && <p>{inventarioBajo.length} productos con stock bajo</p>}
                  {animalesConAlerta.length === 0 && inventarioBajo.length === 0 && <p>Todo en orden</p>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {alertasCriticas.length > 0 && (
                <Badge variant="destructive" className="text-xs">
                  {alertasCriticas.length} criticas
                </Badge>
              )}
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tarjeta Vacunas/Sanitario */}
      <Card
        className="cursor-pointer hover:bg-muted/50 transition-colors border-l-4 border-l-chart-3"
        onClick={() => setVista("animales")}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-chart-3/10 flex items-center justify-center flex-shrink-0">
                <Syringe className="w-5 h-5 text-chart-3" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Sanidad</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {animales.length} animales activos
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                Ver historial
              </Badge>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tarjeta Produccion de Leche */}
      <Card
        className="cursor-pointer hover:bg-muted/50 transition-colors border-l-4 border-l-chart-2"
        onClick={() => setVista("reportes")}
      >
        <CardContent className="p-4">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-chart-2/10 flex items-center justify-center flex-shrink-0">
                <Milk className="w-5 h-5 text-chart-2" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Produccion de leche</h3>
                <p className="text-sm text-muted-foreground mt-0.5">
                  {produccionHoy ? `${produccionHoy.totalLitros} litros hoy` : "Sin registro hoy"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {produccionHoy && (
                <Badge
                  variant={diferenciaProduccion >= 0 ? "secondary" : "destructive"}
                  className="text-xs"
                >
                  {diferenciaProduccion >= 0 ? "+" : ""}
                  {diferenciaProduccion}L vs ayer
                </Badge>
              )}
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </div>
          {animalesLactando.length > 0 && (
            <div className="mt-3 pt-3 border-t border-border">
              <p className="text-xs text-muted-foreground">
                {animalesLactando.length} vaca{animalesLactando.length > 1 ? "s" : ""} en ordeño
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resumen rapido */}
      <div className="grid grid-cols-3 gap-3 mt-6">
        <Card className="text-center">
          <CardContent className="p-3">
            <p className="text-2xl font-bold text-primary">{animales.filter((a) => a.activo).length}</p>
            <p className="text-xs text-muted-foreground">Animales</p>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="p-3">
            <p className="text-2xl font-bold text-chart-2">{animalesLactando.length}</p>
            <p className="text-xs text-muted-foreground">Lactando</p>
          </CardContent>
        </Card>
        <Card className="text-center">
          <CardContent className="p-3">
            <p className="text-2xl font-bold text-chart-4">
              {animales.filter((a) => a.estadoActual === "engorde").length}
            </p>
            <p className="text-xs text-muted-foreground">Engorde</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
