# Resumen Ejecutivo

## Estado actual del proyecto

- Aplicación funcional para planificación curricular.
- Build y rutas estáticas funcionando.
- Arquitectura basada en catálogo + datasets JSON + configuración curricular.

## Lo más importante para mantenimiento

1. Al cambiar datos, actualizar también `dataRegistry.ts`.
2. Al tocar homologaciones, validar cálculos y flujos en UI.
3. Al tocar `CourseMap`, acompañar con pruebas y validación manual.

## Indicador operativo recomendado

Siempre cerrar cambios con:

```bash
npm run build
npm run test:run
```

## Documentos fuente

- `README.md`
- `AGREGAR_CARRERA.md`
- `MAPA_RAPIDO.md`
- `CHECKLIST_PROXIMOS_PASOS.md`
