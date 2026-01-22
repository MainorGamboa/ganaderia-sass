"use client"

import { useApp } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Baby, Syringe, Milk, Scale, TrendingUp, TrendingDown, Minus, AlertCircle } from "lucide-react"

export function ReportesView() {
  const { animales, eventos, produccion, inventario, esDueno } = useApp()

  if (!esDueno()) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground/50" />
        <p className="text-muted-foreground mt-4">Solo el dueño puede ver los reportes</p>
      </div>
    )
  }

  // Calculos
  const animalesPreñadas = animales.filter((a) => a.estadoActual === "prenada")
  const proximosPartos7d = animalesPreñadas.filter((a) => a.notas?.includes("7 días"))
  const proximosPartos15d = animalesPreñadas.filter((a) => a.notas?.includes("15 días"))

  // Historial sanitario (ultimas vacunas/tratamientos)
  const eventosSanitarios = eventos
    .filter((e) => ["vacuna", "desparasitacion", "tratamiento"].includes(e.tipo))
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    .slice(0, 5)

  // Produccion de leche
  const produccionSemana = produccion.slice(0, 7)
  const totalSemana = produccionSemana.reduce((sum, p) => sum + p.totalLitros, 0)
  const promedioSemana = produccionSemana.length > 0 ? Math.round(totalSemana / produccionSemana.length) : 0
  const tendencia =
    produccionSemana.length >= 2
      ? produccionSemana[0].totalLitros - produccionSemana[produccionSemana.length - 1].totalLitros
      : 0

  // Estado de engorde
  const animalesEngorde = animales.filter((a) => a.estadoActual === "engorde")
  const pesoPromedioEngorde =
    animalesEngorde.length > 0
      ? Math.round(animalesEngorde.reduce((sum, a) => sum + (a.peso || 0), 0) / animalesEngorde.length)
      : 0

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("es", { day: "numeric", month: "short" })
  }

  return (
    <div className="space-y-4 pb-20">
      <div>
        <h2 className="text-xl font-bold text-foreground">Reportes</h2>
        <p className="text-sm text-muted-foreground">Resumen de tu finca</p>
      </div>

      {/* Proximos Partos */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Baby className="w-4 h-4 text-primary" />
            Proximos partos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {animalesPreñadas.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay vacas preñadas registradas</p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Proximos 7 dias</span>
                    <Badge variant={proximosPartos7d.length > 0 ? "destructive" : "secondary"}>
                      {proximosPartos7d.length}
                    </Badge>
                  </div>
                  {proximosPartos7d.map((a) => (
                    <p key={a.id} className="text-sm font-medium text-foreground mt-1">
                      {a.nombre || a.arete}
                    </p>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Proximos 15 dias</span>
                    <Badge variant="secondary">{proximosPartos15d.length}</Badge>
                  </div>
                  {proximosPartos15d.map((a) => (
                    <p key={a.id} className="text-sm font-medium text-foreground mt-1">
                      {a.nombre || a.arete}
                    </p>
                  ))}
                </div>
              </div>
              <div className="pt-2 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Total preñadas: <span className="font-medium text-foreground">{animalesPreñadas.length}</span>
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Produccion de Leche */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Milk className="w-4 h-4 text-chart-2" />
            Produccion de leche
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center mb-4">
            <div>
              <p className="text-2xl font-bold text-foreground">{produccion[0]?.totalLitros || 0}</p>
              <p className="text-xs text-muted-foreground">Hoy (L)</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-primary">{promedioSemana}</p>
              <p className="text-xs text-muted-foreground">Prom. dia</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-chart-2">{totalSemana}</p>
              <p className="text-xs text-muted-foreground">Semana (L)</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 p-2 bg-muted rounded-lg">
            {tendencia > 0 ? (
              <>
                <TrendingUp className="w-4 h-4 text-green-500" />
                <span className="text-sm text-green-600 font-medium">Subiendo +{tendencia}L</span>
              </>
            ) : tendencia < 0 ? (
              <>
                <TrendingDown className="w-4 h-4 text-red-500" />
                <span className="text-sm text-red-600 font-medium">Bajando {tendencia}L</span>
              </>
            ) : (
              <>
                <Minus className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Estable</span>
              </>
            )}
          </div>

          {/* Mini grafico de barras */}
          <div className="flex items-end justify-between h-16 mt-4 gap-1">
            {produccionSemana
              .slice()
              .reverse()
              .map((p, i) => {
                const maxLitros = Math.max(...produccionSemana.map((x) => x.totalLitros))
                const altura = maxLitros > 0 ? (p.totalLitros / maxLitros) * 100 : 0
                return (
                  <div key={p.id} className="flex-1 flex flex-col items-center gap-1">
                    <div
                      className="w-full bg-primary/20 rounded-t transition-all"
                      style={{ height: `${altura}%`, minHeight: "4px" }}
                    >
                      <div
                        className="w-full h-full bg-primary rounded-t"
                        style={{ opacity: i === produccionSemana.length - 1 ? 1 : 0.6 }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground">
                      {new Date(p.fecha).toLocaleDateString("es", { weekday: "narrow" })}
                    </span>
                  </div>
                )
              })}
          </div>
        </CardContent>
      </Card>

      {/* Historial Sanitario */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Syringe className="w-4 h-4 text-chart-3" />
            Historial sanitario
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {eventosSanitarios.length === 0 ? (
            <p className="text-sm text-muted-foreground p-4">Sin eventos sanitarios recientes</p>
          ) : (
            <div className="divide-y divide-border">
              {eventosSanitarios.map((evento) => {
                const animal = animales.find((a) => a.id === evento.animalId)
                return (
                  <div key={evento.id} className="px-4 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {evento.tipo === "vacuna"
                          ? "Vacuna"
                          : evento.tipo === "desparasitacion"
                            ? "Desparasitacion"
                            : "Tratamiento"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {animal?.nombre || animal?.arete || "Animal"}
                        {evento.datos?.medicamento && ` - ${evento.datos.medicamento}`}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(evento.fecha)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Estado de Engorde */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Scale className="w-4 h-4 text-chart-4" />
            Estado de engorde
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-center">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-2xl font-bold text-foreground">{animalesEngorde.length}</p>
              <p className="text-xs text-muted-foreground">En engorde</p>
            </div>
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-2xl font-bold text-chart-4">{pesoPromedioEngorde}</p>
              <p className="text-xs text-muted-foreground">kg promedio</p>
            </div>
          </div>

          {animalesEngorde.length > 0 && (
            <div className="mt-4 space-y-2">
              {animalesEngorde.slice(0, 3).map((animal) => (
                <div key={animal.id} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{animal.nombre || animal.arete}</span>
                  <span className="font-medium text-foreground">{animal.peso || "-"} kg</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
