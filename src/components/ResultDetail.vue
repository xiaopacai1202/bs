<!-- src\components\ResultDetail.vue -->
<template>
  <div class="result-detail">
    <!-- 顶部概览 -->
    <div class="detail-header">
      <div class="prediction-badge">
        <div class="badge-label">识别结果</div>
        <div class="badge-value" :class="getModulationClass(result.modulationType)">
          {{ result.modulationType || 'Unknown' }}
        </div>
        <div class="confidence-tag" :style="{ background: getConfidenceColor(result.confidence) }">
          置信度 {{ ((result.confidence || 0) * 100).toFixed(2) }}%
        </div>
      </div>

      <div class="file-meta">
        <div class="meta-item">
          <span class="meta-label">文件名</span>
          <span class="meta-value">{{ result.filename }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">处理时间</span>
          <span class="meta-value">{{ result.processingTime }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">识别时间</span>
          <span class="meta-value">{{ formatDateTime(result.processTime) }}</span>
        </div>
      </div>
    </div>

    <!-- 概率分布图表（仅使用后端返回的 probs，不做前端模拟） -->
    <div class="prob-section">
      <h4 class="section-title">
        <el-icon><DataAnalysis /></el-icon>
        调制类型概率分布
      </h4>

      <template v-if="hasBackendProbs">
        <div ref="probChartRef" class="prob-chart"></div>

        <div class="prob-list">
          <div
            v-for="(item, index) in sortedProbs"
            :key="item.type"
            class="prob-item"
            :class="{
              'top1': index === 0,
              'top2': index === 1,
              'top3': index === 2,
              'predicted': item.type === result.modulationType
            }"
          >
            <div class="prob-rank">{{ index + 1 }}</div>
            <div class="prob-type">
              <span class="type-tag" :class="getModulationClass(item.type)">{{ item.type }}</span>
              <el-icon v-if="item.type === result.modulationType" class="check-icon"><Check /></el-icon>
            </div>
            <div class="prob-bar-container">
              <div
                class="prob-bar"
                :style="{
                  width: (item.prob * 100) + '%',
                  background: getBarColor(index, item.prob)
                }"
              ></div>
            </div>
            <div class="prob-value">{{ (item.prob * 100).toFixed(2) }}%</div>
          </div>
        </div>
      </template>
      <el-empty v-else description="后端未返回概率向量，无法绘制分布图（请检查识别接口是否写入 probs）" :image-size="80" />
    </div>

    <!-- 详细指标 -->
    <div class="metrics-grid" v-if="hasBackendProbs">
      <div class="metric-card" v-for="(metric, idx) in metrics" :key="idx">
        <div class="metric-icon" :style="{ background: metric.bgColor }">
          <el-icon :size="20" :color="metric.color">
            <component :is="metric.icon" />
          </el-icon>
        </div>
        <div class="metric-content">
          <div class="metric-value" :style="{ color: metric.color }">{{ metric.value }}</div>
          <div class="metric-label">{{ metric.label }}</div>
        </div>
      </div>
    </div>

    <!-- 算法信息（识别模型为 M2SFE，可与后端 details 合并展示） -->
    <div class="algo-info">
      <h4 class="section-title">
        <el-icon><Cpu /></el-icon>
        算法信息
      </h4>
      <div class="info-grid">
        <div class="info-item" v-for="(value, key) in displayDetails" :key="key">
          <span class="info-key">{{ formatKey(key) }}</span>
          <span class="info-val">{{ value }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch, defineProps } from 'vue'
import * as echarts from 'echarts'
import { DataAnalysis, Check, Cpu } from '@element-plus/icons-vue'

const props = defineProps({
  result: {
    type: Object,
    required: true
  }
})

const probChartRef = ref(null)
let probChart = null

// 调制类型映射（与 M2SFE / 后端 11 类输出顺序一致）
const modulationTypes = [
  '8PSK', 'AM-DSB', 'AM-SSB', 'BPSK', 'CPFSK', 'GFSK',
  'PAM4', 'QAM16', 'QAM64', 'QPSK', 'WBFM'
]

const EXPECTED_PROB_LEN = modulationTypes.length

/** 从后端字段解析长度为 11 的概率数组；失败返回 null（不使用前端模拟） */
const extractBackendProbArray = (raw) => {
  if (raw == null) return null
  let probs = raw
  if (typeof probs === 'string') {
    try {
      probs = JSON.parse(probs)
    } catch {
      return null
    }
  }
  if (!Array.isArray(probs) || probs.length === 0) return null

  if (probs[0] && typeof probs[0] === 'object' && Array.isArray(probs[0].prob)) {
    probs = probs[0].prob
  } else if (typeof probs === 'object' && !Array.isArray(probs) && Array.isArray(probs.prob)) {
    probs = probs.prob
  }

  if (!Array.isArray(probs)) return null
  const nums = probs.map(p => Number(p)).filter(n => !Number.isNaN(n))
  if (nums.length !== EXPECTED_PROB_LEN) return null
  return nums
}

const probData = computed(() => {
  const arr = extractBackendProbArray(props.result?.probs)
  if (!arr) return []
  return modulationTypes.map((type, idx) => ({
    type,
    prob: Math.max(0, Math.min(1, arr[idx])),
    idx
  }))
})

const hasBackendProbs = computed(() => probData.value.length === EXPECTED_PROB_LEN)

const displayDetails = computed(() => {
  const d = props.result?.details && typeof props.result.details === 'object'
    ? { ...props.result.details }
    : {}
  if (!d.algorithm) d.algorithm = 'M2SFE'
  return d
})

// 排序后的概率（降序）
const sortedProbs = computed(() => {
  return [...probData.value].sort((a, b) => b.prob - a.prob)
})

// 指标卡片（依赖后端概率向量）
const metrics = computed(() => {
  if (!hasBackendProbs.value) return []
  return [
    {
      icon: 'Star',
      label: '最大置信度',
      value: (Math.max(...probData.value.map(p => p.prob)) * 100).toFixed(2) + '%',
      color: '#8FA3B5',
      bgColor: 'rgba(143, 163, 181, 0.15)'
    },
    {
      icon: 'TrendCharts',
      label: '概率熵',
      value: calculateEntropy(),
      color: '#9CAF94',
      bgColor: 'rgba(156, 175, 148, 0.15)'
    },
    {
      icon: 'Warning',
      label: '次高概率',
      value: sortedProbs.value[1] ? (sortedProbs.value[1].prob * 100).toFixed(2) + '%' : '0%',
      color: '#D4C4A8',
      bgColor: 'rgba(212, 196, 168, 0.15)'
    },
    {
      icon: 'Check',
      label: '确定性',
      value: calculateCertainty(),
      color: '#C4A7A7',
      bgColor: 'rgba(196, 167, 167, 0.15)'
    }
  ]
})

const calculateEntropy = () => {
  const probs = probData.value.map(p => p.prob)
  const entropy = -probs.reduce((sum, p) => {
    if (p > 0) return sum + p * Math.log2(p)
    return sum
  }, 0)
  return entropy.toFixed(2) + ' bits'
}

const calculateCertainty = () => {
  const max = Math.max(...probData.value.map(p => p.prob))
  return (max * 100).toFixed(1) + '%'
}

const getModulationClass = (type) => {
  const classes = {
    PAM4: 'pam4',
    QPSK: 'qpsk',
    '8PSK': 'psk8',
    '16QAM': 'qam16',
    '64QAM': 'qam64',
    'AM-DSB': 'am-dsb',
    'AM-SSB': 'am-ssb',
    FM: 'fm',
    WBFM: 'wbfm',
    BPSK: 'bpsk',
    GFSK: 'gfsk',
    CPFSK: 'cpfsk'
  }
  return classes[type] || 'default'
}

const getConfidenceColor = (conf) => {
  if (conf >= 0.9) return 'linear-gradient(135deg, #9CAF94 0%, #8FA3B5 100%)'
  if (conf >= 0.7) return 'linear-gradient(135deg, #D4C4A8 0%, #C4A7A7 100%)'
  return 'linear-gradient(135deg, #C4A7A7 0%, #B8A99A 100%)'
}

const getBarColor = (rank, prob) => {
  if (rank === 0) return 'linear-gradient(90deg, #9CAF94 0%, #8FA3B5 100%)'
  if (rank === 1) return 'linear-gradient(90deg, #D4C4A8 0%, #C4A7A7 100%)'
  if (rank === 2) return 'linear-gradient(90deg, #A69CAF 0%, #B8A99A 100%)'
  return 'rgba(143, 163, 181, 0.3)'
}

const formatDateTime = (str) => {
  if (!str) return '--'
  return new Date(str).toLocaleString()
}

const formatKey = (key) => {
  const map = {
    algorithm: '识别算法',
    version: '模型版本',
    threshold: '置信阈值',
    frameIndex: '帧序号',
    totalFrames: '总帧数'
  }
  return map[key] || key
}

const initChart = () => {
  if (!probChartRef.value) return

  probChart = echarts.init(probChartRef.value, 'light-finance')
  updateChart()
}

const updateChart = () => {
  if (!probChart) return

  const data = sortedProbs.value.slice(0, 6)
  if (data.length === 0) {
    probChart.clear()
    return
  }

  const option = {
    backgroundColor: 'transparent',
    grid: { left: '3%', right: '4%', bottom: '3%', top: '10%', containLabel: true },
    xAxis: {
      type: 'value',
      max: 100,
      axisLabel: { formatter: '{value}%', color: '#8B8680' },
      splitLine: { lineStyle: { color: 'rgba(0,0,0,0.03)' } }
    },
    yAxis: {
      type: 'category',
      data: data.map(d => d.type),
      axisLabel: { color: '#4A4A4A', fontWeight: 600 },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [{
      type: 'bar',
      data: data.map(d => ({
        value: Number((d.prob * 100).toFixed(2)),
        itemStyle: {
          color: d.type === props.result.modulationType ? '#8FA3B5' : '#E5E2DE',
          borderRadius: [0, 4, 4, 0]
        }
      })),
      barWidth: 20,
      label: {
        show: true,
        position: 'right',
        formatter: '{c}%',
        color: '#8B8680',
        fontSize: 11
      }
    }]
  }

  probChart.setOption(option)
}

watch(() => props.result, () => {
  nextTick(() => {
    if (!probChartRef.value) return
    if (!probChart) initChart()
    else updateChart()
  })
}, { deep: true })

watch(hasBackendProbs, (ok) => {
  nextTick(() => {
    if (ok && !probChart && probChartRef.value) initChart()
    else if (ok && probChart) updateChart()
    else if (!ok && probChart) {
      probChart.clear()
    }
  })
})

onMounted(() => {
  nextTick(() => {
    if (hasBackendProbs.value) initChart()
  })
  window.addEventListener('resize', () => probChart?.resize())
})

onUnmounted(() => {
  probChart?.dispose()
})
</script>

<style scoped>
.result-detail {
  padding: 8px;
}

.detail-header {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 32px;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.prediction-badge {
  text-align: center;
  padding: 24px 32px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.8);
}

.badge-label {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 12px;
}

.badge-value {
  font-size: 42px;
  font-weight: 800;
  margin-bottom: 12px;
  font-family: var(--font-sans);
}

.confidence-tag {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 20px;
  color: white;
  font-size: 13px;
  font-weight: 600;
}

.file-meta {
  display: flex;
  flex-direction: column;
  gap: 16px;
  justify-content: center;
}

.meta-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 10px;
}

.meta-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.meta-value {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

/* 概率分布区 */
.prob-section {
  margin-bottom: 24px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 20px;
}

.prob-chart {
  height: 200px;
  margin-bottom: 24px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 12px;
}

.prob-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 300px;
  overflow-y: auto;
  padding-right: 8px;
}

.prob-item {
  display: grid;
  grid-template-columns: 32px 100px 1fr 70px;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 10px;
  transition: all 0.3s;
  border: 1px solid transparent;
}

.prob-item:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: translateX(4px);
}

.prob-item.top1 {
  background: linear-gradient(135deg, rgba(156, 175, 148, 0.15) 0%, rgba(143, 163, 181, 0.15) 100%);
  border-color: rgba(143, 163, 181, 0.3);
}

.prob-item.top2 {
  background: rgba(212, 196, 168, 0.15);
  border-color: rgba(212, 196, 168, 0.3);
}

.prob-item.predicted {
  box-shadow: 0 0 0 2px rgba(143, 163, 181, 0.4);
}

.prob-rank {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 50%;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-secondary);
}

.prob-item.top1 .prob-rank {
  background: linear-gradient(135deg, #9CAF94 0%, #8FA3B5 100%);
  color: white;
}

.prob-item.top2 .prob-rank {
  background: linear-gradient(135deg, #D4C4A8 0%, #C4A7A7 100%);
  color: white;
}

.prob-type {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
}

.type-tag {
  font-size: 13px;
  padding: 2px 8px;
  border-radius: 4px;
  background: rgba(143, 163, 181, 0.15);
  color: var(--morandi-blue);
}

.check-icon {
  color: var(--morandi-green);
  font-size: 16px;
}

.prob-bar-container {
  height: 8px;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 4px;
  overflow: hidden;
}

.prob-bar {
  height: 100%;
  border-radius: 4px;
  transition: width 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.prob-value {
  font-size: 13px;
  font-weight: 700;
  color: var(--text-primary);
  text-align: right;
  font-family: var(--font-sans);
}

/* 指标网格 */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.metric-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.6);
}

.metric-icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.metric-content {
  flex: 1;
}

.metric-value {
  font-size: 20px;
  font-weight: 700;
  margin-bottom: 2px;
  font-family: var(--font-sans);
}

.metric-label {
  font-size: 12px;
  color: var(--text-secondary);
}

/* 算法信息 */
.algo-info {
  padding: 20px;
  background: rgba(255, 255, 255, 0.4);
  border-radius: 12px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid rgba(0, 0, 0, 0.03);
}

.info-key {
  font-size: 13px;
  color: var(--text-secondary);
}

.info-val {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
}

@media (max-width: 768px) {
  .detail-header {
    grid-template-columns: 1fr;
  }
  .metrics-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .prob-item {
    grid-template-columns: 28px 80px 1fr 60px;
    gap: 8px;
  }
}
</style>
