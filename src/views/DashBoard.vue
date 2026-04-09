<!-- src\views\DashBoard.vue -->
<template>
  <div class="dashboard-layout">
    <!-- 顶部导航栏 (固定) -->
    <nav class="top-nav-glass">
      <div class="nav-brand">
        <div class="logo-icon">S</div>
        <span class="brand-text">SignalForge</span>
      </div>

      <div class="nav-tabs">
        <button
          v-for="item in menuItems"
          :key="item.path"
          class="nav-btn"
          :class="{ active: $route.path === item.path }"
          @click="$router.push(item.path)"
        >
          {{ item.title }}
        </button>
      </div>

      <div class="nav-user" ref="userMenuRef">
        <div class="user-trigger" @click="toggleUserMenu">
          <span class="username">{{ userStore.username }}</span>
          <div class="user-avatar">
            <img v-if="userAvatar" :src="userAvatar" alt="avatar" />
            <span v-else>{{ userInitials }}</span>
          </div>
          <svg
            class="dropdown-arrow"
            :class="{ open: showUserMenu }"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </div>

        <!-- 下拉菜单 -->
        <transition name="dropdown">
          <div v-show="showUserMenu" class="user-dropdown">
            <div class="dropdown-header">
              <div class="dropdown-avatar">
                <img v-if="userAvatar" :src="userAvatar" alt="avatar" />
                <span v-else>{{ userInitials }}</span>
              </div>
              <div class="dropdown-info">
                <div class="dropdown-username">{{ userStore.username }}</div>
                <div class="dropdown-role">{{ userStore.userInfo.role || '用户' }}</div>
              </div>
            </div>

            <div class="dropdown-divider"></div>

            <div class="dropdown-menu">
              <button class="dropdown-item" @click="goToProfile">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>个人资料</span>
              </button>

              <button class="dropdown-item logout" @click="handleLogout">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                <span>退出登录</span>
              </button>
            </div>
          </div>
        </transition>
      </div>
    </nav>

    <!-- 主内容区 -->
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="page-switch" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '../store'

const router = useRouter()
const userStore = useUserStore()

const showUserMenu = ref(false)
const userMenuRef = ref(null)

const menuItems = [
  { path: '/dashboard/overview', title: '系统概览' },
  { path: '/dashboard/upload', title: '信号上传' },
  { path: '/dashboard/visualization', title: '可视化' },
  { path: '/dashboard/results', title: '识别结果' },
  { path: '/dashboard/history', title: '历史记录' }
]

const userInitials = computed(() => {
  const name = userStore.username || 'U'
  return name.charAt(0).toUpperCase()
})

const userAvatar = computed(() => {
  return userStore.userInfo?.avatar || localStorage.getItem('amr_user_avatar') || null
})

const toggleUserMenu = () => {
  showUserMenu.value = !showUserMenu.value
}

const closeUserMenu = (e) => {
  if (userMenuRef.value && !userMenuRef.value.contains(e.target)) {
    showUserMenu.value = false
  }
}

const goToProfile = () => {
  showUserMenu.value = false
  router.push('/dashboard/profile')
}

const handleLogout = () => {
  showUserMenu.value = false

  // 清除用户数据
  userStore.logout()
  localStorage.removeItem('amr_token')
  localStorage.removeItem('amr_user_avatar')

  // 跳转到登录页
  router.push('/login')
}

// 点击外部关闭下拉菜单
onMounted(() => {
  document.addEventListener('click', closeUserMenu)
})

onUnmounted(() => {
  document.removeEventListener('click', closeUserMenu)
})
</script>

<style scoped>
.dashboard-layout {
  min-height: 100vh;
  background: transparent;
  padding-top: 80px;
}

/* 毛玻璃顶部导航 */
.top-nav-glass {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 70px;
  background: rgba(245, 243, 240, 0.75);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 40px;
}

.nav-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo-icon {
  width: 36px;
  height: 36px;
  background: linear-gradient(135deg, var(--morandi-blue) 0%, var(--morandi-purple) 100%);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 700;
  font-size: 18px;
  box-shadow: 0 4px 12px rgba(143, 163, 181, 0.3);
}

.brand-text {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: -0.5px;
}

.nav-tabs {
  display: flex;
  gap: 12px;
}

.nav-btn {
  padding: 8px 16px;
  background: transparent;
  border: none;
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
}

.nav-btn:hover {
  color: var(--text-primary);
  background: rgba(143, 163, 181, 0.1);
}

.nav-btn.active {
  color: var(--morandi-blue);
  background: rgba(143, 163, 181, 0.15);
  font-weight: 600;
}

/* 用户菜单区域 */
.nav-user {
  position: relative;
  z-index: 1001;
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  padding: 6px 12px 6px 16px;
  border-radius: 24px;
  transition: all 0.3s;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.6);
}

.user-trigger:hover {
  background: rgba(255, 255, 255, 0.8);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.username {
  font-size: 14px;
  color: var(--text-secondary);
  font-weight: 500;
}

.user-avatar {
  width: 36px;
  height: 36px;
  background: var(--morandi-pink);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 14px;
  border: 2px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 2px 8px rgba(196, 167, 167, 0.3);
  overflow: hidden;
  flex-shrink: 0;
}

.user-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dropdown-arrow {
  color: var(--text-secondary);
  transition: transform 0.3s;
  flex-shrink: 0;
}

.dropdown-arrow.open {
  transform: rotate(180deg);
}

/* 下拉菜单 - 毛玻璃风格 */
.user-dropdown {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  width: 240px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1),
              0 0 0 1px rgba(0, 0, 0, 0.02);
  overflow: hidden;
  transform-origin: top right;
}

.dropdown-header {
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 12px;
  background: rgba(143, 163, 181, 0.08);
}

.dropdown-avatar {
  width: 48px;
  height: 48px;
  background: var(--morandi-pink);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: 600;
  font-size: 18px;
  border: 2px solid rgba(255, 255, 255, 0.9);
  box-shadow: 0 2px 8px rgba(196, 167, 167, 0.3);
  overflow: hidden;
  flex-shrink: 0;
}

.dropdown-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.dropdown-info {
  flex: 1;
  min-width: 0;
}

.dropdown-username {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropdown-role {
  font-size: 12px;
  color: var(--text-secondary);
  text-transform: capitalize;
}

.dropdown-divider {
  height: 1px;
  background: rgba(0, 0, 0, 0.06);
  margin: 0;
}

.dropdown-menu {
  padding: 8px;
}

.dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: none;
  background: transparent;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 500;
  text-align: left;
}

.dropdown-item:hover {
  background: rgba(143, 163, 181, 0.12);
}

.dropdown-item svg {
  color: var(--text-secondary);
  flex-shrink: 0;
}

.dropdown-item.logout {
  color: #e74c3c;
}

.dropdown-item.logout:hover {
  background: rgba(231, 76, 60, 0.08);
}

.dropdown-item.logout svg {
  color: #e74c3c;
}

/* 下拉动画 */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: scale(0.95) translateY(-10px);
}

.main-content {
  padding: 30px 40px;
  max-width: 1400px;
  margin: 0 auto;
  background: transparent;
}

/* 页面切换动画 */
.page-switch-enter-active,
.page-switch-leave-active {
  transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.page-switch-enter-from {
  opacity: 0;
  transform: translateY(30px) scale(0.98);
}

.page-switch-leave-to {
  opacity: 0;
  transform: translateY(-30px) scale(1.02);
}

@media (max-width: 1024px) {
  .nav-tabs {
    display: none;
  }

  .top-nav-glass {
    padding: 0 20px;
  }

  .main-content {
    padding: 20px;
  }

  .user-dropdown {
    right: -10px;
  }
}
</style>
