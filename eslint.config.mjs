import nextConfig from 'eslint-config-next'

/** @type {import('eslint').Linter.Config[]} */
const config = [
  {
    ignores: ['.next/**', 'out/**', 'node_modules/**', 'coverage/**', '.claude/**'],
  },
  ...nextConfig,
  {
    rules: {
      // Estas dos reglas (orientadas al React Compiler) marcan como error el patron
      // deliberado de este proyecto de leer localStorage / marcar "mounted" en un
      // useEffect para evitar mismatches de hidratacion SSR/export estatico. Arreglarlas
      // de verdad implica refactorizar la logica de estado en varios archivos centrales
      // (CourseMap, useCourseLayout, themeContext); mientras tanto quedan como warning
      // para no bloquear build/CI.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/static-components': 'warn',
    },
  },
]

export default config
