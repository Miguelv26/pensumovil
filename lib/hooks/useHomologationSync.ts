import { useState, useCallback } from 'react'
import {
  getHomologations,
  addHomologation,
  removeHomologation,
  saveHomologations,
  saveCompletedCourses,
} from '@/lib/storage'
import { mergeHomologationMappings } from '@/lib/services/homologationService'

type UseHomologationSyncParams = {
  storageKey: string
  otherVersionKey: string
}

type UseHomologationSyncReturn = {
  /** Estado actual de homologaciones: Map<newCode, oldCode> */
  homologations: Map<string, string>
  /** Inicializa el estado de homologaciones al montar (llamar en useEffect) */
  loadHomologations: () => Map<string, string>
  /**
   * Añade una homologación (newCode → oldCode) en ambos pensums y sincroniza el estado.
   * Devuelve el mapa actualizado para que el caller pueda combinar con completedCourses.
   */
  applyHomologation: (
    newCode: string,
    oldCode: string,
    completedCourses: Set<string>,
    extraCompletedCodes?: string[]
  ) => { mergedHomologs: Map<string, string>; newCompleted: Set<string> }
  /**
   * Elimina una homologación (newCode) de ambos pensums y sincroniza el estado.
   * Devuelve el mapa actualizado y los códigos de completados que deben borrarse.
   */
  removeHomologationSync: (
    newCode: string,
    completedCodesToRemove: string[],
    completedCourses: Set<string>,
    /** Si se pasa, también verifica si el oldCode sigue enlazado antes de quitarlo de completados */
    oldCodeToUnlinkIfOrphan?: string
  ) => { mergedHomologs: Map<string, string>; newCompleted: Set<string> }
  /** Limpia todas las homologaciones (para handleFormat) */
  clearHomologations: () => void
}

/** Sincroniza add/remove de homologaciones entre el pensum actual y su contraparte */
export function useHomologationSync({
  storageKey,
  otherVersionKey,
}: UseHomologationSyncParams): UseHomologationSyncReturn {
  const [homologations, setHomologations] = useState<Map<string, string>>(new Map())

  const mergeAndSet = useCallback((): Map<string, string> => {
    const thisVersionHomologs = getHomologations(storageKey)
    const otherVersionHomologs = getHomologations(otherVersionKey)
    const mergedHomologs = mergeHomologationMappings(thisVersionHomologs, otherVersionHomologs)
    setHomologations(mergedHomologs)
    return mergedHomologs
  }, [storageKey, otherVersionKey])

  const loadHomologations = useCallback((): Map<string, string> => {
    return mergeAndSet()
  }, [mergeAndSet])

  const applyHomologation = useCallback(
    (
      newCode: string,
      oldCode: string,
      completedCourses: Set<string>,
      extraCompletedCodes: string[] = []
    ) => {
      addHomologation(newCode, oldCode, storageKey)
      addHomologation(newCode, oldCode, otherVersionKey)

      const mergedHomologs = mergeAndSet()

      const newCompleted = new Set(completedCourses)
      extraCompletedCodes.forEach(code => newCompleted.add(code))
      saveCompletedCourses(newCompleted, storageKey)

      return { mergedHomologs, newCompleted }
    },
    [storageKey, otherVersionKey, mergeAndSet]
  )

  const removeHomologationSync = useCallback(
    (
      newCode: string,
      completedCodesToRemove: string[],
      completedCourses: Set<string>,
      oldCodeToUnlinkIfOrphan?: string
    ) => {
      removeHomologation(newCode, storageKey)
      removeHomologation(newCode, otherVersionKey)

      const mergedHomologs = mergeAndSet()

      const newCompleted = new Set(completedCourses)
      completedCodesToRemove.forEach(code => newCompleted.delete(code))

      if (oldCodeToUnlinkIfOrphan) {
        const isOldStillLinked = Array.from(mergedHomologs.values()).includes(oldCodeToUnlinkIfOrphan)
        if (!isOldStillLinked) {
          newCompleted.delete(oldCodeToUnlinkIfOrphan)
        }
      }

      saveCompletedCourses(newCompleted, storageKey)

      return { mergedHomologs, newCompleted }
    },
    [storageKey, otherVersionKey, mergeAndSet]
  )

  const clearHomologations = useCallback(() => {
    const empty = new Map<string, string>()
    saveHomologations(empty, storageKey)
    setHomologations(empty)
  }, [storageKey])

  return {
    homologations,
    loadHomologations,
    applyHomologation,
    removeHomologationSync,
    clearHomologations,
  }
}