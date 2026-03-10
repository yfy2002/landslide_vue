<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useMap } from './composables/useMap'
import { useChart } from './composables/useChart'
import { checkBackendHealth, calculateRisk } from './utils/api'
import 'ol/ol.css'

// 状态
const isBackendConnected = ref(false)
const isCalculating = ref(false)
const layerVisible = ref(true)

// 输入参数
const waterRate = ref(0)
const rainToday = ref(0)
const rainPrior = ref(0)

// 地图和图表
const { map, initMap, toggleLayer, updateLayerStyle, hidePopup } = useMap('map')
const { chartData, updateFromResults, reset } = useChart()

// 初始化
onMounted(() => {
  initMap()
  reset()
  updateHealthStatus()
  // 每30秒检查一次后端状态
  setInterval(updateHealthStatus, 30000)
})

// 检查后端健康状态
async function updateHealthStatus() {
  isBackendConnected.value = await checkBackendHealth()
}

// 切换图层显示
function handleLayerToggle() {
  layerVisible.value = !layerVisible.value
  toggleLayer(layerVisible.value)
}

// 计算风险
/**
 * 处理计算操作
 *
 * 检查后端连接状态，调用风险计算接口，更新地图图层样式和图表数据
 *
 * @throws {Error} 当后端未连接或计算出错时抛出错误
 */
async function handleCalculate() {
  if (!isBackendConnected.value) {
    alert('后端未连接')
    return
  }

  isCalculating.value = true

  try {
    const results = await calculateRisk(
      parseFloat(waterRate.value) || 0,
      parseFloat(rainToday.value) || 0,
      parseFloat(rainPrior.value) || 0
    )

    // 更新图层样式
    updateLayerStyle(results)

    // 更新图表
    updateFromResults(results)

    // 隐藏弹出框
    hidePopup()
  } catch (err) {
    alert('计算出错：' + err.message)
  } finally {
    isCalculating.value = false
  }
}
</script>

<template>
  <div class="main-container">
    <!-- 头部 -->
    <div id="header" class="glass-card">
      <h1>库岸滑坡智能预警系统</h1>
      <div id="status">
        <span class="dot" :class="{ connected: isBackendConnected }"></span>
        <span>{{ isBackendConnected ? '后端已连接' : '后端未连接' }}</span>
      </div>
    </div>

    <!-- 地图容器 -->
    <div id="map-container" class="glass-card">
      <div id="map"></div>
      <!-- 弹出框 -->
      <div id="popup" class="ol-popup" style="display: none;">
        <div id="popup-content" class="popup-content"></div>
      </div>
    </div>

    <!-- 底部行：控制面板 + 柱形图 -->
    <div class="bottom-row">
      <!-- 控制面板 -->
      <div id="control-panel" class="glass-card">
        <div class="input-group">
          <label>蓄水率</label>
          <input type="number" v-model="waterRate" placeholder="0.0" step="0.01" />
        </div>
        <div class="input-group">
          <label>今日降雨量(mm)</label>
          <input type="number" v-model="rainToday" placeholder="0.0" step="0.1" />
        </div>
        <div class="input-group">
          <label>前期降雨量(mm)</label>
          <input type="number" v-model="rainPrior" placeholder="0.0" step="0.1" />
        </div>
        <div class="button-group">
          <div class="layer-toggle">
            <span class="toggle-label">图层</span>
            <div
              class="toggle-switch"
              :class="{ active: layerVisible }"
              @click="handleLayerToggle"
            ></div>
          </div>
          <button
            id="calculate-btn"
            @click="handleCalculate"
            :disabled="isCalculating"
          >
            <span v-if="isCalculating">⏳</span>
            <span v-else>⚡</span>
            {{ isCalculating ? '计算中...' : '计算风险' }}
          </button>
        </div>
      </div>

      <!-- 柱形图 -->
      <div id="chart-panel" class="glass-card">
        <div id="chart-title">风险等级分布</div>
        <div id="chart-rows">
          <div
            v-for="item in chartData"
            :key="item.code"
            class="chart-row"
          >
            <span class="level-color" :style="{ background: item.color }"></span>
            <span class="level-label">{{ item.name }}</span>
            <span class="level-count">{{ item.count }}</span>
            <div class="bar-container">
              <div
                class="bar-fill"
                :style="{ width: item.percent + '%', background: item.color }"
              ></div>
            </div>
            <span class="level-percent">{{ item.percent }}%</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Inter', 'Microsoft YaHei', sans-serif;
  background: linear-gradient(145deg, #e8ecf1 0%, #dbe1e9 100%);
  min-height: 100vh;
  padding: 24px 0;
}

.main-container {
  width: 90%;
  max-width: 1600px;
  margin: 0 auto;
}

.glass-card {
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 32px;
  box-shadow: 0 20px 40px -12px rgba(0, 20, 40, 0.3), inset 0 1px 2px rgba(255, 255, 255, 0.8);
  padding: 20px 28px;
  transition: all 0.3s ease;
}

/* 头部 */
#header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

#header h1 {
  font-size: 1.9rem;
  font-weight: 700;
  background: linear-gradient(135deg, #1b2b40, #2c3e50);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: -0.5px;
  display: flex;
  align-items: center;
  gap: 10px;
}

#status {
  display: flex;
  align-items: center;
  gap: 14px;
  background: rgba(255, 255, 255, 0.4);
  backdrop-filter: blur(4px);
  padding: 8px 22px;
  border-radius: 40px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
}

#status .dot {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #e74c3c;
  transition: background 0.3s, box-shadow 0.3s;
}

#status .dot.connected {
  background: #2ecc71;
  box-shadow: 0 0 0 6px rgba(46, 204, 113, 0.2);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(46, 204, 113, 0.4); }
  70% { box-shadow: 0 0 0 10px rgba(46, 204, 113, 0); }
  100% { box-shadow: 0 0 0 0 rgba(46, 204, 113, 0); }
}

#status span {
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
}

/* 地图容器 */
#map-container {
  border-radius: 36px;
  overflow: hidden;
  box-shadow: 0 25px 50px -12px rgba(0, 20, 40, 0.5);
  height: 800px;
  margin-bottom: 24px;
  background: #f0f4fa;
  border: 2px solid rgba(255, 255, 255, 0.5);
  position: relative;
}

#map {
  width: 100%;
  height: 100%;
}

/* 自定义比例尺样式 */
.ol-scale-line {
  position: absolute;
  bottom: 20px;
  left: 20px;
  background: rgba(255, 255, 255, 0.75);
  backdrop-filter: blur(8px);
  border-radius: 30px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  padding: 4px 12px;
  font-family: 'Inter', sans-serif;
  font-size: 0.9rem;
  font-weight: 500;
  color: #1e293b;
}

.ol-scale-line-inner {
  border: 2px solid #3b82f6;
  border-top: none;
  color: #1e293b;
  text-align: center;
  margin: 1px;
  will-change: width;
  transition: all 0.3s;
}

/* 底部行 */
.bottom-row {
  display: flex;
  gap: 24px;
  align-items: stretch;
  margin-top: 20px;
}

/* 控制面板 */
#control-panel {
  flex: 2;
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
  padding: 16px 24px;
}

.input-group {
  display: flex;
  flex-direction: column;
  min-width: 150px;
  flex: 1 1 auto;
}

.input-group label {
  font-size: 1rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #4a5c72;
  margin-bottom: 6px;
}

.input-group input {
  padding: 12px 16px;
  border: 1.5px solid rgba(255, 255, 255, 0.8);
  border-radius: 24px;
  font-size: 1.1rem;
  font-weight: 500;
  color: #1e2b3c;
  background: rgba(255, 255, 255, 0.6);
  backdrop-filter: blur(4px);
  transition: all 0.2s;
}

.input-group input:focus {
  outline: none;
  border-color: #3b82f6;
  background: white;
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
}

.button-group {
  display: flex;
  gap: 12px;
  align-items: center;
  margin-left: auto;
}

.layer-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  background: rgba(255, 255, 255, 0.5);
  backdrop-filter: blur(4px);
  padding: 6px 10px 6px 20px;
  border-radius: 40px;
  border: 1px solid rgba(255, 255, 255, 0.7);
}

.toggle-label {
  font-size: 1rem;
  font-weight: 600;
  color: #334155;
}

.toggle-switch {
  width: 56px;
  height: 30px;
  background: #cbd5e1;
  border-radius: 40px;
  display: inline-block;
  position: relative;
  cursor: pointer;
  transition: background 0.25s;
}

.toggle-switch.active {
  background: #3b82f6;
}

.toggle-switch::after {
  content: '';
  display: block;
  width: 24px;
  height: 24px;
  background: white;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: left 0.25s;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
}

.toggle-switch.active::after {
  left: 29px;
}

#calculate-btn {
  background: linear-gradient(145deg, #3b82f6, #2563eb);
  color: white;
  border: none;
  padding: 12px 28px;
  border-radius: 40px;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 8px 18px -6px #1e4b8a;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

#calculate-btn:hover {
  background: linear-gradient(145deg, #2563eb, #1e4b8a);
  transform: translateY(-2px);
  box-shadow: 0 12px 22px -6px #1e3a6b;
}

#calculate-btn:disabled {
  background: #94a3b8;
  transform: none;
  box-shadow: none;
  cursor: not-allowed;
}

/* 柱形图 */
#chart-panel {
  flex: 1;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(8px);
  border-radius: 32px;
  padding: 18px 22px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 10px 25px -8px rgba(0, 20, 40, 0.2);
  display: flex;
  flex-direction: column;
  justify-content: center;
}

#chart-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #1e3a5f;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.chart-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 6px 0;
  font-size: 0.95rem;
}

.level-color {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  flex-shrink: 0;
}

.level-label {
  width: 40px;
  font-weight: 600;
  color: #2c3e50;
}

.level-count {
  width: 40px;
  font-weight: 600;
  color: #1e293b;
  text-align: right;
}

.bar-container {
  flex: 1;
  height: 20px;
  background: rgba(226, 232, 240, 0.6);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.1);
}

.bar-fill {
  height: 100%;
  width: 0%;
  transition: width 0.4s ease;
  border-radius: 12px;
}

.level-percent {
  width: 45px;
  font-size: 0.85rem;
  color: #5e6f88;
  text-align: right;
}

/* 弹窗 */
.ol-popup {
  position: absolute;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(16px);
  padding: 18px 22px;
  border-radius: 28px;
  border: 1px solid rgba(255, 255, 255, 0.8);
  bottom: 12px;
  left: -50px;
  min-width: 260px;
  box-shadow: 0 25px 40px -16px rgba(0, 20, 40, 0.4);
}

.ol-popup:after {
  top: 100%;
  border: solid transparent;
  content: "";
  height: 0;
  width: 0;
  position: absolute;
  pointer-events: none;
  border-top-color: rgba(255, 255, 255, 0.95);
  border-width: 12px;
  left: 50%;
  margin-left: -12px;
}

.popup-content p {
  margin: 10px 0;
  font-size: 0.95rem;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px dashed #d1d9e6;
  padding-bottom: 6px;
}

.popup-content strong {
  color: #1e3a5f;
}

.risk-level-1 { color: #2ecc71; font-weight: 700; }
.risk-level-2 { color: #9acd32; font-weight: 700; }
.risk-level-3 { color: #f1c40f; font-weight: 700; }
.risk-level-4 { color: #e67e22; font-weight: 700; }
.risk-level-5 { color: #e74c3c; font-weight: 700; }

.footer-note {
  text-align: center;
  font-size: 0.8rem;
  color: #4b5e77;
  margin-top: 28px;
  font-weight: 500;
}
</style>
