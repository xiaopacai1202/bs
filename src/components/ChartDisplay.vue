<!-- src\components\ChartDisplay.vue -->
<template>
  <div class="chart-display">
    <div class="chart-header">
      <h3>{{ title }}</h3>
      <div class="chart-actions">
        <el-tooltip content="刷新图表" placement="top">
          <el-button circle size="small" @click="refreshChart">
            <el-icon><Refresh /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="导出图片" placement="top">
          <el-button circle size="small" @click="exportChart">
            <el-icon><Download /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="全屏查看" placement="top">
          <el-button circle size="small" @click="toggleFullscreen">
            <el-icon><FullScreen /></el-icon>
          </el-button>
        </el-tooltip>
        <el-tooltip content="重置视图" placement="top">
          <el-button circle size="small" @click="resetChart">
            <el-icon><RefreshRight /></el-icon>
          </el-button>
        </el-tooltip>
      </div>
    </div>

    <div ref="chartContainer" class="chart-container" :style="containerStyle">
      <div v-if="loading" class="chart-loading">
        <el-icon class="loading-icon"><Loading /></el-icon>
        <p>图表加载中...</p>
      </div>
      <div v-else-if="error" class="chart-error">
        <el-icon class="error-icon"><Warning /></el-icon>
        <p>{{ error }}</p>
        <el-button size="small" @click="refreshChart">重试</el-button>
      </div>
      <div v-else-if="!hasData" class="chart-empty">
        <el-icon class="empty-icon"><PieChart /></el-icon>
        <p>暂无数据</p>
      </div>
    </div>

    <div class="chart-footer">
      <div class="chart-info">
        <span v-if="dataInfo">数据量: {{ dataInfo.points }} 点</span>
        <span v-if="dataInfo && dataInfo.range">范围: {{ dataInfo.range }}</span>
        <span v-if="updateTime">更新时间: {{ updateTime }}</span>
      </div>
      <div class="chart-legend" v-if="showLegend && legendData.length > 0">
        <div
          v-for="item in legendData"
          :key="item.name"
          class="legend-item"
          @click="toggleLegend(item.name)"
        >
          <span
            class="legend-color"
            :style="{ backgroundColor: item.color }"
          ></span>
          <span class="legend-name">{{ item.name }}</span>
          <span class="legend-value" v-if="item.value">{{ item.value }}</span>
        </div>
      </div>
    </div>

    <!-- 图表配置面板 -->
    <el-drawer
      v-model="configVisible"
      title="图表配置"
      size="300px"
    >
      <div class="chart-config">
        <el-form label-position="top">
          <el-form-item label="图表类型">
            <el-select v-model="chartType" @change="updateChartConfig">
              <el-option label="折线图" value="line" />
              <el-option label="柱状图" value="bar" />
              <el-option label="散点图" value="scatter" />
              <el-option label="饼图" value="pie" />
              <el-option label="雷达图" value="radar" />
            </el-select>
          </el-form-item>

          <el-form-item label="颜色主题">
            <el-color-picker
              v-model="themeColor"
              show-alpha
              @change="updateChartConfig"
            />
          </el-form-item>

          <el-form-item label="显示网格">
            <el-switch v-model="showGrid" @change="updateChartConfig" />
          </el-form-item>

          <el-form-item label="显示数据点">
            <el-switch v-model="showSymbol" @change="updateChartConfig" />
          </el-form-item>

          <el-form-item label="平滑曲线">
            <el-switch v-model="smooth" @change="updateChartConfig" />
          </el-form-item>

          <el-form-item label="Y轴范围">
            <el-input-number
              v-model="yAxisMin"
              placeholder="最小值"
              size="small"
              @change="updateChartConfig"
            />
            <el-input-number
              v-model="yAxisMax"
              placeholder="最大值"
              size="small"
              @change="updateChartConfig"
            />
          </el-form-item>

          <el-form-item label="动画效果">
            <el-slider
              v-model="animationDuration"
              :min="0"
              :max="2000"
              :step="100"
              show-input
              @change="updateChartConfig"
            />
          </el-form-item>
        </el-form>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch, defineEmits, defineProps, computed, defineExpose } from 'vue'
import * as echarts from 'echarts'
import {
  Refresh,
  Download,
  FullScreen,
  RefreshRight,
  Loading,
  Warning,
  PieChart
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  // 图表标题
  title: {
    type: String,
    default: '图表'
  },
  // 图表数据
  chartData: {
    type: Array,
    default: () => []
  },
  // 图表配置
  options: {
    type: Object,
    default: () => ({})
  },
  // 图表类型
  type: {
    type: String,
    default: 'line'
  },
  // 是否显示图例
  showLegend: {
    type: Boolean,
    default: true
  },
  // 图表高度
  height: {
    type: [String, Number],
    default: '400px'
  },
  // 是否自动适应容器大小
  autoResize: {
    type: Boolean,
    default: true
  },
  // 主题
  theme: {
    type: [String, Object],
    default: 'default'
  }
})

const emit = defineEmits(['chart-ready', 'chart-click', 'data-zoom', 'legend-select'])

// 响应式数据
const chartContainer = ref(null)
const chartInstance = ref(null)
const loading = ref(false)
const error = ref('')
const hasData = ref(false)
const updateTime = ref('')
const dataInfo = ref(null)
const legendData = ref([])
const isFullscreen = ref(false)
const configVisible = ref(false)

// 图表配置状态
const chartType = ref(props.type)
const themeColor = ref('#5470c6')
const showGrid = ref(true)
const showSymbol = ref(false)
const smooth = ref(false)
const yAxisMin = ref(null)
const yAxisMax = ref(null)
const animationDuration = ref(500)

// 计算容器样式
const containerStyle = computed(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height
}))

// 初始化图表
const initChart = () => {
  if (!chartContainer.value) return

  if (chartInstance.value) {
    chartInstance.value.dispose()
  }

  chartInstance.value = echarts.init(chartContainer.value, props.theme)

  // 绑定事件
  chartInstance.value.on('click', (params) => {
    emit('chart-click', params)
  })

  chartInstance.value.on('datazoom', (params) => {
    emit('data-zoom', params)
  })

  chartInstance.value.on('legendselectchanged', (params) => {
    emit('legend-select', params)
    updateLegendData()
  })

  // 触发就绪事件
  emit('chart-ready', chartInstance.value)
}

// 渲染图表
const renderChart = () => {
  if (!chartInstance.value) {
    initChart()
  }

  if (!chartInstance.value) return

  const { chartData, options } = props

  // 检查数据
  hasData.value = Array.isArray(chartData) && chartData.length > 0

  if (!hasData.value) {
    // 显示空状态
    chartInstance.value.setOption({
      title: {
        text: '暂无数据',
        left: 'center',
        top: 'center',
        textStyle: {
          color: '#999',
          fontSize: 16
        }
      }
    })
    return
  }

  try {
    loading.value = true

    // 计算数据信息
    calculateDataInfo(chartData)

    // 构建图表配置
    const chartOptions = buildChartOptions(chartData)

    // 合并自定义选项
    const finalOptions = deepMerge(chartOptions, options)

    // 设置图表选项
    chartInstance.value.setOption(finalOptions, true)

    // 更新图例数据
    updateLegendData()

    // 更新时间
    updateTime.value = new Date().toLocaleTimeString()

    error.value = ''
  } catch (err) {
    console.error('图表渲染错误:', err)
    error.value = '图表渲染失败: ' + err.message
  } finally {
    loading.value = false
  }
}

// 构建图表选项
const buildChartOptions = (data) => {
  const series = []

  // 根据数据类型构建系列
  if (Array.isArray(data[0]) && data[0].length >= 2) {
    // 二维数组数据
    if (chartType.value === 'line' || chartType.value === 'bar') {
      series.push({
        name: '数据',
        type: chartType.value,
        data: data,
        smooth: smooth.value,
        showSymbol: showSymbol.value,
        itemStyle: {
          color: themeColor.value
        },
        animationDuration: animationDuration.value,
        animationEasing: 'cubicOut'
      })
    } else if (chartType.value === 'scatter') {
      series.push({
        name: '数据',
        type: 'scatter',
        data: data,
        symbolSize: 8,
        itemStyle: {
          color: themeColor.value
        },
        animationDuration: animationDuration.value
      })
    }
  } else if (Array.isArray(data[0]) && data[0].length === 2 && chartType.value === 'pie') {
    // 饼图数据
    series.push({
      name: '数据',
      type: 'pie',
      data: data.map(item => ({ name: item[0], value: item[1] })),
      radius: ['40%', '70%'],
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      },
      animationDuration: animationDuration.value
    })
  }

  // 基础选项
  const options = {
    title: {
      text: props.title,
      left: 'center',
      textStyle: {
        fontSize: 16,
        fontWeight: 'normal'
      }
    },
    tooltip: {
      trigger: 'axis',
      formatter: function (params) {
        if (chartType.value === 'pie') {
          return `${params[0].name}: ${params[0].value} (${params[0].percent}%)`
        }
        return `${params[0].axisValue}: ${params[0].value}`
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '15%',
      top: '15%',
      containLabel: true,
      show: showGrid.value
    },
    xAxis: {
      type: 'category',
      boundaryGap: chartType.value !== 'line',
      axisLine: {
        lineStyle: {
          color: '#ccc'
        }
      },
      splitLine: {
        lineStyle: {
          color: '#f0f0f0'
        }
      }
    },
    yAxis: {
      type: 'value',
      min: yAxisMin.value,
      max: yAxisMax.value,
      axisLine: {
        lineStyle: {
          color: '#ccc'
        }
      },
      splitLine: {
        lineStyle: {
          color: '#f0f0f0'
        }
      }
    },
    series: series,
    legend: {
      show: props.showLegend,
      type: 'scroll',
      bottom: 10,
      data: series.map(s => s.name)
    },
    animationDuration: animationDuration.value
  }

  return options
}

// 计算数据信息
const calculateDataInfo = (data) => {
  if (!Array.isArray(data) || data.length === 0) {
    dataInfo.value = null
    return
  }

  const points = data.length
  let min = Infinity
  let max = -Infinity

  data.forEach(item => {
    const value = Array.isArray(item) ? item[1] : item
    if (typeof value === 'number') {
      min = Math.min(min, value)
      max = Math.max(max, value)
    }
  })

  dataInfo.value = {
    points,
    range: isFinite(min) && isFinite(max) ? `${min.toFixed(2)} ~ ${max.toFixed(2)}` : 'N/A'
  }
}

// 更新图例数据
const updateLegendData = () => {
  if (!chartInstance.value) return

  const option = chartInstance.value.getOption()
  if (!option.legend || !option.legend[0] || !option.legend[0].data) return

  const legendItems = option.legend[0].data
  const seriesData = option.series

  legendData.value = legendItems.map(name => {
    const series = seriesData.find(s => s.name === name)
    return {
      name,
      color: series ? series.itemStyle?.color || themeColor.value : themeColor.value,
      value: series?.data ? (Array.isArray(series.data) ? series.data.length : 'N/A') : 'N/A'
    }
  })
}

// 切换图例显示
const toggleLegend = (name) => {
  if (!chartInstance.value) return

  chartInstance.value.dispatchAction({
    type: 'legendToggleSelect',
    name: name
  })
}

// 刷新图表
const refreshChart = () => {
  renderChart()
  ElMessage.success('图表已刷新')
}

// 导出图表
const exportChart = () => {
  if (!chartInstance.value) {
    ElMessage.warning('图表未初始化')
    return
  }

  const dataUrl = chartInstance.value.getDataURL({
    type: 'png',
    pixelRatio: 2,
    backgroundColor: '#fff'
  })

  const link = document.createElement('a')
  link.href = dataUrl
  link.download = `${props.title}_${new Date().toISOString().split('T')[0]}.png`
  link.click()

  ElMessage.success('图表导出成功')
}

// 切换全屏
const toggleFullscreen = () => {
  if (!chartContainer.value) return

  if (!isFullscreen.value) {
    chartContainer.value.requestFullscreen?.()
  } else {
    document.exitFullscreen?.()
  }

  isFullscreen.value = !isFullscreen.value
}

// 重置图表
const resetChart = () => {
  if (!chartInstance.value) return

  chartInstance.value.dispatchAction({
    type: 'restore'
  })

  ElMessage.success('视图已重置')
}

// 更新图表配置
const updateChartConfig = () => {
  renderChart()
}
// 暴露方法给父组件调用
defineExpose({
  refreshChart,
  resetChart,
  exportChart,
  chartInstance
})
// 深度合并对象
const deepMerge = (target, source) => {
  const result = { ...target }

  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key] || {}, source[key])
    } else {
      result[key] = source[key]
    }
  }

  return result
}

// 监听数据变化
watch(() => props.chartData, () => {
  renderChart()
}, { deep: true })

watch(() => props.type, (newType) => {
  chartType.value = newType
  renderChart()
})

watch(() => props.height, () => {
  nextTick(() => {
    if (chartInstance.value) {
      chartInstance.value.resize()
    }
  })
})

// 生命周期
onMounted(() => {
  initChart()
  renderChart()

  // 监听窗口大小变化
  if (props.autoResize) {
    window.addEventListener('resize', handleResize)
  }

  // 监听全屏变化
  document.addEventListener('fullscreenchange', handleFullscreenChange)
})

onUnmounted(() => {
  if (chartInstance.value) {
    chartInstance.value.dispose()
  }

  window.removeEventListener('resize', handleResize)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
})

// 处理窗口大小变化
const handleResize = () => {
  if (chartInstance.value) {
    chartInstance.value.resize()
  }
}

// 处理全屏变化
const handleFullscreenChange = () => {
  isFullscreen.value = !!document.fullscreenElement
  if (chartInstance.value) {
    setTimeout(() => chartInstance.value.resize(), 100)
  }
}
</script>

<style scoped>
.chart-display {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--el-bg-color-page);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
}

.chart-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}

.chart-actions {
  display: flex;
  gap: 8px;
}

.chart-container {
  flex: 1;
  position: relative;
  min-height: 200px;
}

.chart-loading,
.chart-error,
.chart-empty {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  background: var(--el-bg-color-page);
}

.loading-icon,
.error-icon,
.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
  color: var(--el-color-primary);
}

.error-icon {
  color: var(--el-color-error);
}

.empty-icon {
  color: var(--el-color-info);
}

.chart-error p,
.chart-empty p {
  margin: 8px 0 16px;
  color: var(--el-text-color-secondary);
  text-align: center;
}

.chart-footer {
  padding: 12px 20px;
  border-top: 1px solid var(--el-border-color);
  background: var(--el-bg-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.chart-info {
  display: flex;
  gap: 16px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
  transition: background-color 0.3s;
}

.legend-item:hover {
  background-color: var(--el-fill-color-light);
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.legend-name {
  color: var(--el-text-color-primary);
}

.legend-value {
  color: var(--el-text-color-secondary);
  font-weight: bold;
}

.chart-config {
  padding: 20px;
}

:deep(.el-form-item) {
  margin-bottom: 20px;
}

:deep(.el-input-number) {
  width: 100%;
  margin-top: 8px;
}

:deep(.el-input-number + .el-input-number) {
  margin-top: 8px;
}

@media (max-width: 768px) {
  .chart-display {
    margin: 10px 0;
  }

  .chart-header {
    padding: 12px;
  }

  .chart-container {
    height: 300px !important;
  }
}

@media (max-width: 480px) {
  .chart-container {
    height: 250px !important;
  }

  .chart-footer {
    flex-direction: column;
    gap: 10px;
  }
}
</style>
