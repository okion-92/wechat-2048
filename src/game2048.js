// 2048 核心逻辑（与渲染、输入完全解耦）
const SIZE = 4

class Tile {
  constructor(row, col, value) {
    this.value = value
    this.row = row
    this.col = col
    this.prevRow = null   // 动画起点；null 表示新生成
    this.prevCol = null
    this.mergedFrom = null // 合并产生的方块标记（用于弹出动画）
    this.isNew = false
  }

  savePosition() {
    this.prevRow = this.row
    this.prevCol = this.col
  }

  updatePosition(row, col) {
    this.row = row
    this.col = col
  }
}

class Game2048 {
  constructor() {
    this.size = SIZE
    this.score = 0
    this.best = 0
    this.over = false
    this.won = false
    this.grid = []
    this.deadTiles = [] // 合并后待消失的源方块，仅用于动画
  }

  setup() {
    this.grid = []
    for (let r = 0; r < SIZE; r++) {
      this.grid.push(new Array(SIZE).fill(null))
    }
    this.score = 0
    this.over = false
    this.won = false
    this.deadTiles = []
    this.addRandomTile()
    this.addRandomTile()
  }

  emptyCells() {
    const cells = []
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (!this.grid[r][c]) cells.push({ row: r, col: c })
      }
    }
    return cells
  }

  addRandomTile() {
    const cells = this.emptyCells()
    if (!cells.length) return
    const { row, col } = cells[Math.floor(Math.random() * cells.length)]
    const tile = new Tile(row, col, Math.random() < 0.9 ? 2 : 4)
    tile.isNew = true
    this.grid[row][col] = tile
  }

  // 每次移动前：保存位置、清理上一轮动画标记
  prepare() {
    this.deadTiles = []
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const tile = this.grid[r][c]
        if (tile) {
          tile.savePosition()
          tile.mergedFrom = null
          tile.isNew = false
        }
      }
    }
  }

  getVector(dir) {
    // 0 上 / 1 右 / 2 下 / 3 左
    return [
      { row: -1, col: 0 },
      { row: 0, col: 1 },
      { row: 1, col: 0 },
      { row: 0, col: -1 }
    ][dir]
  }

  buildTraversals(vector) {
    const rows = []
    const cols = []
    for (let i = 0; i < SIZE; i++) {
      rows.push(i)
      cols.push(i)
    }
    if (vector.row === 1) rows.reverse()
    if (vector.col === 1) cols.reverse()
    return { rows, cols }
  }

  inBounds(c) {
    return c.row >= 0 && c.row < SIZE && c.col >= 0 && c.col < SIZE
  }

  // 沿向量找到最远空格，以及再下一格（可能可合并）
  findFarthest(row, col, vector) {
    let prev
    let cur = { row, col }
    do {
      prev = cur
      cur = { row: prev.row + vector.row, col: prev.col + vector.col }
    } while (this.inBounds(cur) && !this.grid[cur.row][cur.col])
    return {
      farthest: prev,
      next: this.inBounds(cur) ? cur : null
    }
  }

  // 执行一次移动，返回棋盘是否变化
  move(dir) {
    if (this.over) return false

    const vector = this.getVector(dir)
    const trav = this.buildTraversals(vector)
    let moved = false

    this.prepare()

    trav.rows.forEach((row) => {
      trav.cols.forEach((col) => {
        const tile = this.grid[row][col]
        if (!tile) return

        const pos = this.findFarthest(row, col, vector)
        const next = pos.next ? this.grid[pos.next.row][pos.next.col] : null

        if (next && next.value === tile.value && !next.mergedFrom) {
          // 合并：在目标格生成新方块，两个源方块进入 deadTiles 做滑入动画
          const merged = new Tile(pos.next.row, pos.next.col, tile.value * 2)
          merged.mergedFrom = [tile, next]
          merged.prevRow = pos.next.row
          merged.prevCol = pos.next.col

          this.grid[pos.next.row][pos.next.col] = merged
          this.grid[row][col] = null
          tile.updatePosition(pos.next.row, pos.next.col)

          this.deadTiles.push(tile, next)
          this.score += merged.value
          if (merged.value === 2048) this.won = true
          moved = true
        } else {
          // 普通滑动
          if (pos.farthest.row !== row || pos.farthest.col !== col) {
            this.grid[pos.farthest.row][pos.farthest.col] = tile
            this.grid[row][col] = null
            tile.updatePosition(pos.farthest.row, pos.farthest.col)
            moved = true
          }
        }
      })
    })

    if (moved) {
      this.addRandomTile()
      if (!this.movesAvailable()) this.over = true
    }
    return moved
  }

  movesAvailable() {
    if (this.emptyCells().length) return true
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = this.grid[r][c].value
        if (c < SIZE - 1 && this.grid[r][c + 1].value === v) return true
        if (r < SIZE - 1 && this.grid[r + 1][c].value === v) return true
      }
    }
    return false
  }

  // 动画结束后清理状态
  finalizeAnimation() {
    this.deadTiles = []
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const tile = this.grid[r][c]
        if (tile) {
          tile.prevRow = tile.row
          tile.prevCol = tile.col
          tile.isNew = false
          tile.mergedFrom = null
        }
      }
    }
  }

  allTiles() {
    const list = []
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (this.grid[r][c]) list.push(this.grid[r][c])
      }
    }
    return list
  }
}

module.exports = Game2048
