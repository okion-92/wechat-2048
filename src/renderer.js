// Canvas 渲染层
const COLORS = {
  bg: '#faf8ef',
  boardBg: '#bbada0',
  emptyCell: 'rgba(238,228,218,0.35)',
  textDark: '#776e65',
  scoreBox: '#bbada0',
  button: '#8f7a66',
  buttonText: '#f9f6f2'
}

const TILE_COLORS = {
  2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563',
  32: '#f67c5f', 64: '#f65e3b', 128: '#edcf72', 256: '#edcc61',
  512: '#edc850', 1024: '#edc53f', 2048: '#edc22e'
}

function tileColor(v) {
  return TILE_COLORS[v] || '#3c3a32'
}

function tileTextColor(v) {
  return v <= 4 ? '#776e65' : '#f9f6f2'
}

function tileFontSize(v, cell) {
  const len = String(v).length
  if (len <= 2) return cell * 0.46
  if (len === 3) return cell * 0.38
  if (len === 4) return cell * 0.30
  return cell * 0.24
}

class Renderer {
  constructor(ctx, width, height, safeTop) {
    this.ctx = ctx
    this.W = width
    this.H = height
    this.safeTop = safeTop
    this.layout()
  }

  layout() {
    const W = this.W
    this.pad = W * 0.045
    this.boardSize = W - this.pad * 2
    this.boardX = this.pad

    this.titleSize = W * 0.13
    this.titleY = this.safeTop + 12

    this.scoreBoxH = W * 0.14
    this.scoreBoxW = (this.boardSize - 12) / 2
    this.scoreY = this.titleY + this.titleSize + 14

    this.boardY = this.scoreY + this.scoreBoxH + 20
    this.gap = this.boardSize * 0.032
    this.cell = (this.boardSize - this.gap * 5) / 4

    this.btnRestart = {
      x: this.boardX,
      y: this.boardY + this.boardSize + 18,
      w: this.boardSize,
      h: W * 0.13
    }
    this.btnTryAgain = {
      x: this.boardX + this.boardSize / 2 - W * 0.22,
      y: this.boardY + this.boardSize / 2 + 14,
      w: W * 0.44,
      h: W * 0.12
    }
  }

  cellX(col) {
    return this.boardX + this.gap + col * (this.cell + this.gap)
  }

  cellY(row) {
    return this.boardY + this.gap + row * (this.cell + this.gap)
  }

  render(game, progress) {
    const ctx = this.ctx

    ctx.fillStyle = COLORS.bg
    ctx.fillRect(0, 0, this.W, this.H)

    // 标题
    ctx.fillStyle = COLORS.textDark
    ctx.font = `bold ${this.titleSize}px sans-serif`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('2048', this.boardX, this.titleY)

    // 分数面板
    this.drawScoreBox(this.boardX, this.scoreY, this.scoreBoxW, '得分', game.score)
    this.drawScoreBox(
      this.boardX + this.scoreBoxW + 12, this.scoreY, this.scoreBoxW, '最高分', game.best
    )

    // 棋盘底
    this.roundRect(this.boardX, this.boardY, this.boardSize, this.boardSize, 8)
    ctx.fillStyle = COLORS.boardBg
    ctx.fill()

    // 空格
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        this.roundRect(this.cellX(c), this.cellY(r), this.cell, this.cell, 6)
        ctx.fillStyle = COLORS.emptyCell
        ctx.fill()
      }
    }

    // 先画合并源方块（滑入），再画活动方块
    game.deadTiles.forEach((t) => this.drawTile(t, progress, false))
    game.allTiles().forEach((t) => this.drawTile(t, progress, true))

    // 新游戏按钮
    this.drawButton(this.btnRestart, '新游戏')

    // 游戏结束遮罩
    if (game.over) {
      this.roundRect(this.boardX, this.boardY, this.boardSize, this.boardSize, 8)
      ctx.fillStyle = 'rgba(238,228,218,0.78)'
      ctx.fill()

      ctx.fillStyle = COLORS.textDark
      ctx.font = `bold ${this.W * 0.1}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('游戏结束', this.boardX + this.boardSize / 2, this.boardY + this.boardSize / 2 - 18)

      this.drawButton(this.btnTryAgain, '再来一局')
    }
  }

  drawScoreBox(x, y, w, label, value) {
    const ctx = this.ctx
    this.roundRect(x, y, w, this.scoreBoxH, 6)
    ctx.fillStyle = COLORS.scoreBox
    ctx.fill()

    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#eee4da'
    ctx.font = `${this.W * 0.032}px sans-serif`
    ctx.fillText(label, x + w / 2, y + this.scoreBoxH * 0.3)

    ctx.fillStyle = '#ffffff'
    ctx.font = `bold ${this.W * 0.05}px sans-serif`
    ctx.fillText(String(value), x + w / 2, y + this.scoreBoxH * 0.68)
  }

  drawButton(btn, text) {
    const ctx = this.ctx
    this.roundRect(btn.x, btn.y, btn.w, btn.h, 6)
    ctx.fillStyle = COLORS.button
    ctx.fill()

    ctx.fillStyle = COLORS.buttonText
    ctx.font = `bold ${this.W * 0.042}px sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, btn.x + btn.w / 2, btn.y + btn.h / 2)
  }

  drawTile(tile, progress, isLive) {
    const ctx = this.ctx

    let row = tile.row
    let col = tile.col
    if (tile.prevRow != null && (tile.prevRow !== tile.row || tile.prevCol !== tile.col)) {
      row = tile.prevRow + (tile.row - tile.prevRow) * progress
      col = tile.prevCol + (tile.col - tile.prevCol) * progress
    }

    const size = this.cell
    let scale = 1
    if (isLive && tile.isNew) {
      scale = progress // 新方块：弹出
    } else if (isLive && tile.mergedFrom) {
      // 合并方块：先长到 1，再小幅过冲回落
      scale = progress < 0.6
        ? progress / 0.6
        : 1 + 0.16 * Math.sin(((progress - 0.6) / 0.4) * Math.PI)
    }

    const cx = this.cellX(col) + size / 2
    const cy = this.cellY(row) + size / 2
    const drawSize = size * scale

    this.roundRect(cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize, 6)
    ctx.fillStyle = tileColor(tile.value)
    ctx.fill()

    if (scale > 0.35) {
      ctx.fillStyle = tileTextColor(tile.value)
      ctx.font = `bold ${tileFontSize(tile.value, size) * Math.min(1, scale)}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(String(tile.value), cx, cy + 2)
    }
  }

  roundRect(x, y, w, h, r) {
    const ctx = this.ctx
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  hitTest(btn, px, py) {
    return px >= btn.x && px <= btn.x + btn.w && py >= btn.y && py <= btn.y + btn.h
  }
}

module.exports = Renderer
