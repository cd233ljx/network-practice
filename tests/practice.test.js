import test from 'node:test'
import katex from 'katex'
import assert from 'node:assert/strict'
import {
  books,
  cards,
  names,
  count,
  newReading,
  questions,
  versions,
  sample,
  choose,
  correct,
  blankMatches,
  ready,
  finish,
  grade,
  score,
  newRun,
  clearRecords,
  initialState,
  restore,
} from '../src/engine.js'

test('两个版本各章题量、题号和筛选范围一致', () => {
  assert.deepEqual(
    books.slice(0, 2).map((chaps) => chaps.map((c) => c.ids.length)),
    [
      [19, 18, 29, 35, 34, 30],
      [20, 19, 23, 29, 33, 13],
    ],
  )
  assert.equal(Object.keys(questions).length, 165)
  for (const ids of versions) assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(new Set(versions[0]), new Set(Object.keys(questions)))
  assert.deepEqual(
    new Set(versions[1]),
    new Set(versions[0].filter((id) => !questions[id].sec.startsWith('*'))),
  )
  assert.equal(versions[1][0], '1-2')
})
test('逐题检查备选答案、选项编号及两版交卷分数', () => {
  for (const ids of versions.slice(0, 2)) {
    const r = newRun(ids, 'end')
    for (const id of ids) {
      const q = questions[id]
      assert.ok(q.text && q.ans && q.sec)
      assert.equal(ready(r, id), false)
      if (q.kind === '填空题') {
        assert.equal(q.blanks.length, q.text.split('（　）').length - 1)
        r.answers[id] = q.blanks.map((keys) => keys.at(-1).toLowerCase())
      } else if (q.kind === '判断题') {
        assert.ok(['对', '错'].includes(q.ans))
        choose(r, id, q.ans)
      } else {
        assert.equal(q.kind === '多选题', q.ans.length > 1)
        for (const code of [...q.ans].reverse()) {
          assert.ok(q.options[code.charCodeAt(0) - 65])
          choose(r, id, code)
        }
      }
      assert.equal(correct(r, id), true, id)
    }
    const wrong = {}
    assert.deepEqual(r.checked, {})
    finish(r, wrong)
    assert.equal(score(r), ids.length)
    assert.deepEqual(wrong, {})
  }
})
test('确认后锁定作答，漏答进入错题本，重练移除错题', () => {
  const ids = ['1-9', '1-16', '1-1'],
    wrong = {}
  const r = newRun(ids, 'each')
  choose(r, ids[0], '错')
  grade(r, ids[0], wrong)
  choose(r, ids[0], '对')
  assert.equal(r.answers[ids[0]], '错')
  choose(r, ids[1], 'B')
  assert.equal(correct(r, ids[1]), false)
  r.answers[ids[2]] = ['电路', '分组']
  assert.equal(ready(r, ids[2]), false)
  finish(r, wrong)
  assert.deepEqual(Object.keys(wrong), ids.slice(1))
  const repeat = newRun(ids.slice(1), 'each')
  choose(repeat, ids[1], 'B')
  choose(repeat, ids[1], 'D')
  grade(repeat, ids[1], wrong)
  assert.deepEqual(Object.keys(wrong), ['1-1'])
})
test('抽题只从所选版本取样，不改变原顺序', () => {
  for (const ids of versions) {
    const before = [...ids]
    for (const n of [1, Math.min(17, ids.length - 1), ids.length]) {
      const used = sample(ids, n)
      assert.equal(new Set(used).size, n)
      assert.ok(used.every((id) => ids.includes(id)))
    }
    for (const n of [-1, 0, 1.5, ids.length + 1]) assert.throws(() => sample(ids, n), RangeError)
    assert.deepEqual(ids, before)
  }
})
test('兼容旧版 v1 进度', () => {
  const state = initialState()
  state.runs['1:c0'] = newRun(books[1][0].ids, 'each', 4)
  state.runs['1:c0'].answers['1-2'] = ['连通性', '资源共享']
  state.errors[0]['4-17'] = true
  assert.deepEqual(restore(JSON.stringify(state)), state)
})

test('按版本清空章节、随机与重练记录，保留其他版本和偏好', () => {
  const s = initialState()
  s.dark = true
  s.mode = 'end'
  s.errors = [{ '1-9': true }, { '1-2': true }]
  for (const v of [0, 1])
    for (const k of ['c0', 'retry', 'random', 'errors']) s.runs[v + ':' + k] = newRun(['1-2'], 'each')
  clearRecords(s)
  assert.deepEqual(Object.keys(s.runs), ['0:c0', '0:retry', '0:random', '0:errors'])
  assert.deepEqual(s.errors, [{ '1-9': true }, {}])
  clearRecords(s, true)
  assert.deepEqual(s, { ...initialState(), mode: 'end', dark: true })
})

test('四个独立分类和两份阅读资料的章节、原图与题表完整', () => {
  assert.deepEqual(names, ['学习通原版', '复习目录版', '名词解释与简答题', '计算题重点'])
  assert.deepEqual(
    versions.map((ids) => ids.length),
    [165, 137, 70, 16],
  )
  assert.deepEqual(
    books.slice(2).map((book) => book.map((c) => c.ids.length)),
    [
      [6, 7, 13, 17, 13, 14],
      [1, 2, 4, 6, 3],
    ],
  )
  assert.deepEqual(new Set(versions.slice(2).flat()), new Set(Object.keys(cards)))
  assert.equal(versions[2].filter((id) => cards[id].kind === '名词解释').length, 50)
  assert.equal(versions[2].filter((id) => cards[id].kind === '简答题').length, 20)
  for (const [id, item] of Object.entries(cards)) {
    assert.ok(
      item.title &&
        item.number &&
        item.answer.some((block) => typeof block === 'string' && block.trim()),
      id,
    )
    assert.equal(item.body.length > 0, versions[3].includes(id))
  }
  const body = versions[3].flatMap((id) => cards[id].body)
  assert.deepEqual(
    body.filter((b) => b.image).map((b) => b.image),
    ['T3-15', 'T4-05'],
  )
  assert.equal(body.filter((b) => b.table).length, 5)
  for (const [id, start] of [
    ['T5-17', 0],
    ['5-39', 1],
  ]) {
    const rows = cards[id].body.find((b) => b.table).table
    assert.equal(rows[0][0], 'cwnd')
    assert.deepEqual(
      [...rows[1].slice(1), ...rows[3].slice(1)].map(Number),
      Array.from({ length: 26 }, (_, i) => i + start),
    )
    assert.equal([...rows[0].slice(1), ...rows[2].slice(1)].length, 26)
    assert.ok(cards[id].answer.some((b) => b.chart))
  }
})
test('阅读进度可以续读，清空记录时练习与阅读互不影响', () => {
  const state = initialState()
  state.errors[1]['1-2'] = true
  state.runs['1:c0'] = newRun(books[1][0].ids, 'end')
  for (const v of [2, 3]) {
    state.runs[v + ':c0'] = newReading(books[v][0].ids)
    state.runs[v + ':random'] = newReading(sample(versions[v], 3))
  }
  state.version = 2
  const r = state.runs['2:c0']
  assert.equal(count(r), 1)
  r.at = 3
  r.seen[r.ids[3]] = true
  assert.equal(count(r), 2)
  const copy = restore(JSON.stringify(state))
  assert.deepEqual(copy, state)
  clearRecords(copy)
  assert.deepEqual(Object.keys(copy.runs), ['1:c0', '3:c0', '3:random'])
  clearRecords(copy, true)
  assert.deepEqual(Object.keys(copy.runs), ['1:c0'])
  assert.deepEqual(copy.errors, state.errors)
  state.version = 1
  clearRecords(state, true)
  assert.deepEqual(Object.keys(state.runs), ['2:c0', '2:random', '3:c0', '3:random'])
  assert.deepEqual(state.errors, [{}, {}])
})

test('计算题分步解答、公式、表格和 CRC 异或过程完整', () => {
  for (const id of versions[3]) {
    const { answer } = cards[id]
    assert.ok(answer[0].result, id)
    assert.ok(
      answer.some((b) => b.step),
      id,
    )
    for (const b of answer) {
      if (b.table)
        assert.ok(
          b.table.every((row) => row.length === b.table[0].length),
          id,
        )
      for (const formula of b.math || []) {
        assert.match(katex.renderToString(formula, { output: 'mathml', strict: 'error' }), /<math /, id)
      }
    }
  }
  let current = '101110000'
  for (const [before, mask, after] of cards['T3-02'].answer.find((b) => b.xor).xor) {
    assert.equal(before, current)
    assert.equal(mask.indexOf('1'), before.indexOf('1'))
    assert.match(mask, /^0*10010*$/)
    current = (parseInt(before, 2) ^ parseInt(mask, 2)).toString(2).padStart(9, '0')
    assert.equal(after, current)
  }
  assert.equal(current, '000000011')
})

test('并列填空允许换序，选项组互斥，重复答案和漏答不能得分', () => {
  const ids = Object.keys(questions).filter((id) => questions[id].unordered)
  assert.deepEqual(ids, ['1-1', '1-2', '1-4', '2-4', '3-3', '3-4', '6-15'])
  const run = newRun(ids, 'each')
  for (const id of ids) {
    const groups = questions[id].blanks
    const keys = groups.flat().map((s) => s.toLowerCase().normalize('NFKC').trim())
    assert.equal(new Set(keys).size, keys.length)
    run.answers[id] = groups.map((g) => g.at(-1)).reverse()
    assert.ok(correct(run, id), id)
  }
  run.answers['1-1'] = ['电路', '报文', '分组']
  assert.deepEqual(blankMatches(run, '1-1'), [true, true, true])
  assert.equal(score(run), 7)
  run.answers['1-1'] = ['报文', '电路', '电路']
  assert.deepEqual(blankMatches(run, '1-1'), [true, true, false])
  run.answers['3-3'] = ['字符', '字节']
  assert.equal(correct(run, '3-3'), false)
  run.answers['3-3'] = ['０ 比特', ' 字符']
  assert.equal(correct(run, '3-3'), true)
  run.answers['1-2'] = ['', '连通性']
  assert.deepEqual(blankMatches(run, '1-2'), [false, true])
  const mistakes = {}
  finish(run, mistakes)
  assert.deepEqual(mistakes, { '1-1': true, '1-2': true })
  for (const [id, q] of Object.entries(questions)) {
    if (q.unordered || q.blanks.length < 2) continue
    const ordered = newRun([id], 'end')
    ordered.answers[id] = q.blanks.map((g) => g[0]).reverse()
    assert.equal(correct(ordered, id), false, id)
  }
})

test('恢复时纠正旧版换序误判，保留真实错题及其他版本记录', () => {
  const s = initialState()
  const r = newRun(['1-1'], 'each')
  r.answers['1-1'] = ['电路', '报文', '分组']
  r.checked['1-1'] = true
  s.runs['0:c0'] = r
  s.errors[0] = { '1-1': true, '1-2': true }
  s.errors[1] = { '1-2': true }
  const saved = restore(JSON.stringify(s))
  assert.deepEqual(saved.errors, [{ '1-2': true }, { '1-2': true }])
  assert.deepEqual(saved.runs, s.runs)
  s.runs['0:random'] = { ...r, answers: { '1-1': ['电路', '报文', '报文'] } }
  assert.deepEqual(restore(JSON.stringify(s)).errors, s.errors)
})
