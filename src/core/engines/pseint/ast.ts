export type VarType = 'entero' | 'real' | 'cadena' | 'logico'

export type BinaryOp = '+' | '-' | '*' | '/' | '^' | 'mod' | '=' | '<>' | '<' | '>' | '<=' | '>=' | 'y' | 'o'

export type Expr =
  | { kind: 'num'; value: number; line: number }
  | { kind: 'str'; value: string; line: number }
  | { kind: 'bool'; value: boolean; line: number }
  | { kind: 'var'; name: string; line: number }
  | { kind: 'neg' | 'not'; arg: Expr; line: number }
  | { kind: 'bin'; op: BinaryOp; left: Expr; right: Expr; line: number }
  | { kind: 'call'; name: string; args: Expr[]; line: number }

export type Stmt =
  | { kind: 'define'; names: string[]; type: VarType; line: number }
  | { kind: 'assign'; name: string; expr: Expr; line: number }
  | { kind: 'write'; exprs: Expr[]; newline: boolean; line: number }
  | { kind: 'read'; names: string[]; line: number }
  | { kind: 'if'; cond: Expr; then: Stmt[]; else: Stmt[] | null; line: number; endLine: number }
  | { kind: 'while'; cond: Expr; body: Stmt[]; line: number; endLine: number }
  | { kind: 'for'; name: string; from: Expr; to: Expr; step: Expr | null; body: Stmt[]; line: number; endLine: number }
  | { kind: 'callStmt'; name: string; args: Expr[]; line: number }

export interface SubDef {
  name: string
  params: string[]
  returnVar: string | null
  body: Stmt[]
  line: number
  endLine: number
}

export interface Program {
  name: string
  body: Stmt[]
  subs: SubDef[]
  line: number
  endLine: number
}
