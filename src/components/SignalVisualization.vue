<!-- src/components/SignalVisualization.vue -->
<template>
  <div class="signal-visualization">
    <div class="viz-layout">
      <!-- 左侧控制栏 -->
      <div class="control-sidebar">
        <div class="panel-card">
          <h3>信号参数</h3>
          <div class="param-item">
            <label>采样率</label>
            <el-input-number
              v-model="sampleRate"
              :step="100000"
              :min="1000"
              size="small"
              @change="updateCharts"
            />
            <span class="unit">Hz</span>
          </div>

          <div class="param-item">
            <label>显示点数</label>
            <el-slider
              v-model="displayPoints"
              :max="10000"
              :min="100"
              :step="100"
              @change="updateCharts"
            />
          </div>
        </div>

        <div class="panel-card" v-if="currentSignal?.stats">
          <h3>统计信息</h3>
          <div class="stat-row">
            <span>采样点数</span>
            <span class="mono">{{ currentSignal.stats.sampleCount?.toLocaleString() }}</span>
          </div>
          <div class="stat-row">
            <span>I路均值</span>
            <span class="mono">{{ formatNumber(currentSignal.stats.iMean) }}</span>
          </div>
          <div class="stat-row">
            <span>Q路均值</span>
            <span class="mono">{{ formatNumber(currentSignal.stats.qMean) }}</span>
          </div>
          <div class="stat-row">
            <span>幅度均值</span>
            <span class="mono">{{ formatNumber(currentSignal.stats.amplitudeMean) }}</span>
          </div>
        </div>
      </div>

      <!-- 右侧图表区 -->
      <div class="charts-area">
        <!-- 时域波形 -->
        <div class="chart-container">
          <div class="chart-header">
            <h3>时域波形</h3>
            <div class="actions">
              <el-button size="small" @click="exportChart('time')">
                <el-icon><Download /></el-icon>
              </el-button>
            </div>
          </div>
          <div ref="timeChartRef" class="chart-box"></div>
        </div>

        <!-- 频谱图（二维） -->
        <div class="chart-container">
          <div class="chart-header">
            <h3>频谱分析 (FFT)</h3>
            <div class="actions">
              <el-button size="small" @click="exportChart('freq')">
                <el-icon><Download /></el-icon>
              </el-button>
            </div>
          </div>
          <div ref="freqChartRef" class="chart-box"></div>
        </div>

        <!-- 星座图 -->
        <div class="chart-container half">
          <div class="chart-header">
            <h3>星座图</h3>
          </div>
          <div ref="constellationRef" class="chart-box"></div>
        </div>

        <!-- 幅度分布 -->
        <div class="chart-container half">
          <div class="chart-header">
            <h3>幅度分布</h3>
          </div>
          <div ref="histRef" class="chart-box"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useSignalStore } from '../store'
import * as echarts from 'echarts'
import { Download } from '@element-plus/icons-vue'
import {
  generateTimeDomainData,
  generateFrequencyData,
  generateConstellationData,
  generateHistogramData
} from '../utils/signalProcessor'

const signalStore = useSignalStore()
const currentSignal = computed(() => signalStore.currentSignal)

const sampleRate = ref(1e6)
const displayPoints = ref(2000)

const timeChartRef = ref(null)
const freqChartRef = ref(null)
const constellationRef = ref(null)
const histRef = ref(null)

let timeChart = null
let freqChart = null
let constellationChart = null
let histChart = null

const formatNumber = (val) => {
  if (val === undefined || val === null) return '0.0000'
  return Number(val).toFixed(4)
}

const initCharts = () => {
  if (timeChartRef.value && !timeChart) {
    timeChart = echarts.init(timeChartRef.value)
  }
  if (freqChartRef.value && !freqChart) {
    freqChart = echarts.init(freqChartRef.value)
  }
  if (constellationRef.value && !constellationChart) {
    constellationChart = echarts.init(constellationRef.value)
  }
  if (histRef.value && !histChart) {
    histChart = echarts.init(histRef.value)
  }
}

const updateCharts = () => {
  if (!currentSignal.value?.data?.rawData) return

  const rawData = currentSignal.value.data.rawData

  // 时域
  if (timeChart) {
    const timeData = generateTimeDomainData(rawData, displayPoints.value)
    timeChart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      legend: { data: ['I路', 'Q路'], textStyle: { color: '#94A3B8' } },
      grid: { left: '3%', right: '4%', bottom: '10%', top: '15%', containLabel: true },
      xAxis: {
        type: 'value',
        name: '采样点',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94A3B8' },
        splitLine: { lineStyle: { color: '#1E293B' } }
      },
      yAxis: {
        type: 'value',
        name: '幅度',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94A3B8' },
        splitLine: { lineStyle: { color: '#1E293B' } }
      },
      dataZoom: [{ type: 'inside', start: 0, end: 100 }],
      series: [
        {
          name: 'I路',
          type: 'line',
          showSymbol: false,
          data: timeData.map(d => [d[0], d[1]]),
          lineStyle: { color: '#00D9FF', width: 1.5 },
          emphasis: { focus: 'series' }
        },
        {
          name: 'Q路',
          type: 'line',
          showSymbol: false,
          data: timeData.map(d => [d[0], d[2]]),
          lineStyle: { color: '#00FFB3', width: 1.5 },
          emphasis: { focus: 'series' }
        }
      ]
    })
  }

  // 频域（二维FFT）
  if (freqChart) {
    const freqData = generateFrequencyData(rawData, sampleRate.value)
    freqChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const p = params[0]
          return `频率: ${p.value[0].toFixed(2)} kHz<br/>功率: ${p.value[1].toFixed(2)} dB`
        }
      },
      grid: { left: '3%', right: '4%', bottom: '10%', top: '15%', containLabel: true },
      xAxis: {
        type: 'value',
        name: '频率 (kHz)',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94A3B8' },
        splitLine: { lineStyle: { color: '#1E293B' } }
      },
      yAxis: {
        type: 'value',
        name: '功率谱密度 (dB)',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94A3B8' },
        splitLine: { lineStyle: { color: '#1E293B' } }
      },
      dataZoom: [{ type: 'inside', start: 0, end: 100 }],
      series: [{
        type: 'line',
        showSymbol: false,
        data: freqData,
        lineStyle: { color: '#8B5CF6', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(139, 92, 246, 0.3)' },
            { offset: 1, color: 'rgba(139, 92, 246, 0)' }
          ])
        }
      }]
    })
  }

  // 星座图
  if (constellationChart) {
    const constellationData = generateConstellationData(rawData, Math.min(displayPoints.value, 1000))
    constellationChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        formatter: (params) => `I: ${params.data[0].toFixed(4)}<br/>Q: ${params.data[1].toFixed(4)}`
      },
      grid: { left: '10%', right: '10%', bottom: '10%', top: '10%' },
      xAxis: {
        type: 'value',
        name: 'I路',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        splitLine: { lineStyle: { color: '#1E293B' } },
        scale: true
      },
      yAxis: {
        type: 'value',
        name: 'Q路',
        nameTextStyle: { color: '#64748B' },
        axisLine: { lineStyle: { color: '#334155' } },
        splitLine: { lineStyle: { color: '#1E293B' } },
        scale: true
      },
      series: [{
        type: 'scatter',
        symbolSize: 4,
        data: constellationData,
        itemStyle: { color: '#F59E0B' }
      }]
    })
  }

  // 直方图
  if (histChart) {
    const histData = generateHistogramData(rawData, 30)
    histChart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: histData.map(d => d.center.toFixed(3)),
        axisLabel: { rotate: 45, color: '#94A3B8', fontSize: 10 },
        axisLine: { lineStyle: { color: '#334155' } }
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#334155' } },
        axisLabel: { color: '#94A3B8' },
        splitLine: { lineStyle: { color: '#1E293B' } }
      },
      series: [{
        type: 'bar',
        data: histData.map(d => d.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#EC4899' },
            { offset: 1, color: '#8B5CF6' }
          ]),
          borderRadius: [4, 4, 0, 0]
        }
      }]
    })
  }
}

const exportChart = (type) => {
  let chart
  if (type === 'time') chart = timeChart
  else if (type === 'freq') chart = freqChart

  if (chart) {
    const url = chart.getDataURL({ type: 'png', backgroundColor: '#0B1120' })
    const link = document.createElement('a')
    link.href = url
    link.download = `signal_${type}_${Date.now()}.png`
    link.click()
  }
}

watch(() => currentSignal.value, () => {
  nextTick(() => {
    initCharts()
    updateCharts()
  })
})

onMounted(() => {
  initCharts()
  updateCharts()
  window.addEventListener('resize', () => {
    timeChart?.resize()
    freqChart?.resize()
    constellationChart?.resize()
    histChart?.resize()
  })
})

onUnmounted(() => {
  timeChart?.dispose()
  freqChart?.dispose()
  constellationChart?.dispose()
  histChart?.dispose()
})
</script>

<!-- 仅展示修改后的<style>部分 -->
<style scoped>
.visualization-view {
  min-height: 100%;
  padding: 0;
}

.viz-layout {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 24px;
}

/* 侧边控制面板 - 玻璃效果 */
.control-sidebar {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.panel-card {
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: var(--radius-md);
  padding: 24px;
  box-shadow: var(--shadow-sm);
}

.panel-card h3 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 20px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.param-item {
  margin-bottom: 20px;
}

.param-item label {
  display: block;
  font-size: 13px;
  color: var(--text-muted);
  margin-bottom: 8px;
  font-weight: 500;
}

:deep(.el-slider__runway) {
  background-color: rgba(0, 102, 255, 0.1);
  height: 6px;
  border-radius: 3px;
}

:deep(.el-slider__bar) {
  background: linear-gradient(90deg, #0066ff 0%, #7000ff 100%);
  border-radius: 3px;
}

:deep(.el-slider__button) {
  border: 2px solid #0066ff;
  background: white;
  box-shadow: 0 2px 8px rgba(0, 102, 255, 0.3);
}

.stat-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 0;
  border-bottom: 1px solid rgba(0, 102, 255, 0.08);
  font-size: 14px;
}

.stat-row span:first-child {
  color: var(--text-muted);
}

.mono {
  font-family: var(--font-mono);
  color: var(--accent-primary);
  font-weight: 600;
}

/* 图表区域 */
.charts-area {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  gap: 24px;
}

.chart-container {
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-sm);
  transition: all 0.3s;
}

.chart-container:hover {
  box-shadow: var(--shadow-md);
}

.chart-container.large {
  grid-column: span 2;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  border-bottom: 1px solid rgba(0, 102, 255, 0.08);
  background: rgba(255, 255, 255, 0.4);
}

.chart-header h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  display: flex;
  align-items: center;
  gap: 8px;
}

.icon-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  cursor: pointer;
  transition: all 0.3s;
  border: 1px solid rgba(0, 102, 255, 0.1);
}

.icon-btn:hover {
  background: var(--accent-primary);
  color: white;
  box-shadow: 0 4px 12px rgba(0, 102, 255, 0.3);
}

.chart-box {
  flex: 1;
  min-height: 300px;
  padding: 20px;
  background: rgba(255, 255, 255, 0.3);
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 500px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: var(--radius-lg);
  border: 2px dashed rgba(0, 102, 255, 0.2);
  text-align: center;
  padding: 48px;
}

.empty-state h3 {
  font-size: 24px;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.empty-state p {
  color: var(--text-muted);
  margin-bottom: 24px;
}

@media (max-width: 1200px) {
  .viz-layout {
    grid-template-columns: 1fr;
  }

  .charts-area {
    grid-template-columns: 1fr;
  }

  .chart-container.large {
    grid-column: span 1;
  }
}
</style>
