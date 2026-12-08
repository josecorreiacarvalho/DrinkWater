import { Tabs } from "expo-router";
import { ImageBackground, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Ionicons from "@expo/vector-icons/Ionicons";

const ACTIVE_COLOR = "#8DEBFF";
const INACTIVE_COLOR = "#9BAFC9";

function TabIcon({
  focused,
  children,
}: {
  focused: boolean;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.iconContainer}>
      <View style={[styles.iconBox, focused && styles.iconBoxActive]}>
        {children}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <ImageBackground
      source={require("../../assets/images/drinkwater-fundo.png")}
      style={styles.background}
      resizeMode="cover"
    >
      <StatusBar hidden />

      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: {
            backgroundColor: "transparent",
          },
          tabBarActiveTintColor: ACTIVE_COLOR,
          tabBarInactiveTintColor: INACTIVE_COLOR,
          tabBarLabelStyle: {
            fontFamily: "Poppins_600SemiBold",
            fontSize: 9,
            fontWeight: "600",
            marginTop: 5,
          },
          tabBarStyle: {
            position: "absolute",
            bottom: 8,
            left: 0,
            right: 0,
            marginHorizontal: 12,
            height: 64,
            backgroundColor: "rgba(2, 14, 32, 0.25)",
            borderWidth: 1,
            borderTopWidth: 1,
            borderColor: "#2588BD",
            borderRadius: 24,
            paddingTop: 2,
            paddingBottom: 4,
            elevation: 0,
          },
          tabBarIconStyle: {
            marginTop: -5,
          },
          tabBarItemStyle: {
            paddingTop: 9,
          },
        }}
      >
        <Tabs.Screen
          name="goals"
          options={{
            title: "Metas",
            tabBarIcon: ({ focused }) => (
              <TabIcon focused={focused}>
                <MaterialCommunityIcons
                  name="target"
                  size={26}
                  color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
                />
              </TabIcon>
            ),
          }}
        />

        <Tabs.Screen
          name="history"
          options={{
            title: "Histórico",
            tabBarIcon: ({ focused }) => (
              <TabIcon focused={focused}>
                <Ionicons
                  name="time-outline"
                  size={26}
                  color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
                />
              </TabIcon>
            ),
          }}
        />

        <Tabs.Screen
          name="index"
          options={{
            title: "Início",
            tabBarIcon: ({ focused }) => (
              <TabIcon focused={focused}>
                <Ionicons
                  name="water-outline"
                  size={26}
                  color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
                />
              </TabIcon>
            ),
          }}
        />

        <Tabs.Screen
          name="statistics"
          options={{
            title: "Estatísticas",
            tabBarIcon: ({ focused }) => (
              <TabIcon focused={focused}>
                <Ionicons
                  name="stats-chart-outline"
                  size={26}
                  color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
                />
              </TabIcon>
            ),
          }}
        />

        <Tabs.Screen
          name="settings"
          options={{
            title: "Ajustes",
            tabBarIcon: ({ focused }) => (
              <TabIcon focused={focused}>
                <Ionicons
                  name="settings-outline"
                  size={26}
                  color={focused ? ACTIVE_COLOR : INACTIVE_COLOR}
                />
              </TabIcon>
            ),
          }}
        />
      </Tabs>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  iconContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: 46,
    height: 36,
  },
  iconBox: {
    width: 42,
    height: 36,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBoxActive: {
    backgroundColor: "#075B91",
    borderWidth: 2,
    borderColor: "#55DFFF",
    shadowColor: "#42DFFF",
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 0,
    },
    elevation: 8,
  },
});
