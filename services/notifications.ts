
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const CHANNEL_ID = "water-reminders";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function prepareNotifications() {
  const { status: existingStatus } =
    await Notifications.getPermissionsAsync();

  let status = existingStatus;

  if (status !== "granted") {
    const result = await Notifications.requestPermissionsAsync();
    status = result.status;
  }

  if (status !== "granted") {
    return false;
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Lembretes de água",
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: "default",
    });
  }

  return true;
}

export async function scheduleWaterReminders(
  startHour: number = 8,
  endHour: number = 20,
  intervalHours: number = 2
) {
  if (
    !Number.isInteger(startHour) ||
    !Number.isInteger(endHour) ||
    !Number.isInteger(intervalHours) ||
    startHour < 0 ||
    endHour > 23 ||
    startHour >= endHour ||
    intervalHours < 1
  ) {
    throw new Error("Horários de lembrete inválidos.");
  }

  const allowed = await prepareNotifications();

  if (!allowed) return false;

  await cancelWaterReminders();

  for (
    let hour = startHour;
    hour <= endHour;
    hour += intervalHours
  ) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💧 Hora de beber água!",
        body: "Mantenha sua hidratação em dia. Beba um copo de água!",
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute: 0,
        ...(Platform.OS === "android"
          ? { channelId: CHANNEL_ID }
          : {}),
      },
    });
  }

  return true;
}

export async function cancelWaterReminders() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function testWaterNotification() {
  const allowed = await prepareNotifications();

  if (!allowed) return false;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: "💧 Teste do DrinkWater",
      body: "Seu lembrete de água está funcionando!",
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      repeats: false,
      ...(Platform.OS === "android"
        ? { channelId: CHANNEL_ID }
        : {}),
    },
  });

  return true;
}
