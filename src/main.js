import { createApp } from 'vue'
import { animate } from 'motion/mini'
import App from './App.vue'
import './style.css'

const app = createApp(App)
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
app.directive('reveal', {
  mounted(el) {
    if (!reduced.matches && el.animate) {
      animate(
        el,
        { opacity: [0.4, 1], transform: ['translateY(4px)', 'translateY(0)'] },
        { duration: 0.16, ease: 'easeOut' },
      )
    }
  },
})
app.mount('#app')
