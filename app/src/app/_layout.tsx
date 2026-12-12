import { useEffect } from "react";
import { Stack, router } from "expo-router";
import * as Notifications from "expo-notifications";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useFonts, ReadexPro_400Regular, ReadexPro_600SemiBold, ReadexPro_700Bold } from "@expo-google-fonts/readex-pro";
import { PrefsProvider } from "@/lib/prefs-context";
import { C } from "@/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});

// Une notification reçue app ouverte s'affiche quand même.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function Layout() {
  const [policesPretes, erreurPolices] = useFonts({ ReadexPro_400Regular, ReadexPro_600SemiBold, ReadexPro_700Bold });

  useEffect(() => {
    if (policesPretes || erreurPolices) SplashScreen.hideAsync().catch(() => {});
  }, [policesPretes, erreurPolices]);

  // Toucher une notification ouvre l'écran "rappel", qui lit le message à voix haute.
  useEffect(() => {
    const ouvrir = (r: Notifications.NotificationResponse | null) => {
      const data = r?.notification.request.content.data as { message?: string; langue?: string } | undefined;
      if (data?.message) router.push({ pathname: "/rappel", params: { message: data.message, langue: data.langue ?? "darija" } });
    };
    ouvrir(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(ouvrir);
    return () => sub.remove();
  }, []);

  if (!policesPretes && !erreurPolices) return null;

  return (
    <PrefsProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.fond } }} />
    </PrefsProvider>
  );
}
