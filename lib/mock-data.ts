import type {
  Finca,
  Usuario,
  Animal,
  Lote,
  AnimalLote,
  Evento,
  InventarioItem,
  Alerta,
  ProduccionDiaria,
} from "./types"

// === FINCAS ===
export const fincasData: Finca[] = [
  {
    id: "finca-1",
    nombre: "Finca La Esperanza",
    ubicacion: "Vereda El Roble, Antioquia",
    fechaCreacion: "2020-01-15",
  },
  {
    id: "finca-2",
    nombre: "Hacienda San José",
    ubicacion: "Córdoba",
    fechaCreacion: "2018-06-20",
  },
]

// === USUARIOS ===
export const usuariosData: Usuario[] = [
  {
    id: "user-1",
    fincaId: "finca-1",
    rol: "dueno",
    nombre: "Carlos Martínez",
    email: "carlos@finca.com",
  },
  {
    id: "user-2",
    fincaId: "finca-1",
    rol: "peon",
    nombre: "Pedro Gómez",
  },
]

// === ANIMALES ===
export const animalesData: Animal[] = [
  {
    id: "animal-1",
    fincaId: "finca-1",
    arete: "001",
    nombre: "Luna",
    tipo: "leche",
    estadoActual: "lactando",
    fechaAlta: "2021-03-15",
    activo: true,
    raza: "Holstein",
    peso: 580,
    fechaNacimiento: "2019-03-15",
  },
  {
    id: "animal-2",
    fincaId: "finca-1",
    arete: "002",
    nombre: "Estrella",
    tipo: "leche",
    estadoActual: "prenada",
    fechaAlta: "2020-08-22",
    activo: true,
    raza: "Jersey",
    peso: 420,
    fechaNacimiento: "2018-08-22",
    notas: "Parto esperado en 15 días",
  },
  {
    id: "animal-3",
    fincaId: "finca-1",
    arete: "003",
    nombre: "Mancha",
    tipo: "engorde",
    estadoActual: "engorde",
    fechaAlta: "2025-06-10",
    activo: true,
    raza: "Brahman",
    peso: 380,
    fechaNacimiento: "2024-01-10",
  },
  {
    id: "animal-4",
    fincaId: "finca-1",
    arete: "004",
    nombre: "Bella",
    tipo: "leche",
    estadoActual: "alerta",
    fechaAlta: "2019-11-05",
    activo: true,
    raza: "Holstein",
    peso: 520,
    fechaNacimiento: "2017-11-05",
    notas: "En tratamiento por mastitis",
  },
  {
    id: "animal-5",
    fincaId: "finca-1",
    arete: "005",
    nombre: "Paloma",
    tipo: "leche",
    estadoActual: "lactando",
    fechaAlta: "2021-06-18",
    activo: true,
    raza: "Holstein",
    peso: 540,
    fechaNacimiento: "2019-06-18",
  },
  {
    id: "animal-6",
    fincaId: "finca-1",
    arete: "006",
    nombre: "Torito",
    tipo: "engorde",
    estadoActual: "engorde",
    fechaAlta: "2025-03-01",
    activo: true,
    raza: "Angus",
    peso: 420,
    fechaNacimiento: "2024-03-01",
  },
  {
    id: "animal-7",
    fincaId: "finca-1",
    arete: "007",
    nombre: "Rosita",
    tipo: "leche",
    estadoActual: "seca",
    fechaAlta: "2020-02-14",
    activo: true,
    raza: "Jersey",
    peso: 400,
    fechaNacimiento: "2018-02-14",
  },
  {
    id: "animal-8",
    fincaId: "finca-1",
    arete: "008",
    nombre: "Negra",
    tipo: "engorde",
    estadoActual: "engorde",
    fechaAlta: "2025-04-20",
    activo: true,
    raza: "Brahman",
    peso: 350,
    fechaNacimiento: "2024-04-20",
  },
  {
    id: "animal-9",
    fincaId: "finca-1",
    arete: "009",
    nombre: "Clarita",
    tipo: "leche",
    estadoActual: "prenada",
    fechaAlta: "2021-09-10",
    activo: true,
    raza: "Holstein",
    peso: 510,
    fechaNacimiento: "2019-09-10",
    notas: "Parto esperado en 7 días",
  },
  {
    id: "animal-10",
    fincaId: "finca-1",
    arete: "010",
    nombre: "Mora",
    tipo: "leche",
    estadoActual: "lactando",
    fechaAlta: "2022-01-05",
    activo: true,
    raza: "Jersey",
    peso: 430,
    fechaNacimiento: "2020-01-05",
  },
]

// === LOTES ===
export const lotesData: Lote[] = [
  {
    id: "lote-1",
    fincaId: "finca-1",
    nombre: "Lote Engorde Enero 2026",
    tipo: "engorde",
    fechaInicio: "2026-01-05",
    activo: true,
    pesoObjetivo: 500,
  },
  {
    id: "lote-2",
    fincaId: "finca-1",
    nombre: "Lote Engorde Navidad 2025",
    tipo: "engorde",
    fechaInicio: "2025-09-01",
    activo: true,
    pesoObjetivo: 480,
  },
]

// === ANIMAL-LOTE ===
export const animalLoteData: AnimalLote[] = [
  { animalId: "animal-3", loteId: "lote-1", fechaEntrada: "2026-01-05" },
  { animalId: "animal-6", loteId: "lote-1", fechaEntrada: "2026-01-05" },
  { animalId: "animal-8", loteId: "lote-2", fechaEntrada: "2025-09-01" },
]

// === EVENTOS ===
export const eventosData: Evento[] = [
  {
    id: "evt-1",
    fincaId: "finca-1",
    animalId: "animal-1",
    tipo: "produccion_leche",
    fecha: "2026-01-22",
    creadoPor: "user-2",
    datos: { litros: 18 },
  },
  {
    id: "evt-2",
    fincaId: "finca-1",
    animalId: "animal-2",
    tipo: "confirmacion_prenez",
    fecha: "2025-10-15",
    nota: "Confirmado por veterinario",
    creadoPor: "user-1",
  },
  {
    id: "evt-3",
    fincaId: "finca-1",
    animalId: "animal-4",
    tipo: "tratamiento",
    fecha: "2026-01-20",
    nota: "Inicio tratamiento mastitis",
    creadoPor: "user-1",
    datos: { medicamento: "Oxitetraciclina", dosis: "10ml" },
  },
  {
    id: "evt-4",
    fincaId: "finca-1",
    animalId: "animal-3",
    tipo: "pesaje",
    fecha: "2026-01-15",
    creadoPor: "user-2",
    datos: { peso: 380 },
  },
  {
    id: "evt-5",
    fincaId: "finca-1",
    animalId: "animal-5",
    tipo: "vacuna",
    fecha: "2025-12-01",
    nota: "Vacuna aftosa",
    creadoPor: "user-1",
    datos: { medicamento: "Vacuna Aftosa", dosis: "5ml" },
  },
  {
    id: "evt-6",
    fincaId: "finca-1",
    animalId: "animal-1",
    tipo: "desparasitacion",
    fecha: "2025-11-15",
    creadoPor: "user-2",
    datos: { medicamento: "Ivermectina", dosis: "10ml" },
  },
  {
    id: "evt-7",
    fincaId: "finca-1",
    animalId: "animal-9",
    tipo: "servicio",
    fecha: "2025-04-20",
    nota: "Inseminación artificial",
    creadoPor: "user-1",
    datos: { tipoServicio: "inseminacion" },
  },
  {
    id: "evt-8",
    fincaId: "finca-1",
    animalId: "animal-7",
    tipo: "secado",
    fecha: "2025-12-20",
    nota: "Secado para descanso",
    creadoPor: "user-1",
  },
]

// === INVENTARIO ===
export const inventarioData: InventarioItem[] = [
  {
    id: "inv-1",
    fincaId: "finca-1",
    tipo: "medicina",
    nombre: "Oxitetraciclina",
    cantidad: 8,
    unidad: "frascos",
    minimo: 5,
    fechaVencimiento: "2026-08-15",
    proveedor: "VetFarma",
  },
  {
    id: "inv-2",
    fincaId: "finca-1",
    tipo: "medicina",
    nombre: "Vacuna Aftosa",
    cantidad: 25,
    unidad: "dosis",
    minimo: 20,
    fechaVencimiento: "2026-03-20",
    proveedor: "Agrovac",
  },
  {
    id: "inv-3",
    fincaId: "finca-1",
    tipo: "medicina",
    nombre: "Ivermectina",
    cantidad: 3,
    unidad: "frascos",
    minimo: 5,
    fechaVencimiento: "2027-01-10",
    proveedor: "VetFarma",
  },
  {
    id: "inv-4",
    fincaId: "finca-1",
    tipo: "medicina",
    nombre: "Complejo B",
    cantidad: 12,
    unidad: "frascos",
    minimo: 10,
    fechaVencimiento: "2026-12-01",
    proveedor: "NutriVet",
  },
  {
    id: "inv-5",
    fincaId: "finca-1",
    tipo: "alimento",
    nombre: "Concentrado Lechero",
    cantidad: 45,
    unidad: "bultos",
    minimo: 30,
    proveedor: "NutriGanado",
  },
  {
    id: "inv-6",
    fincaId: "finca-1",
    tipo: "alimento",
    nombre: "Sal Mineral",
    cantidad: 8,
    unidad: "bultos",
    minimo: 10,
    proveedor: "MineralVet",
  },
  {
    id: "inv-7",
    fincaId: "finca-1",
    tipo: "alimento",
    nombre: "Heno de Alfalfa",
    cantidad: 120,
    unidad: "pacas",
    minimo: 50,
    proveedor: "AgroSur",
  },
  {
    id: "inv-8",
    fincaId: "finca-1",
    tipo: "alimento",
    nombre: "Melaza",
    cantidad: 15,
    unidad: "galones",
    minimo: 20,
    proveedor: "Local",
  },
]

// === ALERTAS ===
export const alertasData: Alerta[] = [
  {
    id: "alert-1",
    fincaId: "finca-1",
    tipo: "parto_proximo",
    mensaje: "Clarita (009) - Parto esperado en 7 días",
    animalId: "animal-9",
    fecha: "2026-01-22",
    leida: false,
    prioridad: "alta",
  },
  {
    id: "alert-2",
    fincaId: "finca-1",
    tipo: "parto_proximo",
    mensaje: "Estrella (002) - Parto esperado en 15 días",
    animalId: "animal-2",
    fecha: "2026-01-22",
    leida: false,
    prioridad: "media",
  },
  {
    id: "alert-3",
    fincaId: "finca-1",
    tipo: "animal_enfermo",
    mensaje: "Bella (004) - En tratamiento por mastitis",
    animalId: "animal-4",
    fecha: "2026-01-20",
    leida: false,
    prioridad: "alta",
  },
  {
    id: "alert-4",
    fincaId: "finca-1",
    tipo: "inventario_bajo",
    mensaje: "Ivermectina - Stock bajo (3 frascos)",
    itemId: "inv-3",
    fecha: "2026-01-21",
    leida: false,
    prioridad: "media",
  },
  {
    id: "alert-5",
    fincaId: "finca-1",
    tipo: "inventario_bajo",
    mensaje: "Sal Mineral - Stock bajo (8 bultos)",
    itemId: "inv-6",
    fecha: "2026-01-21",
    leida: false,
    prioridad: "baja",
  },
]

// === PRODUCCION DIARIA ===
export const produccionData: ProduccionDiaria[] = [
  { id: "prod-1", fincaId: "finca-1", fecha: "2026-01-22", totalLitros: 72, animalesOrdenados: 4 },
  { id: "prod-2", fincaId: "finca-1", fecha: "2026-01-21", totalLitros: 68, animalesOrdenados: 4 },
  { id: "prod-3", fincaId: "finca-1", fecha: "2026-01-20", totalLitros: 75, animalesOrdenados: 4 },
  { id: "prod-4", fincaId: "finca-1", fecha: "2026-01-19", totalLitros: 70, animalesOrdenados: 4 },
  { id: "prod-5", fincaId: "finca-1", fecha: "2026-01-18", totalLitros: 73, animalesOrdenados: 4 },
  { id: "prod-6", fincaId: "finca-1", fecha: "2026-01-17", totalLitros: 69, animalesOrdenados: 4 },
  { id: "prod-7", fincaId: "finca-1", fecha: "2026-01-16", totalLitros: 71, animalesOrdenados: 4 },
]

// Helper para obtener eventos de un animal
export function getEventosAnimal(animalId: string): Evento[] {
  return eventosData.filter((e) => e.animalId === animalId).sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
}

// Helper para obtener animales de un lote
export function getAnimalesLote(loteId: string): Animal[] {
  const animalIds = animalLoteData.filter((al) => al.loteId === loteId && !al.fechaSalida).map((al) => al.animalId)
  return animalesData.filter((a) => animalIds.includes(a.id))
}

// Helper para calcular peso promedio del lote
export function getPesoPromedioLote(loteId: string): number {
  const animales = getAnimalesLote(loteId)
  if (animales.length === 0) return 0
  const totalPeso = animales.reduce((sum, a) => sum + (a.peso || 0), 0)
  return Math.round(totalPeso / animales.length)
}
