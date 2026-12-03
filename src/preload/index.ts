import { contextBridge, ipcRenderer } from 'electron'

export interface JavaFile {
  filePath: string | null
  fileName?: string
  content: string
}

export interface SaveResult {
  filePath: string
  fileName: string
}

const fileApi = {
  newFile: (): Promise<JavaFile> => ipcRenderer.invoke('file:new'),
  openFile: (): Promise<JavaFile | null> => ipcRenderer.invoke('file:open'),
  saveFile: (filePath: string | null, content: string): Promise<SaveResult | null> =>
    ipcRenderer.invoke('file:save', { filePath, content })
}

contextBridge.exposeInMainWorld('desktop', fileApi)

export type DesktopApi = typeof fileApi
