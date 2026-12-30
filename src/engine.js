import bank from './bank.json' with { type: 'json' }
import review from './review.json' with { type: 'json' }

export const questions = bank.questions
export const cards = review.items
export const books = [...bank.books, ...review.books]
export const isReview = (version) => version >= bank.books.length
export const names = ['学习通原版', '复习目录版', '名词解释与简答题', '计算题重点']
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
export function blankMatches(run, id, unordered = questions[id].unordered) {
  const { blanks } = questions[id]
  const remaining = unordered ? [...blanks] : null
  return blanks.map((keys, i) => {
    const value = normalize(run.answers[id]?.[i])
    if (!value) return false
    const matches = (group) => group.some((key) => normalize(key) === value)
    if (!unordered) return matches(keys)
    // 同一组的备选答案只占一个名额，例如“字节”和“字符”。
    const index = remaining.findIndex(matches)
    if (index < 0) return false
    remaining.splice(index, 1)
    return true
  })
}
export function correct(run, id) {
  const q = questions[id]
  return (
    ready(run, id) &&
    (q.blanks.length ? blankMatches(run, id).every(Boolean) : run.answers[id] === q.ans)
  )
}
export function newReading(ids) {
  return { ids: [...ids], at: 0, seen: { [ids[0]]: true } }
}
export function count(run) {
  if (run?.seen) return run.ids.filter((id) => run.seen[id]).length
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
    !Number.isInteger(saved.version) ||
    !books[saved.version] ||
    !Array.isArray(saved.errors) ||
    saved.errors.length !== 2
  )
    return initialState()
  const state = { ...initialState(), ...saved }
  for (const [k, r] of Object.entries(state.runs)) {
    const v = Number(k.split(':')[0])
    const validIds = versions[v]
    if (
      !r?.ids?.length ||
      !r.ids.every((id) => validIds?.includes(id)) ||
      !r.ids[r.at] ||
      (isReview(v) ? !r.seen || typeof r.seen !== 'object' : !r.answers || !r.checked)
    )
      delete state.runs[k]
  }
  state.errors = state.errors.map((items, v) =>
    Object.fromEntries(Object.entries(items || {}).filter(([id]) => versions[v].includes(id))),
  )
  // 旧记录没有判题时间。仅在留存的已判答案都因换序被误判时移出错题本。
  state.errors.forEach((mistakes, v) => {
    for (const id of Object.keys(mistakes)) {
      const q = questions[id]
      if (!q.unordered) continue
      const attempts = Object.entries(state.runs)
        .filter(([key, r]) => key.startsWith(v + ':') && r.ids.includes(id) && r.checked[id])
        .map(([, r]) => r)
      if (
        attempts.length &&
        attempts.every((r) => correct(r, id) && blankMatches(r, id, false).includes(false))
      )
        delete mistakes[id]
    }
  })
  return state
}

export function clearRecords(state, all = false) {
  for (const key of Object.keys(state.runs)) {
    const v = Number(key.split(':')[0])
    if (v === state.version || (all && isReview(v) === isReview(state.version))) delete state.runs[key]
  }
  if (isReview(state.version)) return
  if (all) state.errors = [{}, {}]
  else state.errors[state.version] = {}
}
