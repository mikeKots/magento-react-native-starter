import { Stack } from 'expo-router';
import { ApolloProvider } from '@apollo/client/react';
import { client } from '../lib/apollo';
import { useNotificationRouting } from '../lib/push';

export default function RootLayout() {
  useNotificationRouting();

  return (
    <ApolloProvider client={client}>
      <Stack />
    </ApolloProvider>
  );
}
