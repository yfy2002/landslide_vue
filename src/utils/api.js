import axios from 'axios'

// API 函数
export async function checkBackendHealth() {
  try {
    const res = await axios.get('/health')
    return res.status === 200
  } catch {
    return false
  }
}

export async function calculateRisk(waterRate, rainToday, rainPrior) {
  const res = await axios.post('/calculate', {
    water_rate: waterRate, 
    rain_today: rainToday, 
    rain_prior: rainPrior
  })
  if (res.status !== 200) throw new Error('计算失败')
  return res.data
}
