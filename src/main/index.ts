import { app, BrowserWindow, dialog, ipcMain, session } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const preloadPath = fileURLToPath(new URL('../preload/index.js', import.meta.url))
const developmentOrigin = process.env.ELECTRON_RENDERER_URL ? new URL(process.env.ELECTRON_RENDERER_URL).origin : null

function isTrustedRenderer(url: string): boolean {
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'file:') {
      return parsed.pathname.toLowerCase().endsWith('/out/renderer/index.html')
    }
    return developmentOrigin !== null
      && parsed.origin === developmentOrigin
      && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
  } catch {
    return false
  }
}

function configureMicrophonePermissions(): void {
  let microphoneAllowedForSession = false
  let pendingPrompt: Promise<boolean> | null = null

  const requestMicrophoneApproval = (): Promise<boolean> => {
    if (microphoneAllowedForSession) return Promise.resolve(true)
    if (pendingPrompt) return pendingPrompt

    pendingPrompt = dialog.showMessageBox({
      type: 'question',
      title: 'Allow microphone access?',
      message: 'Allow microphone use for speech-to-text?',
      detail: 'Web Speech may send audio to its recognition service and may require internet. MeriCodeKarneMeHelp does not store audio recordings. Permission lasts for this app session.',
      buttons: ['Allow microphone', 'Cancel'],
      defaultId: 0,
      cancelId: 1,
      noLink: true
    }).then(({ response }) => {
      microphoneAllowedForSession = response === 0
      return microphoneAllowedForSession
    }).finally(() => {
      pendingPrompt = null
    })

    return pendingPrompt
  }

  session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin, details) => {
    const requestUrl = details?.requestingUrl ?? webContents?.getURL() ?? requestingOrigin
    return permission === 'media'
      && details?.mediaType === 'audio'
      && microphoneAllowedForSession
      && isTrustedRenderer(requestUrl)
  })

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const mediaTypes = 'mediaTypes' in details ? details.mediaTypes ?? [] : []
    const requestUrl = details.requestingUrl ?? webContents.getURL()
    const audioOnly = mediaTypes.includes('audio') && !mediaTypes.includes('video')
    if (permission !== 'media' || !audioOnly || !isTrustedRenderer(requestUrl)) {
      callback(false)
      return
    }

    void requestMicrophoneApproval().then(callback, () => callback(false))
  })
}

function createWindow(): void {
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 680,
    backgroundColor: '#101211',
    title: 'MeriCodeKarneMeHelp',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event, navigationUrl) => {
    if (!isTrustedRenderer(navigationUrl)) event.preventDefault()
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    void window.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    void window.loadFile(fileURLToPath(new URL('../renderer/index.html', import.meta.url)))
  }
}

ipcMain.handle('file:new', () => ({ filePath: null, content: '' }))

ipcMain.handle('file:open', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Open Java file',
    properties: ['openFile'],
    filters: [{ name: 'Java files', extensions: ['java'] }, { name: 'All files', extensions: ['*'] }]
  })
  if (result.canceled || !result.filePaths[0]) return null
  const filePath = result.filePaths[0]
  return { filePath, fileName: basename(filePath), content: await readFile(filePath, 'utf8') }
})

ipcMain.handle('file:save', async (_event, request: { filePath: string | null; content: string }) => {
  let filePath = request.filePath
  if (!filePath) {
    const result = await dialog.showSaveDialog({
      title: 'Save Java file',
      defaultPath: 'Untitled.java',
      buttonLabel: 'Save',
      filters: [{ name: 'Java files', extensions: ['java'] }]
    })
    if (result.canceled || !result.filePath) return null
    filePath = result.filePath.endsWith('.java') ? result.filePath : `${result.filePath}.java`
  }
  await writeFile(filePath, request.content, 'utf8')
  return { filePath, fileName: basename(filePath) }
})

app.whenReady().then(() => {
  configureMicrophonePermissions()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
