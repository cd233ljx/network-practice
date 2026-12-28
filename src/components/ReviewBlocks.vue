<script setup>
import { computed } from 'vue'
import {
  DialogRoot,
  DialogTrigger,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogClose,
  DialogDescription,
} from 'reka-ui'
import { Maximize2, X } from '@lucide/vue'
import switchDiagram from '../assets/T3-15.png'
import networkDiagram from '../assets/T4-05.png'

const props = defineProps({ blocks: Array, item: Object })
const images = { 'T3-15': switchDiagram, 'T4-05': networkDiagram }
const descriptions = {
  'T3-15': '交换机端口 1 至 6 依次连接 A、B、C、D、E 和路由器 R。',
  'T4-05': 'LAN₁ 至 LAN₈ 的主机数依次为 50、10、28、10、4、20、20 和 25。LAN₅ 连接 R₁ 和 R₂。',
}
const points = computed(() => {
  const table = props.item.body.find((block) => block.table?.[0][0] === 'cwnd')?.table
  if (!table) return []
  const values = [...table[0].slice(1), ...table[2].slice(1)]
  const start = Number(table[1][1])
  return values.map((n, i) => ({ rtt: start + i, cwnd: +n, x: 42 + 22 * i, y: 226 - 4.5 * n }))
})
const line = computed(() => points.value.map((p) => p.x + ',' + p.y).join(' '))
function split(text) {
  return text
    .replace(/([^\n])(?=[①-⑳])/gu, '$1\n')
    .split('\n')
    .filter(Boolean)
}
function label(text) {
  return text.match(/^([（(]\d+[）)]|[^。！？；，]{2,13}：)/)?.[0] || ''
}
</script>
<template>
  <template v-for="(block, i) in blocks" :key="i">
    <div class="para" v-if="typeof block === 'string'">
      <p v-for="(row, j) in split(block)" :key="j" :class="{ point: /^[①-⑳]/u.test(row) }">
        <strong v-if="label(row)">{{ label(row) }}</strong>{{ row.slice(label(row).length) }}
      </p>
    </div>
    <figure v-else-if="block.image">
      <DialogRoot>
        <DialogTrigger class="figure" :aria-label="'放大' + block.caption">
          <img :src="images[block.image]" :alt="descriptions[block.image]" />
          <Maximize2 :size="17" />
        </DialogTrigger>
        <DialogPortal>
          <DialogOverlay class="overlay" />
          <DialogContent class="modal zoom">
            <div class="dialoghead">
              <DialogTitle>{{ block.caption }}</DialogTitle><DialogClose class="square" aria-label="关闭"
                ><X :size="20"
              /></DialogClose>
            </div>
            <div class="zoom-scroll">
              <img :src="images[block.image]" :alt="descriptions[block.image]" />
            </div>
            <DialogDescription class="muted">{{ descriptions[block.image] }}</DialogDescription>
          </DialogContent>
        </DialogPortal>
      </DialogRoot>
      <figcaption>{{ block.caption }} · 点击放大</figcaption>
    </figure>
    <div
      v-else-if="block.table"
      class="table-wrap"
      tabindex="0"
      role="region"
      :aria-label="item.title + '数据表'"
    >
      <table :class="{ matrix: ['RTT', 'cwnd'].includes(block.table[0][0]) }">
        <tbody>
          <tr v-for="(row, r) in block.table" :key="r">
            <component
              v-for="(cell, c) in row"
              :key="c"
              :is="(['RTT', 'cwnd'].includes(row[0]) ? c === 0 : r === 0) ? 'th' : 'td'"
              >{{ cell }}</component
            >
          </tr>
        </tbody>
      </table>
    </div>
    <figure v-else-if="block.chart">
      <div class="plot">
        <svg viewBox="0 0 650 277" role="img" :aria-label="item.title + '拥塞窗口曲线'">
          <text x="9" y="21">cwnd</text>
          <g v-for="n in [0, 10, 20, 30, 40]" :key="n">
            <line x1="42" x2="601" :y1="226 - 4.5 * n" :y2="226 - 4.5 * n" stroke="var(--line)" />
            <text x="28" :y="230 - 4.5 * n" text-anchor="end">{{ n }}</text>
          </g>
          <path d="M42 24V226H600" fill="none" stroke="var(--stroke)" />
          <polyline
            :points="line"
            stroke="currentColor"
            fill="none"
            stroke-width="2.2"
            stroke-linejoin="round"
          />
          <g v-for="(p, k) in points" :key="p.rtt">
            <circle
              :cx="p.x"
              :cy="p.y"
              r="3"
              fill="var(--card)"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <title>RTT {{ p.rtt }} · cwnd {{ p.cwnd }}</title>
            </circle>
            <text v-if="(k % 2 === 0 && k < 24) || k === 25" :x="p.x" y="251" text-anchor="middle">
              {{ p.rtt }}
            </text>
            <text
              v-if="
                k === 5 ||
                k === 15 ||
                k === 16 ||
                k === 17 ||
                k === 25 ||
                p.cwnd === 1 ||
                points[k + 1]?.cwnd === 1
              "
              :x="p.x + (k === 16 ? -17 : k === 17 ? 9 : 0)"
              :y="p.y - 12"
              text-anchor="middle"
              class="value"
            >
              {{ p.cwnd }}
            </text>
          </g>
          <text x="600" y="271">RTT</text>
        </svg>
      </div>
      <figcaption>拥塞窗口 cwnd 随 RTT 的变化</figcaption>
    </figure>
  </template>
</template>
<style scoped>
.para {
  margin: 0 0 13px;
  line-height: 1.9;
  overflow-wrap: anywhere;
  text-align: left;
}
.para:last-child {
  margin-bottom: 0;
}
.para p + p {
  margin-top: 5px;
}
.point {
  padding-left: 1.2em;
  text-indent: -1.2em;
}
strong {
  color: var(--ink);
}
figure {
  margin: 18px 0;
}
figcaption {
  text-align: center;
  font-size: 12px;
  color: var(--muted);
  margin-top: 8px;
}
.figure {
  display: block;
  position: relative;
  width: 100%;
  cursor: zoom-in;
  border: 1px solid var(--line);
  padding: 13px;
  background: white;
  border-radius: 10px;
}
.figure img {
  width: 100%;
  display: block;
}
.figure svg {
  position: absolute;
  bottom: 5px;
  right: 5px;
  color: #444;
  background: white;
}
.zoom {
  width: min(96vw, 1380px);
  max-width: 96vw;
}
.zoom h2 {
  font-size: 17px;
}
.zoom-scroll {
  overflow-x: auto;
  margin: 18px 0;
  background: white;
}
.zoom-scroll img {
  width: 100%;
  min-width: 820px;
  display: block;
}
.table-wrap,
.plot {
  overflow-x: auto;
  margin: 16px 0;
  border: 1px solid var(--line);
  border-radius: 9px;
  scrollbar-width: thin;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  line-height: 1.6;
}
th,
td {
  padding: 9px 12px;
  border-right: 1px solid var(--line);
  text-align: left;
  white-space: nowrap;
}
td:last-child,
th:last-child {
  border-right: none;
}
tr + tr {
  border-top: 1px solid var(--line);
}
th {
  font-weight: 600;
  background: var(--soft);
}
.matrix th {
  position: sticky;
  left: 0;
}
.matrix td,
.matrix th {
  text-align: center;
  padding: 7px 8px;
}
.plot svg {
  width: 100%;
  display: block;
  font:
    13px 'Segoe UI',
    sans-serif;
  fill: var(--muted);
}
.plot .value {
  fill: var(--ink);
  font-weight: 600;
}
@media (max-width: 680px) {
  .plot svg {
    font-size: 19px;
  }
  .para {
    font-size: 15px;
  }
  .matrix td,
  .matrix th {
    padding: 6px;
  }
  .table-wrap,
  .plot {
    margin: 12px 0;
  }
}
</style>
