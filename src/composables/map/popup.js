/**
 * 弹出框功能模块
 */
import Overlay from 'ol/Overlay'
import { levelNames } from '../../utils/config'

/**
 * 初始化弹出框
 * @param {Object} map - 地图对象
 * @param {Object} options - 配置选项
 * @param {Object} options.vectorLayer - 矢量图层（WFS数据）
 * @param {Object} options.drawLayer - 绘制图层
 * @param {Function} options.getDrawState - 获取当前绘制状态的函数
 * @returns {Object} { popup, showPopup, hidePopup }
 */
export function initPopup(map, options = {}) {
  const popupElement = document.getElementById('popup')
  const contentElement = document.getElementById('popup-content')

  if (!popupElement || !contentElement) {
    console.warn('弹出框元素未找到')
    return { popup: null, showPopup: () => {}, hidePopup: () => {}, disablePopup: () => {}, enablePopup: () => {} }
  }

  const popup = new Overlay({
    element: popupElement,
    positioning: 'bottom-center',
    stopEvent: true
  })
  map.addOverlay(popup)

  // 弹出框是否启用（绘制时禁用）
  let isPopupEnabled = true

  // 解构配置选项
  const { vectorLayer, drawLayer, getDrawState } = options

  // 监听单击事件
  map.on('singleclick', (evt) => {
    // 如果弹出框被禁用，则不处理
    if (!isPopupEnabled) {
      return
    }

    // 如果正在绘制或编辑，则不显示弹出框
    const drawState = getDrawState ? getDrawState() : null
    if (drawState && drawState !== null) {
      hidePopup(popupElement)
      return
    }

    // 查找点击位置的要素
    const feature = map.forEachFeatureAtPixel(evt.pixel, (f, layer) => {
      // 只返回矢量图层的要素，过滤掉绘制图层
      if (vectorLayer && layer === vectorLayer) {
        return f
      }
      // 如果没有指定图层过滤，则返回所有要素（排除绘制图层）
      if (!vectorLayer && (!drawLayer || layer !== drawLayer)) {
        return f
      }
      return null
    })

    if (feature) {
      showPopup(feature, evt.coordinate, popup, popupElement, contentElement)
    } else {
      hidePopup(popupElement)
    }
  })

  /**
   * 禁用弹出框（绘制时使用）
   */
  const disablePopup = () => {
    isPopupEnabled = false
    hidePopup(popupElement)
  }

  /**
   * 启用弹出框
   */
  const enablePopup = () => {
    isPopupEnabled = true
  }

  return {
    popup,
    showPopup: (feature, coordinate) => showPopup(feature, coordinate, popup, popupElement, contentElement),
    hidePopup: () => hidePopup(popupElement),
    disablePopup,
    enablePopup
  }
}

/**
 * 显示弹出框
 * @param {Object} feature - 要素对象
 * @param {Array} coordinate - 坐标
 * @param {Object} popup - Overlay对象
 * @param {HTMLElement} popupElement - 弹出框DOM元素
 * @param {HTMLElement} contentElement - 内容DOM元素
 */
function showPopup(feature, coordinate, popup, popupElement, contentElement) {
  const props = feature.getProperties()
  const fid = feature.getId() || props.fid || '未知'
  
  // 降雨影响系数
  let coef = props['降雨影响系数'] ?? props.rainfall_coefficient
  if (typeof coef === 'number') {
    coef = coef.toFixed(3)
  } else {
    coef = coef !== undefined ? coef : '无'
  }

  // 条件因子SHAP之和
  let shap = props['条件因子SHAP之和'] ?? props.shap_sum
  if (typeof shap === 'number') {
    shap = shap.toFixed(3)
  } else {
    shap = shap !== undefined ? shap : '无'
  }

  // 风险指数
  const risk = props.risk !== undefined ? props.risk.toFixed(3) : '未计算'
  
  // 风险等级
  const colorCode = props.colorCode || 1
  const levelNameText = levelNames[colorCode] || '未知'

  contentElement.innerHTML = `
    <p><strong>要素ID</strong> <span>${fid}</span></p>
    <p><strong>降雨影响系数</strong> <span>${coef}</span></p>
    <p><strong>条件因子SHAP之和</strong> <span>${shap}</span></p>
    <p><strong>风险指数</strong> <span>${risk}</span></p>
    <p><strong>风险等级</strong> <span class="risk-level-${colorCode}">${levelNameText}</span></p>
  `
  
  popup.setPosition(coordinate)
  popupElement.style.display = 'block'
}

/**
 * 隐藏弹出框
 * @param {HTMLElement} popupElement - 弹出框DOM元素
 */
export function hidePopup(popupElement) {
  if (popupElement) {
    popupElement.style.display = 'none'
  }
}
