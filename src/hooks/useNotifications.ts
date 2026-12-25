import { useEffect, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from '../services/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function useNotifications() {
  const [expoPushToken, setExpoPushToken] = useState<string>('');
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    // Delay notification setup — don't crash on launch
    const timer = setTimeout(() => {
      registerForPushNotifications()
        .then(token => { if (token) setExpoPushToken(token); })
        .catch(err => console.log('[Notifications] Setup error:', err));
    }, 3000);

    notificationListener.current = Notifications.addNotificationReceivedListener(
      notification => { console.log('[Notification received]', notification); }
    );

    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      response => { console.log('[Notification tapped]', response); }
    );

    return () => {
      clearTimeout(timer);
      if (notificationListener.current) notificationListener.current.remove();
      if (responseListener.current) responseListener.current.remove();
    };
  }, []);

  return { expoPushToken };
}

async function registerForPushNotifications(): Promise<string | null> {
  try {
    if (!Device.isDevice) return null;

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return null;

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'e5006de5-5f94-41ef-a444-d0dce71965d2',
    });
    const token = tokenData.data;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // The app role can read and update its own profile, but it cannot
        // insert. The signup trigger creates the row, so update it here.
        await supabase
          .from('profiles')
          .update({ push_token: token })
          .eq('id', user.id);
      }
    } catch (err) {
      console.log('[Notifications] Could not save token:', err);
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('calls', {
        name: 'Incoming Calls',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#00C853',
        sound: 'default',
      });
    }

    return token;
  } catch (err) {
    console.log('[Notifications] Register error:', err);
    return null;
  }
}

export async function sendLocalNotification(title: string, body: string) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: 'default', data: { type: 'incoming_call' } },
      trigger: null,
    });
  } catch (err) {
    console.log('[Notifications] Send error:', err);
  }
}
