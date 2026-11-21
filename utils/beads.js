// Mard 色号表（dummy）：色号编码按系列生成，颜色值为占位，后续可替换为真实 Mard 色卡。
const SERIES = [
  { letter: 'A', count: 26, hue: 50 },
  { letter: 'B', count: 32, hue: 100 },
  { letter: 'C', count: 29, hue: 195 },
  { letter: 'D', count: 26, hue: 260 },
  { letter: 'E', count: 24, hue: 320 },
  { letter: 'F', count: 25, hue: 0 },
  { letter: 'G', count: 21, hue: 25 },
  { letter: 'H', count: 23, hue: 0, gray: true },
  { letter: 'M', count: 5, hue: 30 }
]

function hslToHex(h, s, l) {
  s /= 100
  l /= 100
  const k = n => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const hex = x => Math.round(x * 255).toString(16).padStart(2, '0')
  return '#' + hex(f(0)) + hex(f(8)) + hex(f(4))
}

const COLORS = []
SERIES.forEach(s => {
  for (let i = 1; i <= s.count; i++) {
    const t = (i - 1) / Math.max(1, s.count - 1)
    const hex = s.gray
      ? hslToHex(0, 0, 97 - t * 90)
      : hslToHex((s.hue + t * 30) % 360, 55 + (i % 3) * 15, 85 - t * 60)
    COLORS.push({ code: s.letter + i, hex })
  }
})

const COLOR_MAP = {}
COLORS.forEach(c => { COLOR_MAP[c.code] = c })

const COLOR_COUNT = COLORS.length // 211
const INITIAL_PER_COLOR = 2000
const CABINET_COUNT = 8
const RED_LINE = 100
const YELLOW_LINE = 500

// 15 种烫法（dummy）
const IRONING_METHODS = [
  { id: 1, name: '双面平烫', desc: '两面都烫平，结实耐用', icon: '🔥' },
  { id: 2, name: '单面平烫', desc: '正面平滑，背面保留豆形', icon: '♨️' },
  { id: 3, name: '轻烫', desc: '豆子刚粘住，保留圆孔', icon: '🌤' },
  { id: 4, name: '半融烫', desc: '孔洞缩小一半', icon: '🌗' },
  { id: 5, name: '全融烫', desc: '孔洞完全闭合', icon: '🌕' },
  { id: 6, name: '立体烫', desc: '多片拼接成立体', icon: '🧊' },
  { id: 7, name: '钥匙扣烫', desc: '加厚并预留挂孔', icon: '🔑' },
  { id: 8, name: '冰箱贴烫', desc: '背面平整，可贴磁铁', icon: '🧲' },
  { id: 9, name: '杯垫烫', desc: '双面加压，防翘边', icon: '☕' },
  { id: 10, name: '胸针烫', desc: '小尺寸精烫，配别针', icon: '📌' },
  { id: 11, name: '发夹烫', desc: '轻薄定型，配发夹', icon: '🎀' },
  { id: 12, name: '镂空烫', desc: '保留孔洞透光效果', icon: '🕸' },
  { id: 13, name: '亮面烫', desc: '烫后过油纸，表面光亮', icon: '✨' },
  { id: 14, name: '哑光烫', desc: '低温长时，表面柔和', icon: '🌫' },
  { id: 15, name: '店员代烫', desc: '交给店员处理', icon: '🙋' }
]

// 店铺信息（首页和店规里用）
const SHOP = {
  name: '织梦岛',
  script: 'Zhimeng Dream',
  tagline: '拼豆手作小屋',
  days: '周一 ~ 周五',
  time: '12:00 ~ 19:00'
}

const STORE_RULES = [
  '每位客人对应一个座位和一个豆柜，请只使用自己座位的豆柜。',
  '豆子请勿混放，用完的颜色请放回原格。',
  '熨斗高温，未成年人需在家长陪同下使用，或选择「店员代烫」。',
  '桌面请保持整洁，掉落的豆子请捡回豆盒。',
  '作品完成后请上传图纸并选择烫法，方便我们统计用量。',
  `营业时间 ${SHOP.days} ${SHOP.time}。`
]

module.exports = {
  COLORS,
  COLOR_MAP,
  COLOR_COUNT,
  INITIAL_PER_COLOR,
  CABINET_COUNT,
  RED_LINE,
  YELLOW_LINE,
  IRONING_METHODS,
  STORE_RULES,
  SHOP
}
