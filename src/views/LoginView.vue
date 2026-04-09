<!-- LoginView.vue -->
<template>
  <div class="login-view">
    <!-- 视差背景（来自1.html） -->
    <div class="parallax-container" id="parallax">
      <div class="parallax-layer bg-layer-1"></div>
      <div class="parallax-layer bg-layer-2"></div>
      <div class="deco-circle circle-1"></div>
      <div class="deco-circle circle-2"></div>
      <div class="deco-circle circle-3"></div>
    </div>

    <div class="deco-text deco-text-1">SF</div>
    <div class="deco-text deco-text-2">01</div>

    <!-- 登录容器 -->
    <div class="login-container">
      <div class="brand-section fly-from-left delay-1">
        <div class="brand-content">
          <div class="logo-badge">
            <span>S</span>
          </div>
          <h1 class="brand-title">SignalForge</h1>
          <p class="brand-subtitle">智能信号调制识别系统</p>

          <div class="tech-features">
            <div class="tech-item">
              <div class="tech-dot"></div>
              <span>神经网络信号处理</span>
            </div>
            <div class="tech-item">
              <div class="tech-dot"></div>
              <span>实时频谱分析引擎</span>
            </div>
            <div class="tech-item">
              <div class="tech-dot"></div>
              <span>AI 驱动的模式识别</span>
            </div>
          </div>
        </div>
      </div>

      <div class="form-section fly-from-right delay-2">
        <div class="glass-card login-card">
          <div class="form-header">
            <div class="header-icon">
              <el-icon size="28" color="#8FA3B5"><UserFilled /></el-icon>
            </div>
            <h2>欢迎回来</h2>
            <p>请使用您的账户登录系统</p>
          </div>

          <el-form
            ref="loginFormRef"
            :model="loginForm"
            :rules="loginRules"
            class="login-form"
            @keyup.enter="handleLogin"
          >
            <el-form-item prop="username">
              <div class="input-wrapper">
                <div class="input-label">
                  <el-icon><User /></el-icon>
                  <span>用户名</span>
                </div>
                <el-input
                  v-model="loginForm.username"
                  placeholder="输入您的用户名"
                  size="large"
                  clearable
                  class="tech-input"
                />
              </div>
            </el-form-item>

            <el-form-item prop="password">
              <div class="input-wrapper">
                <div class="input-label">
                  <el-icon><Lock /></el-icon>
                  <span>密码</span>
                </div>
                <el-input
                  v-model="loginForm.password"
                  type="password"
                  placeholder="输入您的密码"
                  size="large"
                  show-password
                  clearable
                  class="tech-input"
                />
                <el-link
                  type="primary"
                  :underline="false"
                  @click="showForgetDialog"
                  class="forgot-link"
                >
                  忘记密码？
                </el-link>
              </div>
            </el-form-item>

            <el-form-item prop="remember" class="remember-row">
              <el-checkbox v-model="loginForm.remember" class="tech-checkbox">
                <span class="checkbox-text">记住登录状态</span>
              </el-checkbox>
            </el-form-item>

            <el-form-item>
              <button
                type="button"
                class="btn-login"
                :class="{ 'loading': loading }"
                @click="handleLogin"
                :disabled="loading"
              >
                <span v-if="!loading" class="btn-text">登录系统</span>
                <span v-else class="loading-text">验证中...</span>
                <span v-if="!loading" class="btn-arrow">→</span>
                <span v-else class="spinner"></span>
              </button>
            </el-form-item>
          </el-form>

          <div class="form-footer">
            <div class="divider-text">
              <span>新用户？</span>
            </div>
            <button type="button" class="btn-secondary register-btn" @click="showRegisterDialog">
              创建账户
            </button>
          </div>

          <div class="security-info">
            <el-icon size="14" color="var(--morandi-green)"><Lock /></el-icon>
            <span>端到端加密连接</span>
            <div class="status-dot"></div>
            <span class="status-text">系统正常</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 注册对话框 -->
    <el-dialog
      v-model="registerDialogVisible"
      title="创建账户"
      width="440px"
      class="morandi-dialog"
      destroy-on-close
      align-center
    >
      <div class="dialog-subtitle">填写以下信息开始使用 SignalForge</div>

      <el-form
        ref="registerFormRef"
        :model="registerForm"
        :rules="registerRules"
        label-position="top"
      >
        <el-form-item label="用户名" prop="username">
          <el-input
            v-model="registerForm.username"
            placeholder="选择唯一的用户名"
            :prefix-icon="User"
          />
        </el-form-item>

        <el-form-item label="电子邮箱" prop="email">
          <el-input
            v-model="registerForm.email"
            placeholder="name@company.com"
            :prefix-icon="Message"
          />
        </el-form-item>

        <el-form-item label="密码" prop="password">
          <el-input
            v-model="registerForm.password"
            type="password"
            placeholder="至少8位字符，包含大小写"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="registerForm.confirmPassword"
            type="password"
            placeholder="再次输入密码"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer-actions">
          <button class="btn-secondary" @click="registerDialogVisible = false">取消</button>
          <button class="btn-primary" @click="handleRegister">创建账户</button>
        </div>
      </template>
    </el-dialog>

    <!-- 忘记密码对话框 -->
    <el-dialog
      v-model="forgetDialogVisible"
      title="重置密码"
      width="440px"
      class="morandi-dialog"
      align-center
    >
      <div class="reset-info-box">
        <el-icon size="20" color="var(--morandi-blue)"><InfoFilled /></el-icon>
        <p>请输入您的注册邮箱，我们将发送密码重置链接。</p>
      </div>

      <el-form
        ref="forgetFormRef"
        :model="forgetForm"
        :rules="forgetRules"
        label-position="top"
      >
        <el-form-item label="电子邮箱" prop="email">
          <el-input
            v-model="forgetForm.email"
            placeholder="name@company.com"
            :prefix-icon="Message"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <div class="dialog-footer-actions">
          <button class="btn-secondary" @click="forgetDialogVisible = false">取消</button>
          <button class="btn-primary" @click="handleForgetPassword">发送重置邮件</button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, onUnmounted } from 'vue'
import { UserFilled, User, Lock, InfoFilled, Message } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import { useUserStore, useSignalStore } from '../store'

import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

const loginFormRef = ref(null)
const registerFormRef = ref(null)
const forgetFormRef = ref(null)

const loading = ref(false)
const registerDialogVisible = ref(false)
const forgetDialogVisible = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  remember: false
})

const registerForm = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  email: ''
})

const forgetForm = reactive({
  email: ''
})

const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 30, message: '长度在 6 到 30 个字符', trigger: 'blur' }
  ]
}

const registerRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, message: '密码至少需要 8 位字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== registerForm.password) {
          callback(new Error('两次输入密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: ['blur', 'change'] }
  ]
}

const forgetRules = {
  email: [
    { required: true, message: '请输入邮箱地址', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
}

// 视差效果处理函数
let mouseMoveHandler = null

onMounted(() => {
  const savedUsername = localStorage.getItem('amr_username')
  if (savedUsername) {
    loginForm.username = savedUsername
    loginForm.remember = true
  }

  // 鼠标视差效果
  mouseMoveHandler = (e) => {
    const parallax = document.getElementById('parallax')
    if (!parallax) return

    const layers = parallax.querySelectorAll('.parallax-layer, .deco-circle')
    const mouseX = e.clientX / window.innerWidth - 0.5
    const mouseY = e.clientY / window.innerHeight - 0.5

    layers.forEach((layer, index) => {
      const speed = (index + 1) * 20
      const x = mouseX * speed
      const y = mouseY * speed
      layer.style.transform = `translate(${x}px, ${y}px)`
    })

    document.querySelectorAll('.deco-text').forEach((text, index) => {
      const speed = (index + 1) * 30
      const x = -mouseX * speed
      const y = -mouseY * speed
      text.style.transform = `translate(${x}px, ${y}px)`
    })
  }

  document.addEventListener('mousemove', mouseMoveHandler)
})

onUnmounted(() => {
  if (mouseMoveHandler) {
    document.removeEventListener('mousemove', mouseMoveHandler)
  }
})

const handleLogin = async () => {
  const valid = await loginFormRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await userStore.login(loginForm)

    // 【新增】登录成功后立即加载该用户的历史数据
    const signalStore = useSignalStore()
    await signalStore.fetchSignals() // 从后端恢复历史记录
    await signalStore.fetchResults?.()
    if (loginForm.remember) {
      localStorage.setItem('amr_username', loginForm.username)
    } else {
      localStorage.removeItem('amr_username')
    }

    ElMessage.success({ message: '登录成功', plain: true })
    router.push('/dashboard/overview')
  } catch (error) {
    ElMessage.error({ message: error.message || '登录失败', plain: true })
  } finally {
    loading.value = false
  }
}

const handleRegister = async () => {
  const valid = await registerFormRef.value.validate().catch(() => false)
  if (!valid) return

  try {
    await userStore.register(registerForm)
    ElMessage.success({ message: '注册成功', plain: true })
    registerDialogVisible.value = false

    loginForm.username = registerForm.username
    loginForm.password = registerForm.password
  } catch (error) {
    ElMessage.error({ message: error.message || '注册失败', plain: true })
  }
}

const showRegisterDialog = () => {
  registerDialogVisible.value = true
  if (registerFormRef.value) {
    registerFormRef.value.resetFields()
  }
}

const showForgetDialog = () => {
  forgetDialogVisible.value = true
  if (forgetFormRef.value) {
    forgetFormRef.value.resetFields()
  }
}

const handleForgetPassword = async () => {
  const valid = await forgetFormRef.value.validate().catch(() => false)
  if (!valid) return

  ElMessage.success({ message: `重置链接已发送至 ${forgetForm.email}`, plain: true })
  forgetDialogVisible.value = false
}
</script>

<style scoped>
:root {
  --morandi-bg: #F5F3F0;
  --morandi-blue: #8FA3B5;
  --morandi-green: #9CAF94;
  --morandi-pink: #C4A7A7;
  --morandi-brown: #B8A99A;
  --morandi-yellow: #D4C4A8;
  --morandi-purple: #A69CAF;
  --morandi-text: #4A4A4A;
  --morandi-text-secondary: #8B8680;
  --morandi-border: #E5E2DE;
  --glass-bg: rgba(255, 255, 255, 0.45);
  --glass-border: rgba(255, 255, 255, 0.6);
}

.login-view {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background-color: var(--morandi-bg);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

/* 视差背景 */
.parallax-container {
  position: fixed;
  top: -10%;
  left: -10%;
  width: 120%;
  height: 120%;
  z-index: 0;
  overflow: hidden;
}

.parallax-layer {
  position: absolute;
  width: 100%;
  height: 100%;
  transition: transform 0.1s ease-out;
}

.bg-layer-1 {
  background: linear-gradient(135deg, rgba(143, 163, 181, 0.4) 0%, rgba(212, 196, 168, 0.3) 50%, rgba(196, 167, 167, 0.4) 100%);
  filter: blur(60px);
}

.bg-layer-2 {
  background: radial-gradient(circle at 20% 80%, rgba(156, 175, 148, 0.5) 0%, transparent 50%),
              radial-gradient(circle at 80% 20%, rgba(184, 169, 154, 0.4) 0%, transparent 50%);
  filter: blur(40px);
}

.deco-circle {
  position: absolute;
  border-radius: 50%;
  background: linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0.1) 100%);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255,255,255,0.4);
}

.circle-1 {
  width: 300px;
  height: 300px;
  top: 10%;
  left: 10%;
  background: rgba(143, 163, 181, 0.3);
}

.circle-2 {
  width: 200px;
  height: 200px;
  top: 60%;
  right: 15%;
  background: rgba(196, 167, 167, 0.25);
}

.circle-3 {
  width: 150px;
  height: 150px;
  bottom: 20%;
  left: 30%;
  background: rgba(156, 175, 148, 0.3);
}

/* 装饰文字 */
.deco-text {
  position: fixed;
  font-size: 200px;
  font-weight: 700;
  color: rgba(143, 163, 181, 0.05);
  z-index: 0;
  pointer-events: none;
  user-select: none;
  font-family: serif;
  transition: transform 0.1s ease-out;
}

.deco-text-1 { top: 20%; left: -5%; }
.deco-text-2 { bottom: 10%; right: -5%; color: rgba(196, 167, 167, 0.05); }

/* 登录容器 */
.login-container {
  position: relative;
  z-index: 10;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  max-width: 1000px;
  width: 100%;
  padding: 0 40px;
  align-items: center;
}

/* 左侧品牌区 */
.brand-section {
  padding: 40px;
}

.brand-content {
  max-width: 400px;
}

.logo-badge {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 32px;
  box-shadow: 0 8px 24px rgba(143, 163, 181, 0.3);
  animation: float 6s ease-in-out infinite;
}

@keyframes float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.brand-title {
  font-size: 42px;
  font-weight: 700;
  color: var(--morandi-text);
  margin-bottom: 12px;
  letter-spacing: -0.02em;
}

.brand-subtitle {
  font-size: 16px;
  color: var(--morandi-text-secondary);
  margin-bottom: 48px;
  line-height: 1.6;
}

.tech-features {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.tech-item {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--morandi-text-secondary);
  font-size: 15px;
}

.tech-dot {
  width: 8px;
  height: 8px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 50%;
  box-shadow: 0 0 12px rgba(143, 163, 181, 0.4);
}

/* 玻璃卡片 */
.glass-card {
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 24px;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.6);
}

.login-card {
  width: 100%;
  max-width: 440px;
  padding: 48px;
  animation: flyIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.form-header {
  text-align: center;
  margin-bottom: 32px;
}

.header-icon {
  width: 64px;
  height: 64px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 20px;
  color: white;
  font-size: 28px;
  box-shadow: 0 8px 24px rgba(143, 163, 181, 0.25);
}

.form-header h2 {
  font-size: 24px;
  font-weight: 700;
  color: var(--morandi-text);
  margin-bottom: 8px;
}

.form-header p {
  color: var(--morandi-text-secondary);
  font-size: 14px;
  margin: 0;
}

/* 表单样式 */
.login-form {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.input-wrapper {
  margin-bottom: 4px;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--morandi-text);
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

:deep(.tech-input .el-input__wrapper) {
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  box-shadow: none;
  padding: 12px 16px;
  height: 48px;
  transition: all 0.3s;
}

:deep(.tech-input .el-input__wrapper:hover) {
  border-color: var(--morandi-blue);
}

:deep(.tech-input .el-input__wrapper.is-focus) {
  border-color: var(--morandi-blue);
  box-shadow: 0 0 0 4px rgba(143, 163, 181, 0.1);
  background: rgba(255, 255, 255, 0.9);
}

.forgot-link {
  display: block;
  text-align: right;
  margin-top: 8px;
  font-size: 13px;
  color: var(--morandi-blue);
  text-decoration: none;
  transition: color 0.2s;
}

.forgot-link:hover {
  color: var(--morandi-purple);
}

:deep(.tech-checkbox .el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: var(--morandi-blue);
  border-color: var(--morandi-blue);
}

:deep(.tech-checkbox .el-checkbox__inner:hover) {
  border-color: var(--morandi-blue);
}

.checkbox-text {
  font-size: 13px;
  color: var(--morandi-text-secondary);
}

/* 登录按钮 */
.btn-login {
  width: 100%;
  height: 52px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border: none;
  border-radius: 12px;
  color: white;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 4px 15px rgba(143, 163, 181, 0.3);
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
}

.btn-login:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(143, 163, 181, 0.4);
}

.btn-login:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-text {
  letter-spacing: 0.5px;
}

.btn-arrow {
  font-size: 18px;
  transition: transform 0.3s;
}

.btn-login:hover .btn-arrow {
  transform: translateX(4px);
}

.loading-text {
  letter-spacing: 0.5px;
}

.spinner {
  width: 20px;
  height: 20px;
  border: 3px solid rgba(255,255,255,0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* 表单底部 */
.form-footer {
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
  text-align: center;
}

.divider-text {
  position: relative;
  margin-bottom: 16px;
}

.divider-text span {
  font-size: 13px;
  color: var(--morandi-text-secondary);
  background: rgba(255, 255, 255, 0.5);
  padding: 0 12px;
  position: relative;
  z-index: 1;
}

.register-btn {
  width: 100%;
  padding: 12px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  color: var(--morandi-text);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
}

.register-btn:hover {
  background: rgba(255, 255, 255, 0.9);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.05);
}

/* 安全信息 */
.security-info {
  margin-top: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 12px;
  color: var(--morandi-text-secondary);
}

.status-dot {
  width: 6px;
  height: 6px;
  background: var(--morandi-green);
  border-radius: 50%;
  box-shadow: 0 0 8px var(--morandi-green);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.status-text {
  color: var(--morandi-green);
  font-weight: 500;
}

/* 对话框样式 */
:deep(.morandi-dialog) {
  border-radius: 24px;
  overflow: hidden;
}

:deep(.morandi-dialog .el-dialog__header) {
  background: rgba(245, 243, 240, 0.8);
  backdrop-filter: blur(20px);
  margin: 0;
  padding: 24px 32px;
  border-bottom: 1px solid rgba(0,0,0,0.05);
}

:deep(.morandi-dialog .el-dialog__title) {
  font-weight: 700;
  color: var(--morandi-text);
  font-size: 18px;
}

:deep(.morandi-dialog .el-dialog__body) {
  background: rgba(245, 243, 240, 0.6);
  backdrop-filter: blur(20px);
  padding: 24px 32px;
}

:deep(.morandi-dialog .el-dialog__footer) {
  background: rgba(245, 243, 240, 0.8);
  backdrop-filter: blur(20px);
  padding: 20px 32px;
  border-top: 1px solid rgba(0,0,0,0.05);
}

.dialog-subtitle {
  font-size: 14px;
  color: var(--morandi-text-secondary);
  margin-bottom: 20px;
}

.dialog-footer-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.reset-info-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px;
  background: rgba(143, 163, 181, 0.1);
  border-radius: 12px;
  margin-bottom: 20px;
}

.reset-info-box p {
  margin: 0;
  font-size: 14px;
  color: var(--morandi-text);
  line-height: 1.5;
}

/* 动画 */
.fly-from-left {
  animation: flyFromLeft 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  opacity: 0;
}

.fly-from-right {
  animation: flyFromRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
  opacity: 0;
}

.delay-1 { animation-delay: 0.1s; }
.delay-2 { animation-delay: 0.2s; }

@keyframes flyFromLeft {
  from { opacity: 0; transform: translateX(-60px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes flyFromRight {
  from { opacity: 0; transform: translateX(60px); }
  to { opacity: 1; transform: translateX(0); }
}

@keyframes flyIn {
  from { opacity: 0; transform: translateY(40px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

/* 响应式 */
@media (max-width: 1024px) {
  .login-container {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  .brand-section {
    display: none;
  }

  .login-card {
    max-width: 100%;
  }
}

@media (max-width: 640px) {
  .deco-text {
    font-size: 120px;
  }

  .circle-1 { width: 200px; height: 200px; }
  .circle-2 { width: 150px; height: 150px; }
  .circle-3 { width: 100px; height: 100px; }

  .login-container {
    padding: 0 20px;
  }

  .login-card {
    padding: 32px 24px;
  }
}
</style>
