<script setup>
import { computed, ref, nextTick, watch, onMounted, onUnmounted } from 'vue'
import { ChevronLeft, ChevronRight, Check, X } from '@lucide/vue'
import { questions, count, correct, blankMatches, ready, pct, modeText } from '../engine'
import ProgressBar from './ProgressBar.vue'

const props = defineProps({ run: Object, title: String, dialogOpen: Boolean })
const emit = defineEmits(['jump', 'choose', 'fill', 'check', 'submit'])
const id = computed(() => props.run.ids[props.run.at])
const q = computed(() => questions[id.value])
const answer = computed(() => props.run.answers[id.value])
const locked = computed(() => !!props.run.checked[id.value])
const needsCheck = computed(() => !locked.value && props.run.mode === 'each')
const last = computed(() => props.run.at === props.run.ids.length - 1)
const filled = computed(() => count(props.run))
const ok = computed(() => correct(props.run, id.value))
const matches = computed(() => blankMatches(props.run, id.value))
const binary = computed(() => q.value.kind === '判断题')
const options = computed(() =>
  (binary.value ? ['对', '错'] : q.value.options).map((text, i) => {
    const code = binary.value ? text : String.fromCharCode(65 + i)
    const selected = !!answer.value?.includes(code)
    const right = locked.value && q.value.ans.includes(code)
    return {
      text,
      code,
      selected,
      right,
      style: right ? 'ok' : selected ? (locked.value ? 'bad' : 'selected') : '',
    }
  }),
)
const mine = computed(() =>
  q.value.blanks.length
    ? q.value.blanks.map((_, i) => answer.value?.[i]?.trim() || '未填').join('、')
    : answer.value || '未答',
)
const numbers = ref(null),
  feedback = ref(null),
  paper = ref(null)
function status(key) {
  if (props.run.checked[key]) return correct(props.run, key) ? 'ok' : 'bad'
  return ready(props.run, key) ? 'selected' : ''
}
function centerCurrent() {
  const grid = numbers.value
  const cur = grid?.querySelector('.current')
  if (cur && grid.scrollHeight > grid.clientHeight)
    grid.scrollTop = cur.offsetTop - grid.clientHeight / 2 + cur.offsetHeight / 2
}
watch(id, centerCurrent, { flush: 'post' })
function skip() {
  const r = props.run
  for (let i = 1; i < r.ids.length; i++) {
    const next = (r.at + i) % r.ids.length
    if (!r.checked[r.ids[next]]) return emit('jump', next)
  }
  emit('submit')
}
function next() {
  if (last.value) emit('submit')
  else emit('jump', props.run.at + 1)
}
async function check() {
  if (!ready(props.run, id.value)) return
  emit('check')
  await nextTick()
  const box = feedback.value
  if (box && box.getBoundingClientRect().bottom > innerHeight - 90)
    box.scrollIntoView({ block: 'center' })
}
function onKey(e) {
  if (
    props.dialogOpen ||
    e.defaultPrevented ||
    e.isComposing ||
    e.repeat ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey
  )
    return
  if (e.key === 'Enter' && !e.target.closest('button')) {
    const field = e.target.dataset.fill
    const another =
      field === undefined ? null : paper.value.querySelector('[data-fill="' + (+field + 1) + '"]')
    if (another) another.focus()
    else if (needsCheck.value) check()
    else next()
    return
  }
  if (e.target.tagName === 'INPUT') return
  if (e.key === 'ArrowLeft') emit('jump', props.run.at - 1)
  if (e.key === 'ArrowRight' && !needsCheck.value) next()
  if (/^[a-g1-7]$/i.test(e.key) && !locked.value) {
    const i = /\d/.test(e.key) ? +e.key - 1 : e.key.toUpperCase().charCodeAt(0) - 65
    if (options.value[i]) emit('choose', options.value[i].code)
  }
}
onMounted(() => {
  centerCurrent()
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div class="quizhead">
    <h1>{{ title }}</h1>
    <span>{{ run.finished ? '答案回顾' : modeText(run.mode) }}</span>
  </div>
  <div class="workspace">
    <section class="paper" ref="paper">
      <div class="paperhead">
        <span class="kind">{{ q.kind }}</span><span>原题 {{ id }}</span
        ><span v-if="q.unordered">顺序不限</span
        ><b
          >{{ run.at + 1 }} <em>/ {{ run.ids.length }}</em></b
        >
      </div>
      <div :key="id" v-reveal>
        <h2 class="stem" aria-live="polite">
          <template v-for="(s, i) in q.text.split('（　）')" :key="i"
            ><span v-if="i" class="gap" :aria-label="'第 ' + i + ' 空'"></span>{{ s }}</template
          >
        </h2>
        <div v-if="q.blanks.length" class="fills">
          <label v-for="(_, i) in q.blanks" :key="i">
            <span>第 {{ i + 1 }} 空</span>
            <input
              :class="locked ? (matches[i] ? 'ok' : 'bad') : ''"
              :data-fill="i"
              autocomplete="off"
              maxlength="256"
              placeholder="请输入答案"
              :value="answer?.[i] || ''"
              :disabled="locked"
              @input="$emit('fill', i, $event.target.value)"
            />
          </label>
        </div>
        <div v-else class="choices" :class="{ binary }">
          <button
            v-for="(o, i) in options"
            :key="o.code"
            class="option"
            :class="o.style"
            data-act="choose"
            :data-code="o.code"
            :aria-pressed="o.selected"
            :disabled="locked"
            @click="$emit('choose', o.code)"
          >
            <span class="letter" :class="{ box: q.kind === '多选题' }"
              ><component v-if="binary" :is="i ? X : Check" :size="18" /><template v-else>{{
                o.code
              }}</template></span
            >
            <span>{{ o.text }}</span>
            <component v-if="o.right || o.selected" :is="locked && !o.right ? X : Check" :size="19" />
          </button>
        </div>
        <div
          v-if="locked"
          class="feedback"
          :class="ok ? 'ok' : 'bad'"
          role="status"
          ref="feedback"
          v-reveal
        >
          <b
            ><component :is="ok ? Check : X" :size="18" />{{
              ok ? '回答正确' : ready(run, id) ? '回答错误' : '未答完'
            }}</b
          >
          <div>
            正确答案　<strong>{{ q.ans }}</strong>
          </div>
          <div v-if="!ok">你的答案　{{ mine }}</div>
          <small>{{ q.sec }}</small>
        </div>
      </div>
      <div class="controls">
        <button class="secondary" data-act="prev" :disabled="!run.at" @click="$emit('jump', run.at - 1)">
          <ChevronLeft :size="16" />上一题
        </button>
        <template v-if="needsCheck">
          <button class="skip" data-act="skip" @click="skip">跳过</button>
          <button class="primary" data-act="check" :disabled="!ready(run, id)" @click="check">
            确认答案
          </button>
        </template>
        <button v-else class="primary" data-act="next" @click="next">
          {{ last ? (run.finished ? '查看成绩' : '交卷') : '下一题' }}<ChevronRight :size="16" />
        </button>
      </div>
    </section>
    <aside>
      <div class="between">
        <h3>答题卡</h3>
        <small>已答 {{ filled }} / {{ run.ids.length }}</small>
      </div>
      <ProgressBar :percent="pct(filled, run.ids.length)" />
      <div class="numbers" ref="numbers">
        <button
          v-for="(key, i) in run.ids"
          :key="key"
          :class="[status(key), { current: i === run.at }]"
          data-act="jump"
          :data-n="i"
          :aria-label="'第 ' + (i + 1) + ' 题'"
          :aria-current="i === run.at ? 'step' : undefined"
          @click="$emit('jump', i)"
        >
          {{ i + 1 }}
        </button>
      </div>
      <div class="legend">
        <template v-if="!run.finished"><span>未答</span><span class="answered">已答</span></template>
        <template v-if="run.mode === 'each' || run.finished || Object.keys(run.checked).length"
          ><span class="green">正确</span><span class="red">错误</span></template
        >
      </div>
      <button class="secondary wide" data-act="submit" @click="$emit('submit')">
        {{ run.finished ? '查看成绩' : '结束并交卷' }}
      </button>
    </aside>
  </div>
</template>
