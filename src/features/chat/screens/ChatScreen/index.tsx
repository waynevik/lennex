import { useChatTutor } from "@/features/chat/hooks/useChatTutor";
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ChatScreen() {
  const {
    isListening,
    isLoading,
    currentLanguage,
    isExplanationMode,
    setIsExplanationMode,
    userText,
    aiResponse,
    aiEnglishExplanation, // Receives the structured AudioSegment[] array
    startListening,
    stopListening,
    changeLanguage,
    clearHistory,
  } = useChatTutor();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Container */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>🤖 Personal Language Tutor</Text>
        <TouchableOpacity style={styles.clearBtn} onPress={clearHistory}>
          <Text style={styles.clearBtnText}>Reset</Text>
        </TouchableOpacity>
      </View>

      {/* Language Bar */}
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.langBtn, currentLanguage === "es" && styles.activeBtn]}
          onPress={() => changeLanguage("es")}
        >
          <Text style={styles.btnText}>🇪🇸 Spanish</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.langBtn, currentLanguage === "de" && styles.activeBtn]}
          onPress={() => changeLanguage("de")}
        >
          <Text style={styles.btnText}>🇩🇪 German</Text>
        </TouchableOpacity>
      </View>

      {/* Mode Modifier Bar */}
      <View style={styles.modeRow}>
        <Text style={styles.modeText}>💡 Explanation Mode (English)</Text>
        <Switch
          value={isExplanationMode}
          onValueChange={(value) => setIsExplanationMode(value)}
          trackColor={{ false: "#333", true: "#34C759" }}
        />
      </View>

      {/* Chat Display Box */}
      <ScrollView
        style={styles.displayArea}
        contentContainerStyle={{ justifyContent: "center", flexGrow: 1 }}
      >
        <Text style={styles.label}>You Said:</Text>
        <View style={styles.bubbleUser}>
          <Text style={styles.bubbleText}>
            {userText || "Tap and hold below to speak..."}
          </Text>
        </View>

        <Text style={styles.label}>Tutor Response:</Text>
        <View style={styles.bubbleAi}>
          <Text style={styles.bubbleText}>
            {isLoading && aiResponse === "Thinking..."
              ? "Thinking..."
              : aiResponse || "..."}
          </Text>
        </View>

        {/* FIXED: Map and stitch the backend-segmented objects back into a clean visual paragraph */}
        {aiEnglishExplanation && aiEnglishExplanation.length > 0 ? (
          <View style={styles.explanationBox}>
            <Text style={styles.explanationLabel}>💡 English Explanation:</Text>
            <Text style={styles.explanationText}>
              {aiEnglishExplanation.map((seg: any) => seg.text).join("")}
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Push-to-Talk Node Trigger */}
      <TouchableOpacity
        style={[styles.micButton, isListening && styles.micListening]}
        onPressIn={startListening}
        onPressOut={stopListening}
        activeOpacity={0.8}
      >
        <Text style={styles.micText}>
          {isListening ? "Listening..." : "Hold to Speak"}
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 20,
  },
  title: { fontSize: 20, fontWeight: "bold", color: "#ffffff" },
  clearBtn: {
    backgroundColor: "#222",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#444",
  },
  clearBtnText: { color: "#FF3B30", fontSize: 14, fontWeight: "600" },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  modeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  modeText: { color: "#cccccc", fontSize: 16, fontWeight: "500" },
  langBtn: {
    flex: 1,
    paddingVertical: 14,
    backgroundColor: "#1e1e1e",
    borderRadius: 12,
    alignItems: "center",
    marginHorizontal: 6,
    borderWidth: 1,
    borderColor: "#333",
  },
  activeBtn: { backgroundColor: "#007AFF", borderColor: "#007AFF" },
  btnText: { color: "#ffffff", fontWeight: "600", fontSize: 16 },
  displayArea: { flex: 1, marginVertical: 10 },
  label: {
    color: "#666666",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 6,
    marginTop: 16,
    letterSpacing: 1,
  },
  bubbleUser: {
    backgroundColor: "#2c2c2e",
    padding: 18,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    width: "90%",
    alignSelf: "flex-start",
  },
  bubbleAi: {
    backgroundColor: "#007AFF",
    padding: 18,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    width: "90%",
    alignSelf: "flex-end",
  },
  bubbleText: { color: "#ffffff", fontSize: 16, lineHeight: 22 },
  micButton: {
    backgroundColor: "#34C759",
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: "center",
    marginBottom: 20,
  },
  micListening: { backgroundColor: "#FF3B30" },
  micText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  explanationBox: {
    backgroundColor: "#1c1c1e",
    padding: 16,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#333",
    width: "90%",
    alignSelf: "flex-end",
  },
  explanationLabel: {
    color: "#34C759",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  explanationText: { color: "#dddddd", fontSize: 15, lineHeight: 20 },
});
