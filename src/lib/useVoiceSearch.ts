import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../types/livestock';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function toSpeechLocale(lang: LanguageCode): string {
  switch (lang) {
    case 'en':
      return 'en-IN';
    case 'mr':
      return 'mr-IN';
    case 'gu':
      return 'gu-IN';
    case 'pa':
      return 'pa-IN';
    case 'ta':
      return 'ta-IN';
    case 'te':
      return 'te-IN';
    case 'bn':
      return 'bn-IN';
    case 'bho':
    case 'hi':
    default:
      return 'hi-IN';
  }
}

export function useVoiceSearch(
  lang: LanguageCode,
  onTranscript: (text: string, isFinal: boolean) => void,
) {
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onTranscriptRef = useRef(onTranscript);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        lang === 'en'
          ? 'Voice search works in Chrome, Edge, or Android browser. Please type in the search box.'
          : 'वॉइस सर्च Chrome / Edge / Android ब्राउज़र में चलता है। कृपया सर्च बॉक्स में लिखें।',
      );
      return;
    }

    setVoiceError(null);
    setLiveTranscript('');

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // ignore
      }
    }

    const recognition = new Ctor();
    recognition.lang = toSpeechLocale(lang);
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let combined = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i += 1) {
        const res = event.results[i];
        combined += res[0]?.transcript || '';
        if (res.isFinal) {
          isFinal = true;
        }
      }
      const cleaned = combined.trim().replace(/[।.,!?]+$/g, '');
      setLiveTranscript(cleaned);
      if (cleaned) {
        onTranscriptRef.current(cleaned, isFinal);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceError(
          lang === 'en'
            ? 'Microphone permission blocked. Allow mic access in browser settings.'
            : 'माइक की अनुमति बंद है। कृपया ब्राउज़र में माइक की अनुमति दें।',
        );
      } else if (event.error === 'no-speech') {
        setVoiceError(
          lang === 'en'
            ? 'No voice heard. Tap the mic and speak clearly.'
            : 'कोई आवाज नहीं मिली। माइक पर टैप कर दोबारा बोलें।',
        );
      } else if (event.error !== 'aborted') {
        setVoiceError(
          lang === 'en'
            ? 'Could not hear voice right now. Please try again.'
            : 'आवाज सुनने में समस्या आई। कृपया फिर से माइक दबाएं।',
        );
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [isListening, lang, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    isSupported: Boolean(getSpeechRecognitionCtor()),
    isListening,
    liveTranscript,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    toggleListening,
    stopListening,
  };
}
