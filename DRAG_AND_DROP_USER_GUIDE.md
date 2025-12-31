# 🎯 Guía de Uso: Drag & Drop en PensuMovil

## ¿Qué es lo nuevo?

Ahora puedes **reorganizar tu pensum visualmente** sin afectar el pensum oficial. Tus cambios se guardan automáticamente en tu navegador.

---

## 📍 Dónde está el drag & drop

### Vista Principal
Verás los semestres organizados en una **cuadrícula de tarjetas**:
- **Escritorio (1400px+)**: 3 columnas (Sem 1-3, 4-6, 7-8+)
- **Tablet (768px)**: 2 columnas
- **Móvil**: 1 columna

Cada semestre muestra:
- Nombre del semestre
- Total de créditos en ese semestre
- Lista de cursos

---

## 🎮 Cómo Arrastar un Curso

### Paso 1: Encontrar el Handle
En la **esquina superior derecha** de cada tarjeta de curso, verás este ícono:
```
  ⋮
```
(Tres puntos verticales)

### Paso 2: Iniciar el Drag
1. **Haz clic** en el ícono ⋮
2. **Mantén presionado** (0.3 segundos de gracia)
3. Comienza a **mover el mouse**

La tarjeta cambiará:
- Opacidad 60% (semitransparente)
- Sombra más fuerte
- Borde punteado azul

### Paso 3: Soltar en Destino
- **Dentro del mismo semestre**: Cambia el orden
- **En otro semestre**: Mueve el curso

Cuando pasas sobre un semestre, verá:
- Fondo azul claro (indigo-50)
- Ring azul brillante alrededor

Suelta el mouse en la zona azul para **confirmar el cambio**.

---

## 💡 Qué Cursos Puedo Mover

### ✅ Puedo mover:
- Cursos normales (MATE-1001, ISIS-2201, etc.)
- Cualquier curso que tenga un ícono ⋮

### ❌ NO puedo mover:
- Electivas y opcionales (?, CLE-, ELEC-PROF-, EP-)
- Cursos genéricos (con "XXXX" en el código)
- Cursos adicionales (Precálculo, etc.)

---

## 🔄 Restablecer Orden

¿Cometiste un error? No hay problema.

En el **panel izquierdo** (PensuMovil):

1. Busca el botón **"Restablecer orden"** (azul claro)
2. Haz clic
3. Tu pensum vuelve al layout oficial

✨ Esto **NO borra** tu progreso de cursos completados, solo resetea el orden.

---

## 💾 ¿Se Guarda Automáticamente?

**Sí, totalmente automático.**

Cada vez que sueltas un curso:
1. Se guarda en localStorage de tu navegador
2. Cierra la página → abre de nuevo
3. Tu personalización está intacta

Cada pensum (antiguo y nuevo 2025) tiene su propio layout guardado.

---

## 📊 Cálculo de Créditos

El total de créditos **por semestre** se recalcula automáticamente:

- Si mueyes "Física" (3 cr) de Sem 2 a Sem 5
- Sem 2: pierde 3 créditos
- Sem 5: gana 3 créditos
- El **total general** (134 cr) no cambia

---

## 🎨 Visual Feedback

### Estado Normal
Tarjeta azul claro o blanca, sombra suave

### Hovering (pasando mouse)
- Tarjeta sube ligeramente (-2px)
- Sombra más fuerte
- Cursor cambia a "grab" (manita)

### Dragging (arrastrando)
- Opacidad 60% (semitransparente)
- Sombra muy fuerte (shadow-2xl)
- Borde punteado azul
- Z-index elevado (aparece "encima")

### Drop Zone (semestre destino)
- Fondo azul-indigo claro
- Ring azul brillante 2px
- Animación suave

---

## 📱 En Móvil

El drag & drop funciona igual en móvil:
1. Toca el ícono ⋮ (long press 0.3s)
2. Arrastra hacia arriba/abajo
3. Suelta en el semestre destino

⚠️ **Nota**: En móvil solo ves 1 semestre a la vez (scroll vertical).

---

## ❓ Preguntas Frecuentes

### ¿Afecta al pensum oficial?
**No.** Solo es una visualización personalizada para TI. El pensum en el servidor no cambia.

### ¿Se sincroniza en múltiples dispositivos?
**No.** Se guarda solo en este navegador/dispositivo.

### ¿Puedo exportar mi layout customizado?
Por ahora no, pero esto puede ser una característica futura. Se guarda en localStorage.

### ¿Qué pasa si dejo un curso incompleto en otro semestre?
No hay restricción. Los requisitos siguen siendo los mismos del pensum base.
- Si "Cálculo 3" necesita "Cálculo 2", seguirá necesitándolo aunque lo muevas.

### ¿Puedo deshacer cambios?
Usa el botón **"Restablecer orden"** para volver al estado oficial.
No hay undo gradual, es todo-o-nada.

---

## 🚨 Problemas Comunes

### No puedo arrastrar un curso
- ¿Tiene el ícono ⋮? Si no, no es draggable (es opcional/electiva)
- ¿Hiciste clic exactamente en el ⋮? Intenta de nuevo
- ¿El navegador soporta drag & drop? (Chrome, Safari, Firefox → sí)

### El curso se quedó en el lugar original
Significa que lo soltaste fuera de un semestre válido. Intenta de nuevo dentro de la zona azul.

### El layout no se guarda
- ¿Está habilitado localStorage? (Settings → Cookies/Storage)
- ¿Tienes espacio en disco? (poco probable)

---

## 🎓 Casos de Uso

### Caso 1: Adelantar un curso
```
Tomas Cálculo 3 en verano (antes de lo previsto)
Arrastra de Sem 4 a Sem 3
Panel muestra: Sem 3 ahora con 1 crédito extra
```

### Caso 2: Reorganizar por tema
```
Quieres ver todos los "Sistemas" juntos
Mueve ISIS-2201, ISIS-3202, ISIS-3203 al mismo semestre
Visualización: todos en Sem 5 (aunque por defecto están en 5, 6, 7)
```

### Caso 3: Probar una alternativa
```
¿Qué pasa si hago Bases de Datos antes de Algoritmos?
Mueve MATE-2222 antes de MATE-1999
El sistema NO lo bloquea (es una vista, no validación)
Pero verás en el panel que "Algoritmos" dice que necesita "Bases de Datos"
```

---

## 🔐 Privacidad

Tu layout **solo se guarda localmente** en tu navegador:
```javascript
localStorage['prereq-radar-layout-courses-2025']
localStorage['prereq-radar-layout-courses-old']
```

No se envía a ningún servidor. Tú tienes el control total.

---

**¡Disfruta reorganizando tu pensum!** 🎉
