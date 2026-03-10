// API 函数
export async function checkBackendHealth() {
  try {
    const res = await fetch('/health')
    return res.ok
  } catch {
    return false
  }
}

export async function calculateRisk(waterRate, rainToday, rainPrior) {
  const res = await fetch('/calculate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ water_rate: waterRate, rain_today: rainToday, rain_prior: rainPrior })
  })
  if (!res.ok) throw new Error('计算失败')
  return await res.json()
}
