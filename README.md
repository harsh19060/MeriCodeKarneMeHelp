# MeriCodeKarneMeHelp

An accessibility-focused desktop workspace for writing Java with less repetitive typing.

## Phase 1: application foundation

This phase provides an Electron desktop shell, a three-panel React interface, Monaco Java editing, and local Java file creation, opening, and saving. The editor does not generate code, and the module/template and voice systems are not implemented yet.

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
electron.vite.config.ts Build configuration for the three Electron targets
```

### Component responsibilities

- **Frontend (React + TypeScript):** Owns the accessible workspace controls and editor state. Monaco handles Java syntax coloring, line numbers, editing, undo, and redo.
- **Electron main process:** Owns native window lifecycle and open/save dialogs. It reads or writes only a path chosen through those dialogs.
- **Preload bridge:** Exposes only `newFile`, `openFile`, and `saveFile` through context-isolated IPC. The renderer has no direct Node.js filesystem access.
- **Template engine (future Phase 2):** A deterministic frontend/domain module will substitute only explicitly supplied parameter values in predefined templates. Missing required parameters will remain unresolved and be requested from the user.
- **Voice processor (future Phase 3):** A separate adapter will turn speech into text and map explicit phrases to the selected module's known parameters. It will not generate code or insert anything without the user's confirmation.
- **Java backend and SQLite (future Phase 4, if needed):** Spring Boot will own durable custom-module and preference persistence. The desktop application should remain usable locally; a later integration can run the backend as a managed local process or replace that persistence boundary with a local store.

## Integration risks

- **Electron-to-Java communication:** A bundled Spring process adds startup, port ownership, shutdown, and packaged-runtime concerns. It is intentionally deferred until module persistence needs it; Phase 1 uses no backend.
- **Renderer security and file access:** Electron IPC must not expose arbitrary filesystem operations. The current preload surface is limited to dialog-backed open/save actions, with context isolation enabled and Node integration disabled.
- **Monaco insertion behavior:** Cursor-aware template insertion must preserve surrounding content, indentation, selection, and undo history. That behavior belongs to Phase 2 and is not part of this shell.
- **Offline use:** Google Fonts are an optional visual enhancement in this phase; the system sans-serif fallback keeps the workspace usable without them. Monaco itself is bundled from npm dependencies.

## Phased plan

1. **Application foundation (current):** Electron + React + TypeScript, three-panel shell, Monaco Java editor, local create/open/save workflow.
2. **Module system:** Predefined Java modules, deterministic template rendering, parameter forms, preview, and explicit cursor insertion.
3. **Voice integration:** Speech-to-text adapter, deterministic parameter mapping, missing-value clarification, preview, and confirmation.
4. **Customization:** Custom module builder and local persistence for modules and preferences.
5. **Testing and polish:** Unit/integration coverage, accessibility and error handling, and desktop packaging.

## Development

```sh
npm install
npm run dev
```

Build the desktop targets with `npm run build`. `npm run typecheck` checks TypeScript without emitting files.

Keyboard shortcuts: `Ctrl/Cmd+N` new file, `Ctrl/Cmd+O` open file, and `Ctrl/Cmd+S` save.
