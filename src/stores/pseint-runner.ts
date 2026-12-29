import type { ShallowRef } from 'vue'
import type { EngineError, FrameView, OutputLine, StageView } from '@/core/engines'
import type { InputRequest, PseintRun, RunStatus } from '@/core/engines/pseint'
import { usePreferencesStore } from './preferences'

export const SPEED_MS = { lento: 700, normal: 300, rapido: 60, instantaneo: 0 } as const

/** Instantánea reactiva de la ejecución en curso (el runner es un objeto mutable no reactivo). */
export interface ExecView {
  status: RunStatus
  playing: boolean
  line: number | null
  output: OutputLine[]
  frames: FrameView[]
  stage: StageView | null
  inputRequest: InputRequest | null
  error: EngineError | null
}

/**
 * Ejecutar / Pausar / Paso a paso / Responder un Leer, para el taller y el modo libre.
 * `create` arma la ejecución (null = ahora no se puede); `onFinish` se llama una vez por ejecución.
 */
export function createPseintRunner(opts: { exec: ShallowRef<ExecView | null>; create: () => PseintRun | null; onFinish?: (run: PseintRun) => void }) {
  let runner: PseintRun | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let playing = false
  /** Si la ejecución se bloqueó en Leer durante Ejecutar, al responder sigue sola. */
  let resumeAfterInput = false
  let finished = false

  function sync(): void {
    if (!runner) return
    opts.exec.value = {
      status: runner.status,
      playing,
      line: runner.line,
      output: runner.output.map((o) => ({ ...o })),
      frames: runner.frames(),
      stage: runner.stage(),
      inputRequest: runner.inputRequest ? { ...runner.inputRequest } : null,
      error: runner.error,
    }
    if (runner.finished && !finished) {
      finished = true
      opts.onFinish?.(runner)
    }
  }
  function ensure(): boolean {
    if (!runner || runner.finished) {
      const next = opts.create()
      if (!next) return false
      runner = next
      finished = false
    }
    return true
  }
  function loop(): void {
    clearTimeout(timer)
    if (!runner || !playing) return
    const speed = usePreferencesStore().prefs.runSpeed
    if (speed === 'instantaneo') runner.runUntilBlocked()
    else runner.step()
    if (runner.status !== 'paused') {
      resumeAfterInput = runner.status === 'waiting-input'
      playing = false
    }
    sync()
    if (playing) timer = setTimeout(loop, SPEED_MS[speed])
  }
  function play(): void {
    if (!ensure()) return
    playing = true
    loop()
  }
  function pause(): void {
    playing = false
    clearTimeout(timer)
    sync()
  }
  function stepOnce(): void {
    if (!ensure() || !runner) return
    playing = false
    resumeAfterInput = false
    clearTimeout(timer)
    runner.step()
    sync()
  }
  /** Suelta la ejecución sin tocar lo que se ve en pantalla. */
  function stop(): void {
    playing = false
    resumeAfterInput = false
    clearTimeout(timer)
    runner = null
  }
  /** Reiniciar: descarta la ejecución actual (el código no cambia). */
  function restart(): void {
    stop()
    opts.exec.value = null
  }
  function submitInput(text: string): void {
    if (!runner || runner.status !== 'waiting-input') return
    runner.provideInput(text)
    if (resumeAfterInput) {
      playing = true
      loop()
    } else sync()
  }
  const running = (): boolean => runner !== null && !runner.finished
  return { play, pause, stepOnce, stop, restart, submitInput, running }
}
