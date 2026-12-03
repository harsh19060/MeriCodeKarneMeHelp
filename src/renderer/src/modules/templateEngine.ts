import type { CodeModule, ModuleParameter, TemplateResult } from './types'

const javaKeywords = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const',
  'continue', 'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float',
  'for', 'goto', 'if', 'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native',
  'new', 'package', 'private', 'protected', 'public', 'return', 'short', 'static', 'strictfp',
  'super', 'switch', 'synchronized', 'this', 'throw', 'throws', 'transient', 'try', 'void',
  'volatile', 'while', 'true', 'false', 'null', '_', 'var', 'yield', 'record', 'sealed', 'permits'
])

const identifierPattern = /^[A-Za-z_$][A-Za-z0-9_$]*$/
const typePattern = /^[A-Za-z_$][A-Za-z0-9_$.]*(?:\s*<\s*[A-Za-z_$][A-Za-z0-9_$.]*(?:\s*,\s*[A-Za-z_$][A-Za-z0-9_$.]*)*\s*>)?(?:\[\])?$/
const numberPattern = /^\d+$/

function validateValue(parameter: ModuleParameter, value: string): string | null {
  if (!value.trim()) return parameter.required ? 'This value is required.' : null

  switch (parameter.kind) {
    case 'identifier':
      if (!identifierPattern.test(value.trim())) return 'Use a Java identifier such as name or _count.'
      if (javaKeywords.has(value.trim())) return 'A Java keyword cannot be used as an identifier.'
      return null
    case 'type':
      return typePattern.test(value.trim()) ? null : 'Enter a Java type such as int, String, or List<String>.'
    case 'number':
      return numberPattern.test(value.trim()) ? null : 'Enter a numeric literal.'
    case 'expression':
    case 'code':
      return null
  }
}

export function renderModuleTemplate(module: CodeModule, values: Record<string, string>): TemplateResult {
  const missing: string[] = []
  const invalid: Array<{ id: string; message: string }> = []

  for (const parameter of module.parameters) {
    const value = values[parameter.id] ?? ''
    if (parameter.required && !value.trim()) missing.push(parameter.id)
    const message = validateValue(parameter, value)
    if (message) invalid.push({ id: parameter.id, message })
  }

  const placeholders = [...module.template.matchAll(/\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*\}\}/g)].map((match) => match[1])
  const defined = new Set(module.parameters.map((item) => item.id))
  const unknown = [...new Set(placeholders.filter((name) => !defined.has(name)))]
  for (const name of unknown) invalid.push({ id: name, message: 'Template contains an undefined parameter.' })

  if (missing.length || invalid.length) return { ok: false, missing, invalid }

  const parameterKinds = new Map(module.parameters.map((item) => [item.id, item.kind]))
  const code = module.template.replace(/\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*\}\}/g, (_placeholder, name: string) => {
    const value = values[name] ?? ''
    return parameterKinds.get(name) === 'code' ? value : value.trim()
  })

  return { ok: true, code }
}
