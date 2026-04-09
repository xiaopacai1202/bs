<!-- src\views\HistoryView.vue -->
<template>
  <div class="history-view">
    <div class="view-header fly-from-top">
      <div>
        <h1 class="page-title">历史记录</h1>
        <p class="page-subtitle">查看所有信号处理历史</p>
      </div>
    </div>

    <div class="glass-card history-card fly-in-item delay-1">
      <div class="card-header">
        <h3>上传历史</h3>
        <div class="header-actions">
          <button class="btn-secondary" @click="refreshHistory" :disabled="loading">
            <el-icon><Refresh /></el-icon>
            <span>刷新</span>
          </button>
          <button class="btn-secondary" @click="exportHistory" v-if="historyList.length > 0">
            <el-icon><Download /></el-icon>
            <span>导出</span>
          </button>
        </div>
      </div>

      <div class="filter-bar">
        <el-input
          v-model="searchQuery"
          placeholder="搜索文件名"
          clearable
          @keyup.enter="handleSearch"
          style="width: 300px"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-select v-model="statusFilter" placeholder="筛选状态" clearable style="width: 150px">
          <el-option label="全部" value="" />
          <el-option label="已上传" value="uploaded" />
          <el-option label="处理中" value="processing" />
          <el-option label="已完成" value="completed" />
        </el-select>
      </div>

      <el-table
        :data="filteredHistory"
        style="width: 100%"
        v-loading="loading"
        stripe
        class="morandi-table"
      >
        <el-table-column type="index" width="50" />
        <el-table-column prop="filename" label="文件名" show-overflow-tooltip min-width="200" />
        <el-table-column prop="uploadTime" label="上传时间" width="180">
          <template #default="scope">
            {{ formatDateTime(scope.row.uploadTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <span class="status-tag" :class="scope.row.status">
              {{ getStatusText(scope.row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="识别结果" width="150">
          <template #default="scope">
            <el-button
              v-if="scope.row.status === 'completed'"
              link
              type="primary"
              @click="goToResults(scope.row)"
            >
              查看结果
            </el-button>
            <span v-else class="text-muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <button class="icon-btn-small" @click="viewSignal(scope.row)" title="查看可视化">
              <el-icon><View /></el-icon>
            </button>
            <button class="icon-btn-small danger" @click="deleteSignal(scope.row)" title="删除">
              <el-icon><Delete /></el-icon>
            </button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrap">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Refresh, Download, Search, View, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox, ElLoading } from 'element-plus'
import { useSignalStore } from '../store'
import { signalApi } from '../api/signal.js'
import { parseIQFile } from '../utils/signalProcessor.js'

const router = useRouter()
const signalStore = useSignalStore()

const searchQuery = ref('')
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const historyList = ref([])
const total = computed(() => historyList.value.length)

const filteredHistory = computed(() => {
  let filtered = [...historyList.value]

  if (searchQuery.value) {
    const search = searchQuery.value.toLowerCase()
    filtered = filtered.filter(item => item.filename?.toLowerCase().includes(search))
  }

  if (statusFilter.value) {
    filtered = filtered.filter(item => item.status === statusFilter.value)
  }

  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filtered.slice(start, end)
})

const getStatusText = (status) => {
  const texts = { uploaded: '已上传', processing: '处理中', completed: '已完成', failed: '失败' }
  return texts[status] || status
}

const formatDateTime = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleString()
}

const refreshHistory = async () => {
  loading.value = true
  try {
    const res = await signalApi.getAllSignals() // 直接调 API
    if (res.code === 200) {
      historyList.value = res.data.map(s => ({
        id: s.id,
        filename: s.filename,
        uploadTime: s.upload_time || s.uploadTime,
        status: s.status,
        stats: typeof s.stats === 'string' ? JSON.parse(s.stats) : s.stats
      }))
    }
  } catch (error) {
    ElMessage.error('获取历史记录失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
}

// 【关键修复】查看信号 - 重新下载并解析（不依赖 localStorage 大数组）
const viewSignal = async (signal) => {
  const loadingInstance = ElLoading.service({
    text: '正在加载信号数据...',
    background: 'rgba(255,255,255,0.8)'
  })

  try {
    // 【关键】这里必须能成功下载文件
    const response = await signalApi.downloadSignal(signal.id)

    // 构造 File 对象
    const blob = new Blob([response], {
      type: signal.filename.endsWith('.json')
        ? 'application/json'
        : signal.filename.endsWith('.bin') ? 'application/octet-stream' : 'text/plain'
    })
    const file = new File([blob], signal.filename, { type: blob.type })

    // 重新解析（确保 parseIQFile 正常工作）
    const result = await parseIQFile(file)

    // 重建完整信号对象
    const fullSignal = {
      ...signal,
      data: {
        frames: result.frames,
        normalizedFrames: result.normalizedFrames,
        rawData: result.rawData
      }
    }

    signalStore.setCurrentSignal(fullSignal)
    router.push('/dashboard/visualization')
  } catch (error) {
    console.error('加载失败:', error)
    ElMessage.error('加载信号失败，文件可能已删除')
  } finally {
    loadingInstance.close()
  }
}

const goToResults = (signal) => {
  router.push({
    path: '/dashboard/results',
    query: {
      signalId: signal.id,
      filename: signal.filename
    }
  })
}

// HistoryView.vue - deleteSignal
const deleteSignal = async (signal) => {
  try {
    await ElMessageBox.confirm(`确定删除 "${signal.filename}"？`)

    const res = await signalApi.deleteSignal(signal.id) // 调后端 API
    if (res.code === 200) {
      // 后端删除成功后，前端列表移除该项
      historyList.value = historyList.value.filter(s => s.id !== signal.id)
      ElMessage.success('删除成功')
    }
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败: ' + error.message)
    }
  }
}

const exportHistory = () => {
  const data = historyList.value.map(item => ({
    文件名: item.filename,
    上传时间: formatDateTime(item.upload_time),
    状态: getStatusText(item.status),
    采样点数: item.stats?.sampleCount || 0
  }))

  const csvContent = [
    Object.keys(data[0]).join(','),
    ...data.map(row => Object.values(row).join(','))
  ].join('\n')

  const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `上传历史_${new Date().toISOString().split('T')[0]}.csv`
  link.click()

  ElMessage.success('导出成功')
}

const handleSizeChange = (val) => {
  pageSize.value = val
  currentPage.value = 1
}

const handleCurrentChange = (val) => {
  currentPage.value = val
}

onMounted(() => {
  refreshHistory()
})
</script>

<style scoped>
.history-view {
  max-width: 1400px;
  margin: 0 auto;
  background-color: transparent;
}

.history-card {
  padding: 32px;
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

.status-tag {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 600;
}

.status-tag.uploaded { background: rgba(143, 163, 181, 0.15); color: #8FA3B5; }
.status-tag.processing { background: rgba(212, 196, 168, 0.15); color: #D4C4A8; }
.status-tag.completed { background: rgba(156, 175, 148, 0.15); color: #9CAF94; }
.status-tag.failed { background: rgba(196, 167, 167, 0.15); color: #C4A7A7; }

.text-muted {
  color: var(--text-muted);
  font-size: 13px;
}

.filter-bar {
  margin-bottom: 24px;
  display: flex;
  gap: 16px;
}

:deep(.el-input__wrapper),
:deep(.el-select .el-input__wrapper) {
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow: none;
  border-radius: 12px;
}

.icon-btn-small {
  width: 32px;
  height: 32px;
  border: none;
  background: rgba(143, 163, 181, 0.1);
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--morandi-blue);
  cursor: pointer;
  transition: all 0.3s;
  margin-right: 8px;
}

.icon-btn-small:hover {
  background: var(--morandi-blue);
  color: white;
  transform: scale(1.1);
}

.icon-btn-small.danger {
  background: rgba(196, 167, 167, 0.1);
  color: var(--morandi-pink);
}

.icon-btn-small.danger:hover {
  background: var(--morandi-pink);
  color: white;
}

.pagination-wrap {
  margin-top: 24px;
  display: flex;
  justify-content: flex-end;
}
</style>
