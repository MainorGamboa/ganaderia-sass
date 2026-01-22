"use client"

import { useState } from "react"
import { useApp } from "@/lib/store"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Check, Baby, Heart, Syringe, Scale, Milk, DollarSign, Skull, ShoppingCart, Droplets, SunMedium } from "lucide-react"
import type { TipoEvento } from "@/lib/types"
import { cn } from "@/lib/utils"

const categorias = [
  {
    titulo: "Reproductivos",
    eventos: [
      { tipo: "parto" as TipoEvento, label: "Parto", icon: Baby },
      { tipo: "celo" as TipoEvento, label: "Celo", icon: Heart },
      { tipo: "servicio" as TipoEvento, label: "Servicio", icon: Heart },
      { tipo: "destete" as TipoEvento, label: "Destete", icon: Baby },
      { tipo: "secado" as TipoEvento, label: "Secado", icon: SunMedium },
      { tipo: "confirmacion_prenez" as TipoEvento, label: "Confirmacion preñez", icon: Baby },
    ],
  },
  {
    titulo: "Sanitarios",
    eventos: [
      { tipo: "vacuna" as TipoEvento, label: "Vacuna", icon: Syringe },
      { tipo: "desparasitacion" as TipoEvento, label: "Desparasitacion", icon: Droplets },
      { tipo: "tratamiento" as TipoEvento, label: "Tratamiento", icon: Syringe },
    ],
  },
  {
    titulo: "Productivos",
    eventos: [
      { tipo: "pesaje" as TipoEvento, label: "Pesaje", icon: Scale },
      { tipo: "produccion_leche" as TipoEvento, label: "Produccion leche", icon: Milk },
    ],
  },
  {
    titulo: "Finales",
    eventos: [
      { tipo: "venta" as TipoEvento, label: "Venta", icon: DollarSign },
      { tipo: "muerte" as TipoEvento, label: "Muerte", icon: Skull },
      { tipo: "compra" as TipoEvento, label: "Compra", icon: ShoppingCart },
    ],
  },
]

export function RegistrarEventoView() {
  const { animalSeleccionado, agregarEvento, setVista, agregarProduccion } = useApp()
  const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoEvento | null>(null)
  const [fecha, setFecha] = useState(new Date().toISOString().split("T")[0])
  const [nota, setNota] = useState("")
  const [peso, setPeso] = useState("")
  const [litros, setLitros] = useState("")
  const [medicamento, setMedicamento] = useState("")
  const [dosis, setDosis] = useState("")
  const [guardando, setGuardando] = useState(false)

  const handleGuardar = () => {
    if (!tipoSeleccionado || !animalSeleccionado) return

    setGuardando(true)

    const datos: Record<string, unknown> = {}
    if (peso) datos.peso = Number(peso)
    if (litros) datos.litros = Number(litros)
    if (medicamento) datos.medicamento = medicamento
    if (dosis) datos.dosis = dosis

    agregarEvento({
      animalId: animalSeleccionado.id,
      tipo: tipoSeleccionado,
      fecha,
      nota: nota || undefined,
      datos: Object.keys(datos).length > 0 ? datos : undefined,
    })

    // Si es produccion de leche, actualizar totales
    if (tipoSeleccionado === "produccion_leche" && litros) {
      agregarProduccion(Number(litros), 1)
    }

    setTimeout(() => {
      setGuardando(false)
      setVista("perfil-animal")
    }, 500)
  }

  const necesitaDatosExtra = tipoSeleccionado && ["pesaje", "produccion_leche", "vacuna", "desparasitacion", "tratamiento"].includes(tipoSeleccionado)

  return (
    <div className="space-y-4 pb-24">
      {/* Animal info */}
      {animalSeleccionado && (
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <span className="font-bold text-muted-foreground">{animalSeleccionado.arete}</span>
              </div>
              <div>
                <p className="font-medium text-foreground">
                  {animalSeleccionado.nombre || `Animal ${animalSeleccionado.arete}`}
                </p>
                <p className="text-xs text-muted-foreground">{animalSeleccionado.raza}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selector de tipo de evento */}
      <div className="space-y-4">
        <Label className="text-base font-semibold">Tipo de evento</Label>
        {categorias.map((categoria) => (
          <div key={categoria.titulo} className="space-y-2">
            <p className="text-sm text-muted-foreground font-medium">{categoria.titulo}</p>
            <div className="grid grid-cols-2 gap-2">
              {categoria.eventos.map((evento) => {
                const Icon = evento.icon
                const isSelected = tipoSeleccionado === evento.tipo
                return (
                  <button
                    key={evento.tipo}
                    onClick={() => setTipoSeleccionado(evento.tipo)}
                    className={cn(
                      "flex items-center gap-2 p-3 rounded-lg border text-left transition-all",
                      isSelected
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border bg-card hover:bg-muted/50 text-foreground"
                    )}
                  >
                    <Icon className={cn("w-4 h-4", isSelected && "text-primary")} />
                    <span className="text-sm font-medium">{evento.label}</span>
                    {isSelected && <Check className="w-4 h-4 ml-auto" />}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Fecha */}
      <div className="space-y-2">
        <Label htmlFor="fecha">Fecha</Label>
        <Input
          id="fecha"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="h-12"
        />
      </div>

      {/* Campos extra segun tipo */}
      {tipoSeleccionado === "pesaje" && (
        <div className="space-y-2">
          <Label htmlFor="peso">Peso (kg)</Label>
          <Input
            id="peso"
            type="number"
            placeholder="Ej: 450"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            className="h-12"
          />
        </div>
      )}

      {tipoSeleccionado === "produccion_leche" && (
        <div className="space-y-2">
          <Label htmlFor="litros">Litros</Label>
          <Input
            id="litros"
            type="number"
            placeholder="Ej: 18"
            value={litros}
            onChange={(e) => setLitros(e.target.value)}
            className="h-12"
          />
        </div>
      )}

      {(tipoSeleccionado === "vacuna" || tipoSeleccionado === "desparasitacion" || tipoSeleccionado === "tratamiento") && (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="medicamento">Medicamento</Label>
            <Input
              id="medicamento"
              placeholder="Ej: Ivermectina"
              value={medicamento}
              onChange={(e) => setMedicamento(e.target.value)}
              className="h-12"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dosis">Dosis</Label>
            <Input
              id="dosis"
              placeholder="Ej: 10ml"
              value={dosis}
              onChange={(e) => setDosis(e.target.value)}
              className="h-12"
            />
          </div>
        </div>
      )}

      {/* Nota opcional */}
      <div className="space-y-2">
        <Label htmlFor="nota">Nota (opcional)</Label>
        <Textarea
          id="nota"
          placeholder="Observaciones adicionales..."
          value={nota}
          onChange={(e) => setNota(e.target.value)}
          className="min-h-[80px] resize-none"
        />
      </div>

      {/* Boton guardar */}
      <div className="fixed bottom-20 left-0 right-0 p-4 bg-background border-t border-border">
        <div className="max-w-lg mx-auto">
          <Button
            onClick={handleGuardar}
            disabled={!tipoSeleccionado || guardando}
            className="w-full h-14 text-base font-semibold"
            size="lg"
          >
            {guardando ? (
              <>
                <Check className="w-5 h-5 mr-2" />
                Guardado
              </>
            ) : (
              "Guardar evento"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
