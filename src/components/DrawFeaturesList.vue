<template>
  <div id="draw-features-panel">
    <!-- 要素列表视图 -->
    <div v-if="!selectedFeature" class="list-view">
      <div class="panel-header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <span>绘制要素</span>
        <span class="feature-count">({{ features.length }})</span>
      </div>

      <div v-if="features.length === 0" class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
          <circle cx="12" cy="10" r="3"/>
        </svg>
        <p>暂无绘制要素</p>
        <p class="hint">使用绘制工具在地图上添加标记点或多边形</p>
      </div>

      <div v-else class="features-list">
        <div
          v-for="feature in features"
          :key="feature.id"
          class="feature-item"
          :class="{ hidden: feature.hidden, highlighted: feature.highlighted }"
          @click="selectFeature(feature)"
        >
          <div class="feature-icon">
            <svg v-if="feature.type === 'Point'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 22 8.5 22 15.5 12 22 2 15.5 2 8.5 12 2"/>
            </svg>
          </div>

          <div class="feature-info">
            <div class="feature-label">{{ feature.label }}</div>
            <div class="feature-type">{{ feature.type === 'Point' ? '坐标点' : '多边形' }}</div>
          </div>

          <div class="feature-actions">
            <button
              class="action-btn"
              :class="{ active: !feature.hidden }"
              :title="feature.hidden ? '显示' : '隐藏'"
              @click.stop="toggleVisibility(feature)"
            >
              <svg v-if="!feature.hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            </button>
            <button
              class="action-btn delete"
              title="删除"
              @click.stop="deleteFeature(feature)"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 要素详情视图 -->
    <div v-else-if="selectedFeature" class="detail-view">
      <div class="panel-header">
        <button class="back-btn" @click="closeDetail">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        <span>要素详情</span>
      </div>

      <div class="detail-content">
        <!-- 名称编辑 -->
        <div class="detail-section">
          <label class="section-label">名称</label>
          <div class="name-edit">
            <input
              type="text"
              v-model="editingLabel"
              placeholder="输入要素名称"
            />
            <button class="save-btn" @click="saveLabel">保存</button>
          </div>
        </div>

        <!-- 类型信息 -->
        <div class="detail-section">
          <label class="section-label">类型</label>
          <div class="type-badge" :class="selectedFeature.type?.toLowerCase()">
            {{ selectedFeature.type === 'Point' ? '坐标点' : (selectedFeature.type === 'Polygon' ? '多边形' : '未知') }}
          </div>
        </div>

        <!-- 坐标信息 -->
        <div class="detail-section">
          <label class="section-label">坐标信息</label>
          
          <!-- 无坐标信息提示 -->
          <div v-if="!featureCoords" class="coords-info empty-hint">
            坐标信息加载中或不可用
          </div>
          
          <!-- 点坐标 -->
          <div v-else-if="selectedFeature.type === 'Point'" class="coords-info">
            <div class="coord-item">
              <span class="coord-label">经度</span>
              <span class="coord-value">{{ featureCoords.longitude }}</span>
            </div>
            <div class="coord-item">
              <span class="coord-label">纬度</span>
              <span class="coord-value">{{ featureCoords.latitude }}</span>
            </div>
          </div>

          <!-- 多边形顶点坐标 -->
          <div v-else-if="selectedFeature.type === 'Polygon'" class="coords-info">
            <div class="vertex-count">
              共 {{ featureCoords.vertexCount }} 个顶点
            </div>
            <div class="vertices-list">
              <div
                v-for="vertex in featureCoords.vertices"
                :key="vertex.index"
                class="vertex-item"
              >
                <span class="vertex-index">顶点 {{ vertex.index }}</span>
                <span class="vertex-coords">
                  {{ vertex.longitude }}, {{ vertex.latitude }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="detail-actions">
          <button class="detail-btn locate" @click="locateFeature">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <circle cx="12" cy="12" r="3"/>
              <line x1="12" y1="2" x2="12" y2="6"/>
              <line x1="12" y1="18" x2="12" y2="22"/>
              <line x1="2" y1="12" x2="6" y2="12"/>
              <line x1="18" y1="12" x2="22" y2="12"/>
            </svg>
            定位
          </button>
          <button class="detail-btn delete" @click="deleteCurrentFeature">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
            删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  features: {
    type: Array,
    default: () => []
  },
  featureCoords: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['toggleVisibility', 'deleteFeature', 'selectFeature', 'closeDetail', 'updateLabel', 'locateFeature'])

const selectedFeature = ref(null)
const editingLabel = ref('')

// 选择要素，进入详情
function selectFeature(feature) {
  selectedFeature.value = feature
  editingLabel.value = feature.label || ''
  emit('selectFeature', feature)
}

// 关闭详情
function closeDetail() {
  selectedFeature.value = null
  editingLabel.value = ''
  emit('closeDetail')
}

// 切换要素可见性
function toggleVisibility(feature) {
  emit('toggleVisibility', feature)
}

// 删除要素
function deleteFeature(feature) {
  emit('deleteFeature', feature)
}

// 删除当前选中的要素
function deleteCurrentFeature() {
  if (selectedFeature.value) {
    emit('deleteFeature', selectedFeature.value)
    closeDetail()
  }
}

// 保存名称修改
function saveLabel() {
  if (selectedFeature.value && editingLabel.value && editingLabel.value.trim()) {
    emit('updateLabel', selectedFeature.value, editingLabel.value.trim())
    selectedFeature.value.label = editingLabel.value.trim()
  }
}

// 定位到要素
function locateFeature() {
  emit('locateFeature', selectedFeature.value)
}
</script>

<style scoped>
#draw-features-panel {
  flex: 1;
  background: transparent;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

/* 列表视图 */
.list-view {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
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

.feature-count {
  font-size: 0.85rem;
  font-weight: 500;
  color: #94a3b8;
  margin-left: auto;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  gap: 12px;
  color: #64748b;
}

.empty-state svg {
  width: 48px;
  height: 48px;
  opacity: 0.5;
}

.empty-state p {
  font-size: 0.9rem;
  margin: 0;
}

.empty-state .hint {
  font-size: 0.8rem;
  color: #475569;
}

.features-list {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-y: auto;
  padding-right: 8px;
}

.features-list::-webkit-scrollbar {
  width: 4px;
}

.features-list::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 2px;
}

.features-list::-webkit-scrollbar-thumb {
  background: rgba(59, 130, 246, 0.3);
  border-radius: 2px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid rgba(59, 130, 246, 0.2);
  border-radius: 8px;
  transition: all 0.2s;
  cursor: pointer;
}

.feature-item:hover {
  background: rgba(15, 23, 42, 0.8);
  border-color: rgba(59, 130, 246, 0.4);
}

.feature-item.highlighted {
  border-color: #00ffff;
  box-shadow: 0 0 10px rgba(0, 255, 255, 0.3);
}

.feature-item.hidden {
  opacity: 0.5;
}

.feature-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(59, 130, 246, 0.2);
  border-radius: 6px;
  color: #3b82f6;
  flex-shrink: 0;
}

.feature-icon svg {
  width: 18px;
  height: 18px;
}

.feature-info {
  flex: 1;
  min-width: 0;
}

.feature-label {
  font-size: 0.9rem;
  font-weight: 500;
  color: #e2e8f0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.feature-type {
  font-size: 0.75rem;
  color: #94a3b8;
}

.feature-actions {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.action-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0;
}

.action-btn svg {
  width: 14px;
  height: 14px;
}

.action-btn:hover {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
}

.action-btn.active {
  background: rgba(59, 130, 246, 0.3);
  color: #3b82f6;
}

.action-btn.delete:hover {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

/* 详情视图 */
.detail-view {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.back-btn {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
  color: #94a3b8;
  cursor: pointer;
  transition: all 0.2s;
  padding: 0;
  margin-right: 8px;
}

.back-btn:hover {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
}

.back-btn svg {
  width: 16px;
  height: 16px;
}

.detail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
  overflow-y: auto;
}

.detail-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.section-label {
  font-size: 0.8rem;
  font-weight: 500;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.name-edit {
  display: flex;
  gap: 8px;
}

.name-edit input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid rgba(59, 130, 246, 0.3);
  border-radius: 8px;
  background: rgba(15, 23, 42, 0.6);
  color: #fff;
  font-size: 0.9rem;
  transition: all 0.2s;
}

.name-edit input:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
}

.save-btn {
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  background: linear-gradient(135deg, #3b82f6, #06b6d4);
  color: #fff;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.save-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.type-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 500;
  width: fit-content;
}

.type-badge.point {
  background: rgba(231, 76, 60, 0.2);
  color: #e74c3c;
}

.type-badge.polygon {
  background: rgba(52, 152, 219, 0.2);
  color: #3498db;
}

.coords-info {
  background: rgba(15, 23, 42, 0.6);
  border-radius: 8px;
  padding: 12px;
}

.coord-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid rgba(59, 130, 246, 0.1);
}

.coord-item:last-child {
  border-bottom: none;
}

.coord-label {
  font-size: 0.85rem;
  color: #94a3b8;
}

.coord-value {
  font-size: 0.85rem;
  color: #00ffff;
  font-family: monospace;
}

.vertex-count {
  font-size: 0.85rem;
  color: #94a3b8;
  margin-bottom: 12px;
}

.vertices-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 200px;
  overflow-y: auto;
}

.vertices-list::-webkit-scrollbar {
  width: 4px;
}

.vertices-list::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 2px;
}

.vertices-list::-webkit-scrollbar-thumb {
  background: rgba(59, 130, 246, 0.3);
  border-radius: 2px;
}

.vertex-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 6px;
}

.vertex-index {
  font-size: 0.8rem;
  color: #94a3b8;
}

.vertex-coords {
  font-size: 0.8rem;
  color: #00ffff;
  font-family: monospace;
}

.detail-actions {
  display: flex;
  gap: 8px;
  margin-top: auto;
  padding-top: 16px;
}

.detail-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 12px;
  border: none;
  border-radius: 8px;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.detail-btn svg {
  width: 16px;
  height: 16px;
}

.detail-btn.locate {
  background: rgba(59, 130, 246, 0.2);
  color: #3b82f6;
}

.detail-btn.locate:hover {
  background: rgba(59, 130, 246, 0.3);
}

.detail-btn.delete {
  background: rgba(239, 68, 68, 0.2);
  color: #ef4444;
}

.detail-btn.delete:hover {
  background: rgba(239, 68, 68, 0.3);
}

@media (max-width: 1200px) {
  #draw-features-panel {
    min-width: 100%;
  }
}
</style>
