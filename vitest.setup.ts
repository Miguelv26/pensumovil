import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Sin `globals: true` en vitest.config.ts, @testing-library/react no detecta un afterEach
// global y no desmonta automaticamente entre tests: un render() de un test queda en el DOM
// y contamina las queries del siguiente test dentro del mismo archivo.
afterEach(() => {
  cleanup()
})
