# 地图模块说明

## 概述

本目录包含地图相关的所有功能模块，采用模块化设计，便于维护和扩展。

## 文件结构

```
composables/
├── useMap.js          # 地图主 Composable，组合所有功能模块
├── map/
│   ├── constants.js   # 地图核心配置常量
│   ├── baseLayer.js   # 底图管理模块
│   ├── vectorLayer.js # 矢量图层管理模块
│   ├── popup.js       # 弹出框功能模块
│   └── draw.js        # 绘制和编辑功能模块
└── README.md          # 本说明文档
```

## 各模块说明

### constants.js - 核心配置常量

包含所有地图相关的配置常量：

- **MAP_PROJECTION**: 地图视图投影坐标系（EPSG:3857）
- **DATA_PROJECTION**: WFS 数据投影坐标系（EPSG:32649）
- **CENTER_LON/CENTER_LAT**: 地图默认中心点坐标
- **DEFAULT_ZOOM**: 默认缩放级别
- **DRAW_STYLES**: 绘制样式配置（点、多边形）

### baseLayer.js - 底图管理模块

负责底图的创建和切换：

- `createBaseLayer(type)` - 创建底图图层
- `changeBaseLayer(map, baseLayerRef, type)` - 切换底图类型

支持的底图类型：
- `vector` - 高德矢量地图
- `satellite` - 高德卫星地图

### vectorLayer.js - 矢量图层管理模块

负责矢量图层的创建和管理：

- `createVectorLayer()` - 创建矢量图层
- `toggleVectorLayer(vectorLayer, visible)` - 切换图层可见性
- `updateVectorLayerStyle(vectorLayer, vectorSource, results)` - 更新图层样式

功能：
- 从 GeoServer WFS 服务加载 GeoJSON 数据
- 根据风险评估结果动态更新要素样式
- 支持通过 bbox 策略进行数据加载

### popup.js - 弹出框功能模块

负责地图弹出框的显示和管理：

- `initPopup(map)` - 初始化弹出框
- `showPopup(feature, coordinate)` - 显示弹出框
- `hidePopup(popupElement)` - 隐藏弹出框

显示内容：
- 要素 ID
- 降雨影响系数
- 条件因子 SHAP 之和
- 风险指数
- 风险等级

### draw.js - 绘制和编辑功能模块

负责地图上的绘制和编辑功能：

- `createDrawLayer(map)` - 创建绘制图层
- `startDraw(map, drawSource, drawInteractionRef, type)` - 开始绘制
- `stopDraw(map, drawInteractionRef)` - 停止绘制
- `clearDrawings(drawSource, map, drawInteractionRef)` - 清除所有绘制
- `enableModify(map, modifyInteractionRef, drawSource)` - 开启编辑模式
- `disableModify(map, modifyInteractionRef)` - 关闭编辑模式
- `getDrawnFeatures(drawSource)` - 获取所有绘制的要素
- `removeDrawnFeature(drawSource, feature)` - 删除指定要素

支持的绘制类型：
- `Point` - 坐标点
- `Polygon` - 多边形

交互行为：
- **同一位置检测**：绘制点时，同一位置（距离小于阈值）不会重复添加点
- **右键保存**：
  - 绘制点时：右键保存当前绘制状态（不生成新点）
  - 绘制多边形时：右键完成当前多边形（至少需要3个顶点，不添加新顶点）
  - 编辑模式时：右键保存当前编辑并退出

编辑功能：
- 支持拖动修改已绘制图形的顶点
- 右键保存并退出编辑模式

### useMap.js - 主入口

组合所有模块功能，提供统一的接口：

**基础地图对象：**
- `map` - 地图实例
- `baseLayer` - 底图图层
- `vectorSource` - 矢量数据源
- `vectorLayer` - 矢量图层
- `popup` - 弹出框

**基础地图方法：**
- `initMap()` - 初始化地图
- `changeBaseLayer(type)` - 切换底图
- `toggleLayer(visible)` - 切换图层可见性
- `updateLayerStyle(results)` - 更新图层样式
- `hidePopup()` - 隐藏弹出框

**绘制相关状态：**
- `drawSource` - 绘制数据源
- `drawLayer` - 绘制图层
- `currentDrawType` - 当前绘制类型

**绘制相关方法：**
- `startDraw(type)` - 开始绘制
- `stopDraw()` - 停止绘制
- `clearDrawings()` - 清除所有绘制
- `enableModify()` - 开启编辑模式
- `disableModify()` - 关闭编辑模式
- `getDrawnFeatures()` - 获取所有绘制的要素
- `removeDrawnFeature(feature)` - 删除指定要素

## 使用示例

```javascript
import { useMap } from '@/composables/useMap'

const {
  map,
  initMap,
  changeBaseLayer,
  startDraw,
  clearDrawings
} = useMap('map')

// 初始化地图
initMap()

// 切换底图
changeBaseLayer('satellite')

// 开始绘制多边形
await startDraw('Polygon')

// 清除所有绘制
clearDrawings()
```

## 依赖说明

- **OpenLayers**: 核心地图库
- **Vue 3 Composition API**: 响应式状态管理
- **Pinia**: 全局状态管理（部分功能）

## 注意事项

1. 所有投影转换都使用 `ol/proj` 模块
2. 样式配置集中在 `constants.js` 中，便于统一修改
3. 绘制功能与矢量图层分离，避免相互干扰
4. 弹出框使用 Overlay 实现，性能优于 DOM 操作

## 扩展指南

如需添加新功能，建议：

1. 在 `map/` 目录下创建新的模块文件
2. 在 `useMap.js` 中导入并组合新模块
3. 更新此 README 文档说明新功能

示例：添加测距功能

```javascript
// map/measure.js
export function createMeasureInteraction(map) {
  // 实现测距逻辑
}

// useMap.js
import { createMeasureInteraction } from './map/measure'

const startMeasure = () => createMeasureInteraction(map.value)
```

## 版本历史

- v1.0 - 初始版本，实现基础地图功能
- v1.1 - 添加绘制和编辑功能
- v2.0 - 模块化重构，拆分为多个独立模块
- v2.1 - 优化交互体验：右键保存、同一位置检测
