import { gql } from '@apollo/client';
import type { ApolloClient } from '@apollo/client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getToken } from './auth';

const KEY = 'guestCartId';

export async function getGuestCartId(client: ApolloClient) {
  let id = await AsyncStorage.getItem(KEY);
  if (!id) {
    const { data } = await client.mutate<{ createGuestCart: { cart: { id: string } } }>({
      mutation: gql`mutation { createGuestCart { cart { id } } }`,
    });
    id = data!.createGuestCart.cart.id;
    await AsyncStorage.setItem(KEY, id);
  }
  return id;
}

// call after login: merges guest cart (if any) into the customer cart
export async function mergeGuestCart(client: ApolloClient) {
  const guest = await AsyncStorage.getItem(KEY);
  if (!guest) return;
  const { data } = await client.query<{ customerCart: { id: string } }>({
    query: gql`query { customerCart { id } }`,
    fetchPolicy: 'network-only',
  });
  await client.mutate({
    mutation: gql`mutation ($s: String!, $d: String!) {
      mergeCarts(source_cart_id: $s, destination_cart_id: $d) { id }
    }`,
    variables: { s: guest, d: data!.customerCart.id },
  });
  await AsyncStorage.removeItem(KEY);
}

// customer cart if logged in, otherwise guest cart (created on first use)
export async function getCartId(client: ApolloClient) {
  if (!(await getToken())) return getGuestCartId(client);
  const { data } = await client.query<{ customerCart: { id: string } }>({
    query: gql`query { customerCart { id } }`,
    fetchPolicy: 'network-only',
  });
  return data!.customerCart.id;
}
