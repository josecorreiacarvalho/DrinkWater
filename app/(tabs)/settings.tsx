import React, { useEffect, useState } from "react";
import {
  Text,
  View,
  StyleSheet,
  Switch,
  Pressable,
  ScrollView,
  Image,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useGoal } from "../../context/GoalContext";
import {
  scheduleWaterReminders,
  cancelWaterReminders,
} from "../../services/notifications";
import CustomAlert from "../../components/CustomAlert";

const START_HOURS = [6, 7, 8, 9, 10];
const END_HOURS = [18, 19, 20, 21, 22];
const INTERVALS = [1, 2, 3];

export default function SettingsScreen() {
  const { goal } = useGoal();

  const [reminders, setReminders] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const [startHour, setStartHour] = useState(8);
  const [endHour, setEndHour] = useState(20);
  const [intervalHours, setIntervalHours] = useState(2);

  const [showAlert, setShowAlert] = useState(false);
  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");

  const openAlert = (title: string, message: string) => {
    setAlertTitle(title);
    setAlertMessage(message);
    setShowAlert(true);
  };

  useEffect(() => {
    async function loadSettings() {
      try {
        const values = await AsyncStorage.multiGet([
          "@DrinkWater:reminders",
          "@DrinkWater:startHour",
          "@DrinkWater:endHour",
          "@DrinkWater:intervalHours",
        ]);

        const settings = Object.fromEntries(values);

        setReminders(settings["@DrinkWater:reminders"] === "true");

        const savedStart = Number(settings["@DrinkWater:startHour"] ?? 8);
        const savedEnd = Number(settings["@DrinkWater:endHour"] ?? 20);
        const savedInterval = Number(
          settings["@DrinkWater:intervalHours"] ?? 2,
        );

        if (START_HOURS.includes(savedStart)) {
          setStartHour(savedStart);
        }

        if (END_HOURS.includes(savedEnd)) {
          setEndHour(savedEnd);
        }

        if (INTERVALS.includes(savedInterval)) {
          setIntervalHours(savedInterval);
        }
      } catch (error) {
        console.log("Erro ao carregar ajustes:", error);
      } finally {
        setLoaded(true);
      }
    }

    void loadSettings();
  }, []);

  const handleReminders = async (value: boolean) => {
    if (saving) return;

    setSaving(true);

    try {
      if (value) {
        const allowed = await scheduleWaterReminders(
          startHour,
          endHour,
          intervalHours,
        );

        if (!allowed) {
          openAlert(
            "Permissão necessária",
            "Autorize as notificações para receber os lembretes.",
          );
          return;
        }
      } else {
        await cancelWaterReminders();
      }

      await AsyncStorage.setItem("@DrinkWater:reminders", String(value));

      setReminders(value);
    } catch (error) {
      console.log("Erro ao configurar lembretes:", error);
      openAlert("Erro", "Não foi possível configurar os lembretes.");
    } finally {
      setSaving(false);
    }
  };

  const saveHours = async () => {
    if (saving) return;

    if (startHour >= endHour) {
      openAlert(
        "Horários inválidos",
        "O horário inicial deve ser anterior ao horário final.",
      );
      return;
    }

    setSaving(true);

    try {
      if (reminders) {
        const allowed = await scheduleWaterReminders(
          startHour,
          endHour,
          intervalHours,
        );

        if (!allowed) {
          openAlert(
            "Permissão necessária",
            "Autorize as notificações para atualizar os lembretes.",
          );
          return;
        }
      }

      await AsyncStorage.multiSet([
        ["@DrinkWater:startHour", String(startHour)],
        ["@DrinkWater:endHour", String(endHour)],
        ["@DrinkWater:intervalHours", String(intervalHours)],
      ]);

      openAlert(
        "Horários salvos! 💧",
        reminders
          ? "Seus lembretes foram atualizados."
          : "Seus horários foram salvos. Ative os lembretes quando quiser.",
      );
    } catch (error) {
      console.log("Erro ao salvar horários:", error);
      openAlert("Erro", "Não foi possível salvar os horários.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="settings-outline" size={30} color="#67E8FF" />
        <Text style={styles.title}>Ajustes</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="flag-outline" size={22} color="#67E8FF" />
            <Text style={styles.label}>Meta diária</Text>
          </View>

          <Text style={styles.value}>{goal.toLocaleString("pt-BR")} ml</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Ionicons name="notifications-outline" size={22} color="#67E8FF" />
            <Text style={styles.label}>Lembretes de água</Text>
          </View>

          <Text style={styles.description}>Personalize seus horários</Text>

          <Pressable
            onPress={() => handleReminders(!reminders)}
            disabled={!loaded || saving}
            style={[
              styles.reminderToggle,
              reminders && styles.reminderToggleActive,
            ]}
          >
            <Ionicons
              name={reminders ? "notifications" : "notifications-off-outline"}
              size={18}
              color={reminders ? "#FFFFFF" : "#B8F3FF"}
            />

            <Text style={styles.reminderToggleText}>
              {reminders ? "LIGADO" : "DESLIGADO"}
            </Text>

            <View
              style={[
                styles.toggleIndicator,
                reminders && styles.toggleIndicatorActive,
              ]}
            />
          </Pressable>

          <Text style={styles.sectionLabel}>Começar às</Text>

          <View style={styles.options}>
            {START_HOURS.map((hour) => (
              <Pressable
                key={hour}
                onPress={() => setStartHour(hour)}
                disabled={!loaded || saving}
                style={[
                  styles.option,
                  startHour === hour && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    startHour === hour && styles.selectedOptionText,
                  ]}
                >
                  {String(hour).padStart(2, "0")}:00
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.sectionLabel}>Terminar às</Text>

          <View style={styles.options}>
            {END_HOURS.map((hour) => (
              <Pressable
                key={hour}
                onPress={() => setEndHour(hour)}
                disabled={!loaded || saving}
                style={[
                  styles.option,
                  endHour === hour && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    endHour === hour && styles.selectedOptionText,
                  ]}
                >
                  {String(hour).padStart(2, "0")}:00
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.sectionLabel}>Intervalo</Text>

          <View style={styles.intervalOptions}>
            {INTERVALS.map((interval) => (
              <Pressable
                key={interval}
                onPress={() => setIntervalHours(interval)}
                disabled={!loaded || saving}
                style={[
                  styles.intervalOption,
                  intervalHours === interval && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    intervalHours === interval && styles.selectedOptionText,
                  ]}
                >
                  {interval} {interval === 1 ? "hora" : "horas"}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            style={[
              styles.saveButton,
              (!loaded || saving) && styles.disabledButton,
            ]}
            onPress={saveHours}
            disabled={!loaded || saving}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.saveButtonText}>
              {saving ? "Salvando..." : "Salvar horários"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionTitleRow}>
            <Ionicons
              name="information-circle-outline"
              size={22}
              color="#67E8FF"
            />
            <Text style={styles.label}>Sobre o aplicativo</Text>
          </View>

          <Text style={styles.description}>DrinkWater - Versão 1.0.5</Text>
        </View>

        <View style={styles.developerCard}>
          <View style={styles.developerInfo}>
            <Text style={styles.developerLabel}>Desenvolvido por</Text>

            <Text style={styles.developerName}>José C Carvalho</Text>

            <Image
              source={require("../../assets/images/rubrica-dark.png")}
              style={styles.signature}
              resizeMode="contain"
            />
          </View>

          <Image
            source={require("../../assets/images/foto-jose.png")}
            style={styles.developerPhoto}
            resizeMode="cover"
          />
        </View>
      </ScrollView>

      <CustomAlert
        visible={showAlert}
        title={alertTitle}
        message={alertMessage}
        onClose={() => setShowAlert(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },

  header: {
    paddingTop: 90,
    paddingBottom: 18,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 34,
    color: "#B8F3FF",
    textShadowColor: "#0069A8",
    textShadowOffset: {
      width: 3,
      height: 4,
    },
    textShadowRadius: 2,
  },

  scroll: {
    flex: 1,
    marginBottom: 72,
  },

  content: {
    paddingHorizontal: 12,
    paddingTop: 25,
    paddingBottom: 32,
    alignItems: "center",
  },

  card: {
    backgroundColor: "rgba(2, 14, 32, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    borderRadius: 20,
    width: "100%",
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
  },

  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 10,
  },

  label: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: "#FFFFFF",
    textAlign: "center",
  },

  value: {
    fontFamily: "Poppins_700Bold",
    fontSize: 28,
    color: "#67DFFF",
  },

  description: {
    fontFamily: "Poppins_400Regular",
    fontSize: 15,
    color: "#E0F7FF",
    textAlign: "center",
  },

  switch: {
    marginTop: 15,
    marginBottom: 8,
  },

  sectionLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
    marginTop: 12,
    marginBottom: 7,
  },

  options: {
    flexDirection: "row",
    flexWrap: "nowrap",
    justifyContent: "center",
    width: "100%",
    gap: 6,
  },

  option: {
    backgroundColor: "rgba(2, 14, 32, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.4)",
    paddingHorizontal: 2,
    paddingVertical: 7,
    flex: 1,
    alignItems: "center",
    borderRadius: 10,
  },
  intervalOptions: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    width: "100%",
  },
  intervalOption: {
    backgroundColor: "rgba(2, 14, 32, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.4)",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: "center",
  },
  selectedOption: {
    backgroundColor: "rgba(2, 132, 199, 0.45)",
    borderColor: "#67DFFF",
  },

  optionText: {
    fontFamily: "Poppins_500Medium",
    color: "#D7F6FF",
    fontSize: 12,
    textAlign: "center",
  },

  selectedOptionText: {
    fontFamily: "Poppins_700Bold",
    color: "#FFFFFF",
  },

  saveButton: {
    backgroundColor: "rgba(2, 132, 199, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.75)",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginTop: 12,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },

  disabledButton: {
    opacity: 0.5,
  },

  saveButtonText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 16,
  },

  developerCard: {
    width: "100%",
    backgroundColor: "rgba(2, 14, 32, 0.25)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    borderRadius: 20,
    padding: 14,
    marginTop: 8,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },

  developerInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },

  developerLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "#D7F6FF",
  },

  developerName: {
    fontFamily: "Poppins_700Bold",
    fontSize: 17,
    color: "#FFFFFF",
    marginTop: 8,
  },

  signature: {
    width: "100%",
    height: 45,
    marginTop: 10,
  },

  developerPhoto: {
    width: 100,
    height: 125,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#67DFFF",
  },
  reminderToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "rgba(2, 14, 32, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.5)",
    borderRadius: 30,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 12,
  },

  reminderToggleActive: {
    backgroundColor: "rgba(2, 132, 199, 0.65)",
    borderColor: "#67E8FF",
  },

  reminderToggleText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: "#FFFFFF",
  },

  toggleIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#64748B",
  },

  toggleIndicatorActive: {
    backgroundColor: "#67FFB2",
  },
});
