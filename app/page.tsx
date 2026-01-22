"use client"

import { AppProvider, useApp } from "@/lib/store"
import { LoginScreen } from "@/components/login-screen"
import { AppHeader } from "@/components/app-header"
import { BottomNav } from "@/components/bottom-nav"
import { HomeView } from "@/components/home-view"
import { AnimalesView } from "@/components/animales-view"
import { PerfilAnimalView } from "@/components/perfil-animal-view"
import { RegistrarEventoView } from "@/components/registrar-evento-view"
import { AgregarAnimalView } from "@/components/agregar-animal-view"
import { LotesView } from "@/components/lotes-view"
import { DetalleLoteView } from "@/components/detalle-lote-view"
import { InventarioView } from "@/components/inventario-view"
import { ReportesView } from "@/components/reportes-view"
import { Loader2 } from "lucide-react"

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
      <Loader2 className="w-10 h-10 animate-spin text-primary" />
      <p className="text-muted-foreground text-sm">Cargando datos...</p>
    </div>
  )
}

function AppContent() {
  const { isLoggedIn, loading, vistaActual } = useApp()

  if (!isLoggedIn) {
    return <LoginScreen />
  }

  if (loading) {
    return <LoadingScreen />
  }

  const showBack = ["perfil-animal", "registrar-evento", "detalle-lote", "agregar-animal"].includes(vistaActual)

  const renderVista = () => {
    switch (vistaActual) {
      case "home":
        return <HomeView />
      case "animales":
        return <AnimalesView />
      case "perfil-animal":
        return <PerfilAnimalView />
      case "registrar-evento":
        return <RegistrarEventoView />
      case "agregar-animal":
        return <AgregarAnimalView />
      case "lotes":
        return <LotesView />
      case "detalle-lote":
        return <DetalleLoteView />
      case "inventario":
        return <InventarioView />
      case "reportes":
        return <ReportesView />
      default:
        return <HomeView />
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <AppHeader showBack={showBack} />
      <main className="max-w-lg mx-auto px-4 py-4">
        {renderVista()}
      </main>
      <BottomNav />
    </div>
  )
}

export default function Home() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
