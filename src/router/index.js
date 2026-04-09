// src\router\index.js
import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '../store'

// 路由配置
const routes = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/LoginView.vue'),
    meta: { requiresAuth: false, title: '登录' }
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../views/DashBoard.vue'),
    meta: { requiresAuth: true, title: '控制台' },
    redirect: '/dashboard/overview',
    children: [
      {
        path: 'overview',
        name: 'Overview',
        component: () => import('../views/OverviewView.vue'),
        meta: { title: '系统概览', icon: 'Odometer' }
      },
      {
        path: 'upload',
        name: 'Upload',
        component: () => import('../views/UploadView.vue'),
        meta: { title: '信号上传', icon: 'Upload' }
      },
      {
        path: 'results',
        name: 'Results',
        component: () => import('../views/ResultsView.vue'),
        meta: { title: '识别结果', icon: 'Document' }
      },
      {
        path: 'visualization',
        name: 'Visualization',
        component: () => import('../views/VisualizationView.vue.vue'),
        meta: { title: '数据可视化', icon: 'DataAnalysis' }
      },
      {
        path: 'history',
        name: 'History',
        component: () => import('../views/HistoryView.vue'),
        meta: { title: '历史记录', icon: 'Histogram' }
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('../views/ProfileView.vue'),
        meta: { title: '个人中心', icon: 'User', hidden: true }
      }
    ]
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/NotFoundView.vue'),
    meta: { title: '页面不存在' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior () {
    return { top: 0 }
  }
})

// 路由守卫
router.beforeEach((to, from, next) => {
  const userStore = useUserStore()
  const isAuthenticated = userStore.isAuthenticated

  // 设置页面标题
  if (to.meta.title) {
    document.title = `${to.meta.title} | 自动调制识别系统`
  }

  if (to.meta.requiresAuth && !isAuthenticated) {
    next('/login')
  } else if (to.path === '/login' && isAuthenticated) {
    next('/dashboard/overview')
  } else {
    next()
  }
})

export default router
