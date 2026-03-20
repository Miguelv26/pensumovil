# 🎯 Checklist de próximos pasos

**Estado actual**: PASO 4 implementado y verificado ✅  
**Build**: Passing (19 rutas, sin errores) ✅  
**Compatibilidad**: 100% backward compatible ✅  

---

## Resumen: De 19 acoplamientos a 10 pendientes

```
ANTES auditoría:
  19 ACOPLAMIENTOS ESPECÍFICOS A ISIS

DESPUÉS PASO 4:
  ✅ 3 RESUELTOS (ruleset, counterpart, rulesets mapping)
  🟡 6 PARTIAL (base lista, falta integración)
  🔴 10 PENDIENTES (requieren refactor separado)
```

---

## 🔴 HIGH PRIORITY (Bloquean nuevas carreras)

### [PENDING-1] dataRegistry: hardcoded imports

**Archivo**: lib/dataRegistry.ts  
**Problema**:
```typescript
// Lineas 15-30
import isisCoursesOld from '@/data/ingenieria/isis/courses-isis-old.json'
import isisCourses2025 from '@/data/ingenieria/isis/courses-isis-2025.json'
import isisCourses2026 from '@/data/ingenieria/isis/courses-isis-2026.json'

// Luego usado:
const courses = (() => {
  if (coursemapKey.includes('2026')) return isisCourses2026
  if (coursemapKey.includes('nuevo')) return isisCourses2025
  if (coursemapKey.includes('antiguo')) return isisCoursesOld
  return isisCoursesOld
})()
```

**Impacto**: Para agregar Economía, necesitaríamos:
```typescript
import econCourses2024 from '@/data/ingenieria/economia/courses-economia-2024.json'
import econCoursesOld from '@/data/ingenieria/economia/courses-economia-old.json'
```

**Solución**: Dynamic imports basados en catálogo
```typescript
// NEW: Usar resolver para obtener path del archivo
const viewDef = resolveCatalogView(faculty, career, viewId)
const coursesPath = `/data/${faculty}/${career}/${viewDef.file}`
const courses = await import(coursesPath)
```

**Esfuerzo**: BAJO (2 funciones nuevas)  
**Riesgo**: BAJO (imports dinámicos ya en codebase)  
**Bloqueador**: SÍ (sin esto dataRegistry no escala)  

---

### [PENDING-2] isis-3XXX pattern matching en homologations

**Archivo**: lib/homologations.ts  
**Problema**:
```typescript
// Linea ~180
if (oldCourseCode.startsWith('ISIS-3')) {
  // Special credit logic para 3000-series
  // ...
}
```

**Impacto**: Homologaciones de Economía no pueden usar lógica especial sin hardcoding `ECO-3` checks.

**Solución**: Usar ruleset + metadata declarativa
```typescript
// NEW: En catálogo definir rulesets con reglas
{
  "ruleset": "economia-2024",
  "rules": {
    "threeHundredSeriesPattern": "ECO-3",
    "specialCreditMultiplier": 1.0
  }
}

// En homologations:
const view = resolveCatalogView(...)
const rules = resolveRulesForRuleset(view.ruleset)
if (oldCourseCode.startsWith(rules.threeHundredSeriesPattern)) {
  // Lógica especial basada en metadata
}
```

**Esfuerzo**: MEDIO (refactor de la lógica de rules, ~50 líneas)  
**Riesgo**: MEDIO (toca lógica sensible de homologaciones)  
**Bloqueador**: SÍ (son críticas para conversión de notas)  

---

### [PENDING-3] datasetValidation: Hardcoded validaciones por carrera

**Archivo**: lib/datasetValidation.ts  
**Problema**:
```typescript
// Linea ~20
if (careerKey.includes('isis')) {
  // Validaciones específicas para ISIS
  validateCourseCodeFormat('ISIS-XXXX')
  validateCredits(isisRules)
}
```

**Impacto**: Validaciones de Economía requierden duplicar código.

**Solución**: Validaciones en metadatos del catálogo
```typescript
{
  "ruleset": "economia-2024",
  "validation": {
    "courseCodePattern": "ECO-\\d{4}",
    "creditRange": [1, 6],
    "prerequisiteFormat": "string[]"
  }
}

// En datasetValidation:
const rules = resolveRulesForRuleset(viewDef.ruleset)
validateCourseCodeFormat(rules.validation.courseCodePattern)
```

**Esfuerzo**: BAJO (1-2 funciones)  
**Riesgo**: BAJO (no toca lógica crítica)  
**Bloqueador**: NO (pero mejora robustez)  

---

## 🟡 MEDIUM PRIORITY (Mejoran mantenibilidad)

### [PARTIAL-1] ViewRegistry: storageKey.includes() checks

**Archivo**: lib/viewRegistry.ts  
**Problema**:
```typescript
const viewData = (() => {
  const key = storageKey
  
  if (key.includes('ingenieria') && key.includes('isis') && key.includes('nuevo')) {
    return { kind: 'coursemap', isReference: true }
  }
  
  if (key.includes('nuevo')) {
    return { kind: 'coursemap', isReference: true }
  }
  
  return { kind: 'coursemap', isReference: false }
})()
```

**Impacto**: Lógica frágil, rompe con nuevas carreras.

**Solución** (ya preparada en PASO 4):
```typescript
// ANTES: Usar storageKey string parsing
// AHORA: Usar resolver
const faculty = storageKey.split('-')[0]  // Hack!
const career = storageKey.split('-')[1]   // Hack!
const view = resolveCatalogView(faculty, career, viewId)

const viewData = {
  kind: view.kind,
  isReference: view.isReferenceCurriculum
}
```

**Esfuerzo**: BAJO (replace ViewRegistry logic)  
**Riesgo**: BAJO (cambio directo, no fallbacks complejos)  
**Bloqueador**: NO (mejora pero no bloquea)  
**Status**: 🟡 PARTIAL (base en resolver lista, falta migración)

---

### [PARTIAL-2] PensumShell: if(isis) checks para help panels

**Archivo**: components/PensumShell.tsx  
**Problema**:
```typescript
let HelpPanel = null
if (storageKey.includes('isis')) {
  if (storageKey.includes('antiguo')) {
    HelpPanel = HelpPanelIsisOld
  } else {
    HelpPanel = HelpPanelIsis2025
  }
}
```

**Solución** (ya preparada en PASO 4):
```typescript
// Usar registro centralizado (NEW)
const HelpPanelRegistry = {
  'isis-2025-reformed': HelpPanelIsis2025,
  'isis-old': HelpPanelIsisOld,
  'economia-2024-reformed': HelpPanelEconomia2024,
  // ... extensible
}

const HelpPanel = HelpPanelRegistry[helpPanelId] || null
```

**Esfuerzo**: BAJO (registrar componentes)  
**Riesgo**: BAJO (clean registry pattern)  
**Bloqueador**: NO (pero necesario para UX escalable)  
**Status**: 🟡 PARTIAL (pattern listo, falta consumo)

---

### [PARTIAL-3] HomologationsViewer: nested conditionals

**Problema**: Componente asume isis siempre, no adapta a other careers.

**Solución**: Propagar helpPanelId desde config.

**Esfuerzo**: BAJO  
**Status**: 🟡 PARTIAL

---

## 🟢 LOW PRIORITY (Cosmético / Futuro)

### [PENDING-4] Help panel IDs hardcoding

**Archivo**: Múltiples componentes  
**Problema**: Referencias directas a 'isis-old', 'isis-2025'  
**Solución**: Leer de catálogo siempre  
**Status**: Bajo impacto, refactor cuando se toque.

---

### [PENDING-5 a 10] Otros

- Storage key parsing (splits por '-')
- Course code prefix checks
- Ruleset derivation en servicios
- Etc.

---

## 📊 Matriz: Priorización

| ID | Nombre | Tipo | Esfuerzo | Riesgo | Bloquea | Próximo |
|---|---|---|---|---|---|---|
| PENDING-1 | dataRegistry dynamic imports | CRITICAL | BAJO | BAJO | **SÍ** | 🏃 |
| PENDING-2 | Homologations rules refactor | CRITICAL | MEDIO | MEDIO | **SÍ** | 🏃 |
| PARTIAL-1 | ViewRegistry migration | HIGH | BAJO | BAJO | NO | ⏭️ |
| PARTIAL-2 | Help panel registry | HIGH | BAJO | BAJO | NO | ⏭️ |
| PENDING-3 | Dataset validation | MEDIUM | BAJO | BAJO | NO | 📅 |
| PENDING-4+ | Otros | LOW | - | - | NO | 🗓️ |

---

## 🎬 Plan de ejecución recomendado

### SEMANA 1: Desbloquear extensibilidad

**Objetivo**: Sistema completamente libre de datalayout hardcoding.

#### [1.1] PENDING-1: Dynamic imports en dataRegistry
**Versión**: PASO 5A  
**Duración**: 2 horas  
**Steps**:
1. Crear función `resolveDatasetPath(faculty, career, viewId)` en resolver
2. Refactorizar dataRegistry para usar imports dinámicos
3. Test: Agregar Economía, verificar que cursos cargan
4. Build + verify todas 22 rutas (ISIS + Economía)

**Validación**:
```bash
npm run build
# Esperar: 22 rutas (ISIS 6 + Economía 3 + legacy/other)
```

**Resultado**: Cualquier carrera nueva carga sus datos automáticamente.

---

#### [1.2] PENDING-2: Homologations rule engine
**Versión**: PASO 5B  
**Duración**: 3 horas  
**Steps**:
1. Extender catálogo con `rules` metadata per ruleset
2. Crear `reverseRulesetForRuleset(rulesetId)` en resolver
3. Refactorizar `isis-3XXX` checks a usar ruleset metadata
4. Test: Homologaciones de ISIS + Economía funcionan

**Validación**:
```bash
# Manual test
npm run dev
# Visit /ingenieria/isis/homologaciones
# Verify créditos calculados correctly
# Cambiar a /ingenieria/economia/homologaciones
# Verify con metadata economia-2024 rules
```

**Resultado**: Lógica de homologaciones es declarativa, no hardcoded.

---

### SEMANA 2: Mantenibilidad

**Objetivo**: Código más limpio, menos condicionales.

#### [2.1] PARTIAL-1 + PARTIAL-2: Migrate ViewRegistry y Help panels
**Versión**: PASO 6  
**Duración**: 2 horas  
**Steps**:
1. Migrar ViewRegistry a usar resolver en lugar de storageKey parsing
2. Crear HelpPanelRegistry centralizado en components/help/
3. Migrate PensumShell a usar registry
4. Remove if(isis) checks

**Validación**:
```bash
npm run build && npm run dev
# Todas las routes siguen prerendiendo
# Help panels muestran correvtamente
```

**Resultado**: Help panels registrados, no hardcoded.

---

### SEMANA 3+: Validaciones y extensibilidad futura

#### [3.1] PENDING-3: Dataset validation en metadata
**Versión**: PASO 7  
**Duración**: 1 hora  

**Resultado**: Validaciones declarativas por ruleset.

---

## ✅ Checklist final para hoy (PASO 4)

- [x] Build passing (npm run build)
- [x] 19 rutas prerendered
- [x] Zero TypeScript errors
- [x] createCurriculumConfig aceptando faculty/career
- [x] careerCatalogResolver creado con 8 funciones
- [x] Fallbacks legacy intactos
- [x] Documentación: PASO_4_CAREER_DEFINITION_RESOLVER.md
- [x] Documentación: ARQUITECTURA_EVOLUCION.md
- [x] Documentación: EJEMPLO_AGREGAR_CARRERA_ECONOMIA.md
- [x] Checklist de próximos pasos (este archivo)

---

## 🕐 Orden recomendado de próximas sesiones

1. **Session N+1** (2-3 horas): PASO 5A + 5B (desbloquear extensibilidad completa)
2. **Session N+2** (1-2 horas): PASO 6 (limpiar ViewRegistry + Help panels)
3. **Session N+3** (1 hora): PASO 7 (validaciones declarativas)
4. **Session N+4+**: Test con carrera nueva (Economía o Industrial)

**Resultado final**: Sistema completamente declarativo, 0 hardcoding específico a carrera.

---

## 📚 Documentos de referencia

**Auditoría (original)**: AUDITORIA_ARQUITECTURA.md (3800+ líneas, 19 acoplamientos)  
**PASO 4 (completado)**: PASO_4_CAREER_DEFINITION_RESOLVER.md (este doc)  
**Evolución**: ARQUITECTURA_EVOLUCION.md (cómo llegamos aquí)  
**Ejemplo práctico**: EJEMPLO_AGREGAR_CARRERA_ECONOMIA.md (Economía como case study)  
**Próximos pasos**: Este archivo (CHECKLIST_PROXIMOS_PASOS.md)

---

**Nota para próxima sesión**: El codbase está en estado limpio (PASO 4 completo). PASO 5A/5B desbloquean completamente el sistema para múltiples carreras.
