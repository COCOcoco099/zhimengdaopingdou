const store = require('./utils/store')

App({
  onLaunch() {
    store.init()
  },
  globalData: {
    // 上传并识别完、但还没选烫法的图纸
    pendingDrawing: null
  }
})
