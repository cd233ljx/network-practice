<script setup>
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { ChevronLeft, ChevronRight, Eye, EyeOff, Check } from '@lucide/vue'
import { cards, count, pct } from '../engine'
import ReviewBlocks from './ReviewBlocks.vue'
import ProgressBar from './ProgressBar.vue'

const props = defineProps({ run: Object, title: String, hasNext: Boolean })
const emit = defineEmits(['jump', 'home', 'nextChapter'])
const item = computed(() => cards[props.run.ids[props.run.at]])
const visible = ref(true),
  directory = ref(null),
  answer = ref(null)
const last = computed(() => props.run.at === props.run.ids.length - 1)
const entries = computed(() =>
  props.run.ids.map((id, i) => ({
    id,
    i,
    card: cards[id],
    group: i === 0 || cards[id].kind !== cards[props.run.ids[i - 1]].kind,
  })),
)
const unseen = computed(() => props.run.ids.findIndex((id) => !props.run.seen[id]))
function toAnswer() {
  visible.value = true
  answer.value.scrollIntoView({ block: 'start' })
}
function next() {
  if (!last.value) emit('jump', props.run.at + 1)
  else if (unseen.value >= 0) emit('jump', unseen.value)
  else if (props.hasNext) emit('nextChapter')
  else emit('home')
}
function activate() {
  visible.value = true
  const list = directory.value
  const selected = list?.querySelector('[aria-current="step"]')
  if (selected) list.scrollTop = selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2
}
function key(e) {
  if (
    e.defaultPrevented ||
    e.isComposing ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.repeat ||
    document.querySelector('[role=dialog]') ||
    e.target.closest('[role=region]')
  )
    return
  if (e.key === 'ArrowLeft') emit('jump', props.run.at - 1)
  if (e.key === 'ArrowRight' && !last.value) next()
}
watch(item, activate, { flush: 'post' })
onMounted(() => {
  activate()
  window.addEventListener('keydown', key)
})
onUnmounted(() => window.removeEventListener('keydown', key))
</script>
<template>
  <div class="quizhead">
    <h1>{{ title }}</h1>
    <span>已读 {{ count(run) }} / {{ run.ids.length }}</span>
  </div>
  <div class="workspace">
    <article class="paper">
      <div class="paperhead">
        <span class="kind">{{
          item.kind === '计算题重点' ? item.number : item.kind + ' ' + item.number
        }}</span>
        <b
          >{{ run.at + 1 }} <em>/ {{ run.ids.length }}</em></b
        >
      </div>
      <div :key="run.ids[run.at]" v-reveal>
        <h2 class="stem" aria-live="polite">{{ item.title }}</h2>
        <ReviewBlocks :item="item" :blocks="item.body" />
        <div class="answer-title" ref="answer">
          <h3>{{ item.body.length ? '补充参考解答' : '原文参考答案' }}</h3>
          <button class="toggle" data-act="toggle" :aria-expanded="visible" @click="visible = !visible">
            <component :is="visible ? EyeOff : Eye" :size="16" />{{ visible ? '收起答案' : '展开答案' }}
          </button>
        </div>
        <div v-if="visible" class="answer-body" v-reveal>
          <ReviewBlocks :item="item" :blocks="item.answer" />
          <p class="ref" v-if="item.slides">
            课件对应内容 · {{ item.slides }}
            <template v-if="item.number === 'T5-17'">
              ·
              <a
                href="https://www.rfc-editor.org/rfc/rfc5681.html#section-3.2"
                target="_blank"
                rel="noopener noreferrer"
                >RFC 5681 §3.2</a
              >
            </template>
          </p>
        </div>
      </div>
      <div class="controls">
        <button
          class="secondary"
          data-act="prev"
          :disabled="run.at === 0"
          @click="$emit('jump', run.at - 1)"
        >
          <ChevronLeft :size="16" />上一题
        </button>
        <button v-if="item.body.length" class="jump-answer" data-act="answer" @click="toAnswer">
          看答案
        </button>
        <button class="primary" data-act="next" @click="next">
          {{ !last ? '下一题' : unseen >= 0 ? '看未读' : hasNext ? '下一章' : '完成复习'
          }}<ChevronRight :size="16" />
        </button>
      </div>
    </article>
    <aside>
      <div class="between">
        <h3>本组目录</h3>
        <small>{{ run.ids.length }} 题</small>
      </div>
      <ProgressBar :percent="pct(count(run), run.ids.length)" />
      <div class="directory" ref="directory">
        <template v-for="{ card, id, i, group } in entries" :key="id">
          <h4 v-if="group && card.kind !== '计算题重点'">{{ card.kind }}</h4>
          <button
            :aria-current="run.at === i ? 'step' : undefined"
            data-act="read-jump"
            :data-n="i"
            @click="$emit('jump', i)"
          >
            <span>{{ card.number }}</span><span>{{ card.title }}</span
            ><Check v-if="run.seen[id]" :size="14" aria-label="已读" />
          </button>
        </template>
      </div>
    </aside>
  </div>
</template>
<style scoped>
.paper {
  min-width: 0;
  color: var(--text);
  font-size: 16px;
}
.stem {
  margin-top: 14px;
  font-size: 21px;
  line-height: 1.55;
  color: var(--ink);
}
.answer-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-top: 1px solid var(--line);
  padding: 17px 0 12px;
  scroll-margin-top: 12px;
}
.answer-title h3 {
  font-size: 15px;
}
.toggle,
.jump-answer,
.ref {
  font-size: 13px;
  color: var(--muted);
  gap: 6px;
}
.ref {
  margin-top: 20px;
}
.ref a {
  color: var(--text);
}
.controls {
  position: sticky;
  bottom: 0;
  background: var(--bg);
  padding: 14px 0 max(14px, env(safe-area-inset-bottom));
  z-index: 1;
}
.controls .jump-answer {
  margin-right: auto;
  min-height: 40px;
}
.directory {
  position: relative;
  max-height: 60vh;
  overflow-y: auto;
  scrollbar-width: thin;
  overscroll-behavior: contain;
}
.directory h4 {
  font-size: 13px;
  margin: 14px 0 6px;
  color: var(--muted);
  font-weight: 500;
}
.directory h4:first-child {
  margin-top: 0;
}
.directory button {
  display: flex;
  justify-content: flex-start;
  gap: 10px;
  width: 100%;
  border-radius: 7px;
  font-size: 14px;
  line-height: 1.55;
  padding: 9px;
  text-align: left;
  color: var(--text);
  font-weight: 400;
}
.directory button span:first-child {
  min-width: 1.4em;
  color: var(--muted);
  font-size: 12px;
  flex-shrink: 0;
}
.directory svg {
  margin-left: auto;
}
.directory button:hover,
.directory [aria-current='step'] {
  background: var(--soft);
  color: var(--ink);
}
.directory [aria-current='step'] {
  font-weight: 600;
}
@media (max-width: 860px) {
  .directory {
    max-height: none;
  }
  .controls {
    margin-top: 18px;
  }
  .quizhead h1 {
    font-size: 19px;
  }
  .quizhead > span {
    white-space: nowrap;
  }
  .stem {
    font-size: 18px;
  }
}
@media (max-width: 400px) {
  .quizhead h1 {
    font-size: 16px;
  }
  .controls {
    gap: 6px;
  }
  .controls button {
    padding-inline: 9px;
  }
  .controls .jump-answer {
    padding: 0;
  }
}
</style>
