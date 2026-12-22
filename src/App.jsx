import React, { useEffect, useMemo, useState } from 'react'
import { LayoutGrid, CalendarDays } from 'lucide-react'
import gradeData from './data/grade.json'
import { computeAcademicState, getInitialCompletedSet } from './utils/academic'
import ProgressDashboard from './components/ProgressDashboard'
import FluxogramaTab from './components/FluxogramaTab'
import GradeBuilderTab from './components/GradeBuilderTab'
import CourseModal from './components/CourseModal'

const STORAGE_THEME_KEY = 'minha-grade:theme'
const STORAGE_COMPLETED_KEY = `minha-grade:${gradeData.aluno.matricula}:concluidas`
const STORAGE_SCHEDULE_KEY = `minha-grade:${gradeData.aluno.matricula}:turmas-selecionadas`

function loadTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_THEME_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // fallback dark
  }
  return 'dark'
}

function loadCompletedSet() {
  try {
    const raw = localStorage.getItem(STORAGE_COMPLETED_KEY)
    if (!raw) return getInitialCompletedSet(gradeData)
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const validIds = new Set(gradeData.disciplinas.map((d) => d.id))
      return new Set(parsed.filter((id) => validIds.has(id)))
    }
  } catch {
    // Fallback para histórico oficial
  }
  return getInitialCompletedSet(gradeData)
}

function loadSelectedTurmas() {
  try {
    const raw = localStorage.getItem(STORAGE_SCHEDULE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const validTurmas = new Set(
        gradeData.disciplinas.flatMap((d) => (d.ofertas || []).map((o) => o.turmaId))
      )
      return parsed.filter((id) => validTurmas.has(id))
    }
  } catch {
    // Fallback vazio
  }
  return []
}

export default function App() {
  const [theme, setTheme] = useState(loadTheme)
  const [activeTab, setActiveTab] = useState('fluxograma')
  const [completedSet, setCompletedSet] = useState(loadCompletedSet)
  const [selectedTurmaIds, setSelectedTurmaIds] = useState(loadSelectedTurmas)
  const [modalDisciplinaId, setModalDisciplinaId] = useState(null)

  const academicState = useMemo(
    () => computeAcademicState(gradeData, completedSet),
    [completedSet]
  )

  // Aplica tema claro/escuro na raiz e salva no navegador
  useEffect(() => {
    const isDark = theme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme)
    } catch {
      // ignora erro de cota
    }
    const metaThemeColor = document.querySelector('meta[name="theme-color"]')
    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', isDark ? '#0f172a' : '#f8fafc')
    }
  }, [theme])

  // Salva progresso simulado automaticamente no navegador
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_COMPLETED_KEY, JSON.stringify(Array.from(completedSet)))
    } catch {
      // Ignora erro de cota
    }
  }, [completedSet])

  // Salva seleção do montador de grade automaticamente no navegador
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SCHEDULE_KEY, JSON.stringify(selectedTurmaIds))
    } catch {
      // Ignora erro de cota
    }
  }, [selectedTurmaIds])

  // Remove automaticamente da grade turmas cuja matéria deixou de estar azul (disponível)
  useEffect(() => {
    const validAvailableTurmas = new Set()
    for (const d of gradeData.disciplinas) {
      if (academicState.statusMap.get(d.id) !== 'disponivel') continue
      for (const o of d.ofertas || []) {
        validAvailableTurmas.add(o.turmaId)
      }
    }
    setSelectedTurmaIds((prev) => {
      const next = prev.filter((id) => validAvailableTurmas.has(id))
      return next.length === prev.length ? prev : next
    })
  }, [academicState.statusMap])

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const handleToggleComplete = (id) => {
    setCompletedSet((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const handleResetSimulation = () => {
    setCompletedSet(getInitialCompletedSet(gradeData))
  }

  const handleToggleTurma = (turmaId) => {
    setSelectedTurmaIds((prev) => {
      if (prev.includes(turmaId)) {
        return prev.filter((id) => id !== turmaId)
      }
      return [...prev, turmaId]
    })
  }

  const handleClearTurmas = () => {
    setSelectedTurmaIds([])
  }

  const modalDisciplina = modalDisciplinaId
    ? academicState.byId.get(modalDisciplinaId)
    : null

  return (
    <div className="min-h-screen flex flex-col">
      <ProgressDashboard
        aluno={gradeData.aluno}
        stats={academicState.stats}
        hasManualOverrides={academicState.hasManualOverrides}
        onResetSimulation={handleResetSimulation}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Sticky Navigation Tabs */}
      <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/85 backdrop-blur-xl transition-colors dark:border-slate-800/90 dark:bg-[#090d16]/85">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="inline-flex rounded-2xl bg-slate-100 p-1 ring-1 ring-slate-200 dark:bg-slate-900/90 dark:ring-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('fluxograma')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === 'fluxograma'
                  ? 'bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 shadow-sm dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-400/35'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              Fluxograma
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('montador')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
                activeTab === 'montador'
                  ? 'bg-sky-500/15 text-sky-700 ring-1 ring-sky-500/35 shadow-sm dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-400/35'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              Montador de Grade
              {selectedTurmaIds.length > 0 && (
                <span className="rounded-full bg-sky-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums dark:bg-sky-500 dark:text-slate-950">
                  {selectedTurmaIds.length}
                </span>
              )}
            </button>
          </div>

          <span className="hidden text-xs text-slate-500 md:inline">
            Dados carregados de{' '}
            <code className="font-mono text-slate-700 dark:text-slate-400">
              src/data/grade.json
            </code>
          </span>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'fluxograma' ? (
          <FluxogramaTab
            disciplinas={gradeData.disciplinas}
            academicState={academicState}
            onSelectDisciplina={setModalDisciplinaId}
            theme={theme}
          />
        ) : (
          <GradeBuilderTab
            disciplinas={gradeData.disciplinas}
            diasSemana={gradeData.diasSemana}
            horariosPadrao={gradeData.horariosPadrao}
            academicState={academicState}
            selectedTurmaIds={selectedTurmaIds}
            onToggleTurma={handleToggleTurma}
            onClearTurmas={handleClearTurmas}
            onSelectDisciplina={setModalDisciplinaId}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500 transition-colors dark:border-slate-800/70">
        {gradeData.aluno.curso} • {gradeData.aluno.instituicao} • Currículo {gradeData.aluno.curriculo}
      </footer>

      {modalDisciplina && (
        <CourseModal
          disciplina={modalDisciplina}
          horariosPadrao={gradeData.horariosPadrao}
          academicState={academicState}
          onClose={() => setModalDisciplinaId(null)}
          onToggleComplete={handleToggleComplete}
          onSelectDisciplina={setModalDisciplinaId}
        />
      )}
    </div>
  )
}
