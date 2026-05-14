// 本地最高分持久化
const BEST_KEY = 'best_score_2048'

class Storage {
  getBest() {
    try {
      return wx.getStorageSync(BEST_KEY) || 0
    } catch (e) {
      return 0
    }
  }

  setBest(value) {
    try {
      wx.setStorageSync(BEST_KEY, value)
    } catch (e) {
      // 忽略写入失败
    }
  }
}

module.exports = Storage
