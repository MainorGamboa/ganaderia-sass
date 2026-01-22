"use client"

import { useApp } from "@/lib/store"
import { Home, ListOrdered, Package, BarChart3, Beef } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { id: "home", label: "Inicio", icon: Home },
  { id: "animales", label: "Animales", icon: Beef },
  { id: "lotes", label: "Lotes", icon: ListOrdered },
  { id: "inventario", label: "Inventario", icon: Package },
  { id: "reportes", label: "Reportes", icon: BarChart3, solodueno: true },
]

export function BottomNav() {
  const { vistaActual, setVista, esDueno } = useApp()

  const filteredItems = navItems.filter((item) => !item.solodueno || esDueno())

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border z-50 safe-area-bottom">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon
          const isActive =
            vistaActual === item.id ||
            (item.id === "animales" && vistaActual === "perfil-animal") ||
            (item.id === "lotes" && vistaActual === "detalle-lote")

          return (
            <button
              key={item.id}
              onClick={() => setVista(item.id)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 py-2 px-3 min-w-[64px] rounded-lg transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className={cn("w-5 h-5", isActive && "stroke-[2.5]")} />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
