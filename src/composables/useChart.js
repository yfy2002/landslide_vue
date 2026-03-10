// 图表相关Composable
import { ref, computed } from 'vue'

const levels = [
  { code: 1, name: '极低', color: '#2ecc71' },
  { code: 2, name: '较低', color: '#9acd32' },
  { code: 3, name: '中', color: '#f1c40f' },
  { code: 4, name: '较高', color: '#e67e22' },
  { code: 5, name: '高', color: '#e74c3c' }
]

export function useChart() {
  const counts = ref({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 })

  const total = computed(() => {
    return Object.values(counts.value).reduce((a, b) => a + b, 0)
  })

  const chartData = computed(() => {
    return levels.map(level => {
      const count = counts.value[level.code] || 0
      const percent = total.value > 0 ? (count / total.value * 100).toFixed(1) : 0
      return {
        ...level,
        count,
        percent
      }
    })
  })

  const updateFromResults = (results) => {
    const cnt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    results.forEach(r => {
      if (r.colorCode >= 1 && r.colorCode <= 5) {
        cnt[r.colorCode]++
      }
    })
    counts.value = cnt
  }

  const reset = () => {
    counts.value = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  }

  return {
    counts,
    total,
    chartData,
    updateFromResults,
    reset
  }
}
