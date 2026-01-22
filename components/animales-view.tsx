"use client"

import { useState } from "react"
import { useApp } from "@/lib/store"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ChevronRight, Search, Plus, Filter, X } from "lucide-react"
import type { EstadoAnimal } from "@/lib/types"

const filtros = [
  { id: "todos", label: "Todos" },
  { id: "alerta", label: "Con alerta", estado: "alerta" as EstadoAnimal },
  { id: "lactando", label: "Lactando", estado: "lactando" as EstadoAnimal },
  { id: "engorde", label: "Engorde", estado: "engorde" as EstadoAnimal },
  { id: "prenada", label: "Preñadas", estado: "prenada" as EstadoAnimal },
]

const estadoConfig: Record<EstadoAnimal, { label: string; variant: "default" | "destructive" | "secondary" | "outline" }> = {
  lactando: { label: "Lactando", variant: "default" },
  prenada: { label: "Preñada", variant: "secondary" },
  seca: { label: "Seca", variant: "outline" },
  engorde: { label: "Engorde", variant: "secondary" },
  cria: { label: "Cria", variant: "outline" },
  alerta: { label: "Alerta", variant: "destructive" },
}

export function AnimalesView() {
  const { animales, seleccionarAnimal, setVista } = useApp()
  const [busqueda, setBusqueda] = useState("")
  const [filtroActivo, setFiltroActivo] = useState("todos")
  const [showFilters, setShowFilters] = useState(false)

  const animalesFiltrados = animales
    .filter((a) => a.activo)
    .filter((a) => {
      if (filtroActivo === "todos") return true
      const filtro = filtros.find((f) => f.id === filtroActivo)
      return filtro?.estado ? a.estadoActual === filtro.estado : true
    })
    .filter((a) => {
      if (!busqueda) return true
      const term = busqueda.toLowerCase()
      return (
        a.arete.toLowerCase().includes(term) ||
        a.nombre?.toLowerCase().includes(term) ||
        a.raza?.toLowerCase().includes(term)
      )
    })

  const contadores = {
    todos: animales.filter((a) => a.activo).length,
    alerta: animales.filter((a) => a.activo && a.estadoActual === "alerta").length,
    lactando: animales.filter((a) => a.activo && a.estadoActual === "lactando").length,
    engorde: animales.filter((a) => a.activo && a.estadoActual === "engorde").length,
    prenada: animales.filter((a) => a.activo && a.estadoActual === "prenada").length,
  }

  return (
    <div className="space-y-4 pb-20">
      {/* Header con busqueda */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por arete, nombre..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="pl-9 h-10"
          />
          {busqueda && (
            <button
              onClick={() => setBusqueda("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <Button
          variant={showFilters ? "secondary" : "outline"}
          size="icon"
          onClick={() => setShowFilters(!showFilters)}
          className="h-10 w-10 flex-shrink-0"
        >
          <Filter className="w-4 h-4" />
        </Button>
        <Button size="icon" onClick={() => setVista("agregar-animal")} className="h-10 w-10 flex-shrink-0">
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {/* Filtros rapidos */}
      {showFilters && (
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
          {filtros.map((filtro) => (
            <Button
              key={filtro.id}
              variant={filtroActivo === filtro.id ? "default" : "outline"}
              size="sm"
              onClick={() => setFiltroActivo(filtro.id)}
              className="flex-shrink-0 gap-1.5"
            >
              {filtro.label}
              <span className="text-xs opacity-70">
                ({contadores[filtro.id as keyof typeof contadores]})
              </span>
            </Button>
          ))}
        </div>
      )}

      {/* Contador de resultados */}
      <p className="text-sm text-muted-foreground">
        {animalesFiltrados.length} animal{animalesFiltrados.length !== 1 ? "es" : ""}
        {filtroActivo !== "todos" && ` (${filtros.find((f) => f.id === filtroActivo)?.label})`}
      </p>

      {/* Lista de animales */}
      <div className="space-y-2">
        {animalesFiltrados.map((animal) => {
          const config = estadoConfig[animal.estadoActual]
          return (
            <Card
              key={animal.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => seleccionarAnimal(animal)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      <span className="text-lg font-bold text-muted-foreground">{animal.arete}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground truncate">
                          {animal.nombre || `Animal ${animal.arete}`}
                        </h3>
                        <Badge variant={config.variant} className="text-xs flex-shrink-0">
                          {config.label}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5">
                        {animal.raza && `${animal.raza} • `}
                        {animal.tipo === "leche" ? "Leche" : animal.tipo === "engorde" ? "Engorde" : "Mixto"}
                        {animal.peso && ` • ${animal.peso} kg`}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                </div>
                {animal.notas && (
                  <p className="text-xs text-muted-foreground mt-2 pl-15 truncate">{animal.notas}</p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {animalesFiltrados.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No se encontraron animales</p>
          <Button variant="link" onClick={() => { setBusqueda(""); setFiltroActivo("todos") }}>
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  )
}
