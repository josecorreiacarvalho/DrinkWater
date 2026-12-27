import React from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

type CustomAlertProps = {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmText?: string;
  destructive?: boolean;
};

export default function CustomAlert({
  visible,
  title,
  message,
  onClose,
  onConfirm,
  confirmText = "Confirmar",
  destructive = false,
}: CustomAlertProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.alertBox}>
          <Ionicons
            name={
              destructive
                ? "trash-outline"
                : "information-circle-outline"
            }
            size={34}
            color={destructive ? "#FFB4B4" : "#67DFFF"}
          />

          <Text style={styles.title}>{title}</Text>

          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonRow}>
            {onConfirm && (
              <Pressable
                style={[styles.button, styles.cancelButton]}
                onPress={onClose}
              >
                <Text style={styles.cancelText}>
                  Cancelar
                </Text>
              </Pressable>
            )}

            <Pressable
              style={[
                styles.button,
                destructive && styles.destructiveButton,
              ]}
              onPress={onConfirm ?? onClose}
            >
              <Text style={styles.buttonText}>
                {onConfirm ? confirmText : "OK"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 12, 24, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  alertBox: {
    backgroundColor: "rgba(5, 48, 68, 0.95)",
    width: "100%",
    maxWidth: 380,
    padding: 22,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(103, 223, 255, 0.75)",
    alignItems: "center",
  },

  title: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 20,
    color: "#B8F3FF",
    marginTop: 10,
    marginBottom: 10,
    textAlign: "center",
  },

  message: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    lineHeight: 22,
    color: "#E0F7FF",
    textAlign: "center",
    marginBottom: 22,
  },

  buttonRow: {
    flexDirection: "row",
    width: "100%",
    justifyContent: "center",
    gap: 10,
  },

  button: {
    flex: 1,
    minHeight: 46,
    backgroundColor: "#087FA5",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#67DFFF",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },

  buttonText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#FFFFFF",
    fontSize: 14,
    textAlign: "center",
  },

  cancelButton: {
    backgroundColor: "rgba(0, 105, 168, 0.25)",
    borderColor: "#67DFFF",
  },

  cancelText: {
    fontFamily: "Poppins_600SemiBold",
    color: "#B8F3FF",
    fontSize: 14,
    textAlign: "center",
  },

  destructiveButton: {
    backgroundColor: "rgba(185, 28, 28, 0.75)",
    borderColor: "#FFB4B4",
  },
});