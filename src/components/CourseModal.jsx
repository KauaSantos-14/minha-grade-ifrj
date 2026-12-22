import React, { useEffect } from 'react'
import {
  X,
  CheckCircle2,
  CircleDot,
  Lock,
  Clock,
  BookOpen,
  CalendarClock,
  User,
  History,
  Check,
  AlertTriangle,
  ArrowRight,
  GraduationCap,
} from 'lucide-react'
import { formatOfertaHorarios } from '../utils/academic'

export default function CourseModal({
  disciplina,
  horariosPadrao,
  academicState,
  onClose,
  onToggleComplete,
  onSelectDisciplina,
}) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  if (!disciplina) return null

  const { byId, statusMap, unlocksMap, specialPrereqDetails, initialSet } = academicState
  const status = statusMap.get(disciplina.id)
  const isCompleted = status === 'concluida'
  const isSimulated = isCompleted !== initialSet.has(disciplina.id)
  const specialCheck = specialPrereqDetails.get(disciplina.id)
  const prereqs = (disciplina.prerequisitos || []).map((id) => byId.get(id)).filter(Boolean)
  const unlocks = (unlocksMap.get(disciplina.id) || []).map((id) => byId.get(id)).filter(Boolean)
  const hist = disciplina.historico

  const statusMeta = {
    concluida: {
      label: 'Concluída',
      classes: 'bg-emerald-50 text-emerald-800 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30',
      Icon: CheckCircle2,
    },
    disponivel: {
      label: 'Disponível para cursar',
      classes: 'bg-sky-50 text-sky-800 ring-sky-300 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/30',
      Icon: CircleDot,
    },
    bloqueada: {
      label: 'Bloqueada (falta pré-requisito)',
      classes: 'bg-rose-50 text-rose-800 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30',
      Icon: Lock,
    },
  }[status]
  const StatusIcon = statusMeta.Icon

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-sm dark:bg-black/75 sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 dark:border-slate-700/80 dark:bg-[#0d1424] dark:shadow-black/60 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 p-5 dark:border-slate-800/90 dark:bg-slate-900/70">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                {disciplina.codigo}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                {disciplina.tipo === 'obrigatoria'
                  ? `Obrigatória • ${disciplina.periodo}º Período`
                  : `Optativa • ${disciplina.area || 'Geral'}`}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${statusMeta.classes}`}
              >
                <StatusIcon className="h-3.5 w-3.5" />
                {statusMeta.label}
              </span>
              {isSimulated && (
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800 ring-1 ring-violet-300 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-400/30">
                  Simulado
                </span>
              )}
            </div>

            <h2
              id="course-modal-title"
              className="mt-2 text-xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              {disciplina.nome}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                <Clock className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                {disciplina.cargaHoraria} horas
              </span>
              <span>{disciplina.creditos} créditos</span>
              {disciplina.codigoPpc &&
                disciplina.codigoPpc !== disciplina.codigo &&
                disciplina.codigoPpc !== '—' && <span>Cód. PPC: {disciplina.codigoPpc}</span>}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-xl bg-slate-200/80 p-2 text-slate-500 transition hover:bg-slate-300 hover:text-slate-900 dark:bg-slate-800/80 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
            aria-label="Fechar janela"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* Action Button: Mark / Unmark Completed */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              data-testid="toggle-complete-btn"
              onClick={() => onToggleComplete(disciplina.id)}
              className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition active:scale-[0.98] ${
                isCompleted
                  ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-300 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-200 dark:ring-rose-400/40 dark:hover:bg-rose-500/25'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20 hover:from-emerald-600 hover:to-teal-600 dark:text-slate-950 dark:hover:from-emerald-400 dark:hover:to-teal-400'
              }`}
            >
              {isCompleted ? (
                <>
                  <X className="h-4 w-4" />
                  Desmarcar como concluída
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Marcar como concluída (simular)
                </>
              )}
            </button>
          </div>

          {/* SIGAA History Box (if any record) */}
          {hist?.situacao && (
            <div
              className={`rounded-2xl border p-3.5 ${
                hist.situacao === 'APR'
                  ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-950/25'
                  : 'border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-950/25'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                <GraduationCap className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Registro no Histórico SIGAA ({hist.semestre})
              </div>
              <div className="mt-2 flex flex-wrap gap-4 text-sm">
                <span className="text-slate-600 dark:text-slate-300">
                  Situação:{' '}
                  <strong
                    className={
                      hist.situacao === 'APR'
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-amber-700 dark:text-amber-300'
                    }
                  >
                    {hist.situacao === 'APR' ? 'Aprovado (APR)' : 'Reprovado (REP)'}
                  </strong>
                </span>
                {hist.media !== null && (
                  <span className="text-slate-600 dark:text-slate-300">
                    Média:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {hist.media.toFixed(1).replace('.', ',')}
                    </strong>
                  </span>
                )}
                {hist.frequencia !== null && (
                  <span className="text-slate-600 dark:text-slate-300">
                    Frequência:{' '}
                    <strong className="text-slate-900 dark:text-white">
                      {hist.frequencia.toFixed(1).replace('.', ',')}%
                    </strong>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Ementa Completa */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              Ementa Completa
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {disciplina.ementa}
            </p>
            {disciplina.observacao && (
              <p className="mt-2 rounded-lg bg-slate-200/70 px-3 py-2 text-xs text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                <strong>Obs:</strong> {disciplina.observacao}
              </p>
            )}
          </div>

          {/* Pré-requisitos */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Pré-requisitos
            </h3>

            {prereqs.length === 0 && !specialCheck ? (
              <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                ✓ Esta matéria não possui pré-requisitos.
              </p>
            ) : (
              <div className="mt-2.5 space-y-3">
                {prereqs.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {prereqs.map((pre) => {
                      const preDone = statusMap.get(pre.id) === 'concluida'
                      return (
                        <button
                          key={pre.id}
                          type="button"
                          onClick={() => onSelectDisciplina(pre.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 transition hover:brightness-95 dark:hover:brightness-110 ${
                            preDone
                              ? 'bg-emerald-50 text-emerald-800 ring-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30'
                              : 'bg-rose-50 text-rose-800 ring-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30'
                          }`}
                        >
                          {preDone ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <X className="h-3.5 w-3.5" />
                          )}
                          <span>{pre.nome}</span>
                          <span className="text-[10px] opacity-80">
                            {preDone ? '(feita)' : '(falta)'}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}

                {specialCheck && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 dark:border-slate-700/80 dark:bg-slate-950/60 dark:text-slate-300">
                    <div className="flex items-start gap-2">
                      {specialCheck.atendido ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      )}
                      <div className="flex-1 space-y-2">
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {disciplina.prerequisitoEspecial.descricao}
                        </p>

                        {disciplina.prerequisitoEspecial.tipo === 'estagio1' && (
                          <div className="text-slate-500 dark:text-slate-400">
                            Pedagógicas obrigatórias:{' '}
                            <strong
                              className={
                                specialCheck.pedagogicasOk
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }
                            >
                              {specialCheck.pedagogicasFeitas} / {specialCheck.pedagogicasTotal}
                            </strong>
                            {specialCheck.pedagogicasFaltando.length > 0 && (
                              <span className="mt-1 block text-rose-700 dark:text-rose-300/90">
                                Faltam:{' '}
                                {specialCheck.pedagogicasFaltando.map((p) => p.nome).join(', ')}
                              </span>
                            )}
                          </div>
                        )}

                        <div>
                          <div className="flex justify-between text-[11px]">
                            <span>
                              Créditos acumulados:{' '}
                              <strong className="text-slate-900 dark:text-white">
                                {specialCheck.creditosFeitos} / {specialCheck.creditosNecessarios}
                              </strong>{' '}
                              (mínimo 75% de {specialCheck.creditosTotal})
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {specialCheck.percentual}%
                            </span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all ${
                                specialCheck.creditosFeitos >= specialCheck.creditosNecessarios
                                  ? 'bg-emerald-500 dark:bg-emerald-400'
                                  : 'bg-amber-500 dark:bg-amber-400'
                              }`}
                              style={{ width: `${Math.min(100, specialCheck.percentual)}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {unlocks.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <ArrowRight className="h-3.5 w-3.5" />
                  É pré-requisito para ({unlocks.length})
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {unlocks.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onSelectDisciplina(u.id)}
                      className="rounded-lg bg-slate-200/70 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-300 hover:text-slate-900 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                      {u.nome}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Oferta Atual & Professores */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <CalendarClock className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              Horários e Professor Atual
            </h3>

            {(disciplina.ofertas?.length || 0) === 0 ? (
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Esta matéria não está sendo ofertada na grade atual.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {disciplina.ofertas.map((oferta) => (
                  <div
                    key={oferta.turmaId}
                    className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700/70 dark:bg-slate-950/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {oferta.turma}
                      </span>
                      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
                        {oferta.turno}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <User className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>
                        Professor atual:{' '}
                        <strong className="text-slate-900 dark:text-white">{oferta.professor}</strong>
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-300">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>{formatOfertaHorarios(oferta, horariosPadrao)}</span>
                    </div>
                    {oferta.observacao && (
                      <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {oferta.observacao}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Histórico de Professores Anteriores */}
            <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <History className="h-3.5 w-3.5" />
                Histórico de professores anteriores (PPC)
              </div>
              {disciplina.professoresAnteriores?.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {disciplina.professoresAnteriores.map((prof) => (
                    <span
                      key={prof}
                      className="rounded-lg bg-slate-200/70 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-slate-300/70 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700/60"
                    >
                      {prof}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  Nenhum docente anterior registrado no PPC para esta disciplina.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
