'use client'

import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

export type PrereqPathEdge = { id: string; source: string; target: string; kind: 'prereq' | 'dependent' }

type PrereqPathOverlayProps = {
  rowRef: RefObject<HTMLDivElement | null>
  edges: PrereqPathEdge[]
}

type EdgePath = { id: string; d: string; kind: 'prereq' | 'dependent' }
type Point = { x: number; y: number }
type LocalRect = { left: number; right: number; top: number; bottom: number }

// Cuantos px se aleja la curva (perpendicular a la linea recta origen-destino) cuando pasa por
// encima de otra tarjeta de la ruta — se prueba en ambas direcciones, ampliando el desvio hasta
// encontrar una que la esquive (o, si ninguna la esquiva del todo, la que menos la cruce).
const DODGE_OFFSETS = [24, 45, 70, 100, 140, 190, 250, 320]
// Margen (px) para decidir si una tarjeta de la ruta esta "en el camino" de una arista: si su
// rect (agrandado este margen) ni siquiera toca la caja que envuelve el segmento origen-destino,
// ninguna curva razonable la va a cruzar — se descarta como obstaculo para no desviar de mas.
const RELEVANCE_MARGIN = 160
// Colchon (px) que se le agrega a cada tarjeta-obstaculo antes de medir cruces: sin esto, una
// curva que pasa justo pegada al borde de una tarjeta (sin tocar su rect exacto) se contaba como
// "libre", pero visualmente se ve como si cruzara por encima. Con el colchon, esos casi-rozes
// tambien cuentan como cruce y el desvio los aleja un poco mas.
const OBSTACLE_PADDING = 10

function toLocalRect(rect: DOMRect, containerRect: DOMRect, padding = 0): LocalRect {
  return {
    left: rect.left - containerRect.left - padding,
    right: rect.right - containerRect.left + padding,
    top: rect.top - containerRect.top - padding,
    bottom: rect.bottom - containerRect.top + padding,
  }
}

function pointInRect(pt: Point, rect: LocalRect): boolean {
  return pt.x >= rect.left && pt.x <= rect.right && pt.y >= rect.top && pt.y <= rect.bottom
}

function rectsOverlap(a: LocalRect, b: LocalRect): boolean {
  return a.left <= b.right && b.left <= a.right && a.top <= b.bottom && b.top <= a.bottom
}

function sampleCubicBezier(p0: Point, c1: Point, c2: Point, p3: Point, steps: number): Point[] {
  const pts: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const mt = 1 - t
    pts.push({
      x: mt * mt * mt * p0.x + 3 * mt * mt * t * c1.x + 3 * mt * t * t * c2.x + t * t * t * p3.x,
      y: mt * mt * mt * p0.y + 3 * mt * mt * t * c1.y + 3 * mt * t * t * c2.y + t * t * t * p3.y,
    })
  }
  return pts
}

// Cuenta cuantos puntos muestreados de la curva caen dentro de algun obstaculo (no solo si-hay-
// alguno): permite comparar varios desvios candidatos y quedarse con el que menos cruza, en vez
// de conformarse con el primero/ultimo probado.
function countObstacleHits(p0: Point, c1: Point, c2: Point, p3: Point, obstacles: LocalRect[]): number {
  if (obstacles.length === 0) return 0
  const pts = sampleCubicBezier(p0, c1, c2, p3, 60)
  let hits = 0
  for (const pt of pts) {
    if (obstacles.some(rect => pointInRect(pt, rect))) hits += 1
  }
  return hits
}

type Axis = 'horizontal' | 'vertical'

function exitPoint(rect: DOMRect, containerRect: DOMRect, axis: Axis, towardPositive: boolean): Point {
  const cx = rect.left + rect.width / 2 - containerRect.left
  const cy = rect.top + rect.height / 2 - containerRect.top
  if (axis === 'horizontal') {
    return { x: (towardPositive ? rect.right : rect.left) - containerRect.left, y: cy }
  }
  return { x: cx, y: (towardPositive ? rect.bottom : rect.top) - containerRect.top }
}

// `lean` inclina la tangente en el extremo hacia la direccion real del otro punto, en vez de
// dejarla perfectamente perpendicular al borde de la tarjeta (eje bloqueado, lean=0). Sin esto,
// la punta de la flecha queda siempre horizontal o vertical sin importar que tan diagonal sea
// el recorrido real, y se ve como si "no llegara bien" cuando el origen y destino estan muy
// desalineados en el otro eje.
const TANGENT_LEAN = 0.32

function controlPoint(from: Point, toward: Point, axis: Axis, fraction: number, lean = 0): Point {
  return axis === 'horizontal'
    ? { x: from.x + (toward.x - from.x) * fraction, y: from.y + (toward.y - from.y) * lean }
    : { x: from.x + (toward.x - from.x) * lean, y: from.y + (toward.y - from.y) * fraction }
}

function hitsForWaypoint(p0: Point, waypoint: Point, p3: Point, obstacles: LocalRect[]) {
  // Tramos casi rectos (puntos de control a un tercio/dos tercios del camino): dentro de cada
  // tramo no hace falta mas curvatura, el "rodeo" ya lo da pasar por el punto intermedio.
  const c1a: Point = { x: p0.x + (waypoint.x - p0.x) * 0.33, y: p0.y + (waypoint.y - p0.y) * 0.33 }
  const c1b: Point = { x: p0.x + (waypoint.x - p0.x) * 0.66, y: p0.y + (waypoint.y - p0.y) * 0.66 }
  const c2a: Point = { x: waypoint.x + (p3.x - waypoint.x) * 0.33, y: waypoint.y + (p3.y - waypoint.y) * 0.33 }
  const c2b: Point = { x: waypoint.x + (p3.x - waypoint.x) * 0.66, y: waypoint.y + (p3.y - waypoint.y) * 0.66 }
  const hits = countObstacleHits(p0, c1a, c1b, waypoint, obstacles) + countObstacleHits(waypoint, c2a, c2b, p3, obstacles)
  return { hits, c1a, c1b, c2a, c2b }
}

// Ultimo recurso cuando ninguna curva de un solo tramo esquiva todo (ej. varios obstaculos
// repartidos a lo largo de la curva — una sola bezier de 2 puntos de control no tiene grados de
// libertad suficientes para esquivarlos todos a la vez). Prueba pasar por un punto intermedio
// bien afuera de la caja que envuelve a todos los obstaculos — arriba, abajo, a la izquierda o a
// la derecha del grupo, con varias posiciones a lo largo del otro eje — partiendo el recorrido
// en dos tramos casi rectos, cada uno con mucho mas margen para no cruzar nada. Se queda con la
// combinacion que menos cruce (siempre devuelve algo, no solo cuando encuentra una perfecta).
function buildDetourPath(p0: Point, p3: Point, obstacles: LocalRect[]): string {
  const clusterLeft = Math.min(...obstacles.map(o => o.left))
  const clusterRight = Math.max(...obstacles.map(o => o.right))
  const clusterTop = Math.min(...obstacles.map(o => o.top))
  const clusterBottom = Math.max(...obstacles.map(o => o.bottom))
  const margin = 24
  const midX = (p0.x + p3.x) / 2
  const midY = (p0.y + p3.y) / 2

  const candidates: Point[] = [
    { x: p0.x, y: clusterTop - margin }, { x: midX, y: clusterTop - margin }, { x: p3.x, y: clusterTop - margin },
    { x: p0.x, y: clusterBottom + margin }, { x: midX, y: clusterBottom + margin }, { x: p3.x, y: clusterBottom + margin },
    { x: clusterLeft - margin, y: p0.y }, { x: clusterLeft - margin, y: midY }, { x: clusterLeft - margin, y: p3.y },
    { x: clusterRight + margin, y: p0.y }, { x: clusterRight + margin, y: midY }, { x: clusterRight + margin, y: p3.y },
  ]

  let best = hitsForWaypoint(p0, candidates[0], p3, obstacles)
  let bestWaypoint = candidates[0]
  for (const waypoint of candidates.slice(1)) {
    if (best.hits === 0) break
    const result = hitsForWaypoint(p0, waypoint, p3, obstacles)
    if (result.hits < best.hits) {
      best = result
      bestWaypoint = waypoint
    }
  }

  return `M ${p0.x} ${p0.y} C ${best.c1a.x} ${best.c1a.y}, ${best.c1b.x} ${best.c1b.y}, ${bestWaypoint.x} ${bestWaypoint.y} `
    + `C ${best.c2a.x} ${best.c2a.y}, ${best.c2b.x} ${best.c2b.y}, ${p3.x} ${p3.y}`
}

/**
 * Curva suave (bezier cubica) entre el borde de la tarjeta origen y el de la destino, que
 * esquiva las demas tarjetas DE LA RUTA (no las de fuera, esas ya se difuminan por separado en
 * CourseNode). Prueba varias combinaciones de por donde sale/entra (derecha-izquierda vs
 * arriba-abajo de cada tarjeta) y, para cada una, varios desvios de los puntos de control —
 * quedandose con la combinacion que menos obstaculos cruce. Un solo desvio simetrico no alcanza
 * cuando el obstaculo esta pegado a uno de los extremos (la curva bezier queda "anclada" cerca
 * de sus propios extremos sin importar donde queden los controles); cambiar el lado de salida
 * resuelve justamente esos casos. No hace falta esquivar tarjetas fuera de la ruta: al estar
 * difuminadas, cruzarlas no compite por atencion con su contenido.
 */
function buildEdgePath(sourceRect: DOMRect, targetRect: DOMRect, containerRect: DOMRect, allObstacles: LocalRect[]): string {
  const sourceCx = sourceRect.left + sourceRect.width / 2 - containerRect.left
  const sourceCy = sourceRect.top + sourceRect.height / 2 - containerRect.top
  const targetCx = targetRect.left + targetRect.width / 2 - containerRect.left
  const targetCy = targetRect.top + targetRect.height / 2 - containerRect.top
  const dx = targetCx - sourceCx
  const dy = targetCy - sourceCy

  const segBox: LocalRect = {
    left: Math.min(sourceCx, targetCx) - RELEVANCE_MARGIN,
    right: Math.max(sourceCx, targetCx) + RELEVANCE_MARGIN,
    top: Math.min(sourceCy, targetCy) - RELEVANCE_MARGIN,
    bottom: Math.max(sourceCy, targetCy) + RELEVANCE_MARGIN,
  }
  const obstacles = allObstacles.filter(rect => rectsOverlap(rect, segBox))

  let best: { c1: Point; c2: Point; p0: Point; p3: Point; hits: number } | null = null

  const sourceAxes: Axis[] = ['horizontal', 'vertical']
  const targetAxes: Axis[] = ['horizontal', 'vertical']

  for (const sourceAxis of sourceAxes) {
    const p0 = exitPoint(sourceRect, containerRect, sourceAxis, sourceAxis === 'horizontal' ? dx >= 0 : dy >= 0)
    for (const targetAxis of targetAxes) {
      const p3 = exitPoint(targetRect, containerRect, targetAxis, targetAxis === 'horizontal' ? dx < 0 : dy < 0)

      const baseC1 = controlPoint(p0, p3, sourceAxis, 0.5, TANGENT_LEAN)
      const baseC2 = controlPoint(p3, p0, targetAxis, 0.5, TANGENT_LEAN)
      const baseHits = countObstacleHits(p0, baseC1, baseC2, p3, obstacles)
      if (!best || baseHits < best.hits) best = { c1: baseC1, c2: baseC2, p0, p3, hits: baseHits }
      if (best.hits === 0) break

      const segDx = p3.x - p0.x
      const segDy = p3.y - p0.y
      const len = Math.hypot(segDx, segDy) || 1
      const perp: Point = { x: -segDy / len, y: segDx / len }

      type Variant = (offset: number, sign: number) => { c1: Point; c2: Point }
      const variants: Variant[] = [
        (offset, sign) => ({
          c1: { x: baseC1.x + perp.x * offset * sign, y: baseC1.y + perp.y * offset * sign },
          c2: { x: baseC2.x + perp.x * offset * sign, y: baseC2.y + perp.y * offset * sign },
        }),
        (offset, sign) => ({
          c1: { x: baseC1.x + perp.x * offset * sign, y: baseC1.y + perp.y * offset * sign },
          c2: baseC2,
        }),
        (offset, sign) => ({
          c1: baseC1,
          c2: { x: baseC2.x + perp.x * offset * sign, y: baseC2.y + perp.y * offset * sign },
        }),
      ]

      for (const offset of DODGE_OFFSETS) {
        if (best.hits === 0) break
        for (const sign of [1, -1]) {
          for (const variant of variants) {
            const { c1: bowed1, c2: bowed2 } = variant(offset, sign)
            const hits = countObstacleHits(p0, bowed1, bowed2, p3, obstacles)
            if (hits < best.hits) {
              best = { c1: bowed1, c2: bowed2, p0, p3, hits }
              if (best.hits === 0) break
            }
          }
          if (best.hits === 0) break
        }
      }
    }
    if (best && best.hits === 0) break
  }

  const { p0, p3, c1, c2 } = best!

  // El rodeo usa la lista SIN filtrar: se aleja mas del segmento directo que el filtro de
  // relevancia (pensado para el desvio simetrico, mas contenido), asi que necesita revisar
  // tambien tarjetas de la ruta que quedaban fuera de ese margen para no toparse con otra.
  if (best!.hits > 0 && allObstacles.length > 0) {
    return buildDetourPath(p0, p3, allObstacles)
  }

  return `M ${p0.x} ${p0.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p3.x} ${p3.y}`
}

/**
 * Overlay SVG que dibuja la ruta completa de prerrequisitos de la materia seleccionada como
 * curvas suaves. Vive dentro del mismo contenedor con scroll que las columnas de semestre
 * (rowRef), no en un ancestro con overflow-auto mas arriba: mientras el SVG y las tarjetas
 * compartan la misma cadena de ancestros con scroll, un desplazamiento los mueve en conjunto y
 * la diferencia entre sus getBoundingClientRect() no cambia — por eso no hace falta escuchar
 * el evento scroll, solo recalcular cuando cambia el layout (tamaño, drag, animaciones).
 *
 * El calculo corre en useLayoutEffect (sincronico, en el commit de React) en vez de esperar a
 * requestAnimationFrame o setTimeout — ambos pueden quedar pausados/retrasados por el navegador
 * en ciertos contextos (pestañas en segundo plano, etc.), lo que dejaba el calculo sin correr
 * nunca. useLayoutEffect no pasa por esa cola, asi que no depende de que el navegador este
 * pintando frames activamente.
 */
export default function PrereqPathOverlay({ rowRef, edges }: Readonly<PrereqPathOverlayProps>) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const [edgePaths, setEdgePaths] = useState<EdgePath[]>([])
  // Tamaño del SVG rastreado explícitamente por JS (en vez de w-full/h-full por CSS): evita
  // depender de que el navegador resuelva el porcentaje contra el bloque contenedor exactamente
  // cuando el efecto corre, que es lo que dejaba el overlay en 0x0 (invisible) en algunos casos.
  const [size, setSize] = useState({ width: 0, height: 0 })

  // El padre (CourseMap) puede re-renderizar varias veces seguidas por el mismo clic (sin que
  // el conjunto de aristas realmente cambie), lo que recreaba el array `edges` con una
  // referencia nueva en cada una. `edgesKey` solo cambia cuando el CONJUNTO de aristas cambia
  // de verdad, asi que el effect no se reinicia por renders que no le importan — y como el
  // contenido de `edges` para un mismo edgesKey es equivalente, usar el `edges` del closure
  // (capturado la ultima vez que el effect corrio) es seguro, sin necesitar un ref aparte.
  const edgesKey = edges.map(edge => edge.id).join('|')

  useLayoutEffect(() => {
    const row = rowRef.current
    const wrapper = wrapperRef.current
    if (!row || !wrapper) return

    const recompute = () => {
      const cardByCode = new Map<string, Element>()
      row.querySelectorAll('[data-course-code]').forEach(el => {
        const code = el.getAttribute('data-course-code')
        if (code) cardByCode.set(code, el)
      })

      const containerRect = wrapper.getBoundingClientRect()

      // Todas las tarjetas de la ruta (origen o destino de cualquier arista): son las que las
      // curvas deben esquivar cuando NO son su propio origen/destino.
      const pathCodes = new Set<string>()
      edges.forEach(edge => {
        pathCodes.add(edge.source)
        pathCodes.add(edge.target)
      })
      const pathLocalRectByCode = new Map<string, LocalRect>()
      pathCodes.forEach(code => {
        const el = cardByCode.get(code)
        if (el) pathLocalRectByCode.set(code, toLocalRect(el.getBoundingClientRect(), containerRect, OBSTACLE_PADDING))
      })

      const nextPaths: EdgePath[] = []
      for (const edge of edges) {
        const sourceEl = cardByCode.get(edge.source)
        const targetEl = cardByCode.get(edge.target)
        if (!sourceEl || !targetEl) continue // nodo filtrado/fuera del layout actual: arista omitida

        const sourceRect = sourceEl.getBoundingClientRect()
        const targetRect = targetEl.getBoundingClientRect()
        const obstacles: LocalRect[] = []
        pathLocalRectByCode.forEach((rect, code) => {
          if (code !== edge.source && code !== edge.target) obstacles.push(rect)
        })
        nextPaths.push({ id: edge.id, d: buildEdgePath(sourceRect, targetRect, containerRect, obstacles), kind: edge.kind })
      }
      setSize({ width: row.scrollWidth, height: row.scrollHeight })
      setEdgePaths(nextPaths)
    }

    recompute()

    // ResizeObserver cubre cambios de ancho/alto (columnas insertadas/eliminadas, responsive).
    // MutationObserver cubre el transform que dnd-kit y framer-motion escriben via style inline
    // durante drag/animaciones, sin cambiar el tamaño del contenedor. Ambos llaman recompute()
    // directo (sin cola de rAF/setTimeout de por medio) — el propio overlay vive DENTRO de
    // `row`, asi que hay que ignorar las mutaciones que el propio recompute() genera (agregar/
    // actualizar sus <path>), o el observer se dispararia a si mismo sin parar.
    const resizeObserver = new ResizeObserver(recompute)
    resizeObserver.observe(row)

    const mutationObserver = new MutationObserver(mutations => {
      const isExternalChange = mutations.some(m => !wrapper.contains(m.target))
      if (isExternalChange) recompute()
    })
    mutationObserver.observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] })

    window.addEventListener('resize', recompute)

    return () => {
      resizeObserver.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener('resize', recompute)
    }
    // edgesKey (no `edges`) es la dependencia real: representa el mismo conjunto de aristas
    // aunque el array tenga una referencia nueva en cada render del padre (ver comentario arriba).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowRef, edgesKey])

  if (edges.length === 0) return null

  return (
    // z-index positivo: la linea pinta ENCIMA de todas las tarjetas. Las que no son parte de la
    // ruta ya estan difuminadas (ver CourseNode/isDimmed), asi que cruzarlas no tapa nada
    // relevante; las que si son parte de la ruta, la curva las esquiva activamente (ver arriba).
    <div ref={wrapperRef} className="pointer-events-none absolute inset-0 z-20" style={{ overflow: 'visible' }} aria-hidden="true">
      <svg width={size.width} height={size.height} style={{ overflow: 'visible', display: 'block' }}>
        <defs>
          <marker
            id="prereq-arrowhead"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--path-arrow)" />
          </marker>
          <marker
            id="dependent-arrowhead"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--path-arrow-dependent)" />
          </marker>
        </defs>
        {edgePaths.map(edge => (
          <path
            key={edge.id}
            d={edge.d}
            fill="none"
            stroke={edge.kind === 'dependent' ? 'var(--path-arrow-dependent)' : 'var(--path-arrow)'}
            strokeWidth={1.6}
            strokeLinecap="round"
            // Lo que pide la materia: linea continua. Lo que abre: punteada.
            strokeDasharray={edge.kind === 'dependent' ? '5 4' : undefined}
            markerEnd={edge.kind === 'dependent' ? 'url(#dependent-arrowhead)' : 'url(#prereq-arrowhead)'}
          />
        ))}
      </svg>
    </div>
  )
}
