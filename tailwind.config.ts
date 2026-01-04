import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'selector',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        prereq: {
          bg: '#ECFDF5',
          border: '#10B981',
        },
        dependent: {
          bg: '#EFF6FF',
          border: '#3B82F6',
        },
        mixed: {
          bg: '#FFF7ED',
          border: '#F59E0B',
        },
        selected: {
          bg: '#FEF2F2',
          border: '#EF4444',
        }
      }
    },
  },
  plugins: [],
}
export default config
