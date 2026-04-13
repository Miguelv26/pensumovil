# Ejemplo: Agregar Carrera De Economía

Ejemplo actualizado y alineado al estado real. La carrera de Economía no está incluida en este repo; se usa como referencia.

## 1. Crear datasets

Ruta sugerida:

`data/faculties/ingenieria/economia/`

Archivos mínimos:

- `courses-economia-2024.json`
- `courses-economia-old.json` (si aplica)
- `homologations-economia.json` (si aplica)

## 2. Registrar carrera en el catálogo

Editar `data/faculties/index.json`:

1. Agregar carrera `economia` en `faculties[].careers[]`.
2. Definir vistas `coursemap` y, si aplica, `homologations`.
3. Definir/usar rulesets correspondientes.

## 3. Registrar datasets en código

Editar `lib/dataRegistry.ts`:

1. Importar los JSON nuevos.
2. Agregar entradas en `coursesFiles`.
3. Agregar entradas en `homologationsFiles` si aplica.

## 4. Validar

```bash
npm run build
npm run test:run
```

Probar rutas:

- `/ingenieria/economia/2024`
- `/ingenieria/economia/antiguo` (si existe)
- `/ingenieria/economia/homologaciones` (si existe)

## Nota

Este mismo patrón es compatible con las rutas canónicas del repositorio como `ingenieria/isis/2025` e `ingenieria/iqui/2026-diferencial`.
