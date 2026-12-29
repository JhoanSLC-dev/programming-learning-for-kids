/** Escenario visual: un robot en una cuadrícula (retos espaciales). */
export type Dir = 'N' | 'E' | 'S' | 'O'

export interface RobotConfig {
  cols: number
  rows: number
  start: { x: number; y: number; dir: Dir }
  goal: { x: number; y: number }
  walls: { x: number; y: number }[]
}

export interface RobotState {
  config: RobotConfig
  x: number
  y: number
  dir: Dir
  path: { x: number; y: number }[]
  crashed: boolean
  reachedGoal: boolean
}

const DELTA: Record<Dir, [number, number]> = { N: [0, -1], E: [1, 0], S: [0, 1], O: [-1, 0] }
const RIGHT: Record<Dir, Dir> = { N: 'E', E: 'S', S: 'O', O: 'N' }
const LEFT: Record<Dir, Dir> = { N: 'O', O: 'S', S: 'E', E: 'N' }

/** Copia el tablero campo a campo (acepta proxies reactivos, que structuredClone rechaza). */
export function createRobot(source: RobotConfig): RobotState {
  const config: RobotConfig = {
    cols: source.cols,
    rows: source.rows,
    start: { x: source.start.x, y: source.start.y, dir: source.start.dir },
    goal: { x: source.goal.x, y: source.goal.y },
    walls: source.walls.map((w) => ({ x: w.x, y: w.y })),
  }
  const { x, y, dir } = config.start
  return { config, x, y, dir, path: [{ x, y }], crashed: false, reachedGoal: x === config.goal.x && y === config.goal.y }
}

/** Devuelve null si se movió, o el motivo del choque. */
export function robotCommand(r: RobotState, command: 'avanzar' | 'girarderecha' | 'girarizquierda'): 'borde' | 'muro' | null {
  if (command === 'girarderecha') r.dir = RIGHT[r.dir]
  else if (command === 'girarizquierda') r.dir = LEFT[r.dir]
  else {
    const [dx, dy] = DELTA[r.dir]
    const nx = r.x + dx
    const ny = r.y + dy
    const reason = nx < 0 || ny < 0 || nx >= r.config.cols || ny >= r.config.rows ? 'borde' : r.config.walls.some((w) => w.x === nx && w.y === ny) ? 'muro' : null
    if (reason) {
      r.crashed = true
      return reason
    }
    r.x = nx
    r.y = ny
    r.path.push({ x: nx, y: ny })
  }
  r.reachedGoal = r.x === r.config.goal.x && r.y === r.config.goal.y
  return null
}
