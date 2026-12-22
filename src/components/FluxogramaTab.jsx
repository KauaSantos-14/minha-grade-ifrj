import React, { useMemo, useRef, useState } from 'react'
import {
  Search,
  CheckCircle2,
  CircleDot,
  Lock,
  Sparkles,
  CalendarClock,
  SlidersHorizontal,
  X,
  GitBranch,
  ZoomIn,
} from 'lucide-react'
import { formatHoras } from '../utils/academic'

// Métricas fixas do canvas do fluxograma (8 colunas x 7 linhas)
const NUM_COLS = 8
const NUM_ROWS = 7
const PAD_X = 20
const PAD_TOP = 54
const COL_W = 160
const COL_GAP = 36
const ROW_H = 92
const ROW_GAP = 26
const FOOTER_GAP = 18
const FOOTER_H = 56
const PAD_BOTTOM = 18

const CANVAS_W = PAD_X * 2 + NUM_COLS * COL_W + (NUM_COLS - 1) * COL_GAP
const GRID_BOTTOM = PAD_TOP + NUM_ROWS * ROW_H + (NUM_ROWS - 1) * ROW_GAP
const CANVAS_H = GRID_BOTTOM + FOOTER_GAP + FOOTER_H + PAD_BOTTOM

function colX(colIdx) {
  return PAD_X + colIdx * (COL_W + COL_GAP)
}

function rowY(rowIdx) {
  return PAD_TOP + rowIdx * (ROW_H + ROW_GAP)
}

function buildRoundedOrthogonalPath(points, radius = 4) {
  if (points.length < 2) return ''
  const pts = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const prev = pts[pts.length - 1]
    if (Math.hypot(points[i].x - prev.x, points[i].y - prev.y) > 0.5) {
      pts.push(points[i])
    }
  }
  if (pts.length < 2) return ''

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = pts[i - 1]
    const curr = pts[i]
    const next = pts[i + 1]
    const v1x = curr.x - prev.x
    const v1y = curr.y - prev.y
    const v2x = next.x - curr.x
    const v2y = next.y - curr.y
    const len1 = Math.hypot(v1x, v1y)
    const len2 = Math.hypot(v2x, v2y)
    const r = Math.min(radius, len1 / 2, len2 / 2)
    if (r < 0.5) {
      d += ` L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`
      continue
    }
    const sx = curr.x - (v1x / len1) * r
    const sy = curr.y - (v1y / len1) * r
    const ex = curr.x + (v2x / len2) * r
    const ey = curr.y + (v2y / len2) * r
    d += ` L ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`
  }
  const last = pts[pts.length - 1]
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`
  return d
}

const STATUS_STYLES = {
  concluida: {
    border: 'border-emerald-400 hover:border-emerald-600 dark:border-emerald-500/45 dark:hover:border-emerald-300/80',
    headerBg: 'bg-emerald-100 border-b border-emerald-300 text-emerald-950 dark:bg-emerald-500/25 dark:border-emerald-400/35 dark:text-emerald-50',
    ring: 'ring-2 ring-emerald-500/80 shadow-lg shadow-emerald-200/80 dark:ring-emerald-400/80 dark:shadow-emerald-950/60',
    iconColor: 'text-emerald-700 dark:text-emerald-300',
    Icon: CheckCircle2,
  },
  disponivel: {
    border: 'border-sky-400 hover:border-sky-600 dark:border-sky-500/45 dark:hover:border-sky-300/80',
    headerBg: 'bg-sky-100 border-b border-sky-300 text-sky-950 dark:bg-sky-500/25 dark:border-sky-400/35 dark:text-sky-50',
    ring: 'ring-2 ring-sky-500/80 shadow-lg shadow-sky-200/80 dark:ring-sky-400/80 dark:shadow-sky-950/60',
    iconColor: 'text-sky-700 dark:text-sky-300',
    Icon: CircleDot,
  },
  bloqueada: {
    border: 'border-rose-300 hover:border-rose-500 dark:border-rose-500/40 dark:hover:border-rose-300/75',
    headerBg: 'bg-rose-100 border-b border-rose-300 text-rose-950 dark:bg-rose-500/20 dark:border-rose-400/30 dark:text-rose-50',
    ring: 'ring-2 ring-rose-500/80 shadow-lg shadow-rose-200/80 dark:ring-rose-400/80 dark:shadow-rose-950/60',
    iconColor: 'text-rose-700 dark:text-rose-300',
    Icon: Lock,
  },
}

function buildPrerequisiteEdges(obrigatorias) {
  const byId = new Map(obrigatorias.map((d) => [d.id, d]))
  const rawEdges = []

  for (const target of obrigatorias) {
    for (const preId of target.prerequisitos || []) {
      const source = byId.get(preId)
      if (!source) continue
      if (!source.fluxogramaRow || !target.fluxogramaRow) continue
      if (target.periodo <= source.periodo) continue
      rawEdges.push({
        id: `${source.id}->${target.id}`,
        source,
        target,
        sCol: source.periodo - 1,
        sRow: source.fluxogramaRow - 1,
        tCol: target.periodo - 1,
        tRow: target.fluxogramaRow - 1,
      })
    }
  }

  const outBySource = new Map()
  const inByTarget = new Map()
  const vGutterBuckets = new Map()
  const hChannelBuckets = new Map()

  for (const e of rawEdges) {
    if (!outBySource.has(e.source.id)) outBySource.set(e.source.id, [])
    outBySource.get(e.source.id).push(e)

    if (!inByTarget.has(e.target.id)) inByTarget.set(e.target.id, [])
    inByTarget.get(e.target.id).push(e)

    if (e.tCol === e.sCol + 1 && e.tRow !== e.sRow) {
      if (!vGutterBuckets.has(e.sCol)) vGutterBuckets.set(e.sCol, [])
      vGutterBuckets.get(e.sCol).push({ edge: e, side: 'single' })
    } else if (e.tCol > e.sCol + 1) {
      if (!vGutterBuckets.has(e.sCol)) vGutterBuckets.set(e.sCol, [])
      vGutterBuckets.get(e.sCol).push({ edge: e, side: 'exit' })

      const tPrevCol = e.tCol - 1
      if (!vGutterBuckets.has(tPrevCol)) vGutterBuckets.set(tPrevCol, [])
      vGutterBuckets.get(tPrevCol).push({ edge: e, side: 'enter' })

      const chKey = e.tRow < e.sRow ? `above-${e.sRow}` : `below-${e.sRow}`
      if (!hChannelBuckets.has(chKey)) hChannelBuckets.set(chKey, [])
      hChannelBuckets.get(chKey).push(e)
    }
  }

  const spreadOffset = (idx, count, halfSpan) => {
    if (count <= 1) return 0
    return -halfSpan + (idx / (count - 1)) * (halfSpan * 2)
  }

  const outOffsetMap = new Map()
  for (const list of outBySource.values()) {
    list.sort((a, b) => a.tRow - b.tRow || a.tCol - b.tCol)
    list.forEach((e, i) => {
      outOffsetMap.set(e.id, spreadOffset(i, list.length, Math.min(16, (list.length - 1) * 5)))
    })
  }

  const inOffsetMap = new Map()
  for (const list of inByTarget.values()) {
    list.sort((a, b) => a.sRow - b.sRow || a.sCol - b.sCol)
    list.forEach((e, i) => {
      inOffsetMap.set(e.id, spreadOffset(i, list.length, Math.min(16, (list.length - 1) * 5)))
    })
  }

  const vGutterXMap = new Map()
  for (const [colIdx, entries] of vGutterBuckets.entries()) {
    entries.sort((a, b) => {
      const ay = a.side === 'enter' ? a.edge.tRow : a.edge.sRow
      const by = b.side === 'enter' ? b.edge.tRow : b.edge.sRow
      return ay - by || a.edge.id.localeCompare(b.edge.id)
    })
    const leftEdge = colX(colIdx) + COL_W
    const margin = 7
    const usable = COL_GAP - margin * 2
    entries.forEach((entry, i) => {
      const frac = entries.length <= 1 ? 0.5 : i / (entries.length - 1)
      vGutterXMap.set(`${entry.edge.id}:${entry.side}`, leftEdge + margin + frac * usable)
    })
  }

  const hChannelYMap = new Map()
  for (const [chKey, list] of hChannelBuckets.entries()) {
    const [dir, rowStr] = chKey.split('-')
    const rIdx = Number(rowStr)
    list.sort((a, b) => a.sCol - b.sCol || a.tCol - b.tCol || a.id.localeCompare(b.id))
    const baseTop = dir === 'above' ? rowY(rIdx) - ROW_GAP : rowY(rIdx) + ROW_H
    const margin = 5
    const usable = ROW_GAP - margin * 2
    list.forEach((e, i) => {
      const frac = list.length <= 1 ? 0.5 : i / (list.length - 1)
      hChannelYMap.set(e.id, baseTop + margin + frac * usable)
    })
  }

  return rawEdges.map((e) => {
    const x1 = colX(e.sCol) + COL_W
    const y1 = rowY(e.sRow) + ROW_H / 2 + (outOffsetMap.get(e.id) || 0)
    const x2 = colX(e.tCol)
    const y2 = rowY(e.tRow) + ROW_H / 2 + (inOffsetMap.get(e.id) || 0)

    let points
    if (e.tCol === e.sCol + 1 && e.tRow === e.sRow) {
      if (Math.abs(y1 - y2) < 1) {
        points = [
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ]
      } else {
        const midX = (x1 + x2) / 2
        points = [
          { x: x1, y: y1 },
          { x: midX, y: y1 },
          { x: midX, y: y2 },
          { x: x2, y: y2 },
        ]
      }
    } else if (e.tCol === e.sCol + 1) {
      const gx = vGutterXMap.get(`${e.id}:single`) ?? (x1 + x2) / 2
      points = [
        { x: x1, y: y1 },
        { x: gx, y: y1 },
        { x: gx, y: y2 },
        { x: x2, y: y2 },
      ]
    } else {
      const gx1 = vGutterXMap.get(`${e.id}:exit`) ?? x1 + COL_GAP / 2
      const gx2 = vGutterXMap.get(`${e.id}:enter`) ?? x2 - COL_GAP / 2
      const chY = hChannelYMap.get(e.id) ?? (e.tRow < e.sRow ? rowY(e.sRow) - 13 : rowY(e.sRow) + ROW_H + 13)
      points = [
        { x: x1, y: y1 },
        { x: gx1, y: y1 },
        { x: gx1, y: chY },
        { x: gx2, y: chY },
        { x: gx2, y: y2 },
        { x: x2, y: y2 },
      ]
    }

    return {
      id: e.id,
      sourceId: e.source.id,
      targetId: e.target.id,
      d: buildRoundedOrthogonalPath(points, 4),
    }
  })
}

function FlowchartBox({
  disciplina,
  status,
  isSimulated,
  isDimmed,
  isHighlighted,
  onClick,
  onHover,
  onLeave,
  style,
}) {
  const s = STATUS_STYLES[status]
  const StatusIcon = s.Icon
  const isRep = disciplina.historico?.situacao === 'REP' && status !== 'concluida'
  const isLongName = disciplina.nome.length > 34
  const tipoLabel = disciplina.tipoAula || (disciplina.tipo === 'optativa' ? 'OPT' : 'T')

  return (
    <button
      type="button"
      onClick={() => onClick(disciplina.id)}
      onMouseEnter={onHover ? () => onHover(disciplina.id) : undefined}
      onMouseLeave={onLeave}
      onFocus={onHover ? () => onHover(disciplina.id) : undefined}
      onBlur={onLeave}
      style={style}
      className={`group flex flex-col overflow-hidden rounded-lg border bg-white text-left transition-all duration-150 active:scale-[0.985] dark:bg-[#0b1220] ${s.border} ${
        isHighlighted ? s.ring : 'shadow-sm shadow-slate-300/60 dark:shadow-md dark:shadow-black/30'
      } ${isDimmed ? 'opacity-25 saturate-50' : 'opacity-100'}`}
    >
      {/* Faixa superior colorida com nome da disciplina */}
      <div
        className={`relative flex h-[50px] w-full items-center justify-center px-2 py-1 text-center ${s.headerBg}`}
      >
        {(isRep || isSimulated) && (
          <div className="absolute left-1 top-1 flex items-center gap-0.5">
            {isRep && (
              <span className="rounded bg-amber-200 px-1 py-[1px] text-[8px] font-bold leading-none text-amber-900 ring-1 ring-amber-400/60 dark:bg-amber-500/30 dark:text-amber-200 dark:ring-amber-400/40">
                REP
              </span>
            )}
            {isSimulated && (
              <span
                className="rounded bg-violet-200 px-1 py-[1px] text-[8px] font-bold leading-none text-violet-900 ring-1 ring-violet-400/60 dark:bg-violet-500/30 dark:text-violet-200 dark:ring-violet-400/40"
                title="Alterado manualmente (simulação)"
              >
                SIM
              </span>
            )}
          </div>
        )}

        <StatusIcon
          className={`absolute right-1.5 top-1.5 h-3 w-3 shrink-0 opacity-85 ${s.iconColor}`}
        />

        <span
          className={`line-clamp-3 font-bold leading-[1.15] tracking-tight ${
            isLongName ? 'px-2 text-[9.5px]' : 'px-2.5 text-[10.5px]'
          }`}
        >
          {disciplina.nome}
        </span>
      </div>

      {/* Mini-tabela 2x2 de metadados (estilo fluxograma oficial IFRJ) */}
      <div className="grid h-[40px] w-full grid-cols-2 grid-rows-2 bg-white text-[9.5px] leading-none dark:bg-[#0b1220]">
        <div className="flex items-center justify-center truncate border-b border-r border-slate-200 px-1 font-mono font-semibold text-slate-700 dark:border-slate-700/70 dark:text-slate-300">
          {disciplina.codigo}
        </div>
        <div className="flex items-center justify-center truncate border-b border-slate-200 px-1 text-slate-500 dark:border-slate-700/70 dark:text-slate-400">
          <span className="mr-0.5 text-slate-400 dark:text-slate-500">tipo:</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">{tipoLabel}</span>
        </div>
        <div className="flex items-center justify-center border-r border-slate-200 px-1 text-slate-500 tabular-nums dark:border-slate-700/70 dark:text-slate-400">
          <span className="mr-0.5 text-slate-400 dark:text-slate-500">créd.:</span>
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {disciplina.creditos ?? '—'}
          </span>
        </div>
        <div className="flex items-center justify-center px-1 text-slate-500 tabular-nums dark:text-slate-400">
          <span className="mr-0.5 text-slate-400 dark:text-slate-500">CH:</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {disciplina.cargaHoraria}h
          </span>
        </div>
      </div>
    </button>
  )
}

export default function FluxogramaTab({
  disciplinas,
  academicState,
  onSelectDisciplina,
  theme = 'dark',
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('todas')
  const [optativaView, setOptativaView] = useState('ofertadas')
  const [areaFilter, setAreaFilter] = useState('todas')
  const [showArrows, setShowArrows] = useState(true)
  const [zoom, setZoom] = useState(1)
  const [hoveredId, setHoveredId] = useState(null)

  const scrollContainerRef = useRef(null)
  const isDark = theme === 'dark'

  const { statusMap, initialSet, stats } = academicState
  const normalizedSearch = search.trim().toLowerCase()

  const obrigatorias = useMemo(
    () => disciplinas.filter((d) => d.tipo === 'obrigatoria'),
    [disciplinas]
  )

  const edges = useMemo(() => buildPrerequisiteEdges(obrigatorias), [obrigatorias])

  const hoverRelations = useMemo(() => {
    if (!hoveredId) return null
    const prereqIds = new Set()
    const unlockIds = new Set()
    for (const e of edges) {
      if (e.targetId === hoveredId) prereqIds.add(e.sourceId)
      if (e.sourceId === hoveredId) unlockIds.add(e.targetId)
    }
    return { prereqIds, unlockIds }
  }, [hoveredId, edges])

  const matchesFilter = (d) => {
    const status = statusMap.get(d.id)
    if (statusFilter !== 'todas' && status !== statusFilter) return false
    if (
      normalizedSearch &&
      !d.nome.toLowerCase().includes(normalizedSearch) &&
      !d.codigo.toLowerCase().includes(normalizedSearch) &&
      !(d.area || '').toLowerCase().includes(normalizedSearch)
    ) {
      return false
    }
    return true
  }

  const hasActiveFilter = statusFilter !== 'todas' || normalizedSearch.length > 0

  const periodSummaries = useMemo(() => {
    const summaries = []
    for (let p = 1; p <= NUM_COLS; p++) {
      const list = obrigatorias.filter((d) => d.periodo === p)
      const done = list.filter((d) => statusMap.get(d.id) === 'concluida').length
      const ch = list.reduce((sum, d) => sum + d.cargaHoraria, 0)
      const cr = list.reduce((sum, d) => sum + (d.creditos || 0), 0)
      summaries.push({ periodo: p, done, total: list.length, ch, cr })
    }
    return summaries
  }, [obrigatorias, statusMap])

  const optativasAreas = useMemo(() => {
    const set = new Set()
    for (const d of disciplinas) {
      if (d.tipo === 'optativa' && d.area) set.add(d.area)
    }
    return ['todas', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))]
  }, [disciplinas])

  const optativasFiltradas = useMemo(() => {
    return disciplinas
      .filter((d) => d.tipo === 'optativa')
      .filter((d) => {
        if (optativaView === 'ofertadas' && (d.ofertas?.length || 0) === 0) return false
        if (areaFilter !== 'todas' && d.area !== areaFilter) return false
        return matchesFilter(d)
      })
      .sort((a, b) => {
        const oa = (a.ofertas?.length || 0) > 0 ? 0 : 1
        const ob = (b.ofertas?.length || 0) > 0 ? 0 : 1
        if (oa !== ob) return oa - ob
        return a.nome.localeCompare(b.nome, 'pt-BR')
      })
  }, [disciplinas, optativaView, areaFilter, statusFilter, normalizedSearch, statusMap])

  const totalOptativasOfertadas = useMemo(
    () => disciplinas.filter((d) => d.tipo === 'optativa' && (d.ofertas?.length || 0) > 0).length,
    [disciplinas]
  )
  const totalOptativas = useMemo(
    () => disciplinas.filter((d) => d.tipo === 'optativa').length,
    [disciplinas]
  )

  const scrollToPeriod = (periodo) => {
    const container = scrollContainerRef.current
    if (!container) return
    const targetLeft = Math.max(0, (colX(periodo - 1) - PAD_X) * zoom)
    container.scrollTo({ left: targetLeft, behavior: 'smooth' })
  }

  const scrollToOptativas = () => {
    const el = document.getElementById('secao-optativas')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const renderedEdges = useMemo(() => {
    const dimmed = []
    const normal = []
    const highlighted = []

    for (const e of edges) {
      if (!hoveredId) {
        normal.push({ ...e, kind: 'normal' })
      } else if (e.targetId === hoveredId) {
        const preDone = statusMap.get(e.sourceId) === 'concluida'
        highlighted.push({ ...e, kind: preDone ? 'prereq-done' : 'prereq-missing' })
      } else if (e.sourceId === hoveredId) {
        highlighted.push({ ...e, kind: 'unlock' })
      } else {
        dimmed.push({ ...e, kind: 'dimmed' })
      }
    }
    return [...dimmed, ...normal, ...highlighted]
  }, [edges, hoveredId, statusMap])

  const arrowColors = isDark
    ? {
        normal: '#64748b',
        normalOpacity: 0.45,
        dimmed: '#475569',
        dimmedOpacity: 0.1,
        done: '#10b981',
        missing: '#f43f5e',
        unlock: '#38bdf8',
      }
    : {
        normal: '#64748b',
        normalOpacity: 0.58,
        dimmed: '#94a3b8',
        dimmedOpacity: 0.16,
        done: '#059669',
        missing: '#e11d48',
        unlock: '#0284c7',
      }

  return (
    <div className="space-y-8">
      {/* Toolbar: Search, Status Filters, Arrows, Zoom, Quick Jump */}
      <div className="rounded-2xl border border-slate-200 bg-white/90 p-3.5 shadow-sm transition-colors dark:border-slate-800/90 dark:bg-slate-900/60 dark:shadow-none sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar matéria ou código..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-9 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700/80 dark:bg-slate-950/70 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-sky-500/70"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'todas', label: 'Todas' },
              { id: 'concluida', label: 'Verdes (Concluídas)' },
              { id: 'disponivel', label: 'Azuis (Disponíveis)' },
              { id: 'bloqueada', label: 'Vermelhas (Bloqueadas)' },
            ].map((item) => {
              const active = statusFilter === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStatusFilter(item.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-sky-500/15 text-sky-800 ring-1 ring-sky-500/40 dark:bg-sky-500/20 dark:text-sky-300 dark:ring-sky-400/40'
                      : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800/70 dark:text-slate-400 dark:ring-slate-700/60 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Second Row: Period jump + Arrows + Zoom */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            <span className="mr-1 shrink-0 text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Ir para:
            </span>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => scrollToPeriod(p)}
                className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white"
              >
                {p}º
              </button>
            ))}
            <button
              type="button"
              onClick={scrollToOptativas}
              className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200 transition hover:bg-indigo-200/80 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/30 dark:hover:bg-indigo-500/30"
            >
              <Sparkles className="h-3 w-3" />
              Optativas
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowArrows((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 transition ${
                showArrows
                  ? 'bg-emerald-50 text-emerald-800 ring-emerald-300 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/30 dark:hover:bg-emerald-500/25'
                  : 'bg-slate-100 text-slate-600 ring-slate-200 hover:text-slate-900 dark:bg-slate-800/70 dark:text-slate-400 dark:ring-slate-700/60 dark:hover:text-slate-200'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5" />
              Setas: {showArrows ? 'Ligadas' : 'Desligadas'}
            </button>

            <div className="inline-flex items-center gap-0.5 rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200 dark:bg-slate-950/75 dark:ring-slate-800">
              <ZoomIn className="ml-1.5 mr-1 h-3.5 w-3.5 text-slate-500" />
              {[
                { label: '75%', value: 0.75 },
                { label: '90%', value: 0.9 },
                { label: '100%', value: 1 },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setZoom(opt.value)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-bold transition tabular-nums ${
                    zoom === opt.value
                      ? 'bg-sky-500/15 text-sky-800 ring-1 ring-sky-500/35 dark:bg-sky-500/25 dark:text-sky-300 dark:ring-sky-400/35'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Official-Style Flowchart Diagram */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors dark:border-slate-800/90 dark:bg-slate-900/55 dark:shadow-xl dark:shadow-black/25">
        {/* Banner Title matching official IFRJ Fluxograma header */}
        <div className="flex flex-col gap-1.5 border-b border-slate-200 bg-gradient-to-r from-slate-100 via-white to-slate-100 px-4 py-3.5 dark:border-slate-800/90 dark:from-slate-950 dark:via-[#0d1526] dark:to-slate-950 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-bold italic tracking-tight text-slate-900 dark:text-white sm:text-lg">
              Curso Superior — Licenciatura em Matemática
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
              Fluxograma oficial com setas de pré-requisito. Clique em qualquer matéria para ver ementa, horários e simular conclusão.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-800/70 dark:ring-slate-700/60">
              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
              Pré-req. feito
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-800/70 dark:ring-slate-700/60">
              <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" />
              Pré-req. falta
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 ring-1 ring-slate-200 dark:bg-slate-800/70 dark:ring-slate-700/60">
              <span className="h-2 w-2 rounded-full bg-sky-500 dark:bg-sky-400" />
              Libera matéria
            </span>
          </div>
        </div>

        {/* Scrollable Scaled Canvas */}
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto bg-slate-50 p-3 transition-colors dark:bg-[#070b14] sm:p-4"
        >
          <div
            style={{
              width: `${Math.round(CANVAS_W * zoom)}px`,
              height: `${Math.round(CANVAS_H * zoom)}px`,
              position: 'relative',
              margin: '0 auto',
            }}
          >
            <div
              style={{
                width: `${CANVAS_W}px`,
                height: `${CANVAS_H}px`,
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                position: 'relative',
              }}
            >
              {/* Column Period Headers */}
              {periodSummaries.map((ps, colIdx) => {
                const isComplete = ps.done === ps.total && ps.total > 0
                return (
                  <div
                    key={`hdr-${ps.periodo}`}
                    style={{
                      position: 'absolute',
                      left: colX(colIdx),
                      top: 12,
                      width: COL_W,
                      height: 30,
                    }}
                    className={`flex items-center justify-center rounded-lg border text-xs font-bold tracking-tight ${
                      isComplete
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-slate-300 bg-white text-slate-800 shadow-xs dark:border-slate-700/70 dark:bg-slate-900/90 dark:text-slate-200 dark:shadow-none'
                    }`}
                  >
                    {ps.periodo}º Período
                  </div>
                )
              })}

              {/* SVG Orthogonal Prerequisite Arrows */}
              {showArrows && (
                <svg
                  width={CANVAS_W}
                  height={CANVAS_H}
                  className="pointer-events-none absolute inset-0"
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id="arrow-normal"
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="5.5"
                      markerHeight="5.5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 7 4 L 0 7 z" fill={arrowColors.normal} />
                    </marker>
                    <marker
                      id="arrow-dimmed"
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 7 4 L 0 7 z" fill={arrowColors.dimmed} />
                    </marker>
                    <marker
                      id="arrow-prereq-done"
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 7 4 L 0 7 z" fill={arrowColors.done} />
                    </marker>
                    <marker
                      id="arrow-prereq-missing"
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 7 4 L 0 7 z" fill={arrowColors.missing} />
                    </marker>
                    <marker
                      id="arrow-unlock"
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="6.5"
                      markerHeight="6.5"
                      orient="auto"
                    >
                      <path d="M 0 1 L 7 4 L 0 7 z" fill={arrowColors.unlock} />
                    </marker>
                  </defs>

                  {renderedEdges.map((edge) => {
                    const styleMap = {
                      normal: {
                        stroke: arrowColors.normal,
                        opacity: arrowColors.normalOpacity,
                        width: 1.35,
                        marker: 'url(#arrow-normal)',
                      },
                      dimmed: {
                        stroke: arrowColors.dimmed,
                        opacity: arrowColors.dimmedOpacity,
                        width: 1.1,
                        marker: 'url(#arrow-dimmed)',
                      },
                      'prereq-done': {
                        stroke: arrowColors.done,
                        opacity: 1,
                        width: 2.3,
                        marker: 'url(#arrow-prereq-done)',
                      },
                      'prereq-missing': {
                        stroke: arrowColors.missing,
                        opacity: 1,
                        width: 2.3,
                        marker: 'url(#arrow-prereq-missing)',
                      },
                      unlock: {
                        stroke: arrowColors.unlock,
                        opacity: 1,
                        width: 2.3,
                        marker: 'url(#arrow-unlock)',
                      },
                    }[edge.kind]

                    return (
                      <path
                        key={edge.id}
                        d={edge.d}
                        fill="none"
                        stroke={styleMap.stroke}
                        strokeOpacity={styleMap.opacity}
                        strokeWidth={styleMap.width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        markerEnd={styleMap.marker}
                        style={{ transition: 'stroke-opacity 150ms ease, stroke-width 150ms ease' }}
                      />
                    )
                  })}
                </svg>
              )}

              {/* Flowchart Boxes */}
              {obrigatorias.map((d) => {
                if (!d.fluxogramaRow) return null
                const colIdx = d.periodo - 1
                const rowIdx = d.fluxogramaRow - 1
                const status = statusMap.get(d.id)
                const isSimulated = (status === 'concluida') !== initialSet.has(d.id)

                const isHoveredSelf = hoveredId === d.id
                const isRelatedHover =
                  hoveredId !== null &&
                  (isHoveredSelf ||
                    hoverRelations?.prereqIds.has(d.id) ||
                    hoverRelations?.unlockIds.has(d.id))
                const matches = matchesFilter(d)

                const isDimmed =
                  (hoveredId !== null && !isRelatedHover) || (hasActiveFilter && !matches)
                const isHighlighted =
                  isRelatedHover || (hasActiveFilter && matches && hoveredId === null)

                return (
                  <FlowchartBox
                    key={d.id}
                    disciplina={d}
                    status={status}
                    isSimulated={isSimulated}
                    isDimmed={isDimmed}
                    isHighlighted={isHighlighted}
                    onClick={onSelectDisciplina}
                    onHover={setHoveredId}
                    onLeave={() => setHoveredId(null)}
                    style={{
                      position: 'absolute',
                      left: colX(colIdx),
                      top: rowY(rowIdx),
                      width: COL_W,
                      height: ROW_H,
                    }}
                  />
                )
              })}

              {/* Summary Footer Row under each Period Column */}
              {periodSummaries.map((ps, colIdx) => {
                const isComplete = ps.done === ps.total && ps.total > 0
                return (
                  <div
                    key={`ftr-${ps.periodo}`}
                    style={{
                      position: 'absolute',
                      left: colX(colIdx),
                      top: GRID_BOTTOM + FOOTER_GAP,
                      width: COL_W,
                      height: FOOTER_H,
                    }}
                    className={`flex flex-col justify-between overflow-hidden rounded-lg border text-[10px] ${
                      isComplete
                        ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-500/40 dark:bg-emerald-950/30'
                        : 'border-slate-300 bg-white dark:border-slate-700/75 dark:bg-slate-900/90'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-slate-200 px-2 py-1 dark:border-slate-700/60">
                      <span className="text-slate-500 dark:text-slate-400">Carga Horária</span>
                      <span className="font-bold text-slate-900 tabular-nums dark:text-slate-100">
                        {ps.ch}h
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-2 py-1">
                      <span className="text-slate-500 tabular-nums dark:text-slate-400">
                        <strong className="text-slate-800 dark:text-slate-200">{ps.cr}</strong> créd.
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          isComplete
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {ps.done}/{ps.total} feitas
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-100/80 px-4 py-2 text-center text-[11px] text-slate-500 dark:border-slate-800/80 dark:bg-slate-950/60">
          Passe o mouse em uma matéria para destacar pré-requisitos e liberações • Use{' '}
          <strong className="text-slate-700 dark:text-slate-400">75%</strong> para ver os 8 períodos de uma vez no monitor • No celular, deslize para os lados.
        </div>
      </section>

      {/* Seção Dedicada: Matérias Optativas */}
      <section
        id="secao-optativas"
        className="scroll-mt-24 rounded-2xl border border-indigo-200 bg-gradient-to-b from-indigo-50/60 to-white p-4 shadow-sm transition-colors dark:border-indigo-500/25 dark:from-indigo-950/20 dark:to-slate-900/50 dark:shadow-none sm:p-6"
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 dark:border-slate-800/80 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Matérias Optativas
              </h2>
              <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800 ring-1 ring-indigo-200 tabular-nums dark:bg-indigo-500/20 dark:text-indigo-200 dark:ring-indigo-400/30">
                {formatHoras(stats.horasOptativasConcluidas)} / {formatHoras(stats.metaOptativas)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
              Marque uma optativa como concluída para somar automaticamente a carga horária dela na sua meta de 162h.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200 dark:bg-slate-950/70 dark:ring-slate-800">
              <button
                type="button"
                onClick={() => setOptativaView('ofertadas')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  optativaView === 'ofertadas'
                    ? 'bg-indigo-100 text-indigo-800 ring-1 ring-indigo-300 dark:bg-indigo-500/25 dark:text-indigo-200 dark:ring-indigo-400/30'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Ofertadas agora ({totalOptativasOfertadas})
              </button>
              <button
                type="button"
                onClick={() => setOptativaView('todas')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  optativaView === 'todas'
                    ? 'bg-indigo-100 text-indigo-800 ring-1 ring-indigo-300 dark:bg-indigo-500/25 dark:text-indigo-200 dark:ring-indigo-400/30'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Todas do curso ({totalOptativas})
              </button>
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
              <select
                value={areaFilter}
                onChange={(e) => setAreaFilter(e.target.value)}
                aria-label="Filtrar optativas por área"
                className="rounded-xl border border-slate-300 bg-white py-2 pl-8 pr-7 text-xs font-medium text-slate-800 outline-none transition focus:border-indigo-500 dark:border-slate-700/80 dark:bg-slate-950/80 dark:text-slate-200 dark:focus:border-indigo-400"
              >
                {optativasAreas.map((area) => (
                  <option key={area} value={area}>
                    {area === 'todas' ? 'Todas as áreas' : area}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {optativasFiltradas.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
              Nenhuma optativa encontrada com os filtros atuais.
            </p>
            <button
              type="button"
              onClick={() => {
                setOptativaView('todas')
                setAreaFilter('todas')
                setStatusFilter('todas')
                setSearch('')
              }}
              className="mt-3 rounded-xl bg-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {optativasFiltradas.map((d) => {
              const status = statusMap.get(d.id)
              const isSimulated = (status === 'concluida') !== initialSet.has(d.id)
              const hasOferta = (d.ofertas?.length || 0) > 0
              return (
                <div key={d.id} className="flex flex-col">
                  <FlowchartBox
                    disciplina={{ ...d, tipoAula: 'OPT' }}
                    status={status}
                    isSimulated={isSimulated}
                    isDimmed={false}
                    isHighlighted={false}
                    onClick={onSelectDisciplina}
                    style={{ width: '100%', height: ROW_H }}
                  />
                  <div className="mt-1 flex items-center justify-between gap-2 px-1 text-[10px]">
                    <span className="truncate font-medium text-slate-500">{d.area || 'Geral'}</span>
                    {hasOferta ? (
                      <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-sky-700 dark:text-sky-400">
                        <CalendarClock className="h-3 w-3" />
                        Ofertada
                      </span>
                    ) : (
                      <span className="shrink-0 text-slate-400 dark:text-slate-600">Sem oferta</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
