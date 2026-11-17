
import React, { useCallback, useRef, useState } from "react";
import {
  Alert,
  Text,
  View,
  StyleSheet,
  Pressable,
  ScrollView,
} from "react-native";
import { useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";

export default function StatisticsScreen() {
  const [total, setTotal] = useState(0);
  const [average, setAverage] = useState(0);
  const [days, setDays] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      async function load() {
        try {
          const saved = await AsyncStorage.getItem(
            "@DrinkWater:history"
          );

          const history: Record<string, number> = JSON.parse(
            saved || "{}"
          );

          const values = Object.values(history).map(Number);
          const sum = values.reduce((a, b) => a + b, 0);

          if (active) {
            setTotal(sum);
            setDays(values.length);
            setAverage(
              values.length
                ? Math.round(sum / values.length)
                : 0
            );
          }
        } catch {
          if (active) {
            Alert.alert(
              "Erro",
              "Não foi possível carregar as estatísticas."
            );
          }
        }
      }

      void load();

      return () => {
        active = false;
      };
    }, [])
  );

  async function deleteHistory() {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);

    try {
      // Apaga apenas os dias anteriores.
      // Preserva o consumo de hoje, metas e lembretes.
      await AsyncStorage.multiRemove([
        "@DrinkWater:history",
        "@DrinkWater:entriesHistory",
      ]);

      setTotal(0);
      setAverage(0);
      setDays(0);
    } catch {
      Alert.alert(
        "Erro",
        "Não foi possível excluir os dados. Tente novamente."
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(
      "Excluir histórico?",
      "Isso apaga todos os dias anteriores e zera estas estatísticas. O consumo de hoje, as metas e os lembretes serão mantidos. Esta ação não pode ser desfeita.",
      [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Excluir",
          style: "destructive",
          onPress: () => void deleteHistory(),
        },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      scrollEnabled={false}
    >
      <View style={styles.titleRow}>
        <Ionicons
          name="stats-chart"
          size={30}
          color="#67E8FF"
        />
        <Text style={styles.title}>Estatísticas</Text>
      </View>

      <Text style={styles.subtitle}>
        Acompanhe sua evolução diária
      </Text>

      <View style={styles.card}>
        <View style={styles.cardIcon}>
          <Ionicons
            name="water"
            size={27}
            color="#67E8FF"
          />
        </View>

        <Text style={styles.label}>
          Total consumido
        </Text>

        <Text style={styles.value}>
          {total.toLocaleString("pt-BR")} ml
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardIcon}>
          <Ionicons
            name="trending-up"
            size={27}
            color="#67E8FF"
          />
        </View>

        <Text style={styles.label}>
          Média diária
        </Text>

        <Text style={styles.value}>
          {average.toLocaleString("pt-BR")} ml
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardIcon}>
          <Ionicons
            name="calendar-outline"
            size={27}
            color="#67E8FF"
          />
        </View>

        <Text style={styles.label}>
          Dias registrados
        </Text>

        <Text style={styles.value}>
          {days}
        </Text>
      </View>

      <Pressable
        disabled={busy || days === 0}
        style={[
          styles.deleteButton,
          (busy || days === 0) && styles.disabled,
        ]}
        accessibilityRole="button"
        accessibilityLabel="Excluir dados anteriores"
        onPress={confirmDelete}
      >
        <Ionicons
          name="trash-outline"
          size={19}
          color="#FFB4B4"
        />

        <Text style={styles.deleteText}>
          {busy
            ? "Excluindo..."
            : "Excluir dados anteriores"}
        </Text>
      </Pressable>

      <Text style={styles.note}>
        As estatísticas consideram os dias anteriores.
        O consumo de hoje aparece na aba Início.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "transparent",
  },

  container: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 80,
    paddingBottom: 110,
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
    marginBottom: 22,
    textShadowColor: "rgba(0, 20, 45, 0.7)",
    textShadowOffset: {
      width: 0,
      height: 1,
    },
    textShadowRadius: 5,
  },

  card: {
    backgroundColor: "rgba(2, 14, 32, 0.40)",
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.65)",
    borderRadius: 20,
    width: "100%",
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 14,
    alignItems: "center",
  },

  cardIcon: {
    marginBottom: 5,
  },

  label: {
    fontFamily: "Poppins_500Medium",
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 5,
  },

  value: {
    fontFamily: "Poppins_700Bold",
    fontSize: 29,
    color: "#67DFFF",
    textAlign: "center",
    textShadowColor: "rgba(0, 80, 140, 0.65)",
    textShadowOffset: {
      width: 1,
      height: 2,
    },
    textShadowRadius: 3,
  },

  deleteButton: {
    backgroundColor: "rgba(127, 29, 29, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(255, 180, 180, 0.85)",
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 12,
    marginTop: 8,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },

  deleteText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 15,
  },

  disabled: {
    opacity: 0.5,
  },

 note: {
  fontFamily: "Poppins_400Regular",
  color: "#D7F6FF",
  fontSize: 13,
  textAlign: "center",
  marginTop: 18,
  paddingHorizontal: 8,
  lineHeight: 21,
  marginBottom: 80,
},
});