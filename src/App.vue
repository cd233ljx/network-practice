<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { ConfigProvider } from 'reka-ui'
import { BookOpen, ArrowLeft, Trash2, Bookmark, SlidersHorizontal, Moon, Sun } from '@lucide/vue'
import {
  books,
  versions,
  names,
  isChapter,
  isReview,
  newReading,
  restore,
  initialState,
  clearRecords,
  newRun,
  sample,
  ready,
  correct,
  choose,
  grade,
  finish,
} from './engine'
import githubIcon from '@primer/octicons/build/svg/mark-github-24.svg'
import Comments from './components/Comments.vue'
import Home from './components/Home.vue'
import Practice from './components/Practice.vue'
import Reader from './components/Reader.vue'
import Results from './components/Results.vue'
import Dialogs from './components/Dialogs.vue'

const repo = 'cd233ljx/network-practice'
const storageKey =
  'net-study.local.v1' +
  (location.protocol === 'file:' ? '' : ':' + location.pathname.replace(/index\.html$/, ''))
const warning = ref(false)
function load() {
  try {
    return restore(localStorage.getItem(storageKey))
  } catch {
    warning.value = true
    return initialState()
  }
}
const state = reactive(load())
watch(state, () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
    warning.value = false
  } catch {
    warning.value = true
  }
})
watch(
  () => state.dark,
  (dark) => {
    document.documentElement.dataset.theme = dark ? 'night' : 'day'
    document.querySelector('meta[name=theme-color]').content = dark ? '#171819' : '#ffffff'
  },
  { immediate: true },
)

const active = ref(''),
  screen = ref('home'),
  dialog = ref('')
const home = computed(() => screen.value === 'home')
const reading = computed(() => isReview(state.version))
const slot = (k) => state.version + ':' + k
const run = computed(() => state.runs[slot(active.value)])
const current = computed(() => run.value.ids[run.value.at])
const errors = computed(() => state.errors[state.version])
const wrong = computed(() => Object.keys(errors.value || {}).reverse())
const title = computed(() => {
  const k = active.value
  if (isChapter(k)) {
    const index = +k.slice(1)
    return '第 ' + (index + 1) + ' 章 · ' + books[state.version][index].name
  }
  if (reading.value) return '随机复习'
  return { random: '随机抽题', errors: '错题重练', retry: '本轮错题重练' }[k]
})
function show(name) {
  dialog.value = ''
  screen.value = name
  nextTick(() => window.scrollTo(0, 0))
}
function returnHome() {
  active.value = ''
  show('home')
}
function goHome() {
  if (!home.value && history.state?.study) history.back()
  else returnHome()
}
onMounted(() => window.addEventListener('popstate', returnHome))
onUnmounted(() => window.removeEventListener('popstate', returnHome))
function clearData(all) {
  clearRecords(state, all)
  if (reading.value) dialog.value = ''
}
function settings(mode) {
  state.mode = mode
  for (const r of Object.values(state.runs)) if (!r.finished && !r.seen) r.mode = mode
  dialog.value = ''
}
function resume(k) {
  if (!state.runs[slot(k)]) return begin(k, books[state.version][+k.slice(1)].ids)
  if (home.value) history.pushState({ study: true }, '')
  active.value = k
  if (reading.value) return show('read')
  show(run.value.finished ? 'result' : 'quiz')
}
function begin(k, ids, mode = state.mode, at = 0) {
  state.runs[slot(k)] = reading.value ? newReading(ids) : newRun(ids, mode, at)
  resume(k)
}
function draw(n, mode) {
  state.amount = n
  begin('random', sample(versions[state.version], n), mode)
}
function restart() {
  const r = run.value
  if (active.value === 'random') draw(r.ids.length, r.mode)
  else begin(active.value, r.ids)
}
function redo() {
  const r = run.value
  begin(
    'retry',
    r.ids.filter((id) => !correct(r, id)),
    r.mode,
  )
}
function jump(i) {
  if (i < 0 || i >= run.value.ids.length) return
  run.value.at = i
  if (reading.value) {
    run.value.seen[run.value.ids[i]] = true
    show('read')
  } else show('quiz')
}
function fill(i, value) {
  const r = run.value,
    id = current.value
  if (r.checked[id]) return
  if (!r.answers[id]) r.answers[id] = []
  r.answers[id][i] = value
}
function requestSubmit() {
  if (run.value.finished) show('result')
  else dialog.value = 'submit'
}
function submit() {
  finish(run.value, errors.value)
  show('result')
}
</script>

<template>
  <ConfigProvider locale="zh-CN">
    <header>
      <div class="wrap bar">
        <button class="brand" data-act="home" @click="goHome">
          <component :is="home ? BookOpen : ArrowLeft" :size="21" />{{
            home ? '计算机网络' : reading ? '章节复习' : '章节练习'
          }}
        </button>
        <nav>
          <button v-if="home && reading" data-act="reviewReset" @click="dialog = 'reviewReset'">
            <Trash2 :size="17" />清空记录
          </button>
          <template v-else-if="home">
            <button data-act="errors" @click="dialog = 'errors'">
              <Bookmark :size="18" />错题本<b v-if="wrong.length" class="badge">{{ wrong.length }}</b>
            </button>
            <button data-act="settings" @click="dialog = 'settings'">
              <SlidersHorizontal :size="18" /><span class="desktop">练习</span>设置
            </button>
          </template>
          <span class="navname" v-else>{{ names[state.version] }}</span>
          <i class="sep"></i>
          <button
            class="square"
            data-act="theme"
            :aria-label="state.dark ? '切换到浅色模式' : '切换到深色模式'"
            @click="state.dark = !state.dark"
          >
            <component :is="state.dark ? Sun : Moon" :size="19" />
          </button>
          <a
            class="square repo"
            :href="'https://github.com/' + repo"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="打开 GitHub 仓库"
            title="GitHub 仓库"
            ><img :src="githubIcon" alt="" width="20" height="20"
          /></a>
        </nav>
      </div>
    </header>
    <main class="wrap">
      <Home
        v-if="home"
        :state="state"
        :warning="warning"
        @version="state.version = $event"
        @open="dialog = $event"
        @resume="resume"
      />
      <Reader
        v-else-if="screen === 'read'"
        :key="active"
        :run="run"
        :title="title"
        :has-next="isChapter(active) && +active.slice(1) + 1 < books[state.version].length"
        @next-chapter="resume('c' + (+active.slice(1) + 1))"
        @home="goHome"
        @jump="jump"
      />
      <Practice
        v-else-if="screen === 'quiz'"
        :run="run"
        :title="title"
        :dialog-open="!!dialog"
        @jump="jump"
        @fill="fill"
        @choose="choose(run, current, $event)"
        @check="grade(run, current, errors)"
        @submit="requestSubmit"
      />
      <Results
        v-else
        :run="run"
        :title="title"
        :random="active === 'random'"
        @home="goHome"
        @jump="jump"
        @redo="redo"
        @restart="restart"
      />
      <Comments v-show="home" :repo="repo" :dark="state.dark" />
    </main>
    <Dialogs
      :type="dialog"
      :state="state"
      :run="run"
      :wrong="wrong"
      :warning="warning"
      @close="dialog = ''"
      @apply="settings"
      @clear="clearData"
      @draw="draw"
      @mistakes="begin('errors', wrong, state.mode, $event)"
      @missing="jump(run.ids.findIndex((id) => !ready(run, id)))"
      @finish="submit"
    />
  </ConfigProvider>
</template>
