/**
 * 底图管理模块
 */
import { shallowRef } from 'vue'
import TileLayer from 'ol/layer/Tile'
import XYZ from 'ol/source/XYZ'
import { MAP_PROJECTION } from './constants'

// 底图配置
export const baseLayerConfigs = {
  // 矢量地图（高德街道图）
  vector: {
    url: 'http://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}',
    name: '矢量地图'
  },
  // 卫星地图（高德卫星图）
  satellite: {
    url: 'http://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
    name: '卫星影像'
  }
}

/**
 * 创建底图
 * @param {string} type - 底图类型: 'vector' | 'satellite'
 * @returns {TileLayer} 底图图层对象
 */
export function createBaseLayer(type = 'vector') {
  const config = baseLayerConfigs[type]
  if (!config) {
    console.warn(`未知的底图类型: ${type}, 使用默认矢量地图`)
    type = 'vector'
  }

  return new TileLayer({
    source: new XYZ({
      url: baseLayerConfigs[type].url,
      attributions: '© 高德地图',
      projection: MAP_PROJECTION
    })
  })
}

/**
 * 切换底图
 * @param {Object} map - 地图对象
 * @param {Object} baseLayerRef - 当前底图图层引用
 * @param {string} type - 目标底图类型
 * @returns {TileLayer} 新的底图图层
 */
export function changeBaseLayer(map, baseLayerRef, type) {
  const config = baseLayerConfigs[type]
  if (!config || !map) {
    console.warn('切换底图失败: 无效的地图或类型')
    return null
  }

  // 移除旧底图
  if (baseLayerRef.value) {
    map.removeLayer(baseLayerRef.value)
  }

  // 创建新底图
  const newBaseLayer = createBaseLayer(type)
  baseLayerRef.value = newBaseLayer

  // 添加新底图到底层
  map.getLayers().insertAt(0, newBaseLayer)

  return newBaseLayer
}
