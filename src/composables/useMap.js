// 地图相关Composable
import { ref, onMounted, shallowRef } from 'vue'
import Map from 'ol/Map'
import View from 'ol/View'
import TileLayer from 'ol/layer/Tile'
import XYZ from 'ol/source/XYZ'
import { fromLonLat } from 'ol/proj'
import ScaleLine from 'ol/control/ScaleLine'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import GeoJSON from 'ol/format/GeoJSON'
import { Fill, Stroke, Style } from 'ol/style'
import { bbox as bboxStrategy } from 'ol/loadingstrategy'
import Overlay from 'ol/Overlay'
import { workspace, layerName, colors, levelNames } from '../utils/config'

export function useMap(targetId) {
  const map = shallowRef(null)
  const vectorSource = shallowRef(null)
  const vectorLayer = shallowRef(null)
  const popup = shallowRef(null)

  const initMap = () => {
    const amapSource = new XYZ({
      url: 'http://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}',
      attributions: '© 高德地图'
    })

    map.value = new Map({
      target: targetId,
      layers: [new TileLayer({ source: amapSource })],
      view: new View({
        projection: 'EPSG:3857',
        center: fromLonLat([114.3, 30.5]),
        zoom: 7
      })
    })

    // 添加比例尺控件
    const scaleLine = new ScaleLine({
      units: 'metric',
      bar: true,
      steps: 4,
      text: true,
      minWidth: 140
    })
    map.value.addControl(scaleLine)

    // 创建矢量图层
    createVectorLayer()

    // 初始化弹出框
    initPopup()
  }

  const createVectorLayer = () => {
    vectorSource.value = new VectorSource({
      format: new GeoJSON(),
      url: function (extent) {
        return '/geoserver/wfs?service=WFS&version=1.1.0&request=GetFeature&typeName='
          + workspace + ':' + layerName + '&outputFormat=application/json&srsname=EPSG:3857&bbox='
          + extent.join(',') + ',EPSG:3857'
      },
      strategy: bboxStrategy
    })

    // 监听添加要素事件
    vectorSource.value.on('addfeature', (e) => {
      const f = e.feature
      let fid = f.getId() || f.get('fid') || f.get('id')
      if (!fid) fid = 'unknown_' + Math.random().toString(36).substr(2, 8)
      f.set('fid', String(fid))
    })

    vectorLayer.value = new VectorLayer({
      source: vectorSource.value,
      style: new Style({
        fill: new Fill({ color: 'rgba(128,128,128,0.5)' }),
        stroke: new Stroke({ color: '#333', width: 1 })
      })
    })

    map.value.addLayer(vectorLayer.value)
  }

  const initPopup = () => {
    const popupElement = document.getElementById('popup')
    const contentElement = document.getElementById('popup-content')

    popup.value = new Overlay({
      element: popupElement,
      positioning: 'bottom-center',
      stopEvent: true
    })
    map.value.addOverlay(popup.value)

    map.value.on('singleclick', (evt) => {
      const feature = map.value.forEachFeatureAtPixel(evt.pixel, f => f)
      if (feature) {
        const props = feature.getProperties()
        const fid = feature.getId() || props.fid || '未知'
        let coef = props['降雨影响系数'] ?? props.rainfall_coefficient
        if (typeof coef === 'number') {
          coef = coef.toFixed(3)
        } else {
          coef = coef !== undefined ? coef : '无'
        }

        let shap = props['条件因子SHAP之和'] ?? props.shap_sum
        if (typeof shap === 'number') {
          shap = shap.toFixed(3)
        } else {
          shap = shap !== undefined ? shap : '无'
        }

        const risk = props.risk !== undefined ? props.risk.toFixed(3) : '未计算'
        const colorCode = props.colorCode || 1
        const levelNameText = levelNames[colorCode] || '未知'

        contentElement.innerHTML = `
          <p><strong>要素ID</strong> <span>${fid}</span></p>
          <p><strong>降雨影响系数</strong> <span>${coef}</span></p>
          <p><strong>条件因子SHAP之和</strong> <span>${shap}</span></p>
          <p><strong>风险指数</strong> <span>${risk}</span></p>
          <p><strong>风险等级</strong> <span class="risk-level-${colorCode}">${levelNameText}</span></p>
        `
        popup.value.setPosition(evt.coordinate)
        popupElement.style.display = 'block'
      } else {
        popupElement.style.display = 'none'
      }
    })
  }

  const toggleLayer = (visible) => {
    if (vectorLayer.value) {
      vectorLayer.value.setVisible(visible)
    }
  }

  const updateLayerStyle = (results) => {
    const features = vectorSource.value.getFeatures()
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
    vectorLayer.value.setStyle((f) => {
      const code = f.get('colorCode')
      return new Style({
        fill: new Fill({ color: colors[code] || colors[0] }),
        stroke: new Stroke({ color: '#1e293b', width: 1.2 })
      })
    })
  }

  const hidePopup = () => {
    const popupElement = document.getElementById('popup')
    if (popupElement) {
      popupElement.style.display = 'none'
    }
  }

  return {
    map,
    vectorSource,
    vectorLayer,
    initMap,
    toggleLayer,
    updateLayerStyle,
    hidePopup
  }
}
