interface RecognitionAlternative {
  transcript: string
}

interface RecognitionResult extends ArrayLike<RecognitionAlternative> {
  isFinal: boolean
}

interface RecognitionEvent {
  results: ArrayLike<RecognitionResult>
}

interface RecognitionErrorEvent {
  error: string
}

interface BrowserSpeechRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => BrowserSpeechRecognition
  webkitSpeechRecognition?: new () => BrowserSpeechRecognition
}

export interface SpeechCallbacks {
  onTranscript: (transcript: string) => void
  onError: (message: string) => void
  onEnd: () => void
}

export interface SpeechRecognizer {
  start(callbacks: SpeechCallbacks): void
  stop(): void
  abort(): void
}

class WebSpeechRecognizer implements SpeechRecognizer {
  private readonly recognition: BrowserSpeechRecognition

  constructor(Recognition: new () => BrowserSpeechRecognition, language: string) {
    this.recognition = new Recognition()
    this.recognition.lang = language
    this.recognition.continuous = false
    this.recognition.interimResults = false
  }

  start(callbacks: SpeechCallbacks): void {
    this.recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .filter((result) => result.isFinal)
        .map((result) => result[0]?.transcript ?? '')
        .join(' ')
        .trim()
      if (transcript) callbacks.onTranscript(transcript)
    }
    this.recognition.onerror = (event) => callbacks.onError(event.error)
    this.recognition.onend = callbacks.onEnd
    this.recognition.start()
  }

  stop(): void {
    this.recognition.stop()
  }

  abort(): void {
    this.recognition.abort()
  }
}

export function createSpeechRecognizer(language: string): SpeechRecognizer | null {
  const speechWindow = window as SpeechRecognitionWindow
  const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
  return Recognition ? new WebSpeechRecognizer(Recognition, language) : null
}
