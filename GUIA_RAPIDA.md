# Guía Rápida - Pensu Móvil

## 🎯 ¿Qué es Pensu Móvil?

Una herramienta interactiva que te ayuda a:
- Visualizar tu plan de estudios semestre por semestre
- Reordenar cursos arrastrándolos (sin afectar el pensum oficial)
- Seguir tu progreso en créditos completados
- Gestionar homologaciones entre planes de estudio

## 🚀 Primeros Pasos

### 1. Elige tu Plan
- Al abrir la app, selecciona entre **Pensum Antiguo** o **Pensum 2025**
- Se cargarán todos tus datos guardados automáticamente

### 2. Marca tu Progreso
```
Haz clic en un curso AZUL para marcarlo como completado
- El curso se pondrá VERDE
- Se desbloquearán automáticamente los cursos que dependían de él
- Se guardan tus cambios automáticamente
```

## 🎮 Funciones Principales

### Arrastra y Suelta (Drag & Drop)

**¿Por qué arrastar cursos?**
- Personalizar tu plan de estudios
- Reorganizar la carga académica entre semestres
- Experimentar diferentes órdenes sin afectar el pensum oficial

**¿Cómo hacerlo?**
1. Busca el ícono **⋮** en cada curso
2. Presiona y arrastra hacia otro semestre
3. Suelta cuando llegues al destino

**⚠️ Importante: Validación de Prerrequisitos**
- No puedes mover un curso a un semestre ANTES de sus requisitos previos
- Ejemplo: Si "Algoritmos" requiere "Programación" (Sem 2), no puedes poner Algoritmos en Sem 1
- Los cursos CBU, CLE, ELEC y EP pueden moverse libremente

### Panel Flotante de Créditos

En la **esquina inferior izquierda** verás un panel que muestra:

| Información | Descripción |
|-------------|-------------|
| **Créditos** | Cuántos créditos completaste vs el total |
| **Barra de progreso** | Visualización del porcentaje completado |
| **Colapsar** | Haz clic en X para mostrar solo el número de créditos |

### Homologaciones

Haz clic en el botón **"Homologaciones"** en la barra superior para abrir un modal con:

**Cursos Adicionales**
- Marca cursos que completaste fuera del plan actual
- Homologa cursos para que cuenten en tu progreso
- Sus créditos se suman al total

**Materias Homologables del Pensum**
- Cursos del plan actual que equivalen a cursos del plan antiguo
- Útil si cambiaste de pensum
- Expande cada sección para ver detalles y elegir homologaciones

### Dudas sobre Electivas

El botón **"Dudas sobre electivas"** en la barra superior te lleva a:
- Información oficial sobre CLE (Cursos de Libre Elección)
- Guía de electivas profesionales
- Enlaces a recursos de la universidad

## 📊 Significado de Colores

| Color | Significado | Acción |
|-------|-----------|--------|
| 🟢 Verde | Ya completado | Puedes desmarcar si es necesario |
| 🔵 Azul | Disponible | Haz clic para marcar como completado |
| ⚪ Gris | Bloqueado | Completa sus requisitos primero |
| 🟡 Amarillo | Electiva completada | Confirmada como Electiva Profesional |

## 🎓 Tipos de Cursos

| Tipo | Símbolo | Características |
|------|---------|-----------------|
| CBU | - | Curso Base Universitario, puede moverse libremente |
| CLE | C | Cuenta como Lengua Extranjera |
| ELEC | E | Cuenta como Electiva Profesional |
| EP | EP | Electiva Profesional especializada |
| Opcional | ? | Elige entre opciones, selecciona cómo contar |

## 💾 Guardado Automático

- Todos tus cambios se guardan automáticamente
- Los datos se guardan en tu navegador (sin necesidad de servidor)
- Si cambias de navegador o eliminas cookies, pierdes el progreso
- Puedes hacer backup anotando tu progreso

## ❓ Preguntas Frecuentes

**P: ¿Puedo cambiar de pensum?**
A: Sí. El botón "Pensum" te lleva de vuelta al selector. Tu progreso se guarda por pensum.

**P: ¿Qué pasa si muevo un curso por error?**
A: Usa el botón "Restablecer orden" para volver al layout original. Tu progreso de completados se mantiene.

**P: ¿Puedo ver un gráfico de mis cursos?**
A: Por ahora, la app muestra los semestres en orden horizontal. Puedes desplazarte hacia los lados.

**P: ¿Funciona en el celular?**
A: Sí. La app es completamente responsive. En pantallas pequeñas, las homologaciones aparecen arriba.

**P: ¿Puedo descargar mis datos?**
A: No por ahora, pero tus datos están guardados en localStorage de tu navegador. Mantén la sesión activa.

## 🛠️ Atajos Útiles

| Acción | Método |
|--------|--------|
| Mostrar/ocultar info | Click en botón "Info" |
| Cambiar pensum | Click en botón "Pensum" |
| Limpiar todo | Click en "Limpiar todos" en el panel |
| Desplazarse horizontalmente | Rueda del mouse o teclado flechas |
| Desplazarse verticalmente | Rueda del mouse o arrastrar scroll |

## 📱 Consejos para Móvil

1. **Gira tu pantalla a horizontal** para ver más semestres a la vez
2. **Usa dos dedos** para desplazarte con precisión
3. El panel de homologaciones aparece arriba - **desplázate hacia abajo** para verlo
4. Los botones están optimizados para toques

## 🔗 Recursos

- [README.md](README.md) - Documentación técnica completa
- [HOW_IT_WORKS.md](HOW_IT_WORKS.md) - Explicación de la arquitectura
- [PROJECT_COMPLETE.md](PROJECT_COMPLETE.md) - Historia del proyecto

---

**¡Listo!** Ya conoces lo básico. Explora la app y personaliza tu plan de estudios.
