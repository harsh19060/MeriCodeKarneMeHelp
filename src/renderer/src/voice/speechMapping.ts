import { javaModules } from '../modules/library'
import type { CodeModule } from '../modules/types'

export interface SpeechMapping {
  values: Record<string, string>
  missing: string[]
  ambiguous: string[]
  moduleMismatch: string | null
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeSpokenOperators(value: string): string {
  return value
    .replace(/\s+\bplus\s+plus\b/gi, '++')
    .replace(/\s+\bminus\s+minus\b/gi, '--')
    .replace(/\s+\bplus\s+equals\b/gi, '+=')
    .replace(/\s+\bminus\s+equals\b/gi, '-=')
    .replace(/\s+प्लस\s+प्लस/g, '++')
    .replace(/\s+माइनस\s+माइनस/g, '--')
    .replace(/\s+प्लस\s+इक्वल्स/g, '+=')
    .replace(/\s+माइनस\s+इक्वल्स/g, '-=')
    .trim()
}

function getModulePrefix(text: string): { remainder: string; moduleMismatch: string | null } {
  const lowered = text.toLocaleLowerCase()
  const mentioned = javaModules
    .flatMap((item) => item.voiceAliases.map((alias) => ({ item, alias })))
    .sort((a, b) => b.alias.length - a.alias.length)
    .find(({ alias }) => lowered === alias || lowered.startsWith(`${alias} `) || lowered.startsWith(`${alias},`) || lowered.startsWith(`${alias}:`))

  if (!mentioned) return { remainder: text, moduleMismatch: null }
  return {
    remainder: text.slice(mentioned.alias.length).replace(/^[\s,:-]+/, ''),
    moduleMismatch: mentioned.item.id
  }
}

export function mapSpeechToParameters(module: CodeModule, transcript: string): SpeechMapping {
  const normalizedTranscript = transcript.trim()
  const prefix = getModulePrefix(normalizedTranscript)
  if (prefix.moduleMismatch && prefix.moduleMismatch !== module.id) {
    const mentionedModule = javaModules.find((item) => item.id === prefix.moduleMismatch)
    return {
      values: {},
      missing: module.parameters.filter((parameter) => parameter.required).map((parameter) => parameter.id),
      ambiguous: [],
      moduleMismatch: mentionedModule?.name ?? null
    }
  }

  let text = prefix.moduleMismatch === module.id ? prefix.remainder : normalizedTranscript
  const candidates = new Map<string, string[]>()

  const addCandidate = (id: string, rawValue: string): void => {
    const value = normalizeSpokenOperators(rawValue.replace(/[\s,;]+$/, '').replace(/\s+and\s*$/i, ''))
    if (!value) return
    candidates.set(id, [...(candidates.get(id) ?? []), value])
  }

  const aliases = module.parameters.flatMap((parameter) =>
    parameter.voiceAliases.map((alias) => ({ id: parameter.id, alias }))
  )
  const aliasByName = new Map(aliases.map((entry) => [entry.alias.toLocaleLowerCase(), entry.id]))
  const alternatives = [...new Set(aliases.map((entry) => entry.alias))]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp)
    .join('|')

  if (alternatives) {
    const markerPattern = new RegExp(`(?:^|[,;]\\s*|\\s+)(${alternatives})(?::\\s*|\\s+(?:is|equals|to)\\s+|\\s+)`, 'giu')
    const markers: Array<{ id: string; end: number; start: number }> = []
    let match: RegExpExecArray | null
    while ((match = markerPattern.exec(text)) !== null) {
      const alias = match[1]?.toLocaleLowerCase()
      const id = alias ? aliasByName.get(alias) : undefined
      if (id) markers.push({ id, end: markerPattern.lastIndex, start: match.index })
      if (markerPattern.lastIndex === match.index) markerPattern.lastIndex += 1
    }

    markers.forEach((marker, index) => {
      const nextMarker = markers[index + 1]
      addCandidate(marker.id, text.slice(marker.end, nextMarker?.start ?? text.length))
    })
  }

  if (module.id === 'for-loop') {
    const fromTo = text.match(/\bfrom\s+(.+?)\s+to\s+(.+?)(?=\s+(?:increment|update|start|variable)\b|[,;]|$)/i)
    if (fromTo?.[1] && fromTo[2]) {
      if (!candidates.has('variable')) addCandidate('variable', fromTo[1])
      if (!candidates.has('limit')) addCandidate('limit', fromTo[2])
    }
  }

  const values: Record<string, string> = {}
  const ambiguous: string[] = []
  for (const [id, entries] of candidates) {
    const unique = [...new Set(entries)]
    if (unique.length === 1) values[id] = unique[0]
    else ambiguous.push(id)
  }

  const missing = module.parameters
    .filter((parameter) => parameter.required && !values[parameter.id])
    .map((parameter) => parameter.id)

  return { values, missing, ambiguous, moduleMismatch: null }
}
