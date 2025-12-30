'use client'

import { useMemo, useCallback, useState, useEffect } from 'react'
import { ReactFlow, Background, Controls, Node, Edge, Panel, NodeTypes } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { Course, Indexes, CourseStatus, CourseNodeData } from '@/lib/types'
import { buildFullGraph, calculateCourseStatuses } from '@/lib/graph'
import { getCompletedCourses, toggleCourseCompletion, saveCompletedCourses, getOptionalChoices, saveOptionalChoices, OptionalCourseChoice, getHomologations, addHomologation, removeHomologation } from '@/lib/storage'
import { CurriculumVersion } from '@/lib/curriculum'
import CourseNode from './CourseNode'
import OptionalCourseModal from './OptionalCourseModal'
import HomologationModal from './HomologationModal'
import ReverseHomologationModal from './ReverseHomologationModal'
import homologationsData from '@/data/homologations.json'
import newCurriculumData from '@/data/courses-2025.json'
import oldCurriculumData from '@/data/courses-old.json'

const STATUS_COLORS: Record<CourseStatus, { bg: string; border: string; text: string }> = {
  completed: { bg: '#D1FAE5', border: '#10B981', text: '#065F46' },
  unlocked: { bg: '#DBEAFE', border: '#3B82F6', text: '#1E40AF' },
  locked: { bg: '#F3F4F6', border: '#9CA3AF', text: '#6B7280' },
  'incomplete-electiva': { bg: '#FEF3C7', border: '#F59E0B', text: '#92400E' },
}

// Semester Label Node Component
function SemesterLabelNode({ data }: { data: { semester: number; credits: number } }) {
  return (
    <div className="bg-gradient-to-b from-indigo-600 to-indigo-700 text-white rounded-lg p-4 shadow-lg border border-indigo-800 whitespace-nowrap text-center">
      <div className="font-bold text-xl">SEM {data.semester}</div>
      <div className="text-base opacity-90">{data.credits} cr</div>
    </div>
  )
}

const nodeTypes: NodeTypes = {
  courseNode: CourseNode as any,
  semesterLabel: SemesterLabelNode as any,
}

export default function CourseMap({ indexes, curriculumVersion, onBack }: { indexes: Indexes; curriculumVersion: CurriculumVersion; onBack?: () => void }) {
  const [completedCourses, setCompletedCourses] = useState<Set<string>>(new Set())
  const [mounted, setMounted] = useState(false)
  const [optionalChoices, setOptionalChoices] = useState<Map<string, OptionalCourseChoice>>(new Map())
  const [showModal, setShowModal] = useState(false)
  const [modalCourse, setModalCourse] = useState<Course | null>(null)
  const [modalOtherCourse, setModalOtherCourse] = useState<Course | null>(null)
  const [panelCollapsed, setPanelCollapsed] = useState(false)
  const [showHomologationModal, setShowHomologationModal] = useState(false)
  const [homologationCourse, setHomologationCourse] = useState<Course | null>(null)
  const [homologations, setHomologations] = useState<Map<string, string>>(new Map())
  const [showReverseHomologationModal, setShowReverseHomologationModal] = useState(false)
  const [reverseHomologationCourse, setReverseHomologationCourse] = useState<Course | null>(null)
  const [homologableCoursesCollapsed, setHomologableCoursesCollapsed] = useState(true)

  useEffect(() => {
    setMounted(true)
    setCompletedCourses(getCompletedCourses(curriculumVersion))
    setOptionalChoices(getOptionalChoices(curriculumVersion))
    setHomologations(getHomologations(curriculumVersion))
    
    // Reset modal states on mount to prevent stale modals
    setShowHomologationModal(false)
    setHomologationCourse(null)
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [curriculumVersion])

  const courseStatuses = useMemo(() => {
    return calculateCourseStatuses(completedCourses, indexes)
  }, [completedCourses, indexes])

  const { nodes, edges } = useMemo(() => {
    return buildFullGraph(indexes, courseStatuses)
  }, [indexes, courseStatuses])

  // Get available CLEs and Electivas
  const availableCLEs = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.code.startsWith('CLE-'))
  }, [indexes])

  const availableElectivas = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.code.startsWith('ELEC-PROF-') || c.code.startsWith('EP-'))
  }, [indexes])

  const availableCientificas = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.code.startsWith('ELEC-CIEN-'))
  }, [indexes])

  // Cursos adicionales fuera del pensum (bolsa de homologación, ej. Precálculo)
  const additionalCourses = useMemo(() => {
    return Array.from(indexes.courseMap.values()).filter(c => c.optionalGroup === 'additional-courses')
  }, [indexes])

  // Cursos del pensum que pueden homologarse incluso si están bloqueados
  const homologableCourses = useMemo(() => {
    // Both curriculums show NEW courses that can be homologated
    const newCourseCodesWithHomologations = Object.keys(homologationsData.newToOld)
    return newCurriculumData.courses
      .filter(c => newCourseCodesWithHomologations.includes(c.code) && c.optionalGroup !== 'additional-courses')
      .sort((a, b) => {
        const semA = a.semester ?? 99
        const semB = b.semester ?? 99
        if (semA !== semB) return semA - semB
        return a.code.localeCompare(b.code)
      })
  }, [])

  const handleNodeClick = useCallback((courseCode: string) => {
    const course = indexes.courseMap.get(courseCode)
    if (!course) return

    // Check if this course is part of an optional group
    if (course.optionalGroup) {
      const newCompleted = new Set(completedCourses)

      // Toggle the current course
      if (newCompleted.has(courseCode)) {
        newCompleted.delete(courseCode)
        // Also remove from optional choices
        const newChoices = new Map(optionalChoices)
        newChoices.delete(courseCode)
        setOptionalChoices(newChoices)
        saveOptionalChoices(newChoices, curriculumVersion)
      } else {
        newCompleted.add(courseCode)

        if (course.optionalGroup === 'additional-courses') {
          // Bolsa adicional (ej. Precálculo) muestra modal para homologar
          setModalCourse(course)
          setModalOtherCourse(null)
          setShowModal(true)
        } else if (course.optionalGroup === 'web-empresarial') {
          // Si ya hay otra del grupo completada, esta segunda requiere elegir CLE o Electiva Prof.
          const peerCompleted = Array.from(completedCourses).some(
            (code) => code !== courseCode && indexes.courseMap.get(code)?.optionalGroup === course.optionalGroup
          )
          if (peerCompleted) {
            setModalCourse(course) 
            setModalOtherCourse(null)
            setShowModal(true)
          }
        }
      }

      saveCompletedCourses(newCompleted, curriculumVersion)
      setCompletedCourses(newCompleted)
    } else {
      // Regular course toggle
      const newCompleted = toggleCourseCompletion(courseCode, curriculumVersion)
      setCompletedCourses(newCompleted)
    }
  }, [curriculumVersion, indexes, completedCourses, optionalChoices])

  const handleHomologableToggle = useCallback((courseCode: string) => {
    // courseCode is always a NEW course code in both curriculums
    const newCompleted = new Set(completedCourses)
    
    if (newCompleted.has(courseCode)) {
      // If unchecking, remove from completed and remove homologation mapping
      newCompleted.delete(courseCode)
      removeHomologation(courseCode, curriculumVersion)
      setHomologations(getHomologations(curriculumVersion))
      
      if (curriculumVersion === 'old') {
        // Find and remove the old course that was marked as completed
        const oldCourseCode = Array.from(homologations.entries()).find(([_, newCode]) => newCode === courseCode)?.[0]
        if (oldCourseCode) {
          newCompleted.delete(oldCourseCode)
        }
      }
    } else {
      // Show homologation modal before completing
      // Get the course from new curriculum data since homologableCourses are always new courses
      const course = newCurriculumData.courses.find(c => c.code === courseCode)
      if (!course) return
      
      if (curriculumVersion === '2025') {
        setHomologationCourse(course)
        setShowHomologationModal(true)
      } else {
        // In old curriculum, we homologate a new course with an old course
        setReverseHomologationCourse(course)
        setShowReverseHomologationModal(true)
      }
      return
    }
    saveCompletedCourses(newCompleted, curriculumVersion)
    setCompletedCourses(newCompleted)
  }, [completedCourses, curriculumVersion, homologations])

  const handleOptionalChoice = useCallback((courseCode: string, countAs: 'regular' | 'electiva-prof' | 'cle', replacesCourse?: string) => {
    const newChoices = new Map(optionalChoices)
    newChoices.set(courseCode, { courseCode, countAs, replacesCourse })
    setOptionalChoices(newChoices)
    saveOptionalChoices(newChoices, curriculumVersion)
    
    // If the choice replaces a CLE or Electiva, mark that course as completed too
    if (replacesCourse && countAs !== 'regular') {
      const newCompleted = new Set(completedCourses)
      newCompleted.add(replacesCourse)
      setCompletedCourses(newCompleted)
      saveCompletedCourses(newCompleted, curriculumVersion)
    }
  }, [optionalChoices, curriculumVersion, completedCourses])

  const handleHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!homologationCourse) return
    const newCompleted = new Set(completedCourses)
    newCompleted.add(homologationCourse.code)
    saveCompletedCourses(newCompleted, curriculumVersion)
    setCompletedCourses(newCompleted)
    
    // Save the homologation mapping (new -> old) for display purposes
    addHomologation(homologationCourse.code, selectedOldCode, curriculumVersion)
    setHomologations(getHomologations(curriculumVersion))
    
    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [homologationCourse, completedCourses, curriculumVersion])

  const handleReverseHomologationConfirm = useCallback((selectedOldCode: string) => {
    if (!reverseHomologationCourse) return
    const newCompleted = new Set(completedCourses)
    
    // Mark both the new course (being homologated) and the old course (that validates it) as completed
    newCompleted.add(reverseHomologationCourse.code) // New course
    newCompleted.add(selectedOldCode) // Old course
    
    saveCompletedCourses(newCompleted, curriculumVersion)
    setCompletedCourses(newCompleted)
    
    // Save the homologation mapping (old -> new)
    addHomologation(selectedOldCode, reverseHomologationCourse.code, curriculumVersion)
    setHomologations(getHomologations(curriculumVersion))
    
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [reverseHomologationCourse, completedCourses, curriculumVersion])

  // Safe close handlers to ensure modal states are reset
  const closeHomologationModal = useCallback(() => {
    setShowHomologationModal(false)
    setHomologationCourse(null)
  }, [])

  const closeReverseHomologationModal = useCallback(() => {
    setShowReverseHomologationModal(false)
    setReverseHomologationCourse(null)
  }, [])

  // Calculate credits per semester FIRST
  const semesterCredits = useMemo(() => {
    const { courseMap } = indexes
    const creditsBySemester = new Map<number, number>()
    
    for (const node of nodes) {
      const course = courseMap.get(node.id)
      if (course?.semester && course.optionalGroup !== 'additional-courses') {
        // Check if this course is being replaced by another
        const replacedByChoice = Array.from(optionalChoices.values()).find(c => c.replacesCourse === node.id)
        
        // Only skip this course's credits if it's being replaced AND the replacing course is completed
        if (replacedByChoice) {
          const replacingCourse = replacedByChoice.courseCode
          if (!completedCourses.has(replacingCourse)) {
            // The replacing course is not completed, so count this course's credits normally
            const current = creditsBySemester.get(course.semester) || 0
            creditsBySemester.set(course.semester, current + course.credits)
          }
          // If replacing course IS completed, don't count these credits (skip this course)
        } else {
          // No replacement, count normally
          const current = creditsBySemester.get(course.semester) || 0
          creditsBySemester.set(course.semester, current + course.credits)
        }
      }
    }
    
    return creditsBySemester
  }, [nodes, indexes, optionalChoices, completedCourses])

  // Create React Flow nodes with positions
  const flowNodes: Node<CourseNodeData>[] = useMemo(() => {
    const { courseMap } = indexes
    const nodesBySemester = new Map<number, string[]>()
    
    // Group nodes by semester
    for (const node of nodes) {
      const course = courseMap.get(node.id)
      if (course?.semester && course.optionalGroup !== 'additional-courses') {
        if (!nodesBySemester.has(course.semester)) {
          nodesBySemester.set(course.semester, [])
        }
        nodesBySemester.get(course.semester)!.push(node.id)
      }
    }

    // Calculate positions - Horizontal rows for each semester, top to bottom with spacing
    const positions = new Map<string, { x: number; y: number }>()
    const nodeSpacingX = 280 // Horizontal spacing between courses
    const semesterSpacingY = 240 // Vertical spacing between semesters
    const startX = 100
    const startY = 80

    for (const [semester, courseCodes] of nodesBySemester.entries()) {
      const y = startY + (semester - 1) * semesterSpacingY
      
      // Place all courses from same semester in same row
      courseCodes.forEach((code, idx) => {
        positions.set(code, {
          x: startX + idx * nodeSpacingX,
          y,
        })
      })
    }

    // For courses without semester, place them at the end
    const maxSemester = nodesBySemester.size > 0 ? Math.max(...Array.from(nodesBySemester.keys())) : 0
    let endY = startY + maxSemester * semesterSpacingY
    
    for (const node of nodes) {
      if (!positions.has(node.id)) {
        positions.set(node.id, {
          x: startX + Array.from(positions.values()).filter(p => p.y === endY).length * nodeSpacingX,
          y: endY,
        })
      }
    }

        const courseNodes = nodes
          .map((node) => {
            const course = courseMap.get(node.id)
            if (!course || course.optionalGroup === 'additional-courses') return null
            let status = courseStatuses.get(node.id) ?? 'locked'
            const pos = positions.get(node.id) ?? { x: 0, y: 0 }

            // Check if this course has a special count
            const choice = optionalChoices.get(node.id)
            const specialCount = choice && choice.countAs !== 'regular' ? choice.countAs : null

            // Check if this course is being replaced by another
            const replacedBy = Array.from(optionalChoices.values()).find(c => c.replacesCourse === node.id)?.courseCode

            // If this course is being replaced AND the replacing course is completed, mark it as locked
            if (replacedBy && completedCourses.has(replacedBy)) {
              status = 'locked'
            }

            // If it's completed and counted as electiva-prof, show as incomplete-electiva
            if (specialCount === 'electiva-prof' && completedCourses.has(node.id)) {
              status = 'incomplete-electiva'
            }

            // Check if this course was homologated from an old course
            let homologatedBy: string | undefined
            if (completedCourses.has(node.id)) {
              // Check if we have a homologation mapping for this course
              const mapping = homologations.get(node.id)
              if (mapping) {
                homologatedBy = mapping
              }
            }

            return {
              id: node.id,
              type: 'courseNode',
              position: pos,
              data: {
                course,
                status,
                specialCount,
                replacedBy,
                homologatedBy,
              },
            }
          })
          .filter(Boolean) as Node<CourseNodeData>[]

    // Add semester label nodes
    const semesterNodes: any[] = Array.from(nodesBySemester.entries()).map(([semester, courseCodes]) => {
      const credits = semesterCredits.get(semester) || 0
      const y = startY + (semester - 1) * semesterSpacingY
      return {
        id: `sem-${semester}`,
        type: 'semesterLabel',
        position: { x: -80, y },
        data: { semester, credits },
        draggable: false,
        selectable: false,
      }
    })

    return [...courseNodes, ...semesterNodes]
  }, [nodes, indexes, courseStatuses, optionalChoices, semesterCredits, completedCourses])


  const flowEdges: Edge[] = useMemo(() => {
    // Create separator lines between semesters
    const separators: Edge[] = []
    const nodeSpacingX = 280
    const semesterSpacingY = 240
    const startX = 100
    const startY = 80
    
    // Add lines between each semester (7 lines for 8 semesters)
    for (let i = 1; i < 8; i++) {
      const y = startY + i * semesterSpacingY - (semesterSpacingY / 2)
      
      separators.push({
        id: `separator-${i}`,
        source: `sep-start-${i}`,
        target: `sep-end-${i}`,
        style: {
          strokeWidth: 3,
          stroke: '#94a3b8',
        },
      })
    }
    
    // Return empty array to hide edges (separators won't show)
    return []
  }, [])

  const onNodeClick = useCallback((event: React.MouseEvent, node: Node<CourseNodeData>) => {
    const status = node.data.status
    const course = node.data.course
    if (status !== 'locked' || course?.isHomologable) {
      handleNodeClick(node.id)
    }
  }, [handleNodeClick])

  const completedCount = completedCourses.size
  const unlockedCount = Array.from(courseStatuses.values()).filter(s => s === 'unlocked').length
  const lockedCount = Array.from(courseStatuses.values()).filter(s => s === 'locked').length
  // Calculate total credits completed
  const completedCredits = useMemo(() => {
    return Array.from(completedCourses).reduce((total, courseCode) => {
      const course = indexes.courseMap.get(courseCode)
      if (!course) return total

 // Check if this course is being replaced by another (so it shouldn't count)
      const replacedByChoice = Array.from(optionalChoices.values()).find(c => c.replacesCourse === courseCode)
      if (replacedByChoice) return total
      
      // Check optional choice for this course
      const choice = optionalChoices.get(courseCode)
      
      // Para cursos adicionales (Precálculo), solo sumar créditos si tienen un choice (homologación)
      if (course.optionalGroup === 'additional-courses') {
        if (choice && choice.replacesCourse) {
          // Si homologó algo, suma sus créditos
          return total + (course.credits || 0)
        }
        // Si no tiene homologación, no suma
        return total
      }
      
      // Check if this course is counted as electiva-prof - if so, only 3 credits
      if (choice?.countAs === 'electiva-prof') {
        return total + 3
      }
      
      return total + (course.credits || 0)
    }, 0)
  }, [completedCourses, indexes, optionalChoices])
  
  // Calculate total credits in curriculum (134 total with proper optional course handling)
  const totalCredits = 134

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-[600px] border border-gray-300 rounded-lg">
        <p className="text-gray-500">Cargando...</p>
      </div>
    )
  }

  return (
    <div className="relative w-full" style={{ height: '100vh', background: '#f1f5f9', overflow: 'auto' }}>
      <ReactFlow 
        nodes={flowNodes} 
        edges={flowEdges} 
        fitView={false}
        onNodeClick={onNodeClick}
        nodesDraggable={false}
        nodeTypes={nodeTypes}
        defaultViewport={{ x: 40, y: 40, zoom: 0.5 }}
        minZoom={0.2}
        maxZoom={1.5}
      >
        <Background color="#e2e8f0" gap={20} />
        
        <Controls 
          style={{
            background: 'white',
            border: '1px solid #e2e8f0',
            borderRadius: '8px',
          }}
        />
        
        {/* Back button - fixed in top-left corner */}
        {onBack && (
          <Panel position="top-left" style={{ marginTop: '20px', marginLeft: '20px' }}>
            <button
              onClick={onBack}
              className="bg-white hover:bg-gray-100 text-gray-700 font-semibold py-3 px-4 rounded-xl shadow-lg border border-gray-300 transition-all duration-200 hover:scale-105 flex items-center gap-2"
              title="Cambiar pensum"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Cambiar Pensum</span>
            </button>
          </Panel>
        )}
        
        {/* Collapsible and draggable info panel */}
        <Panel 
          position="top-left" 
          style={{
            pointerEvents: 'auto',
            marginTop: '100px',
            marginLeft: '8px',
            maxWidth: 'calc(100vw - 16px)',
          }}
        >
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 max-h-[calc(100vh-120px)] flex flex-col overflow-hidden">
            {panelCollapsed ? (
              <div className="panel-drag-handle">
                <button
                  onClick={() => setPanelCollapsed(false)}
                  className="p-3 hover:bg-gray-50 rounded-xl transition-colors"
                  title="Mostrar panel"
                >
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </button>
              </div>
            ) : (
              <div className="w-full max-w-[calc(100vw-16px)] md:max-w-sm flex flex-col overflow-hidden">
                <div className="flex items-center justify-between p-3 md:p-4 bg-gray-50 rounded-t-xl border-b border-gray-200 cursor-move flex-shrink-0">
                  <div className="flex items-center gap-2">
                    <svg className="w-3 h-3 md:w-4 md:h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                    </svg>
                    <h3 className="font-bold text-base md:text-lg text-gray-800">PensuMovil </h3>
                  </div>
                  <button
                    onClick={() => setPanelCollapsed(true)}
                    className="p-1 hover:bg-gray-200 rounded transition-colors"
                    title="Ocultar panel"
                  >
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <div className="p-4 md:p-6 overflow-y-auto overflow-x-hidden flex-1" style={{ WebkitOverflowScrolling: 'touch' }}>
                {/* Total credits progress */}
                <div className="mb-4 p-3 md:p-4 bg-gradient-to-r from-indigo-50 to-blue-50 rounded-lg border-2 border-indigo-300">
                  <div className="text-center">
                    <div className="text-xs md:text-sm text-indigo-700 font-semibold mb-1">Créditos Completados</div>
                    <div className="text-2xl md:text-3xl font-bold text-indigo-900">{completedCredits}</div>
                    <div className="text-xs text-indigo-600 mt-1">de {totalCredits} créditos totales</div>
                    <div className="w-full bg-indigo-200 rounded-full h-2 mt-2">
                      <div 
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${(completedCredits / totalCredits) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2 md:space-y-3 text-xs md:text-sm">
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-md border-2 flex-shrink-0" style={{ background: STATUS_COLORS.completed.bg, borderColor: STATUS_COLORS.completed.border }} />
                    <span className="text-gray-700">Completados: <strong className="text-gray-900">{completedCount}</strong></span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-md border-2 flex-shrink-0" style={{ background: STATUS_COLORS.unlocked.bg, borderColor: STATUS_COLORS.unlocked.border }} />
                    <span className="text-gray-700">Disponibles: <strong className="text-gray-900">{unlockedCount}</strong></span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-5 h-5 rounded-md border-2 flex-shrink-0" style={{ background: STATUS_COLORS.locked.bg, borderColor: STATUS_COLORS.locked.border }} />
                    <span className="text-gray-700">Bloqueados: <strong className="text-gray-900">{lockedCount}</strong></span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <p className="text-xs text-gray-600 leading-relaxed mb-2">
                    Haz click en un curso disponible para marcarlo como completado
                  </p>
                  <div className="space-y-1">
                    <p className="text-xs text-amber-700 leading-relaxed">
                      <span className="font-bold">?</span> = Materia opcional (elige una)
                    </p>
                    <p className="text-xs text-purple-700 leading-relaxed">
                      <span className="font-bold">CLE</span> = Cuenta como CLE
                    </p>
                    <p className="text-xs text-green-700 leading-relaxed">
                      <span className="font-bold">ELEC</span> = Cuenta como Electiva Prof.
                    </p>
                  </div>
                </div>

                {additionalCourses.length > 0 && (
                  <div className="mt-4 md:mt-6 p-3 md:p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <div className="flex flex-col md:flex-row md:items-center justify-between mb-2 gap-1">
                      <span className="font-semibold text-orange-800 text-xs md:text-sm">Cursos adicionales (homologables)</span>
                      <span className="text-xs text-orange-700">Fuera del pensum</span>
                    </div>
                    <div className="space-y-2">
                      {additionalCourses.map((c) => {
                        const done = completedCourses.has(c.code)
                        return (
                          <div key={c.code} className="flex items-center justify-between p-2 md:p-3 bg-white border border-orange-100 rounded-lg shadow-sm gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-semibold text-gray-800 text-xs md:text-sm truncate">{c.name}</div>
                              <div className="text-xs text-gray-600">{c.code} · {c.credits} cr</div>
                            </div>
                            <button
                              onClick={() => handleNodeClick(c.code)}
                              className={`px-2 md:px-3 py-1.5 text-xs rounded-md font-semibold transition-colors whitespace-nowrap flex-shrink-0 ${
                                done
                                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                                  : 'bg-orange-500 text-white hover:bg-orange-600'
                              }`}
                            >
                              {done ? 'Revisar homologación' : 'Homologar'}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {homologableCourses.length > 0 && (
                  <div className="mt-4 md:mt-6 p-3 md:p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <button
                      onClick={() => setHomologableCoursesCollapsed(!homologableCoursesCollapsed)}
                      className="w-full flex items-center justify-between mb-2 gap-2 hover:bg-blue-100 rounded p-1 transition-colors"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between flex-1 gap-1">
                        <span className="font-semibold text-blue-800 text-xs md:text-sm">Materias homologables del pensum nuevo</span>
                        <span className="text-xs text-blue-700">Se pueden marcar sin prerrequisitos</span>
                      </div>
                      <svg
                        className={`w-5 h-5 text-blue-800 transition-transform flex-shrink-0 ${
                          homologableCoursesCollapsed ? '' : 'rotate-180'
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {!homologableCoursesCollapsed && (
                      <div className="space-y-2">
                        {homologableCourses.map((c) => {
                          const done = completedCourses.has(c.code)
                          return (
                            <div key={c.code} className="flex items-center justify-between p-2 md:p-3 bg-white border border-blue-100 rounded-lg shadow-sm gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-gray-800 text-xs md:text-sm truncate">{c.name}</div>
                                <div className="text-xs text-gray-600">{c.code} · {c.credits} cr · Sem {c.semester ?? '-'}</div>
                              </div>
                              <button
                                onClick={() => handleHomologableToggle(c.code)}
                                className={`px-2 md:px-3 py-1.5 text-xs rounded-md font-semibold transition-colors whitespace-nowrap flex-shrink-0 ${
                                  done
                                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                                    : 'bg-blue-600 text-white hover:bg-blue-700'
                                }`}
                              >
                                {done ? 'Quitar homologación' : 'Homologar'}
                              </button>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
                {completedCount > 0 && (
                  <button
                    onClick={() => {
                      const empty = new Set<string>()
                      saveCompletedCourses(empty, curriculumVersion)
                      setCompletedCourses(empty)
                    }}
                    className="mt-4 w-full px-4 py-2.5 text-sm bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-all duration-200 font-medium border border-red-200"
                  >
                    Limpiar todos
                  </button>
                )}
                </div>
              </div>
            )}
          </div>
        </Panel>
      </ReactFlow>
      
      {showModal && modalCourse && (
        <OptionalCourseModal
          course={modalCourse}
          otherCourse={modalOtherCourse}
          availableCLEs={availableCLEs}
          availableElectivas={availableElectivas}
          availableCientificas={availableCientificas}
          onChoice={handleOptionalChoice}
          onClose={() => setShowModal(false)}
        />
      )}

      {showHomologationModal && homologationCourse && (
        <HomologationModal
          newCourseCode={homologationCourse.code}
          newCourseName={homologationCourse.name}
          onConfirm={handleHomologationConfirm}
          onClose={closeHomologationModal}
        />
      )}

      {showReverseHomologationModal && reverseHomologationCourse && (
        <ReverseHomologationModal
          newCourseCode={reverseHomologationCourse.code}
          newCourseName={reverseHomologationCourse.name}
          onConfirm={handleReverseHomologationConfirm}
          onClose={closeReverseHomologationModal}
          alreadyHomologated={new Set(homologations.keys())}
        />
      )}
    </div>
  )
}


