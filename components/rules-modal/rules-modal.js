const { STORE_RULES, SHOP } = require('../../utils/beads')

Component({
  options: {
    // 让组件能用 app.wxss 里的 .card / .btn / .script 等全局样式
    styleIsolation: 'apply-shared'
  },
  properties: {
    show: { type: Boolean, value: false },
    // 只查看：不需要勾选同意，按钮显示「我知道了」
    viewOnly: { type: Boolean, value: false }
  },
  data: {
    rules: STORE_RULES,
    shop: SHOP,
    agreed: false
  },
  observers: {
    show(v) { if (v) this.setData({ agreed: false }) }
  },
  methods: {
    toggleAgree() {
      this.setData({ agreed: !this.data.agreed })
    },
    onConfirm() {
      if (!this.data.viewOnly && !this.data.agreed) {
        wx.showToast({ title: '请先勾选同意店规', icon: 'none' })
        return
      }
      this.triggerEvent('confirm')
    },
    onCancel() {
      this.triggerEvent('cancel')
    },
    noop() {}
  }
})
