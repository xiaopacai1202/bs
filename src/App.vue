<!-- src\App.vue -->
<template>
  <div id="app" style="background-color: transparent;" @mousemove="handleMouseMove">
    <!-- 视差背景：与参考 1.html 一致（渐变模糊层 + 半透明色块） -->
    <div class="parallax-bg" id="parallax">
      <div class="parallax-layer parallax-bg-layer parallax-bg-layer--1"></div>
      <div class="parallax-layer parallax-bg-layer parallax-bg-layer--2"></div>
      <div class="parallax-layer parallax-blob parallax-blob--1"></div>
      <div class="parallax-layer parallax-blob parallax-blob--2"></div>
      <div class="parallax-layer parallax-blob parallax-blob--3"></div>
    </div>

    <!-- 大号水印字，与鼠标反向微动 -->
    <div class="deco-text-parallax deco-text-parallax--1" aria-hidden="true">SF</div>
    <div class="deco-text-parallax deco-text-parallax--2" aria-hidden="true">01</div>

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

  const layers = parallax.querySelectorAll('.parallax-layer, .parallax-blob')
  const mouseX = e.clientX / window.innerWidth - 0.5
  const mouseY = e.clientY / window.innerHeight - 0.5

  layers.forEach((layer, index) => {
    const speed = (index + 1) * 20
    const x = mouseX * speed
    const y = mouseY * speed
    layer.style.transform = `translate(${x}px, ${y}px)`
  })

  document.querySelectorAll('.deco-text-parallax').forEach((el, index) => {
    const speed = (index + 1) * 30
    const x = -mouseX * speed
    const y = -mouseY * speed
    el.style.transform = `translate(${x}px, ${y}px)`
  })
}
</script>

<style>
@import './styles/design-system.css';

html {
  background-color: var(--morandi-bg);
}

body {
  background-color: var(--morandi-bg);
  background-image: none !important;
}

#app {
  min-height: 100vh;
  position: relative;
  isolation: isolate;
}

.router-view,
.router-view > div,
[class*="-view"],
[class*="View"] {
  background-color: transparent !important;
}

.el-container,
.el-main,
.el-aside,
.el-header,
.el-footer {
  background-color: transparent !important;
}

/* 卡片：保持原先更「透」的毛玻璃（与 1.html 的强磨砂不同） */
.glass-card,
[class*="glass-"] {
  background-color: rgba(255, 255, 255, 0.25) !important;
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  position: relative;
  z-index: 10;
}

.parallax-bg {
  position: fixed;
  top: -10%;
  left: -10%;
  width: 120%;
  height: 120%;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background: transparent !important;
}

.parallax-bg .parallax-layer {
  transition: transform 0.1s ease-out;
  will-change: transform;
}

.deco-text-parallax {
  position: fixed;
  font-size: clamp(100px, 16vw, 200px);
  font-weight: 700;
  line-height: 1;
  color: rgba(143, 163, 181, 0.06);
  z-index: 0;
  pointer-events: none;
  user-select: none;
  font-family: Georgia, 'Times New Roman', serif;
  transition: transform 0.1s ease-out;
  will-change: transform;
}

.deco-text-parallax--1 {
  top: 18%;
  left: -4%;
}

.deco-text-parallax--2 {
  bottom: 8%;
  right: -4%;
  color: rgba(196, 167, 167, 0.06);
}

/* 主内容不铺实色，卡片缝隙可透出下方渐变（与 1.html 一致） */
.content-wrapper {
  position: relative;
  z-index: 1;
  min-height: 100vh;
  background-color: transparent;
}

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

/* —— 以下与 1.html 视差层视觉一致 —— */

.parallax-bg-layer--1 {
  background: linear-gradient(
    135deg,
    rgba(143, 163, 181, 0.4) 0%,
    rgba(212, 196, 168, 0.3) 50%,
    rgba(196, 167, 167, 0.4) 100%
  );
  filter: blur(60px);
}

.parallax-bg-layer--2 {
  background:
    radial-gradient(circle at 20% 80%, rgba(156, 175, 148, 0.5) 0%, transparent 50%),
    radial-gradient(circle at 80% 20%, rgba(184, 169, 154, 0.4) 0%, transparent 50%);
  filter: blur(40px);
}

.parallax-blob {
  position: absolute;
  border-radius: 50%;
  width: 300px;
  height: 300px;
  top: 10%;
  left: 10%;
  background: rgba(143, 163, 181, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.35);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.4);
}

.parallax-blob--2 {
  width: 200px;
  height: 200px;
  top: 58%;
  right: 12%;
  left: auto;
  background: rgba(196, 167, 167, 0.25);
}

.parallax-blob--3 {
  width: 150px;
  height: 150px;
  top: auto;
  bottom: 18%;
  left: 28%;
  background: rgba(156, 175, 148, 0.3);
}
</style>
