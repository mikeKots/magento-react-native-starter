import { useEffect } from 'react';
import { Platform } from 'react-native';
import { gql } from '@apollo/client';
import type { ApolloClient } from '@apollo/client';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';

export async function registerForPush(client: ApolloClient) {
  if (!Device.isDevice) return;
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) return console.log('push: no EAS projectId in app config');
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await client.mutate({
      mutation: gql`mutation ($token: String!, $platform: String!) {
        registerDeviceToken(token: $token, platform: $platform)
      }`,
      variables: { token, platform: Platform.OS },
    });
  } catch (e) {
    console.warn('push registration failed', e);
  }
}

// tap on a notification -> /order/:id
export function useNotificationRouting() {
  const router = useRouter();
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const orderId = r.notification.request.content.data?.orderId;
      if (orderId) router.push(`/order/${orderId}`);
    });
    return () => sub.remove();
  }, [router]);
}
