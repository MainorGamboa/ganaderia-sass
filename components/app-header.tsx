"use client"

import { useApp } from "@/lib/store"
import { Button } from "@/components/ui/button"
import { LogOut, Tractor, ChevronLeft } from "lucide-react"

interface AppHeaderProps {
  showBack?: boolean
  title?: string
}

export function AppHeader({ showBack, title }: AppHeaderProps) {
  const { fincaActual, usuario, logout, setVista, vistaActual, animalSeleccionado, loteSeleccionado } = useApp()

  const handleBack = () => {
    if (vistaActual === "perfil-animal" || vistaActual === "registrar-evento") {
      setVista("animales")
    } else if (vistaActual === "detalle-lote") {
      setVista("lotes")
    } else {
      setVista("home")
    }
  }

  const getTitle = () => {
    if (title) return title
    if (vistaActual === "perfil-animal" && animalSeleccionado) {
      return animalSeleccionado.nombre || `Arete ${animalSeleccionado.arete}`
    }
    if (vistaActual === "detalle-lote" && loteSeleccionado) {
      return loteSeleccionado.nombre
    }
    return fincaActual?.nombre || "AgroGestion"
  }

  return (
    <header className="sticky top-0 z-40 bg-card border-b border-border">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {showBack ? (
            <Button variant="ghost" size="icon" onClick={handleBack} className="-ml-2">
              <ChevronLeft className="w-5 h-5" />
            </Button>
          ) : (
            <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
              <Tractor className="w-4 h-4 text-primary" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="font-semibold text-foreground truncate">{getTitle()}</h1>
            {!showBack && usuario && (
              <p className="text-xs text-muted-foreground truncate">
                {usuario.nombre} - {usuario.rol === "dueno" ? "Dueño" : "Campo"}
              </p>
            )}
          </div>
        </div>

        <Button variant="ghost" size="icon" onClick={logout} className="flex-shrink-0">
          <LogOut className="w-4 h-4" />
        </Button>
      </div>
    </header>
  )
}
