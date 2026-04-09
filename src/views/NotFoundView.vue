<!-- src\views\NotFoundView.vue -->
<template>
  <div class="not-found">
    <div class="not-found-content">
      <el-result
        icon="warning"
        title="404"
        sub-title="抱歉，您访问的页面不存在"
      >
        <template #extra>
          <el-button type="primary" @click="$router.push('/dashboard/overview')">
            返回首页
          </el-button>
          <el-button @click="$router.back()">返回上一页</el-button>
        </template>
      </el-result>

      <div class="error-detail">
        <p>可能的原因：</p>
        <ul>
          <li>页面地址输入错误</li>
          <li>页面已被移除或暂时无法访问</li>
          <li>您没有权限访问此页面</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup>
// 可在此添加日志上报逻辑
</script>

<style scoped>
.not-found {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--el-bg-color-page);
}

.not-found-content {
  padding: 40px;
}

.error-detail {
  margin-top: 30px;
  padding: 20px;
  background: var(--el-bg-color);
  border-radius: 4px;
  border-left: 4px solid var(--el-color-warning);
}

.error-detail p {
  margin: 0 0 10px 0;
  font-weight: bold;
  color: var(--el-text-color-primary);
}

.error-detail ul {
  margin: 0;
  padding-left: 20px;
  color: var(--el-text-color-secondary);
}

.error-detail li {
  margin: 5px 0;
}
</style>
