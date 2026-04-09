<!-- src\views\ProfileView.vue -->
<template>
  <div class="profile-view">
    <div class="view-header fly-from-top">
      <div>
        <h1 class="page-title">个人中心</h1>
        <p class="page-subtitle">管理您的账户信息和系统偏好</p>
      </div>
    </div>

    <div class="profile-grid">
      <!-- 左侧个人信息卡片 -->
      <div class="glass-card profile-card fly-from-left delay-1">
        <div class="profile-header">
          <div class="avatar-wrap" @click="triggerAvatarUpload">
            <div class="avatar">
              <img v-if="userAvatar" :src="userAvatar" alt="avatar" />
              <span v-else>{{ userInitials }}</span>
            </div>
            <div class="avatar-overlay">
              <el-icon :size="24"><Camera /></el-icon>
              <span>更换头像</span>
            </div>
            <div class="avatar-glow"></div>
          </div>
          <input
            ref="avatarInput"
            type="file"
            accept="image/*"
            style="display: none"
            @change="handleAvatarChange"
          />
          <h3 class="username">{{ userStore.username }}</h3>
          <p class="user-email">{{ userStore.userInfo.email || '未设置邮箱' }}</p>
          <span class="role-badge" :class="userStore.role">
            {{ userStore.role === 'admin' ? '管理员' : '分析师' }}
          </span>
        </div>

        <div class="profile-stats">
          <div class="stat-item">
            <div class="stat-value">{{ uploadCount }}</div>
            <div class="stat-label">上传文件</div>
          </div>
          <div class="divider-v"></div>
          <div class="stat-item">
            <div class="stat-value">{{ recognitionCount }}</div>
            <div class="stat-label">识别次数</div>
          </div>
        </div>
      </div>

      <!-- 右侧设置卡片 -->
      <div class="settings-col fly-from-right delay-2">
        <div class="glass-card settings-card">
          <div class="settings-header">
            <h3>账户设置</h3>
          </div>

          <el-tabs v-model="activeTab" class="morandi-tabs">
            <el-tab-pane label="基本信息" name="basic">
              <el-form :model="profileForm" label-position="top" class="morandi-form">
                <el-form-item label="用户名">
                  <el-input v-model="profileForm.username" disabled />
                </el-form-item>
                <el-form-item label="邮箱">
                  <el-input v-model="profileForm.email" placeholder="请输入邮箱" />
                </el-form-item>
                <el-form-item>
                  <button class="btn-primary" @click="updateProfile">保存修改</button>
                </el-form-item>
              </el-form>
            </el-tab-pane>

            <el-tab-pane label="修改密码" name="password">
              <el-form
                :model="passwordForm"
                :rules="passwordRules"
                ref="passwordFormRef"
                label-position="top"
                class="morandi-form"
              >
                <el-form-item label="原密码" prop="oldPassword">
                  <el-input v-model="passwordForm.oldPassword" type="password" show-password placeholder="请输入原密码" />
                </el-form-item>
                <el-form-item label="新密码" prop="newPassword">
                  <el-input v-model="passwordForm.newPassword" type="password" show-password placeholder="请输入新密码" />
                </el-form-item>
                <el-form-item label="确认密码" prop="confirmPassword">
                  <el-input v-model="passwordForm.confirmPassword" type="password" show-password placeholder="请再次输入新密码" />
                </el-form-item>
                <el-form-item>
                  <button class="btn-primary" @click="changePassword" :disabled="updating">
                    {{ updating ? '修改中...' : '修改密码' }}
                  </button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
          </el-tabs>
        </div>

        <div class="glass-card settings-card" style="margin-top: 24px;">
          <div class="settings-header">
            <h3>系统偏好</h3>
          </div>
          <el-form label-position="top" class="morandi-form">
            <el-form-item label="主题设置">
              <el-radio-group v-model="theme" class="morandi-radio">
                <el-radio label="light">浅色模式</el-radio>
                <el-radio label="dark">深色模式</el-radio>
                <el-radio label="auto">跟随系统</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="消息通知">
              <el-switch v-model="notifications" active-color="#8FA3B5" />
            </el-form-item>
          </el-form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Camera } from '@element-plus/icons-vue'
import { useUserStore, useSignalStore } from '../store'
import { ElMessage } from 'element-plus'

const userStore = useUserStore()
const signalStore = useSignalStore()

const activeTab = ref('basic')
const updating = ref(false)
const avatarInput = ref(null)

const uploadCount = computed(() => signalStore.uploadedSignals.length)
const recognitionCount = computed(() => signalStore.processingResults.length)

const userInitials = computed(() => {
  const name = userStore.username || 'U'
  return name.charAt(0).toUpperCase()
})

const userAvatar = computed(() => {
  return userStore.userInfo.avatar || localStorage.getItem('amr_user_avatar') || null
})

const profileForm = ref({
  username: userStore.username,
  email: userStore.userInfo.email || ''
})

const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const passwordFormRef = ref(null)

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }, { min: 6, message: '密码长度至少6位', trigger: 'blur' }],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.value.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

const theme = ref('light')
const notifications = ref(true)

// 头像上传相关
const triggerAvatarUpload = () => {
  avatarInput.value?.click()
}

const handleAvatarChange = (event) => {
  const file = event.target.files[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    ElMessage.error('请选择图片文件')
    return
  }

  if (file.size > 2 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过2MB')
    return
  }

  const reader = new FileReader()
  reader.onload = (e) => {
    const avatarUrl = e.target.result
    // 保存到 localStorage（实际项目中应上传到服务器）
    localStorage.setItem('amr_user_avatar', avatarUrl)
    // 更新 store
    userStore.updateUserInfo({ avatar: avatarUrl })
    ElMessage.success('头像更新成功')
  }
  reader.readAsDataURL(file)
}

const updateProfile = () => {
  userStore.updateUserInfo({ email: profileForm.value.email })
  ElMessage.success('个人信息已更新')
}

const changePassword = async () => {
  const valid = await passwordFormRef.value.validate().catch(() => false)
  if (!valid) return

  updating.value = true
  try {
    await userStore.changePassword(passwordForm.value.oldPassword, passwordForm.value.newPassword)
    ElMessage.success('密码修改成功')
    passwordForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
  } catch (error) {
    ElMessage.error(error.message || '密码修改失败')
  } finally {
    updating.value = false
  }
}

onMounted(() => {
  profileForm.value.username = userStore.username
  profileForm.value.email = userStore.userInfo.email || ''
})
</script>

<style scoped>
.profile-view {
  max-width: 1200px;
  margin: 0 auto;
}

.profile-grid {
  display: grid;
  grid-template-columns: 360px 1fr;
  gap: 24px;
}

.profile-card {
  padding: 40px 32px;
  text-align: center;
  height: fit-content;
}

.profile-header {
  margin-bottom: 32px;
}

.avatar-wrap {
  position: relative;
  display: inline-block;
  margin-bottom: 20px;
  cursor: pointer;
}

.avatar {
  width: 100px;
  height: 100px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 36px;
  font-weight: 700;
  position: relative;
  z-index: 2;
  border: 4px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 8px 24px rgba(143, 163, 181, 0.3);
  overflow: hidden;
}

.avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  opacity: 0;
  transition: opacity 0.3s;
  z-index: 3;
  font-size: 12px;
  gap: 4px;
}

.avatar-wrap:hover .avatar-overlay {
  opacity: 1;
}

.avatar-glow {
  position: absolute;
  top: -10px;
  left: -10px;
  right: -10px;
  bottom: -10px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 50%;
  opacity: 0.2;
  filter: blur(20px);
  z-index: 1;
}

.username {
  font-size: 24px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 8px;
}

.user-email {
  font-size: 14px;
  color: var(--text-secondary);
  margin-bottom: 16px;
}

.role-badge {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 600;
}

.role-badge.admin {
  background: rgba(143, 163, 181, 0.15);
  color: var(--morandi-blue);
}

.role-badge.user {
  background: rgba(156, 175, 148, 0.15);
  color: var(--morandi-green);
}

.profile-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  padding-top: 24px;
  border-top: 1px solid rgba(0, 0, 0, 0.05);
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--text-primary);
  margin-bottom: 4px;
  font-family: var(--font-sans);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
}

.divider-v {
  width: 1px;
  height: 40px;
  background: rgba(0, 0, 0, 0.1);
}

.settings-card {
  padding: 32px;
}

.settings-header {
  margin-bottom: 24px;
}

.settings-header h3 {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
}

:deep(.morandi-tabs .el-tabs__item) {
  color: var(--text-secondary);
  font-weight: 500;
}

:deep(.morandi-tabs .el-tabs__item.is-active) {
  color: var(--morandi-blue);
}

:deep(.morandi-tabs .el-tabs__active-bar) {
  background: var(--morandi-blue);
}

:deep(.morandi-form .el-form-item__label) {
  color: var(--text-secondary);
  font-weight: 500;
}

:deep(.morandi-form .el-input__wrapper) {
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow: none;
  border-radius: 12px;
}

:deep(.morandi-radio .el-radio__input.is-checked .el-radio__inner) {
  background: var(--morandi-blue);
  border-color: var(--morandi-blue);
}

:deep(.morandi-radio .el-radio__input.is-checked + .el-radio__label) {
  color: var(--morandi-blue);
}

@media (max-width: 1024px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
