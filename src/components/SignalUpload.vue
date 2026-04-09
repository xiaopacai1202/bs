<!-- src\components\SignalUpload.vue -->
<template>
  <div class="signal-upload">
    <div class="glass-card upload-area" :class="{ 'drag-over': isDragOver }">
      <el-upload
        class="upload-demo"
        drag
        :action="uploadUrl"
        :auto-upload="false"
        :headers="uploadHeaders"
        :on-success="handleUploadSuccess"
        :on-error="handleUploadError"
        :on-progress="handleUploadProgress"
        :before-upload="beforeUpload"
        :on-change="handleFileChange"
        :file-list="fileList"
        :show-file-list="true"
        :multiple="true"
        accept=".json,.bin,.txt,.csv"
        @dragenter="isDragOver = true"
        @dragleave="isDragOver = false"
        ref="uploadRef"
      >
        <div class="upload-content">
          <div class="upload-icon-wrap" :style="{ background: 'rgba(143, 163, 181, 0.15)' }">
            <el-icon class="upload-icon" :size="48" color="#8FA3B5"><upload-filled /></el-icon>
          </div>
          <div class="el-upload__text">
            将多个信号文件拖到此处，或<em>点击上传</em>
          </div>
          <div class="upload-hint">
            支持批量上传，多个文件将自动拼接并一起识别<br>
            支持 JSON、BIN、TXT、CSV 格式，单个文件最大 100MB
          </div>
        </div>
      </el-upload>
    </div>

    <div v-if="fileList.length > 0" class="glass-card file-list-card fly-in-item">
      <h4 class="section-title">待处理文件 ({{ fileList.length }}个)</h4>
      <div class="file-items">
        <div v-for="(file) in fileList" :key="file.uid" class="file-item">
          <div class="file-info">
            <el-icon :size="20" color="#8FA3B5"><Document /></el-icon>
            <div class="file-details">
              <span class="filename">{{ file.name }}</span>
              <span class="filesize">{{ formatFileSize(file.size) }}</span>
            </div>
          </div>
          <div class="file-status">
            <el-icon v-if="parsedFiles[file.name]" class="success-icon" color="#67C23A"><CircleCheck /></el-icon>
            <el-icon v-else-if="parsing" class="spin" color="#8FA3B5"><Loading /></el-icon>
            <span v-else class="waiting">等待解析</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="uploading" class="glass-card upload-progress-card fly-in-item">
      <div class="progress-header">
        <span>上传进度</span>
        <span class="progress-percent">{{ uploadPercentage }}%</span>
      </div>
      <el-progress
        :percentage="uploadPercentage"
        :status="uploadStatus"
        :stroke-width="8"
        :color="[
          { color: '#8FA3B5', percentage: 20 },
          { color: '#9CAF94', percentage: 40 },
          { color: '#D4C4A8', percentage: 60 },
          { color: '#A69CAF', percentage: 80 },
          { color: '#8FA3B5', percentage: 100 }
        ]"
      />
      <p class="progress-message">{{ uploadMessage }}</p>
    </div>

    <div v-if="totalFrames > 0" class="glass-card file-info-card fly-in-item delay-1">
      <h4 class="section-title">拼接后文件信息</h4>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="文件总数">{{ fileList.length }} 个</el-descriptions-item>
        <el-descriptions-item label="总采样点数">{{ totalSampleCount.toLocaleString() }}</el-descriptions-item>
        <el-descriptions-item label="总样本帧数">{{ totalFrames }} 帧 (每帧128点)</el-descriptions-item>
        <el-descriptions-item label="拼接文件名">{{ mergedFileName }}</el-descriptions-item>
      </el-descriptions>
    </div>

    <div v-if="totalFrames > 0" class="glass-card signal-stats-card fly-in-item delay-2">
      <h4 class="section-title">整体数据统计</h4>
      <div class="stats-grid-compact">
        <div class="stat-box" v-for="(value, key) in displayStats" :key="key">
          <div class="stat-label-small">{{ statLabels[key] }}</div>
          <div class="stat-value-small">{{ value }}</div>
        </div>
      </div>
    </div>

    <div class="upload-actions">
      <button
        class="btn-primary"
        :disabled="totalFrames === 0 || uploading || processing"
        @click="handleProcess"
      >
        <el-icon v-if="processing" class="spin"><Loading /></el-icon>
        <span>{{ processing ? '批量识别中...' : `开始识别 (${totalFrames}帧)` }}</span>
      </button>
      <button class="btn-secondary" @click="handleClear">清除全部</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, defineEmits } from 'vue'
import { UploadFilled, Loading, Document, CircleCheck } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useSignalStore, useUserStore } from '../store'
import { useRouter } from 'vue-router'
import { api } from '../api'
import { parseIQFile } from '../utils/signalProcessor'

const signalStore = useSignalStore()
const userStore = useUserStore()
const router = useRouter()
const emit = defineEmits(['upload-success', 'process-start', 'process-complete'])

const uploading = ref(false)
const uploadPercentage = ref(0)
const uploadStatus = ref('')
const uploadMessage = ref('')
const processing = ref(false)
const parsing = ref(false)
const isDragOver = ref(false)
const fileList = ref([])
const parsedFiles = ref({})
const uploadRef = ref(null)

const uploadUrl = '/api/signal/upload'
const uploadHeaders = computed(() => ({
  Authorization: `Bearer ${userStore.token}`
}))

const statLabels = {
  sampleCount: '总采样点',
  frameCount: '总样本帧数',
  iMean: 'I路均值',
  qMean: 'Q路均值',
  iStd: 'I路标准差',
  qStd: 'Q路标准差',
  amplitudeMean: '幅度均值',
  peakAmplitude: '峰值幅度'
}

const totalFrames = computed(() => {
  return Object.values(parsedFiles.value).reduce((sum, data) => sum + (data.frameCount || 0), 0)
})

const totalSampleCount = computed(() => {
  return Object.values(parsedFiles.value).reduce((sum, data) => sum + (data.sampleCount || 0), 0)
})

const mergedFileName = computed(() => {
  if (fileList.value.length === 0) return ''
  if (fileList.value.length === 1) return fileList.value[0].name
  return `${fileList.value[0].name} 等${fileList.value.length}个文件`
})

const displayStats = computed(() => {
  const allData = Object.values(parsedFiles.value)
  if (allData.length === 0) return {}

  const totalSamples = allData.reduce((s, d) => s + d.sampleCount, 0)
  const avgIMean = allData.reduce((s, d) => s + d.stats.iMean * d.sampleCount, 0) / totalSamples
  const avgQMean = allData.reduce((s, d) => s + d.stats.qMean * d.sampleCount, 0) / totalSamples

  return {
    sampleCount: totalSamples.toLocaleString(),
    frameCount: totalFrames.value,
    iMean: avgIMean.toFixed(4),
    qMean: avgQMean.toFixed(4),
    iStd: '-',
    qStd: '-',
    amplitudeMean: '-',
    peakAmplitude: '-'
  }
})

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const beforeUpload = (file) => {
  const validExtensions = ['.json', '.bin', '.txt', '.csv']
  const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()

  if (!validExtensions.includes(fileExtension)) {
    ElMessage.error(`文件 ${file.name} 格式不支持！仅支持 JSON, BIN, TXT, CSV`)
    return false
  }

  const maxSize = 100 * 1024 * 1024
  if (file.size > maxSize) {
    ElMessage.error(`文件 ${file.name} 大小不能超过100MB！`)
    return false
  }

  return true
}

const handleFileChange = async (file, files) => {
  fileList.value = files

  if (file.status === 'ready' && !parsedFiles.value[file.name]) {
    parsing.value = true
    try {
      const result = await parseIQFile(file.raw)
      parsedFiles.value[file.name] = result
      ElMessage.success(`文件 ${file.name} 解析完成: ${result.frameCount} 帧`)
    } catch (error) {
      console.error(`解析 ${file.name} 失败:`, error)
      ElMessage.error(`文件 ${file.name} 解析失败: ${error.message}`)
      fileList.value = fileList.value.filter(f => f.uid !== file.uid)
    } finally {
      parsing.value = false
    }
  }
}

const handleUploadSuccess = async (response, file) => {
  // 多文件模式下，实际解析在 handleFileChange 中完成
}

const handleUploadError = (error) => {
  uploading.value = false
  uploadStatus.value = 'exception'
  ElMessage.error(`上传失败: ${error.message || '网络错误'}`)
}

const handleUploadProgress = (event) => {
  uploadPercentage.value = Math.round(event.percent)
}

const handleProcess = async () => {
  console.log('=== handleProcess 被调用 ===', new Date().toISOString())
  console.log('processing 状态:', processing.value)
  console.log('fileList 长度:', fileList.value.length)
  console.log('fileList 内容:', fileList.value.map(f => ({ name: f.name, uid: f.uid })))

  // 如果正在处理中，直接返回（防止重复执行）
  if (processing.value) {
    console.warn('已有任务在处理中，跳过')
    return
  }
  if (totalFrames.value === 0) {
    ElMessage.warning('请先上传并解析文件')
    return
  }

  if (!userStore.token) {
    ElMessage.error('登录已过期，请重新登录')
    router.push('/login')
    return
  }

  processing.value = true
  emit('process-start', fileList.value)

  try {
    // Step 1: 上传文件到后端
    ElMessage.info('正在上传文件到服务器...')
    const uploadedFiles = []

    for (const file of fileList.value) {
      const formData = new FormData()
      formData.append('file', file.raw)
      formData.append('userId', userStore.username)

      const uploadRes = await api.signal.uploadSignal(formData)
      if (uploadRes?.code === 200 && uploadRes?.data) {
        uploadedFiles.push({
          id: uploadRes.data.signalId,
          filename: uploadRes.data.filename,
          parsedData: parsedFiles.value[file.name]
        })
      } else {
        throw new Error(`文件 ${file.name} 上传失败: ${uploadRes?.message || '未知错误'}`)
      }
    }

    if (uploadedFiles.length === 0) {
      throw new Error('文件上传失败')
    }

    ElMessage.info(`正在识别 ${totalFrames.value} 个样本帧...`)

    // Step 2: 准备识别数据（合并所有帧）
    const allFrames = []
    const allLabels = []
    const frameFilenames = []
    const frameSignalIds = []

    uploadedFiles.forEach((file) => {
      file.parsedData.normalizedFrames.forEach((frame, frameIdx) => {
        const iChannel = frame.map(p => p.i)
        const qChannel = frame.map(p => p.q)
        allFrames.push([iChannel, qChannel])
        allLabels.push(file.parsedData.labels[frameIdx] || ['Unknown', 0])
        frameFilenames.push(file.filename)
        frameSignalIds.push(file.id)
      })
    })

    const primarySignalId = uploadedFiles[0].id
    const signalIds = uploadedFiles.map(file => file.id)

    // Step 3: 调用识别
    const res = await api.signal.recognizeModulation({
      signalId: primarySignalId,
      signalIds,
      X: allFrames,
      labels: allLabels,
      frameFilenames,
      frameSignalIds
    })

    // Step 4: 处理结果
    let results = []
    if (Array.isArray(res.labels) && Array.isArray(res.probs)) {
      results = res.labels.map((label, idx) => ({
        id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        signalId: frameSignalIds[idx] || primarySignalId,
        modulationType: label,
        confidence: Math.max(...(res.probs[idx] || [])),
        probs: res.probs[idx] || [],
        frameIndex: idx,
        filename: frameFilenames[idx] || uploadedFiles[0].filename,
        processTime: new Date().toISOString()
      }))
    } else {
      throw new Error('识别结果格式异常')
    }

    const mergedFrames = uploadedFiles.flatMap(f => f.parsedData.normalizedFrames || [])
    const mergedSignal = {
      id: primarySignalId,
      filename: uploadedFiles[0].filename,
      uploadTime: new Date().toISOString(),
      status: 'completed',
      frameCount: totalFrames.value,

      // 【关键】可视化需要的 IQ 数据
      data: {
        // VisualizationView 依赖 frame 元素结构为 { i, q }
        frames: mergedFrames,
        normalizedFrames: mergedFrames,
        rawData: uploadedFiles.flatMap(f => f.parsedData.rawData)
      },
      stats: {
        sampleCount: totalSampleCount.value,
        iMean: parseFloat(displayStats.value.iMean) || 0,
        qMean: parseFloat(displayStats.value.qMean) || 0
      }
    }

    console.log('设置 currentSignal:', mergedSignal)

    // 同步写入 uploadedSignals + currentSignal，保证可视化页可通过 id 找到该信号
    signalStore.addSignal(mergedSignal)
    // 保存结果到 store
    results.forEach(result => signalStore.addResult(result))

    emit('process-complete', results)
    ElMessage.success(`✅ 识别完成: ${results.length} 个样本已保存`)
    emit('process-complete')
    router.push('/dashboard/visualization')
  } catch (error) {
    console.error('批量识别错误:', error)
    ElMessage.error(`识别失败: ${error.message}`)
  } finally {
    processing.value = false
  }
}

const handleClear = () => {
  fileList.value = []
  parsedFiles.value = {}
  uploading.value = false
  uploadPercentage.value = 0
  uploadMessage.value = ''
  processing.value = false
  if (uploadRef.value) {
    uploadRef.value.clearFiles()
  }
}
</script>

<style scoped>
.signal-upload {
  max-width: 900px;
  margin: 0 auto;
}

.upload-area {
  padding: 48px;
  text-align: center;
  transition: all 0.3s;
  border: 2px dashed transparent;
}

.upload-area.drag-over {
  border-color: var(--morandi-blue);
  background: rgba(143, 163, 181, 0.1);
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.upload-icon-wrap {
  width: 80px;
  height: 80px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 8px;
}

:deep(.el-upload) {
  width: 100%;
}

:deep(.el-upload-dragger) {
  background: transparent;
  border: none;
  width: 100%;
  height: auto;
  padding: 0;
}

:deep(.el-upload-list) {
  display: none;
}

.el-upload__text {
  font-size: 18px;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.el-upload__text em {
  color: var(--morandi-blue);
  font-style: normal;
  font-weight: 600;
  cursor: pointer;
}

.upload-hint {
  font-size: 13px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.file-list-card {
  margin-top: 24px;
  padding: 24px;
}

.file-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.file-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.6);
}

.file-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.file-details {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.filename {
  font-weight: 600;
  color: var(--text-primary);
  font-size: 14px;
}

.filesize {
  font-size: 12px;
  color: var(--text-secondary);
}

.file-status {
  display: flex;
  align-items: center;
}

.success-icon {
  font-size: 20px;
}

.waiting {
  font-size: 12px;
  color: var(--text-muted);
}

.upload-progress-card,
.file-info-card,
.signal-stats-card {
  margin-top: 24px;
  padding: 24px;
}

.section-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.progress-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
  color: var(--text-secondary);
}

.progress-percent {
  font-weight: 600;
  color: var(--morandi-blue);
}

.progress-message {
  margin-top: 12px;
  font-size: 13px;
  color: var(--text-secondary);
}

.stats-grid-compact {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

.stat-box {
  text-align: center;
  padding: 16px;
  background: rgba(255, 255, 255, 0.5);
  border-radius: 12px;
}

.stat-label-small {
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 4px;
}

.stat-value-small {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  font-family: var(--font-sans);
}

.upload-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
  justify-content: center;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .stats-grid-compact {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
