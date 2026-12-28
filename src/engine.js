import bank from './bank.json' with { type: 'json' }

export const { questions, books } = bank
export const names = ['原版', '复习目录版']
export const versions = books.map((chaps) => chaps.flatMap((c) => c.ids))
export const normalize = (value) =>
  String(value ?? '')
    .normalize('NFKC')
    .replace(/\s/g, '')
    .toLowerCase()
export const pct = (n, total) => Math.round((n * 100) / total)
export const isChapter = (k) => /^c\d+$/.test(k)
export const modeText = (m) => (m === 'each' ? '逐题显示答案' : '交卷后显示答案')

export function sample(ids, n) {
  if (!Number.isInteger(n) || n < 1 || n > ids.length) throw new RangeError('抽题数量超出范围')
  const result = [...ids]
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (result.length - i))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result.slice(0, n)
}
export function newRun(ids, mode, at = 0) {
  return { ids: [...ids], mode, at, answers: {}, checked: {}, finished: false }
}
export function ready(run, id) {
  const a = run.answers[id],
    q = questions[id]
  return q.blanks.length ? q.blanks.every((_, i) => normalize(a?.[i])) : !!a
}
export function correctBlank(run, id, i) {
  return questions[id].blanks[i].some((s) => normalize(s) === normalize(run.answers[id]?.[i]))
}
export function correct(run, id) {
  const q = questions[id]
  return (
    ready(run, id) &&
    (q.blanks.length ? q.blanks.every((_, i) => correctBlank(run, id, i)) : run.answers[id] === q.ans)
  )
}
export function count(run) {
  return run ? run.ids.filter((id) => ready(run, id)).length : 0
}
export function score(run) {
  return run.ids.filter((id) => correct(run, id)).length
}
export function grade(run, id, mistakes) {
  if (run.checked[id]) return
  if (correct(run, id)) delete mistakes[id]
  else mistakes[id] = true
  run.checked[id] = true
}
export function choose(run, id, code) {
  if (run.checked[id]) return
  const a = run.answers[id] || ''
  run.answers[id] =
    questions[id].kind !== '多选题'
      ? code
      : a.includes(code)
        ? a.replace(code, '')
        : [...a, code].sort().join('')
}
export function finish(run, mistakes) {
  run.ids.forEach((id) => grade(run, id, mistakes))
  run.finished = true
}
export function initialState() {
  return { version: 1, mode: 'each', dark: false, runs: {}, errors: [{}, {}], amount: 20 }
}
export function restore(raw) {
  const saved = JSON.parse(raw || 'null')
  if (
    !saved ||
    ![0, 1].includes(saved.version) ||
    !Array.isArray(saved.errors) ||
    saved.errors.length !== 2
  )
    return initialState()
  const state = { ...initialState(), ...saved }
  for (const [k, r] of Object.entries(state.runs)) {
    const validIds = versions[Number(k.split(':')[0])]
    if (
      !r?.ids?.length ||
      !r.ids.every((id) => validIds?.includes(id)) ||
      !r.ids[r.at] ||
      !r.answers ||
      !r.checked
    )
      delete state.runs[k]
  }
  state.errors = state.errors.map((items, v) =>
    Object.fromEntries(Object.entries(items || {}).filter(([id]) => versions[v].includes(id))),
  )
  return state
}

export function clearRecords(state, all = false) {
  for (const key of Object.keys(state.runs)) {
    if (all || key.startsWith(state.version + ':')) delete state.runs[key]
  }
  if (all) state.errors = [{}, {}]
  else state.errors[state.version] = {}
}
