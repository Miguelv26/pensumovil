# Guia de Succion de Electivas Reguladas (Uniandes)

## Objetivo
Este documento explica como funciona la extraccion automatica de datos desde la pagina oficial de Uniandes para:

- Electiva Cientifica
- Electivas de Otra Ingenieria

Tambien explica como actualizar los datos manualmente y como validar que todo quedo bien.

## Fuente oficial
La unica fuente usada por el proyecto es:

https://sistemas.uniandes.edu.co/es/isis-activos/electivas/reguladas

## Que se implemento
Se construyo un flujo que descarga el HTML de la pagina, identifica bloques por semestre y extrae tablas de cursos para dos categorias.

### 1) Script extractor
Archivo principal:

- Scripts/update-electivas-reguladas.mjs

Este script:

1. Descarga el HTML de la pagina oficial.
2. Detecta cada seccion de semestre (por ejemplo 2025-20, 2025-10, etc.).
3. Normaliza el semestre al formato del proyecto:
   - YYYY-20 -> YYYY-2
   - YYYY-10 -> YYYY-1
4. Extrae cursos de Electiva Cientifica.
5. Extrae cursos de Electivas de Otra Ingenieria.
6. Normaliza codigos al formato ABCD-1234.
7. Elimina duplicados.
8. Escribe archivos JSON ordenados del semestre mas reciente al mas antiguo.

### 2) Datasets generados
El script actualiza estos dos archivos:

- data/faculties/ingenieria/isis/electives-science-isis.json
- data/faculties/ingenieria/isis/electives-engineering-isis.json

### 3) Registro de datasets en la app
Para que Next/TS pueda cargarlos, se registraron en:

- lib/dataRegistry.ts

### 4) Helper para electivas de otra ingenieria
Se creo helper equivalente al de ciencias:

- lib/engineeringElectives.ts

Funciones principales:

- getEngineeringElectivesDataset
- resolveEngineeringElectivesSemester
- getEngineeringElectiveOptionsBySemester

### 5) Integracion en UI (ELEC-ING)
Se conecto el dataset de otra ingenieria al flujo del CourseMap para que ELEC-ING use selector por semestre con busqueda, igual que ELEC-CIEN.

Archivos integrados:

- app/[faculty]/[career]/[view]/page.tsx
- components/PensumShell.tsx
- components/CourseMapContainer.tsx
- components/CourseMap.tsx
- components/CourseNode.tsx

## Actualizacion manual
### Paso rapido
Desde la raiz del proyecto:

npm run update:electivas

Ese comando ejecuta:

- node Scripts/update-electivas-reguladas.mjs

### Resultado esperado
El script debe mostrar en consola algo como:

- OK: actualizado ... electives-science-isis.json
- Semestres de electivas cientificas: ...
- OK: actualizado ... electives-engineering-isis.json
- Semestres de electivas de otra ingenieria: ...

## Validacion recomendada despues de actualizar
1. Construccion de proyecto:

npm run build

2. Verificacion rapida de datos:

- Revisar que ambos JSON tengan la llave principal semesters.
- Revisar que el semestre mas nuevo exista en ambos archivos.
- Abrir la app y verificar que:
  - ELEC-CIEN permita homologar contra lista cientifica.
  - ELEC-ING permita homologar contra lista de otra ingenieria.

## Actualizacion automatica (GitHub Actions)
Workflow:

- .github/workflows/update-electivas.yml

Este workflow:

1. Corre en horario diario y tambien manualmente (workflow_dispatch).
2. Ejecuta npm run update:electivas.
3. Hace commit solo si hubo cambios en alguno de estos dos archivos:
   - data/faculties/ingenieria/isis/electives-science-isis.json
   - data/faculties/ingenieria/isis/electives-engineering-isis.json

## Troubleshooting
### Si no encuentra cursos de una categoria
Causa probable: cambio de estructura HTML en la pagina oficial.

Que revisar:

- Anchors/encabezados buscados en el script.
- Delimitacion de tabs en cada bloque de semestre.
- Presencia de tablas o formato legacy de texto.

### Si el comando falla por red
Reintentar mas tarde. El script depende de acceso HTTP a la pagina de Uniandes.

### Si actualiza un archivo pero no el otro
Revisar el output completo del script. El script lanza error explicito si no logra parsear una de las dos categorias.

## Comandos utiles
- Actualizar datasets:
  - npm run update:electivas
- Validar compilacion:
  - npm run build
- Ejecutar pruebas:
  - npm run test:run

## Nota de mantenimiento
Cuando Uniandes cambie labels o estructura del HTML, ajustar primero Scripts/update-electivas-reguladas.mjs y luego volver a correr npm run update:electivas.
