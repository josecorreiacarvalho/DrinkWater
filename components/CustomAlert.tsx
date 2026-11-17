import React from "react";
import { Modal, View, Text, Pressable, StyleSheet } from "react-native";

type CustomAlertProps = {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmText?: string;
};

export default function CustomAlert({
  visible,
  title,
  message,
  onClose,
  onConfirm,
  confirmText = "Confirmar",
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
          <Text style={styles.title}>{title}</Text>

          <Text style={styles.message}>{message}</Text>

          <View style={styles.buttonRow}>
            {onConfirm && (
              <Pressable
                style={[styles.button, styles.cancelButton]}
                onPress={onClose}
              >
                <Text style={styles.buttonText}>Cancelar</Text>
              </Pressable>
            )}

            <Pressable style={styles.button} onPress={onConfirm ?? onClose}>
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
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },

  alertBox: {
    backgroundColor: "#1E293B",
    width: "100%",
    maxWidth: 340,
    padding: 24,
    borderRadius: 14,
    alignItems: "center",
  },

  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#38BDF8",
    marginBottom: 12,
    textAlign: "center",
  },

  message: {
    fontSize: 16,
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 24,
  },

  button: {
    backgroundColor: "#0284C7",
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 10,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },

  buttonRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },

  cancelButton: {
    backgroundColor: "#475569",
  },
});
