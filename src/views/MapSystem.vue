<template>
  <!-- GIS 科技风背景 -->
  <div class="gis-background">
    <!-- 网格图案层 -->
    <div class="grid-pattern"></div>

    <div class="main-container">
      <!-- 头部组件 -->
      <AppHeader :isBackendConnected="appStore.isBackendConnected" />

      <!-- 地图组件 -->
      <MapContainer
        ref="mapContainerRef"
        mapType="vector"
        @drawFeaturesChanged="refreshDrawFeatures"
      />

      <!-- 底部区域 -->
      <div class="bottom-row">
        <!-- 控制面板组件 -->
        <ControlPanel
          ref="controlPanelRef"
          :isCalculating="appStore.isCalculating"
          @changeMapType="onChangeMapType"
          @toggleLayer="onToggleLayer"
          @calculate="onCalculate"
          @draw="onDraw"
          @stopDraw="onStopDraw"
          @clearDrawings="onClearDrawings"
          @modify="onModify"
        />

        <!-- 风险图表组件 -->
        <RiskChart
          :chartData="chartData"
          :drawFeatures="drawFeatures"
          :selectedFeatureCoords="selectedFeatureCoords"
          @toggleVisibility="onToggleFeatureVisibility"
          @deleteFeature="onDeleteFeature"
          @selectFeature="onSelectFeature"
          @closeDetail="onCloseDetail"
          @updateLabel="onUpdateLabel"
          @locateFeature="onLocateFeature"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useAppStore } from '../store'
import { useChart } from '../composables/useChart'
import { calculateRisk } from '../utils/api'

// 组件引入
import AppHeader from '../components/AppHeader.vue'
import MapContainer from '../components/MapContainer.vue'
import ControlPanel from '../components/ControlPanel.vue'
import RiskChart from '../components/RiskChart.vue'

// ========== 状态管理 ==========
const appStore = useAppStore()

// 地图组件引用
const mapContainerRef = ref(null)
// 控制面板组件引用
const controlPanelRef = ref(null)

// ========== 图表数据 ==========
const { chartData, updateFromResults, reset } = useChart()

// ========== 绘制要素数据 ==========
const drawFeatures = ref([])
const selectedFeatureCoords = ref(null)

// 刷新绘制要素列表
function refreshDrawFeatures() {
  if (mapContainerRef.value) {
    const features = mapContainerRef.value.getDrawnFeatures()
    drawFeatures.value = features.map(f => ({
      ...f,
      hidden: f.feature.get('hidden') || false
    }))
  }
}

// ========== 组件生命周期 ==========
onMounted(() => {
  reset()
  appStore.initHealthCheck()
})

onUnmounted(() => {
  // 清理资源
})

// ========== 业务逻辑方法 ==========

// 切换底图
function onChangeMapType(type) {
  mapContainerRef.value?.changeBaseLayer(type)
}

// 切换图层
function onToggleLayer(visible) {
  mapContainerRef.value?.toggleLayer(visible)
}

// 计算风险
async function onCalculate(params) {
  if (!appStore.isBackendConnected) {
    alert('后端未连接')
    return
  }

  appStore.setCalculating(true)

  try {
    const results = await calculateRisk(
      parseFloat(params.waterRate) || 0,
      parseFloat(params.rainToday) || 0,
      parseFloat(params.rainPrior) || 0
    )

    mapContainerRef.value?.updateLayerStyle(results)
    mapContainerRef.value?.hidePopup()

    updateFromResults(results)
  } catch (err) {
    alert('计算出错：' + err.message)
  } finally {
    appStore.setCalculating(false)
  }
}

// ========== 绘制功能 ==========

// 开始绘制
async function onDraw(type) {
  if (!mapContainerRef.value) return
  
  try {
    const result = await mapContainerRef.value.startDraw(type)
    // 绘制完成后手动触发刷新，确保要素属性已设置
    mapContainerRef.value.triggerFeaturesChanged()
  } catch (err) {
    console.error('绘制出错:', err)
  }
}

// 停止绘制
function onStopDraw() {
  mapContainerRef.value?.stopDraw()
  mapContainerRef.value?.disableModify()
}

// 清除绘制
function onClearDrawings() {
  mapContainerRef.value?.clearDrawings()
  mapContainerRef.value?.disableModify()
  // 刷新绘制要素列表
  refreshDrawFeatures()
}

// 开启编辑模式
function onModify() {
  mapContainerRef.value?.stopDraw()
  mapContainerRef.value?.enableModify()
}

// 切换要素可见性
function onToggleFeatureVisibility(feature) {
  mapContainerRef.value?.toggleFeatureVisibility(feature.feature)
  // 刷新绘制要素列表以更新状态
  refreshDrawFeatures()
}

// 删除要素
function onDeleteFeature(feature) {
  mapContainerRef.value?.removeDrawnFeature(feature.feature)
  // 清除高亮和坐标信息
  mapContainerRef.value?.clearHighlight()
  selectedFeatureCoords.value = null
  // 刷新绘制要素列表
  refreshDrawFeatures()
}

// 选择要素（高亮显示）
function onSelectFeature(feature) {
  mapContainerRef.value?.highlightFeature(feature.feature)
  // 获取要素坐标信息
  selectedFeatureCoords.value = mapContainerRef.value?.getFeatureCoordinates(feature.feature)
}

// 关闭详情
function onCloseDetail() {
  mapContainerRef.value?.clearHighlight()
  selectedFeatureCoords.value = null
}

// 更新要素名称
function onUpdateLabel(feature, newLabel) {
  mapContainerRef.value?.updateFeatureLabel(feature.feature, newLabel)
  // 刷新绘制要素列表
  refreshDrawFeatures()
}

// 定位到要素
function onLocateFeature(feature) {
  if (!mapContainerRef.value || !feature.feature) return
  
  const center = mapContainerRef.value?.getFeatureCenter(feature.feature)
  if (center) {
    // 获取地图实例并移动到该位置
    const map = mapContainerRef.value.map
    if (map) {
      const view = map.getView()
      view.animate({
        center: center,
        zoom: Math.max(view.getZoom(), 12),
        duration: 500
      })
    }
  }
}
</script>
