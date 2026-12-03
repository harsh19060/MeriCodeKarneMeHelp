import { useCallback, useEffect, useRef, useState } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import type { editor } from 'monaco-editor'
import type { SaveResult } from '../../preload'

const welcomeCode = `// Welcome to MeriCodeKarneMeHelp
// Create a new Java file or open one from your computer.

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
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null)
  const contentRef = useRef(content)
  const filePathRef = useRef(filePath)

  useEffect(() => { contentRef.current = content }, [content])
  useEffect(() => { filePathRef.current = filePath }, [filePath])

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

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">M</div>
          <div><div className="brand-name">MeriCodeKarneMeHelp</div><div className="brand-caption">JAVA WORKSPACE</div></div>
        </div>
        <div className="top-actions">
          <span className="saved-indicator"><span className={dirty ? 'status-dot unsaved' : 'status-dot'} />{dirty ? 'Unsaved changes' : 'Saved'}</span>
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

          <div className="sidebar-spacer" />
          <div className="sidebar-note"><div className="note-icon">✳</div><strong>Built for your flow</strong><p>A calm space to focus on your Java code, one line at a time.</p></div>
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

        <aside className="assistant-panel panel">
          <div className="assistant-header"><div><div className="section-heading">CODE TOOLS</div><h2>Make it yours</h2></div><span className="sparkle">✳</span></div>
          <div className="empty-state"><div className="empty-illustration"><div className="illustration-card card-back">{ }</div><div className="illustration-card card-front"><span className="mini-line purple"/><span className="mini-line blue"/><span className="mini-line green"/><span className="mini-line muted"/></div><span className="illustration-spark">✦</span></div><h3>Your tools, right here</h3><p>Pick a code module to get started. Your editor is ready whenever you are.</p></div>
          <div className="coming-soon"><div className="coming-icon">⌘</div><div><strong>Code modules</strong><span>Reusable Java building blocks</span></div><span className="coming-badge">COMING SOON</span></div>
          <div className="panel-tip"><span>✦</span><p><strong>Tip</strong><br />Your work is saved locally on your device. Nothing leaves your computer.</p></div>
        </aside>
      </div>

      <footer className="statusbar"><div><span className="connection-dot" /> Ready</div><div><span>Ln {cursor.line}, Col {cursor.column}</span><span>Spaces: 4</span><span>Java</span><span>UTF-8</span></div></footer>
    </main>
  )
}

export default App
