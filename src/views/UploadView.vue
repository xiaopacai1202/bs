<!-- src\views\UploadView.vue -->
<template>
  <div class="upload-view">
    <div class="view-header">
      <h2>信号上传与识别</h2>
      <p>上传IQ数据文件进行自动调制识别</p>
    </div>

    <div class="upload-main">
      <div class="upload-section">
        <SignalUpload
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
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import SignalUpload from '../components/SignalUpload.vue'

const processing = ref(false)
const processingProgress = ref(0)
const processingStatus = ref('')
const currentStep = ref('')
const estimatedTime = ref('')
const processingStatusText = ref('')
const processingStartTime = ref(null)

const handleProcessStart = () => {
  processing.value = true
  processingStartTime.value = new Date()
  currentStep.value = '正在处理...'
  processingStatusText.value = '进行中'
}

const handleProcessComplete = () => {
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
</script>

<style scoped>
.upload-view {
  padding: 20px;
  background: transparent !important;
  margin: 0 auto;
  position: relative;
  z-index: 10;
}

.upload-main {
  max-width: 980px;
  margin: 0 auto;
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
</style>
