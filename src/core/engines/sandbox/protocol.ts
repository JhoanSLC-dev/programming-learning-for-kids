import { z } from 'zod'
import type { TreeNode } from './collect'
import type { JsValue } from './runtime'

/** Mensajes iframe → padre. Todo lo que no valida (forma o token) se descarta. */
const TreeNodeSchema: z.ZodType<TreeNode> = z.lazy(() =>
  z.object({
    i: z.number().int().min(0),
    tag: z.string().max(60),
    id: z.string().max(200),
    cls: z.string().max(300),
    start: z.number().int().nullable(),
    end: z.number().int().nullable(),
    text: z.string().max(60),
    kids: z.array(TreeNodeSchema).max(400),
  }),
)
const ElementInfoSchema = z.object({
  tag: z.string(),
  text: z.string().max(400),
  attrs: z.record(z.string(), z.string().nullable()),
  styles: z.record(z.string(), z.string()),
})

const JsValueSchema: z.ZodType<JsValue> = z.lazy(() =>
  z.union([z.null(), z.boolean(), z.number(), z.string().max(2000), z.array(JsValueSchema).max(100), z.record(z.string(), JsValueSchema)]),
)
const ConsoleLineSchema = z.object({ level: z.enum(['log', 'info', 'warn', 'error']), text: z.string().max(500), line: z.number().int().nullable() })
const JsErrorSchema = z.object({ name: z.string().max(60), message: z.string().max(300), line: z.number().int().nullable() })
const StorageSchema = z.record(z.string().max(200), z.string().max(100_000))
const JsRunSchema = z.object({
  console: z.array(ConsoleLineSchema).max(200),
  errors: z.array(JsErrorSchema).max(20),
  state: z.record(z.string(), JsValueSchema),
  storage: StorageSchema,
  notices: z.array(z.string().max(220)).max(200),
})

export const ChildMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('ready') }),
  z.object({ type: z.literal('rendered'), tree: z.array(TreeNodeSchema).max(1) }),
  z.object({ type: z.literal('hover'), line: z.number().int().nullable(), node: z.number().int().nullable() }),
  z.object({ type: z.literal('notice'), kind: z.enum(['link', 'form']), text: z.string().max(300) }),
  z.object({
    type: z.literal('snapshot'),
    id: z.number().int(),
    data: z.record(z.string(), z.array(ElementInfoSchema).max(50).nullable()),
    js: JsRunSchema.nullable().optional(),
  }),
  // ── Modo live (JavaScript) ──
  z.object({ type: z.literal('loaded') }),
  z.object({ type: z.literal('acted'), id: z.number().int(), ok: z.boolean() }),
  z.object({ type: z.literal('console'), line: ConsoleLineSchema }),
  z.object({ type: z.literal('jserror'), error: JsErrorSchema }),
  z.object({ type: z.literal('state'), data: z.record(z.string(), JsValueSchema) }),
  z.object({ type: z.literal('storage'), data: StorageSchema }),
  /** La página pidió algo a su servidor con fetch (el taller lo responde con el servidor simulado). */
  z.object({
    type: z.literal('fetch'),
    id: z.number().int(),
    request: z.object({ method: z.enum(['GET', 'POST', 'PUT', 'DELETE']), path: z.string().min(1).max(500), body: JsValueSchema.optional() }),
  }),
])
export type ChildMessage = z.infer<typeof ChildMessageSchema>

export function parseChildMessage(data: unknown, token: string): ChildMessage | null {
  if (typeof data !== 'object' || data === null || (data as { token?: unknown }).token !== token) return null
  const parsed = ChildMessageSchema.safeParse(data)
  return parsed.success ? parsed.data : null
}
