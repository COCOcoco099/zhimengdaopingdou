const store = require('../../../utils/store')
const { IRONING_METHODS } = require('../../../utils/beads')
const { formatNum } = require('../../../utils/format')

const app = getApp()

Page({
  data: {
    drawing: null,
    colors: [],
    total: 0,
    remainingAfterText: '',
    shortCount: 0,
    methods: IRONING_METHODS,
    selectedId: null,
    showAll: false,
    submitting: false
  },

  onLoad() {
    const drawing = app.globalData.pendingDrawing
    const seat = store.getSeat()
    if (!drawing || !seat) {
      wx.navigateBack()
      return
    }
    const cab = store.getCabinet(seat)
    const summary = store.summarize(cab)
    const colors = drawing.colors.map(c => {
      const have = cab.beads[c.code] || 0
      return { ...c, have, short: have < c.count }
    })
    const total = colors.reduce((s, c) => s + c.count, 0)
    this.setData({
      seat,
      drawing,
      colors,
      total,
      shortCount: colors.filter(c => c.short).length,
      remainingAfterText: formatNum(Math.max(0, summary.remaining - total))
    })
  },

  toggleAll() {
    this.setData({ showAll: !this.data.showAll })
  },

  pick(e) {
    this.setData({ selectedId: Number(e.currentTarget.dataset.id) })
  },

  submit() {
    if (this.data.submitting) return
    const method = IRONING_METHODS.find(m => m.id === this.data.selectedId)
    if (!method) {
      wx.showToast({ title: '请选择一种烫法', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    store.submitOrder(this.data.seat, this.data.drawing, method)
    app.globalData.pendingDrawing = null
    wx.showToast({ title: '已提交', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 700)
  }
})
