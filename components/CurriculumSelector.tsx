'use client'

import { CurriculumVersion, CURRICULUM_NAMES, setSelectedCurriculum } from '@/lib/curriculum'

export default function CurriculumSelector({
  selected,
  onChange,
}: {
  selected: CurriculumVersion
  onChange: (version: CurriculumVersion) => void
}) {
  const handleChange = (version: CurriculumVersion) => {
    setSelectedCurriculum(version)
    onChange(version)
  }

  return (
    <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
      <label className="block text-sm font-semibold text-gray-700 mb-3">
        Selecciona tu pensum:
      </label>
      <div className="flex gap-4">
        {(['old', '2025'] as CurriculumVersion[]).map((version) => (
          <label
            key={version}
            className="flex items-center gap-2 cursor-pointer p-3 bg-white rounded-lg border-2 hover:border-blue-400 transition"
            style={{
              borderColor: selected === version ? '#3B82F6' : '#E5E7EB',
            }}
          >
            <input
              type="radio"
              name="curriculum"
              value={version}
              checked={selected === version}
              onChange={() => handleChange(version)}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-gray-700 font-medium">{CURRICULUM_NAMES[version]}</span>
          </label>
        ))}
      </div>
      <p className="text-xs text-gray-600 mt-3">
        💡 Los cursos completados se guardan por separado para cada pensum
      </p>
    </div>
  )
}

