import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const { contents, language = "es", isExplanationMode = false } = body;

    if (!contents || contents.length === 0) {
      throw new Error("missing_chat_history_payload");
    }

    const systemInstruction = isExplanationMode
      ? `You are a helpful language coach. The user is learning ${language === "es" ? "Spanish" : "German"}.
         First, write a natural conversation reply in ${language === "es" ? "Spanish" : "German"}.
         Next, write the exact separator characters "|||".
         Finally, write a brief explanation of the pronunciation, grammar, or vocabulary phonetically in English.
         Example format: [Spanish response here] ||| [English explanation here]`
      : `You are a native ${language === "es" ? "Spanish" : "German"} speaker. 
         Write a natural reply in ${language === "es" ? "Spanish" : "German"} using simple words. Never use English.
         Next, write the exact separator characters "|||".
         Finally, leave the rest completely blank.
         Example format: [Spanish response here] ||| `;

    const formattedMessages = [
      { role: "system", content: systemInstruction },
      ...contents.flatMap((turn: any) => {
        const messages = [];
        const textContent = turn.parts?.[0]?.text || turn.parts?.text || "";

        if (turn.role === "user") {
          messages.push({ role: "user", content: textContent });
        } else {
          messages.push({ role: "assistant", content: textContent });
        }
        return messages;
      }),
    ];

    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY") ?? "";
    if (!GROQ_API_KEY || GROQ_API_KEY === "") {
      throw new Error("missing_internal_vault_credentials");
    }

    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: formattedMessages,
          temperature: 0.7,
        }),
      },
    );

    const rawTextResponse = await response.text();
    if (!response.ok) throw new Error(`groq_error: ${rawTextResponse}`);

    const data = JSON.parse(rawTextResponse);

    // FIXED: Safely targeted index 0 of the choices array layout mapping
    const fullAssistantText = data.choices?.[0]?.message?.content || "";

    let foreignText = fullAssistantText;
    let englishText = "";

    if (fullAssistantText.includes("|||")) {
      const parts = fullAssistantText.split("|||");
      foreignText = parts[0].trim();
      englishText = parts[1].trim();
    }

    // Dynamically convert English explanation strings back to segment arrays for the phone hooks layer
    const segments = [];
    if (englishText !== "") {
      const subParts = englishText.split(/("(?:[^"\\]|\\.)*")/g);
      for (const p of subParts) {
        if (p.trim() !== "") {
          const isForeign = p.startsWith('"') && p.endsWith('"');
          segments.push({
            lang: isForeign ? "foreign" : "en",
            text: isForeign ? p.slice(1, -1) : p,
          });
        }
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        foreignText,
        englishAudioSegments: segments,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (error: any) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
