<script setup>
import { ref, computed, watch } from 'vue'
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  RadioGroupRoot,
  RadioGroupItem,
  RadioGroupIndicator,
} from 'reka-ui'
import { Bookmark, Minus, Plus, ArrowRight, Trash2, X } from '@lucide/vue'
import { versions, questions, names, isReview, ready, count } from '../engine'

const props = defineProps({ type: String, state: Object, run: Object, wrong: Array, warning: Boolean })
const emit = defineEmits(['clear', 'close', 'apply', 'draw', 'mistakes', 'finish', 'missing'])
const clearing = ref(false)
const clearBoth = ref(false)
const notice = ref('')
function askClear() {
  clearing.value = true
  clearBoth.value = false
  notice.value = ''
}
function confirmClear() {
  emit('clear', clearBoth.value)
  notice.value = props.warning
    ? '本次记录已清空，浏览器未能保存更改。'
    : (clearBoth.value ? '两个版本' : names[props.state.version]) + '的记录已清空。'
  clearing.value = false
}
const title = { random: '随机抽题', settings: '练习设置', errors: '错题本', submit: '确认交卷？' }
const amount = ref(20),
  mode = ref('each')
const reading = computed(() => isReview(props.state.version))
const size = computed(() => versions[props.state.version].length)
const valid = computed(
  () => Number.isInteger(amount.value) && amount.value > 0 && amount.value <= size.value,
)
const incomplete = computed(() => props.run.ids.length - count(props.run))
const pending = computed(
  () => props.run.ids.filter((id) => ready(props.run, id) && !props.run.checked[id]).length,
)
const random = computed(() => props.state.runs[props.state.version + ':random'])
const controls = [
  { key: 'each', label: '每题答完就显示', note: '每题确认后立即查看答案和对错' },
  { key: 'end', label: '整章答完再显示', note: '整章或本轮随机练习交卷后统一核对' },
]
watch(
  () => props.type,
  (t) => {
    if (t) {
      clearing.value = t === 'reviewReset'
      clearBoth.value = false
      notice.value = ''
      amount.value = Math.min(props.state.amount, size.value)
      mode.value = props.state.mode
    }
  },
  { immediate: true },
)
function adjust(delta) {
  amount.value = Math.max(1, Math.min(size.value, Math.trunc(amount.value || 0) + delta))
}
function draw() {
  if (valid.value) emit('draw', amount.value, mode.value)
}
</script>
<template>
  <DialogRoot :open="!!type" @update:open="!$event && $emit('close')">
    <DialogPortal>
      <DialogOverlay class="overlay" />
      <DialogContent class="modal">
        <div class="dialoghead">
          <DialogTitle>{{
            clearing ? '确认清空记录？' : reading ? '随机复习' : title[type]
          }}</DialogTitle>
          <DialogClose class="square" data-act="close" aria-label="关闭"><X :size="21" /></DialogClose>
        </div>
        <template v-if="clearing">
          <DialogDescription v-if="reading" class="muted"
            >将清空本浏览器中{{
              clearBoth ? '两个复习分类' : '「' + names[state.version] + '」'
            }}的阅读进度和随机复习记录。不会影响学习通练习和错题本，操作无法撤销。</DialogDescription
          >
          <DialogDescription v-else class="muted"
            >将删除本浏览器中{{
              clearBoth ? '两个版本' : '「' + names[state.version] + '」'
            }}的章节进度、随机练习和错题记录。此操作无法撤销，练习设置不变。</DialogDescription
          >
          <label class="both"
            ><input type="checkbox" v-model="clearBoth" data-act="both" />同时清空另一个{{
              reading ? '复习分类' : '版本'
            }}（{{ names[(reading ? 5 : 1) - state.version] }}）</label
          >
          <div class="actions">
            <button
              class="secondary"
              data-act="cancelClear"
              @click="reading ? $emit('close') : (clearing = false)"
            >
              取消
            </button>
            <button class="primary danger" data-act="confirmClear" @click="confirmClear">
              确认清空
            </button>
          </div>
        </template>
        <template v-else-if="type === 'random' || type === 'settings'">
          <template v-if="type === 'random'">
            <DialogDescription class="muted"
              >{{ names[state.version] }} · 共 {{ size }} 题，本轮不重复</DialogDescription
            >
            <h3><label for="qty">抽取题量</label></h3>
            <div class="stepper">
              <button aria-label="减少题量" @click="adjust(-1)"><Minus :size="18" /></button>
              <input
                id="qty"
                v-model.number="amount"
                type="number"
                inputmode="numeric"
                min="1"
                :max="size"
                step="1"
                :aria-invalid="!valid"
                aria-describedby="hint"
                @keydown.enter.prevent="draw"
              />
              <button aria-label="增加题量" @click="adjust(1)"><Plus :size="18" /></button>
            </div>
            <div class="presets">
              <button
                v-for="n in [
                  ...(size < 20 ? [3, 5, 8, 10] : [10, 20, 30, 50]).filter((n) => n < size),
                  size,
                ]"
                :key="n"
                data-act="preset"
                :data-n="n"
                :aria-pressed="n === amount"
                @click="amount = n"
              >
                {{ n === size ? '全部' : n + ' 题' }}
              </button>
            </div>
            <div id="hint" role="status">{{ valid ? '' : '请输入 1 到 ' + size + ' 之间的整数' }}</div>
          </template>
          <template v-if="!reading"
            ><h3>什么时候显示答案？</h3>
            <RadioGroupRoot class="modes" v-model="mode" aria-label="显示答案的时机">
              <RadioGroupItem
                class="mode"
                v-for="item in controls"
                :key="item.key"
                :value="item.key"
                :data-mode="item.key"
              >
                <span class="radio"><RadioGroupIndicator /></span>
                <span
                  ><b>{{ item.label }}</b
                  ><small>{{ item.note }}</small></span
                >
              </RadioGroupItem>
            </RadioGroupRoot></template
          >
          <template v-if="type === 'settings'">
            <DialogDescription class="note muted"
              >适用于两个版本。已确认的答案会保留，新设置只影响未确认的题目。</DialogDescription
            >
            <div class="actions">
              <button class="secondary clear" data-act="clear" @click="askClear">
                <Trash2 :size="15" />清空记录
              </button>
              <button class="primary" data-act="apply" @click="$emit('apply', mode)">保存设置</button>
            </div>
            <p v-if="notice" role="status" class="note muted">{{ notice }}</p>
          </template>
          <template v-else>
            <p v-if="random && !random.finished" class="note muted">
              开始新一轮会替换上次的随机{{ reading ? '复习' : '练习' }}记录。
            </p>
            <button class="primary wide" data-act="draw" :disabled="!valid" @click="draw">
              {{ reading ? '开始复习' : '开始练习' }} <ArrowRight :size="18" />
            </button>
          </template>
        </template>
        <template v-else-if="type === 'errors'">
          <template v-if="wrong.length">
            <DialogDescription class="muted"
              >{{ names[state.version] }} · {{ wrong.length }} 道错题，答对后自动移出</DialogDescription
            >
            <div class="errorlist">
              <button v-for="(id, i) in wrong" :key="id" :data-n="i" @click="$emit('mistakes', i)">
                <small>原题 {{ id }} · {{ questions[id].kind }}</small
                >{{ questions[id].text }}
              </button>
            </div>
            <button class="primary wide" data-act="errorsStart" @click="$emit('mistakes', 0)">
              重练全部错题 <ArrowRight :size="18" />
            </button>
          </template>
          <div v-else class="empty">
            <Bookmark :size="34" />
            <h3>暂无错题</h3>
            <DialogDescription class="muted"
              >{{ names[state.version] }}中答错的题会自动收录在这里。</DialogDescription
            >
          </div>
        </template>
        <template v-else-if="type === 'submit' && run">
          <DialogDescription class="muted">
            <template v-if="incomplete"
              >还有 <b>{{ incomplete }}</b> 题未答完。交卷后未答完的题将计为错误，加入错题本。</template
            >
            <template v-else>交卷后将显示本次成绩和全部答案，不能再修改作答。</template>
            <template v-if="run.mode === 'each' && pending"
              >已填写但未确认的 {{ pending }} 题会一起判分。</template
            >
          </DialogDescription>
          <div class="actions">
            <button v-if="incomplete" class="secondary" data-act="missing" @click="$emit('missing')">
              去补答
            </button>
            <DialogClose v-else class="secondary">继续检查</DialogClose>
            <button class="primary" data-act="finish" @click="$emit('finish')">确认交卷</button>
          </div>
        </template>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.both {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 18px;
  font-size: 14px;
  cursor: pointer;
}
.both input {
  margin: 0;
  accent-color: var(--brand);
  width: 16px;
  height: 16px;
}
.clear {
  color: var(--bad);
  padding: 0 6px;
}
.danger {
  background: #b43138;
  color: white;
}
</style>
