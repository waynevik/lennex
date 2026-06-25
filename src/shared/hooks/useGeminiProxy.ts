import { useState } from "react";

// FIXED: Structured payload type to track both language streams uniquely over history turns
export interface ChatMessage {
  role: "user" | "model";
  parts: [{ text: string }];
  english_explanation?: string; // Tucked away safely in the message object history
}

export interface AudioSegment {
  lang: "en" | "foreign";
  text: string;
}

export interface ServerTutorResponse {
  foreignText: string;
  englishAudioSegments: AudioSegment[]; // Updated type signature
}

export function useGeminiProxy() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const queryTutor = async (
    history: ChatMessage[],
    language: "es" | "de",
    isExplanationMode: boolean,
  ): Promise<ServerTutorResponse> => {
    setIsLoading(true);
    setError(null);

    const url = process.env.EXPO_PUBLIC_SUPABASE_CHAT_URL;

    if (!url) {
      const configurationError =
        "Missing backend route target mapping configuration setup.";
      setIsLoading(false);
      setError(configurationError);
      throw new Error(configurationError);
    }

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: history, // Sends the fully tracked dual-property history stack
          language: language,
          isExplanationMode: isExplanationMode,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.error || `HTTP failure status: ${response.status}`,
        );
      }

      setIsLoading(false);

      return {
        foreignText: data.foreignText || "",
        englishAudioSegments: data.englishAudioSegments || [],
      };
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || "Network edge proxy infrastructure timeout.");
      throw err;
    }
  };

  return { queryTutor, isLoading, error };
}
