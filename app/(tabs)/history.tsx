
import React, { useCallback, useRef, useState } from "react";
import {
  Text,
  View,
  StyleSheet,
  FlatList,
  Pressable,
} from "react-native";
import { useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import CustomAlert from "../../components/CustomAlert";

type WaterEntry = {
  id: string;
  amount: number;
  time: string;
};

type HistoryItem = {
  date: string;
  water: number;
  entries: WaterEntry[];
};

const HISTORY = "@DrinkWater:history";
const ENTRIES = "@DrinkWater:entriesHistory";

const formatDate = (date: string) =>
  date.split("-").reverse().join("/");

export default function HistoryScreen() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [alerta, setAlerta] = useState<{
  title: string;
  message: string;
  confirmText?: string;
  destructive?: boolean;
  onConfirm?: () => void;
} | null>(null);

  const loadHistory = useCallback(async () => {
    const values = await AsyncStorage.multiGet([HISTORY, ENTRIES]);

    const totals: Record<string, number> = JSON.parse(
      values[0][1] || "{}"
    );

    const entries: Record<string, WaterEntry[]> = JSON.parse(
      values[1][1] || "{}"
    );

    return Object.entries(totals)
      .map(([date, water]) => ({
        date,
        water: Number(water),
        entries: Array.isArray(entries[date])
          ? entries[date]
          : [],
      }))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      loadHistory()
        .then((items) => {
          if (active) setHistory(items);
        })
        .catch(() => {
          if (active) {
            setAlerta({
  title: "Erro",
  message: "Não foi possível carregar o histórico.",
});
          }
        });

      return () => {
        active = false;
      };
    }, [loadHistory])
  );

  async function deleteDay(date: string) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);

    try {
      const values = await AsyncStorage.multiGet([
        HISTORY,
        ENTRIES,
      ]);

      const totals: Record<string, number> = JSON.parse(
        values[0][1] || "{}"
      );

      const entries: Record<string, WaterEntry[]> = JSON.parse(
        values[1][1] || "{}"
      );

      delete totals[date];
      delete entries[date];

      await AsyncStorage.multiSet([
        [HISTORY, JSON.stringify(totals)],
        [ENTRIES, JSON.stringify(entries)],
      ]);

      setHistory((previous) =>
        previous.filter((item) => item.date !== date)
      );

      setExpandedDate((previous) =>
        previous === date ? null : previous
      );
    } catch {
  setAlerta({
  title: "Erro",
  message: "Não foi possível excluir o dia. Tente novamente.",
});
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function confirmDelete(item: HistoryItem) {
  setAlerta({
    title: "Excluir este dia?",
    message: `Apagar o consumo de ${formatDate(item.date)} e seus horários? As estatísticas serão recalculadas. Esta ação não pode ser desfeita.`,
    confirmText: "Excluir",
    destructive: true,
    onConfirm: () => {
      setAlerta(null);
      void deleteDay(item.date);
    },
  });
}

  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Ionicons
          name="water"
          size={30}
          color="#67E8FF"
        />
        <Text style={styles.title}>Histórico</Text>
      </View>

      <Text style={styles.subtitle}>
        Seu consumo de água ao longo dos dias
      </Text>

      <FlatList
        data={history}
        keyExtractor={(item) => item.date}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons
              name="water-outline"
              size={32}
              color="#67DFFF"
            />
            <Text style={styles.emptyTitle}>
              Nenhum registro ainda
            </Text>
            <Text style={styles.emptyText}>
              Seus consumos anteriores aparecerão aqui.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const expanded = expandedDate === item.date;

          return (
            <View style={styles.card}>
              <View style={styles.headerRow}>
                <Pressable
                  style={styles.cardHeader}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver detalhes de ${formatDate(item.date)}`}
                  accessibilityState={{ expanded }}
                  onPress={() =>
                    setExpandedDate((previous) =>
                      previous === item.date
                        ? null
                        : item.date
                    )
                  }
                >
                  <View style={styles.dateRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={17}
                      color="#67DFFF"
                    />
                    <Text style={styles.date}>
                      {formatDate(item.date)}
                    </Text>
                  </View>

                  <View style={styles.headerRight}>
                    <Text style={styles.amount}>
                      {item.water} ml
                    </Text>
                    <Ionicons
                      name={expanded ? "chevron-up" : "chevron-down"}
                      size={19}
                      color="#67DFFF"
                    />
                  </View>
                </Pressable>

                <Pressable
                  disabled={busy}
                  onPress={() => confirmDelete(item)}
                  style={styles.deleteButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Excluir dia ${formatDate(item.date)}`}
                >
                  <Ionicons
                    name="trash-outline"
                    size={21}
                    color="#FFB4B4"
                  />
                </Pressable>
              </View>

              {expanded && (
                <View style={styles.details}>
                  {item.entries.length === 0 ? (
                    <Text style={styles.emptyDetails}>
                      Horários não disponíveis para este dia.
                    </Text>
                  ) : (
                    item.entries.map((entry) => (
                      <View
                        key={entry.id}
                        style={styles.entryRow}
                      >
                        <Text style={styles.entryAmount}>
                          💧 {entry.amount} ml
                        </Text>

                        <View style={styles.timeRow}>
                          <Ionicons
                            name="time-outline"
                            size={15}
                            color="#B8F3FF"
                          />
                          <Text style={styles.entryTime}>
                            {entry.time}
                          </Text>
                        </View>
                      </View>
                    ))
                  )}
                </View>
              )}
            </View>
          );
        }}
      />
      <CustomAlert
  visible={alerta !== null}
  title={alerta?.title ?? ""}
  message={alerta?.message ?? ""}
  confirmText={alerta?.confirmText}
  destructive={alerta?.destructive}
  onConfirm={alerta?.onConfirm}
  onClose={() => setAlerta(null)}
/>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
    paddingHorizontal: 12,
    paddingTop: 90,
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
    marginBottom: 20,
    textShadowColor: "rgba(0, 20, 45, 0.7)",
    textShadowOffset: {
      width: 0,
      height: 1,
    },
    textShadowRadius: 5,
  },

  list: {
    width: "100%",
    flex: 1,
  },

  listContent: {
    paddingTop: 8,
    paddingBottom: 110,
    flexGrow: 1,
  },

  emptyCard: {
    backgroundColor: "rgba(2, 14, 32, 0.55)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    borderRadius: 20,
    paddingVertical: 26,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 8,
  },

  emptyTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: "#FFFFFF",
    textAlign: "center",
  },

  emptyText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 15,
    color: "#E0F7FF",
    textAlign: "center",
  },

  card: {
    backgroundColor: "rgba(2, 14, 32, 0.25)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    marginBottom: 12,
    overflow: "hidden",
  },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  cardHeader: {
    flex: 1,
    paddingVertical: 16,
    paddingLeft: 12,
    paddingRight: 4,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 5,
  },

  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    flexShrink: 1,
  },

  date: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 15,
    flexShrink: 1,
  },

  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  amount: {
    fontFamily: "Poppins_700Bold",
    color: "#67DFFF",
    fontSize: 16,
  },

  deleteButton: {
    width: 40,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },

  details: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(103, 223, 255, 0.35)",
  },

  entryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(103, 223, 255, 0.25)",
  },

  entryAmount: {
    fontFamily: "Poppins_500Medium",
    color: "#FFFFFF",
    fontSize: 15,
  },

  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  entryTime: {
    fontFamily: "Poppins_500Medium",
    color: "#D7F6FF",
    fontSize: 14,
  },

  emptyDetails: {
    fontFamily: "Poppins_400Regular",
    color: "#D7F6FF",
    fontSize: 14,
    textAlign: "center",
    paddingTop: 15,
  },
});
