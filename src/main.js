// 主控：初始化画布、绑定输入、驱动渲染循环
const Game2048 = require('./game2048.js')
const Renderer = require('./renderer.js')
const Storage = require('./storage.js')

const ANIM_DURATION = 100 // 滑动动画时长(ms)
const SWIPE_THRESHOLD = 24 // 判定为滑动的最小像素

class Main {
  constructor() {
    this.canvas = wx.createCanvas()
    this.ctx = this.canvas.getContext('2d')

    const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    this.dpr = info.pixelRatio || 1
    this.width = info.windowWidth
    this.height = info.windowHeight
    this.safeTop = (info.safeArea && info.safeArea.top) || 24

    // 高清适配：物理像素铺满，逻辑坐标按 dpr 缩放
    this.canvas.width = this.width * this.dpr
    this.canvas.height = this.height * this.dpr
    this.ctx.scale(this.dpr, this.dpr)

    this.storage = new Storage()
    this.game = new Game2048()
    this.renderer = new Renderer(this.ctx, this.width, this.height, this.safeTop)

    this.game.best = this.storage.getBest()
    this.animStart = 0

    this.bindEvents()
    this.game.setup()
    this.animStart = Date.now() // 开局方块弹出动画
    this.loop()
  }

  bindEvents() {
    wx.onTouchStart((e) => {
      const t = e.touches[0]
      this.startX = t.clientX
      this.startY = t.clientY
    })

    wx.onTouchEnd((e) => {
      const t = e.changedTouches[0]
      const dx = t.clientX - this.startX
      const dy = t.clientY - this.startY
      const absX = Math.abs(dx)
      const absY = Math.abs(dy)

      // 点击：触发按钮
      if (absX < SWIPE_THRESHOLD && absY < SWIPE_THRESHOLD) {
        this.handleTap(this.startX, this.startY)
        return
      }

      // 滑动：若上一动画未结束，立即收尾再处理，保证连续滑动跟手
      if (this.animStart) {
        this.game.finalizeAnimation()
        this.animStart = 0
      }

      let dir
      if (absX > absY) {
        dir = dx > 0 ? 1 : 3 // 右 / 左
      } else {
        dir = dy > 0 ? 2 : 0 // 下 / 上
      }
      this.doMove(dir)
    })
  }

  handleTap(x, y) {
    const r = this.renderer
    if (this.game.over && r.hitTest(r.btnTryAgain, x, y)) {
      this.restart()
      return
    }
    if (r.hitTest(r.btnRestart, x, y)) {
      this.restart()
    }
  }

  doMove(dir) {
    if (this.game.over) return
    const moved = this.game.move(dir)
    if (!moved) return

    this.animStart = Date.now()
    if (this.game.score > this.game.best) {
      this.game.best = this.game.score
      this.storage.setBest(this.game.best)
    }
  }

  restart() {
    this.game.setup()
    this.animStart = Date.now()
  }

  loop() {
    let progress = 1
    if (this.animStart) {
      progress = Math.min(1, (Date.now() - this.animStart) / ANIM_DURATION)
    }

    this.renderer.render(this.game, progress)

    if (this.animStart && progress >= 1) {
      this.game.finalizeAnimation()
      this.animStart = 0
    }

    requestAnimationFrame(() => this.loop())
  }
}

module.exports = Main
