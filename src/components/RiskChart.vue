<template>
  <div id="chart-panel">
    <!-- 标签切换 -->
    <div class="tabs-header">
      <button
        :class="{ active: activeTab === 'risk' }"
        @click="activeTab = 'risk'"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
        </svg>
        风险等级分布
      </button>
      <button
        :class="{ active: activeTab === 'draw' }"
        @click="activeTab = 'draw'"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        图像绘制
      </button>
    </div>

    <!-- 风险等级分布内容 -->
    <div v-if="activeTab === 'risk'" id="chart-rows">
      <div
        v-for="item in chartData"
        :key="item.code"
        class="chart-row"
      >
        <span class="level-color" :style="{ background: item.color }"></span>
        <span class="level-label">{{ item.name }}</span>
        <span class="level-count">{{ item.count }}</span>
        <div class="bar-container">
          <div
            class="bar-fill"
            :style="{ width: item.percent + '%', background: item.color }"
          ></div>
        </div>
        <span class="level-percent">{{ item.percent }}%</span>
      </div>
    </div>

    <!-- 绘制要素内容 -->
    <DrawFeaturesList
      v-else
      :features="drawFeatures"
      :featureCoords="selectedFeatureCoords"
      @toggleVisibility="onToggleVisibility"
      @deleteFeature="onDeleteFeature"
      @selectFeature="onSelectFeature"
      @closeDetail="onCloseDetail"
      @updateLabel="onUpdateLabel"
      @locateFeature="onLocateFeature"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import DrawFeaturesList from './DrawFeaturesList.vue'

defineProps({
  chartData: {
    type: Array,
    default: () => []
  },
  drawFeatures: {
    type: Array,
    default: () => []
  },
  selectedFeatureCoords: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['toggleVisibility', 'deleteFeature', 'selectFeature', 'closeDetail', 'updateLabel', 'locateFeature'])

const activeTab = ref('risk')

function onToggleVisibility(feature) {
  emit('toggleVisibility', feature)
}

function onDeleteFeature(feature) {
  emit('deleteFeature', feature)
}

function onSelectFeature(feature) {
  emit('selectFeature', feature)
}

function onCloseDetail() {
  emit('closeDetail')
}

function onUpdateLabel(feature, newLabel) {
  emit('updateLabel', feature, newLabel)
}

function onLocateFeature(feature) {
  emit('locateFeature', feature)
}
</script>

<style scoped>
#chart-panel {
  flex: 1;
  background: linear-gradient(135deg, rgba(30, 58, 95, 0.8), rgba(20, 41, 82, 0.9));
  border-radius: 16px;
  padding: 20px 24px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  min-width: 320px;
  display: flex;
  flex-direction: column;
}

.tabs-header {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(59, 130, 246, 0.2);
}

.tabs-header button {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 12px;
  border: none;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  background: rgba(15, 23, 42, 0.6);
  color: #94a3b8;
  transition: all 0.2s;
}

.tabs-header button svg {
  width: 16px;
  height: 16px;
}

.tabs-header button:hover:not(.active) {
  background: rgba(255, 255, 255, 0.05);
  color: #e2e8f0;
}

.tabs-header button.active {
  background: linear-gradient(135deg, #3b82f6, #06b6d4);
  color: #fff;
  box-shadow: 0 2px 8px rgba(59, 130, 246, 0.3);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(59, 130, 246, 0.2);
}

.panel-header svg {
  width: 20px;
  height: 20px;
  color: #3b82f6;
}

.panel-header span {
  font-size: 1rem;
  font-weight: 600;
  color: #fff;
  letter-spacing: 0.5px;
}

#chart-rows {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.chart-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.level-color {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
  box-shadow: 0 0 8px currentColor;
}

.level-label {
  width: 50px;
  font-size: 0.85rem;
  font-weight: 500;
  color: #e2e8f0;
}

.level-count {
  width: 36px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #fff;
  text-align: right;
}

.bar-container {
  flex: 1;
  height: 16px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  width: 0%;
  transition: width 0.4s ease;
  border-radius: 8px;
}

.level-percent {
  width: 45px;
  font-size: 0.8rem;
  color: #94a3b8;
  text-align: right;
}

@media (max-width: 1200px) {
  #chart-panel {
    min-width: 100%;
  }
}
</style>
