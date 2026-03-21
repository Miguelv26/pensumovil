import { describe, expect, it } from 'vitest'

import { validateCatalogDataStrict } from '@/lib/datasetValidation'
import catalogData from '@/data/faculties/index.json'

describe('catalog validation', () => {
  it('accepts current repository catalog', () => {
    expect(() => validateCatalogDataStrict(catalogData)).not.toThrow()
  })

  it('fails when a coursemap does not declare ruleset', () => {
    const invalidCatalog: any = {
      faculties: [
        {
          id: 'f1',
          careers: [
            {
              id: 'c1',
              views: [
                {
                  id: 'v1',
                  kind: 'coursemap',
                  file: 'courses-v1.json',
                  helpPanelId: null,
                },
              ],
            },
          ],
        },
      ],
    }

    expect(() => validateCatalogDataStrict(invalidCatalog, 'test-catalog')).toThrow(
      /coursemap debe declarar ruleset/
    )
  })

  it('fails when references point to missing view ids', () => {
    const invalidCatalog: any = {
      faculties: [
        {
          id: 'f1',
          careers: [
            {
              id: 'c1',
              views: [
                {
                  id: 'nuevo',
                  kind: 'coursemap',
                  file: 'courses-new.json',
                  ruleset: 'r1',
                  helpPanelId: null,
                  counterpartViewId: 'antiguo',
                },
              ],
            },
          ],
        },
      ],
    }

    expect(() => validateCatalogDataStrict(invalidCatalog, 'test-catalog')).toThrow(
      /counterpartViewId="antiguo" no existe/
    )
  })

  it('fails when homologations cannot resolve ruleset explicitly', () => {
    const invalidCatalog: any = {
      faculties: [
        {
          id: 'f1',
          careers: [
            {
              id: 'c1',
              views: [
                {
                  id: 'base',
                  kind: 'coursemap',
                  file: 'courses-base.json',
                  ruleset: 'r1',
                  helpPanelId: null,
                  homologationsViewId: 'h1',
                },
                {
                  id: 'h1',
                  kind: 'homologations',
                  file: 'homologations-base.json',
                },
              ],
            },
          ],
        },
      ],
    }

    expect(() => validateCatalogDataStrict(invalidCatalog, 'test-catalog')).toThrow(
      /homologations debe declarar ruleset, o referenceCurriculumViewId válido/
    )
  })
})
