<template>
  <header id="header">
    <div class="header-left">
      <div class="logo-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
        </svg>
      </div>
      <h1>库岸滑坡智能预警系统</h1>
    </div>
    <div id="status">
      <span class="dot" :class="{ connected: isBackendConnected }"></span>
      <span>{{ isBackendConnected ? '系统在线' : '系统离线' }}</span>
    </div>
  </header>
</template>

<script setup>
defineProps({
  isBackendConnected: {
    type: Boolean,
    default: false
  }
})
</script>

<style scoped>
#header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 16px 28px;
  background: linear-gradient(135deg, rgba(30, 58, 95, 0.8), rgba(20, 41, 82, 0.9));
  border-radius: 16px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.logo-icon {
  width: 42px;
  height: 42px;
  padding: 8px;
  background: linear-gradient(135deg, #3b82f6, #06b6d4);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
}

.logo-icon svg {
  width: 24px;
  height: 24px;
  color: white;
}

#header h1 {
  font-size: 1.6rem;
  font-weight: 700;
  color: #fff;
  letter-spacing: 1px;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

#status {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 18px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 30px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

#status .dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #ef4444;
  box-shadow: 0 0 8px #ef4444;
  transition: all 0.3s;
}

#status .dot.connected {
  background: #10b981;
  box-shadow: 0 0 12px #10b981;
}

#status span {
  font-size: 0.9rem;
  font-weight: 500;
  color: #e2e8f0;
}
</style>
