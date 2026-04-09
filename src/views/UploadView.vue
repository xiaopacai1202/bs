<!-- src\views\UploadView.vue -->
<template>
  <div class="upload-view">
    <div class="view-header">
      <h2>信号上传与识别</h2>
      <p>上传IQ数据文件进行自动调制识别</p>
    </div>

    <el-row :gutter="20">
      <el-col :span="16">
        <div class="upload-section">
          <SignalUpload
            @upload-success="handleUploadSuccess"
            @process-start="handleProcessStart"
            @process-complete="handleProcessComplete"
          />
        </div>

        <div class="processing-section" v-if="processing">
          <el-card>
            <template #header>
              <div class="processing-header">
                <h3>信号处理中...</h3>
                <el-progress
                  :percentage="processingProgress"
                  :status="processingStatus"
                />
              </div>
            </template>

            <div class="processing-details">
              <el-descriptions :column="2" border>
                <el-descriptions-item label="当前步骤">{{ currentStep }}</el-descriptions-item>
                <el-descriptions-item label="预计剩余时间">{{ estimatedTime }}</el-descriptions-item>
                <el-descriptions-item label="处理状态">{{ processingStatusText }}</el-descriptions-item>
                <el-descriptions-item label="开始时间">
                  {{ formatDateTime(processingStartTime) }}
                </el-descriptions-item>
              </el-descriptions>
            </div>
          </el-card>
        </div>
      </el-col>

    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
// import { Document } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useSignalStore } from '../store'
import SignalUpload from '../components/SignalUpload.vue'

const signalStore = useSignalStore()
// const emit = defineEmits(['upload-success', 'process-start', 'process-complete'])
const processing = ref(false)
const processingProgress = ref(0)
const processingStatus = ref('')
const currentStep = ref('')
const estimatedTime = ref('')
const processingStatusText = ref('')
const processingStartTime = ref(null)
const activeSignalId = ref(null)

// const recentSignals = computed(() => {
//   return signalStore.uploadedSignals.slice(0, 10)
// })

const handleUploadSuccess = (signal) => {
  activeSignalId.value = signal.id
  ElMessage.success(`文件"${signal.filename}"上传成功`)
}

const handleProcessStart = (file) => {
  processing.value = true
  processingStartTime.value = new Date()
  currentStep.value = '正在处理...'
  processingStatusText.value = '进行中'
  // 不再模拟进度，等待真实的 process-complete 事件
}
// 添加 handleProcessComplete
const handleProcessComplete = (result) => {
  processingProgress.value = 100
  processingStatus.value = 'success'
  processingStatusText.value = '完成'
  currentStep.value = '识别完成'

  setTimeout(() => {
    processing.value = false
    processingProgress.value = 0
  }, 2000)
}
// const selectSignal = (signal) => {
//   activeSignalId.value = signal.id
//   signalStore.currentSignal = signal
//   ElMessage.info(`已选择文件: ${signal.filename}`)
// }

// const getStatusType = (status) => {
//   const types = {
//     uploaded: 'info',
//     processing: 'warning',
//     completed: 'success',
//     failed: 'danger'
//   }
//   return types[status] || 'info'
// }

const formatDateTime = (dateString) => {
  if (!dateString) return ''
  return new Date(dateString).toLocaleString()
}

// const formatRelativeTime = (dateString) => {
//   if (!dateString) return ''

//   const date = new Date(dateString)
//   const now = new Date()
//   const diffMs = now - date
//   const diffMins = Math.floor(diffMs / 60000)
//   const diffHours = Math.floor(diffMs / 3600000)
//   const diffDays = Math.floor(diffMs / 86400000)

//   if (diffMins < 1) {
//     return '刚刚'
//   } else if (diffMins < 60) {
//     return `${diffMins}分钟前`
//   } else if (diffHours < 24) {
//     return `${diffHours}小时前`
//   } else if (diffDays < 7) {
//     return `${diffDays}天前`
//   } else {
//     return date.toLocaleDateString()
//   }
// }

onMounted(() => {
  // 加载最近上传记录
  if (signalStore.uploadedSignals.length > 0) {
    activeSignalId.value = signalStore.uploadedSignals[0].id
    signalStore.currentSignal = signalStore.uploadedSignals[0]
  }
})
</script>

<style scoped>
.upload-view {
  padding: 20px;
  background: transparent !important;
  margin: 0 auto;
  position: relative;
  z-index: 10;
}

.view-header {
  margin-bottom: 30px;
}

.view-header h2 {
  margin: 0;
  color: var(--el-text-color-primary);
}

.view-header p {
  margin: 10px 0 0 0;
  color: var(--el-text-color-secondary);
}

.upload-section {
  margin-bottom: 20px;
}

.processing-section {
  margin-top: 20px;
}

.processing-header {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.processing-header h3 {
  margin: 0;
  color: var(--el-text-color-primary);
}

.processing-details {
  margin-top: 20px;
}

.recent-uploads {
  height: 100%;
}

.upload-list {
  max-height: 600px;
  overflow-y: auto;
}

.upload-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 15px;
  margin-bottom: 8px;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}

.upload-item:hover {
  background-color: var(--el-fill-color-light);
  border-color: var(--el-color-primary-light-7);
}

.upload-item.active {
  background-color: var(--el-color-primary-light-9);
  border-color: var(--el-color-primary);
}

.file-info {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.file-info .filename {
  font-size: 14px;
  color: var(--el-text-color-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 150px;
}

.upload-time {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-right: 10px;
}

.empty-list {
  text-align: center;
  padding: 40px 0;
}

.el-row {
  margin-bottom: 20px;
}

.el-col {
  margin-bottom: 20px;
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
