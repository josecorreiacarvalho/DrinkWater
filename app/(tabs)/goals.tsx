import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useGoal } from "../../context/GoalContext";

export default function GoalsScreen() {
  const { goal, setGoal } = useGoal();

  const [newGoal, setNewGoal] = useState(String(goal));
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const [showAlert, setShowAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  useEffect(() => {
    setNewGoal(String(goal));
  }, [goal]);

  const openAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    Keyboard.dismiss();
    setShowAlert(true);
  };

  const handleSave = async () => {
    if (savingRef.current) return;

    const value = Number(newGoal);

    if (!Number.isInteger(value) || value <= 0) {
      openAlert("Atenção", "Digite uma meta válida.");
      return;
    }

    savingRef.current = true;
    setSaving(true);

    try {
      await setGoal(value);

      openAlert("Meta atualizada! 💧", `Sua nova meta é ${value} ml.`);
    } catch {
      openAlert("Erro", "Não foi possível salvar a meta. Tente novamente.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Ionicons name="flag" size={30} color="#67E8FF" />
          <Text style={styles.title}>Metas</Text>
        </View>

        <Text style={styles.subtitle}>
          Defina seu objetivo diário de hidratação
        </Text>

        <View style={styles.goalCard}>
          <Ionicons name="water" size={32} color="#67E8FF" />

          <Text style={styles.goalLabel}>Sua meta diária atual</Text>

          <Text style={styles.goalValue}>
            {goal.toLocaleString("pt-BR")} ml
          </Text>
        </View>

        <Text style={styles.inputLabel}>Nova meta diária</Text>

        <View style={styles.inputContainer}>
          <Ionicons name="create-outline" size={21} color="#67DFFF" />

          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={newGoal}
            onChangeText={setNewGoal}
            placeholder="Digite sua meta"
            placeholderTextColor="#A8D5E5"
            editable={!saving}
            maxLength={7}
            selectTextOnFocus
          />

          <Text style={styles.inputUnit}>ml</Text>
        </View>

        <Pressable
          style={[styles.button, saving && styles.disabled]}
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
        >
          <Ionicons name="checkmark-circle-outline" size={22} color="#FFFFFF" />

          <Text style={styles.buttonText}>
            {saving ? "Salvando..." : "Salvar Meta"}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={showAlert}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAlert(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.alertBox}>
            <Ionicons name="water" size={34} color="#67E8FF" />

            <Text style={styles.alertTitle}>{alertTitle}</Text>

            <Text style={styles.alertMessage}>{alertMessage}</Text>

            <Pressable
              style={styles.alertButton}
              onPress={() => setShowAlert(false)}
              accessibilityRole="button"
            >
              <Text style={styles.alertButtonText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 45,
  },

  content: {
    width: "100%",
    alignItems: "center",
  },

  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 34,
    marginTop: -60,
    color: "#B8F3FF",
    textShadowColor: "#0069A8",
    textShadowOffset: {
      width: 3,
      height: 4,
    },
    textShadowRadius: 2,
  },

  subtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    color: "#E0F7FF",
    textAlign: "center",
    marginTop: 2,
    marginBottom: 25,
    textShadowColor: "rgba(0, 20, 45, 0.7)",
    textShadowOffset: {
      width: 0,
      height: 1,
    },
    textShadowRadius: 5,
  },

  goalCard: {
    backgroundColor: "rgba(2, 14, 32, 0.45)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    borderRadius: 20,
    width: "100%",
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
    marginBottom: 25,
  },

  goalLabel: {
    fontFamily: "Poppins_500Medium",
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    marginTop: 6,
  },

  goalValue: {
    fontFamily: "Poppins_700Bold",
    fontSize: 30,
    color: "#67DFFF",
    textAlign: "center",
    marginTop: 5,
    textShadowColor: "rgba(0, 80, 140, 0.60)",
    textShadowOffset: {
      width: 1,
      height: 2,
    },
    textShadowRadius: 3,
  },

  inputLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
    alignSelf: "flex-start",
    marginBottom: 10,
  },

  inputContainer: {
    backgroundColor: "rgba(2, 14, 32, 0.35)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    borderRadius: 16,
    width: "100%",
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 20,
    gap: 10,
  },

  input: {
    flex: 1,
    fontFamily: "Poppins_500Medium",
    fontSize: 18,
    color: "#FFFFFF",
    textAlign: "center",
    paddingVertical: 10,
  },

  inputUnit: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#67DFFF",
  },

  button: {
    backgroundColor: "rgba(2, 132, 199, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.75)",
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 24,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  buttonText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 17,
  },

  disabled: {
    opacity: 0.6,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  alertBox: {
    backgroundColor: "rgba(2, 14, 32, 0.94)",
    borderWidth: 1,
    borderColor: "#67DFFF",
    width: "100%",
    maxWidth: 340,
    padding: 24,
    borderRadius: 20,
    alignItems: "center",
  },

  alertTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 21,
    color: "#B8F3FF",
    marginTop: 10,
    marginBottom: 12,
    textAlign: "center",
  },

  alertMessage: {
    fontFamily: "Poppins_400Regular",
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 24,
  },

  alertButton: {
    backgroundColor: "rgba(2, 132, 199, 0.55)",
    borderWidth: 1,
    borderColor: "#67DFFF",
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 12,
  },

  alertButtonText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 16,
  },
});
