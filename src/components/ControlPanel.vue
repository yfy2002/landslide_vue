<template>
  <div id="control-panel">
    <div class="panel-header">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/>
      </svg>
      <span>参数设置</span>
    </div>

    <!-- 参数输入 -->
    <div class="input-group">
      <label>库水位升降速率 (m/d)</label>
      <input type="number" v-model="waterRate" placeholder="0.0" step="0.01" />
    </div>
    <div class="input-group">
      <label>当日降雨 (mm/d)</label>
      <input type="number" v-model="rainToday" placeholder="0.0" step="0.1" />
    </div>
    <div class="input-group">
      <label>前期有效降雨 (mm/d)</label>
      <input type="number" v-model="rainPrior" placeholder="0.0" step="0.1" />
    </div>

    <!-- 底图切换 -->
    <div class="input-group map-type-group">
      <label>底图类型</label>
      <div class="map-type-switch">
        <button
          :class="{ active: mapType === 'vector' }"
          @click="changeMapType('vector')"
        >
          矢量
        </button>
        <button
          :class="{ active: mapType === 'satellite' }"
          @click="changeMapType('satellite')"
        >
          卫星
        </button>
      </div>
    </div>

    <!-- 绘制工具 -->
    <div class="input-group draw-tools-group">
      <label>绘制工具</label>
      <div class="draw-tools">
        <button
          :class="{ active: drawType === 'Point' }"
          @click="handleDraw('Point')"
          title="绘制坐标点"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          坐标点
        </button>
        <button
          :class="{ active: drawType === 'Polygon' }"
          @click="handleDraw('Polygon')"
          title="绘制多边形"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/>
          </svg>
          多边形
        </button>
        <button
          :class="{ active: drawType === 'modify' }"
          @click="handleModify"
          title="编辑图形（双击退出编辑）"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          编辑
        </button>
        <button
          class="clear-btn"
          @click="handleClearDrawings"
          title="清除所有绘制"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
          清除
        </button>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="button-group">
      <div class="layer-toggle">
        <span class="toggle-label">图层显示</span>
        <div
          class="toggle-switch"
          :class="{ active: layerVisible }"
          @click="toggleLayer"
        ></div>
      </div>
      <button
        id="calculate-btn"
        @click="handleCalculate"
        :disabled="isCalculating"
      >
        <svg v-if="!isCalculating" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M13 10V3L4 14h7v7l9-11h-7z"/>
        </svg>
        <svg v-else class="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10" stroke-opacity="0.25"/>
          <path d="M12 2a10 10 0 0 1 10 10"/>
        </svg>
        {{ isCalculating ? '计算中...' : '风险评估' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  isCalculating: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['calculate', 'toggleLayer', 'changeMapType', 'updateParams', 'draw', 'stopDraw', 'clearDrawings', 'modify'])

// 输入参数
const waterRate = ref(0)
const rainToday = ref(0)
const rainPrior = ref(0)
const layerVisible = ref(true)
const mapType = ref('vector')  // 底图类型：vector-矢量，satellite-卫星
const drawType = ref(null)  // 当前绘制类型: 'Point', 'Polygon', 'modify', null

// 监听输入参数变化，发送给父组件
watch([waterRate, rainToday, rainPrior], () => {
  emit('updateParams', {
    waterRate: waterRate.value,
    rainToday: rainToday.value,
    rainPrior: rainPrior.value
  })
})

// 切换图层
function toggleLayer() {
  layerVisible.value = !layerVisible.value
  emit('toggleLayer', layerVisible.value)
}

// 切换底图类型
function changeMapType(type) {
  mapType.value = type
  emit('changeMapType', type)
}

// 计算风险
function handleCalculate() {
  emit('calculate', {
    waterRate: waterRate.value,
    rainToday: rainToday.value,
    rainPrior: rainPrior.value
  })
}

// 绘制功能
function handleDraw(type) {
  if (drawType.value === type) {
    // 再次点击取消绘制
    drawType.value = null
    emit('stopDraw')
  } else {
    drawType.value = type
    emit('draw', type)
  }
}

// 编辑功能
function handleModify() {
  if (drawType.value === 'modify') {
    // 再次点击取消编辑
    drawType.value = null
    emit('stopDraw')
  } else {
    drawType.value = 'modify'
    emit('modify')
  }
}

// 清除绘制
function handleClearDrawings() {
  drawType.value = null
  emit('clearDrawings')
}

// 暴露方法给父组件，用于外部重置绘制状态
defineExpose({
  resetDrawType: () => { drawType.value = null }
})
</script>

<style scoped>
#control-panel {
  flex: 2;
  background: linear-gradient(135deg, rgba(30, 58, 95, 0.8), rgba(20, 41, 82, 0.9));
  border-radius: 16px;
  padding: 20px 24px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
}

.panel-header {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(59, 130, 246, 0.2);
}

.panel-header svg {
  width: 20px;
  height: 20px;
  color: #3b82f6;
}

.panel-header span {
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
  letter-spacing: 0.5px;
}

.input-group {
  display: flex;
  flex-direction: column;
  min-width: 140px;
  flex: 1 1 auto;
}

.input-group label {
  font-size: 0.8rem;
  font-weight: 500;
  color: #94a3b8;
  margin-bottom: 6px;
}

.input-group input {
  padding: 12px 16px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 10px;
  font-size: 1rem;
  color: #fff;
  background: rgba(15, 23, 42, 0.6);
  transition: all 0.2s;
}

.input-group input::placeholder {
  color: #64748b;
}

.input-group input:focus {
  outline: none;
  border-color: #3b82f6;
  background: rgba(15, 23, 42, 0.8);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
}

/* 底图类型切换 */
.map-type-group {
  min-width: 120px;
}

.map-type-switch {
  display: flex;
  gap: 4px;
  background: rgba(15, 23, 42, 0.6);
  border-radius: 10px;
  padding: 4px;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.map-type-switch button {
  flex: 1;
  padding: 10px 14px;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  color: #94a3b8;
  transition: all 0.2s;
}

.map-type-switch button.active {
  background: linear-gradient(135deg, #3b82f6, #06b6d4);
  color: #fff;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
}

.map-type-switch button:hover:not(.active) {
  background: rgba(255, 255, 255, 0.05);
}

/* 绘制工具 */
.draw-tools-group {
  min-width: 200px;
}

.draw-tools {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  background: rgba(15, 23, 42, 0.6);
  border-radius: 10px;
  padding: 4px;
  border: 1px solid rgba(59, 130, 246, 0.3);
}

.draw-tools button {
  flex: 1;
  min-width: 60px;
  padding: 8px 10px;
  border: none;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  background: transparent;
  color: #94a3b8;
  transition: all 0.2s;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
}

.draw-tools button svg {
  width: 16px;
  height: 16px;
}

.draw-tools button.active {
  background: linear-gradient(135deg, #e74c3c, #c0392b);
  color: #fff;
  box-shadow: 0 2px 8px rgba(231, 76, 60, 0.3);
}

.draw-tools button:hover:not(.active):not(.clear-btn) {
  background: rgba(255, 255, 255, 0.1);
}

.draw-tools button.clear-btn {
  color: #ef4444;
}

.draw-tools button.clear-btn:hover {
  background: rgba(239, 68, 68, 0.2);
}

.button-group {
  display: flex;
  gap: 16px;
  align-items: center;
}

.layer-toggle {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.toggle-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: #94a3b8;
}

.toggle-switch {
  width: 44px;
  height: 24px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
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
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: left 0.25s;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.toggle-switch.active::after {
  left: 23px;
}

#calculate-btn {
  background: linear-gradient(135deg, #3b82f6, #06b6d4);
  color: white;
  border: none;
  padding: 12px 28px;
  border-radius: 10px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(59, 130, 246, 0.4);
  transition: all 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

#calculate-btn svg {
  width: 18px;
  height: 18px;
}

#calculate-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(59, 130, 246, 0.5);
}

#calculate-btn:disabled {
  background: #475569;
  transform: none;
  box-shadow: none;
  cursor: not-allowed;
}

.spinner {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@media (max-width: 1200px) {
  #control-panel {
    flex-direction: column;
    align-items: stretch;
  }

  .button-group {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
