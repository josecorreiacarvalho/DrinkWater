import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const CHAVE_META = "@DrinkWater:goal";

interface GoalContextData {
  goal: number;
  setGoal: (value: number) => Promise<void>;
}

const GoalContext = createContext<GoalContextData | undefined>(undefined);

export function GoalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [goal, atualizarGoal] = useState(2000);
  const alterada = useRef(false);

  useEffect(() => {
    let ativo = true;

    async function carregarMeta() {
      try {
        const salva = await AsyncStorage.getItem(CHAVE_META);
        const valor = Number(salva);

        if (
          ativo &&
          !alterada.current &&
          salva !== null &&
          Number.isInteger(valor) &&
          valor > 0
        ) {
          atualizarGoal(valor);
        }
      } catch (erro) {
        console.warn("Erro ao carregar meta:", erro);
      }
    }

    void carregarMeta();

    return () => {
      ativo = false;
    };
  }, []);

  async function setGoal(value: number) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new Error("Digite uma meta válida.");
    }

    alterada.current = true;
    await AsyncStorage.setItem(CHAVE_META, String(value));
    atualizarGoal(value);
  }

  return (
    <GoalContext.Provider value={{ goal, setGoal }}>
      {children}
    </GoalContext.Provider>
  );
}

export function useGoal() {
  const context = useContext(GoalContext);

  if (!context) {
    throw new Error("useGoal deve ser usado dentro de GoalProvider");
  }

  return context;
}