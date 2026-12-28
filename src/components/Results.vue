<script setup>
import { computed, ref } from 'vue'
import { Check, X, RotateCcw, ChevronRight, ArrowRight } from '@lucide/vue'
import { questions, count, score, correct, pct } from '../engine'
const props = defineProps({ run: Object, title: String, random: Boolean })
defineEmits(['home', 'redo', 'restart', 'jump'])
const onlyWrong = ref(false)
const good = computed(() => score(props.run))
const total = computed(() => props.run.ids.length)
const missing = computed(() => total.value - count(props.run))
const rows = computed(() =>
  props.run.ids.map((id, i) => ({ id, i, q: questions[id], ok: correct(props.run, id) })),
)
</script>
<template>
  <div class="quizhead">
    <h1>{{ title }}</h1>
    <button class="link" @click="$emit('home')">返回首页 <ArrowRight :size="16" /></button>
  </div>
  <section class="summary" v-reveal>
    <div class="ring">
      <div>
        <strong>{{ pct(good, total) }}%</strong><small>正确率</small>
      </div>
    </div>
    <div class="stats">
      <div>
        <b>{{ good }}</b
        >正确
      </div>
      <div>
        <b>{{ total - good - missing }}</b
        >错误
      </div>
      <div>
        <b>{{ missing }}</b
        >未答完
      </div>
    </div>
    <div class="actions">
      <button v-if="total > good" data-act="redo" class="primary" @click="$emit('redo')">
        重练错题 ({{ total - good }})
      </button>
      <button
        :class="total === good ? 'primary' : 'secondary'"
        data-act="restart"
        @click="$emit('restart')"
      >
        <RotateCcw :size="16" />{{ random ? '再抽一组' : '再练一次' }}
      </button>
    </div>
  </section>
  <div class="sectionhead">
    <h2>答案回顾</h2>
    <button data-act="filter" class="link" :aria-pressed="onlyWrong" @click="onlyWrong = !onlyWrong">
      {{ onlyWrong ? '查看全部' : '只看错题' }}
    </button>
  </div>
  <div id="review">
    <button
      v-for="{ id, i, q, ok } in rows"
      :key="id"
      v-show="!onlyWrong || !ok"
      class="reviewrow"
      data-act="jump"
      :data-n="i"
      :data-ok="ok"
      @click="$emit('jump', i)"
    >
      <span class="marker" :class="ok ? 'ok' : 'bad'"
        ><component :is="ok ? Check : X" :size="18"
      /></span>
      <span class="reviewtext"
        ><small>{{ i + 1 }}. {{ q.kind }} · 原题 {{ id }}</small
        ><strong>{{ q.text }}</strong
        ><span>正确答案　{{ q.ans }}</span></span
      ><ChevronRight :size="18" />
    </button>
    <p v-if="onlyWrong && total === good" class="empty muted">全部答对了，没有错题。</p>
  </div>
</template>
