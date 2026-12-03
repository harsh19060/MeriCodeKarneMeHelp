# MeriCodeKarneMeHelp

An accessibility-focused desktop workspace for writing Java with less repetitive typing.

## Phase 3: voice-assisted parameters

The Electron desktop shell provides three panels, Monaco Java editing, and local Java file creation, opening, and saving. The module panel provides 30 predefined Java modules, explicit manual parameter forms, deterministic previews, and confirmed cursor insertion. Phase 3 adds opt-in Web Speech recognition, deterministic field mapping, and English (India) or Hindi (India) recognition settings. Custom module storage is not implemented yet.

## Architecture and folder structure

```text
src/
  main/                 Electron lifecycle, native dialogs, and file I/O
  preload/              Narrow, typed IPC bridge exposed to the renderer
  renderer/
    index.html          Renderer entry document
    src/
      App.tsx           Workspace layout and editor/file workflow
      main.tsx          React bootstrap
      styles.css        Desktop workspace styling
      modules/
        types.ts        Module, parameter, and preview result types
        library.ts      Predefined Java syntax modules and categories
        templateEngine.ts Required-value and input validation plus deterministic substitution
        templateEngine.test.ts Unit tests for required values, exact substitution, and metadata
      voice/
        speechRecognition.ts Web Speech adapter behind a small recognizer interface
        speechMapping.ts Deterministic mapping from labelled speech to selected module fields
        speechMapping.test.ts Tests for explicit mapping, ambiguity, Hindi labels, and missing values
electron.vite.config.ts Build configuration for the three Electron targets
```

### Component responsibilities

- **Frontend (React + TypeScript):** Owns the accessible workspace controls and editor state. Monaco handles Java syntax coloring, line numbers, editing, undo, and redo.
- **Electron main process:** Owns native window lifecycle and open/save dialogs. It reads or writes only a path chosen through those dialogs.
- **Preload bridge:** Exposes only `newFile`, `openFile`, and `saveFile` through context-isolated IPC. The renderer has no direct Node.js filesystem access.
- **Module library and template engine (Phase 2):** The renderer groups predefined syntax modules by category. Each module carries an identifier, description, parameter metadata, a fixed template, and a voice alias for future use. A deterministic engine validates explicitly supplied fields and substitutes them into fixed templates. It does not infer missing values or create programming logic.
- **Voice processor (Phase 3):** A small adapter wraps the Web Speech API. A deterministic mapper recognizes module and parameter labels, fills only named values, reports missing or conflicting fields, and leaves all values editable. It does not generate code or insert anything without the user's preview and confirmation.
- **Java backend and SQLite (future Phase 4, if needed):** Spring Boot will own durable custom-module and preference persistence. The desktop application should remain usable locally; a later integration can run the backend as a managed local process or replace that persistence boundary with a local store.

## Integration risks

- **Electron-to-Java communication:** A bundled Spring process adds startup, port ownership, shutdown, and packaged-runtime concerns. It is intentionally deferred until module persistence needs it; Phase 1 uses no backend.
- **Renderer security and file access:** Electron IPC must not expose arbitrary filesystem operations. The current preload surface is limited to dialog-backed open/save actions, with context isolation enabled and Node integration disabled.
- **Monaco insertion behavior:** Confirmed module text uses Monaco edits so the selected range or cursor is updated in one undoable operation. The insertion applies the current line's indentation to subsequent lines and preserves surrounding content.
- **Microphone and recognition privacy:** Listening starts only after the user chooses Speak and approves the session microphone prompt. Web Speech recognition can send audio to its recognition service and may require internet; the app does not store recordings. A local speech engine can replace this adapter later.
- **Offline use:** UI fonts use local system fallbacks, and Monaco is bundled from npm dependencies. The app does not require a remote backend.

## Phased plan

1. **Application foundation (complete):** Electron + React + TypeScript, three-panel shell, Monaco Java editor, local create/open/save workflow.
2. **Module system (complete):** Predefined Java modules, deterministic template rendering, parameter forms, preview, and explicit cursor insertion.
3. **Voice integration (current):** Web Speech adapter, deterministic parameter mapping, missing-value clarification, preview, and confirmation.
4. **Customization:** Custom module builder and local persistence for modules and preferences.
5. **Testing and polish:** Unit/integration coverage, accessibility and error handling, and desktop packaging.

## Development

```sh
npm install
npm run dev
```

Build the desktop targets with `npm run build`. Use `npm run typecheck` for TypeScript checks and `npm test` for the template engine's unit tests.

Keyboard shortcuts: `Ctrl/Cmd+N` new file, `Ctrl/Cmd+O` open file, and `Ctrl/Cmd+S` save.

Voice input requires an explicit microphone action and may need an internet connection for recognition. The recognized transcript and mapped fields remain editable, and voice never previews or inserts code automatically.
