<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { ArrowUpRight } from '@lucide/vue'

const props = defineProps({ dark: Boolean, repo: String })
const offline = location.protocol === 'file:'
const failed = ref(false)
const container = ref(null)
const host = 'https://giscus.app'
const theme = () => (props.dark ? 'dark' : 'light')
function updateTheme() {
  container.value
    ?.querySelector('iframe')
    ?.contentWindow?.postMessage({ giscus: { setConfig: { theme: theme() } } }, host)
}
function message(event) {
  if (event.origin !== host || event.source !== container.value?.querySelector('iframe')?.contentWindow)
    return
  const error = event.data?.giscus?.error
  if (typeof error === 'string' && /not installed|not enabled|repository not found/i.test(error))
    failed.value = true
}
watch(() => props.dark, updateTheme)
onMounted(() => {
  if (offline) return
  window.addEventListener('message', message)
  const script = document.createElement('script')
  script.src = host + '/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  Object.assign(script.dataset, {
    repo: props.repo,
    repoId: 'R_kgDOWk7hrA',
    category: 'Announcements',
    categoryId: 'DIC_kwDOWk7hrM4DOlYJ',
    mapping: 'specific',
    term: '计算机网络刷题 · 首页评论',
    strict: '1',
    reactionsEnabled: '1',
    inputPosition: 'top',
    lang: 'zh-CN',
    theme: theme(),
    loading: 'lazy',
  })
  script.onerror = () => {
    failed.value = true
  }
  container.value.appendChild(script)
})
onUnmounted(() => window.removeEventListener('message', message))
</script>
<template>
  <section class="comments" aria-labelledby="comments-heading">
    <div class="between">
      <h2 id="comments-heading">评论区</h2>
      <a :href="'https://github.com/' + repo + '/discussions'" target="_blank" rel="noopener noreferrer"
        >GitHub 讨论区<ArrowUpRight :size="15"
      /></a>
    </div>
    <p v-if="offline || failed">
      {{
        offline
          ? '离线版不加载评论，联网后可前往 GitHub 讨论区留言。'
          : '评论暂时无法加载，可前往 GitHub 讨论区留言。'
      }}
    </p>
    <div v-show="!offline && !failed" class="giscus" ref="container" @load.capture="updateTheme" />
  </section>
</template>
<style scoped>
.comments {
  border-top: 1px solid var(--line);
  margin-top: 40px;
  padding-top: 26px;
}
.between {
  margin-bottom: 18px;
}
.comments h2 {
  font-size: 19px;
}
.comments a,
.comments p {
  color: var(--muted);
  font-size: 13px;
}
.comments a {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  text-decoration: none;
}
.comments a:hover {
  color: var(--ink);
}
.giscus :deep(iframe) {
  width: 100%;
  border: none;
}
</style>
