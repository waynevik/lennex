import {
  AudioSegment,
  ChatMessage,
  useGeminiProxy,
} from "@/shared/hooks/useGeminiProxy";
import * as Speech from "expo-speech";
import {
  ExpoSpeechRecognitionModule,
  ExpoSpeechRecognitionResultEvent,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useState } from "react";

export function useChatTutor() {
  const [isListening, setIsListening] = useState(false);
  const [currentLanguage, setCurrentLanguage] = useState<"es" | "de">("es");
  const [isExplanationMode, setIsExplanationMode] = useState(false);
  const [userText, setUserText] = useState("");
  const [aiResponse, setAiResponse] = useState("");

  // Track the segmented array objects returned from your updated proxy server
  const [aiEnglishExplanation, setAiEnglishExplanation] = useState<
    AudioSegment[]
  >([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);

  const { queryTutor, isLoading } = useGeminiProxy();

  useSpeechRecognitionEvent(
    "result",
    (event: ExpoSpeechRecognitionResultEvent) => {
      if (event.results && event.results[0]) {
        const recognizedText = event.results[0].transcript;
        setUserText(recognizedText);
        handleResponseLifecycle(recognizedText);
      }
    },
  );

  useSpeechRecognitionEvent("end", () => {
    setIsListening(false);
  });

  const startListening = async () => {
    try {
      setUserText("Listening...");
      setIsListening(true);

      const permission =
        await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        setIsListening(false);
        setUserText("Permission denied.");
        return;
      }

      ExpoSpeechRecognitionModule.start({
        lang: currentLanguage === "es" ? "es-ES" : "de-DE",
        interimResults: false,
      });
    } catch (e) {
      console.error(e);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    ExpoSpeechRecognitionModule.stop();
    setIsListening(false);
  };

  const handleResponseLifecycle = async (text: string) => {
    setAiResponse("Thinking...");
    setAiEnglishExplanation([]); // Flush previous segment caches

    const updatedHistory: ChatMessage[] = [
      ...chatHistory,
      { role: "user", parts: [{ text: text }] },
    ];

    try {
      // 1. Fetch our structured multi-channel response parameters
      const result = await queryTutor(
        updatedHistory,
        currentLanguage,
        isExplanationMode,
      );

      const foreignText = result.foreignText;
      const explanationSegments = result.englishAudioSegments;

      setAiResponse(foreignText);
      setAiEnglishExplanation(explanationSegments);

      setChatHistory([
        ...updatedHistory,
        { role: "model", parts: [{ text: foreignText }] },
      ]);

      // 2. PHASE 1: Speak the primary foreign phrase card natively at a comfortable learning tempo
      Speech.speak(foreignText, {
        language: currentLanguage === "es" ? "es-ES" : "de-DE",
        rate: 0.85,
        onDone: () => {
          // 3. PHASE 2: Handle sequential segmented dual-voice reading once Phase 1 completes
          if (explanationSegments && explanationSegments.length > 0) {
            const speakSegment = (index: number) => {
              if (index >= explanationSegments.length) return; // Sequence loop complete

              const segment = explanationSegments[index];
              const isForeign = segment.lang === "foreign";

              // Dynamically flip the device locale and playback rate step-by-step
              Speech.speak(segment.text, {
                language: isForeign
                  ? currentLanguage === "es"
                    ? "es-ES"
                    : "de-DE"
                  : "en-US",
                rate: isForeign ? 0.85 : 1.0,
                onDone: () => speakSegment(index + 1), // Triggers the next chunk instantly
                onError: () => speakSegment(index + 1),
              });
            };

            // Kick off the smart recursive playback loop at node 0
            speakSegment(0);
          }
        },
      });
    } catch (error) {
      console.error(error);
      setAiResponse("Error connecting to tutor network.");
    }
  };

  const changeLanguage = (lang: "es" | "de") => {
    setCurrentLanguage(lang);
    setChatHistory([]);
    setUserText("");
    setAiResponse("");
    setAiEnglishExplanation([]);
  };

  const clearHistory = () => {
    setChatHistory([]);
    setUserText("");
    setAiResponse("");
    setAiEnglishExplanation([]);
  };

  return {
    isListening,
    isLoading,
    currentLanguage,
    isExplanationMode,
    setIsExplanationMode,
    userText,
    aiResponse,
    aiEnglishExplanation, // Exposed cleanly to your ChatScreen layout
    startListening,
    stopListening,
    changeLanguage,
    clearHistory,
  };
}
