import { describe, expect, it } from 'vitest'
import { searchCourses, type CourseSearchEntry } from '@/lib/courseSearch'

const COURSES: CourseSearchEntry[] = [
  { code: 'MATE-1203', name: 'Cálculo Diferencial' },
  { code: 'ISIS-1221', name: 'Introducción a la Programación' },
  { code: 'MATE-1214', name: 'Cálculo Integral con Ecuaciones Diferenciales' },
  { code: 'ISIS-1225', name: 'Estructuras de Datos y Algoritmos' },
  { code: 'ISIS-2304', name: 'Sistemas Transaccionales' },
  { code: 'ISIS-3301', name: 'Bases de Datos' },
  { code: 'ISIS-1221L', name: 'Laboratorio de Programación' },
]

const codes = (query: string) => searchCourses(COURSES, query).map(match => match.entry.code)

describe('searchCourses', () => {
  it('no devuelve nada con una busqueda vacia o solo espacios', () => {
    expect(searchCourses(COURSES, '')).toEqual([])
    expect(searchCourses(COURSES, '   ')).toEqual([])
  })

  it('busca por nombre sin distinguir mayusculas ni tildes', () => {
    expect(codes('calculo')).toEqual(['MATE-1203', 'MATE-1214'])
    expect(codes('CÁLCULO')).toEqual(['MATE-1203', 'MATE-1214'])
    expect(codes('introduccion')).toEqual(['ISIS-1221'])
  })

  it('busca por codigo ignorando guiones, espacios y mayusculas', () => {
    expect(codes('isis-1225')).toEqual(['ISIS-1225'])
    expect(codes('isis1225')).toEqual(['ISIS-1225'])
    expect(codes('Isis 1225')).toEqual(['ISIS-1225'])
    expect(codes('2304')).toEqual(['ISIS-2304'])
  })

  it('pone primero el codigo exacto y despues los que empiezan igual', () => {
    expect(codes('ISIS-1221')).toEqual(['ISIS-1221', 'ISIS-1221L'])
  })

  it('prefiere el nombre que empieza por la busqueda y luego las palabras que empiezan igual', () => {
    // "Datos" empieza palabra en ambos; "Bases de Datos" no gana por estar despues en la lista.
    expect(codes('datos')).toEqual(['ISIS-1225', 'ISIS-3301'])
    // "Programación" empieza palabra en dos nombres; "Diferencial" esta dentro de "Diferenciales".
    expect(codes('program')).toEqual(['ISIS-1221', 'ISIS-1221L'])
    expect(codes('diferencial')).toEqual(['MATE-1203', 'MATE-1214'])
    // Coincidencia en medio de una palabra queda al final.
    expect(codes('tema')).toEqual(['ISIS-2304'])
  })

  it('exige que cada palabra aparezca en el nombre o en el codigo', () => {
    expect(codes('datos algoritmos')).toEqual(['ISIS-1225'])
    expect(codes('datos isis-3301')).toEqual(['ISIS-3301'])
    expect(codes('datos quimica')).toEqual([])
  })

  it('devuelve los rangos del nombre original que coinciden, para resaltarlos', () => {
    const [match] = searchCourses(COURSES, 'calculo dif')
    expect(match.entry.code).toBe('MATE-1203')
    expect(match.nameRanges).toEqual([[0, 7], [8, 11]])
    expect(match.nameRanges.map(([start, end]) => match.entry.name.slice(start, end))).toEqual(['Cálculo', 'Dif'])
  })

  it('no marca rangos en el nombre si la coincidencia fue solo por codigo', () => {
    const [match] = searchCourses(COURSES, '3301')
    expect(match.entry.code).toBe('ISIS-3301')
    expect(match.nameRanges).toEqual([])
  })

  it('resalta bien nombres escritos con tildes descompuestas (NFD)', () => {
    const decomposed = { code: 'X-1', name: 'Cálculo'.normalize('NFD') }
    const [match] = searchCourses([decomposed], 'calc')
    const [[start, end]] = match.nameRanges
    expect(decomposed.name.slice(start, end).normalize('NFC')).toBe('Cálc')
  })
})
