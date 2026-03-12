<template>
  <div id="map-container">
    <div id="map" ref="mapContainer"></div>

    <!-- 地图图例 -->
    <div class="map-legend">
      <div class="legend-title">风险等级</div>
      <div class="legend-item"><span class="legend-color" style="background:#e74c3c"></span>极高风险</div>
      <div class="legend-item"><span class="legend-color" style="background:#e67e22"></span>高风险</div>
      <div class="legend-item"><span class="legend-color" style="background:#f1c40f"></span>中等风险</div>
      <div class="legend-item"><span class="legend-color" style="background:#9acd32"></span>低风险</div>
      <div class="legend-item"><span class="legend-color" style="background:#2ecc71"></span>安全</div>
    </div>

    <!-- 坐标显示 -->
    <div class="coordinate-display">
      <span>EPSG:3857</span>
    </div>

    <!-- 弹出框 -->
    <div id="popup" class="ol-popup" style="display: none;">
      <div id="popup-content" class="popup-content"></div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useMap } from '../composables/useMap'

const props = defineProps({
  mapType: {
    type: String,
    default: 'vector'  // vector-矢量图，satellite-卫星图
  }
})

const emit = defineEmits(['mapReady', 'drawFeaturesChanged'])

const mapContainer = ref(null)

// 使用 useMap composable
const { 
  map, 
  initMap, 
  toggleLayer, 
  updateLayerStyle, 
  hidePopup, 
  changeBaseLayer,
  // 绘制相关
  drawSource,
  startDraw,
  stopDraw,
  clearDrawings,
  enableModify,
  disableModify,
  getDrawnFeatures,
  removeDrawnFeature,
  toggleFeatureVisibility,
  highlightFeature,
  clearHighlight,
  updateFeatureLabel,
  getFeatureCoordinates,
  getFeatureCenter,
  currentDrawType
} = useMap('map')

// 监听绘制数据源变化
let removeFeatureListener = null

function setupDrawSourceListener() {
  if (!drawSource.value) return
  
  // 只监听移除事件，添加事件在 drawend 后手动触发
  removeFeatureListener = (e) => {
    emit('drawFeaturesChanged')
  }
  
  drawSource.value.on('removefeature', removeFeatureListener)
}

function cleanupDrawSourceListener() {
  if (!drawSource.value) return
  
  if (removeFeatureListener) {
    drawSource.value.un('removefeature', removeFeatureListener)
  }
}

// 初始化地图
onMounted(() => {
  initMap()
  setupDrawSourceListener()
  
  emit('mapReady', { 
    toggleLayer, 
    updateLayerStyle, 
    hidePopup, 
    changeBaseLayer,
    // 绘制相关
    startDraw,
    stopDraw,
    clearDrawings,
    enableModify,
    disableModify,
    getDrawnFeatures,
    removeDrawnFeature,
    toggleFeatureVisibility,
    highlightFeature,
    clearHighlight,
    updateFeatureLabel,
    getFeatureCoordinates,
    getFeatureCenter
  })
})

onUnmounted(() => {
  cleanupDrawSourceListener()
})

// 暴露方法给父组件
defineExpose({
  map,
  toggleLayer,
  updateLayerStyle,
  hidePopup,
  changeBaseLayer,
  // 绘制相关
  startDraw,
  stopDraw,
  clearDrawings,
  enableModify,
  disableModify,
  getDrawnFeatures,
  removeDrawnFeature,
  toggleFeatureVisibility,
  highlightFeature,
  clearHighlight,
  updateFeatureLabel,
  getFeatureCoordinates,
  getFeatureCenter,
  currentDrawType,
  // 手动触发刷新
  triggerFeaturesChanged: () => emit('drawFeaturesChanged')
})
</script>

<style scoped>
#map-container {
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.4);
  height: 650px;
  margin-bottom: 20px;
  position: relative;
  border: 1px solid rgba(59, 130, 246, 0.2);
}

#map {
  width: 100%;
  height: 100%;
}

/* 地图图例 */
.map-legend {
  position: absolute;
  bottom: 20px;
  right: 20px;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(10px);
  padding: 16px 20px;
  border-radius: 12px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  z-index: 10;
}

.legend-title {
  font-size: 0.85rem;
  font-weight: 600;
  color: #94a3b8;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 0;
  font-size: 0.85rem;
  color: #e2e8f0;
}

.legend-color {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  box-shadow: 0 0 8px currentColor;
}

/* 坐标显示 */
.coordinate-display {
  position: absolute;
  top: 20px;
  left: 20px;
  background: rgba(15, 23, 42, 0.9);
  backdrop-filter: blur(10px);
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  font-size: 0.8rem;
  color: #94a3b8;
  font-family: monospace;
  z-index: 10;
}

/* 地图弹窗 */
:deep(.ol-popup) {
  position: absolute;
  background: rgba(15, 23, 42, 0.95);
  backdrop-filter: blur(16px);
  padding: 16px 20px;
  border-radius: 12px;
  border: 1px solid rgba(59, 130, 246, 0.4);
  bottom: 12px;
  left: -50px;
  min-width: 220px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
}

:deep(.ol-popup:after) {
  top: 100%;
  border: solid transparent;
  content: "";
  height: 0;
  width: 0;
  position: absolute;
  pointer-events: none;
  border-top-color: rgba(15, 23, 42, 0.95);
  border-width: 10px;
  left: 50%;
  margin-left: -10px;
}

:deep(.popup-content p) {
  margin: 8px 0;
  font-size: 0.9rem;
  display: flex;
  justify-content: space-between;
  border-bottom: 1px dashed rgba(59, 130, 246, 0.2);
  padding-bottom: 6px;
  color: #e2e8f0;
}

:deep(.popup-content strong) {
  color: #3b82f6;
}

:deep(.risk-level-1) { color: #2ecc71; font-weight: 700; }
:deep(.risk-level-2) { color: #9acd32; font-weight: 700; }
:deep(.risk-level-3) { color: #f1c40f; font-weight: 700; }
:deep(.risk-level-4) { color: #e67e22; font-weight: 700; }
:deep(.risk-level-5) { color: #e74c3c; font-weight: 700; }

@media (max-width: 768px) {
  #map-container {
    height: 400px;
  }

  .map-legend {
    bottom: 10px;
    right: 10px;
    padding: 12px;
  }

  .legend-title {
    font-size: 0.75rem;
    margin-bottom: 8px;
  }

  .legend-item {
    font-size: 0.75rem;
    margin: 4px 0;
  }
}
</style>
