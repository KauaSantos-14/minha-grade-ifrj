/**
 * Retorna o conjunto inicial de disciplinas concluídas a partir do histórico do SIGAA.
 */
export function getInitialCompletedSet(gradeData) {
  const set = new Set()
  for (const d of gradeData.disciplinas) {
    if (d.historico?.concluida) {
      set.add(d.id)
    }
  }
  return set
}

/**
 * Formata um número de horas em padrão pt-BR (ex: 567 -> "567h", 3226.5 -> "3.226,5h").
 */
export function formatHoras(valor) {
  return `${Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: Number.isInteger(valor) ? 0 : 1,
    maximumFractionDigits: 1,
  })}h`
}

/**
 * Formata os horários de uma oferta agrupando por dia.
 * Ex: Seg 19:20–22:20 • Ter 17:50–19:20
 */
export function formatOfertaHorarios(oferta, horariosPadrao) {
  const slotMap = new Map(horariosPadrao.map((h) => [h.id, h]))
  const slotOrder = new Map(horariosPadrao.map((h, i) => [h.id, i]))
  const byDay = new Map()

  for (const h of oferta.horarios) {
    if (!byDay.has(h.dia)) byDay.set(h.dia, [])
    byDay.get(h.dia).push(h.slotId)
  }

  const dayAbbr = {
    Segunda: 'Seg',
    Terça: 'Ter',
    Quarta: 'Qua',
    Quinta: 'Qui',
    Sexta: 'Sex',
    Sábado: 'Sáb',
  }

  const parts = []
  for (const [dia, slotIds] of byDay.entries()) {
    const sorted = [...slotIds].sort((a, b) => (slotOrder.get(a) ?? 0) - (slotOrder.get(b) ?? 0))
    const ranges = []
    let startIdx = 0
    for (let i = 0; i < sorted.length; i++) {
      const isLast = i === sorted.length - 1
      const currOrder = slotOrder.get(sorted[i]) ?? 0
      const nextOrder = isLast ? -999 : slotOrder.get(sorted[i + 1]) ?? -999
      if (isLast || nextOrder !== currOrder + 1) {
        const firstSlot = slotMap.get(sorted[startIdx])
        const lastSlot = slotMap.get(sorted[i])
        if (firstSlot && lastSlot) {
          ranges.push(`${firstSlot.inicio}–${lastSlot.fim}`)
        }
        startIdx = i + 1
      }
    }
    parts.push(`${dayAbbr[dia] || dia} ${ranges.join(', ')}`)
  }
  return parts.join(' • ')
}

/**
 * Calcula o status de todas as disciplinas e todas as estatísticas de progresso.
 */
export function computeAcademicState(gradeData, completedSet) {
  const { disciplinas, metas } = gradeData
  const byId = new Map(disciplinas.map((d) => [d.id, d]))
  const initialSet = getInitialCompletedSet(gradeData)

  // Mapa reverso: quais matérias dependem de cada disciplina
  const unlocksMap = new Map()
  for (const d of disciplinas) {
    for (const preId of d.prerequisitos || []) {
      if (!unlocksMap.has(preId)) unlocksMap.set(preId, [])
      unlocksMap.get(preId).push(d.id)
    }
  }

  // Obrigatórias pedagógicas e créditos por faixa de período
  const pedagogicas = disciplinas.filter((d) => d.tipo === 'obrigatoria' && d.pedagogica)
  const obrigatoriasAte4NaoPed = disciplinas.filter(
    (d) => d.tipo === 'obrigatoria' && !d.pedagogica && d.periodo >= 1 && d.periodo <= 4
  )
  const obrigatoriasAte6 = disciplinas.filter(
    (d) => d.tipo === 'obrigatoria' && d.periodo >= 1 && d.periodo <= 6
  )

  const creditosAte4Total = obrigatoriasAte4NaoPed.reduce((sum, d) => sum + (d.creditos || 0), 0)
  const creditosAte4Feitos = obrigatoriasAte4NaoPed
    .filter((d) => completedSet.has(d.id))
    .reduce((sum, d) => sum + (d.creditos || 0), 0)
  const creditosAte4Necessarios = Math.ceil(creditosAte4Total * 0.75)
  const pedagogicasFeitas = pedagogicas.filter((d) => completedSet.has(d.id))
  const pedagogicasFaltando = pedagogicas.filter((d) => !completedSet.has(d.id))
  const estagio1Check = {
    pedagogicasOk: pedagogicasFaltando.length === 0,
    pedagogicasFeitas: pedagogicasFeitas.length,
    pedagogicasTotal: pedagogicas.length,
    pedagogicasFaltando: pedagogicasFaltando.map((d) => ({ id: d.id, nome: d.nome })),
    creditosFeitos: creditosAte4Feitos,
    creditosTotal: creditosAte4Total,
    creditosNecessarios: creditosAte4Necessarios,
    percentual: creditosAte4Total > 0 ? Math.round((creditosAte4Feitos / creditosAte4Total) * 100) : 0,
    atendido: pedagogicasFaltando.length === 0 && creditosAte4Feitos >= creditosAte4Necessarios,
  }

  const creditosAte6Total = obrigatoriasAte6.reduce((sum, d) => sum + (d.creditos || 0), 0)
  const creditosAte6Feitos = obrigatoriasAte6
    .filter((d) => completedSet.has(d.id))
    .reduce((sum, d) => sum + (d.creditos || 0), 0)
  const creditosAte6Necessarios = Math.ceil(creditosAte6Total * 0.75)
  const tcc1Check = {
    pesquisaOk: completedSet.has('LMA19037'),
    creditosFeitos: creditosAte6Feitos,
    creditosTotal: creditosAte6Total,
    creditosNecessarios: creditosAte6Necessarios,
    percentual: creditosAte6Total > 0 ? Math.round((creditosAte6Feitos / creditosAte6Total) * 100) : 0,
    atendido: completedSet.has('LMA19037') && creditosAte6Feitos >= creditosAte6Necessarios,
  }

  const statusMap = new Map()
  const specialPrereqDetails = new Map()
  const missingPrereqsMap = new Map()

  let obrigatoriasConcluidas = 0
  let totalObrigatorias = 0
  let horasObrigatoriasConcluidas = 0
  let horasOptativasConcluidas = 0
  let optativasConcluidasCount = 0
  let disponiveisCount = 0
  let bloqueadasCount = 0
  let hasManualOverrides = false

  for (const d of disciplinas) {
    const isCompleted = completedSet.has(d.id)
    const wasInitiallyCompleted = initialSet.has(d.id)
    if (isCompleted !== wasInitiallyCompleted) {
      hasManualOverrides = true
    }

    const missing = (d.prerequisitos || []).filter((preId) => !completedSet.has(preId))
    missingPrereqsMap.set(d.id, missing)

    let specialOk = true
    if (d.prerequisitoEspecial?.tipo === 'estagio1') {
      specialOk = estagio1Check.atendido
      specialPrereqDetails.set(d.id, estagio1Check)
    } else if (d.prerequisitoEspecial?.tipo === 'tcc1') {
      specialOk = tcc1Check.atendido
      specialPrereqDetails.set(d.id, tcc1Check)
    }

    let status
    if (isCompleted) {
      status = 'concluida'
    } else if (missing.length === 0 && specialOk) {
      status = 'disponivel'
      disponiveisCount++
    } else {
      status = 'bloqueada'
      bloqueadasCount++
    }
    statusMap.set(d.id, status)

    if (d.tipo === 'obrigatoria') {
      totalObrigatorias++
      if (isCompleted) {
        obrigatoriasConcluidas++
        horasObrigatoriasConcluidas += d.cargaHoraria
      }
    } else if (isCompleted) {
      optativasConcluidasCount++
      horasOptativasConcluidas += d.cargaHoraria
    }
  }

  const horasComplementaresRealizadas = metas.horasComplementaresRealizadas || 0
  const horasOptativasContabilizadas = Math.min(horasOptativasConcluidas, metas.horasOptativas)
  const horasTotaisConcluidas =
    horasObrigatoriasConcluidas + horasOptativasContabilizadas + horasComplementaresRealizadas
  const percentualCurso = Math.min(100, (horasTotaisConcluidas / metas.horasTotaisCurso) * 100)
  const percentualObrigatorias =
    totalObrigatorias > 0 ? (obrigatoriasConcluidas / totalObrigatorias) * 100 : 0
  const percentualOptativas = Math.min(100, (horasOptativasConcluidas / metas.horasOptativas) * 100)

  return {
    byId,
    unlocksMap,
    statusMap,
    missingPrereqsMap,
    specialPrereqDetails,
    initialSet,
    hasManualOverrides,
    stats: {
      obrigatoriasConcluidas,
      totalObrigatorias,
      horasObrigatoriasConcluidas,
      horasObrigatoriasTotal: metas.horasObrigatorias,
      optativasConcluidasCount,
      horasOptativasConcluidas,
      metaOptativas: metas.horasOptativas,
      horasOptativasRestantes: Math.max(0, metas.horasOptativas - horasOptativasConcluidas),
      horasComplementaresRealizadas,
      horasComplementaresTotal: metas.horasComplementares,
      horasTotaisConcluidas,
      horasTotaisCurso: metas.horasTotaisCurso,
      percentualCurso,
      percentualObrigatorias,
      percentualOptativas,
      disponiveisCount,
      bloqueadasCount,
    },
  }
}

/**
 * Calcula mapa de ocupação e conflitos de horário entre turmas selecionadas.
 * Cada item em selectedTurmas tem: { disciplina, oferta }
 */
export function computeScheduleConflicts(selectedTurmas, horariosPadrao) {
  const slotInfoMap = new Map(horariosPadrao.map((h) => [h.id, h]))
  const slotMap = {}
  const conflicts = []
  const conflictingTurmaIds = new Set()

  for (const item of selectedTurmas) {
    for (const h of item.oferta.horarios) {
      const key = `${h.dia}-${h.slotId}`
      if (!slotMap[key]) slotMap[key] = []
      slotMap[key].push(item)
    }
  }

  for (const [key, items] of Object.entries(slotMap)) {
    if (items.length > 1) {
      const [dia, slotId] = key.split('-')
      const info = slotInfoMap.get(slotId)
      conflicts.push({
        key,
        dia,
        slotId,
        inicio: info?.inicio || '',
        fim: info?.fim || '',
        turno: info?.turno || '',
        turmas: items,
      })
      for (const item of items) {
        conflictingTurmaIds.add(item.oferta.turmaId)
      }
    }
  }

  return { slotMap, conflicts, conflictingTurmaIds }
}
