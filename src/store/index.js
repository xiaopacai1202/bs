// src\store\index.js
import { defineStore } from 'pinia'
import { authApi, signalApi } from '../api'

// 用户状态管理
export const useUserStore = defineStore('user', {
  state: () => ({
    token: localStorage.getItem('amr_token') || '',
    userInfo: JSON.parse(localStorage.getItem('amr_user') || 'null') || {},
    isAuthenticated: !!localStorage.getItem('amr_token'),
    loading: false
  }),

  hydrate (storeState, initialState) {
    storeState.token = localStorage.getItem('amr_token') || ''
    storeState.isAuthenticated = !!storeState.token
    const userStr = localStorage.getItem('amr_user')
    if (userStr) {
      try {
        storeState.userInfo = JSON.parse(userStr)
      } catch (e) {
        storeState.userInfo = {}
      }
    }
  },

  getters: {
    username: (state) => state.userInfo.username || '',
    role: (state) => state.userInfo.role || 'user'
  },

  actions: {
    async login (credentials) {
      const signalStore = useSignalStore()
      // 【关键】登录前先清空之前可能残留的数据
      signalStore.clearAllData()
      this.loading = true
      try {
        const res = await authApi.login({
          username: credentials.username,
          password: credentials.password
        })

        if (res.code === 200 && res.data) {
          const { token, username, role } = res.data
          this.token = token
          this.userInfo = { username, role }
          this.isAuthenticated = true

          localStorage.setItem('amr_token', token)
          localStorage.setItem('amr_user', JSON.stringify({ username, role }))

          // 【关键修复】登录成功后立即加载该用户的历史数据
          const signalStore = useSignalStore()
          await signalStore.fetchSignals()

          return { success: true, data: res.data }
        } else {
          throw new Error(res.message || '登录失败')
        }
      } catch (error) {
        console.error('登录错误:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    async register (userData) {
      try {
        const res = await authApi.register({
          username: userData.username,
          password: userData.password,
          email: userData.email
        })

        if (res.code === 200) {
          return { success: true, message: res.data || '注册成功' }
        } else {
          throw new Error(res.message || '注册失败')
        }
      } catch (error) {
        console.error('注册错误:', error)
        throw error
      }
    },

    async fetchUserInfo () {
      try {
        const res = await authApi.getUserInfo()
        if (res.code === 200) {
          this.userInfo = { ...this.userInfo, ...res.data }
          localStorage.setItem('amr_user', JSON.stringify(this.userInfo))
          return res.data
        }
      } catch (error) {
        console.error('获取用户信息失败:', error)
        if (error.response?.status === 401) {
          this.logout()
        }
      }
    },

    async changePassword (oldPassword, newPassword) {
      try {
        const res = await authApi.changePassword({
          oldPassword,
          newPassword
        })
        if (res.code === 200) {
          return { success: true, message: res.data || '密码修改成功' }
        } else {
          throw new Error(res.message || '密码修改失败')
        }
      } catch (error) {
        console.error('修改密码错误:', error)
        throw error
      }
    },

    logout () {
      this.token = ''
      this.userInfo = {}
      this.isAuthenticated = false
      localStorage.removeItem('amr_token')
      localStorage.removeItem('amr_user')
      localStorage.removeItem('amr_signal_ids')

      const signalStore = useSignalStore()
      signalStore.clearAllData()
      // 【新增】强制刷新页面（彻底清除 Pinia 内存状态）
      window.location.href = '/login'
    },

    updateUserInfo (info) {
      this.userInfo = { ...this.userInfo, ...info }
      localStorage.setItem('amr_user', JSON.stringify(this.userInfo))
    }
  }
})

export const useSignalStore = defineStore('signal', {
  state: () => ({
    uploadedSignals: [], // 刷新后是空的，需要从后端重新获取
    currentSignal: null,
    processingResults: [],
    loading: false,
    error: null
  }),

  actions: {
    // 添加信号到列表（仅内存）
    addSignal (signal) {
      const index = this.uploadedSignals.findIndex(s => s.id === signal.id)
      if (index !== -1) {
        // 【关键】已存在则合并更新，确保 data 字段被写入
        this.uploadedSignals[index] = {
          ...this.uploadedSignals[index],
          ...signal,
          data: signal.data || this.uploadedSignals[index].data // 优先使用新数据
        }
      } else {
        this.uploadedSignals.unshift(signal)
      }
      this.currentSignal = signal
    },

    // 添加结果到列表
    addResult (result) {
      this.processingResults.unshift({
        ...result,
        id: result.id || Date.now().toString(36) + Math.random().toString(36).substr(2),
        processTime: result.processTime || new Date().toISOString()
      })

      // 更新当前信号状态
      if (this.currentSignal && this.currentSignal.id === result.signalId) {
        this.currentSignal.recognitionResult = result
        this.currentSignal.status = 'completed'
      }
    },

    // 删除结果
    deleteResult (resultId) {
      const index = this.processingResults.findIndex(r => r.id === resultId)
      if (index !== -1) {
        this.processingResults.splice(index, 1)
        return true
      }
      return false
    },

    // 【关键修复】获取历史记录 - 添加字段名映射（下划线转驼峰）
    async fetchSignals (params = {}) {
      this.loading = true
      try {
        const res = await signalApi.getAllSignals(params)
        if (res.code === 200) {
          this.uploadedSignals = (res.data || []).map(s => {
            // 【关键修复】stats 可能是对象或 JSON 字符串
            let parsedStats = {}
            if (s.stats) {
              if (typeof s.stats === 'string') {
                try {
                  parsedStats = JSON.parse(s.stats)
                } catch (e) {
                  parsedStats = {}
                }
              } else if (typeof s.stats === 'object') {
                parsedStats = s.stats // 已经是对象，直接用
              }
            }

            return {
              id: s.id,
              filename: s.filename,
              uploadTime: s.upload_time || s.uploadTime, // 兼容后端下划线命名
              status: s.status,
              stats: parsedStats,
              userId: s.user_id || s.userId,
              filePath: s.file_path || s.filePath
            }
          })
          return this.uploadedSignals
        }
      } catch (error) {
        this.error = error.message
        console.error('获取信号列表失败:', error)
      } finally {
        this.loading = false
      }
    },

    // 【关键修复】上传成功后立即添加到列表（无需刷新就能看到）
    async uploadSignal (formData) {
      this.loading = true
      try {
        const res = await signalApi.uploadSignal(formData)
        if (res.code === 200 && res.data) {
          const signal = res.data

          // 【修复】统一字段名
          const normalizedSignal = {
            id: signal.signalId, // 后端返回 signalId
            filename: signal.filename,
            uploadTime: signal.uploadTime,
            status: 'uploaded',
            stats: signal.stats,
            userId: signal.userId
          }

          // 【优化】直接添加到列表头部（立即显示，无需刷新）
          this.uploadedSignals.unshift(normalizedSignal)
          this.currentSignal = normalizedSignal

          return normalizedSignal
        } else {
          throw new Error(res.message || '上传失败')
        }
      } catch (error) {
        console.error('上传信号失败:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    // 调制识别
    async recognizeModulation (signalId) {
      this.loading = true
      try {
        const res = await signalApi.recognizeModulation({ signalId })
        if (res.code === 200 && res.data) {
          const result = res.data
          this.addResult(result)
          if (this.currentSignal && this.currentSignal.id === signalId) {
            this.currentSignal.recognitionResult = result
            this.currentSignal.status = 'completed'
          }
          return result
        } else {
          throw new Error(res.message || '识别失败')
        }
      } catch (error) {
        console.error('调制识别失败:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    // 【关键修复】删除信号 - 先删后端，成功后再删前端
    async deleteSignal (signalId) {
      this.loading = true
      try {
        const res = await signalApi.deleteSignal(signalId)

        if (res.code === 200) {
          // 后端删除成功，再删除前端
          this.removeSignalLocal(signalId)
          return true
        } else {
          throw new Error(res.message || '删除失败')
        }
      } catch (error) {
        console.error('删除信号失败:', error)
        throw error
      } finally {
        this.loading = false
      }
    },

    // 本地删除
    removeSignalLocal (signalId) {
      const index = this.uploadedSignals.findIndex(s => s.id === signalId)
      if (index !== -1) {
        this.uploadedSignals.splice(index, 1)
      }

      if (this.currentSignal?.id === signalId) {
        this.currentSignal = null
      }

      this.processingResults = this.processingResults.filter(r => r.signalId !== signalId)
    },

    // 批量识别
    async batchRecognize (signalIds) {
      this.loading = true
      try {
        const res = await signalApi.batchRecognize({ signalIds })
        if (res.code === 200) {
          const results = res.data || []
          results.forEach(result => this.addResult(result))
          return results
        }
      } catch (error) {
        console.error('批量识别失败:', error)
        throw error
      } finally {
        this.loading = false
      }
    },
    // store/index.js
    async fetchResults () {
      this.loading = true
      try {
        const res = await signalApi.getAllResults()
        if (res.code === 200) {
          // 确保正确映射后端返回的字段（特别是 probs 和 details JSON 解析）
          this.processingResults = (res.data || []).map(r => ({
            ...r,
            probs: typeof r.probs === 'string' ? JSON.parse(r.probs) : r.probs,
            details: typeof r.details === 'string' ? JSON.parse(r.details) : r.details
          }))
        }
      } catch (error) {
        console.error('获取识别结果失败:', error)
      } finally {
        this.loading = false
      }
    },
    setCurrentSignal (signal) {
      this.currentSignal = signal
    },

    clearCurrentSignal () {
      this.currentSignal = null
    },

    clearAllData () {
      this.uploadedSignals = []
      this.processingResults = []
      this.currentSignal = null
    }
  }
})
