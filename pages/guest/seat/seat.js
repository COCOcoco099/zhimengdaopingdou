const store = require('../../../utils/store')

Page({
  data: {
    leftGrid: [1, 2, 3, 4],
    rightGrid: [5, 6, 7, 8],
    selected: null
  },
  onLoad() {
    this.setData({ selected: store.getSeat() })
  },
  pick(e) {
    this.setData({ selected: Number(e.currentTarget.dataset.seat) })
  },
  confirm() {
    const seat = this.data.selected
    if (!seat) {
      wx.showToast({ title: '请先选择座位', icon: 'none' })
      return
    }
    store.setSeat(seat)
    wx.redirectTo({ url: '/pages/guest/history/history' })
  }
})
