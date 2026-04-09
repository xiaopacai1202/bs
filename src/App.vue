<!-- src\App.vue -->
<template>
  <div id="app" style="background-color: transparent;" @mousemove="handleMouseMove">
    <!-- 视差背景层 - 明确放在底层 -->
    <div class="parallax-bg" id="parallax">
      <div class="parallax-layer morandi-circle circle-1" data-speed="20"></div>
      <div class="parallax-layer morandi-circle circle-2" data-speed="30"></div>
      <!-- 修复：添加 parallax-layer 类 -->
      <div class="parallax-layer morandi-circle circle-3" data-speed="25"></div>
      <div class="parallax-layer mesh-grid" data-speed="10"></div>
    </div>

    <!-- 内容层 - 明确放在上层 -->
    <div class="content-wrapper">
      <router-view v-slot="{ Component }">
        <transition name="fade-scale" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'

onMounted(() => {
  document.title = 'SignalForge | 智能调制识别系统'
})

const handleMouseMove = (e) => {
  const parallax = document.getElementById('parallax')
  if (!parallax) return

  const layers = parallax.querySelectorAll('.parallax-layer')
  const mouseX = e.clientX / window.innerWidth - 0.5
  const mouseY = e.clientY / window.innerHeight - 0.5

  layers.forEach(layer => {
    const speed = parseFloat(layer.getAttribute('data-speed')) || 20
    const x = mouseX * speed
    const y = mouseY * speed
    layer.style.transform = `translate(${x}px, ${y}px)`
  })
}
</script>

<style>
@import './styles/design-system.css';
html {
  background-color: transparent !important;
}

body {
  background-color: transparent !important;
  background-image: none !important;
}

/* Vue 根实例 */
#app {
  min-height: 100vh;
  position: relative;
  z-index: 1;
}

/* 路由容器透明 */
.router-view,
.router-view > div,
[class*="-view"],
[class*="View"] {
  background-color: transparent !important;
}

/* Element Plus 容器透明 */
.el-container,
.el-main,
.el-aside,
.el-header,
.el-footer {
  background-color: transparent !important;
}

/* 确保视差背景在正确层级 */
.parallax-bg {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: -999 !important; /* 极致底层 */
  pointer-events: none;
  background: transparent !important; /* 视差容器本身透明 */
}

/* 只有玻璃态卡片可以有背景 */
.glass-card,
[class*="glass-"] {
  background-color: rgba(255, 255, 255, 0.25) !important;
  backdrop-filter: blur(20px);
  position: relative;
  z-index: 10;
}

/* 视差背景 - 固定在底层 */
.parallax-bg {
  position: fixed;
  top: -10%;
  left: -10%;
  width: 120%;
  height: 120%;
  z-index: -1; /* 明确设为负值，确保在最底层 */
  pointer-events: none; /* 不阻挡鼠标事件 */
  overflow: hidden;
}

/* 内容包装器 - 确保在前景 */
.content-wrapper {
  position: relative;
  z-index: 10; /* 高于背景的 -1 */
  min-height: 100vh;
}

/* 页面切换动画 */
.fade-scale-enter-active,
.fade-scale-leave-active {
  transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
}

.fade-scale-enter-from {
  opacity: 0;
  transform: scale(0.98);
}

.fade-scale-leave-to {
  opacity: 0;
  transform: scale(1.02);
}

/* 网格背景 */
.mesh-grid {
  position: absolute;
  width: 100%;
  height: 100%;
  background-image:
    linear-gradient(rgba(143, 163, 181, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(143, 163, 181, 0.05) 1px, transparent 1px);
  background-size: 50px 50px;
}

/* 确保圆形有正确的样式 */
.morandi-circle {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.4;
}

.circle-1 {
  width: 400px;
  height: 400px;
  background: var(--morandi-blue);
  top: 10%;
  left: 10%;
}

.circle-2 {
  width: 300px;
  height: 300px;
  background: var(--morandi-pink);
  top: 60%;
  right: 15%;
}

.circle-3 {
  width: 250px;
  height: 250px;
  background: var(--morandi-green); /* 这就是那个绿色 */
  bottom: 20%;
  left: 30%;
}
</style>
