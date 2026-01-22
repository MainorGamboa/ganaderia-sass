"use client"

import { useState } from "react"
import { useApp } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Check } from "lucide-react"
import type { TipoAnimal, EstadoAnimal } from "@/lib/types"

export function AgregarAnimalView() {
  const { agregarAnimal, setVista } = useApp()
  const [guardando, setGuardando] = useState(false)

  const [arete, setArete] = useState("")
  const [nombre, setNombre] = useState("")
  const [tipo, setTipo] = useState<TipoAnimal>("leche")
  const [estado, setEstado] = useState<EstadoAnimal>("lactando")
  const [raza, setRaza] = useState("")
  const [peso, setPeso] = useState("")
  const [fechaNacimiento, setFechaNacimiento] = useState("")
  const [notas, setNotas] = useState("")

  const handleGuardar = () => {
    if (!arete) return

    setGuardando(true)

    agregarAnimal({
      arete,
      nombre: nombre || undefined,
      tipo,
      estadoActual: estado,
      fechaAlta: new Date().toISOString().split("T")[0],
      activo: true,
      raza: raza || undefined,
      peso: peso ? Number(peso) : undefined,
      fechaNacimiento: fechaNacimiento || undefined,
      notas: notas || undefined,
    })

    setTimeout(() => {
      setGuardando(false)
      setVista("animales")
    }, 500)
  }

  return (
    <div className="space-y-4 pb-24">
      <div>
        <h2 className="text-xl font-bold text-foreground">Nuevo animal</h2>
        <p className="text-sm text-muted-foreground">Registra un nuevo animal en tu finca</p>
      </div>

      <div className="space-y-4">
        {/* Arete - Obligatorio */}
        <div className="space-y-2">
          <Label htmlFor="arete">
            Numero de arete <span className="text-destructive">*</span>
          </Label>
          <Input
            id="arete"
            placeholder="Ej: 011"
            value={arete}
            onChange={(e) => setArete(e.target.value)}
            className="h-12 text-lg"
          />
        </div>

        {/* Nombre - Opcional */}
        <div className="space-y-2">
          <Label htmlFor="nombre">Nombre (opcional)</Label>
          <Input
            id="nombre"
            placeholder="Ej: Luna"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            className="h-12"
          />
        </div>

        {/* Tipo */}
        <div className="space-y-2">
          <Label>Tipo de animal</Label>
          <Select value={tipo} onValueChange={(v) => setTipo(v as TipoAnimal)}>
            <SelectTrigger className="h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="leche">Leche</SelectItem>
              <SelectItem value="engorde">Engorde</SelectItem>
              <SelectItem value="mixto">Mixto</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Estado */}
        <div className="space-y-2">
          <Label>Estado actual</Label>
          <Select value={estado} onValueChange={(v) => setEstado(v as EstadoAnimal)}>
            <SelectTrigger className="h-12">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lactando">Lactando</SelectItem>
              <SelectItem value="prenada">Preñada</SelectItem>
              <SelectItem value="seca">Seca</SelectItem>
              <SelectItem value="engorde">Engorde</SelectItem>
              <SelectItem value="cria">Cria</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Raza */}
        <div className="space-y-2">
          <Label htmlFor="raza">Raza (opcional)</Label>
          <Input
            id="raza"
            placeholder="Ej: Holstein"
            value={raza}
            onChange={(e) => setRaza(e.target.value)}
            className="h-12"
          />
        </div>

        {/* Peso */}
        <div className="space-y-2">
          <Label htmlFor="peso">Peso actual (kg, opcional)</Label>
          <Input
            id="peso"
            type="number"
            placeholder="Ej: 450"
            value={peso}
            onChange={(e) => setPeso(e.target.value)}
            className="h-12"
          />
        </div>

        {/* Fecha nacimiento */}
        <div className="space-y-2">
          <Label htmlFor="fechaNacimiento">Fecha de nacimiento (opcional)</Label>
          <Input
            id="fechaNacimiento"
            type="date"
            value={fechaNacimiento}
            onChange={(e) => setFechaNacimiento(e.target.value)}
            className="h-12"
          />
        </div>

        {/* Notas */}
        <div className="space-y-2">
          <Label htmlFor="notas">Notas (opcional)</Label>
          <Textarea
            id="notas"
            placeholder="Observaciones adicionales..."
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            className="min-h-[80px] resize-none"
          />
        </div>
      </div>

      {/* Boton guardar */}
      <div className="fixed bottom-20 left-0 right-0 p-4 bg-background border-t border-border">
        <div className="max-w-lg mx-auto">
          <Button
            onClick={handleGuardar}
            disabled={!arete || guardando}
            className="w-full h-14 text-base font-semibold"
            size="lg"
          >
            {guardando ? (
              <>
                <Check className="w-5 h-5 mr-2" />
                Guardado
              </>
            ) : (
              "Guardar animal"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
