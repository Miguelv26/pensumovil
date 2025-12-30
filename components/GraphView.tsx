'use client'

import { useCallback, useMemo } from 'react'
import { ReactFlow, Background, Controls, useNodes, useEdges, useNodesState, useEdgesState, Node, Edge } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Course, Subgraph, ViewMode, Indexes, NodeKind } from '@/lib/types'
import { buildSubgraph } from '@/lib/graph'

const nodeColors: Record<NodeKind, { bg: string; border: string }> = {
  selected: { bg: '#FEF2F2', border: '#EF4444' },
  prereq: { bg: '#ECFDF5', border: '#10B981' },
  dependent: { bg: '#EFF6FF', border: '#3B82F6' },
  mixed: { bg: '#FFF7ED', border: '#F59E0B' },
}

export default function GraphView({
  startCode: initialCode,
  indexes,
  mode,
  depth,
}: {
  startCode: string
  indexes: Indexes
  mode: ViewMode
  depth: number
}) {
  const subgraph = useMemo(
    () => buildSubgraph(initialCode, indexes, mode, depth),
    [initialCode, indexes, mode, depth]
  )

  const courseMap = indexes.courseMap

  // Create React Flow nodes from subgraph
  const flowNodes: Node[] = useMemo(() => {
    return subgraph.nodes.map(n => {
      const course = courseMap.get(n.id)
      const colors = nodeColors[n.kind]
      return {
        id: n.id,
        data: {
          label: course ? `${n.id}\n${course.name}` : n.id,
        },
        position: { x: (subgraph.layers.get(n.id) ?? 0) * 200, y: Math.random() * 300 },
        style: {
          background: colors.bg,
          border: `2px solid ${colors.border}`,
          padding: '8px',
          borderRadius: '4px',
          fontSize: '12px',
          fontWeight: n.kind === 'selected' ? 'bold' : 'normal',
          width: 120,
          height: 60,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
        },
      }
    })
  }, [subgraph, courseMap])

  const flowEdges: Edge[] = useMemo(() => {
    return subgraph.edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      animated: false,
      style: { stroke: '#999', strokeWidth: 1.5 },
    }))
  }, [subgraph.edges])

  const [nodes] = useNodesState(flowNodes)
  const [edges] = useEdgesState(flowEdges)

  return (
    <div style={{ width: '100%', height: '600px', border: '1px solid #ddd', borderRadius: '8px' }}>
      <ReactFlow nodes={nodes} edges={edges}>
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  )
}
