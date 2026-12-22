import React, { useMemo, useState } from 'react'
import {
  Search,
  AlertTriangle,
  Trash2,
  Plus,
  Check,
  X,
  User,
  Clock,
  Info,
  CalendarRange,
} from 'lucide-react'
import {
  computeScheduleConflicts,
  formatHoras,
  formatOfertaHorarios,
} from '../utils/academic'

export default function GradeBuilderTab({
  disciplinas,
  diasSemana,
  horariosPadrao,
  academicState,
  selectedTurmaIds,
  onToggleTurma,
  onClearTurmas,
  onSelectDisciplina,
}) {
  const [search, setSearch] = useState('')
  const [turnoFilter, setTurnoFilter] = useState('Todos')
  const [tipoFilter, setTipoFilter] = useState('Todas')
  const [profFilter, setProfFilter] = useState('Todos')
  const [showAllSlots, setShowAllSlots] = useState(false)

  const { statusMap } = academicState

  // Apenas matérias AZUIS (disponíveis) com horário ofertado
  const availableItems = useMemo(() => {
    const items = []
    for (const d of disciplinas) {
      if (statusMap.get(d.id) !== 'disponivel') continue
      if (!d.ofertas || d.ofertas.length === 0) continue
      for (const oferta of d.ofertas) {
        items.push({ disciplina: d, oferta })
      }
    }
    return items.sort((a, b) => {
      if (a.disciplina.tipo !== b.disciplina.tipo) {
        return a.disciplina.tipo === 'obrigatoria' ? -1 : 1
      }
      if ((a.disciplina.periodo ?? 99) !== (b.disciplina.periodo ?? 99)) {
        return (a.disciplina.periodo ?? 99) - (b.disciplina.periodo ?? 99)
      }
      return a.disciplina.nome.localeCompare(b.disciplina.nome, 'pt-BR')
    })
  }, [disciplinas, statusMap])

  const professores = useMemo(() => {
    const set = new Set()
    for (const item of availableItems) set.add(item.oferta.professor)
    return ['Todos', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))]
  }, [availableItems])

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase()
    return availableItems.filter(({ disciplina, oferta }) => {
      if (turnoFilter !== 'Todos' && oferta.turno !== turnoFilter) return false
      if (tipoFilter === 'Obrigatórias' && disciplina.tipo !== 'obrigatoria') return false
      if (tipoFilter === 'Optativas' && disciplina.tipo !== 'optativa') return false
      if (profFilter !== 'Todos' && oferta.professor !== profFilter) return false
      if (
        q &&
        !disciplina.nome.toLowerCase().includes(q) &&
        !disciplina.codigo.toLowerCase().includes(q) &&
        !oferta.professor.toLowerCase().includes(q)
      ) {
        return false
      }
      return true
    })
  }, [availableItems, turnoFilter, tipoFilter, profFilter, search])

  const selectedTurmas = useMemo(() => {
    const selectedSet = new Set(selectedTurmaIds)
    return availableItems.filter((item) => selectedSet.has(item.oferta.turmaId))
  }, [availableItems, selectedTurmaIds])

  const { slotMap, conflicts, conflictingTurmaIds } = useMemo(
    () => computeScheduleConflicts(selectedTurmas, horariosPadrao),
    [selectedTurmas, horariosPadrao]
  )

  const summary = useMemo(() => {
    const uniqueCourses = new Map()
    for (const { disciplina } of selectedTurmas) {
      uniqueCourses.set(disciplina.id, disciplina)
    }
    let totalCH = 0
    let optativaCH = 0
    for (const d of uniqueCourses.values()) {
      totalCH += d.cargaHoraria
      if (d.tipo === 'optativa') optativaCH += d.cargaHoraria
    }
    return {
      count: selectedTurmas.length,
      totalCH,
      optativaCH,
    }
  }, [selectedTurmas])

  const visibleSlots = useMemo(() => {
    if (showAllSlots) return horariosPadrao
    const usedTurnos = new Set(['Noite'])
    for (const item of selectedTurmas) {
      for (const h of item.oferta.horarios) {
        const slot = horariosPadrao.find((s) => s.id === h.slotId)
        if (slot) usedTurnos.add(slot.turno)
      }
    }
    if (turnoFilter !== 'Todos') usedTurnos.add(turnoFilter)
    return horariosPadrao.filter((s) => usedTurnos.has(s.turno))
  }, [horariosPadrao, selectedTurmas, showAllSlots, turnoFilter])

  const dayAbbr = {
    Segunda: 'Seg',
    Terça: 'Ter',
    Quarta: 'Qua',
    Quinta: 'Qui',
    Sexta: 'Sex',
    Sábado: 'Sáb',
  }

  return (
    <div className="space-y-5">
      {/* Live Conflict Alert Banner */}
      {conflicts.length > 0 && (
        <div
          data-testid="conflict-banner"
          role="alert"
          className="rounded-2xl border border-rose-400 bg-rose-50 p-4 shadow-md shadow-rose-100 dark:border-rose-500/60 dark:bg-rose-950/50 dark:shadow-lg dark:shadow-rose-950/40"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-200/80 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Conflito de horário detectado! ({conflicts.length}{' '}
                {conflicts.length === 1 ? 'horário em choque' : 'horários em choque'})
              </h3>
              <ul className="mt-1.5 space-y-1 text-xs text-rose-800 dark:text-rose-200/90">
                {conflicts.map((c) => (
                  <li key={c.key}>
                    <strong className="text-rose-950 dark:text-white">
                      {c.dia} ({c.inicio}–{c.fim}):
                    </strong>{' '}
                    {c.turmas.map((t) => t.disciplina.nome).join(' × ')}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Summary & Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm transition-colors dark:border-slate-800/90 dark:bg-slate-900/65 dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-2 text-sm">
            <CalendarRange className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <span className="text-slate-500 dark:text-slate-400">Selecionadas:</span>
            <strong className="text-slate-900 tabular-nums dark:text-white">{summary.count}</strong>
          </div>
          <div className="text-sm">
            <span className="text-slate-500 dark:text-slate-400">Carga total:</span>{' '}
            <strong className="text-sky-700 tabular-nums dark:text-sky-300">
              {formatHoras(summary.totalCH)}
            </strong>
          </div>
          {summary.optativaCH > 0 && (
            <div className="text-sm">
              <span className="text-slate-500 dark:text-slate-400">Optativas na grade:</span>{' '}
              <strong className="text-indigo-700 tabular-nums dark:text-indigo-300">
                {formatHoras(summary.optativaCH)}
              </strong>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllSlots((v) => !v)}
            className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-slate-700/70 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {showAllSlots ? 'Mostrar só turnos usados' : 'Mostrar Manhã/Tarde/Noite'}
          </button>

          {selectedTurmas.length > 0 && (
            <button
              type="button"
              onClick={onClearTurmas}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-300 transition hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/30 dark:hover:bg-rose-500/25"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Limpar Grade
            </button>
          )}
        </div>
      </div>

      {/* Main Split Layout: Available List + Weekly Timetable */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Available Blue Subjects List */}
        <section className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800/90 dark:bg-slate-900/50 dark:shadow-none xl:col-span-4">
          <div className="mb-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Matérias Disponíveis ({filteredItems.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Apenas matérias{' '}
              <span className="font-semibold text-sky-700 dark:text-sky-400">azuis</span> com
              horário ofertado.
            </p>
          </div>

          {/* Filters */}
          <div className="space-y-2.5 border-b border-slate-200 pb-3.5 dark:border-slate-800/80">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar matéria ou professor..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-8 text-xs text-slate-900 placeholder-slate-400 outline-none focus:border-sky-500 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  aria-label="Limpar busca"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={turnoFilter}
                onChange={(e) => setTurnoFilter(e.target.value)}
                aria-label="Filtrar por turno"
                className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 dark:border-slate-700/80 dark:bg-slate-950/80 dark:text-slate-200"
              >
                <option value="Todos">Turno: Todos</option>
                <option value="Manhã">Manhã</option>
                <option value="Tarde">Tarde</option>
                <option value="Noite">Noite</option>
              </select>

              <select
                value={tipoFilter}
                onChange={(e) => setTipoFilter(e.target.value)}
                aria-label="Filtrar por tipo"
                className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 dark:border-slate-700/80 dark:bg-slate-950/80 dark:text-slate-200"
              >
                <option value="Todas">Tipo: Todas</option>
                <option value="Obrigatórias">Obrigatórias</option>
                <option value="Optativas">Optativas</option>
              </select>
            </div>

            <select
              value={profFilter}
              onChange={(e) => setProfFilter(e.target.value)}
              aria-label="Filtrar por professor"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-sky-500 dark:border-slate-700/80 dark:bg-slate-950/80 dark:text-slate-200"
            >
              {professores.map((p) => (
                <option key={p} value={p}>
                  {p === 'Todos' ? 'Professor: Todos' : p}
                </option>
              ))}
            </select>
          </div>

          {/* Scrollable List */}
          <div className="mt-3 max-h-[540px] space-y-2.5 overflow-y-auto pr-1">
            {filteredItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                Nenhuma matéria disponível corresponde aos filtros.
              </div>
            ) : (
              filteredItems.map(({ disciplina, oferta }) => {
                const isSelected = selectedTurmaIds.includes(oferta.turmaId)
                const isConflicting = conflictingTurmaIds.has(oferta.turmaId)

                return (
                  <div
                    key={oferta.turmaId}
                    className={`rounded-xl border p-3 transition ${
                      isConflicting
                        ? 'border-rose-400 bg-rose-50 dark:border-rose-500/70 dark:bg-rose-950/35'
                        : isSelected
                          ? 'border-sky-400 bg-sky-50 dark:border-sky-400/70 dark:bg-sky-950/40'
                          : 'border-slate-200 bg-slate-50/70 hover:border-sky-400 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-sky-500/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              disciplina.tipo === 'obrigatoria'
                                ? 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300'
                                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300'
                            }`}
                          >
                            {disciplina.tipo === 'obrigatoria'
                              ? `${disciplina.periodo}º P.`
                              : 'Optativa'}
                          </span>
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {oferta.turno}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                            {disciplina.cargaHoraria}h
                          </span>
                        </div>
                        <h3 className="mt-1 text-sm font-semibold leading-snug text-slate-900 dark:text-white">
                          {disciplina.nome}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {oferta.turma}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectDisciplina(disciplina.id)}
                        className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200 hover:text-sky-700 dark:hover:bg-slate-800 dark:hover:text-sky-300"
                        title="Ver detalhes e ementa"
                        aria-label={`Ver detalhes de ${disciplina.nome}`}
                      >
                        <Info className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500" />
                        <span className="truncate">{oferta.professor}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-300/90">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>{formatOfertaHorarios(oferta, horariosPadrao)}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleTurma(oferta.turmaId)}
                      className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition active:scale-[0.98] ${
                        isConflicting
                          ? 'bg-rose-200/80 text-rose-900 ring-1 ring-rose-400 hover:bg-rose-200 dark:bg-rose-500/25 dark:text-rose-200 dark:ring-rose-400/50 dark:hover:bg-rose-500/35'
                          : isSelected
                            ? 'bg-sky-200/80 text-sky-900 ring-1 ring-sky-400 hover:bg-sky-200 dark:bg-sky-500/25 dark:text-sky-200 dark:ring-sky-400/50 dark:hover:bg-sky-500/35'
                            : 'bg-sky-600 text-white hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          {isConflicting ? (
                            <AlertTriangle className="h-3.5 w-3.5" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          {isConflicting ? 'Em conflito (remover)' : 'Na grade (remover)'}
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          Adicionar à grade
                        </>
                      )}
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </section>

        {/* Right: Weekly Schedule Table (Segunda a Sábado) */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors dark:border-slate-800/90 dark:bg-slate-900/50 dark:shadow-none xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Tabela Semanal (Segunda a Sábado)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Clique em uma aula na tabela para ver a ementa ou no × para remover.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800/90 dark:bg-slate-950/50">
            <table className="w-full min-w-[740px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900/90">
                  <th className="w-28 px-3 py-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Horário
                  </th>
                  {diasSemana.map((dia) => (
                    <th
                      key={dia}
                      className="border-l border-slate-200 px-2.5 py-2.5 text-center text-xs font-bold text-slate-700 dark:border-slate-800/80 dark:text-slate-200"
                    >
                      <span className="hidden sm:inline">{dia}</span>
                      <span className="sm:hidden">{dayAbbr[dia] || dia}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleSlots.map((slot, idx) => {
                  const prevTurno = idx > 0 ? visibleSlots[idx - 1].turno : null
                  const showTurnoDivider = prevTurno && prevTurno !== slot.turno

                  return (
                    <React.Fragment key={slot.id}>
                      {showTurnoDivider && (
                        <tr className="border-t-2 border-slate-300 bg-slate-200/60 dark:border-slate-700/70 dark:bg-slate-900/60">
                          <td
                            colSpan={diasSemana.length + 1}
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400"
                          >
                            Turno: {slot.turno}
                          </td>
                        </tr>
                      )}
                      <tr className="border-t border-slate-200 dark:border-slate-800/70">
                        <td className="px-3 py-2.5 align-top">
                          <div className="text-xs font-bold text-slate-800 tabular-nums dark:text-slate-200">
                            {slot.inicio}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">{slot.fim}</div>
                          <div className="mt-0.5 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            {slot.turno}
                          </div>
                        </td>
                        {diasSemana.map((dia) => {
                          const key = `${dia}-${slot.id}`
                          const entries = slotMap[key] || []
                          const isConflict = entries.length > 1

                          return (
                            <td
                              key={key}
                              className={`min-h-[76px] border-l border-slate-200 p-1.5 align-top transition dark:border-slate-800/70 ${
                                isConflict
                                  ? 'bg-rose-100/80 ring-1 ring-inset ring-rose-400 dark:bg-rose-950/50 dark:ring-rose-500/60'
                                  : ''
                              }`}
                            >
                              {entries.length === 0 ? (
                                <div className="h-14 rounded-lg border border-dashed border-slate-300/70 dark:border-slate-800/40" />
                              ) : (
                                <div className="space-y-1.5">
                                  {isConflict && (
                                    <div className="flex items-center justify-center gap-1 rounded bg-rose-200 px-1.5 py-0.5 text-[10px] font-bold text-rose-900 dark:bg-rose-500/25 dark:text-rose-200">
                                      <AlertTriangle className="h-3 w-3" />
                                      Conflito
                                    </div>
                                  )}
                                  {entries.map(({ disciplina, oferta }) => (
                                    <div
                                      key={oferta.turmaId}
                                      className={`group relative rounded-lg border p-2 transition ${
                                        isConflict
                                          ? 'border-rose-400 bg-rose-50 text-rose-950 dark:border-rose-400/70 dark:bg-rose-900/45 dark:text-rose-100'
                                          : disciplina.tipo === 'optativa'
                                            ? 'border-indigo-300 bg-indigo-50 text-indigo-950 dark:border-indigo-400/40 dark:bg-indigo-950/60 dark:text-indigo-100'
                                            : 'border-sky-300 bg-sky-50 text-sky-950 dark:border-sky-400/40 dark:bg-sky-950/60 dark:text-sky-100'
                                      }`}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => onToggleTurma(oferta.turmaId)}
                                        className="absolute right-1 top-1 rounded p-0.5 text-slate-500 opacity-80 transition hover:bg-black/10 hover:text-slate-900 hover:opacity-100 dark:text-slate-300/70 dark:hover:bg-black/30 dark:hover:text-white"
                                        title="Remover da grade"
                                        aria-label={`Remover ${disciplina.nome}`}
                                      >
                                        <X className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onSelectDisciplina(disciplina.id)}
                                        className="block w-full pr-4 text-left"
                                      >
                                        <div className="line-clamp-2 text-[11px] font-bold leading-tight">
                                          {disciplina.nome}
                                        </div>
                                        <div className="mt-1 truncate text-[10px] opacity-80">
                                          {oferta.professor}
                                        </div>
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    </React.Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>

          {selectedTurmas.length === 0 && (
            <p className="mt-3 text-center text-xs text-slate-500">
              Selecione matérias na lista ao lado para montar sua semana. Conflitos de dia e horário aparecem destacados em vermelho na hora.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
