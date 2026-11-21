// 本地数据层：目前全部存在 wx storage 里（单机演示）。
// 接入云开发 / 后端时，只需替换本文件里的读写函数，页面不用改。
const {
  COLORS, COLOR_MAP, COLOR_COUNT, INITIAL_PER_COLOR, CABINET_COUNT, RED_LINE, YELLOW_LINE
} = require('./beads')

const KEY_CABINETS = 'pd_cabinets'
const KEY_ORDERS = 'pd_orders'
const KEY_SEAT = 'pd_seat'

function freshBeads() {
  const beads = {}
  COLORS.forEach(c => { beads[c.code] = INITIAL_PER_COLOR })
  return beads
}

// ---------- 测试数据 ----------
// 改 DATA_VERSION 会让已有的本地数据被重新生成。
// USE_DEMO_DATA = true 时生成带标红/标黄的测试库存；上线前改成 false（每色 2000）。
const KEY_VERSION = 'pd_data_version'
const DATA_VERSION = 2
const USE_DEMO_DATA = true

// 每个柜子的测试分布：red = 少于 100 的色号数，yellow = 100~499 的色号数
const DEMO_PLAN = {
  1: { red: 12, yellow: 25 }, // 缺货严重
  2: { red: 5, yellow: 15 },
  3: { red: 2, yellow: 8 },
  4: { red: 0, yellow: 10 }, // 只有标黄
  5: { red: 3, yellow: 0 }, // 只有标红
  6: { red: 1, yellow: 3 },
  7: { red: 0, yellow: 1 },
  8: { red: 0, yellow: 0 } // 全部充足
}

function demoBeads(cabId) {
  let seed = cabId * 7919
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  // 打乱色号顺序，前 red 个标红，接着 yellow 个标黄，其余 500~2000
  const codes = COLORS.map(c => c.code)
  for (let i = codes.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const t = codes[i]; codes[i] = codes[j]; codes[j] = t
  }
  const plan = DEMO_PLAN[cabId] || { red: 0, yellow: 0 }
  const beads = {}
  codes.forEach((code, i) => {
    if (i < plan.red) beads[code] = Math.floor(rand() * RED_LINE) // 0~99
    else if (i < plan.red + plan.yellow) beads[code] = RED_LINE + Math.floor(rand() * (YELLOW_LINE - RED_LINE)) // 100~499
    else beads[code] = YELLOW_LINE + Math.floor(rand() * (INITIAL_PER_COLOR - YELLOW_LINE + 1)) // 500~2000
  })
  return beads
}

function seedCabinets(demo) {
  const list = []
  for (let i = 1; i <= CABINET_COUNT; i++) list.push({ id: i, beads: demo ? demoBeads(i) : freshBeads() })
  wx.setStorageSync(KEY_CABINETS, list)
}

// 恢复测试数据（老板页里的按钮会调用）：库存回到测试分布，清空订单
function resetDemoData() {
  seedCabinets(USE_DEMO_DATA)
  wx.setStorageSync(KEY_ORDERS, [])
}

function init() {
  const cabinets = wx.getStorageSync(KEY_CABINETS)
  const version = wx.getStorageSync(KEY_VERSION)
  if (!cabinets || cabinets.length !== CABINET_COUNT || version !== DATA_VERSION) {
    seedCabinets(USE_DEMO_DATA)
    wx.setStorageSync(KEY_VERSION, DATA_VERSION)
  }
  if (!wx.getStorageSync(KEY_ORDERS)) wx.setStorageSync(KEY_ORDERS, [])
}

// ---------- 等级 ----------
function level(count) {
  if (count < RED_LINE) return 'red'
  if (count < YELLOW_LINE) return 'yellow'
  return 'ok'
}

// ---------- 柜子 ----------
function getCabinets() {
  return wx.getStorageSync(KEY_CABINETS) || []
}

function saveCabinets(list) {
  wx.setStorageSync(KEY_CABINETS, list)
}

function getCabinet(id) {
  return getCabinets().find(c => c.id === id)
}

function summarize(cabinet) {
  let remaining = 0
  let red = 0
  let yellow = 0
  COLORS.forEach(c => {
    const n = cabinet.beads[c.code] || 0
    remaining += n
    const lv = level(n)
    if (lv === 'red') red++
    else if (lv === 'yellow') yellow++
  })
  return {
    id: cabinet.id,
    total: COLOR_COUNT * INITIAL_PER_COLOR,
    remaining,
    used: COLOR_COUNT * INITIAL_PER_COLOR - remaining,
    red,
    yellow
  }
}

// filter: 'all' | 'red' | 'yellow' | 'warn'(红+黄)
function cabinetColors(id, filter = 'all') {
  const cab = getCabinet(id)
  if (!cab) return []
  return COLORS
    .map(c => {
      const count = cab.beads[c.code] || 0
      return { code: c.code, hex: c.hex, count, level: level(count) }
    })
    .filter(item => {
      if (filter === 'red') return item.level === 'red'
      if (filter === 'yellow') return item.level === 'yellow'
      if (filter === 'warn') return item.level !== 'ok'
      return true
    })
}

// 补充豆子：cabinetIds 为要操作的柜子；codes 不传 = 全部颜色
function refill(cabinetIds, amount, codes) {
  const list = getCabinets()
  const targets = codes && codes.length ? codes : COLORS.map(c => c.code)
  list.forEach(cab => {
    if (cabinetIds.indexOf(cab.id) === -1) return
    targets.forEach(code => { cab.beads[code] = (cab.beads[code] || 0) + amount })
  })
  saveCabinets(list)
}

// 复原：把指定柜子的每个颜色重置为 2000（或 codes 指定的颜色）
function reset(cabinetIds, codes) {
  const list = getCabinets()
  const targets = codes && codes.length ? codes : COLORS.map(c => c.code)
  list.forEach(cab => {
    if (cabinetIds.indexOf(cab.id) === -1) return
    targets.forEach(code => { cab.beads[code] = INITIAL_PER_COLOR })
  })
  saveCabinets(list)
}

function setCount(cabinetId, code, count) {
  const list = getCabinets()
  const cab = list.find(c => c.id === cabinetId)
  if (!cab) return
  cab.beads[code] = Math.max(0, Math.floor(count))
  saveCabinets(list)
}

// 所有柜子里低于红线的颜色，用于老板端告警
function redAlerts() {
  const out = []
  getCabinets().forEach(cab => {
    COLORS.forEach(c => {
      const n = cab.beads[c.code] || 0
      if (n < RED_LINE) out.push({ cabinetId: cab.id, code: c.code, count: n })
    })
  })
  return out
}

// ---------- 座位 ----------
function getSeat() {
  return wx.getStorageSync(KEY_SEAT) || null
}

function setSeat(seat) {
  wx.setStorageSync(KEY_SEAT, seat)
}

// ---------- 订单 / 图纸 ----------
function getOrders(seat) {
  const list = wx.getStorageSync(KEY_ORDERS) || []
  return seat ? list.filter(o => o.seat === seat) : list
}

// drawing: { image, colors: [{code, count}] }
function submitOrder(seat, drawing, ironing) {
  const total = drawing.colors.reduce((s, c) => s + c.count, 0)
  const order = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    seat,
    cabinetId: seat, // 1 个座位对应 1 个柜子
    image: drawing.image,
    colors: drawing.colors,
    total,
    ironing: { id: ironing.id, name: ironing.name },
    createdAt: Date.now()
  }

  // 从对应柜子扣减豆子
  const list = getCabinets()
  const cab = list.find(c => c.id === order.cabinetId)
  if (cab) {
    drawing.colors.forEach(c => {
      cab.beads[c.code] = Math.max(0, (cab.beads[c.code] || 0) - c.count)
    })
    saveCabinets(list)
  }

  const orders = wx.getStorageSync(KEY_ORDERS) || []
  orders.unshift(order)
  wx.setStorageSync(KEY_ORDERS, orders)
  return order
}

// ---------- AI 识别（mock） ----------
// 真实场景：把图片上传到后端，由视觉模型识别每个色号的豆子数量后返回。
// 这里用伪随机数生成一份稳定的 dummy 结果。
function mockRecognize(seedStr) {
  let seed = 0
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const kinds = 6 + Math.floor(rand() * 12)
  const picked = {}
  while (Object.keys(picked).length < kinds) {
    const c = COLORS[Math.floor(rand() * COLORS.length)]
    picked[c.code] = 20 + Math.floor(rand() * 380)
  }
  return Object.keys(picked)
    .map(code => ({ code, hex: COLOR_MAP[code].hex, count: picked[code] }))
    .sort((a, b) => b.count - a.count)
}

module.exports = {
  init,
  resetDemoData,
  USE_DEMO_DATA,
  level,
  getCabinets,
  getCabinet,
  summarize,
  cabinetColors,
  refill,
  reset,
  setCount,
  redAlerts,
  getSeat,
  setSeat,
  getOrders,
  submitOrder,
  mockRecognize
}
