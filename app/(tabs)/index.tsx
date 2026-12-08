import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import {
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import CustomAlert from "../../components/CustomAlert";
import { useGoal } from "../../context/GoalContext";

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

type WaterEntry = {
  id: string;
  amount: number;
  time: string;
};

export default function HomeScreen() {
  const [water, setWater] = useState(0);
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const { goal } = useGoal();
  const [loaded, setLoaded] = useState(false);
  const [showResetAlert, setShowResetAlert] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentDate = useRef(getToday());
  const waterRef = useRef(0);

  const progress = goal > 0 ? Math.min((water / goal) * 100, 100) : 0;

  useEffect(() => {
    async function loadWater() {
      try {
        const savedWater = await AsyncStorage.getItem("@DrinkWater:water");
        const savedDate = await AsyncStorage.getItem("@DrinkWater:date");
        const savedEntries = await AsyncStorage.getItem(
          "@DrinkWater:todayEntries",
        );

        if (savedDate === getToday()) {
          const entries = savedEntries ? JSON.parse(savedEntries) : [];
          setWaterEntries(Array.isArray(entries) ? entries : []);
        } else {
          setWaterEntries([]);
        }

        const value = Number(savedWater ?? 0);
        const amount = Number.isFinite(value) && value >= 0 ? value : 0;

        if (savedDate && savedDate !== getToday()) {
          const savedHistory = await AsyncStorage.getItem(
            "@DrinkWater:history",
          );
          const history = savedHistory ? JSON.parse(savedHistory) : {};
          history[savedDate] = amount;

          const savedEntriesHistory = await AsyncStorage.getItem(
            "@DrinkWater:entriesHistory",
          );
          const entriesHistory = savedEntriesHistory
            ? JSON.parse(savedEntriesHistory)
            : {};

          const previousEntries = savedEntries ? JSON.parse(savedEntries) : [];

          entriesHistory[savedDate] = Array.isArray(previousEntries)
            ? previousEntries
            : [];

          await AsyncStorage.setItem(
            "@DrinkWater:entriesHistory",
            JSON.stringify(entriesHistory),
          );
          await AsyncStorage.setItem(
            "@DrinkWater:history",
            JSON.stringify(history),
          );
          await AsyncStorage.setItem("@DrinkWater:water", "0");
          await AsyncStorage.removeItem("@DrinkWater:todayEntries");

          setWaterEntries([]);
          setWater(0);
          waterRef.current = 0;
        } else {
          setWater(amount);
          waterRef.current = amount;
        }

        currentDate.current = getToday();
        await AsyncStorage.setItem("@DrinkWater:date", currentDate.current);
      } catch (error) {
        console.log("Erro ao carregar água:", error);
      } finally {
        setLoaded(true);
      }
    }

    loadWater();
  }, []);

  useEffect(() => {
    if (!loaded) return;

    async function saveWater() {
      try {
        await AsyncStorage.setItem("@DrinkWater:water", String(water));
      } catch (error) {
        console.log("Erro ao salvar água:", error);
      }
    }

    waterRef.current = water;
    saveWater();
  }, [water, loaded]);

  const checkNewDay = async () => {
    const today = getToday();
    if (currentDate.current === today) return;

    const previousDate = currentDate.current;
    const previousWater = waterRef.current;

    try {
      const savedEntries = await AsyncStorage.getItem(
        "@DrinkWater:todayEntries",
      );
      const previousEntries = savedEntries ? JSON.parse(savedEntries) : [];

      const savedHistory = await AsyncStorage.getItem("@DrinkWater:history");
      const history = savedHistory ? JSON.parse(savedHistory) : {};

      const savedEntriesHistory = await AsyncStorage.getItem(
        "@DrinkWater:entriesHistory",
      );
      const entriesHistory = savedEntriesHistory
        ? JSON.parse(savedEntriesHistory)
        : {};

      history[previousDate] = previousWater;
      entriesHistory[previousDate] = Array.isArray(previousEntries)
        ? previousEntries
        : [];

      await AsyncStorage.multiSet([
        ["@DrinkWater:history", JSON.stringify(history)],
        ["@DrinkWater:entriesHistory", JSON.stringify(entriesHistory)],
        ["@DrinkWater:water", "0"],
        ["@DrinkWater:date", today],
      ]);

      await AsyncStorage.removeItem("@DrinkWater:todayEntries");

      currentDate.current = today;
      waterRef.current = 0;
      setWater(0);
      setWaterEntries([]);
    } catch (error) {
      console.log("Erro ao iniciar novo dia:", error);
    }
  };

  useEffect(() => {
    if (!loaded) return;

    const interval = setInterval(() => {
      checkNewDay();
    }, 10000);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        checkNewDay();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [loaded]);

  const showCustomToast = (message: string) => {
    if (toastTimer.current) {
      clearTimeout(toastTimer.current);
    }

    setToastMessage(message);
    setShowToast(true);

    toastTimer.current = setTimeout(() => {
      setShowToast(false);
      toastTimer.current = null;
    }, 2500);
  };

  useEffect(() => {
    return () => {
      if (toastTimer.current) {
        clearTimeout(toastTimer.current);
      }
    };
  }, []);

  const handleResetWater = async () => {
    setShowResetAlert(false);
    if (!loaded) return;

    if (currentDate.current !== getToday()) {
      await checkNewDay();
      return;
    }

    try {
      await AsyncStorage.multiSet([
        ["@DrinkWater:water", "0"],
        ["@DrinkWater:todayEntries", "[]"],
      ]);

      setWaterEntries([]);
      waterRef.current = 0;
      setWater(0);

      showCustomToast("💧 Consumo de hoje zerado!");
    } catch (error) {
      console.log("Erro ao zerar água:", error);
      showCustomToast("Não foi possível zerar a água.");
    }
  };

  const handleDeleteEntry = async (id: string) => {
    if (!loaded) return;

    if (currentDate.current !== getToday()) {
      await checkNewDay();
      return;
    }

    const updatedEntries = waterEntries.filter((entry) => entry.id !== id);

    if (updatedEntries.length === waterEntries.length) return;

    const updatedWater = Math.max(waterRef.current - 250, 0);

    try {
      await AsyncStorage.multiSet([
        ["@DrinkWater:todayEntries", JSON.stringify(updatedEntries)],
        ["@DrinkWater:water", String(updatedWater)],
      ]);

      setWaterEntries(updatedEntries);
      waterRef.current = updatedWater;
      setWater(updatedWater);

      showCustomToast("🗑️ Registro de 250 ml excluído!");
    } catch (error) {
      console.log("Erro ao excluir registro:", error);
      showCustomToast("Não foi possível excluir o registro.");
    }
  };

  const handleWater = () => {
    if (!loaded) return;

    if (currentDate.current !== getToday()) {
      checkNewDay();
      return;
    }

    const newWater = waterRef.current + 250;
    waterRef.current = newWater;
    setWater(newWater);

    const now = new Date();

    const newEntry: WaterEntry = {
      id: `${now.getTime()}-${Math.random()}`,
      amount: 250,
      time: now.toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setWaterEntries((previousEntries) => {
      const updatedEntries = [newEntry, ...previousEntries];

      AsyncStorage.setItem(
        "@DrinkWater:todayEntries",
        JSON.stringify(updatedEntries),
      ).catch((error) => {
        console.log("Erro ao salvar registros:", error);
      });

      return updatedEntries;
    });

    if (newWater >= goal) {
      showCustomToast("🎉💧 Você atingiu sua meta de água!");
    } else {
      showCustomToast("💧 Você bebeu 250ml de água");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>DrinkWater 💧</Text>

      <View style={styles.hydrationCard}>
        <View style={styles.hydrationHeading}>
          <Ionicons name="water-outline" size={18} color="#67E8FF" />
          <Text style={styles.hydrationTitle}>Minha hidratação</Text>
        </View>

        <Text style={styles.water}>
          {water.toLocaleString("pt-BR")} / {goal.toLocaleString("pt-BR")} ml
        </Text>

        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>

        <Text style={styles.progressText}>
          {Math.round(progress)}% da meta diária
        </Text>

        <Text style={styles.remainingText}>
          {water >= goal
            ? "🎉 Parabéns! Meta diária alcançada!"
            : `💧 Faltam ${(goal - water).toLocaleString("pt-BR")} ml para sua meta!`}
        </Text>
      </View>

      <Pressable style={styles.button} onPress={handleWater} disabled={!loaded}>
        <Ionicons name="water-outline" size={20} color="#FFFFFF" />
        <Text style={styles.buttonText}>Beber Água</Text>
      </Pressable>

      <Pressable
        style={styles.resetButton}
        onPress={() => setShowResetAlert(true)}
        disabled={!loaded}
      >
        <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
        <Text style={styles.resetButtonText}>Zerar água</Text>
      </Pressable>

      <View style={styles.historyCard}>
        <Text style={styles.historyTitle}>💧 Consumo de hoje</Text>

        {waterEntries.length === 0 ? (
          <Text style={styles.historyEmpty}>Nenhum copo registrado hoje.</Text>
        ) : (
          <ScrollView style={styles.historyList} nestedScrollEnabled>
            {waterEntries.map((entry) => (
              <View key={entry.id} style={styles.historyItem}>
                <Text style={styles.historyAmount}>💧 {entry.amount} ml</Text>

                <View style={styles.historyActions}>
                  <Text style={styles.historyTime}>{entry.time}</Text>

                  <Pressable
                    onPress={() => handleDeleteEntry(entry.id)}
                    hitSlop={10}
                  >
                    <Ionicons name="trash-outline" size={20} color="#FFB4B4" />
                  </Pressable>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      <CustomAlert
        visible={showResetAlert}
        title="Zerar água?"
        message="Deseja apagar o consumo registrado hoje?"
        onClose={() => setShowResetAlert(false)}
        onConfirm={handleResetWater}
        confirmText="Zerar"
      />

      {showToast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
    paddingHorizontal: 12,
    paddingBottom: 65,
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 34,
    color: "#B8F3FF",
    marginBottom: 15,
    marginTop: -20,
    textShadowColor: "#0069A8",
    textShadowOffset: {
      width: 3,
      height: 4,
    },
    textShadowRadius: 2,
  },

  hydrationCard: {
    width: "100%",
    minHeight: 180,
    backgroundColor: "rgba(2, 14, 32, 0.40)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.70)",
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
    marginTop: 50,
  },

  hydrationHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 6,
  },

  hydrationTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#FFFFFF",
  },

  water: {
    fontFamily: "Poppins_700Bold",
    fontSize: 26,
    color: "#B8F3FF",
    textAlign: "center",
    marginBottom: 10,
    textShadowColor: "rgba(0, 20, 45, 0.65)",
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 2 },
  },

  progressContainer: {
    width: "100%",
    height: 12,
    backgroundColor: "rgba(2, 14, 32, 0.50)",
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.55)",
    marginBottom: 9,
  },

  progressBar: {
    height: "100%",
    backgroundColor: "#38CFFF",
    borderRadius: 10,
  },

  progressText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#E0F7FF",
    fontSize: 13,
    textAlign: "center",
    marginBottom: 5,
  },

  remainingText: {
    fontFamily: "Poppins_400Regular",
    color: "#E0F7FF",
    fontSize: 12,
    textAlign: "center",
  },

  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    width: "100%",
    backgroundColor: "rgba(2, 132, 199, 0.50)",
    borderWidth: 1,
    borderColor: "#67DFFF",
    paddingVertical: 13,
    paddingHorizontal: 26,
    borderRadius: 16,
    marginTop: 18,
  },

  buttonText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 17,
  },

  resetButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: "100%",
    backgroundColor: "rgba(2, 14, 32, 0.40)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.55)",
    paddingVertical: 11,
    paddingHorizontal: 23,
    borderRadius: 16,
    marginTop: 20,
  },

  resetButtonText: {
    fontFamily: "Poppins_500Medium",
    color: "#FFFFFF",
    fontSize: 15,
  },

  historyCard: {
    backgroundColor: "rgba(2, 14, 32, 0.35)",
    width: "100%",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.75)",
    padding: 16,
    marginTop: 38,
  },

  historyTitle: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 17,
    marginBottom: 12,
    textAlign: "center",
  },

  historyEmpty: {
    fontFamily: "Poppins_400Regular",
    color: "#E2F8FF",
    fontSize: 13,
    textAlign: "center",
  },

  historyList: {
    maxHeight: 160,
  },

  historyItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(103, 223, 255, 0.35)",
  },

  historyAmount: {
    fontFamily: "Poppins_500Medium",
    color: "#FFFFFF",
    fontSize: 14,
  },

  historyTime: {
    fontFamily: "Poppins_400Regular",
    color: "#E0F7FF",
    fontSize: 13,
  },

  historyActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },

  toast: {
    position: "absolute",
    bottom: 100,
    backgroundColor: "rgba(2, 14, 32, 0.90)",
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: 16,
    maxWidth: "90%",
    borderWidth: 1,
    borderColor: "#67DFFF",
    elevation: 5,
  },

  toastText: {
    fontFamily: "Poppins_500Medium",
    color: "#FFFFFF",
    fontSize: 14,
    textAlign: "center",
  },
});
