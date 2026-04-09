<!-- src\views\OverviewView.vue -->
<template>
  <div class="overview-view">
    <!-- 标题区 -->
    <div class="view-header fly-from-top">
      <div>
        <h1 class="page-title">系统概览</h1>
        <p class="page-subtitle">实时监控信号处理状态与系统性能</p>
      </div>
      <div class="header-actions">
        <button class="btn-secondary" @click="refreshData">
          <el-icon><Refresh /></el-icon>
          <span>刷新数据</span>
        </button>
        <button class="btn-primary" @click="showBatchDialog">
          <el-icon><Plus /></el-icon>
          <span>批量处理</span>
        </button>
      </div>
    </div>

    <!-- 统计卡片 - 毛玻璃效果 -->
    <div class="stats-grid">
      <div
        v-for="(stat, index) in statsData"
        :key="index"
        class="glass-card stat-card"
        :class="[`fly-in-item delay-${index + 1}`]"
      >
        <div class="stat-icon-wrap" :style="{ backgroundColor: stat.bgColor, color: stat.iconColor }">
          <el-icon :size="24">
            <component :is="stat.icon" />
          </el-icon>
        </div>
        <div class="stat-content">
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
          <div v-if="stat.trend" class="stat-trend" :class="stat.trend > 0 ? 'up' : 'down'">
            <el-icon :size="12">
              <ArrowUp v-if="stat.trend > 0" />
              <ArrowDown v-else />
            </el-icon>
            <span>{{ Math.abs(stat.trend) }}%</span>
            <span class="trend-label">vs 上周</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 功能卡片 -->
    <div class="feature-grid">
      <div
        v-for="(feature, index) in features"
        :key="index"
        class="glass-card feature-card"
        :class="index < 2 ? 'fly-from-left' : 'fly-from-right'"
        :style="{ animationDelay: `${0.2 + index * 0.1}s` }"
        @click="$router.push(feature.path)"
      >
        <div class="feature-icon" :style="{ background: feature.gradient, color: 'white' }">
          <el-icon :size="28"><component :is="feature.icon" /></el-icon>
        </div>
        <h3>{{ feature.title }}</h3>
        <p>{{ feature.desc }}</p>
        <span class="feature-tag">{{ feature.tag }}</span>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="charts-grid">
      <div class="glass-card chart-card fly-from-left delay-3">
        <div class="chart-header">
          <h3>调制类型分布</h3>
          <button class="icon-btn" @click="refreshData">
            <el-icon><Refresh /></el-icon>
          </button>
        </div>
        <div ref="chartContainer" class="chart-content"></div>
        <div v-if="modulationDistribution.length === 0" class="chart-empty">
          <span class="empty-text">暂无识别数据</span>
        </div>
      </div>

      <div class="glass-card chart-card fly-from-right delay-3">
        <div class="chart-header">
          <h3>最近识别结果</h3>
          <router-link to="/dashboard/results" class="view-all">查看全部 →</router-link>
        </div>
        <div class="result-list">
          <div v-if="recentResults.length === 0" class="empty-list">
            <el-empty description="暂无识别记录" :image-size="60" />
          </div>
          <div
            v-for="(item, i) in recentResults"
            :key="item.id || i"
            class="result-item"
            @click="viewResultDetail(item)"
          >
            <div class="file-icon" :style="{ color: getModulationColor(item.modulationType) }">▥</div>
            <div class="file-info">
              <div class="filename">{{ item.filename || '未命名文件' }}</div>
              <div class="file-type">{{ item.modulationType || 'Unknown' }}</div>
            </div>
            <div class="confidence">
              <div class="confidence-bar">
                <div
                  class="confidence-fill"
                  :style="{
                    width: (item.confidence || 0) * 100 + '%',
                    background: getConfidenceColor(item.confidence)
                  }"
                ></div>
              </div>
              <span class="conf-text" :style="{ color: getConfidenceColor(item.confidence) }">
                {{ ((item.confidence || 0) * 100).toFixed(1) }}%
              </span>
            </div>
            <div class="time">{{ formatRelativeTime(item.processTime) }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { Refresh, Plus, ArrowUp, ArrowDown } from '@element-plus/icons-vue'
import * as echarts from 'echarts'

import { api } from '../api' // 确保路径和文件名正确

const router = useRouter()
const chartContainer = ref(null)
let chartInstance = null

const processingResults = ref([])
const uploadedSignals = ref([])

// 计算统计数据（基于真实数据）
const statsData = computed(() => [
  {
    icon: 'Upload',
    value: uploadedSignals.value.length.toString(),
    label: '总上传文件',
    trend: 12,
    bgColor: 'rgba(212, 196, 168, 0.3)',
    iconColor: '#D4C4A8'
  },
  {
    icon: 'DocumentChecked',
    value: processingResults.value.length.toString(),
    label: '已处理信号',
    trend: 8,
    bgColor: 'rgba(156, 175, 148, 0.3)',
    iconColor: '#9CAF94'
  },
  {
    icon: 'TrendCharts',
    value: averageConfidence.value + '%',
    label: '平均识别率',
    trend: 2.3,
    bgColor: 'rgba(143, 163, 181, 0.3)',
    iconColor: '#8FA3B5'
  },
  {
    icon: 'Timer',
    value: '2.3s',
    label: '平均处理时间',
    trend: -5,
    bgColor: 'rgba(184, 169, 154, 0.3)',
    iconColor: '#B8A99A'
  }
])

// 计算平均置信度
const averageConfidence = computed(() => {
  if (processingResults.value.length === 0) return 0
  const sum = processingResults.value.reduce((acc, result) => acc + (result.confidence || 0), 0)
  return Math.round((sum / processingResults.value.length) * 100 * 10) / 10
})

// 计算调制类型分布（基于真实数据）
const modulationDistribution = computed(() => {
  const distribution = {}
  processingResults.value.forEach(result => {
    const type = result.modulationType || 'Unknown'
    distribution[type] = (distribution[type] || 0) + 1
  })

  // 转换为数组并排序
  return Object.entries(distribution)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
})

// 获取最近5条识别结果
const recentResults = computed(() => {
  return processingResults.value.slice(0, 5)
})

const features = [
  { icon: 'Upload', title: '信号上传', desc: '支持 CSV, JSON, BIN 等多种格式的高速上传', tag: '支持 11 种调制格式', path: '/dashboard/upload', gradient: 'linear-gradient(135deg, #D4C4A8 0%, #C4A7A7 100%)' },
  { icon: 'DataAnalysis', title: '实时分析', desc: '时域、频域、星座图多维度可视化分析', tag: 'Web Worker 加速', path: '/dashboard/visualization', gradient: 'linear-gradient(135deg, #8FA3B5 0%, #A69CAF 100%)' },
  { icon: 'DocumentChecked', title: '识别结果', desc: '查看历史识别记录与置信度分析报告', tag: '导出 CSV / JSON', path: '/dashboard/results', gradient: 'linear-gradient(135deg, #A69CAF 0%, #C4A7A7 100%)' },
  { icon: 'Clock', title: '历史记录', desc: '完整的信号处理历史与批量管理功能', tag: '智能检索', path: '/dashboard/history', gradient: 'linear-gradient(135deg, #9CAF94 0%, #8FA3B5 100%)' }
]

// 获取调制类型颜色
const getModulationColor = (type) => {
  const colors = {
    PAM4: '#8FA3B5',
    QPSK: '#9CAF94',
    '8PSK': '#A69CAF',
    '16QAM': '#D4C4A8',
    '64QAM': '#C4A7A7',
    BPSK: '#8FA3B5',
    GFSK: '#9CAF94',
    QAM16: '#D4C4A8',
    'AM-DSB': '#B8A99A',
    'AM-SSB': '#B8A99A',
    WBFM: '#B8A99A'
  }
  return colors[type] || '#8FA3B5'
}

// 获取置信度颜色
const getConfidenceColor = (confidence) => {
  if (confidence >= 0.9) return '#9CAF94'
  if (confidence >= 0.7) return '#D4C4A8'
  if (confidence >= 0.5) return '#C4A7A7'
  return '#B8A99A'
}

// 格式化相对时间
const formatRelativeTime = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return '刚刚'
  if (diffMins < 60) return `${diffMins}分钟前`
  if (diffHours < 24) return `${diffHours}小时前`
  if (diffDays < 7) return `${diffDays}天前`
  return date.toLocaleDateString()
}

// 初始化/更新图表
const initChart = () => {
  if (!chartContainer.value) return

  if (chartInstance) {
    chartInstance.dispose()
  }

  chartInstance = echarts.init(chartContainer.value)
  updateChart()

  window.addEventListener('resize', () => chartInstance?.resize())
}

const updateChart = () => {
  if (!chartInstance) return

  const data = modulationDistribution.value
  if (data.length === 0) {
    chartInstance.clear()
    return
  }

  // 莫兰迪配色
  const morandiColors = ['#8FA3B5', '#9CAF94', '#C4A7A7', '#D4C4A8', '#A69CAF', '#B8A99A']

  chartInstance.setOption({
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} ({d}%)',
      confine: true
    },
    legend: {
      orient: 'vertical',
      right: '5%',
      top: 'center',
      textStyle: { color: '#666' }
    },
    series: [{
      type: 'pie',
      radius: ['45%', '75%'],
      center: ['40%', '50%'],
      data: data.map((item, index) => ({
        value: item.value,
        name: item.name,
        itemStyle: { color: morandiColors[index % morandiColors.length] }
      })),
      label: { show: false },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.1)'
        }
      }
    }]
  })
}

// 查看结果详情
const viewResultDetail = (item) => {
  router.push({
    path: '/dashboard/results',
    query: { highlight: item.id }
  })
}

// 刷新数据
const refreshData = async () => {
  // 并行获取两个数据源
  const [signalsRes, resultsRes] = await Promise.all([
    api.signal.getAllSignals(),
    api.signal.getAllResults()
  ])

  if (signalsRes.code === 200) {
    uploadedSignals.value = signalsRes.data
  }
  if (resultsRes.code === 200) {
    processingResults.value = resultsRes.data
  }

  // 更新图表
  nextTick(() => updateChart())
}

// 监听数据变化，自动更新图表
watch(() => processingResults.value, () => {
  nextTick(() => updateChart())
}, { deep: true })

onMounted(() => {
  refreshData()
  initChart()
})
</script>

<style scoped>
/* ... 保持原有样式不变 ... */

.chart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #999;
  font-size: 14px;
}

.empty-list {
  padding: 40px 0;
}

.result-item {
  cursor: pointer;
  transition: all 0.3s;
}

.result-item:hover {
  background: rgba(143, 163, 181, 0.05);
  transform: translateX(4px);
}
</style>

<style scoped>
.overview-view {
  padding: 40px 0;
  max-width: 1400px;
  margin: 0 auto;
  background-color: transparent;
  /* 确保有足够的高度容纳所有内容，防止重叠 */
  min-height: calc(100vh - 80px);
}

/* 标题区 - 增大与卡片的间距 */
.view-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px; /* 从 32px 增大 */
  padding: 0 4px;
}

.page-title {
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
  letter-spacing: -0.02em;
}

.page-subtitle {
  color: var(--text-secondary);
  font-size: 15px;
}

.header-actions {
  display: flex;
  gap: 12px;
}

/* 按钮样式 */
.btn-primary {
  padding: 12px 24px;
  background: var(--morandi-blue);
  color: white;
  border: none;
  border-radius: var(--radius-sm);
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 12px rgba(143, 163, 181, 0.3);
  transition: all 0.3s;
}

.btn-primary:hover {
  background: #7A8F9F;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(143, 163, 181, 0.4);
}

.btn-secondary {
  padding: 12px 24px;
  background: rgba(255, 255, 255, 0.6);
  border: 1px solid rgba(255, 255, 255, 0.8);
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.3s;
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.9);
  color: var(--text-primary);
  border-color: var(--morandi-blue);
}

/* 统计网格 - 增大间距 */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px; /* 从 24px 增大 */
  margin-bottom: 40px; /* 从 32px 增大 */
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 32px; /* 增大内边距 */
  min-height: 160px; /* 固定高度，防止内容多少导致高度不一 */
}

.stat-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 4px;
  font-family: var(--font-sans);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 8px;
}

.stat-trend {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 8px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.5);
  width: fit-content;
}

.stat-trend.up { color: var(--morandi-green); }
.stat-trend.down { color: var(--morandi-pink); }
.trend-label {
  color: var(--text-muted);
  font-weight: 400;
  margin-left: 4px;
}

/* 功能网格 - 增大间距 */
.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px; /* 从 24px 增大 */
  margin-bottom: 40px; /* 从 32px 增大 */
}

.feature-card {
  padding: 32px; /* 增大内边距 */
  cursor: pointer;
  display: flex;
  flex-direction: column;
  min-height: 240px; /* 固定最小高度 */
  /* 防止 fly 动画导致布局重叠 */
  position: relative;
}

.feature-card:hover {
  transform: translateY(-6px);
}

.feature-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s;
}

.feature-card:hover .feature-icon {
  transform: scale(1.1) rotate(5deg);
}

.feature-card h3 {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 12px; /* 增大间距 */
}

.feature-card p {
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
  margin-bottom: 20px; /* 增大间距 */
  flex: 1;
}

.feature-tag {
  display: inline-block;
  padding: 8px 16px; /* 增大内边距 */
  background: rgba(143, 163, 181, 0.15);
  color: var(--morandi-blue);
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  width: fit-content;
}

/* 图表区域 - 关键修复：防止重叠 */
.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 32px; /* 统一间距 */
  /* 关键：确保网格行高自动适应，不重叠 */
  grid-auto-rows: minmax(420px, auto);
  align-items: start; /* 顶部对齐，避免拉伸导致重叠 */
  margin-top: 8px;
}

.chart-card {
  padding: 32px; /* 增大内边距 */
  min-height: 420px; /* 固定最小高度，防止 ECharts 导致高度塌陷 */
  display: flex;
  flex-direction: column;
  /* 关键：确保卡片在 grid 中占满高度但不溢出 */
  height: 100%;
  box-sizing: border-box;
  position: relative; /* 防止 fly 动画脱离文档流 */
  overflow: hidden; /* 防止内容溢出导致重叠 */
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.chart-header h3 {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
}

.icon-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(143, 163, 181, 0.1);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s;
}

.icon-btn:hover {
  background: var(--morandi-blue);
  color: white;
}

.view-all {
  color: var(--morandi-blue);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
}

/* 图表内容区 - 关键修复 */
.chart-content {
  flex: 1;
  position: relative;
  min-height: 320px; /* 确保 ECharts 有足够高度 */
  max-height: 350px; /* 限制最大高度，防止溢出 */
}

/* 结果列表 */
.result-list {
  display: flex;
  flex-direction: column;
  gap: 16px; /* 增大列表项间距 */
  max-height: 340px; /* 限制最大高度 */
  overflow-y: auto;
  padding-right: 8px;
}

/* 自定义滚动条 */
.result-list::-webkit-scrollbar {
  width: 6px;
}
.result-list::-webkit-scrollbar-thumb {
  background: rgba(143, 163, 181, 0.3);
  border-radius: 3px;
}

.result-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px; /* 增大内边距 */
  background: rgba(255, 255, 255, 0.4);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  transition: all 0.3s;
  min-width: 0; /* 防止 flex 子项撑开 */
}

.result-item:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: translateX(4px);
}

.file-icon {
  width: 44px; /* 稍大 */
  height: 44px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  border: 1px solid rgba(255, 255, 255, 0.6);
  flex-shrink: 0;
}

.file-info {
  flex: 1;
  min-width: 0; /* 允许收缩 */
}

.filename {
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.file-type {
  font-size: 13px;
  color: var(--text-secondary);
}

.confidence {
  width: 140px;
  flex-shrink: 0;
}

.confidence-bar {
  height: 6px;
  background: rgba(0, 0, 0, 0.05);
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 4px;
}

.confidence-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s;
}

.conf-text {
  font-size: 13px;
  font-weight: 600;
  display: block;
  text-align: right;
}

.time {
  font-size: 12px;
  color: var(--text-muted);
  width: 60px;
  text-align: right;
  flex-shrink: 0;
}

/* 修复 fly 动画 - 确保不会重叠 */
.fly-from-left,
.fly-from-right {
  animation-fill-mode: both !important;
  position: relative !important;
}

/* 响应式 */
@media (max-width: 1200px) {
  .stats-grid,
  .feature-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 24px; /* 平板适当减小 */
  }
  .charts-grid {
    grid-template-columns: 1fr;
    gap: 24px;
  }
  .chart-card {
    min-height: 380px;
  }
}

@media (max-width: 768px) {
  .stats-grid,
  .feature-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
  .view-header {
    flex-direction: column;
    gap: 20px;
    align-items: flex-start;
  }
  .glass-card {
    padding: 24px; /* 手机减小内边距 */
  }
  .stat-card,
  .feature-card {
    min-height: auto;
  }
}
.chart-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 200px;
  color: #999;
  font-size: 14px;
}

.empty-list {
  padding: 40px 0;
}

.result-item {
  cursor: pointer;
  transition: all 0.3s;
}

.result-item:hover {
  background: rgba(143, 163, 181, 0.05);
  transform: translateX(4px);
}
</style>
