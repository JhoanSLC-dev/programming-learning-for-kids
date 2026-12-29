<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { basicSetup } from 'codemirror'
import { Decoration, EditorView, MatchDecorator, ViewPlugin, type DecorationSet, type ViewUpdate } from '@codemirror/view'
import { Compartment, EditorState, StateEffect, StateField, type Extension } from '@codemirror/state'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import { pseintCompletions, pseintLanguage } from '@/app/editor/pseint-language'

/**
 * CodeMirror 6 ligado a los tokens del tema (variables CSS). Sin ligaduras.
 * - marks: resalta líneas (error, foco de Investigar, líneas ejecutadas).
 * - Los huecos ___ del nivel Completar se marcan visualmente.
 * - insertSnippet(): usado por el Modo Asistido; escribe en el mismo buffer.
 * - completions: palabras del autocompletado de PSeInt; en HTML/CSS se usa el del lenguaje.
 * - autocomplete: solo en Modo Libre. Sin cierre automático de etiquetas: cerrar es parte de aprender.
 * - pointerLine: línea bajo el puntero (enlaza con la vista previa en Rayos X).
 */
export type EditorLanguage = 'pseint' | 'html' | 'css' | 'js' | 'sql'
export interface LineMark {
  line: number
  tone: 'error' | 'focus' | 'run' | 'active'
}

const props = withDefaults(
  defineProps<{ fontSize?: number; label: string; marks?: LineMark[]; completions?: string[]; language?: EditorLanguage; autocomplete?: boolean; readonly?: boolean }>(),
  { fontSize: 16, marks: () => [], completions: () => [], language: 'pseint', autocomplete: false, readonly: false },
)
const code = defineModel<string>({ required: true })
const emit = defineEmits<{ pointerLine: [line: number | null] }>()

const host = ref<HTMLDivElement>()
let view: EditorView | undefined
const sizeCompartment = new Compartment()
const completeCompartment = new Compartment()
const languageCompartment = new Compartment()
const readonlyCompartment = new Compartment()
const readonlyExt = (): Extension => [EditorState.readOnly.of(props.readonly), EditorView.editable.of(!props.readonly)]
/** HTML, CSS, JS y SQL se cargan bajo demanda: las lecciones de PSeInt no pagan su peso. */
interface WebLang {
  language: Extension
  completion: Extension
}
type WebLangId = Exclude<EditorLanguage, 'pseint'>
const webLangs: Partial<Record<WebLangId, WebLang>> = {}
async function loadWebLang(lang: WebLangId): Promise<void> {
  if (webLangs[lang]) return
  if (lang === 'html') {
    const m = await import('@codemirror/lang-html')
    webLangs.html = { language: m.htmlLanguage, completion: m.htmlLanguage.data.of({ autocomplete: m.htmlCompletionSource }) }
  } else if (lang === 'js') {
    const m = await import('@codemirror/lang-javascript')
    webLangs.js = { language: m.javascriptLanguage, completion: m.javascriptLanguage.data.of({ autocomplete: m.localCompletionSource }) }
  } else if (lang === 'sql') {
    const m = await import('@codemirror/lang-sql')
    webLangs.sql = { language: m.SQLite.language, completion: m.SQLite.language.data.of({ autocomplete: m.keywordCompletionSource(m.SQLite, true) }) }
  } else {
    const m = await import('@codemirror/lang-css')
    webLangs.css = { language: m.cssLanguage, completion: m.cssLanguage.data.of({ autocomplete: m.cssCompletionSource }) }
  }
}
const languageExt = (): Extension => (props.language === 'pseint' ? pseintLanguage : (webLangs[props.language]?.language ?? []))
// El autocompletado de basicSetup toma sus fuentes de los datos del lenguaje.
function completionExt(): Extension {
  if (!props.autocomplete) return []
  if (props.language !== 'pseint') return webLangs[props.language]?.completion ?? []
  return props.completions.length ? pseintLanguage.data.of({ autocomplete: pseintCompletions(props.completions) }) : []
}
function reconfigure(): void {
  view?.dispatch({ effects: [languageCompartment.reconfigure(languageExt()), completeCompartment.reconfigure(completionExt())] })
}

const highlight = HighlightStyle.define([
  // Colores por rol: instrucciones, cajas (variables), texto y números.
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword], color: 'var(--c-action)', fontWeight: '600' },
  { tag: t.variableName, color: 'var(--c-variable)' },
  { tag: [t.string, t.special(t.string)], color: 'var(--c-string)' },
  { tag: [t.number, t.bool, t.null], color: 'var(--c-number)' },
  { tag: [t.comment, t.lineComment, t.blockComment], color: 'var(--c-muted)', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.propertyName], color: 'var(--c-info)' },
  { tag: [t.tagName, t.className, t.labelName], color: 'var(--c-accent)' },
  { tag: t.attributeName, color: 'var(--c-info)' },
  { tag: [t.angleBracket, t.brace, t.punctuation], color: 'var(--c-muted)' },
  { tag: t.invalid, color: 'var(--c-danger)' },
])

const tint = (v: string, pct: number): string => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`
const baseTheme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'var(--c-surface)', color: 'var(--c-text)' },
  '.cm-scroller': { fontFamily: 'var(--font-mono)', lineHeight: '1.65' },
  '.cm-content': { fontVariantLigatures: 'none', fontFeatureSettings: '"liga" 0, "calt" 0', caretColor: 'var(--c-accent)' },
  '.cm-cursor': { borderLeftColor: 'var(--c-accent)', borderLeftWidth: '2px' },
  '.cm-gutters': { backgroundColor: 'var(--c-surface)', color: 'var(--c-muted)', border: 'none', borderRight: '1px solid var(--c-border)' },
  '.cm-lineNumbers .cm-gutterElement': { minWidth: '3ch', padding: '0 0.75rem 0 1rem' },
  '.cm-activeLine': { backgroundColor: tint('--c-accent', 6) },
  '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--c-text)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: `${tint('--c-accent', 28)} !important` },
  '&.cm-focused': { outline: 'none' },
  '.cm-mark-error': { backgroundColor: tint('--c-danger', 14), boxShadow: 'inset 3px 0 var(--c-danger)' },
  '.cm-mark-focus': { backgroundColor: tint('--c-info', 16), boxShadow: 'inset 3px 0 var(--c-info)' },
  '.cm-mark-run': { boxShadow: 'inset 3px 0 var(--c-accent)' },
  '.cm-mark-active': { backgroundColor: tint('--c-accent', 20), boxShadow: 'inset 3px 0 var(--c-accent)' },
  '.cm-tooltip-autocomplete': { backgroundColor: 'var(--c-surface-2)', border: '1px solid var(--c-border)', fontFamily: 'var(--font-mono)' },
  '.cm-tooltip-autocomplete ul li[aria-selected]': { backgroundColor: tint('--c-accent', 30), color: 'var(--c-text)' },
  '.cm-gap': { backgroundColor: tint('--c-warning', 22), outline: '1px dashed var(--c-warning)', borderRadius: '3px' },
})
const sizeTheme = (px: number): Extension => EditorView.theme({ '&': { fontSize: `${px}px` } })

const setMarks = StateEffect.define<LineMark[]>()
const marksField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    let next = deco.map(tr.changes)
    for (const e of tr.effects) {
      if (!e.is(setMarks)) continue
      const doc = tr.state.doc
      next = Decoration.set(
        e.value.filter((m) => m.line >= 1 && m.line <= doc.lines).map((m) => Decoration.line({ class: `cm-mark-${m.tone}` }).range(doc.line(m.line).from)),
        true,
      )
    }
    return next
  },
  provide: (f) => EditorView.decorations.from(f),
})

const gapMatcher = new MatchDecorator({ regexp: /___/g, decoration: Decoration.mark({ class: 'cm-gap' }) })
const gapPlugin = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet
    constructor(v: EditorView) {
      this.decorations = gapMatcher.createDeco(v)
    }
    update(u: ViewUpdate): void {
      this.decorations = gapMatcher.updateDeco(u, this.decorations)
    }
  },
  { decorations: (v) => v.decorations },
)

let lastPointer: number | null = null
onMounted(() => {
  view = new EditorView({
    parent: host.value!,
    state: EditorState.create({
      doc: code.value,
      extensions: [
        basicSetup,
        languageCompartment.of(languageExt()),
        readonlyCompartment.of(readonlyExt()),
        completeCompartment.of(completionExt()),
        syntaxHighlighting(highlight),
        baseTheme,
        EditorView.lineWrapping,
        marksField,
        gapPlugin,
        sizeCompartment.of(sizeTheme(props.fontSize)),
        EditorView.contentAttributes.of({ 'aria-label': props.label }),
        EditorView.domEventHandlers({
          mousemove(e, v) {
            const pos = v.posAtCoords({ x: e.clientX, y: e.clientY })
            const line = pos === null ? null : v.state.doc.lineAt(pos).number
            if (line !== lastPointer) emit('pointerLine', (lastPointer = line))
          },
          mouseleave() {
            if (lastPointer !== null) emit('pointerLine', (lastPointer = null))
          },
        }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) code.value = u.state.doc.toString()
        }),
      ],
    }),
  })
  view.dispatch({ effects: setMarks.of(props.marks) })
  if (props.language !== 'pseint') void loadWebLang(props.language).then(reconfigure)
})

watch(code, (value) => {
  if (view && value !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } })
})
watch(
  () => props.readonly,
  () => view?.dispatch({ effects: readonlyCompartment.reconfigure(readonlyExt()) }),
)
watch(
  () => props.fontSize,
  (px) => view?.dispatch({ effects: sizeCompartment.reconfigure(sizeTheme(px)) }),
)
watch(
  () => [props.completions, props.autocomplete, props.language] as const,
  ([, , lang]) => {
    reconfigure()
    if (lang !== 'pseint') void loadWebLang(lang).then(reconfigure)
  },
)
watch(
  () => props.marks,
  (marks) => view?.dispatch({ effects: setMarks.of(marks) }),
  { deep: true },
)
onBeforeUnmount(() => view?.destroy())

/** Inserta un bloque en una línea nueva bajo el cursor, conservando la sangría. */
function insertSnippet(text: string, select?: string): void {
  if (!view) return
  const { state } = view
  const line = state.doc.lineAt(state.selection.main.head)
  const empty = state.doc.length === 0
  const indent = empty ? '' : (/^\s*/.exec(line.text)?.[0] ?? '') || (line.number > 1 ? '    ' : '')
  const block = text.split('\n').map((l, i) => (i === 0 ? l : indent + l)).join('\n')
  const blankLine = line.text.trim() === ''
  const from = blankLine ? line.from : line.to
  const insert = blankLine ? indent + block : `\n${indent}${block}`
  // Deja seleccionado el texto a reemplazar (o el primer texto entre comillas) para escribir encima.
  const quoted = /"([^"]*)"/.exec(insert)
  const at = select ? insert.indexOf(select) : -1
  const selection =
    at >= 0
      ? { anchor: from + at, head: from + at + select!.length }
      : quoted
        ? { anchor: from + quoted.index + 1, head: from + quoted.index + 1 + quoted[1]!.length }
        : { anchor: from + insert.length }
  view.dispatch({ changes: { from, to: line.to, insert }, selection })
  view.focus()
}
defineExpose({ insertSnippet })
</script>

<template>
  <div ref="host" class="h-full min-h-0 overflow-hidden" />
</template>
