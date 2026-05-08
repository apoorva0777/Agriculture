'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface VoiceRecorderProps {
  onTextChange: (text: string) => void;
  isRecording: boolean;
  setIsRecording: (isRecording: boolean) => void;
  lang: string;
}

const translations = {
  en: {
    startRecording: 'Start Recording',
    stopRecording: 'Stop Recording',
    notSupported: 'Voice input is not supported in this browser. Use Chrome or Edge.',
    micDenied: 'Microphone permission was denied. Enable it in your browser settings.',
    error: 'Speech recognition error. Please try again.',
  },
  es: {
    startRecording: 'रिकॉर्डिंग शुरू करें',
    stopRecording: 'रिकॉर्डिंग रोकें',
    notSupported: 'इस ब्राउज़र में वॉयस इनपुट समर्थित नहीं है। Chrome या Edge का उपयोग करें।',
    micDenied: 'माइक्रोफ़ोन की अनुमति अस्वीकृत है। ब्राउज़र सेटिंग्स में इसे सक्षम करें।',
    error: 'वॉयस पहचान त्रुटि। कृपया पुनः प्रयास करें।',
  },
  th: {
    startRecording: 'เริ่มบันทึก',
    stopRecording: 'หยุดบันทึก',
    notSupported: 'เบราว์เซอร์นี้ไม่รองรับการป้อนเสียง ใช้ Chrome หรือ Edge',
    micDenied: 'ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน เปิดใช้งานในการตั้งค่าเบราว์เซอร์',
    error: 'เกิดข้อผิดพลาดในการรู้จำเสียง โปรดลองอีกครั้ง',
  },
};

const localeForLang: Record<string, string> = {
  en: 'en-US',
  es: 'hi-IN',
  th: 'th-TH',
};

const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  onTextChange,
  isRecording,
  setIsRecording,
  lang,
}) => {
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const onTextChangeRef = useRef(onTextChange);
  const setIsRecordingRef = useRef(setIsRecording);
  const finalTranscriptRef = useRef('');
  const [supported, setSupported] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const t = translations[lang as keyof typeof translations] || translations.en;

  useEffect(() => {
    onTextChangeRef.current = onTextChange;
    setIsRecordingRef.current = setIsRecording;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SR =
      window.SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition })
        .webkitSpeechRecognition;

    if (!SR) {
      setSupported(false);
      return;
    }

    const rec: SpeechRecognition = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = localeForLang[lang] || 'en-US';

    rec.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let final = finalTranscriptRef.current;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          final += transcript + ' ';
        } else {
          interim += transcript;
        }
      }
      finalTranscriptRef.current = final;
      onTextChangeRef.current((final + interim).trim());
    };

    rec.onerror = (event: Event) => {
      const errType = (event as unknown as { error?: string })?.error;
      console.error('Speech recognition error:', errType || event);
      if (errType === 'not-allowed' || errType === 'service-not-allowed') {
        setErrorMsg(t.micDenied);
      } else if (errType !== 'no-speech' && errType !== 'aborted') {
        setErrorMsg(t.error);
      }
      setIsRecordingRef.current(false);
    };

    rec.onend = () => {
      setIsRecordingRef.current(false);
    };

    recognitionRef.current = rec;

    return () => {
      try {
        rec.onresult = null as unknown as SpeechRecognition['onresult'];
        rec.onerror = null as unknown as SpeechRecognition['onerror'];
        rec.onend = null as unknown as SpeechRecognition['onend'];
        rec.stop();
      } catch {}
      recognitionRef.current = null;
    };
  }, [lang, t.error, t.micDenied]);

  const startRecording = () => {
    setErrorMsg(null);
    finalTranscriptRef.current = '';
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.start();
      setIsRecording(true);
    } catch (e) {
      console.error('Failed to start recording:', e);
      setErrorMsg(t.error);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
  };

  if (!supported) {
    return (
      <div className="flex items-center justify-center text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3">
        <AlertCircle className="w-5 h-5 mr-2" />
        <span className="text-sm">{t.notSupported}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-center space-x-4 z-20">
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            onClick={startRecording}
            disabled={isRecording}
            className={`bg-green-500 hover:bg-green-600 ${
              isRecording ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Mic className="mr-2" />
            {t.startRecording}
          </Button>
        </motion.div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            onClick={stopRecording}
            disabled={!isRecording}
            className={`bg-red-500 hover:bg-red-600 ${
              !isRecording ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <MicOff className="mr-2" />
            {t.stopRecording}
          </Button>
        </motion.div>
      </div>
      {errorMsg && (
        <div className="flex items-center text-sm text-red-600 justify-center">
          <AlertCircle className="w-4 h-4 mr-1" />
          {errorMsg}
        </div>
      )}
    </div>
  );
};

export default VoiceRecorder;
