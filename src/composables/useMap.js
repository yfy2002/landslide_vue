/**
 * 地图主 Composable
 * 组合所有地图功能模块
 */
import { ref, shallowRef } from 'vue'
import Map from 'ol/Map'
import View from 'ol/View'
import { fromLonLat } from 'ol/proj'

// 导入各个功能模块
import {
  MAP_PROJECTION,
  CENTER_LON,
  CENTER_LAT,
  DEFAULT_ZOOM
} from './map/constants'
import { createBaseLayer, changeBaseLayer as changeBaseLayerUtil } from './map/baseLayer'
import { createVectorLayer, toggleVectorLayer, updateVectorLayerStyle } from './map/vectorLayer'
import { initPopup, hidePopup as hidePopupUtil } from './map/popup'
import {
  createDrawLayer,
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
} from './map/draw'

/**
 * 地图主 Composable
 * @param {string} targetId - 地图容器ID
 * @returns {Object} 地图相关的方法和状态
 */
export function useMap(targetId) {
  // ========== 基础地图对象 ==========
  const map = shallowRef(null)
  const baseLayer = shallowRef(null)
  const vectorSource = shallowRef(null)
  const vectorLayer = shallowRef(null)
  const popup = shallowRef(null)

  // ========== 绘制相关状态 ==========
  const drawSource = shallowRef(null)
  const drawLayer = shallowRef(null)
  const drawInteraction = shallowRef(null)
  const modifyInteraction = shallowRef(null)
  const currentDrawType = ref(null)

  // ========== 弹出框方法 ==========
  let enablePopupFn = null
  let disablePopupFn = null

  /**
   * 初始化地图
   */
  const initMap = () => {
    // 1. 创建底图
    baseLayer.value = createBaseLayer('vector')

    // 2. 创建地图（禁用默认控件）
    map.value = new Map({
      target: targetId,
      layers: [baseLayer.value],
      view: new View({
        projection: MAP_PROJECTION,
        center: fromLonLat([CENTER_LON, CENTER_LAT]),
        zoom: DEFAULT_ZOOM
      }),
      controls: []  // 禁用所有默认控件（包括比例尺和放大缩小按钮）
    })

    // 3. 创建矢量图层
    const vectorResult = createVectorLayer()
    vectorSource.value = vectorResult.vectorSource
    vectorLayer.value = vectorResult.vectorLayer
    map.value.addLayer(vectorLayer.value)

    // 5. 创建绘制图层
    const drawResult = createDrawLayer(map.value)
    drawSource.value = drawResult.drawSource
    drawLayer.value = drawResult.drawLayer

    // 6. 初始化弹出框
    const popupResult = initPopup(map.value, {
      vectorLayer: vectorLayer.value,
      drawLayer: drawLayer.value,
      getDrawState: () => currentDrawType.value
    })
    popup.value = popupResult.popup
    enablePopupFn = popupResult.enablePopup
    disablePopupFn = popupResult.disablePopup
  }

  /**
   * 切换底图
   * @param {string} type - 底图类型: 'vector' | 'satellite'
   */
  const changeBaseLayer = (type) => {
    changeBaseLayerUtil(map.value, baseLayer, type)
  }

  /**
   * 切换矢量图层
   * @param {boolean} visible - 可见性
   */
  const toggleLayer = (visible) => {
    toggleVectorLayer(vectorLayer.value, visible)
  }

  /**
   * 更新矢量图层样式
   * @param {Array} results - 计算结果数组
   */
  const updateLayerStyle = (results) => {
    updateVectorLayerStyle(vectorLayer.value, vectorSource.value, results)
  }

  /**
   * 隐藏弹出框
   */
  const hidePopup = () => {
    const popupElement = document.getElementById('popup')
    hidePopupUtil(popupElement)
  }

  // ========== 绘制功能方法 ==========

  /**
   * 开始绘制
   * @param {string} type - 绘制类型: 'Point' | 'Polygon'
   * @returns {Promise} 绘制完成的Promise
   */
  const handleStartDraw = (type) => {
    if (disablePopupFn) {
      disablePopupFn()
    }
    
    currentDrawType.value = type
    return startDraw(map.value, drawSource.value, drawInteraction, type).promise
  }

  /**
   * 停止绘制
   */
  const handleStopDraw = () => {
    stopDraw(map.value, drawInteraction)
    disableModify(map.value, modifyInteraction)
    currentDrawType.value = null
    
    if (enablePopupFn) {
      enablePopupFn()
    }
  }

  /**
   * 清除所有绘制的要素
   */
  const handleClearDrawings = () => {
    clearDrawings(drawSource.value, map.value, drawInteraction)
    disableModify(map.value, modifyInteraction)
    currentDrawType.value = null
    
    if (enablePopupFn) {
      enablePopupFn()
    }
  }

  /**
   * 开启编辑模式
   */
  const handleEnableModify = () => {
    if (disablePopupFn) {
      disablePopupFn()
    }
    
    const onExitModify = () => {
      currentDrawType.value = null
      if (enablePopupFn) {
        enablePopupFn()
      }
    }
    
    enableModify(map.value, modifyInteraction, drawSource.value, onExitModify)
    currentDrawType.value = 'modify'
  }

  /**
   * 关闭编辑模式
   */
  const handleDisableModify = () => {
    disableModify(map.value, modifyInteraction)
    currentDrawType.value = null
    
    if (enablePopupFn) {
      enablePopupFn()
    }
  }

  /**
   * 获取所有绘制的要素
   * @returns {Array} 要素数组
   */
  const handleGetDrawnFeatures = () => {
    return getDrawnFeatures(drawSource.value)
  }

  /**
   * 删除指定的绘制要素
   * @param {Object} feature - 要删除的要素
   */
  const handleRemoveDrawnFeature = (feature) => {
    removeDrawnFeature(drawSource.value, feature)
  }

  /**
   * 切换要素可见性
   * @param {Object} feature - 要切换可见性的要素
   */
  const handleToggleFeatureVisibility = (feature) => {
    toggleFeatureVisibility(drawLayer.value, feature)
  }

  /**
   * 高亮显示要素
   * @param {Object} feature - 要高亮的要素
   */
  const handleHighlightFeature = (feature) => {
    highlightFeature(feature)
  }

  /**
   * 清除高亮
   */
  const handleClearHighlight = () => {
    clearHighlight()
  }

  /**
   * 更新要素标签
   * @param {Object} feature - 要素对象
   * @param {string} newLabel - 新标签名
   */
  const handleUpdateFeatureLabel = (feature, newLabel) => {
    updateFeatureLabel(feature, newLabel, drawLayer.value)
  }

  /**
   * 获取要素坐标信息
   * @param {Object} feature - 要素对象
   * @returns {Object} 坐标信息
   */
  const handleGetFeatureCoordinates = (feature) => {
    return getFeatureCoordinates(feature)
  }

  /**
   * 获取要素中心坐标
   * @param {Object} feature - 要素对象
   * @returns {Array} 中心坐标
   */
  const handleGetFeatureCenter = (feature) => {
    return getFeatureCenter(feature)
  }

  return {
    // 基础地图对象
    map,
    baseLayer,
    vectorSource,
    vectorLayer,
    popup,
    
    // 基础地图方法
    initMap,
    changeBaseLayer,
    toggleLayer,
    updateLayerStyle,
    hidePopup,
    
    // 绘制相关状态
    drawSource,
    drawLayer,
    currentDrawType,
    
    // 绘制相关方法
    startDraw: handleStartDraw,
    stopDraw: handleStopDraw,
    clearDrawings: handleClearDrawings,
    enableModify: handleEnableModify,
    disableModify: handleDisableModify,
    getDrawnFeatures: handleGetDrawnFeatures,
    removeDrawnFeature: handleRemoveDrawnFeature,
    toggleFeatureVisibility: handleToggleFeatureVisibility,
    highlightFeature: handleHighlightFeature,
    clearHighlight: handleClearHighlight,
    updateFeatureLabel: handleUpdateFeatureLabel,
    getFeatureCoordinates: handleGetFeatureCoordinates,
    getFeatureCenter: handleGetFeatureCenter
  }
}
