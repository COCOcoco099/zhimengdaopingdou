const { SHOP } = require('../../utils/beads')

Page({
  data: {
    shop: SHOP,
    showRules: false,
    rulesViewOnly: false
  },
  // rulesFor: 'enter' 同意后进入选座；'view' 只是查看
  enterGuest() {
    this.rulesFor = 'enter'
    this.setData({ showRules: true, rulesViewOnly: false })
  },
  viewRules() {
    this.rulesFor = 'view'
    this.setData({ showRules: true, rulesViewOnly: true })
  },
  onRulesConfirm() {
    this.setData({ showRules: false })
    if (this.rulesFor === 'enter') wx.navigateTo({ url: '/pages/guest/seat/seat' })
  },
  onRulesCancel() {
    this.setData({ showRules: false })
  },
  enterOwner() {
    wx.navigateTo({ url: '/pages/owner/owner' })
  },
  enterInventory() {
    wx.navigateTo({ url: '/pages/owner/owner?tab=inventory' })
  }
})
