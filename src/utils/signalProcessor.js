// src\utils\signalProcessor.js
export const parseIQFile = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    const fileName = file.name.toLowerCase()

    reader.onload = (event) => {
      try {
        let rawData = []
        let format = ''

        if (fileName.endsWith('.bin')) {
          rawData = parseBinaryData(event.target.result, fileName)
          format = 'binary'
        } else if (fileName.endsWith('.json')) {
          rawData = parseJSONData(event.target.result)
          format = 'json'
        } else if (fileName.endsWith('.txt') || fileName.endsWith('.csv')) {
          rawData = parseTextData(event.target.result)
          format = 'text'
        } else {
          reject(new Error(`不支持的文件格式: ${fileName}，仅支持 JSON, TXT, CSV, BIN`))
          return
        }

        // 详细验证，提供具体错误原因
        const validation = validateIQDataDetailed(rawData)
        if (!validation.valid) {
          throw new Error(`数据格式错误: ${validation.reason}\n前100字符预览: ${validation.preview}`)
        }

        // 数据预处理：分帧（每帧128点）和幅度归一化
        const processedData = preprocessData(rawData)

        // 计算统计信息
        const stats = calculateSignalStats(rawData)

        // 默认labels
        const labels = generateDefaultLabels(processedData.frames.length)

        resolve({
          rawData: rawData,
          frames: processedData.frames,
          normalizedFrames: processedData.normalizedFrames,
          stats: stats,
          sampleCount: rawData.length,
          frameCount: processedData.frames.length,
          labels: labels,
          filename: file.name,
          format: format
        })
      } catch (error) {
        console.error('解析失败详细错误:', error)
        reject(error)
      }
    }

    reader.onerror = () => reject(new Error('文件读取失败，可能是文件损坏或无读取权限'))

    if (fileName.endsWith('.bin')) {
      reader.readAsArrayBuffer(file)
    } else {
      reader.readAsText(file)
    }
  })
}

/**
 * 解析二进制数据 (Float32)
 * 支持多种格式：interleaved IQ (I,Q,I,Q...) 或 separate channels
 */
const parseBinaryData = (buffer, fileName) => {
  try {
    const bytes = buffer.byteLength

    // 尝试 Float32 (4 bytes per sample)
    if (bytes % 4 !== 0) {
      throw new Error(`二进制文件大小 ${bytes} 不是 4 的倍数，无法解析为 Float32`)
    }

    const floatCount = bytes / 4
    const floatArray = new Float32Array(buffer)

    const iqData = []

    // 检测数据排列方式：
    // 方式1: [I1, Q1, I2, Q2, ...] - 交替存储 (最常见)
    if (floatCount >= 2) {
      for (let i = 0; i < floatCount - 1; i += 2) {
        iqData.push({
          i: floatArray[i],
          q: floatArray[i + 1]
        })
      }
    }

    // 如果解析出 0 个样本，尝试其他方式（如 Complex64 格式）
    if (iqData.length === 0) {
      throw new Error('无法从二进制文件中解析出有效的 IQ 数据，请确保是 Float32 格式')
    }

    return iqData
  } catch (e) {
    throw new Error(`二进制解析失败: ${e.message}`)
  }
}

/**
 * 解析JSON数据 - 增强版，支持多种格式
 */
const parseJSONData = (content) => {
  try {
    let data = JSON.parse(content)

    // 处理可能的顶层包装（如 {data: [...], header: {...}}）
    if (data.data && Array.isArray(data.data)) {
      data = data.data
    }

    if (!Array.isArray(data)) {
      throw new Error('JSON 根元素必须是数组')
    }

    if (data.length === 0) {
      throw new Error('JSON 数组为空')
    }

    const first = data[0]

    // 格式1: [{"i": 0.1, "q": 0.2}, ...] - 对象数组
    if (typeof first === 'object' && 'i' in first && 'q' in first) {
      return data.map((item, idx) => {
        if (typeof item.i !== 'number' || typeof item.q !== 'number') {
          throw new Error(`第 ${idx + 1} 个样本不是数字: i=${item.i}, q=${item.q}`)
        }
        return { i: Number(item.i), q: Number(item.q) }
      })
    }

    // 格式2: [[0.1, 0.2], [0.3, 0.4], ...] - 二维数组
    if (Array.isArray(first) && first.length >= 2) {
      return data.map((item, idx) => {
        if (!Array.isArray(item) || item.length < 2) {
          throw new Error(`第 ${idx + 1} 个元素不是有效的 [I,Q] 数组`)
        }
        const i = Number(item[0])
        const q = Number(item[1])
        if (isNaN(i) || isNaN(q)) {
          throw new Error(`第 ${idx + 1} 个样本包含非数字: [${item[0]}, ${item[1]}]`)
        }
        return { i, q }
      })
    }

    // 格式3: [0.1, 0.2, 0.3, 0.4, ...] - 一维数组交替存储
    if (typeof first === 'number' && data.length % 2 === 0) {
      const iqData = []
      for (let i = 0; i < data.length; i += 2) {
        iqData.push({ i: data[i], q: data[i + 1] })
      }
      return iqData
    }

    throw new Error(`不支持的 JSON 格式。前3个元素示例: ${JSON.stringify(data.slice(0, 3))}`)
  } catch (e) {
    if (e instanceof SyntaxError) {
      throw new Error(`JSON 语法错误: ${e.message}`)
    }
    throw e
  }
}

/**
 * 解析文本数据 (TXT/CSV)
 */
const parseTextData = (content) => {
  const lines = content.trim().split(/\r?\n/)
  const iqData = []

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const line = lines[lineIdx].trim()
    if (!line) continue // 跳过空行

    // 支持分隔符：逗号、空格、制表符、分号
    const parts = line.split(/[\s,;]+/).filter(p => p !== '')

    if (parts.length < 2) {
      console.warn(`跳过第 ${lineIdx + 1} 行（数据不足）: "${line}"`)
      continue
    }

    // 修复：避免与循环变量 i 冲突，改为 iVal 和 qVal
    const iVal = parseFloat(parts[0])
    const qVal = parseFloat(parts[1])

    if (isNaN(iVal) || isNaN(qVal)) {
      console.warn(`跳过第 ${lineIdx + 1} 行（非数字）: "${line}"`)
      continue
    }

    iqData.push({ i: iVal, q: qVal })
  }

  if (iqData.length === 0) {
    throw new Error('文本文件中没有找到有效的 IQ 数据行，请确保每行格式为: I Q 或 I,Q')
  }

  return iqData
}

/**
 * 详细验证，返回具体错误原因
 */
const validateIQDataDetailed = (iqData) => {
  // 检查是否为数组
  if (!Array.isArray(iqData)) {
    return {
      valid: false,
      reason: `数据不是数组，实际类型: ${typeof iqData}`,
      preview: String(iqData).substring(0, 100)
    }
  }

  // 检查长度
  if (iqData.length === 0) {
    return {
      valid: false,
      reason: '数据数组为空',
      preview: '[]'
    }
  }

  // 检查第一个元素结构
  const first = iqData[0]

  if (typeof first !== 'object' || first === null) {
    return {
      valid: false,
      reason: `第一个元素不是对象，实际类型: ${typeof first}`,
      preview: String(first).substring(0, 100)
    }
  }

  if (!('i' in first) || !('q' in first)) {
    return {
      valid: false,
      reason: `对象缺少 i/q 属性，实际属性: ${Object.keys(first).join(', ')}`,
      preview: JSON.stringify(first).substring(0, 100)
    }
  }

  if (typeof first.i !== 'number' || typeof first.q !== 'number') {
    return {
      valid: false,
      reason: `i 或 q 不是数字类型，i=${typeof first.i}, q=${typeof first.q}`,
      preview: `i=${first.i}, q=${first.q}`
    }
  }

  // 采样检查（只检查前5个，避免大文件太慢）
  const sampleSize = Math.min(5, iqData.length)
  for (let i = 0; i < sampleSize; i++) {
    const item = iqData[i]
    if (typeof item.i !== 'number' || typeof item.q !== 'number') {
      return {
        valid: false,
        reason: `第 ${i + 1} 个样本包含非数字`,
        preview: `i=${item.i}, q=${item.q}`
      }
    }
  }

  return { valid: true, reason: '', preview: '' }
}

/**
 * 数据预处理：分帧和幅度归一化
 */
const preprocessData = (iqData, frameSize = 128) => {
  const frames = []
  const normalizedFrames = []

  // 分帧
  for (let i = 0; i < iqData.length; i += frameSize) {
    const frame = iqData.slice(i, i + frameSize)
    if (frame.length === frameSize) {
      frames.push(frame)

      // 幅度归一化：每帧独立归一化
      const amplitudes = frame.map(p => Math.sqrt(p.i * p.i + p.q * p.q))
      const maxAmp = Math.max(...amplitudes)

      if (maxAmp > 0) {
        const normalizedFrame = frame.map(p => ({
          i: p.i / maxAmp,
          q: p.q / maxAmp
        }))
        normalizedFrames.push(normalizedFrame)
      } else {
        normalizedFrames.push(frame)
      }
    }
  }

  // 如果没有完整的一帧（数据太少），抛出错误
  if (frames.length === 0) {
    throw new Error(`数据点不足 ${frameSize} 个，无法构成一个完整的样本帧（当前只有 ${iqData.length} 个点）`)
  }

  return { frames, normalizedFrames }
}

/**
 * 生成默认labels
 */
const generateDefaultLabels = (count) => {
  return Array(count).fill(['Unknown', 0])
}

/**
 * 计算信号统计信息
 */
const calculateSignalStats = (iqData) => {
  if (iqData.length === 0) return {}

  const n = iqData.length
  let sumI = 0
  let sumQ = 0
  const amplitudes = []

  for (const point of iqData) {
    sumI += point.i
    sumQ += point.q
    const amp = Math.sqrt(point.i * point.i + point.q * point.q)
    amplitudes.push(amp)
  }

  const meanI = sumI / n
  const meanQ = sumQ / n
  const meanAmp = amplitudes.reduce((a, b) => a + b, 0) / n
  const peakAmp = Math.max(...amplitudes)

  // 计算标准差
  const varianceI = iqData.reduce((sum, p) => sum + Math.pow(p.i - meanI, 2), 0) / n
  const varianceQ = iqData.reduce((sum, p) => sum + Math.pow(p.q - meanQ, 2), 0) / n

  return {
    sampleCount: n,
    frameCount: Math.floor(n / 128),
    iMean: meanI,
    qMean: meanQ,
    iStd: Math.sqrt(varianceI),
    qStd: Math.sqrt(varianceQ),
    amplitudeMean: meanAmp,
    peakAmplitude: peakAmp
  }
}

/**
 * 生成时域图数据（显示所有点或采样）
 */
export const generateTimeDomainData = (iqData, maxPoints = 10000) => {
  if (!iqData || iqData.length === 0) return []

  const step = Math.max(1, Math.floor(iqData.length / maxPoints))
  const timeData = []

  for (let i = 0; i < iqData.length; i += step) {
    const point = iqData[i]
    timeData.push([i, point.i, point.q])
  }

  return timeData
}

/**
 * 生成特定帧的时域数据（128点窗口）
 */
export const generateFrameTimeData = (frame, frameIndex = 0) => {
  if (!frame || frame.length === 0) return []
  // 单帧展示时横轴固定为当前帧内采样点(0~127)，切换到任意帧都占满窗口
  return frame.map((point, idx) => [idx, point.i, point.q])
}

/**
 * 快速傅里叶变换(FFT)实现
 */
const computeFFT = (iqData) => {
  const n = iqData.length

  // 确保长度是2的幂次
  if ((n & (n - 1)) !== 0) {
    throw new Error(`FFT 需要数据长度为 2 的幂次方 (如 128, 256, 512)，当前长度: ${n}`)
  }

  const real = new Float64Array(n)
  const imag = new Float64Array(n)

  for (let i = 0; i < n; i++) {
    real[i] = iqData[i].i
    imag[i] = iqData[i].q
  }

  // 位反转
  const bits = Math.log2(n)
  for (let i = 0; i < n; i++) {
    let j = 0
    for (let k = 0; k < bits; k++) {
      j = (j << 1) | ((i >> k) & 1)
    }
    if (j > i) {
      // 修复：确保分号正确使用，避免逗号操作符和 ASI 问题
      const tempReal = real[i]
      real[i] = real[j]
      real[j] = tempReal

      const tempImag = imag[i]
      imag[i] = imag[j]
      imag[j] = tempImag
    }
  }

  // Cooley-Tukey FFT
  for (let size = 2; size <= n; size *= 2) {
    const halfSize = size / 2
    const tableStep = n / size

    for (let i = 0; i < n; i += size) {
      for (let j = i, k = 0; j < i + halfSize; j++, k += tableStep) {
        const angle = -2 * Math.PI * k / n
        const tPre = real[j + halfSize] * Math.cos(angle) - imag[j + halfSize] * Math.sin(angle)
        const tPim = real[j + halfSize] * Math.sin(angle) + imag[j + halfSize] * Math.cos(angle)

        real[j + halfSize] = real[j] - tPre
        imag[j + halfSize] = imag[j] - tPim
        real[j] += tPre
        imag[j] += tPim
      }
    }
  }

  // 计算幅度谱 (dB)
  const spectrum = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const magnitude = Math.sqrt(real[i] * real[i] + imag[i] * imag[i]) / n
    spectrum[i] = 20 * Math.log10(magnitude + 1e-10)
  }

  return spectrum
}

/**
 * 生成频域图数据（对指定帧做FFT）
 */
export const generateFrequencyData = (frame, sampleRate = 1e6) => {
  if (!frame || frame.length === 0) return []

  // FFT 需要 2 的幂长度：自动截取到不超过输入长度的最大 2^k
  const inputLength = frame.length
  const n = 2 ** Math.floor(Math.log2(inputLength))
  if (n < 2) return []

  // 对时域数据加 Hann 窗，降低频谱泄漏
  const fftInput = frame.slice(0, n).map((p, idx) => {
    const w = 0.5 * (1 - Math.cos((2 * Math.PI * idx) / (n - 1)))
    return {
      i: p.i * w,
      q: p.q * w
    }
  })

  try {
    // 先做时域 FFT，再映射到频域坐标
    const spectrum = computeFFT(fftInput)
    const freqResolution = sampleRate / n

    const freqData = []
    const halfN = Math.floor(n / 2)

    // 频谱中心化：[-Fs/2, Fs/2)
    for (let k = 0; k < n; k++) {
      const shiftedIdx = (k + halfN) % n
      const frequency = ((k - halfN) * freqResolution) / 1000 // kHz
      freqData.push([frequency, spectrum[shiftedIdx]])
    }

    return freqData
  } catch (e) {
    console.error('FFT 计算失败:', e)
    return []
  }
}

/**
 * 生成星座图数据（二维散点）
 */
export const generateConstellationData = (frame, maxPoints = 128) => {
  if (!frame || frame.length === 0) return []

  const step = Math.max(1, Math.floor(frame.length / maxPoints))
  const data = []

  for (let i = 0; i < frame.length; i += step) {
    const point = frame[i]
    data.push([point.i, point.q])
  }

  return data
}

/**
 * 生成幅度直方图数据
 */
export const generateHistogramData = (frame, bins = 30) => {
  if (!frame || frame.length === 0) return []

  const amplitudes = frame.map(p => Math.sqrt(p.i * p.i + p.q * p.q))
  const max = Math.max(...amplitudes)
  const min = Math.min(...amplitudes)
  const binWidth = (max - min) / bins || 1

  const counts = new Array(bins).fill(0)
  amplitudes.forEach(amp => {
    const idx = Math.min(Math.floor((amp - min) / binWidth), bins - 1)
    counts[idx]++
  })

  return counts.map((count, i) => ({
    range: `${(min + i * binWidth).toFixed(3)}-${(min + (i + 1) * binWidth).toFixed(3)}`,
    count: count,
    center: min + (i + 0.5) * binWidth
  }))
}
