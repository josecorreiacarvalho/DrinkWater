import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import {
  AppState,
  Modal,
  TextInput,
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
  const [quantity, setQuantity] = useState(250);
  const [showQuantity, setShowQuantity] = useState(false);
  const [customQuantity, setCustomQuantity] = useState("");
  const [quantityError, setQuantityError] = useState("");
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
        const savedQuantity = Number(
          await AsyncStorage.getItem("@DrinkWater:quantity"),
        );
        if (Number.isSafeInteger(savedQuantity) && savedQuantity > 0) {
          setQuantity(savedQuantity);
        }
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

    const deletedEntry = waterEntries.find((entry) => entry.id === id);
    if (!deletedEntry) return;
    const updatedWater = Math.max(waterRef.current - deletedEntry.amount, 0);

    try {
      await AsyncStorage.multiSet([
        ["@DrinkWater:todayEntries", JSON.stringify(updatedEntries)],
        ["@DrinkWater:water", String(updatedWater)],
      ]);

      setWaterEntries(updatedEntries);
      waterRef.current = updatedWater;
      setWater(updatedWater);

      showCustomToast(`🗑️ Registro de ${deletedEntry.amount} ml excluído!`);
    } catch (error) {
      console.log("Erro ao excluir registro:", error);
      showCustomToast("Não foi possível excluir o registro.");
    }
  };

  const selectQuantity = (value: number) => {
    setQuantity(value);
    AsyncStorage.setItem("@DrinkWater:quantity", String(value)).catch(() => {
      showCustomToast("Não foi possível salvar a quantidade.");
    });
  };

  const handleWater = () => {
    if (!loaded) return;

    if (currentDate.current !== getToday()) {
      checkNewDay();
      return;
    }

    const newWater = waterRef.current + quantity;
    waterRef.current = newWater;
    setWater(newWater);

    const now = new Date();

    const newEntry: WaterEntry = {
      id: `${now.getTime()}-${Math.random()}`,
      amount: quantity,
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
      showCustomToast(`💧 Você bebeu ${quantity} ml de água`);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.pageContent}>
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

        <View style={styles.quantityCard}>
          <Text style={styles.quantityTitle}>Quantidade de água</Text>
          <View style={styles.quantityGrid}>
            {[150, 200, 250, 300, 500].map((value) => (
              <Pressable
                key={value}
                disabled={!loaded}
                accessibilityRole="button"
                accessibilityState={{ selected: quantity === value }}
                onPress={() => selectQuantity(value)}
                style={[
                  styles.quantityOption,
                  quantity === value && styles.quantitySelected,
                ]}
              >
                <Text style={styles.quantityText}>{value} ml</Text>
              </Pressable>
            ))}
            <Pressable
              disabled={!loaded}
              onPress={() => {
                setCustomQuantity(String(quantity));
                setQuantityError("");
                setShowQuantity(true);
              }}
              style={[
                styles.quantityOption,
                ![150, 200, 250, 300, 500].includes(quantity) &&
                  styles.quantitySelected,
              ]}
            >
              <Text style={styles.quantityText}>
                {![150, 200, 250, 300, 500].includes(quantity)
                  ? `${quantity} ml`
                  : "Outra"}
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          style={styles.button}
          onPress={handleWater}
          disabled={!loaded}
        >
          <Ionicons name="water-outline" size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>Beber Água · {quantity} ml</Text>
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
            <Text style={styles.historyEmpty}>
              Nenhum copo registrado hoje.
            </Text>
          ) : (
            <ScrollView
  style={styles.historyList}
  contentContainerStyle={{ paddingBottom: 12 }}
  showsVerticalScrollIndicator={false}
  nestedScrollEnabled
>
              {waterEntries.map((entry) => (
                <View key={entry.id} style={styles.historyItem}>
                  <Text style={styles.historyAmount}>💧 {entry.amount} ml</Text>

                  <View style={styles.historyActions}>
                    <Text style={styles.historyTime}>{entry.time}</Text>

                    <Pressable
                      onPress={() => handleDeleteEntry(entry.id)}
                      hitSlop={10}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color="#FFB4B4"
                      />
                    </Pressable>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </View>
      </View>

      <CustomAlert
        visible={showResetAlert}
        title="Zerar água?"
        message="Deseja apagar o consumo registrado hoje?"
        onClose={() => setShowResetAlert(false)}
        onConfirm={handleResetWater}
        confirmText="Zerar"
        destructive
      />

      <Modal
        visible={showQuantity}
        transparent
        animationType="fade"
        onRequestClose={() => setShowQuantity(false)}
      >
        <View style={styles.quantityOverlay}>
          <View style={styles.quantityDialog}>
            <Text style={styles.quantityTitle}>Quantidade personalizada</Text>
            <TextInput
              style={styles.quantityInput}
              value={customQuantity}
              onChangeText={(value) => {
                setCustomQuantity(value);
                setQuantityError("");
              }}
              keyboardType="number-pad"
              maxLength={5}
              placeholder="Quantidade em ml"
              placeholderTextColor="#B8F3FF"
              accessibilityLabel="Quantidade em ml"
            />
            {!!quantityError && (
              <Text style={styles.quantityError}>{quantityError}</Text>
            )}
            <View style={styles.dialogButtons}>
              <Pressable
                style={styles.dialogButton}
                onPress={() => setShowQuantity(false)}
              >
                <Text style={styles.quantityText}>Cancelar</Text>
              </Pressable>
              <Pressable
                style={[styles.dialogButton, styles.quantitySelected]}
                onPress={() => {
                  const value = Number(customQuantity);
                  if (
                    !/^\d+$/.test(customQuantity) ||
                    !Number.isSafeInteger(value) ||
                    value <= 0
                  ) {
                    setQuantityError("Informe uma quantidade válida em ml.");
                    return;
                  }
                  selectQuantity(value);
                  setShowQuantity(false);
                }}
              >
                <Text style={styles.quantityText}>Salvar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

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
    paddingBottom: 0,
  },

  pageContent: {
    width: "100%",
    flex: 1,
    justifyContent: "flex-start",
    alignItems: "center",
    paddingTop: 24,
    paddingBottom: 84,
  },

  quantityCard: {
    width: "100%",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    backgroundColor: "rgba(2, 14, 32, 0.40)",
    padding: 10,
  },
  quantityTitle: {
    fontFamily: "Poppins_600SemiBold",
    color: "#E0F7FF",
    fontSize: 14,
    textAlign: "center",
    marginBottom: 8,
  },
  quantityGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 6,
  },
  quantityOption: {
    width: "32%",
    minHeight: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.45)",
    backgroundColor: "rgba(2, 14, 32, 0.40)",
    alignItems: "center",
    justifyContent: "center",
  },
  quantitySelected: { backgroundColor: "#087FA5", borderColor: "#67DFFF" },
  quantityText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 13,
    textAlign: "center",
  },
  quantityOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "rgba(0, 12, 24, 0.45)",
  },
  quantityDialog: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#67DFFF",
    backgroundColor: "rgba(5, 48, 68, 0.95)",
    padding: 22,
  },
  quantityInput: {
    borderWidth: 1,
    borderColor: "#67DFFF",
    borderRadius: 12,
    padding: 12,
    color: "#FFFFFF",
    fontFamily: "Poppins_400Regular",
    fontSize: 18,
    textAlign: "center",
    marginVertical: 10,
  },
  quantityError: {
    color: "#FFB4B4",
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    marginBottom: 8,
  },
  dialogButtons: { flexDirection: "row", gap: 10 },
  dialogButton: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderColor: "#67DFFF",
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 34,
    color: "#B8F3FF",
    marginBottom: 15,
    marginTop: 0,
    transform: [{ translateY: 20 }],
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
    marginTop: 12,
    transform: [{ translateY: 10 }],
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
    marginTop: 12,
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
    marginTop: 12,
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
    marginTop: 16,
    paddingBottom: 8,
    flexShrink: 1,
    minHeight: 0,
    overflow: "hidden",
  },

  historyTitle: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 17,
    marginBottom: 4,
    textAlign: "center",
  },

  historyEmpty: {
    fontFamily: "Poppins_400Regular",
    color: "#E2F8FF",
    fontSize: 13,
    textAlign: "center",
  },

  historyList: {
    flexGrow: 0,
    flexShrink: 1,
    minHeight: 0,
    maxHeight: 220,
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
