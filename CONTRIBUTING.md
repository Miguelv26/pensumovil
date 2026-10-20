# Cómo contribuir a PensuMovil

## Corregir un pensum (sin programar)

1. Abre tu carrera en la página y usa **Editar pensum** para dejarla como debería ser.
2. Pulsa **Proponer a todos**, escribe la fuente (link al pensum oficial o al catálogo) y abre la propuesta en GitHub.
3. Un bot valida los cambios y abre un pull request. Si reporta un error, edita el issue y lo vuelve a revisar.

Necesitas una cuenta de GitHub. Si no tienes, usa el botón **Dudas / Sugerencias** de la página.

## Agregar una carrera nueva

Sigue [`AGREGAR_CARRERA.md`](./AGREGAR_CARRERA.md). Antes de abrir el PR corre:

```bash
npm run lint
npm run test:run
npm run build
```

`allRegisteredDatasets.test.ts` y `generaleducationcompliance.test.ts` validan el JSON y los requisitos de grado.
