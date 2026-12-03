import { describe, expect, it } from 'vitest'
import { javaModules } from './library'
import { renderModuleTemplate } from './templateEngine'

const findModule = (id: string) => {
  const item = javaModules.find((candidate) => candidate.id === id)
  if (!item) throw new Error(`Missing module fixture: ${id}`)
  return item
}

describe('renderModuleTemplate', () => {
  it('does not render a required value that the user has not supplied', () => {
    const result = renderModuleTemplate(findModule('for-loop'), {
      variable: 'index',
      limit: 'items.length',
      increment: 'index++'
    })

    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('Expected the missing start value to block preview')
    expect(result.missing).toContain('start')
  })

  it('substitutes only the explicit values into the selected template', () => {
    const result = renderModuleTemplate(findModule('for-loop'), {
      variable: 'index',
      start: '2',
      limit: 'items.length',
      increment: 'index += 2'
    })

    expect(result).toEqual({
      ok: true,
      code: 'for (int index = 2; index < items.length; index += 2) {\n    \n}\n'
    })
  })

  it('allows an omitted optional field without inventing a value', () => {
    const result = renderModuleTemplate(findModule('class-declaration'), { className: 'Student' })

    expect(result).toEqual({ ok: true, code: 'public class Student {\n\n}\n' })
  })

  it('preserves exact multiline code supplied to a code parameter', () => {
    const cases = '    case 1:\n        break;'
    const result = renderModuleTemplate(findModule('switch-statement'), { expression: 'day', cases })

    expect(result).toEqual({ ok: true, code: `switch (day) {\n${cases}\n}\n` })
  })

  it('rejects Java keywords as identifiers and fractional array sizes', () => {
    const invalidIdentifier = renderModuleTemplate(findModule('variable-declaration'), {
      type: 'int', name: 'int', value: '1'
    })
    const fractionalSize = renderModuleTemplate(findModule('array-declaration'), {
      type: 'int', name: 'values', size: '2.5'
    })

    expect(invalidIdentifier.ok).toBe(false)
    if (invalidIdentifier.ok) throw new Error('Expected the Java keyword to be rejected')
    expect(invalidIdentifier.invalid.find((entry) => entry.id === 'name')?.message).toContain('keyword')
    expect(fractionalSize.ok).toBe(false)
    if (fractionalSize.ok) throw new Error('Expected the fractional array size to be rejected')
    expect(fractionalSize.invalid.find((entry) => entry.id === 'size')?.message).toContain('numeric literal')
  })

  it('provides unique module IDs and at least one future voice alias per module', () => {
    const ids = javaModules.map((item) => item.id)
    expect(javaModules).toHaveLength(30)
    expect(new Set(ids).size).toBe(ids.length)
    expect(javaModules.every((item) => item.voiceAliases.length > 0)).toBe(true)
  })
})
