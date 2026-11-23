# Quick Start

## 1. Instalar

```bash
npm install
```

## 2. Ejecutar en local

```bash
npm run dev
```

Abrir: `http://localhost:3000`

## 3. Rutas recomendadas para validar

- `http://localhost:3000/ingenieria/isis/2025`
- `http://localhost:3000/ingenieria/isis/2026`
- `http://localhost:3000/ingenieria/isis/antiguo`
- `http://localhost:3000/ingenieria/isis/homologaciones`
- `http://localhost:3000/ingenieria/iqui/2026-diferencial`
- `http://localhost:3000/ingenieria/civil/2026` (ejemplo de una carrera de vista única, sin homologaciones — de las otras 7 registradas además de ISIS/IQUI)
- `http://localhost:3000/derecho/derecho/2026` (carrera importada; exenta de Constitución y Democracia)
- `http://localhost:3000/medicina/medicina/2026` (12 semestres, tope de créditos propio)
- `http://localhost:3000/artehum/musica` (selector con 18 vistas de concentración)

Lista completa siempre actualizada: `data/faculties/index.json`.

## 4. Correr el linter

```bash
npm run lint
```

## 5. Validar build de producción

```bash
npm run build
```

## 6. Ejecutar pruebas

```bash
npm run test:run
```

## Si vas a tocar datos o configuración

1. Revisa `AGREGAR_CARRERA.md`.
2. Valida `npm run build`.
3. Prueba al menos una ruta canónica y una legacy.
