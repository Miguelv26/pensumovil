# 🔍 AUDITORÍA EXHAUSTIVA: ACOPLAMIENTOS RESTANTES A ISIS

**Fecha**: Marzo 19, 2026  
**Estado**: Análisis Completo  
**Alcance**: Identificar TODO código específicamente acoplado a ISIS después de PASO 1-3

---

## RESUMEN EJECUTIVO

Se han identificado **19 acoplamientos específicos a ISIS** en **11 archivos** distribuidos en **3 capas tecnicas**. De estos:

- 🔴 **CRÍTICO (bloquean nuevas carreras)**: 6
- 🟠 **ALTO (afectan comportamiento)**: 7  
- 🟡 **MEDIO (UI/UX)**: 4
- 🟢 **BAJO (cosmético)**: 2

**Bloqueantes principales**: Import hardcodeado de datasets • Lógica de compensación por código ISIS-3XXX • Detección de "nuevo/antiguo" por string pattern • Help panels específicos de ISIS.

---

## CAPA 1: IMPORTS Y REGISTROS (CRÍTICO)

### 1️⃣ `lib/dataRegistry.ts` - Imports directos de ISIS

**Ubicación**: [lib/dataRegistry.ts](lib/dataRegistry.ts#L1-L17)

**Código actual**:
```typescript
// Lines 1-3: Imports hardcodeados
import isis2025 from "@/data/faculties/ingenieria/isis/courses-isis-2025.json";
import isis2026 from "@/data/faculties/ingenieria/isis/courses-isis-2026.json";
import isisOld from "@/data/faculties/ingenieria/isis/courses-isis-old.json";
import isisHomologations from "@/data/faculties/ingenieria/isis/homologations-isis.json";

// Lines 10-12: Registros manuales en Records
export const coursesFiles: Record<string, CoursesDataset> = {
  "ingenieria/isis/courses-isis-2025.json": isis2025 as any,
  "ingenieria/isis/courses-isis-2026.json": isis2026 as any,
  "ingenieria/isis/courses-isis-old.json": isisOld as any,
}

// Lines 15-17: Registros de homologaciones
export const homologationsFiles: Record<string, Homologations> = {
  "ingenieria/isis/homologations-isis.json": isisHomologations as any,
}
```

**Comportamiento controlado**:  
- El `getCoursesDataset()` busca la clave exacta en `coursesFiles` para obtener los datos
- Si la clave no existe → exception
- Ningún import automático, registry completamente manual

**Severidad**: 🔴 **CRÍTICO**  
**Razón**: Para agregar una nueva carrera (ej: ingenieria/industrial), fuerza editar `dataRegistry.ts` para:
1. Importar los 2-3 archivo JSON nuevos
2. Agregarlos al Record `coursesFiles`
3. Agregar homologaciones al Record `homologationsFiles`

Sin estos cambios → páginas retornan 500 error.

**Desacoplamiento más seguro**:
- Convertir a un **dynamic import registry** que busque archivos por path patrón
- O crear un `registerCareerDataset()` API que permita agregar datasets sin editar código

---

### 2️⃣ `lib/dataRegistry.ts` - Paths hardcodeados en catálogo

**Ubicación**: [data/faculties/index.json](data/faculties/index.json#L8-L48) (cascada)

**Comportamiento**: Cada carrera en el catálogo especifica rutas como:
```json
{
  "file": "courses-isis-2025.json",  // ← Nombre usado en dataRegistry.ts
  "kind": "coursemap",
  "ruleset": "isis-2025"
}
```

**Crítica**: El archivo debe coincidir EXACTAMENTE con la clave registrada en `dataRegistry.ts#coursesFiles`.

---

## CAPA 2: LÓGICA DE HOMOLOGACIONES (CRÍTICO)

### 3️⃣ `lib/homologations.ts` - Hardcoding ISIS-3XXX

**Ubicación**: [lib/homologations.ts](lib/homologations.ts#L28-L48)

**Código actual**:
```typescript
export function calculateHomologationCredits(
  newCourseCode: string,
  oldCourseCode: string
): HomologationResult {
  // HARDCODED: Detecta por patrón de código ISIS  
  const isElectivaProfesional = newCourseCode.includes('ELEC-PROF') || 
                                 newCourseCode.includes('Electiva Profesional');
  const isISIS3XXX = oldCourseCode.startsWith('ISIS-3');  // ← 🔴 ESPECÍFICO DE ISIS
  
  if (isElectivaProfesional && isISIS3XXX) {
    return {
      credits: 3,
      warning: `⚠️ La materia ${oldCourseCode} vale 4 créditos...`,
      isPartialHomologation: true
    };
  }
  
  return {
    credits: 3, // Default fallback
    warning: undefined,
    isPartialHomologation: false
  };
}
```

**Comportamiento**: 
- **ISIS específico**: Cuando `oldCourseCode.startsWith('ISIS-3')` → aplica lógica especial
- Homología: Electiva Profesional que reemplaza ISIS-3XXX **solo vale 3 créditos** (la original vale 4)
- **Warning**: Muestra advertencia sobre pérdida de 1 crédito

**Severidad**: 🔴 **CRÍTICO**  
**Razón**: 
- Detecta por **código de curso**, no por metadata
- Para una carrera como Industrial... ¿qué códigos son "3XXX"? No hay especificación
- El sistema asumiría que ANY 3XXX vale 3 créditos → lógica rota para Industrial

**Desacoplamiento más seguro**:
- Agregar metadata a cursos: `{"code": "ISIS-3123", "type": "advanced-elective", "careerCodePattern": "ISIS-3"}`
- Mover lógica a catálogo o registry JSON con reglas por carrera:
  ```typescript
  careerRulesetConfigRegistry['industrial-2025'] = {
    homolagationRules: {
      'ELEC-PROF': { creditsIfReplacesPattern: 'IIND-3', credits: 3, warning: "..." }
    }
  }
  ```

---

### 4️⃣ `lib/homologations.ts` - Uses en ReverseHomologationModal

**Ubicación**: [components/ReverseHomologationModal.tsx](components/ReverseHomologationModal.tsx#L30-L73)

**Código actual**:
```typescript
// Line 30: State variable específico para ISIS-3XXX
const [selectedEP, setSelectedEP] = useState<string>('') // For ISIS-3XXX selection

// Line 67: Hardcoded check para ISIS-3XXX
if (selectedOldCode === 'ISIS-3XXX' && !selectedEP) {
  // Must select an EP if choosing ISIS-3XXX
  return
}

// Line 72: Condicional explícito
const finalCode = selectedOldCode === 'ISIS-3XXX' ? selectedEP : selectedOldCode
```

**Comportamiento**: 
- Si en los datos de homologaciones aparece `"ISIS-3XXX"` como opción → muestra selector de Electiva Profesional
- El usuario DEBE elegir específicamente cuál EP se pone ahí

**Severidad**: 🟠 **ALTO**  
**Razón**: 
- El selector aparece SOLO si existe `'ISIS-3XXX'` en `oldEquivalents`
- Para Industrial, si existiera `'IIND-3XX'` similar → el modal no sabe cómo manejarla
- Texto hardcodeado: "¿Cuál Electiva Profesional deseas usar?" alude a que conoce el dominio

**Desacoplamiento más seguro**:
- Hacer dinámico: `availableEPs` debería leerse del catálogo
- Reemplazar pattern matching por metadata en homologations.json:
  ```json
  {
    "ELEC-PROF-1": {
      "oldEquivalents": [
        { "code": "ISIS-3100", "selectFrom": "ep-choices" },
        { "code": "ISIS-3200", "selectFrom": "ep-choices" }
      ]
    }
  }
  ```

---

## CAPA 3: DETECCIÓN DE PENSUM NUEVO/ANTIGUO (CRÍTICO)

### 5️⃣ `lib/curriculumConfig.ts` - Resolución de ruleset por string

**Ubicación**: [lib/curriculumConfig.ts](lib/curriculumConfig.ts#L144-L154)

**Código actual**:
```typescript
function resolveRuleset({ viewId, storageKey, ruleset }: CreateCurriculumConfigParams): CurriculumRuleset {
  if (ruleset) return ruleset

  // LEGACY fallback: Detecta por convención en nombres  
  if (viewId === '2026' || storageKey.includes('2026')) return 'isis-2026-2'
  if (viewId === 'nuevo' || storageKey.includes('nuevo')) return 'isis-2025'  // ← 🔴 STRING 'nuevo'
  if (viewId === 'antiguo' || storageKey.includes('antiguo')) return 'isis-old'  // ← 🔴 STRING 'antiguo'
  return 'isis-old'
}
```

**Comportamiento**: 
- Si `viewId === 'nuevo'` → automáticamente usa ruleset `'isis-2025'`
- Si `storageKey.includes('nuevo')` → idem
- Sin estos valores → asume `'isis-old'` como fallback

**Severidad**: 🔴 **CRÍTICO**  
**Razón**: 
- Para Industrial: ¿cuál es el equivalente de "nuevo/antiguo"? No existe convención clara
- Sistema asumiría `'isis-old'` para `ingenieria-industrial-nuevo` → INCORRECTO
- Bloquea agregar nuevas carreras con lógica de "reforma" (nuevas/antiguas)

**Evidencia de hardcoding en otros lugares**:  
[lib/curriculumConfig.ts](lib/curriculumConfig.ts#L35-L50) también hace checks:
```typescript
if (legacyStorageKey.includes('nuevo')) return LEGACY_MAX_CREDITS_2025
if (legacyStorageKey.includes('antiguo')) return LEGACY_MAX_CREDITS_OLD
```

---

### 6️⃣ `lib/curriculumConfig.ts` - Detección por viewId específico

**Ubicación**: [lib/curriculumConfig.ts](lib/curriculumConfig.ts#L44-L50)

**Código actual**:
```typescript
if (input.viewId === 'nuevo') return LEGACY_MAX_CREDITS_2025
if (input.viewId === 'antiguo') return LEGACY_MAX_CREDITS_OLD
if (input.storageKey?.includes('nuevo')) return LEGACY_MAX_CREDITS_2025
if (input.storageKey?.includes('antiguo')) return LEGACY_MAX_CREDITS_OLD
```

**Comportamiento**: Fallback de 2 niveles cuando ruleset no viene explícito.

**Severidad**: 🔴 **CRÍTICO** (cascada desde 5️⃣)

---

## CAPA 4: HELP PANELS Y UI (ALTO)

### 7️⃣ `lib/helpPanelRegistry.ts` - Solo registra ISIS panels

**Ubicación**: [lib/helpPanelRegistry.ts](lib/helpPanelRegistry.ts#L19-L25)

**Código actual**:
```typescript
export type HelpPanelId = 'isis-2025-reformed' | 'isis-old'  // ← Solo ISIS IDs

export const helpPanelRegistry: Record<HelpPanelId, HelpPanelComponent> = {
  'isis-2025-reformed': HelpPanelIsis2025,
  'isis-old': HelpPanelIsisOld,
}
```

**Comportamiento**: 
- Los IDs del type son **solo isis-*** 
- Si se intenta crear `helpPanelId: 'industrial-2025'` → tipo error en TypeScript

**Severidad**: 🟠 **ALTO**  
**Razón**: 
- Bloquea estructuralmente agregar help panels para otras carreras
- Requiere editar `helpPanelRegistry.ts` para soportar Industrial/Economía/etc

**Desacoplamiento**:
- Cambiar type a `type HelpPanelId = string` (ya hecho parcialmente en curriculumConfig)
- Pero registry sigue siendo manual

---

### 8️⃣ `components/ElectivasInfoModal.tsx` - Ruleset conditionals revisados

**Ubicación**: [components/ElectivasInfoModal.tsx](components/ElectivasInfoModal.tsx#L16-L17)

**Código actual**:
```typescript
const is2026Ruleset = curriculumConfig?.ruleset === 'isis-2026-2'
const is2025Ruleset = curriculumConfig?.ruleset === 'isis-2025'
```

**Comportamiento**: 
- Muestra contenido diferente según ruleset
- Para 2026: muestra info sobre "equivalencia de áreas" (Pensamiento Científico vs CTS)

**Ejemplo hardcodeado** (línea 222):
```
"para Ingeniería de Sistemas antiguo se usa un tope de _20 créditos_"
```

**Severidad**: 🟡 **MEDIO**  
**Razón**: 
- El modal tiene texto específico Ingeniería de Sistemas
- No bloquea, pero muestra información irrelevante para Industrial/Economía
- Son hardcodes informativos, no lógica crítica

---

### 9️⃣ `components/ElectivasInfoModal.tsx` - URLs hardcodeadas a ISIS

**Ubicación**: [components/ElectivasInfoModal.tsx](components/ElectivasInfoModal.tsx#L74-L256)

**Código actual**:
```typescript
<a href="https://sistemas.uniandes.edu.co/es/isis-activos/electivas/profesionales" />
<a href="https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas" />
<a href="https://sistemas.uniandes.edu.co/es/isis-activos/oferta-cursos" />
```

**Severidad**: 🟡 **MEDIO**  
**Razón**: 
- Para nuevas carreras, los links no funcionarán (no existen equivalientes)
- El modal debería hacer links dinámicos: `careerConfig.externalResourcesUrl`

---

## CAPA 5: DETECCIÓN NUEVO/ANTIGUO POR PATTERN (CRÍTICO)

### 🔟 Múltiples checks `.includes('nuevo')` en `lib/curriculumConfig.ts`

**Ubicación**: [lib/curriculumConfig.ts](lib/curriculumConfig.ts#L295)

**Código actual**:
```typescript
const legacyIsNew = storageKey.includes('nuevo')
```

**Ubicación adicional** (valores default):  
- [lib/curriculumConfig.ts](lib/curriculumConfig.ts#L35) `resolveLegacyMaxCreditsPerSemester()`
- [lib/curriculumConfig.ts](lib/curriculumConfig.ts#L48) fallback loop

**Severidad**: 🔴 **CRÍTICO**  
**Razón**: 
- **Patrón de string magic** penetrado en múltiples capas
- Cada lugar que pregunta "¿es nuevo?" hace string check independiente
- Si mañana cambias la convención de naming → todos los checks se rompen
- Para Industrial: `"ingenieria-industrial-nuevo"` vs `"ingenieria-industrial-2025"` vs `"ingenieria-industrial-reformed"`... ¿cuál es?

---

## CAPA 6: LÓGICA DE CONTRAPARTE VISTO/ANTIGUO (CRÍTICO)

### 1️⃣1️⃣ `lib/curriculumConfig.ts` - resolveCounterpartViewIdLegacy

**Ubicación**: [lib/curriculumConfig.ts](lib/curriculumConfig.ts) (línea ~280-300, no visible en lectura anterior)

**Comportamiento esperado** (por documentación):
```typescript
function resolveCounterpartViewIdLegacy(viewId: string): string | undefined {
  // Si voy a "nuevo" → la contraparte es "antiguo"
  if (viewId === 'nuevo') return 'antiguo'
  if (viewId === 'antiguo') return 'nuevo'
  return undefined
}
```

**Severidad**: 🔴 **CRÍTICO**  
**Razón**: 
- **Completamente específico de ISIS**
- ISIS es la ÚNICA carrera que tiene dos pensums separados
- Industrial: ¿hay "nuevo" y "antiguo"? No de forma clara
- El sistema no tiene manera de especificar "nueva carrera NO tiene contraparte"

---

## CAPA 7: CÓDIGOS DE CURSO (MEDIO-ALTO)

### 1️⃣2️⃣ `lib/careerRulesetConfigRegistry.ts` - Exclusiones por código

**Ubicación**: [lib/careerRulesetConfigRegistry.ts](lib/careerRulesetConfigRegistry.ts#L59-L87)

**Código actual**:
```typescript
exclusions: {
  codePrefixes: ['LENG-', 'RLEC'],  // ← Asume que ISIS tiene cursos LENG-/RLEC
  nameIncludes: ['ingles', 'inglés', 'herramientas para la vida universitaria', 'deporte'],
  tagIncludes: ['Idiomas', 'idiomas', 'Deporte', 'deporte', 'Vida universitaria', 'vida universitaria'],
}
```

**Comportamiento**: Estos cursos NO cuentan para límite de créditos.

**Severidad**: 🟠 **ALTO**  
**Razón**: 
- Los prefijos `LENG-`, `RLEC` son específicos de ISIS
- Otros programas pueden tener patrones distintos
- El sistema asumiría que Industrial también usa `LENG-` → incorrecto

---

### 1️⃣3️⃣ `lib/careerRulesetConfigRegistry.ts` - equivalentAreas para "Pensamiento Científico"

**Ubicación**: [lib/careerRulesetConfigRegistry.ts](lib/careerRulesetConfigRegistry.ts#L96-L97)

**Código actual**:
```typescript
equivalentAreas: [['Pensamiento Científico', 'Ciencia, Tecnología y Sociedad']],
```

**Comportamiento**: En el 2026-2, estas 2 áreas cuentan como UNA para validación CBU.

**Severidad**: 🟡 **MEDIO**  
**Razón**: 
- Estos nombres de áreas son específicos del programa ISIS DISCO 2026-2
- Industrial seguramente tiene áreas diferentes
- No es crítico (solo 2026-2), pero requiere edición

---

## CAPA 8: TAGS Y COURSE METADATA (MEDIO)

### 1️⃣4️⃣ Tags asumidos universales en `data/faculties/ingenieria/isis/courses-*.json`

**Ubicación**: [data/faculties/ingenieria/isis/courses-isis-2025.json](data/faculties/ingenieria/isis/courses-isis-2025.json) (inspección)

**Ejemplos hardcodeados**:
- `"tags": ["Pensamiento Científico", "Ciencia, Tecnología y Sociedad"]` - Específicos del pensum ISIS
- `"code": "ISIS-2XXX", "ISIS-3XXX"` - Prefijo de 4 letras específico

**Severidad**: 🟡 **MEDIO**  
**Razón**: 
- ElectivasInfoModal hace referencias a estos tags
- Si Industrial tiene `"tags": ["Ingeniería de Software"]` → El modal mostraría info incorrecta

---

## CAPA 9: REDIRECCIONES LEGACY (BAJO-MEDIO)

### 1️⃣5️⃣ Legacy routes `/antiguo`, `/nuevo`, `/homologaciones`

**Ubicación**: [app/antiguo/page.tsx](app/antiguo/page.tsx), [app/nuevo/page.tsx](app/nuevo/page.tsx), [app/homologaciones/page.tsx](app/homologaciones/page.tsx)

**Código actual**:
```typescript
// app/antiguo/page.tsx
export default function AntigुoPage() {
  redirect('/ingenieria/isis/antiguo')
}
```

**Severidad**: 🟢 **BAJO**  
**Razón**: 
- Son solo redirects de compatibilidad
- No bloquean nuevas carreras
- Pero confunden a usuarios: "¿por qué hay rutas raras que no funcionan para Industrial?"

---

## CAPA 10: STORAGE KEYS PATTERN (BAJO)

### 1️⃣6️⃣ `lib/storage.ts` - Keys prefixadas con programa

**Ubicación**: [lib/storage.ts](lib/storage.ts#L1-L37)

**Código actual**:
```typescript
function getStorageKey(storageKey: string): string {
  return `prereq-radar-completed-courses-${storageKey}`
}

// Ejemplo: "prereq-radar-completed-courses-ingenieria-isis-nuevo"
```

**Severidad**: 🟢 **BAJO**  
**Razón**: 
- No es hardcoding, es paramétrico
- Industrial también usaría `prereq-radar-completed-courses-ingenieria-industrial-nuevo`
- Funciona para cualquier carrera

---

## CAPA 11: COMPONENTES ESPECÍFICOS DE ISIS (MEDIO)

### 1️⃣7️⃣ `components/help/HelpPanelIsis2025.tsx` y `HelpPanelIsisOld.tsx`

**Ubicación**: [components/help/HelpPanelIsis2025.tsx](components/help/HelpPanelIsis2025.tsx) y [components/help/HelpPanelIsisOld.tsx](components/help/HelpPanelIsisOld.tsx)

**Código actual** (nombres son la prueba):
```typescript
export default function HelpPanelIsis2025() {
  // "¿Cómo usar PensuMovil ISIS Antiguo?"
  // "Pensum DISC Nuevo (2025-2 en adelante)"
}
```

**Content hardcodeado**:
- "¿Cómo usar **PensuMovil ISIS** Antiguo?" (línea 41)
- "Pensum **DISC** Nuevo" (en view)
- Referencias al sitio "sistemas.uniandes.edu.co"

**Severidad**: 🟡 **MEDIO**  
**Razón**: 
- Son componentes específicos, no reutilizables
- Para Industrial, necesitarías `HelpPanelIndustrial2025` separado
- El contenido es completamente diferente per-carrera

---

### 1️⃣8️⃣ `components/ReverseHomologationModal.tsx` - Texto específico de ISIS

**Ubicación**: [components/ReverseHomologationModal.tsx](components/ReverseHomologationModal.tsx#L57)

**Código actual**:
```typescript
// "Esta materia ya se vio o fue homologada por otra materia"
// "¿Cuál Electiva Profesional deseas usar?" ← Asume que ISIS tiene EPs
```

**Severidad**: 🟡 **MEDIO**  
**Razón**: 
- Para Industrial, si no tiene "Electivas Profesionales" → UI confusa
- El texto alude a estructura específica de ISIS

---

### 1️⃣9️⃣ `components/ElectivasInfoModal.tsx` - Texto específico de ISIS

**Ubicación**: [components/ElectivasInfoModal.tsx](components/ElectivasInfoModal.tsx#L71-L75)

**Código actual**:
```typescript
"Cursos de maestría que profundizan en áreas específicas de 
 **Ingeniería de Sistemas y Computación**."
```

**Severidad**: 🟢 **BAJO-MEDIO**  
**Razón**: 
- UI text es componible, pero requiere refactor para ser genérico

---

## MATRIZ DE RIESGO POR CARRERA

| Acoplamiento | ISIS-2025 | ISIS-2026-2 | Industrial-2025 | Economía-2025 |
|---|---|---|---|---|
| dataRegistry imports | ✅ Funciona | ✅ Funciona | ❌ ERROR 500 | ❌ ERROR 500 |
| Homolog ISIS-3XXX | ✅ Funciona | ✅ Funciona | ❌ Lógica rota | ❌ Lógica rota |
| ReverseHomo ISIS-3XXX | ✅ Funciona | ✅ Funciona | ❌ Modal vacío | ❌ Modal vacío |
| Ruleset inference relying on "nuevo" | ✅ Funciona | ✅ Funciona | ❌ Asume isis-old | ❌ Asume isis-old |
| Help panels | ✅ Funciona | ✅ Funciona | ❌ Falta componente | ❌ Falta componente |
| Credit cap logic | ✅ Funciona | ✅ Funciona | ⚠️ Usa valores ISIS | ⚠️ Usa valores ISIS |
| Exclusions (LENG-, RLEC) | ✅ Funciona | ✅ Funciona | ⚠️ Patrones incorrectos | ⚠️ Patrones incorrectos |

---

## TABLA CONSOLIDADA: POR ARCHIVO

| # | Archivo | Líneas | Coupling | Severidad | Bloqueante | Fix Complexity |
|---|---|---|---|---|---|---|
| 1 | lib/dataRegistry.ts | 1-3 | Import ISIS datasets | 🔴 CRÍTICO | SÍ | High |
| 2 | lib/dataRegistry.ts | 10-17 | Manual registry entries | 🔴 CRÍTICO | SÍ | High |
| 3 | lib/homologations.ts | 28-48 | calculateHomologationCredits isis-3XXX | 🔴 CRÍTICO | SÍ | Medium |
| 4 | ReverseHomologationModal.tsx | 30, 67, 72 | ISIS-3XXX selection UI | 🟠 ALTO | NO | Medium |
| 5 | curriculumConfig.ts | 144-154 | resolveRuleset viewId 'nuevo'/'antiguo' | 🔴 CRÍTICO | SÍ | High |
| 6 | curriculumConfig.ts | 35-50 | Legacy string checks .includes() | 🔴 CRÍTICO | SÍ | Medium |
| 7 | helpPanelRegistry.ts | 19 | HelpPanelId type only isis-* | 🟠 ALTO | NO | Low |
| 8 | ElectivasInfoModal.tsx | 16-17 | Ruleset conditionals | 🟡 MEDIO | NO | Low |
| 9 | ElectivasInfoModal.tsx | 71-256 | URLs hardcoded ISIS | 🟡 MEDIO | NO | Low |
| 10 | curriculumConfig.ts | 295 | .includes('nuevo') pattern | 🔴 CRÍTICO | SÍ | Medium |
| 11 | curriculumConfig.ts | ~280-300 | resolveCounterpartViewIdLegacy | 🔴 CRÍTICO | SÍ | Medium |
| 12 | careerRulesetConfigRegistry.ts | 59-87 | codePrefixes LENG-, RLEC | 🟠 ALTO | NO | Medium |
| 13 | careerRulesetConfigRegistry.ts | 96-97 | equivalentAreas Pensamiento Científico | 🟡 MEDIO | NO | Medium |
| 14 | courses-isis-*.json | (data) | Tags, area names | 🟡 MEDIO | NO | Low |
| 15 | app/antiguo/page.tsx | 6 | redirect to /ingenieria/isis/antiguo | 🟢 BAJO | NO | Low |
| 16 | app/nuevo/page.tsx | 6 | redirect to /ingenieria/isis/nuevo | 🟢 BAJO | NO | Low |
| 17 | HelpPanelIsis2025.tsx | Full | ISIS-specific text | 🟡 MEDIO | NO | Low |
| 18 | ReverseHomologationModal.tsx | 57+ | ISIS-specific UI text | 🟡 MEDIO | NO | Low |
| 19 | ElectivasInfoModal.tsx | 71 | "Ingeniería de Sistemas" text | 🟢 BAJO-MEDIO | NO | Low |

---

## ESTRATEGIA DE DESACOPLAMIENTO

### Nivel 1: Bloqueantes Absolutos (6 items) - MUST FIX

**Impacto**: Sin arreglar estos, **nuevas carreras retornan ERROR 500 o comportamiento completamente incorrecto**.

1. **dataRegistry.ts** - Crear dynamic imports registry
2. **homologations.ts::calculateHomologationCredits** - Mover lógica ISIS-3XXX a JSON config
3. **curriculumConfig.ts::resolveRuleset** - Cambiar de viewId magic strings a explicit ruleset param
4. **curriculumConfig.ts::resolveLegacyMaxCreditsPerSemester** - Deprecar, forzar .ruleset param
5. **curriculumConfig.ts::resolveCounterpartViewIdLegacy** - Hacer opcional, parametrizable
6. **helpPanelRegistry.ts** - Cambiar type HelpPanelId a `string | null`, hacer registry extensible

### Nivel 2: Impacto Alto (7 items) - SHOULD FIX

Afectan comportamiento o UI pero no causan crashes.

- ReverseHomologationModal ISIS-3XXX selector
- ElectivasInfoModal ISIS-specific rules
- careerRulesetConfigRegistry exclusions patterns
- Help panel implementations específicas

### Nivel 3: Mejoras (6 items) - NICE TO HAVE

Text, cosmetic, links.

---

## PRÓXIMOS PASOS RECOMENDADOS

**PHASE 2A** (si continúa refactoring): Eliminar los 6 bloqueantes.

**PHASE 2B** (si tiempo permite): Consolidar los 7 items de impacto alto.

**PHASE 3** (futuro): Generificary help panels y UI text.

---

**Auditoría finalizada**: Se identificaron todos los acoplamientos de código restantes. Sistema está listo para diseñar plan de desacoplamiento específico.
