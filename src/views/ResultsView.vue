<!-- src\views\ResultsView.vue -->
<template>
  <div class="results-view">
    <div class="view-header fly-from-top">
      <div class="header-content">
        <div class="title-badge">
          <span style="font-size: 24px;">◎</span>
        </div>
        <div>
          <h1 class="page-title">调制识别结果</h1>
          <p class="page-subtitle">查看历史识别记录和详细结果</p>
        </div>
      </div>
    </div>

    <div class="glass-card results-card fly-in-item delay-1">
      <div class="card-header">
        <h3>识别结果列表</h3>
        <div class="header-actions">
          <button class="btn-secondary" @click="refreshResults" :disabled="loading">
            <el-icon><Refresh /></el-icon>
            <span>刷新</span>
          </button>
          <button class="btn-secondary" @click="exportAllResults" v-if="results.length > 0">
            <el-icon><Download /></el-icon>
            <span>导出全部</span>
          </button>
        </div>
      </div>

      <div v-if="activeSignalId" class="filter-tip">
        <span>当前只显示信号：{{ activeFilename || activeSignalId }}</span>
        <button class="btn-secondary" @click="clearFilter">清除筛选</button>
      </div>

      <!-- 统计卡片 -->
      <div class="stats-row">
        <div class="glass-card stat-card fly-in-item delay-2">
          <div class="stat-icon" style="color: var(--morandi-blue);">▥</div>
          <div class="stat-value">{{ totalResults }}</div>
          <div class="stat-label">总识别次数</div>
        </div>
        <div class="glass-card stat-card fly-in-item delay-2">
          <div class="stat-icon" style="color: var(--morandi-green);">◎</div>
          <div class="stat-value" style="color: var(--morandi-green);">{{ averageConfidence }}%</div>
          <div class="stat-label">平均置信度</div>
        </div>
      </div>

      <!-- 表格 -->
      <el-table
        :data="displayResults"
        style="width: 100%"
        v-loading="loading"
        stripe
        class="morandi-table"
      >
        <el-table-column type="index" width="50" />
        <el-table-column prop="filename" label="文件名" min-width="180" show-overflow-tooltip />
        <el-table-column prop="modulationType" label="调制类型" width="120">
          <template #default="scope">
            <span class="mod-tag">{{ scope.row.modulationType }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="confidence" label="置信度" width="140">
          <template #default="scope">
            <div class="confidence-display">
              <span class="conf-text">{{ ((scope.row.confidence || 0) * 100).toFixed(1) }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="processTime" label="识别时间" width="180">
          <template #default="scope">
            {{ formatDateTime(scope.row.processTime) }}
          </template>
        </el-table-column>
        <!-- 【关键】添加操作列 -->
      <el-table-column label="操作" width="120" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            :icon="View"
            @click="viewDetail(scope.row)"
          >
            详情
          </el-button>
        </template>
      </el-table-column>
      </el-table>

      <el-dialog
      v-model="detailVisible"
      title="识别结果详情"
      width="700px"
      destroy-on-close
    >
      <ResultDetail v-if="selectedResult" :result="selectedResult" />
    </el-dialog>
      <!-- 空状态提示 -->
      <div v-if="!loading && results.length === 0" class="empty-state">
        <el-empty description="暂无识别记录">
          <el-button type="primary" @click="refreshResults">立即刷新</el-button>
        </el-empty>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Refresh, Download, View } from '@element-plus/icons-vue' // 添加 View 图标
import { ElMessage } from 'element-plus'
import { api } from '../api'
import ResultDetail from '@/components/ResultDetail.vue' // 【关键】导入详情组件

const loading = ref(false)
const route = useRoute()
const router = useRouter()
const detailVisible = ref(false) // 详情弹窗显示状态
const selectedResult = ref(null) // 当前选中的结果

// 【关键修复】使用 ref 而不是错误的 ([])
const results = ref([])
const activeSignalId = computed(() => route.query.signalId || '')
const activeFilename = computed(() => route.query.filename || '')
const displayResults = computed(() => {
  if (!activeSignalId.value) return results.value
  return results.value.filter(r => r.signalId === activeSignalId.value)
})

const totalResults = computed(() => displayResults.value?.length || 0)
const averageConfidence = computed(() => {
  if (!displayResults.value || displayResults.value.length === 0) return 0
  const sum = displayResults.value.reduce((acc, r) => acc + (r.confidence || 0), 0)
  return Math.round((sum / displayResults.value.length) * 100 * 100) / 100
})

const formatDateTime = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleString()
}

// 查看详情
const viewDetail = (row) => {
  selectedResult.value = row
  detailVisible.value = true
}

const refreshResults = async () => {
  loading.value = true
  try {
    const res = await api.signal.getAllResults()
    if (res.code === 200) {
      results.value = (res.data || []).map(r => ({
        ...r,
        probs: typeof r.probs === 'string' ? JSON.parse(r.probs) : r.probs,
        details: typeof r.details === 'string' ? JSON.parse(r.details) : r.details
      }))
      console.log('获取到的结果:', results.value) // 调试用
    }
  } catch (error) {
    console.error('获取识别结果失败:', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

const exportAllResults = () => {
  if (!displayResults.value || displayResults.value.length === 0) {
    ElMessage.warning('没有可导出的数据')
    return
  }
  // CSV 导出逻辑...
  ElMessage.success('导出成功')
}

const clearFilter = () => {
  router.push({ path: '/dashboard/results' })
}

onMounted(() => {
  refreshResults()
})
</script>

<style scoped>
.results-view {
  max-width: 1400px;
  margin: 0 auto;
}

.results-card {
  padding: 24px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 20px;
}

.card-header h3 {
  margin: 0;
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.btn-secondary {
  height: 36px;
  padding: 0 14px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border-radius: 10px;
  border: 1px solid rgba(143, 163, 181, 0.35);
  background: rgba(255, 255, 255, 0.8);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-secondary:hover:not(:disabled) {
  border-color: var(--morandi-blue);
  color: var(--morandi-blue);
  background: rgba(143, 163, 181, 0.08);
}

.btn-secondary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
  margin-bottom: 24px;
}

.stat-card {
  padding: 24px;
  text-align: center;
}

.stat-value {
  font-size: 32px;
  font-weight: 700;
  color: var(--morandi-blue);
}

.empty-state {
  padding: 60px 0;
}

.mod-tag {
  display: inline-block;
  padding: 4px 12px;
  background: rgba(143, 163, 181, 0.15);
  color: var(--morandi-blue);
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}
</style>
