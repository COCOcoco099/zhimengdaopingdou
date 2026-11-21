const store = require('../../utils/store')
const { COLOR_MAP, CABINET_COUNT, INITIAL_PER_COLOR, RED_LINE, YELLOW_LINE } = require('../../utils/beads')
const { formatTime, formatNum } = require('../../utils/format')

const CABINET_IDS = Array.from({ length: CABINET_COUNT }, (_, i) => i + 1)

Page({
  data: {
    tab: 'orders', // orders | inventory
    RED_LINE,
    YELLOW_LINE,
    INITIAL_PER_COLOR,
    USE_DEMO_DATA: store.USE_DEMO_DATA,

    // 订单
    seatFilters: [0].concat(CABINET_IDS), // 0 = 全部
    seatFilter: 0,
    orders: [],

    // 库存
    cabinets: [],
    currentCab: 1,
    filter: 'all', // all | red | yellow
    colors: [],
    curSummary: null,
    redTotal: 0,

    // 批量操作面板
    showBatch: false,
    batchCabs: [],
    batchSel: {},
    batchAction: 'refill', // refill | reset
    batchScope: 'all', // all | warn
    batchAmount: '500'
  },

  onLoad(options) {
    if (options && options.tab === 'inventory') this.setData({ tab: 'inventory' })
    this.refreshAll()
    this.alertIfNeeded()
  },

  onShow() {
    this.refreshAll()
  },

  refreshAll() {
    this.loadOrders()
    this.loadInventory()
  },

  switchTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab })
  },

  // ---------- 告警 ----------
  // 小程序内弹窗告警；微信服务通知需要后端 + 订阅消息模板，见 README
  alertIfNeeded() {
    const alerts = store.redAlerts()
    if (!alerts.length) return
    const byCab = {}
    alerts.forEach(a => { byCab[a.cabinetId] = (byCab[a.cabinetId] || 0) + 1 })
    const lines = Object.keys(byCab).map(id => `${id}号柜：${byCab[id]} 个色号`).join('\n')
    wx.showModal({
      title: `⚠️ ${alerts.length} 个色号少于 ${RED_LINE} 颗`,
      content: lines,
      confirmText: '去补货',
      cancelText: '稍后',
      success: res => {
        if (!res.confirm) return
        const firstCab = alerts[0].cabinetId
        this.setData({ tab: 'inventory', currentCab: firstCab, filter: 'red' })
        this.loadInventory()
      }
    })
  },

  // ---------- 订单 ----------
  loadOrders() {
    const seat = this.data.seatFilter
    const orders = store.getOrders(seat || undefined).map(o => ({
      ...o,
      timeText: formatTime(o.createdAt),
      swatches: o.colors.slice(0, 12).map(c => (COLOR_MAP[c.code] ? COLOR_MAP[c.code].hex : '#ccc'))
    }))
    this.setData({ orders })
  },

  pickSeatFilter(e) {
    this.setData({ seatFilter: Number(e.currentTarget.dataset.seat) })
    this.loadOrders()
  },

  previewOrder(e) {
    const url = e.currentTarget.dataset.url
    wx.previewImage({ urls: [url], current: url })
  },

  // ---------- 库存 ----------
  loadInventory() {
    const cabinets = store.getCabinets().map(c => store.summarize(c))
    const redTotal = cabinets.reduce((s, c) => s + c.red, 0)
    const cur = cabinets.find(c => c.id === this.data.currentCab)
    this.setData({
      cabinets,
      redTotal,
      curSummary: {
        ...cur,
        remainingText: formatNum(cur.remaining),
        totalText: formatNum(cur.total)
      },
      colors: store.cabinetColors(this.data.currentCab, this.data.filter)
    })
  },

  pickCab(e) {
    this.setData({ currentCab: Number(e.currentTarget.dataset.id) })
    this.loadInventory()
  },

  pickFilter(e) {
    this.setData({ filter: e.currentTarget.dataset.filter })
    this.loadInventory()
  },

  editColor(e) {
    const { code, count } = e.currentTarget.dataset
    const cab = this.data.currentCab
    wx.showModal({
      title: `${cab}号柜 · ${code}`,
      editable: true,
      placeholderText: `当前 ${count} 颗，输入新数量`,
      success: res => {
        if (!res.confirm) return
        const n = parseInt(res.content, 10)
        if (isNaN(n) || n < 0) {
          wx.showToast({ title: '请输入有效数字', icon: 'none' })
          return
        }
        store.setCount(cab, code, n)
        this.loadInventory()
      }
    })
  },

  resetDemo() {
    wx.showModal({
      title: '恢复测试数据？',
      content: '8 个柜子的库存会回到测试分布（含标红/标黄），所有订单会被清空。',
      success: res => {
        if (!res.confirm) return
        store.resetDemoData()
        this.setData({ filter: 'all' })
        this.refreshAll()
        this.alertIfNeeded()
      }
    })
  },

  // ---------- 批量操作 ----------
  setBatchCabs(list) {
    const batchSel = {}
    list.forEach(id => { batchSel[id] = true })
    this.setData({ batchCabs: list, batchSel })
  },

  openBatch() {
    this.setData({ showBatch: true })
    this.setBatchCabs([this.data.currentCab])
  },

  closeBatch() {
    this.setData({ showBatch: false })
  },

  noop() {},

  toggleBatchCab(e) {
    const id = Number(e.currentTarget.dataset.id)
    const list = this.data.batchCabs.slice()
    const i = list.indexOf(id)
    if (i === -1) list.push(id)
    else list.splice(i, 1)
    this.setBatchCabs(list)
  },

  toggleAllCabs() {
    const all = this.data.batchCabs.length === CABINET_IDS.length
    this.setBatchCabs(all ? [] : CABINET_IDS.slice())
  },

  pickBatchAction(e) {
    this.setData({ batchAction: e.currentTarget.dataset.v })
  },

  pickBatchScope(e) {
    this.setData({ batchScope: e.currentTarget.dataset.v })
  },

  onAmountInput(e) {
    this.setData({ batchAmount: e.detail.value })
  },

  runBatch() {
    const { batchCabs, batchAction, batchScope, batchAmount } = this.data
    if (!batchCabs.length) {
      wx.showToast({ title: '请至少选择一个柜子', icon: 'none' })
      return
    }
    const amount = parseInt(batchAmount, 10)
    if (batchAction === 'refill' && (isNaN(amount) || amount <= 0)) {
      wx.showToast({ title: '请输入补充数量', icon: 'none' })
      return
    }
    const cabText = batchCabs.length === CABINET_IDS.length ? '全部柜子' : batchCabs.slice().sort((a, b) => a - b).join('、') + '号柜'
    const scopeText = batchScope === 'all' ? '所有颜色' : `低于 ${YELLOW_LINE} 的颜色`
    const actText = batchAction === 'refill' ? `每色补充 ${amount} 颗` : `重置为每色 ${INITIAL_PER_COLOR} 颗`

    wx.showModal({
      title: '确认批量操作',
      content: `${cabText}\n${scopeText}\n${actText}`,
      success: res => {
        if (!res.confirm) return
        batchCabs.forEach(id => {
          const codes = batchScope === 'warn' ? store.cabinetColors(id, 'warn').map(c => c.code) : null
          if (batchScope === 'warn' && !codes.length) return // 该柜没有需要处理的颜色
          if (batchAction === 'refill') store.refill([id], amount, codes)
          else store.reset([id], codes)
        })
        this.setData({ showBatch: false })
        this.loadInventory()
        wx.showToast({ title: '已完成', icon: 'success' })
      }
    })
  }
})
