import { useState } from 'react';
import { Button, Text, TextInput, View } from 'react-native';
import { gql } from '@apollo/client';
import { useApolloClient } from '@apollo/client/react';
import { useRouter } from 'expo-router';
import { saveToken } from '../lib/auth';
import { mergeGuestCart } from '../lib/cart';
import { registerForPush } from '../lib/push';

const LOGIN = gql`
  mutation ($email: String!, $password: String!) {
    generateCustomerToken(email: $email, password: $password) { token }
  }
`;

export default function Login() {
  const client = useApolloClient();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    setError('');
    try {
      const { data } = await client.mutate<{ generateCustomerToken: { token: string } }>({
        mutation: LOGIN,
        variables: { email, password },
      });
      await saveToken(data!.generateCustomerToken.token);
      await mergeGuestCart(client);
      registerForPush(client);
      router.replace('/(tabs)');
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <TextInput placeholder="Email" autoCapitalize="none" keyboardType="email-address"
        value={email} onChangeText={setEmail} style={{ borderWidth: 1, padding: 10 }} />
      <TextInput placeholder="Password" secureTextEntry
        value={password} onChangeText={setPassword} style={{ borderWidth: 1, padding: 10 }} />
      {!!error && <Text style={{ color: 'red' }}>{error}</Text>}
      <Button title="Log in" onPress={submit} />
    </View>
  );
}
