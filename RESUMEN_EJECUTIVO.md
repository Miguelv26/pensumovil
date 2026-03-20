# RESUMEN EJECUTIVO - AUDITORÍA PENSUMOVIL

**Fecha**: 19 de Marzo de 2026 | **Estado**: ✅ Auditoría Completada

---

## 🎯 TL;DR (Too Long; Didn't Read)

| Aspecto | Estado | Recomendación |
|--------|--------|---------------|
| **Funcionalidad Actual** | ✅ Excelente | Mantener y mejorar |
| **Escalabilidad** | ❌ Bloqueada | Refactorizar ANTES de agregar facultad |
| **Código Limpio** | 🟡 Aceptable | Legacy routes deben desaparecer |
| **Type Safety** | 🟡 Parcial | Hardcodes en strings y números |
| **Documentación** | ❌ Inexistente | Crear CONTRIBUTIN.md + ARCHITECTURE.md |
| **Testing** | ❌ No visible | Agregar to do post-refactor |

---

## 📊 HALLAZGOS PRINCIPALES

### 1. HARDCODES ENCONTRADOS (5)

```
🔴 CRÍTICO:   lib/dataRegistry.ts       - Imports de ISIS hardcodeados
🔴 CRÍTICO:   lib/homologations.ts      - Reglas de ISIS-3XXX codificadas
🟠 ALTO:      components/PensumShell    - Detección por string "nuevo"
🟠 ALTO:      components/CourseMap      - Imports diretos de /data
🟠 ALTO:      data/faculties/index.json - Vista 'homologaciones' assumida
```

### 2. RUTAS MUERTAS (4)

```
app/antiguo/           → Redirect (puede eliminarse)
app/nuevo/             → Redirect (puede eliminarse)
app/homologaciones/    → Redirect (puede eliminarse)
app/pensumovil/        → Duplicate home (puede eliminarse)
```

### 3. ARCHIVOS FRÁGILES (3)

| Archivo | Riesgo | Por Qué |
|---------|--------|--------|
| dataRegistry.ts | 🔴 CRÍTICO | Si cambias path en /data/, compilation error |
| homologations.ts | 🔴 CRÍTICO | Regla credit (4→3) hardcodeada, no configurable |
| PensumShell.tsx | 🟠 ALTO | Help panel picker es string-based, no type-safe |

---

## 💡 RECOMENDACIÓN TOP 3

### 1. FASE 1: Cleanup (2-3h) - SAFE ✅
```
❌ Eliminar /antiguo, /nuevo, /homologaciones, /pensumovil
📝 Crear HARDCODES.md documentando qué está hardcodeado
✅ Beneficio: Menos confusion, más claro cuál es "la ruta"
```

### 2. FASE 2: Registries (3-4h) - REVERSIBLE 
```
✨ Help Panel Registry (lib/helpPanelRegistry.ts) → type-safe
📦 Consolidar homologations resolver → una place to change
🧹 Sacar imports directos de CourseMap → más puro
✅ Beneficio: Código más escalable, 0 lógica afectada
```

### 3. FASE 3: Document (1h) - ESSENTIAL
```
📚 CONTRIBUTING.md → "Cómo agregar nueva facultad"
🏗️ ARCHITECTURE.md → Diagramas y flujos
✅ Beneficio: Próximo dev entiende sin hacer reverse engineering
```

---

## 📈 IMPACTO POR ESCENARIO

### Escenario A: "Quiero agregar Ingeniería Industrial"

**Hoy** (con hardcodes):
1. Editar `lib/dataRegistry.ts` (2 imports + 2 entries)
2. Editar `data/faculties/index.json` (agregar career + vistas)
3. Crear archivos JSON (courses, homologations)
4. Testing de rutas dinámicas
⏱️ **Tiempo**: 30-45 min | **Riesgo**: 🟠 MEDIO (pueden olvidar registros)

**Después del refactor** (con Help Panel Registry):
1. Crear archivos JSON
2. Editar `data/faculties/index.json`
3. ~~Editar código~~
⏱️ **Tiempo**: 20-30 min | **Riesgo**: 🟢 BAJO

---

### Escenario B: "Las reglas de homologación cambiaron"

**Hoy** (hardcoded en homologations.ts):
1. Encontrar `calculateHomologationCredits()` en lib/homologations.ts
2. Editar strings y lógica
3. Testing y verificación
⏱️ **Tiempo**: 15-20 min | **Riesgo**: 🔴 ALTO (código es frágil)

**Después del refactor** (data-driven):
1. Editar JSON config de homologations
2. Lógica se actualiza automáticamente
⏱️ **Tiempo**: 5 min | **Riesgo**: 🟢 BAJO

---

## 🔍 ANÁLISIS POR ARCHIVOS

### Top 5 Archivos Críticos

| Archivo | Lineas | Complejidad | Deuda |
|---------|--------|-------------|-------|
| components/CourseMap.tsx | ~1500 | 🔴 MUY ALT | 🟡 MEDIA (puede dividirse) |
| lib/dataRegistry.ts | ~20 | 🟡 MEDIA | 🔴 ALTA (hardcodes) |
| lib/graph.ts | ~150 | 🟢 BAJA | ✅ NINGUNA (limpio) |
| lib/storage.ts | ~120 | 🟢 BAJA | ✅ NINGUNA (limpio) |
| lib/homologations.ts | ~50 | 🟡 MEDIA | 🔴 ALTA (reglas) |

### Archivos "Limpios" (Sin problemas)
- ✅ types.ts (puro, definitivo)
- ✅ graph.ts (lógica correcta)
- ✅ storage.ts (localStorage bien usado)
- ✅ useCourseLayout.ts (complejo pero estable)
- ✅ catalog.ts (metadata reader, simple)

---

## 📋 CHECKLIST RÁPIDO

**Antes de agregar facultad NUEVA:**
- [ ] ¿Tengo acceso a código y puedo editar dataRegistry.ts?
- [ ] ¿He creado los archivos JSON (courses + homologations)?
- [ ] ¿He actualizado index.json?
- [ ] ¿Compila sin errores (npm run build)?
- [ ] ¿Funcionan todas las rutas dinámicas?
- [ ] ¿Help panel aparece para nuevo pensum?

**Antes de cambiar RULES (créditos, prerequisitos):**
- [ ] ¿Es regla específica de una facultad o genérica?
- [ ] ¿Está en JSON config o en código?
- [ ] ¿Afecta a calcCourseStatuses() o calculateHomologationCredits()?
- [ ] ¿He auditado localStorage para inconsistencias?

---

## 🚀 PRÓXIMOS PASOS ORDENADOS

```mermaid
graph TD
    A["AUDITORÍA COMPLETADA<br/>(Hoy)"] --> B["FASE 1: Cleanup<br/>(2-3h)"]
    B --> C{¿Hay otra facultad<br/>planeada?}
    C -->|SÍ| D["FASE 2: Registries<br/>(3-4h)"]
    C -->|NO| E["Documentar +<br/>Tomar café"]
    D --> F["FASE 3: Refactor<br/>Components<br/>(4-6h)"]
    F --> G["PHASE 4: Docs<br/>(1-2h)"]
    G --> H["✅ Listo para<br/>scale"]
```

---

## 📞 PREGUNTAS CLAVE ANTES DE ACTUAR

1. **¿Próxima facultad?** → Afecta plan de refactor
2. **¿Pensum cambia frecuente?** → Afecta cómo configurar rules
3. **¿Hay tests e2e hoy?** → Debo ejecutarlos post-refactor
4. **¿API backend eventualmente?** → Afecta dataRegistry.ts
5. **¿Usuarios confieren data en localStorage > 1 semana?** → Afecta schema

---

## 📍 DOCUMENTOS ENTREGADOS

1. **AUDITORIA_ARQUITECTURA.md** (Este archivo)
   - Mapa de arquitectura
   - Identificación de hardcodes
   - Análisis de dependencias
   - Tabla de riesgos

2. **GUIA_INTERVENCIONES.md**
   - Orden recomendado PASO A PASO
   - Qué código cambiar
   - Criterios de éxito
   - Timeline estimado

3. **HARDCODES.md** (Para crear)
   - Lista de qué está hardcodeado
   - Por qué es riesgoso
   - Cómo arreglarlo

---

## ✅ VERIFICACIÓN FINAL

Después de esta auditoría, confirmar:
- [x] Código compilable y funcional
- [x] Todos los hardcodes identificados
- [x] Rutas legacy mapeadas
- [x] Dependencias graficadas
- [x] Riesgos cuantificados
- [x] Plan de intervención entregado

---

## 🎓 CONCLUSIÓN

**PensuMovil** está bien construido PARA ISIS, pero **no es escalable**. 

Los 5 hardcodes identificados no son bugs—son **decisiones de diseño que funcionan**. El reto es que cada decisión fue "optimizada para una facultad".

Para agregar otra facultad de forma **sustentable**, necesitas:
1. ✅ Eliminar rutas legacy (PHASE 1)
2. ✅ Crear registries type-safe (PHASE 2)
3. ✅ Documentar patrones (PHASE 4)

**Costo total**: 10-15h de desarrollo (repartido)  
**ROI**: Próxima facultad tarda 30min en lugar de 1h

---

## 🔗 RELACIONADOS EN CODEBASE

- Leer: `/memories/session/auditoria-pensumovil.md` (análisis técnico detallado)
- Leer: `GUIA_INTERVENCIONES.md` (paso a paso de refactor)
- Leer: `README.md` (descripción del proyecto, actualizar si es necesario)

---

**Generada por**: Auditoría Automática  
**Versión**: 1.0  
**Próxima revisión**: Después de PHASE 1

