'use client';
import { useState } from 'react';
import Head from 'next/head';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { motion } from 'framer-motion';
import VoiceRecorder from '@/components/VoiceRecorder';
import { useSearchParams } from 'next/navigation'; // For getting URL parameters

interface Message {
  role: 'user' | 'assistant' | 'error';
  content: string;
}

const translations = {
  en: {
    title: "Voice to Text Chat App",
    placeholder: "Type your message or click 'Start Recording'",
    processing: "Speaking...",
    header: "Voice to Text Chat",
    send: "Send Message",
    error: "An unexpected error occurred."
  },
  es: {
    title: "वॉयस से टेक्स्ट चैट ऐप",
    placeholder: "अपना संदेश टाइप करें या 'रिकॉर्डिंग शुरू करें' पर क्लिक करें",
    processing: "बोल रहे हैं...",
    header: "वॉयस से टेक्स्ट चैट",
    send: "संदेश भेजें",
    error: "एक अप्रत्याशित त्रुटि हुई।"
  }
};

export default function Voice() {
  const [inputText, setInputText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [lastMessageTime, setLastMessageTime] = useState(0);
  const RATE_LIMIT_MS = 2000; // 2-second rate limiting

  const searchParams = useSearchParams();
  const lang = searchParams.get('lang') || 'en'; // Default to 'en' (English)
  const t = translations[lang as keyof typeof translations] || translations.en;

  const handleTextChange = (newText: string) => {
    setInputText(newText);
  };

  const handleSendMessage = async () => {
    if (inputText.trim()) {
      // Client-side rate limiting
      const now = Date.now();
      if (now - lastMessageTime < RATE_LIMIT_MS) {
        const waitTime = Math.ceil((RATE_LIMIT_MS - (now - lastMessageTime)) / 1000);
        const errorMessage: Message = {
          role: 'error',
          content: `Please wait ${waitTime} second${waitTime !== 1 ? 's' : ''} before sending another message.`
        };
        setChatHistory(prev => [...prev, errorMessage]);
        return;
      }
      setLastMessageTime(now);

      const userMessage: Message = { role: 'user', content: inputText };
      setChatHistory(prev => [...prev, userMessage]);
      setIsLoading(true);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ message: inputText }),
        });

        const data = await response.json();

        // Handle both successful responses and 429 with fallback data
        if (response.ok || response.status === 429) {
          if (response.status === 429) {
            setQuotaExceeded(true);
          }
          const assistantMessage: Message = { role: 'assistant', content: data.result };
          setChatHistory(prev => [...prev, assistantMessage]);
        } else {
          throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }

      } catch (error) {
        setQuotaExceeded(false);
        const errorMessage: Message = {
          role: 'error',
          content: error instanceof Error ? error.message : t.error
        };
        setChatHistory(prev => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
        setInputText('');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
      <Head>
        <title>{t.title}</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="w-full max-w-4xl bg-white rounded-lg shadow-md p-8 flex flex-col">
        <h1 className="text-3xl font-bold mb-6 text-center">{t.header}</h1>

        {quotaExceeded && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 bg-yellow-100 border-l-4 border-yellow-500 rounded"
          >
            <p className="text-yellow-800 font-semibold">⚠️ API Quota Notice</p>
            <p className="text-yellow-700 text-sm">Using offline knowledge base. Responses may be limited.</p>
          </motion.div>
        )}

        <div className="flex-grow bg-white rounded-lg shadow-md p-4 mb-4 overflow-y-auto" style={{ minHeight: '60vh', maxHeight: '60vh' }}>
          {chatHistory.map((message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={`mb-2 p-2 rounded-lg ${message.role === 'user' ? 'bg-blue-100 ml-auto' :
                message.role === 'assistant' ? 'bg-gray-100' : 'bg-red-100'
                } max-w-[80%]`}
            >
              {message.content}
            </motion.div>
          ))}
        </div>

        <div className="mt-4 z-10">
          <VoiceRecorder lang={lang} onTextChange={handleTextChange} isRecording={isRecording} setIsRecording={setIsRecording} />
        </div>

        <div className="flex space-x-2 mt-4 z-10">
          <Input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={isRecording ? t.processing : t.placeholder}
            className="flex-grow"
            disabled={isRecording || isLoading}
            aria-label="Chat Input"
          />
          <Button
            onClick={handleSendMessage}
            disabled={isRecording || isLoading || !inputText.trim()}
            aria-label={t.send}
          >
            <Send size={20} />
          </Button>
        </div>
      </main>
    </div>
  );
}
