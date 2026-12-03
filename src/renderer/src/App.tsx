import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import type { editor } from 'monaco-editor'
import type { SaveResult } from '../../preload'
import { javaModules, moduleCategories } from './modules/library'
import { renderModuleTemplate } from './modules/templateEngine'
import type { CodeModule, ModuleCategory } from './modules/types'
import { mapSpeechToParameters } from './voice/speechMapping'
import { createSpeechRecognizer } from './voice/speechRecognition'
import type { SpeechRecognizer } from './voice/speechRecognition'

const welcomeCode = `// Welcome to MeriCodeKarneMeHelp
// Choose a Java module or write your own code.

public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}
`

function App(): React.JSX.Element {
  const [content, setContent] = useState(welcomeCode)
  const [filePath, setFilePath] = useState<string | null>(null)
  const [fileName, setFileName] = useState('Welcome.java')
  const [dirty, setDirty] = useState(false)
  const [notice, setNotice] = useState('Ready to edit')
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [search, setSearch] = useState('')
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [previewReady, setPreviewReady] = useState(false)
  const [speechLanguage, setSpeechLanguage] = useState('en-IN')
  const [speechState, setSpeechState] = useState<'idle' | 'requesting' | 'listening' | 'processing' | 'recognized' | 'error'>('idle')
  const [speechTranscript, setSpeechTranscript] = useState('')
  const [speechMapping, setSpeechMapping] = useState<ReturnType<typeof mapSpeechToParameters> | null>(null)
  const [speechMessage, setSpeechMessage] = useState('')
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const moduleListRef = useRef<HTMLDivElement | null>(null)
  const speechRecognizerRef = useRef<SpeechRecognizer | null>(null)
  const contentRef = useRef(content)
  const filePathRef = useRef(filePath)

  useEffect(() => { contentRef.current = content }, [content])
  useEffect(() => { filePathRef.current = filePath }, [filePath])
  useEffect(() => { moduleListRef.current?.scrollTo({ top: 0 }) }, [search])
  useEffect(() => () => speechRecognizerRef.current?.abort(), [])

  const selectedModule = useMemo(
    () => javaModules.find((item) => item.id === selectedModuleId) ?? null,
    [selectedModuleId]
  )
  const rendered = useMemo(
    () => selectedModule ? renderModuleTemplate(selectedModule, values) : null,
    [selectedModule, values]
  )
  const filteredModules = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return javaModules
    return javaModules.filter((item) =>
      `${item.name} ${item.category} ${item.description}`.toLocaleLowerCase().includes(query)
    )
  }, [search])

  const handleNew = useCallback(async () => {
    if (dirty && !window.confirm('Discard the unsaved changes in this file?')) return
    const file = await window.desktop.newFile()
    setContent(file.content)
    setFilePath(null)
    setFileName('Untitled.java')
    setDirty(false)
    setNotice('New Java file')
  }, [dirty])

  const handleOpen = useCallback(async () => {
    if (dirty && !window.confirm('Discard the unsaved changes in this file?')) return
    try {
      const file = await window.desktop.openFile()
      if (!file) return
      setContent(file.content)
      setFilePath(file.filePath)
      setFileName(file.fileName ?? 'Untitled.java')
      setDirty(false)
      setNotice('File opened')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not open file')
    }
  }, [dirty])

  const handleSave = useCallback(async () => {
    try {
      const result: SaveResult | null = await window.desktop.saveFile(filePathRef.current, contentRef.current)
      if (!result) return
      setFilePath(result.filePath)
      setFileName(result.fileName)
      setDirty(false)
      setNotice('All changes saved')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not save file')
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void handleSave()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o') {
        event.preventDefault()
        void handleOpen()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault()
        void handleNew()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleNew, handleOpen, handleSave])

  const onEditorMount: OnMount = (editorInstance) => {
    editorRef.current = editorInstance
    const position = editorInstance.getPosition()
    if (position) setCursor({ line: position.lineNumber, column: position.column })
    editorInstance.onDidChangeCursorPosition(({ position: next }) => {
      setCursor({ line: next.lineNumber, column: next.column })
    })
  }

  const onEditorChange = (value: string | undefined): void => {
    const nextValue = value ?? ''
    setContent(nextValue)
    setDirty(true)
    setNotice('Editing')
  }

  const chooseModule = (item: CodeModule): void => {
    speechRecognizerRef.current?.abort()
    speechRecognizerRef.current = null
    setSpeechState('idle')
    setSpeechTranscript('')
    setSpeechMapping(null)
    setSpeechMessage('')
    setSelectedModuleId(item.id)
    setValues({})
    setPreviewReady(false)
    setNotice(`${item.name} selected`)
  }

  const updateParameter = (key: string, value: string): void => {
    setValues((current) => ({ ...current, [key]: value }))
    setPreviewReady(false)
  }

  const handlePreview = (): void => {
    if (!rendered?.ok) {
      setNotice('Fill in the required values before previewing')
      return
    }
    setPreviewReady(true)
    setNotice('Preview ready; nothing has been inserted')
  }

  const handleCancelModule = (): void => {
    speechRecognizerRef.current?.abort()
    speechRecognizerRef.current = null
    setSpeechState('idle')
    setSpeechTranscript('')
    setSpeechMapping(null)
    setSpeechMessage('')
    setSelectedModuleId(null)
    setValues({})
    setPreviewReady(false)
    setNotice('Module cancelled')
  }

  const handleSpeechError = (error: string): void => {
    const message = error === 'not-allowed' || error === 'service-not-allowed'
      ? 'Microphone or speech service permission was denied.'
      : error === 'no-speech'
        ? 'No speech was detected. Try again or enter values manually.'
        : error === 'network'
          ? 'The speech service is unavailable. Check your internet connection or enter values manually.'
          : error === 'audio-capture'
            ? 'No microphone is available. Check the device and its permissions.'
            : error === 'language-not-supported'
              ? 'Speech recognition does not support the selected language on this device.'
              : `Speech recognition stopped: ${error}.`
    setSpeechState('error')
    setSpeechMessage(message)
    speechRecognizerRef.current = null
  }

  const handleListen = async (): Promise<void> => {
    if (!selectedModule) return
    if (speechState === 'listening') {
      setSpeechState('processing')
      setSpeechMessage('Finishing speech recognition…')
      speechRecognizerRef.current?.stop()
      return
    }

    const recognizer = createSpeechRecognizer(speechLanguage)
    if (!recognizer) {
      setSpeechState('error')
      setSpeechMessage('Web Speech recognition is not available in this Electron runtime.')
      return
    }

    setSpeechState('requesting')
    setSpeechTranscript('')
    setSpeechMapping(null)
    setSpeechMessage('Requesting microphone access…')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
      speechRecognizerRef.current = recognizer
      setSpeechState('listening')
      setSpeechMessage('Listening. Say parameter labels and values, then pause.')
      recognizer.start({
        onTranscript: (transcript) => {
          const mapping = mapSpeechToParameters(selectedModule, transcript)
          setSpeechTranscript(transcript)
          setSpeechMapping(mapping)
          if (!mapping.moduleMismatch) {
            setValues((current) => ({ ...current, ...mapping.values }))
            setPreviewReady(false)
          }
          setSpeechState('recognized')
          if (mapping.moduleMismatch) {
            setSpeechMessage(`You said “${mapping.moduleMismatch}”, but “${selectedModule.name}” is selected. No values were applied.`)
          } else if (mapping.ambiguous.length) {
            setSpeechMessage('Some fields had conflicting spoken values. Review them and fill those fields manually.')
          } else if (!Object.keys(mapping.values).length) {
            setSpeechMessage('No parameter labels were recognized. Review the transcript or enter values manually.')
          } else {
            setSpeechMessage('Recognized values are filled in. Review every field and preview before inserting.')
          }
        },
        onError: handleSpeechError,
        onEnd: () => {
          speechRecognizerRef.current = null
          setSpeechState((current) => current === 'listening' || current === 'processing' ? 'idle' : current)
          setSpeechMessage((current) => current.startsWith('Listening.') || current.startsWith('Finishing speech')
            ? 'Listening stopped. Review the values or enter them manually.'
            : current)
        }
      })
    } catch (error) {
      const name = error instanceof DOMException ? error.name : ''
      handleSpeechError(name === 'NotAllowedError' ? 'not-allowed' : name === 'NotFoundError' ? 'audio-capture' : 'microphone-error')
    }
  }

  const handleInsert = (): void => {
    if (!selectedModule || !previewReady || !rendered?.ok) return
    const instance = editorRef.current
    const model = instance?.getModel()
    const position = instance?.getPosition()
    if (!instance || !model || !position) {
      setNotice('Editor is not ready for insertion')
      return
    }

    const selection = instance.getSelection()
    const start = selection?.getStartPosition() ?? position
    const end = selection?.getEndPosition() ?? position
    const line = model.getLineContent(start.lineNumber)
    const baseIndent = line.match(/^\s*/)?.[0] ?? ''
    const insertionText = rendered.code.split('\n').map((part, index) => index === 0 ? part : `${baseIndent}${part}`).join('\n')
    const offset = model.getOffsetAt(start)
    const didEdit = instance.executeEdits('module-insertion', [{
      range: {
        startLineNumber: start.lineNumber,
        startColumn: start.column,
        endLineNumber: end.lineNumber,
        endColumn: end.column
      },
      text: insertionText,
      forceMoveMarkers: true
    }])

    if (!didEdit) {
      setNotice('Could not insert the selected module')
      return
    }

    const updatedModel = instance.getModel()
    const insertionEnd = updatedModel?.getPositionAt(offset + insertionText.length)
    if (insertionEnd) instance.setPosition(insertionEnd)
    instance.focus()
    setSelectedModuleId(null)
    setValues({})
    setPreviewReady(false)
    setNotice(`${selectedModule.name} inserted; use Undo to reverse`)
  }

  const renderParameter = (item: CodeModule['parameters'][number]): React.JSX.Element => {
    const error = rendered?.ok === false ? rendered.invalid.find((entry) => entry.id === item.id)?.message : undefined
    const fieldId = `parameter-${item.id}`
    const common = {
      id: fieldId,
      value: values[item.id] ?? '',
      placeholder: item.placeholder,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => updateParameter(item.id, event.currentTarget.value),
      required: item.required,
      'aria-invalid': Boolean(error),
      'aria-describedby': error ? `${fieldId}-error` : `${fieldId}-hint`
    }

    return (
      <div className="parameter-field" key={item.id}>
        <label htmlFor={fieldId}>{item.label}<span>{item.required ? 'Required' : 'Optional'}</span></label>
        {item.kind === 'code' ? <textarea {...common} rows={item.id === 'body' || item.id === 'cases' || item.id === 'members' ? 3 : 2} spellCheck={false} /> : <input {...common} spellCheck={false} />}
        <div className={error ? 'field-hint field-error' : 'field-hint'} id={error ? `${fieldId}-error` : `${fieldId}-hint`}>
          {error ?? item.description}
        </div>
      </div>
    )
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">M</div>
          <div><div className="brand-name">MeriCodeKarneMeHelp</div><div className="brand-caption">JAVA WORKSPACE</div></div>
        </div>
        <div className="top-actions">
          <span className="saved-indicator"><span className={dirty || !filePath ? 'status-dot unsaved' : 'status-dot'} />{dirty ? 'Unsaved changes' : filePath ? 'Saved' : 'Not saved yet'}</span>
          <button className="button secondary" onClick={() => void handleOpen()}><span>↗</span> Open</button>
          <button className="button primary" onClick={() => void handleSave()}><span>↓</span> Save file <kbd>Ctrl S</kbd></button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar panel">
          <div className="section-heading">WORKSPACE</div>
          <button className="nav-item active"><span className="nav-icon">⌘</span> Java files</button>
          <button className="nav-item" onClick={() => void handleNew()}><span className="nav-icon">＋</span> New file <kbd>Ctrl N</kbd></button>

          <div className="sidebar-divider" />
          <div className="section-heading">YOUR FILE</div>
          <div className="file-card"><span className="java-icon">J</span><div className="file-card-copy"><strong>{fileName}</strong><span>{filePath ? 'On this computer' : 'Unsaved file'}</span></div><span className="file-menu">···</span></div>

          <div className="module-library-heading"><div className="section-heading">JAVA MODULES</div><span>{filteredModules.length}</span></div>
          <label className="module-search"><span aria-hidden="true">⌕</span><input aria-label="Search Java modules" value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="Search modules" /></label>
          <div className="module-list" ref={moduleListRef} aria-label="Predefined Java modules">
            {moduleCategories.map((category: ModuleCategory) => {
              const entries = filteredModules.filter((item) => item.category === category)
              if (!entries.length) return null
              return (
                <section className="module-group" key={category}>
                  <div className="module-group-title">{category}<span>{entries.length}</span></div>
                  {entries.map((item) => (
                    <button key={item.id} className={`module-choice${selectedModuleId === item.id ? ' selected' : ''}`} title={item.description} aria-pressed={selectedModuleId === item.id} onClick={() => chooseModule(item)}>
                      <span className="module-choice-icon">{category === 'Control flow' ? '↳' : category === 'Collections' ? '▤' : category === 'Object-oriented' ? '◇' : category === 'Exception handling' ? '!' : '›'}</span>
                      <span>{item.name}</span>
                    </button>
                  ))}
                </section>
              )
            })}
            {filteredModules.length === 0 && <div className="no-modules">No modules match “{search}”.</div>}
          </div>

          <div className="sidebar-note"><div className="note-icon">✳</div><strong>Preview before inserting</strong><p>Values come only from what you enter. Nothing is added until you confirm.</p></div>
          <div className="profile-row"><div className="avatar">M</div><div><strong>Local workspace</strong><span>Files stay on your device</span></div><span className="more">···</span></div>
        </aside>

        <section className="editor-panel panel" aria-label="Java code editor">
          <div className="editor-toolbar">
            <div className="tab"><span className="java-icon small">J</span>{fileName}{dirty && <span className="tab-dirty">●</span>}<button className="tab-close" aria-label="Close file" onClick={() => void handleNew()}>×</button></div>
            <div className="editor-toolbar-right"><span className="language-pill"><span className="java-icon tiny">J</span> Java</span><span className="toolbar-divider" /><button className="icon-button" title="Undo" aria-label="Undo" onClick={() => editorRef.current?.trigger('toolbar', 'undo', null)}>↶</button><button className="icon-button" title="Redo" aria-label="Redo" onClick={() => editorRef.current?.trigger('toolbar', 'redo', null)}>↷</button></div>
          </div>
          <Editor
            height="100%"
            language="java"
            theme="vs-dark"
            value={content}
            onChange={onEditorChange}
            onMount={onEditorMount}
            options={{
              automaticLayout: true,
              minimap: { enabled: false },
              fontSize: 14,
              lineHeight: 24,
              fontFamily: 'Cascadia Code, Consolas, monospace',
              padding: { top: 22, bottom: 24 },
              scrollBeyondLastLine: false,
              tabSize: 4,
              insertSpaces: true,
              renderLineHighlight: 'line',
              roundedSelection: false,
              wordWrap: 'off',
              glyphMargin: false,
              folding: true,
              suggestOnTriggerCharacters: false,
              quickSuggestions: false,
              parameterHints: { enabled: false },
              contextmenu: true,
              accessibilitySupport: 'auto'
            }}
          />
          <div className="editor-footer"><span><span className="footer-dot" /> {notice}</span><span>UTF-8 <i /> LF <i /> Java</span></div>
        </section>

        <aside className="assistant-panel panel" aria-label="Module parameters and preview">
          {!selectedModule ? (
            <>
              <div className="assistant-header"><div><div className="section-heading">CODE TOOLS</div><h2>Make it yours</h2></div><span className="sparkle">✳</span></div>
              <div className="empty-state"><div className="empty-illustration"><div className="illustration-card card-back">{ }</div><div className="illustration-card card-front"><span className="mini-line purple"/><span className="mini-line blue"/><span className="mini-line green"/><span className="mini-line muted"/></div><span className="illustration-spark">✦</span></div><h3>Choose a Java module</h3><p>Select one of the predefined modules on the left. Enter its values and preview the exact syntax before inserting.</p></div>
              <div className="panel-tip"><span>✦</span><p><strong>Nothing inserts automatically</strong><br />You stay in control of every code change.</p></div>
            </>
          ) : (
            <>
              <div className="module-panel-header">
                <div className="section-heading">{selectedModule.category.toUpperCase()}</div>
                <button className="close-module" aria-label="Cancel selected module" onClick={handleCancelModule}>×</button>
                <h2>{selectedModule.name}</h2>
                <p>{selectedModule.description}</p>
              </div>

              <section className="speech-panel" aria-label="Voice parameter input">
                <div className="speech-controls">
                  <label className="speech-language">Language
                    <select value={speechLanguage} onChange={(event) => setSpeechLanguage(event.currentTarget.value)} disabled={speechState === 'listening' || speechState === 'requesting'}>
                      <option value="en-IN">English (India)</option>
                      <option value="hi-IN">Hindi (India)</option>
                    </select>
                  </label>
                  <button className={`button ${speechState === 'listening' ? 'listening-button' : 'secondary'} listen-button`} onClick={() => void handleListen()} disabled={speechState === 'requesting' || speechState === 'processing'}>
                    <span className="mic-icon" aria-hidden="true">{speechState === 'listening' ? '■' : '●'}</span>
                    {speechState === 'listening' ? 'Stop listening' : speechState === 'requesting' ? 'Requesting…' : 'Speak values'}
                  </button>
                </div>
                <div className="speech-disclosure">Microphone starts only when you press Speak. Web Speech may send audio to its recognition service; this app does not save recordings.</div>
                {speechMessage && <div className={`speech-status ${speechState === 'error' ? 'speech-error' : ''}`} role="status" aria-live="polite">{speechMessage}</div>}
                {speechTranscript && (
                  <div className="recognized-transcript"><strong>Recognized speech</strong><p>{speechTranscript}</p></div>
                )}
                {speechMapping && !speechMapping.moduleMismatch && (
                  <div className="speech-summary">
                    {Object.keys(speechMapping.values).length > 0 && <div><strong>Mapped values</strong><span>{selectedModule.parameters.filter((item) => speechMapping.values[item.id]).map((item) => `${item.label}: ${speechMapping.values[item.id]}`).join(' · ')}</span></div>}
                    {speechMapping.missing.length > 0 && <div><strong>Still needed</strong><span>{speechMapping.missing.map((key) => selectedModule.parameters.find((item) => item.id === key)?.label ?? key).join(', ')}</span></div>}
                    {speechMapping.ambiguous.length > 0 && <div><strong>Needs clarification</strong><span>{speechMapping.ambiguous.map((key) => selectedModule.parameters.find((item) => item.id === key)?.label ?? key).join(', ')}</span></div>}
                  </div>
                )}
              </section>

              <div className="parameters-heading"><span>PARAMETERS</span><span>{selectedModule.parameters.length} fields</span></div>
              <div className="parameter-list">{selectedModule.parameters.map(renderParameter)}</div>

              <div className="preview-section">
                <div className="preview-heading"><span>PREVIEW</span><span>{previewReady && rendered?.ok ? 'Ready to insert' : 'Not inserted'}</span></div>
                {!previewReady || !rendered?.ok ? (
                  <div className="preview-empty">Enter the required values, then preview the exact template.</div>
                ) : (
                  <pre className="code-preview" aria-label="Generated syntax preview"><code>{rendered.code}</code></pre>
                )}
              </div>

              <div className="module-actions">
                <button className="button secondary cancel-button" onClick={handleCancelModule}>Cancel</button>
                {!previewReady ? (
                  <button className="button primary preview-button" onClick={handlePreview} disabled={!rendered?.ok}>Preview syntax</button>
                ) : (
                  <button className="button primary preview-button" onClick={handleInsert} disabled={!rendered?.ok}>Insert at cursor</button>
                )}
              </div>
              <div className="insertion-hint">Insertion replaces a selected range or uses the current cursor. Undo is available in the editor.</div>
            </>
          )}
        </aside>
      </div>

      <footer className="statusbar"><div><span className="connection-dot" /> Ready</div><div><span>Ln {cursor.line}, Col {cursor.column}</span><span>Spaces: 4</span><span>Java</span><span>UTF-8</span></div></footer>
    </main>
  )
}

export default App
