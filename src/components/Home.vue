<script setup>
import { computed } from 'vue'
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from 'reka-ui'
import { Shuffle, ArrowRight, ChevronRight, SlidersHorizontal } from '@lucide/vue'
import { books, count, score, names, isReview, pct, versions, modeText } from '../engine'

const props = defineProps({ state: Object, warning: Boolean })
defineEmits(['version', 'open', 'resume'])
const version = computed(() => props.state.version)
const reading = computed(() => isReview(version.value))
const getRun = (key) => props.state.runs[version.value + ':' + key]
const lastRandom = computed(() => getRun('random'))
const chapters = computed(() =>
  books[version.value].map((chapter, i) => {
    const run = getRun('c' + i)
    return {
      name: chapter.name,
      total: chapter.ids.length,
      done: count(run),
      points: run?.finished ? score(run) : null,
    }
  }),
)
const completed = computed(() => chapters.value.reduce((n, c) => n + c.done, 0))
</script>
<template>
  <div class="toolbar">
    <h1>{{ reading ? '章节复习' : '章节练习' }}</h1>
    <button class="primary" data-act="random" @click="$emit('open', 'random')">
      <Shuffle :size="17" />{{ reading ? '随机复习' : '随机抽题' }}
    </button>
  </div>
  <TabsRoot :model-value="String(version)" @update:model-value="$emit('version', Number($event))">
    <div class="tabs">
      <TabsList class="switch" aria-label="练习与复习分类">
        <TabsTrigger
          v-for="v in [1, 0, 2, 3]"
          :key="v"
          :value="String(v)"
          :data-v="v"
          data-act="version"
          aria-describedby="versions"
          >{{ names[v] }} <span>{{ versions[v].length }}</span></TabsTrigger
        >
      </TabsList>
      <span class="progresslabel"
        >{{ reading ? '已读' : '已答' }} {{ completed }} / {{ versions[version].length }} 题</span
      >
    </div>
    <p v-if="reading" class="version-note" id="versions">
      <span v-if="version === 2">408 复习资料含 50 个名词解释和 20 道简答题，按原文分章。</span>
      <span v-else>收录 15 道重点题和第 8 版习题 5-39，参考解答按题意补充。</span>
      <span>打开即看答案，无需作答。</span>
    </p>
    <p v-else class="version-note" id="versions">
      <span
        >复习目录版按小节排序，略去
        {{ versions[0].length - versions[1].length }} 道带星题（<b>*</b>、<b>**</b>）。</span
      >
      <span>学习通原版按原卷顺序保留全部 {{ versions[0].length }} 题。</span>
    </p>
    <TabsContent :value="String(version)" :key="version" :tabindex="-1">
      <div v-reveal>
        <button
          v-if="lastRandom"
          class="last-round"
          data-act="resume"
          data-k="random"
          @click="$emit('resume', 'random')"
        >
          <Shuffle :size="16" />
          <strong>{{
            reading ? '继续随机复习' : lastRandom.finished ? '上次抽题结果' : '继续随机练习'
          }}</strong>
          <span class="last-count"
            >{{ lastRandom.finished ? '答对 ' + score(lastRandom) : count(lastRandom) }} /
            {{ lastRandom.ids.length }} 题</span
          ><ChevronRight :size="15" />
        </button>
        <div class="chapters">
          <button
            v-for="(c, i) in chapters"
            :key="i"
            class="chapter"
            data-act="resume"
            :data-k="'c' + i"
            @click="$emit('resume', 'c' + i)"
          >
            <span class="chapter-index" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none" stroke-width="2.6">
                <circle cx="24" cy="24" r="21.8" stroke="var(--line)" />
                <circle
                  v-if="c.done || c.points !== null"
                  cx="24"
                  cy="24"
                  r="21.8"
                  stroke="currentColor"
                  stroke-linecap="round"
                  pathLength="100"
                  stroke-dasharray="100"
                  :stroke-dashoffset="c.points !== null ? 0 : 100 - pct(c.done, c.total)"
                  transform="rotate(-90 24 24)"
                />
              </svg>
              {{ String(i + 1).padStart(2, '0') }}
            </span>
            <span class="chapter-copy">
              <strong
                ><span class="visually-hidden">第 {{ i + 1 }} 章 </span>{{ c.name }}</strong
              >
              <span class="chapter-count"
                >{{ c.points !== null ? '答对 ' + c.points : (reading ? '已读 ' : '已答 ') + c.done }} /
                {{ c.total }} 题</span
              >
            </span>
            <ArrowRight class="chapter-arrow" :size="18" />
          </button>
        </div>
      </div>
    </TabsContent>
  </TabsRoot>
  <div class="foot">
    <span v-if="reading">自动记住上次阅读位置</span
    ><button v-else data-act="settings" @click="$emit('open', 'settings')">
      <SlidersHorizontal :size="15" />{{ modeText(state.mode) }}<ChevronRight :size="13" />
    </button>
    <span>{{ warning ? '未启用本地存储' : '进度自动保存在本机' }}</span>
  </div>
</template>
<style scoped>
.chapters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 16px;
}
.chapter {
  justify-content: flex-start;
  text-align: left;
  padding: 22px 23px;
  border: 1px solid var(--line);
  border-radius: 14px;
  gap: 17px;
  background: var(--card);
}
.chapter-index {
  position: relative;
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  flex: none;
  font:
    600 16px/1 'Segoe UI',
    sans-serif;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.4px;
  color: var(--text);
}
.chapter-index svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.chapter-copy {
  display: grid;
  gap: 5px;
}
.chapter-copy strong {
  font-size: 17px;
  line-height: 1.38;
}
.chapter-count,
.last-count {
  font-size: 13px;
  color: var(--muted);
  font-weight: 400;
  font-variant-numeric: tabular-nums;
}
.chapter-arrow {
  margin-left: auto;
  color: var(--stroke);
  transition:
    transform 0.16s ease,
    color 0.16s ease;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.last-round {
  display: flex;
  padding: 11px 15px;
  border-radius: 10px;
  gap: 10px;
  background: var(--soft);
  font-size: 14px;
  margin: 0 0 14px;
}
.last-count {
  margin-left: 4px;
}
@media (hover: hover) {
  .chapter:hover {
    background: var(--soft);
    border-color: color-mix(in srgb, var(--stroke) 40%, var(--line));
  }
  .chapter:hover .chapter-arrow {
    color: var(--ink);
    transform: translateX(3px);
  }
  .last-round:hover {
    box-shadow: inset 0 0 0 1px var(--line);
  }
}
@media (max-width: 700px) {
  .chapter {
    padding: 17px;
    gap: 13px;
  }
  .chapter-copy strong {
    font-size: 16px;
  }
  .chapter-index {
    width: 42px;
    height: 42px;
    font-size: 15px;
  }
  .chapters {
    gap: 11px;
  }
}
@media (max-width: 600px) {
  .chapters {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .chapter {
    padding: 12px 2px;
    border: 0;
    border-bottom: 1px solid var(--line);
    border-radius: 0;
  }
  .chapter-copy {
    gap: 2px;
  }
  .chapter-index {
    width: 39px;
    height: 39px;
    font-size: 13px;
  }
  .chapter-count {
    font-size: 12px;
  }
  .chapter-arrow {
    width: 16px;
  }
  #versions {
    margin-bottom: 8px;
  }
  .last-round {
    margin: 12px 0 3px;
    gap: 7px;
    padding: 10px 12px;
  }
}
@media (max-width: 370px) {
  .chapter {
    gap: 9px;
  }
  .chapter-copy strong {
    font-size: 15px;
  }
  .last-count {
    font-size: 12px;
    margin: 0;
  }
}
@media (max-width: 790px) {
  .tabs {
    flex-wrap: wrap;
    border-bottom: none;
  }
  .switch {
    width: 100%;
    justify-content: space-between;
    gap: 4px;
    border-bottom: 1px solid var(--line);
  }
  .progresslabel {
    margin-top: 13px;
  }
  #versions {
    margin-top: 6px;
  }
}
@media (max-width: 620px) {
  .switch {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    background: var(--soft);
    padding: 4px;
    border-radius: 10px;
    border: 0;
  }
  .switch button {
    border: 0;
    margin: 0;
    font-size: 13px;
    padding: 10px 0;
    gap: 5px;
    border-radius: 7px;
  }
  .switch button[data-state='active'] {
    background: var(--card);
    box-shadow: 0 1px 4px #0001;
  }
  .switch span {
    font-size: 11px;
  }
  .progresslabel {
    margin-top: 12px;
  }
}
@media (max-width: 355px) {
  .switch button {
    font-size: 12px;
  }
}
</style>
