// src\api\index.js

// API统一导出文件
export * from './auth.js'
export * from './signal.js'

// 创建统一的API调用对象
export const api = {
  // 认证相关
  auth: {
    login: (data) => import('./auth.js').then(module => module.authApi.login(data)),
    register: (data) => import('./auth.js').then(module => module.authApi.register(data)),
    getUserInfo: () => import('./auth.js').then(module => module.authApi.getUserInfo()),
    changePassword: (data) => import('./auth.js').then(module => module.authApi.changePassword(data))
  },

  // 信号处理相关
  signal: {
    uploadSignal: (formData) => import('./signal.js').then(module => module.signalApi.uploadSignal(formData)),
    preprocessSignal: (data) => import('./signal.js').then(module => module.signalApi.preprocessSignal(data)),
    recognizeModulation: (data) => import('./signal.js').then(module => module.signalApi.recognizeModulation(data)),
    getRecognitionResult: (id) => import('./signal.js').then(module => module.signalApi.getRecognitionResult(id)),
    getAllSignals: (params) => import('./signal.js').then(module => module.signalApi.getAllSignals(params)),
    deleteSignal: (id) => import('./signal.js').then(module => module.signalApi.deleteSignal(id)),
    batchRecognize: (data) => import('./signal.js').then(module => module.signalApi.batchRecognize(data)),
    getAllResults: () => import('./signal.js').then(module => module.signalApi.getAllResults()),
    getResultDetail: (id) => import('./signal.js').then(module => module.signalApi.getResultDetail(id))
  }
}

// 默认导出
export default {
  install: (app) => {
    app.config.globalProperties.$api = api
  }
}
