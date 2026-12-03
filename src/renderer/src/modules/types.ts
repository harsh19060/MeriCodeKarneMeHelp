export type ModuleCategory =
  | 'Basic'
  | 'Control flow'
  | 'Object-oriented'
  | 'Exception handling'
  | 'Collections'

export type ParameterKind = 'identifier' | 'type' | 'expression' | 'number' | 'code'

export interface ModuleParameter {
  id: string
  label: string
  description: string
  voiceAliases: string[]
  kind: ParameterKind
  required: boolean
  placeholder: string
}

export interface CodeModule {
  id: string
  name: string
  category: ModuleCategory
  description: string
  voiceAliases: string[]
  template: string
  parameters: ModuleParameter[]
}

export type TemplateResult =
  | { ok: true; code: string }
  | { ok: false; missing: string[]; invalid: Array<{ id: string; message: string }> }
