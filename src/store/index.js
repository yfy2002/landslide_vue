import { defineStore } from 'pinia'
import { ref } from 'vue'
import { checkBackendHealth } from '../utils/api'

/**
 * 应用全局状态管理
 */
export const useAppStore = defineStore('app', () => {
  // ========== 状态 ==========
  const isBackendConnected = ref(false)
  const isCalculating = ref(false)

  // ========== 方法 ==========

  /**
   * 检查后端健康状态
   */
  async function updateHealthStatus() {
    isBackendConnected.value = await checkBackendHealth()
  }

  /**
   * 设置计算状态
   */
  function setCalculating(value) {
    isCalculating.value = value
  }

  /**
   * 初始化健康检查定时器
   */
  function initHealthCheck() {
    updateHealthStatus()
    // 每30秒检查一次后端连接状态
    setInterval(updateHealthStatus, 30000)
  }

  return {
    // 状态
    isBackendConnected,
    isCalculating,
    // 方法
    updateHealthStatus,
    setCalculating,
    initHealthCheck
  }
})
