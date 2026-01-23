"use client"

import { useApp } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Plus, Calendar, Syringe, Baby, Scale, Milk, DollarSign, Skull, ShoppingCart, Heart, Droplets, SunMedium } from "lucide-react"
import { SuplementacionSection } from "@/components/suplementacion-section"
import type { EstadoAnimal, TipoEvento } from "@/lib/types"

const estadoConfig: Record<EstadoAnimal, { label: string; variant: "default" | "destructive" | "secondary" | "outline" }> = {
  lactando: { label: "Lactando", variant: "default" },
  prenada: { label: "Preñada", variant: "secondary" },
  seca: { label: "Seca", variant: "outline" },
  engorde: { label: "Engorde", variant: "secondary" },
  cria: { label: "Cria", variant: "outline" },
  alerta: { label: "Alerta", variant: "destructive" },
}

const eventoConfig: Record<TipoEvento, { label: string; icon: typeof Calendar; color: string }> = {
  parto: { label: "Parto", icon: Baby, color: "text-primary" },
  celo: { label: "Celo", icon: Heart, color: "text-pink-500" },
  servicio: { label: "Servicio", icon: Heart, color: "text-rose-500" },
  destete: { label: "Destete", icon: Baby, color: "text-amber-500" },
  secado: { label: "Secado", icon: SunMedium, color: "text-orange-500" },
  confirmacion_prenez: { label: "Confirmacion preñez", icon: Baby, color: "text-green-500" },
  vacuna: { label: "Vacuna", icon: Syringe, color: "text-blue-500" },
  desparasitacion: { label: "Desparasitacion", icon: Droplets, color: "text-cyan-500" },
  tratamiento: { label: "Tratamiento", icon: Syringe, color: "text-red-500" },
  pesaje: { label: "Pesaje", icon: Scale, color: "text-slate-500" },
  produccion_leche: { label: "Produccion leche", icon: Milk, color: "text-sky-500" },
  venta: { label: "Venta", icon: DollarSign, color: "text-green-600" },
  muerte: { label: "Muerte", icon: Skull, color: "text-gray-500" },
  compra: { label: "Compra", icon: ShoppingCart, color: "text-emerald-500" },
}

export function PerfilAnimalView() {
  const { animalSeleccionado, eventos, inventario, fincaActual, esDueno, setVista } = useApp()

  if (!animalSeleccionado) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Selecciona un animal</p>
      </div>
    )
  }

  const eventosAnimal = eventos
    .filter((e) => e.animalId === animalSeleccionado.id)
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())

  const config = estadoConfig[animalSeleccionado.estadoActual]

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" })
  }

  const calcularEdad = (fechaNacimiento?: string) => {
    if (!fechaNacimiento) return null
    const nacimiento = new Date(fechaNacimiento)
    const hoy = new Date()
    const años = Math.floor((hoy.getTime() - nacimiento.getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    const meses = Math.floor(((hoy.getTime() - nacimiento.getTime()) % (365.25 * 24 * 60 * 60 * 1000)) / (30.44 * 24 * 60 * 60 * 1000))
    if (años > 0) return `${años} año${años > 1 ? "s" : ""}${meses > 0 ? `, ${meses} mes${meses > 1 ? "es" : ""}` : ""}`
    return `${meses} mes${meses > 1 ? "es" : ""}`
  }

  return (
    <div className="space-y-4 pb-24">
      {/* Datos basicos */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-start gap-4">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-bold text-muted-foreground">{animalSeleccionado.arete}</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-foreground">
                  {animalSeleccionado.nombre || `Animal ${animalSeleccionado.arete}`}
                </h2>
                <Badge variant={config.variant}>{config.label}</Badge>
              </div>
              <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Tipo:</span>{" "}
                  {animalSeleccionado.tipo === "leche" ? "Leche" : animalSeleccionado.tipo === "engorde" ? "Engorde" : "Mixto"}
                </p>
                {animalSeleccionado.raza && (
                  <p>
                    <span className="font-medium text-foreground">Raza:</span> {animalSeleccionado.raza}
                  </p>
                )}
                {animalSeleccionado.peso && (
                  <p>
                    <span className="font-medium text-foreground">Peso:</span> {animalSeleccionado.peso} kg
                  </p>
                )}
                {animalSeleccionado.fechaNacimiento && (
                  <p>
                    <span className="font-medium text-foreground">Edad:</span>{" "}
                    {calcularEdad(animalSeleccionado.fechaNacimiento)}
                  </p>
                )}
              </div>
            </div>
          </div>
          {animalSeleccionado.notas && (
            <div className="mt-4 p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">{animalSeleccionado.notas}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Boton registrar evento */}
      <Button
        onClick={() => setVista("registrar-evento")}
        className="w-full h-14 text-base font-semibold gap-2"
        size="lg"
      >
        <Plus className="w-5 h-5" />
        Registrar evento
      </Button>

      {/* Historial de eventos */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Ultimos eventos</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {eventosAnimal.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground text-sm">
              Sin eventos registrados
            </div>
          ) : (
            <div className="divide-y divide-border">
              {eventosAnimal.slice(0, 10).map((evento) => {
                const evtConfig = eventoConfig[evento.tipo]
                const Icon = evtConfig.icon
                return (
                  <div key={evento.id} className="px-4 py-3 flex items-start gap-3">
                    <div className={`mt-0.5 ${evtConfig.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-sm text-foreground">{evtConfig.label}</p>
                        <span className="text-xs text-muted-foreground flex-shrink-0">
                          {formatDate(evento.fecha)}
                        </span>
                      </div>
                      {evento.nota && (
                        <p className="text-xs text-muted-foreground mt-0.5">{evento.nota}</p>
                      )}
                      {evento.datos && (
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {evento.datos.peso && <span>Peso: {evento.datos.peso} kg</span>}
                          {evento.datos.litros && <span>Litros: {evento.datos.litros}</span>}
                          {evento.datos.medicamento && <span>{evento.datos.medicamento}</span>}
                          {evento.datos.dosis && <span> - {evento.datos.dosis}</span>}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {animalSeleccionado.tipo === "engorde" && fincaActual && (
        <SuplementacionSection
          fincaId={fincaActual.id}
          animalId={animalSeleccionado.id}
          pesoPromedio={animalSeleccionado.peso}
          animalesCount={1}
          inventario={inventario.map((item) => ({
            id: item.id,
            finca_id: fincaActual.id,
            tipo: item.tipo as "medicina" | "alimento",
            nombre: item.nombre,
            cantidad: item.cantidad,
            unidad: item.unidad,
            minimo: item.minimo,
            costo_unitario: null,
            moneda: "CRC",
            fecha_vencimiento: item.fechaVencimiento || null,
            proveedor: item.proveedor || null,
            created_at: new Date().toISOString(),
          }))}
          esDueno={esDueno()}
        />
      )}
    </div>
  )
}
