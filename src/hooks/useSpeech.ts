import { useCallback, useEffect, useState } from 'react';

export function useSpeech() {
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const isSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoices(available);
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (isSupported) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, [isSupported]);

  const speak = useCallback(
    (text: string, id: string) => {
      if (!isSupported) return;
      const clean = text.trim();
      if (!clean) return;

      if (speakingId === id) {
        stop();
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'en-US';
      utterance.rate = 0.96;

      const available =
        voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const usVoice =
        available.find(
          (v) => v.lang.replace('_', '-') === 'en-US' && v.localService
        ) ||
        available.find((v) => v.lang.replace('_', '-').startsWith('en-US')) ||
        available.find((v) => v.lang.startsWith('en'));

      if (usVoice) {
        utterance.voice = usVoice;
      }

      utterance.onstart = () => setSpeakingId(id);
      utterance.onend = () =>
        setSpeakingId((prev) => (prev === id ? null : prev));
      utterance.onerror = () =>
        setSpeakingId((prev) => (prev === id ? null : prev));

      setSpeakingId(id);
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, speakingId, stop, voices]
  );

  return {
    speak,
    stop,
    speakingId,
    isSupported,
  };
}
