const store = require('../../../utils/store')
const { COLOR_MAP } = require('../../../utils/beads')
const { formatTime, formatNum } = require('../../../utils/format')

const app = getApp()

Page({
  data: {
    seat: null,
    summary: null,
    orders: [],
    expandedId: ''
  },

  onShow() {
    const seat = store.getSeat()
    if (!seat) {
      wx.redirectTo({ url: '/pages/guest/seat/seat' })
      return
    }
    const summary = store.summarize(store.getCabinet(seat))
    const orders = store.getOrders(seat).map(o => {
      const colors = o.colors.map(c => ({ ...c, hex: COLOR_MAP[c.code] ? COLOR_MAP[c.code].hex : '#ccc' }))
      return {
        ...o,
        colors,
        swatches: colors.slice(0, 10).map(c => c.hex),
        timeText: formatTime(o.createdAt)
      }
    })
    this.setData({
      seat,
      orders,
      summary: {
        ...summary,
        totalText: formatNum(summary.total),
        remainingText: formatNum(summary.remaining),
        usedText: formatNum(summary.used),
        percent: Math.round((summary.remaining / summary.total) * 100)
      }
    })
    wx.setNavigationBarTitle({ title: `${seat}号桌 · 我的图纸` })
  },

  changeSeat() {
    wx.redirectTo({ url: '/pages/guest/seat/seat' })
  },

  toggle(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ expandedId: this.data.expandedId === id ? '' : id })
  },

  preview(e) {
    const url = e.currentTarget.dataset.url
    wx.previewImage({ urls: [url], current: url })
  },

  upload() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: res => {
        const tempPath = res.tempFiles[0].tempFilePath
        this.persist(tempPath, image => this.recognize(image))
      }
    })
  },

  // 临时文件重启后会失效，先存到本地用户目录
  persist(tempPath, done) {
    const fs = wx.getFileSystemManager()
    const ext = (tempPath.match(/\.\w+$/) || ['.jpg'])[0]
    const target = `${wx.env.USER_DATA_PATH}/drawing_${Date.now()}${ext}`
    fs.saveFile({
      tempFilePath: tempPath,
      filePath: target,
      success: r => done(r.savedFilePath),
      fail: () => done(tempPath)
    })
  },

  recognize(image) {
    wx.showLoading({ title: 'AI 识别图纸中…', mask: true })
    // TODO: 换成真实接口，上传图片到后端由视觉模型返回各色号数量
    setTimeout(() => {
      const colors = store.mockRecognize(image)
      wx.hideLoading()
      app.globalData.pendingDrawing = { image, colors }
      wx.navigateTo({ url: '/pages/guest/ironing/ironing' })
    }, 1200)
  }
})
