import request from '../utils/request'

export const signalApi = {
  // 上传信号文件
  uploadSignal (formData) {
    return request({
      url: '/signal/upload',
      method: 'post',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // 【关键】下载信号文件（用于历史记录可视化）
  downloadSignal (signalId) {
    return request({
      url: `/signal/download/${signalId}`,
      method: 'get',
      responseType: 'blob' // 重要：接收二进制数据
    })
  },

  // 调制识别
  recognizeModulation (data) {
    return request({
      url: '/signal/eval',
      method: 'post',
      data: data,
      headers: {
        'Content-Type': 'application/json'
      }
    })
  },

  // 获取识别结果
  getRecognitionResult (id) {
    return request({
      url: `/signal/results/${id}`,
      method: 'get'
    })
  },

  // 获取所有信号记录
  getAllSignals (params) {
    return request({
      url: '/signal/history',
      method: 'get',
      params
    })
  },

  // 删除信号记录
  deleteSignal (id) {
    return request({
      url: `/signal/${id}`,
      method: 'delete'
    })
  },

  // 批量识别
  batchRecognize (data) {
    return request({
      url: '/signal/batch',
      method: 'post',
      data
    })
  },
  getAllResults () {
    return request({
      url: '/signal/results',
      method: 'get'
    })
  }
}
