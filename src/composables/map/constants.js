/**
 * 地图核心配置常量
 */

// 投影配置
export const MAP_PROJECTION = 'EPSG:3857' // 地图视图投影（底图使用的坐标系）
export const DATA_PROJECTION = 'EPSG:32649' // WFS 数据投影（用于 WFS 请求参数）

// 地图视图中心点
export const CENTER_LON = 109.05 // 经度
export const CENTER_LAT = 31.0 // 纬度
export const DEFAULT_ZOOM = 9 // 默认缩放级别

// 绘制样式配置
export const DRAW_STYLES = {
  point: {
    radius: 8,
    fill: '#e74c3c',
    stroke: '#fff',
    strokeWidth: 2
  },
  polygon: {
    fill: 'rgba(52, 152, 219, 0.3)',
    stroke: '#3498db',
    strokeWidth: 2,
    lineDash: [5, 5]
  },
  polygonFinished: {
    fill: 'rgba(52, 152, 219, 0.3)',
    stroke: '#3498db',
    strokeWidth: 2
  }
}
