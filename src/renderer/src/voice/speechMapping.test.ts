import { describe, expect, it } from 'vitest'
import { javaModules } from '../modules/library'
import { mapSpeechToParameters } from './speechMapping'

const forLoop = javaModules.find((item) => item.id === 'for-loop')!

describe('mapSpeechToParameters', () => {
  it('maps explicitly labelled parameter values', () => {
    const result = mapSpeechToParameters(forLoop, 'for loop variable i, start 0, limit items.length, increment i plus plus')

    expect(result).toEqual({
      values: { variable: 'i', start: '0', limit: 'items.length', increment: 'i++' },
      missing: [],
      ambiguous: [],
      moduleMismatch: null
    })
  })

  it('leaves the start value missing when the user says from-to without a start', () => {
    const result = mapSpeechToParameters(forLoop, 'for loop from i to n, increment i plus plus')

    expect(result.values).toEqual({ variable: 'i', limit: 'n', increment: 'i++' })
    expect(result.missing).toEqual(['start'])
  })

  it('supports the supplied Hindi parameter labels without translating values', () => {
    const result = mapSpeechToParameters(forLoop, 'चर i, शुरुआत 0, सीमा n, इंक्रीमेंट i प्लस प्लस')

    expect(result.values).toEqual({ variable: 'i', start: '0', limit: 'n', increment: 'i++' })
    expect(result.missing).toEqual([])
  })

  it('marks conflicting repetitions as ambiguous instead of choosing one', () => {
    const result = mapSpeechToParameters(forLoop, 'variable i, start 0, start 1, limit n, increment i++')

    expect(result.ambiguous).toContain('start')
    expect(result.values.start).toBeUndefined()
    expect(result.missing).toContain('start')
  })

  it('does not apply values when the spoken module differs from the selected module', () => {
    const result = mapSpeechToParameters(forLoop, 'print statement value total')

    expect(result.moduleMismatch).toBe('Print statement')
    expect(result.values).toEqual({})
    expect(result.missing).toEqual(['variable', 'start', 'limit', 'increment'])
  })
})
