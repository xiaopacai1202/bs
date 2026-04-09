<!-- src\views\VisualizationView.vue.vue -->
<template>
  <div class="visualization-view">
    <div class="view-header fly-from-top">
      <div class="header-content">
        <div class="title-badge">
          <el-icon :size="24"><DataAnalysis /></el-icon>
        </div>
        <div>
          <h1 class="page-title">数据可视化分析</h1>
          <p class="page-subtitle">Signal Visualization & FFT Analysis</p>
        </div>
      </div>
    </div>

    <div class="viz-layout">
      <!-- 左侧控制面板 -->
      <div class="glass-card control-panel fly-from-left delay-1">

        <!-- 信号选择 -->
        <div class="panel-section">
          <h4 class="section-title">
            <span class="title-icon"><el-icon><Connection /></el-icon></span>
            信号选择
          </h4>
          <el-select-v2
            v-model="selectedSignalId"
            :options="signalOptions"
            placeholder="选择要分析的信号"
            class="morandi-select"
            @change="handleSignalChange"
            clearable
          />
        </div>

        <!-- 【新增】多文件切换 -->
        <div v-if="currentSignal?.filesData?.length > 1" class="panel-section">
          <div class="panel-divider"></div>
          <h4 class="section-title">
            <span class="title-icon"><el-icon><Files /></el-icon></span>
            文件切换 ({{ currentSignal.filesData.length }}个)
          </h4>
          <el-select
            v-model="currentFileIndex"
            placeholder="选择文件"
            @change="handleFileChange"
            class="morandi-select"
          >
            <el-option
              v-for="(file, idx) in currentSignal.filesData"
              :key="idx"
              :label="`${idx + 1}. ${file.filename} (${file.frameCount}帧)`"
              :value="idx"
            />
          </el-select>
          <div class="file-hint">
            当前查看: {{ currentFileData?.filename }}
          </div>
        </div>

        <!-- 帧选择器 -->
        <div v-if="currentFileData?.frames?.length > 0" class="panel-section">
          <div class="panel-divider"></div>
          <h4 class="section-title">
            <span class="title-icon"><el-icon><Grid /></el-icon></span>
            样本选择
          </h4>
          <div class="frame-selector">
            <div class="frame-info">
              共 {{ currentFileData.frames.length }} 个样本帧，每帧128点
            </div>
            <el-slider
              v-model="currentFrameIndex"
              :min="0"
              :max="currentFileData.frames.length - 1"
              :step="1"
              show-stops
              show-input
              @change="handleFrameChange"
            />
            <div class="frame-navigation">
              <button class="nav-btn" @click="prevFrame" :disabled="currentFrameIndex <= 0">
                <el-icon><ArrowLeft /></el-icon> 上一帧
              </button>
              <span class="frame-counter">第 {{ currentFrameIndex + 1 }} / {{ currentFileData.frames.length }} 帧</span>
              <button class="nav-btn" @click="nextFrame" :disabled="currentFrameIndex >= currentFileData.frames.length - 1">
                下一帧 <el-icon><ArrowRight /></el-icon>
              </button>
            </div>
          </div>
        </div>

        <div class="panel-divider"></div>

        <div class="panel-section">
          <h4 class="section-title">
            <span class="title-icon"><el-icon><Setting /></el-icon></span>
            显示设置
          </h4>

          <div class="param-control">
            <label>采样率 (Hz)</label>
            <el-input-number v-model="sampleRate" :min="1000" :step="100000" @change="updateCharts" />
          </div>

          <div class="param-control">
            <label>显示模式</label>
            <el-radio-group v-model="displayMode" @change="updateCharts">
              <el-radio label="frame">当前帧 (128点)</el-radio>
              <el-radio label="all">全部数据</el-radio>
            </el-radio-group>
          </div>
        </div>

        <div v-if="currentFileData?.stats" class="signal-info-panel">
          <h4 class="section-title">
            <span class="title-icon"><el-icon><InfoFilled /></el-icon></span>
            当前文件统计
          </h4>
          <div class="info-grid">
            <div class="info-cell">
              <span class="cell-label">文件名</span>
              <span class="cell-value">{{ currentFileData.filename }}</span>
            </div>
            <div class="info-cell">
              <span class="cell-label">采样点数</span>
              <span class="cell-value">{{ currentFileData.stats.sampleCount }}</span>
            </div>
            <div class="info-cell">
              <span class="cell-label">样本帧数</span>
              <span class="cell-value highlight">{{ currentFileData.frameCount }}</span>
            </div>
            <div class="info-cell">
              <span class="cell-label">幅度均值</span>
              <span class="cell-value highlight">{{ currentFileData.stats.amplitudeMean?.toFixed(4) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧图表区 -->
      <div class="charts-area">
        <div v-if="!currentSignal" class="glass-card empty-state fly-in-item">
          <div class="empty-icon">
            <el-icon :size="64"><DataAnalysis /></el-icon>
          </div>
          <h3>选择信号开始分析</h3>
          <p>从左侧选择已上传的信号进行可视化分析</p>
        </div>

        <div v-else-if="!hasValidData" class="glass-card empty-state fly-in-item">
          <h3>数据未加载</h3>
          <p>该信号的 IQ 原始数据不可用</p>
        </div>

        <div v-else class="charts-grid">
          <!-- 时域波形图 -->
          <div class="glass-card chart-wrapper large fly-in-item delay-2">
            <div class="chart-header">
              <div class="header-title">
                <div class="title-icon-box purple">
                  <el-icon><TrendCharts /></el-icon>
                </div>
                <div>
                  <h3>时域波形 {{ displayMode === 'frame' ? '(当前帧 128点)' : '(全部数据)' }}</h3>
                  <span>{{ currentFileData.filename }}</span>
                </div>
              </div>
              <button class="icon-btn" @click="exportChart('time')">
                <el-icon><Download /></el-icon>
              </button>
            </div>
            <div ref="timeChartRef" class="chart-container"></div>
          </div>

          <!-- 频谱分析图 -->
          <div class="glass-card chart-wrapper large fly-in-item delay-3">
            <div class="chart-header">
              <div class="header-title">
                <div class="title-icon-box cyan">
                  <el-icon><Histogram /></el-icon>
                </div>
                <div>
                  <h3>频谱分析 (FFT)</h3>
                  <span>Frequency Spectrum</span>
                </div>
              </div>
              <button class="icon-btn" @click="exportChart('freq')">
                <el-icon><Download /></el-icon>
              </button>
            </div>
            <div ref="freqChartRef" class="chart-container"></div>
          </div>

          <!-- 星座图 -->
          <div class="glass-card chart-wrapper fly-in-item delay-4">
            <div class="chart-header">
              <div class="header-title">
                <div class="title-icon-box pink">
                  <el-icon><PieChart /></el-icon>
                </div>
                <div>
                  <h3>星座图</h3>
                  <span>Constellation (128点)</span>
                </div>
              </div>
            </div>
            <div ref="constellationChartRef" class="chart-container"></div>
          </div>

          <!-- 幅度分布图 -->
          <div class="glass-card chart-wrapper fly-in-item delay-4">
            <div class="chart-header">
              <div class="header-title">
                <div class="title-icon-box green">
                  <el-icon><DataAnalysis /></el-icon>
                </div>
                <div>
                  <h3>幅度分布</h3>
                  <span>Amplitude Distribution</span>
                </div>
              </div>
            </div>
            <div ref="histogramChartRef" class="chart-container"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useSignalStore } from '../store'
import * as echarts from 'echarts'
import {
  DataAnalysis, Connection, Setting, InfoFilled, Grid,
  Download, Histogram, TrendCharts, PieChart, Files,
  ArrowLeft, ArrowRight
} from '@element-plus/icons-vue'
import {
  generateTimeDomainData,
  generateFrameTimeData,
  generateFrequencyData,
  generateConstellationData,
  generateHistogramData
} from '../utils/signalProcessor'

const signalStore = useSignalStore()

const selectedSignalId = ref('')
const currentFileIndex = ref(0) // 【关键】当前选中的文件索引
const currentFrameIndex = ref(0)
const sampleRate = ref(1e6)
const displayMode = ref('frame')

const timeChartRef = ref(null)
const freqChartRef = ref(null)
const constellationChartRef = ref(null)
const histogramChartRef = ref(null)

let timeChart = null
let freqChart = null
let constellationChart = null
let histogramChart = null

// 当前选中的信号
const currentSignal = computed(() => {
  if (!selectedSignalId.value) return null
  return signalStore.uploadedSignals.find(s => s.id === selectedSignalId.value) || null
})

// 【关键】当前选中文件的数据（支持多文件切换）
const currentFileData = computed(() => {
  if (!currentSignal.value) return null

  // 如果是多文件合并信号，返回选中的文件数据
  if (currentSignal.value.filesData?.length > 0) {
    return currentSignal.value.filesData[currentFileIndex.value] || currentSignal.value.filesData[0]
  }

  // 兼容旧版单文件信号
  return {
    filename: currentSignal.value.filename,
    frames: currentSignal.value.data?.frames || [],
    normalizedFrames: currentSignal.value.data?.normalizedFrames || [],
    rawData: currentSignal.value.data?.rawData || [],
    stats: currentSignal.value.stats || {},
    frameCount: currentSignal.value.frameCount || 0
  }
})

const hasValidData = computed(() => {
  return currentFileData.value?.frames?.length > 0
})

const signalOptions = computed(() =>
  signalStore.uploadedSignals.map(s => ({
    value: s.id,
    label: s.isMerged
      ? `${s.filename} (${s.fileCount}个文件, ${s.frameCount}帧)`
      : `${s.filename} (${s.frameCount || 1}帧)`
  }))
)

const initCharts = () => {
  if (timeChartRef.value && !timeChart) timeChart = echarts.init(timeChartRef.value)
  if (freqChartRef.value && !freqChart) freqChart = echarts.init(freqChartRef.value)
  if (constellationChartRef.value && !constellationChart) constellationChart = echarts.init(constellationChartRef.value)
  if (histogramChartRef.value && !histogramChart) histogramChart = echarts.init(histogramChartRef.value)
}

const updateCharts = () => {
  if (!hasValidData.value) return

  const data = currentFileData.value
  const frame = data.normalizedFrames?.[currentFrameIndex.value] || data.frames?.[currentFrameIndex.value]
  if (!frame) return

  // 时域图
  if (timeChart) {
    const timeData = displayMode.value === 'frame'
      ? generateFrameTimeData(frame, currentFrameIndex.value)
      : generateTimeDomainData(data.rawData, 5000)

    timeChart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      legend: { data: ['I路', 'Q路'], textStyle: { color: '#8B8680' } },
      grid: { left: '3%', right: '4%', bottom: '10%', top: '15%', containLabel: true },
      xAxis: {
        type: 'value',
        name: '采样点',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        axisLabel: { color: '#8B8680' },
        splitLine: { lineStyle: { color: '#F0EDE9' } }
      },
      yAxis: {
        type: 'value',
        name: '幅度',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        axisLabel: { color: '#8B8680' },
        splitLine: { lineStyle: { color: '#F0EDE9' } }
      },
      series: [
        {
          name: 'I路',
          type: 'line',
          showSymbol: false,
          data: timeData.map(d => [d[0], d[1]]),
          lineStyle: { color: '#8FA3B5', width: 2 }
        },
        {
          name: 'Q路',
          type: 'line',
          showSymbol: false,
          data: timeData.map(d => [d[0], d[2]]),
          lineStyle: { color: '#9CAF94', width: 2 }
        }
      ]
    })
  }

  // 频域图
  if (freqChart) {
    const freqData = generateFrequencyData(frame, sampleRate.value)
    freqChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        formatter: params => `频率: ${params[0].value[0].toFixed(2)} kHz<br/>幅度: ${params[0].value[1].toFixed(2)} dB`
      },
      grid: { left: '3%', right: '4%', bottom: '10%', top: '15%', containLabel: true },
      xAxis: {
        type: 'value',
        name: '频率 (kHz)',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        axisLabel: { color: '#8B8680' },
        splitLine: { lineStyle: { color: '#F0EDE9' } }
      },
      yAxis: {
        type: 'value',
        name: '幅度 (dB)',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        axisLabel: { color: '#8B8680' },
        splitLine: { lineStyle: { color: '#F0EDE9' } }
      },
      series: [{
        type: 'line',
        showSymbol: false,
        data: freqData,
        lineStyle: { color: '#A69CAF', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(166, 156, 175, 0.3)' },
            { offset: 1, color: 'rgba(166, 156, 175, 0)' }
          ])
        }
      }]
    })
  }

  // 星座图
  if (constellationChart) {
    const constellationData = generateConstellationData(frame, 128)
    constellationChart.setOption({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        formatter: params => `I: ${params.data[0].toFixed(4)}<br/>Q: ${params.data[1].toFixed(4)}`
      },
      grid: { left: '10%', right: '10%', bottom: '10%', top: '10%' },
      xAxis: {
        type: 'value',
        name: 'I路',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        splitLine: { lineStyle: { color: '#F0EDE9' } },
        scale: true
      },
      yAxis: {
        type: 'value',
        name: 'Q路',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        splitLine: { lineStyle: { color: '#F0EDE9' } },
        scale: true
      },
      series: [{
        type: 'scatter',
        symbolSize: 6,
        data: constellationData,
        itemStyle: { color: '#C4A7A7' }
      }]
    })
  }

  // 幅度分布图
  if (histogramChart) {
    const histData = generateHistogramData(frame, 20)
    histogramChart.setOption({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
      xAxis: {
        type: 'category',
        data: histData.map(d => d.center.toFixed(3)),
        axisLabel: { rotate: 45, color: '#8B8680', fontSize: 10 },
        axisLine: { lineStyle: { color: '#E5E2DE' } }
      },
      yAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#E5E2DE' } },
        axisLabel: { color: '#8B8680' },
        splitLine: { lineStyle: { color: '#F0EDE9' } }
      },
      series: [{
        type: 'bar',
        data: histData.map(d => d.count),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#D4C4A8' },
            { offset: 1, color: '#B8A99A' }
          ]),
          borderRadius: [4, 4, 0, 0]
        }
      }]
    })
  }
}

const handleSignalChange = () => {
  currentFileIndex.value = 0 // 重置文件索引
  currentFrameIndex.value = 0 // 重置帧索引

  if (selectedSignalId.value) {
    const signal = signalStore.uploadedSignals.find(s => s.id === selectedSignalId.value)
    if (signal) {
      // 恢复上次查看的文件索引（如果有）
      if (signal.currentFileIndex !== undefined) {
        currentFileIndex.value = signal.currentFileIndex
      }

      signalStore.setCurrentSignal(signal)
      nextTick(() => {
        initCharts()
        updateCharts()
      })
    }
  }
}

// 【关键】切换文件
const handleFileChange = () => {
  currentFrameIndex.value = 0 // 重置帧索引

  // 保存当前查看的文件索引到 store（持久化）
  if (currentSignal.value) {
    currentSignal.value.currentFileIndex = currentFileIndex.value
  }

  nextTick(() => {
    updateCharts()
  })
}

const handleFrameChange = () => {
  updateCharts()
}

const prevFrame = () => {
  if (currentFrameIndex.value > 0) {
    currentFrameIndex.value--
    updateCharts()
  }
}

const nextFrame = () => {
  if (currentFileData.value && currentFrameIndex.value < currentFileData.value.frames.length - 1) {
    currentFrameIndex.value++
    updateCharts()
  }
}

const disposeCharts = () => {
  if (timeChart) { timeChart.dispose(); timeChart = null }
  if (freqChart) { freqChart.dispose(); freqChart = null }
  if (constellationChart) { constellationChart.dispose(); constellationChart = null }
  if (histogramChart) { histogramChart.dispose(); histogramChart = null }
}

const exportChart = (type) => {
  let chart
  if (type === 'time') chart = timeChart
  else if (type === 'freq') chart = freqChart
  if (chart) {
    const url = chart.getDataURL({ type: 'png', backgroundColor: '#F5F3F0' })
    const link = document.createElement('a')
    link.href = url
    link.download = `signal_${type}_${Date.now()}.png`
    link.click()
  }
}

onMounted(() => {
  console.log('可视化页面加载')
  console.log('currentSignal:', signalStore.currentSignal)

  // 【关键】自动选中 currentSignal
  if (signalStore.currentSignal?.id) {
    selectedSignalId.value = signalStore.currentSignal.id

    // 如果有 data，立即初始化图表
    if (signalStore.currentSignal.data?.frames?.length > 0) {
      console.log('检测到 IQ 数据，初始化图表')
      nextTick(() => {
        initCharts()
        updateCharts()
      })
    } else {
      console.warn('currentSignal 没有 IQ 数据')
    }
  } else {
    console.warn('没有 currentSignal')
  }

  window.addEventListener('resize', () => {
    timeChart?.resize()
    freqChart?.resize()
    constellationChart?.resize()
    histogramChart?.resize()
  })
})

onUnmounted(() => {
  disposeCharts()
})
</script>

<style scoped>
.visualization-view {
  max-width: 1600px;
  margin: 0 auto;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 16px;
}

.title-badge {
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px rgba(143, 163, 181, 0.3);
}

.viz-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 24px;
}

.control-panel {
  padding: 24px;
  height: fit-content;
  max-height: calc(100vh - 200px);
  overflow-y: auto;
}

.panel-section {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.title-icon {
  width: 32px;
  height: 32px;
  background: rgba(143, 163, 181, 0.1);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--morandi-blue);
}

.morandi-select {
  width: 100%;
}

.panel-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.05);
  margin: 24px 0;
}

.frame-selector {
  background: rgba(255, 255, 255, 0.4);
  padding: 16px;
  border-radius: 12px;
}

.frame-info {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
  text-align: center;
}

.frame-navigation {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
}

.nav-btn {
  padding: 8px 12px;
  background: rgba(143, 163, 181, 0.1);
  border: 1px solid rgba(143, 163, 181, 0.2);
  border-radius: 8px;
  color: var(--morandi-blue);
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  transition: all 0.3s;
}

.nav-btn:hover:not(:disabled) {
  background: var(--morandi-blue);
  color: white;
}

.nav-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.frame-counter {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  font-family: var(--font-sans);
}

.file-hint {
  margin-top: 8px;
  font-size: 12px;
  color: var(--text-secondary);
  text-align: center;
}

.param-control {
  margin-bottom: 20px;
}

.param-control label {
  display: block;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.signal-info-panel {
  margin-top: 24px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 12px;
}

.info-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.info-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.cell-label {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
}

.cell-value {
  font-size: 14px;
  color: var(--text-primary);
  font-weight: 600;
}

.cell-value.highlight {
  color: var(--morandi-blue);
}

.charts-area {
  min-height: 600px;
}

.empty-state {
  padding: 80px 40px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 500px;
}

.empty-icon {
  width: 100px;
  height: 100px;
  background: rgba(143, 163, 181, 0.1);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--morandi-blue);
  margin-bottom: 24px;
}

.empty-state h3 {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.empty-state p {
  color: var(--text-secondary);
  margin-bottom: 32px;
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}

.chart-wrapper {
  padding: 24px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.chart-wrapper.large {
  grid-column: span 2;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.title-icon-box {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 20px;
}

.title-icon-box.purple { background: linear-gradient(135deg, #8FA3B5 0%, #A69CAF 100%); }
.title-icon-box.cyan { background: linear-gradient(135deg, #9CAF94 0%, #8FA3B5 100%); }
.title-icon-box.pink { background: linear-gradient(135deg, #C4A7A7 0%, #D4C4A8 100%); }
.title-icon-box.green { background: linear-gradient(135deg, #9CAF94 0%, #D4C4A8 100%); }

.header-title h3 {
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
}

.header-title span {
  font-size: 12px;
  color: var(--text-muted);
}

.icon-btn {
  width: 36px;
  height: 36px;
  border: none;
  background: rgba(143, 163, 181, 0.1);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--morandi-blue);
  cursor: pointer;
  transition: all 0.3s;
}

.icon-btn:hover {
  background: var(--morandi-blue);
  color: white;
}

.chart-container {
  flex: 1;
  min-height: 300px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 12px;
  overflow: hidden;
  position: relative;
}

@media (max-width: 1200px) {
  .viz-layout {
    grid-template-columns: 1fr;
  }

  .charts-grid {
    grid-template-columns: 1fr;
  }

  .chart-wrapper.large {
    grid-column: span 1;
  }
}
</style>
