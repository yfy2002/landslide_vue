/**
 * 绘制和编辑功能模块
 * 支持右键保存、同一位置点检测
 */
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Draw from 'ol/interaction/Draw'
import Modify from 'ol/interaction/Modify'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import Polygon from 'ol/geom/Polygon'
import { getCenter } from 'ol/extent'
import { Fill, Stroke, Style, Circle as CircleStyle, Text } from 'ol/style'
import { toLonLat } from 'ol/proj'
import { DRAW_STYLES } from './constants'

// 高亮样式配置
const HIGHLIGHT_STYLE = {
  point: {
    radius: 12,
    fill: 'rgba(0, 255, 255, 0.5)',
    stroke: '#00ffff',
    strokeWidth: 3
  },
  polygon: {
    fill: 'rgba(0, 255, 255, 0.2)',
    stroke: '#00ffff',
    strokeWidth: 3
  }
}

// 当前高亮的要素
let highlightedFeature = null
let highlightLayer = null

/**
 * 创建绘制图层
 * @param {Object} map - 地图对象
 * @returns {Object} { drawSource, drawLayer }
 */
export function createDrawLayer(map) {
  const drawSource = new VectorSource()

  const drawLayer = new VectorLayer({
    source: drawSource,
    style: (feature) => {
      // 如果要素被隐藏，则不显示
      if (feature.get('hidden')) {
        return null
      }
      
      const geometryType = feature.getGeometry().getType()
      
      if (geometryType === 'Point') {
        return createPointStyle(feature)
      } else {
        return createPolygonStyle()
      }
    }
  })

  map.addLayer(drawLayer)

  // 创建高亮图层
  highlightLayer = new VectorLayer({
    source: new VectorSource(),
    style: (feature) => {
      const geometryType = feature.getGeometry().getType()
      
      if (geometryType === 'Point') {
        return new Style({
          image: new CircleStyle({
            radius: HIGHLIGHT_STYLE.point.radius,
            fill: new Fill({ color: HIGHLIGHT_STYLE.point.fill }),
            stroke: new Stroke({ 
              color: HIGHLIGHT_STYLE.point.stroke, 
              width: HIGHLIGHT_STYLE.point.strokeWidth 
            })
          })
        })
      } else {
        return new Style({
          fill: new Fill({ color: HIGHLIGHT_STYLE.polygon.fill }),
          stroke: new Stroke({ 
            color: HIGHLIGHT_STYLE.polygon.stroke, 
            width: HIGHLIGHT_STYLE.polygon.strokeWidth 
          })
        })
      }
    },
    zIndex: 100  // 确保高亮图层在最上层
  })
  map.addLayer(highlightLayer)

  return { drawSource, drawLayer }
}

/**
 * 创建点要素样式
 * @param {Object} feature - 要素对象
 * @returns {Style} 样式对象
 */
function createPointStyle(feature) {
  return new Style({
    image: new CircleStyle({
      radius: DRAW_STYLES.point.radius,
      fill: new Fill({ color: DRAW_STYLES.point.fill }),
      stroke: new Stroke({ 
        color: DRAW_STYLES.point.stroke, 
        width: DRAW_STYLES.point.strokeWidth 
      })
    }),
    text: new Text({
      text: feature.get('label') || '',
      offsetY: -15,
      fill: new Fill({ color: '#fff' }),
      stroke: new Stroke({ color: '#000', width: 2 }),
      font: 'bold 12px sans-serif'
    })
  })
}

/**
 * 创建多边形样式
 * @returns {Style} 样式对象
 */
function createPolygonStyle() {
  return new Style({
    fill: new Fill({ color: DRAW_STYLES.polygonFinished.fill }),
    stroke: new Stroke({ 
      color: DRAW_STYLES.polygonFinished.stroke, 
      width: DRAW_STYLES.polygonFinished.strokeWidth 
    })
  })
}

/**
 * 开始绘制
 * @param {Object} map - 地图对象
 * @param {Object} drawSource - 绘制数据源
 * @param {Object} drawInteractionRef - 绘制交互引用
 * @param {string} type - 绘制类型: 'Point' | 'Polygon'
 * @returns {Object} { drawInteraction, promise }
 */
export function startDraw(map, drawSource, drawInteractionRef, type) {
  // 先停止之前的绘制
  stopDraw(map, drawInteractionRef)

  const drawInteraction = new Draw({
    source: drawSource,
    type: type,
    style: type === 'Point' 
      ? new Style({
          image: new CircleStyle({
            radius: DRAW_STYLES.point.radius,
            fill: new Fill({ color: DRAW_STYLES.point.fill }),
            stroke: new Stroke({ 
              color: DRAW_STYLES.point.stroke, 
              width: DRAW_STYLES.point.strokeWidth 
            })
          })
        })
      : new Style({
          fill: new Fill({ color: DRAW_STYLES.polygon.fill }),
          stroke: new Stroke({ 
            color: DRAW_STYLES.polygon.stroke, 
            width: DRAW_STYLES.polygon.strokeWidth, 
            lineDash: DRAW_STYLES.polygon.lineDash 
          })
        })
  })

  // 记录上一次绘制的坐标（用于同一位置检测）
  // 不要在 drawstart 中记录，因为那会记录当前正在绘制的点的坐标
  let lastDrawCoords = null

  // 右键保存当前绘制状态
  const contextMenuHandler = (e) => {
    if (!drawInteractionRef.value) return
    
    // 阻止默认的右键菜单
    e.preventDefault()
    e.stopPropagation()
    
    try {
      if (type === 'Polygon') {
        // 完成当前正在绘制的多边形
        const sketchFeature = drawInteractionRef.value.sketchFeature_
        if (sketchFeature) {
          const geometry = sketchFeature.getGeometry()
          if (geometry && geometry.getCoordinates) {
            const coords = geometry.getCoordinates()
            if (coords && coords[0] && coords[0].length >= 3) {
              drawInteractionRef.value.finishDrawing()
            }
          }
        }
      }
      // 点绘制时，右键只保存状态（不生成新点）
    } catch (err) {
      console.log('操作失败:', err)
    }
  }

  // 添加右键事件监听
  map.on('contextmenu', contextMenuHandler)
  drawInteraction.contextMenuHandler = contextMenuHandler

  map.addInteraction(drawInteraction)
  drawInteractionRef.value = drawInteraction

  // 返回Promise，在绘制完成时resolve
  const promise = new Promise((resolve) => {
    drawInteraction.on('drawstart', (e) => {
      // 不再在 drawstart 中记录坐标，避免与当前正在绘制的点混淆
    })

    drawInteraction.on('drawend', (event) => {
      const feature = event.feature
      const geometry = feature.getGeometry()
      const coords = geometry.getCoordinates()
      
      // 检查同一位置（仅对点有效）
      if (type === 'Point') {
        // 检查 drawSource 中是否已存在非常接近的点
        const existingPoints = drawSource.getFeatures()
          .filter(f => f !== feature && f.get('type') === 'Point' && f.getGeometry())
          .map(f => f.getGeometry().getCoordinates())
        
        // 检查是否有与现有点距离过近的点
        for (const existingCoords of existingPoints) {
          const distance = Math.sqrt(
            Math.pow(coords[0] - existingCoords[0], 2) +
            Math.pow(coords[1] - existingCoords[1], 2)
          )
          
          // 距离小于阈值（0.01），视为同一位置
          if (distance < 0.01) {
            drawSource.removeFeature(feature)
            // 即使移除了要素，也要 resolve Promise 以便触发 UI 更新
            resolve({
              feature: null,  // 返回 null 表示要素被移除
              geometry,
              coordinates: coords,
              removed: true
            })
            return
          }
        }
        
        // 更新 lastDrawCoords 为当前点
        lastDrawCoords = coords
      }
      
      // 先设置类型属性，确保计数正确
      feature.set('type', type)
      
      // 计算已有同类型要素数量
      const features = drawSource.getFeatures()
      const existingCount = features.filter(f => 
        f !== feature && f.get('type') === type
      ).length
      
      // 设置标签
      if (type === 'Point') {
        feature.set('label', `点${existingCount + 1}`)
      } else {
        feature.set('label', `多边形${existingCount + 1}`)
      }

      resolve({
        feature,
        geometry,
        coordinates: coords
      })
    })
  })

  return { drawInteraction, promise }
}

/**
 * 停止绘制
 * @param {Object} map - 地图对象
 * @param {Object} drawInteractionRef - 绘制交互引用
 */
export function stopDraw(map, drawInteractionRef) {
  if (drawInteractionRef.value) {
    if (drawInteractionRef.value.contextMenuHandler) {
      map.un('contextmenu', drawInteractionRef.value.contextMenuHandler)
    }
    map.removeInteraction(drawInteractionRef.value)
    drawInteractionRef.value = null
  }
}

/**
 * 清除所有绘制的要素
 * @param {Object} drawSource - 绘制数据源
 * @param {Object} map - 地图对象
 * @param {Object} drawInteractionRef - 绘制交互引用
 */
export function clearDrawings(drawSource, map, drawInteractionRef) {
  if (drawSource) {
    drawSource.clear()
  }
  stopDraw(map, drawInteractionRef)
}

/**
 * 开启编辑模式
 * @param {Object} map - 地图对象
 * @param {Object} modifyInteractionRef - 编辑交互引用
 * @param {Object} drawSource - 绘制数据源
 * @param {Function} onExit - 退出编辑模式的回调函数
 * @returns {Object} modifyInteraction
 */
export function enableModify(map, modifyInteractionRef, drawSource, onExit) {
  stopDraw(map, modifyInteractionRef)
  
  if (!modifyInteractionRef.value) {
    const modifyInteraction = new Modify({
      source: drawSource
    })

    // 右键保存并退出编辑模式
    const contextMenuHandler = (evt) => {
      if (modifyInteractionRef.value) {
        evt.preventDefault()
        evt.stopPropagation()
        
        disableModify(map, modifyInteractionRef)
        if (onExit) {
          onExit()
        }
      }
    }
    
    map.on('contextmenu', contextMenuHandler)
    modifyInteraction.contextMenuHandler = contextMenuHandler

    map.addInteraction(modifyInteraction)
    modifyInteractionRef.value = modifyInteraction
    
    return modifyInteraction
  }
  
  return modifyInteractionRef.value
}

/**
 * 关闭编辑模式
 * @param {Object} map - 地图对象
 * @param {Object} modifyInteractionRef - 编辑交互引用
 */
export function disableModify(map, modifyInteractionRef) {
  if (modifyInteractionRef.value) {
    if (modifyInteractionRef.value.contextMenuHandler) {
      map.un('contextmenu', modifyInteractionRef.value.contextMenuHandler)
    }
    map.removeInteraction(modifyInteractionRef.value)
    modifyInteractionRef.value = null
  }
}

/**
 * 获取所有绘制的要素
 * @param {Object} drawSource - 绘制数据源
 * @returns {Array} 要素数组
 */
export function getDrawnFeatures(drawSource) {
  if (!drawSource) return []
  
  return drawSource.getFeatures().map(feature => ({
    id: feature.getId() || feature.ol_uid,
    type: feature.get('type'),
    label: feature.get('label'),
    coordinates: feature.getGeometry().getCoordinates(),
    feature
  }))
}

/**
 * 删除指定的绘制要素
 * @param {Object} drawSource - 绘制数据源
 * @param {Object} feature - 要删除的要素
 */
export function removeDrawnFeature(drawSource, feature) {
  if (drawSource && feature) {
    drawSource.removeFeature(feature)
  }
}

/**
 * 切换要素可见性
 * @param {Object} drawLayer - 绘制图层
 * @param {Object} feature - 要切换可见性的要素
 */
export function toggleFeatureVisibility(drawLayer, feature) {
  if (drawLayer && feature) {
    const hidden = !feature.get('hidden')
    feature.set('hidden', hidden)
    drawLayer.changed()
  }
}

/**
 * 获取要素可见性
 * @param {Object} feature - 要素对象
 * @returns {Boolean} 是否可见
 */
export function isFeatureVisible(feature) {
  return !feature.get('hidden')
}

/**
 * 高亮显示指定要素
 * @param {Object} feature - 要高亮的要素
 */
export function highlightFeature(feature) {
  // 先清除之前的高亮
  clearHighlight()
  
  if (!feature || !highlightLayer) return
  
  highlightedFeature = feature
  
  // 创建高亮要素的克隆
  const clone = feature.clone()
  clone.setId('highlight_' + (feature.getId() || feature.ol_uid))
  
  highlightLayer.getSource().addFeature(clone)
}

/**
 * 清除高亮
 */
export function clearHighlight() {
  if (highlightLayer && highlightLayer.getSource()) {
    highlightLayer.getSource().clear()
  }
  highlightedFeature = null
}

/**
 * 获取当前高亮的要素
 * @returns {Object|null} 当前高亮的要素
 */
export function getHighlightedFeature() {
  return highlightedFeature
}

/**
 * 更新要素标签
 * @param {Object} feature - 要素对象
 * @param {string} newLabel - 新标签名
 * @param {Object} drawLayer - 绘制图层（用于刷新显示）
 */
export function updateFeatureLabel(feature, newLabel, drawLayer) {
  if (feature && newLabel) {
    feature.set('label', newLabel)
    if (drawLayer) {
      drawLayer.changed()
    }
  }
}

/**
 * 获取要素的坐标信息（经纬度格式）
 * @param {Object} feature - 要素对象
 * @returns {Object} 坐标信息
 */
export function getFeatureCoordinates(feature) {
  if (!feature) return null
  
  const geometry = feature.getGeometry()
  if (!geometry) return null
  
  const type = feature.get('type')
  const coords = geometry.getCoordinates()
  
  if (type === 'Point') {
    // 点坐标转换为经纬度
    const lonLat = toLonLat(coords)
    return {
      type: 'Point',
      longitude: lonLat[0].toFixed(6),
      latitude: lonLat[1].toFixed(6),
      rawCoordinates: coords
    }
  } else if (type === 'Polygon') {
    // 多边形顶点坐标转换为经纬度
    const rings = coords[0] // 外环
    const vertices = rings.map((coord, index) => {
      const lonLat = toLonLat(coord)
      return {
        index: index + 1,
        longitude: lonLat[0].toFixed(6),
        latitude: lonLat[1].toFixed(6),
        rawCoordinates: coord
      }
    })
    return {
      type: 'Polygon',
      vertexCount: vertices.length - 1, // 最后一个点与第一个点相同
      vertices: vertices.slice(0, -1), // 移除最后一个重复的点
      rawCoordinates: coords
    }
  }
  
  return null
}

/**
 * 获取要素的中心坐标（用于定位）
 * @param {Object} feature - 要素对象
 * @returns {Array} 中心坐标 [x, y]
 */
export function getFeatureCenter(feature) {
  if (!feature) return null
  
  const geometry = feature.getGeometry()
  const type = feature.get('type')
  
  if (type === 'Point') {
    return geometry.getCoordinates()
  } else if (type === 'Polygon') {
    // 使用范围中心点
    const extent = geometry.getExtent()
    return getCenter(extent)
  }
  
  return null
}
