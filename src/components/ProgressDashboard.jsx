import React from 'react'
import {
  GraduationCap,
  BookOpenCheck,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  CircleDot,
  Lock,
  Award,
  Sun,
  Moon,
} from 'lucide-react'
import { formatHoras } from '../utils/academic'

export default function ProgressDashboard({
  aluno,
  stats,
  hasManualOverrides,
  onResetSimulation,
  theme,
  onToggleTheme,
}) {
  const optativasCompletas = stats.horasOptativasConcluidas >= stats.metaOptativas
  const isDark = theme === 'dark'

  return (
    <header className="relative border-b border-slate-200 bg-white/85 backdrop-blur-xl transition-colors dark:border-slate-800/80 dark:bg-[#0b1120]/80">
      <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        {/* Top Row: Identity, Theme Toggle & Reset */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/15 to-emerald-500/15 ring-1 ring-sky-500/30 dark:from-sky-500/20 dark:to-emerald-500/20 dark:ring-sky-400/30">
              <GraduationCap className="h-6 w-6 text-sky-600 dark:text-sky-400" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                  {aluno.curso}
                </h1>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800/90 dark:text-slate-300 dark:ring-slate-700/80">
                  {aluno.instituicao}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                <span className="font-medium text-slate-800 dark:text-slate-200">{aluno.nome}</span>
                <span className="mx-1.5 text-slate-300 dark:text-slate-600">•</span>
                <span>Mat. {aluno.matricula}</span>
                <span className="mx-1.5 text-slate-300 dark:text-slate-600">•</span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                  <Award className="h-3.5 w-3.5" />
                  CRA {aluno.cra.toFixed(2).replace('.', ',')}
                </span>
                <span className="mx-1.5 hidden text-slate-300 dark:text-slate-600 sm:inline">•</span>
                <span className="hidden text-slate-500 dark:text-slate-400 sm:inline">
                  Histórico {aluno.dataHistorico}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasManualOverrides && (
              <button
                type="button"
                onClick={onResetSimulation}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 ring-1 ring-amber-300 transition hover:bg-amber-100 active:scale-[0.98] dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/30 dark:hover:bg-amber-500/25"
                title="Voltar para exatamente o que está no seu histórico oficial do SIGAA"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Resetar simulação
              </button>
            )}

            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              title={isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-300 transition hover:bg-slate-200 active:scale-[0.98] dark:bg-slate-800/90 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-700/90"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" />
                  <span>Modo Claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-indigo-600" />
                  <span>Modo Escuro</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Main Progress Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Progresso Geral do Curso */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-200/60 transition-colors dark:border-slate-800/90 dark:bg-slate-900/70 dark:shadow-lg dark:shadow-black/20 sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                  <BookOpenCheck className="h-4 w-4" />
                  Progresso Geral do Curso
                </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                    {stats.percentualCurso.toFixed(1).replace('.', ',')}%
                  </span>
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    concluído ({formatHoras(stats.horasTotaisConcluidas)} /{' '}
                    {formatHoras(stats.horasTotaisCurso)})
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 px-3 py-2 text-right ring-1 ring-slate-200 dark:bg-slate-950/70 dark:ring-slate-800">
                <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Obrigatórias
                </div>
                <div className="text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {stats.obrigatoriasConcluidas}{' '}
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    / {stats.totalObrigatorias} matérias
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200/90 ring-1 ring-inset ring-slate-300/60 dark:bg-slate-800/90 dark:ring-slate-700/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-cyan-500 to-emerald-500 transition-all duration-500 ease-out dark:via-cyan-400 dark:to-emerald-400"
                style={{ width: `${stats.percentualCurso}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Obrigatórias:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatHoras(stats.horasObrigatoriasConcluidas)}
                </strong>{' '}
                / {formatHoras(stats.horasObrigatoriasTotal)}
              </span>
              <span>
                Complementares:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {formatHoras(stats.horasComplementaresRealizadas)}
                </strong>{' '}
                / {formatHoras(stats.horasComplementaresTotal)}
              </span>
            </div>
          </div>

          {/* Contador Exclusivo de Horas Optativas */}
          <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50/90 via-white to-white p-4 shadow-sm shadow-indigo-100/80 transition-colors dark:border-indigo-500/25 dark:from-indigo-950/40 dark:via-slate-900/75 dark:to-slate-900/75 dark:shadow-lg dark:shadow-black/20 sm:p-5 lg:col-span-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Horas Optativas
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span
                    data-testid="optativas-counter"
                    className={`text-3xl font-extrabold tracking-tight tabular-nums ${
                      optativasCompletas
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {formatHoras(stats.horasOptativasConcluidas)}
                  </span>
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                    / {formatHoras(stats.metaOptativas)}
                  </span>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${
                  optativasCompletas
                    ? 'bg-emerald-100 text-emerald-800 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30'
                    : 'bg-indigo-100 text-indigo-800 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-400/30'
                }`}
              >
                {optativasCompletas
                  ? 'Meta concluída!'
                  : `Faltam ${formatHoras(stats.horasOptativasRestantes)}`}
              </span>
            </div>

            <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-200/90 ring-1 ring-inset ring-slate-300/60 dark:bg-slate-800/90 dark:ring-slate-700/60">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  optativasCompletas
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                    : 'bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-500 dark:via-violet-400 dark:to-sky-400'
                }`}
                style={{ width: `${stats.percentualOptativas}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                {stats.optativasConcluidasCount}{' '}
                {stats.optativasConcluidasCount === 1
                  ? 'optativa concluída'
                  : 'optativas concluídas'}
              </span>
              <span>{stats.percentualOptativas.toFixed(0)}% da meta de 162h</span>
            </div>
          </div>
        </div>

        {/* Status Legend Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 font-medium text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/25">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>
              Verde: Concluída ({stats.obrigatoriasConcluidas + stats.optativasConcluidasCount})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 font-medium text-sky-800 ring-1 ring-sky-200 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/25">
            <CircleDot className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
            <span>Azul: Disponível ({stats.disponiveisCount})</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 font-medium text-rose-800 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/25">
            <Lock className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            <span>Vermelho: Bloqueada ({stats.bloqueadasCount})</span>
          </span>
          {hasManualOverrides && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 font-medium text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/25">
              Simulação ativa — salvo no navegador
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
