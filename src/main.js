// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import App from './App.vue'
import router from './router'
import * as echarts from 'echarts'

// 引入新设计系统
import './styles/design-system.css'

const app = createApp(App)
const pinia = createPinia()

// 注册所有Element Plus图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// ECharts 浅色主题
echarts.registerTheme('light-finance', {
  backgroundColor: 'transparent',
  textStyle: { color: '#1a237e' },
  title: { textStyle: { color: '#1a237e' } },
  legend: { textStyle: { color: '#5c6bc0' } },
  tooltip: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: '#0066ff',
    textStyle: { color: '#1a237e' }
  },
  xAxis: {
    axisLine: { lineStyle: { color: '#e0e0e0' } },
    axisLabel: { color: '#78909c' },
    splitLine: { lineStyle: { color: '#f5f5f5' } }
  },
  yAxis: {
    axisLine: { lineStyle: { color: '#e0e0e0' } },
    axisLabel: { color: '#78909c' },
    splitLine: { lineStyle: { color: '#f5f5f5' } }
  }
})

app.use(pinia)
app.use(router)
app.use(ElementPlus)

app.mount('#app')
