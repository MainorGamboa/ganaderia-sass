SaaS Agropecuario (Ganadería Leche + Engorde)
Contexto del producto

Diseñar un SaaS web mobile-first para fincas pequeñas y medianas (15–100 vacas) orientado a ganadería de leche y engorde, enfocado en:

Registro simple de eventos del ganado

Memoria confiable de la finca (no en la cabeza del peón)

Análisis básico y reportes claros para personas poco técnicas

Uso principal en celular, con señal intermitente pero existente

Sistema simple, mantenible y modular, preparado para crecer

No es un ERP, no es contabilidad pesada, no es sistema regulatorio.

Principios de diseño (no negociables)

Mobile-first
Todo debe funcionar cómodamente en celular antes que en desktop.

2–3 taps para registrar algo
Ningún flujo crítico puede ser largo.

Datos incompletos son aceptables
El sistema nunca bloquea por “falta de información”.

Lenguaje claro, no técnico
Pensado para gente mayor y uso en campo.

Eventos como núcleo del sistema
Todo gira alrededor de eventos del animal o del lote.

Roles de usuario (simples)

Dueño

Usuario de campo (peón)

Ambos pueden:

ver animales

registrar eventos

Solo el dueño puede:

ver reportes

gestionar inventario

configurar alertas mínimas

Pantallas principales (Frontend)

1. Login / Selección de finca

Muy simple

Recordar sesión

Pensado para no cerrar sesión seguido

2. Home (Dashboard principal)

Pantalla más importante. Debe responder:

“¿Qué tengo que atender hoy?”

Mostrar solo 3–4 tarjetas grandes:

Próximos partos (7 / 15 / 30 días)

Animales atrasados en vacunas/desparasitación

Alertas críticas (muerte, inventario bajo)

Producción de leche (si aplica)

Nada de tablas complejas. Nada de filtros avanzados.

3. Lista de animales

Scroll simple

Cada animal muestra:

Arete / nombre

Estado (lactando, engorde, alerta)

Filtros rápidos:

Todos

Con alerta

Lactando

Engorde

Click lleva al perfil del animal.

4. Perfil del animal

Debe ser ultra claro.

Secciones:

Datos básicos (arete, nombre, tipo)

Últimos eventos (cronológico)

Botón grande: “Registrar evento”

Nada más. No sobrecargar.

5. Registrar evento (flujo crítico)

Formulario corto:

Tipo de evento (selector grande)

Fecha (default hoy)

Nota opcional

Tipos:

Reproductivos: parto, celo, servicio, destete, secado

Sanitarios: vacuna, desparasitación, tratamiento

Productivos: pesaje, producción

Finales: venta, muerte, compra

Guardar en 1 acción.

6. Lotes de engorde

Lista de lotes

Cada lote:

cantidad de animales

peso promedio (si existe)

estado general

Dentro del lote:

Registrar pesaje (cuando se pueda)

Calculadora simple de ración

peso actual

peso objetivo

resultado estimado

No FCR avanzado en MVP.

7. Inventario

Dos submódulos:

Medicina

Alimento

Cada item:

nombre

cantidad actual

mínimo recomendado

Movimientos:

entrada

uso

Alertas automáticas si baja del mínimo.

8. Reportes (versión simple)

Acceso solo para dueño.

Mostrar:

Próximos partos

Historial sanitario

Producción de leche (día/mes)

Estado general de engorde

Visual:

gráficos simples

semáforos

texto explicativo

Exportaciones y tablas avanzadas = futuro.

Modelo de datos base (Backend / DB)
Finca

id

nombre

ubicación

fecha_creación

Usuario

id

finca_id

rol

nombre

Animal

id

finca_id

arete

nombre

tipo (leche | engorde | mixto)

estado_actual

fecha_alta

activo (bool)

Lote

id

finca_id

nombre

tipo (engorde)

fecha_inicio

activo

AnimalLote

animal_id

lote_id

fecha_entrada

fecha_salida

Evento

id

finca_id

animal_id (nullable)

lote_id (nullable)

tipo

fecha

nota

creado_por

InventarioItem

id

finca_id

tipo (medicina | alimento)

nombre

cantidad

minimo

InventarioMovimiento

id

item_id

tipo (entrada | uso)

cantidad

fecha

nota

Estados y alertas (lógica simple)

Evento crea estado implícito

parto → próxima fecha esperada

vacuna → fecha próxima recomendada

Alertas:

eventos vencidos

inventario bajo

muertes recientes

Nada predictivo complejo en MVP.


Event & Action System Specification
1. Core Design Principle (1 paragraph, no poetry)

The system stores facts as events.
From events, it derives expected follow-ups.
From missing follow-ups inside time windows, it generates actions.

No hard states. No blocking logic. No precision illusions.

2. Core Enums (canonical, small, stable)
2.1 AnimalType
enum AnimalType {
  DAIRY,
  BEEF,
  DUAL
}

2.2 AnimalStatus (derived, not stored)
enum AnimalStatus {
  ACTIVE,
  SOLD,
  DEAD
}

2.3 EventType (THIS is the heart)
enum EventType {
  // Reproduction
  BIRTH,
  HEAT,
  SERVICE,
  DRY_OFF,
  WEANING,

  // Health
  VACCINATION,
  DEWORMING,
  TREATMENT,

  // Production / Growth
  WEIGHT,
  MILK_PRODUCTION,

  // Commercial / Final
  PURCHASE,
  SALE,
  DEATH
}


Rule: if it can be derived later, it is not an event.

2.4 ActionType (generated, never stored long-term)
enum ActionType {
  EXPECTED_BIRTH,
  EXPECTED_HEAT,
  EXPECTED_VACCINE,
  EXPECTED_DEWORMING,
  EXPECTED_WEIGHT_CHECK,
  INVENTORY_LOW,
  NO_RECENT_ACTIVITY
}

3. Core Data Models (minimal, extensible)
3.1 Farm
Farm {
  id
  name
  location?
  createdAt
}

3.2 User
User {
  id
  farmId
  role: OWNER | FIELD_USER
  name
}

3.3 Animal (genetics hooks live here)
Animal {
  id
  farmId

  tagNumber?      // arete
  name?

  type: AnimalType
  birthDate?      // optional, event may exist instead

  damId?          // mother
  sireId?         // father (nullable, often unknown)

  active: boolean
  createdAt
}

Genetics rule

Parents are optional

Missing sire is normal

This enables:

family tree

basic lineage filtering

future genetic indicators without refactor

No breeding values. No coefficients. Just structure.

3.4 Lot (for engorde)
Lot {
  id
  farmId
  name
  active: boolean
  createdAt
}

3.5 AnimalLot (time-based membership)
AnimalLot {
  animalId
  lotId
  fromDate
  toDate?
}

3.6 Event (append-only)
Event {
  id
  farmId

  animalId?   // nullable (lot events)
  lotId?      // nullable (animal events)

  type: EventType
  date
  value?      // e.g. weight, milk liters
  note?

  createdBy
  createdAt
}


Constraints

Either animalId or lotId must exist

Never update or delete events (only add corrections)

3.7 Inventory
InventoryItem {
  id
  farmId
  category: MEDICINE | FEED
  name
  quantity
  minimum
}

InventoryMovement {
  id
  itemId
  type: IN | OUT
  quantity
  date
  note?
}

4. Event → Expectation Mapping (the engine)

This is logic, not data.

4.1 Reproduction expectations
Event	Creates expectation
SERVICE	EXPECTED_BIRTH (≈ 280 days)
BIRTH	EXPECTED_HEAT (≈ 45–60 days)
DRY_OFF	EXPECTED_BIRTH (short window)

Windows are soft, configurable later.

4.2 Health expectations
Event	Creates expectation
VACCINATION	EXPECTED_VACCINE (policy-based)
DEWORMING	EXPECTED_DEWORMING

No enforcement. Just reminders.

4.3 Growth expectations
Event	Creates expectation
WEIGHT	EXPECTED_WEIGHT_CHECK (optional)
5. Action Generation (pseudo-logic)
for each animal:
  for each expected action:
    if today within window
      and no matching event exists after trigger
        generate Action


Actions are:

computed on read

never persisted long-term

always explainable

6. Home Screen = Action Lists (only this)
Structure (fixed)

Reproductive actions

Health actions

Inventory alerts

Attention flags

No charts. No KPIs.

Example Output

“2 animals expected to calve in next 7 days”

“1 animal overdue for vaccination”

“Feed inventory below minimum”

“3 animals without activity in 90 days”

Each item:

clickable

leads to register event

disappears when action is taken

7. VAMPP Indicators → Heuristics Mapping
7.1 Calving Interval

Instead of: days between calvings
Use:

Time since last birth > expected range → flag


Requires only one known event.

7.2 Days Open

Instead of: calving → successful service
Use:

Time since last service without birth → flag


No pregnancy state needed.

7.3 Growth Performance

Instead of: ADG / FCR
Use:

Last weight vs target weight + elapsed time


Rule-of-thumb, not science theater.

7.4 Production

Instead of: lactation curves
Use:

Trend: up / down vs last period


Direction > precision.

8. Genetics-Lite: Why this is worth it

With damId / sireId, you unlock:

Family tree view (simple)

“How many daughters does this cow have?”

Grouping by maternal line

Future:

fertility trends by line

culling decisions

All without:

genetic coefficients

lab data

heavy computation

This is high leverage, low cost.


for future
soporte para fotos para donde sea util
crear post para vender en redes sociales directo de la app con una ai
WhatsApp para registrar eventos hace sentido?



problema a resolver
El problema real (no el que dicen en conferencias)
	•	El productor no sabe cuánto gana por animal, solo “más o menos”
	•	Registra cosas tarde, mal o nunca
	•	Toma decisiones caras (inseminar, tratar, descartar) sin números
	•	VAMPP existe, pero es:
	•	pesado
	•	poco amigable
	•	pensado para técnicos, no para el dueño

En San Carlos esto no es excepción, es norma.

Por qué pagarían

Porque cada mala decisión cuesta plata real:
	•	Mantener una vaca improductiva meses
	•	Repetidoras sin darse cuenta
	•	Tratamientos que no compensan

Si el sistema les dice:

“Esta vaca te ha costado ₡X en 90 días”

no necesitan convencimiento.

MVP que sí se usa

Nada de todo-en-uno.

Entradas mínimas (eventos):
	•	Parto
	•	Servicio / inseminación
	•	Tratamiento
	•	Producción diaria o semanal
	•	Venta / descarte

Salidas que importan:
	•	Ranking de vacas: rentable / neutral / pérdida
	•	Alertas:
	•	días abiertos altos
	•	baja producción persistente
	•	Costo por litro estimado (aunque falten datos)

Interfaz realista:
	•	WhatsApp para registrar eventos
	•	Web solo para ver resultados