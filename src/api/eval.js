// src/api/eval.js
import request from '../utils/request'

export const evalApi = {
  /**
   * 直接调用 AI 评估接口
   * @param {Object} data - 包含 X (IQ数据), labels (调制类型和SNR)
   * X 格式: [[[I1,Q1], [I2,Q2], ...], ...] 形状为 (N, 2, 128)
   */
  evaluateSignal (data) {
    return request({
      url: '/api/evaluate', // HTTP 接口地址
      method: 'post',
      data: data,
      timeout: 60000 // AI 推理可能需要更长时间
    })
  },

  /**
   * 批量评估接口
   */
  batchEvaluate (signals) {
    return request({
      url: '/api/evaluate/batch',
      method: 'post',
      data: { signals },
      timeout: 120000
    })
  }
}
