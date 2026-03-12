/**
 * 矢量图层管理模块
 */
import { shallowRef } from 'vue'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import GeoJSON from 'ol/format/GeoJSON'
import { Fill, Stroke, Style } from 'ol/style'
import { bbox as bboxStrategy } from 'ol/loadingstrategy'
import { MAP_PROJECTION, DATA_PROJECTION } from './constants'
import { workspace, layerName, colors } from '../../utils/config'

/**
 * 创建矢量图层
 * @returns {Object} { vectorSource, vectorLayer }
 */
export function createVectorLayer() {
  // 配置 GeoJSON 格式
  const geoJsonFormat = new GeoJSON()

  const vectorSource = new VectorSource({
    format: geoJsonFormat,
    url: function (extent) {
      // WFS 请求参数
      return '/geoserver/wfs?service=WFS&version=1.1.0&request=GetFeature&typeName='
        + workspace + ':' + layerName
        + '&outputFormat=application/json'
        + '&srsname=' + DATA_PROJECTION
        + '&bbox=' + extent.join(',') + ',' + MAP_PROJECTION
    },
    strategy: bboxStrategy
  })

  // 监听添加要素事件
  vectorSource.on('addfeature', (e) => {
    const f = e.feature
    let fid = f.getId() || f.get('fid') || f.get('id')
    if (!fid) fid = 'unknown_' + Math.random().toString(36).substr(2, 8)
    f.set('fid', String(fid))
  })

  const vectorLayer = new VectorLayer({
    source: vectorSource,
    style: new Style({
      fill: new Fill({ color: 'rgba(128,128,128,0.5)' }),
      stroke: new Stroke({ color: '#333', width: 1 })
    })
  })

  return { vectorSource, vectorLayer }
}

/**
 * 切换矢量图层可见性
 * @param {Object} vectorLayer - 矢量图层
 * @param {boolean} visible - 可见性
 */
export function toggleVectorLayer(vectorLayer, visible) {
  if (vectorLayer) {
    vectorLayer.setVisible(visible)
  }
}

/**
 * 更新矢量图层样式
 * @param {Object} vectorLayer - 矢量图层
 * @param {Object} vectorSource - 矢量数据源
 * @param {Array} results - 计算结果数组
 */
export function updateVectorLayerStyle(vectorLayer, vectorSource, results) {
  const features = vectorSource.getFeatures()
  const fidMap = new Map()
  features.forEach(f => {
    const fid = f.getId() || f.get('fid')
    if (fid) fidMap.set(String(fid), f)
  })

  results.forEach(item => {
    const f = fidMap.get(String(item.fid))
    if (f) {
      f.set('risk', item.risk)
      f.set('colorCode', item.colorCode)
    }
  })

  // 更新图层样式
  vectorLayer.setStyle((f) => {
    const code = f.get('colorCode')
    return new Style({
      fill: new Fill({ color: colors[code] || colors[0] }),
      stroke: new Stroke({ color: '#1e293b', width: 1.2 })
    })
  })
}
