import { useRouter } from 'next/navigation'

/**
 * Hook para navegar con soporte para basePath
 * En desarrollo: usa rutas sin basePath
 * En producción: añade automáticamente el basePath
 */
export function useNavigate() {
  const router = useRouter()

  const push = (path: string) => {
    // En Next.js, el router automáticamente añade el basePath configurado
    // Pero para ser explícito, podemos verificar si estamos en producción
    const basePath = typeof window !== 'undefined' ? '' : '/pensumovil'
    const fullPath = basePath ? `${basePath}${path}` : path
    router.push(fullPath)
  }

  return { push, router }
}
