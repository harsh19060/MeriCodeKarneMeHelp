import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { fileURLToPath } from 'node:url'

const preloadPath = fileURLToPath(new URL('../preload/index.js', import.meta.url))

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
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
