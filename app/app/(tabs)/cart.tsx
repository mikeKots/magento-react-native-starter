import { useCallback, useState } from 'react';
import { Button, FlatList, Text, View } from 'react-native';
import { gql } from '@apollo/client';
import { useApolloClient } from '@apollo/client/react';
import { useFocusEffect, useRouter } from 'expo-router';
import { clearToken, getToken } from '../../lib/auth';
import { getCartId } from '../../lib/cart';

// cart(cart_id) works for guest and customer carts (customer one is checked against the Bearer token)
const CART = gql`
  query ($id: String!) {
    cart(cart_id: $id) {
      items { uid quantity product { name } }
      prices { grand_total { value currency } }
    }
  }
`;
const LOGOUT = gql`mutation { revokeCustomerToken { result } }`;

type Cart = {
  items: { uid: string; quantity: number; product: { name: string } }[];
  prices: { grand_total: { value: number; currency: string } };
};

export default function CartScreen() {
  const client = useApolloClient();
  const router = useRouter();
  const [cart, setCart] = useState<Cart>();
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setLoggedIn(!!(await getToken()));
      const id = await getCartId(client);
      const { data } = await client.query<{ cart: Cart }>({
        query: CART, variables: { id }, fetchPolicy: 'network-only',
      });
      setCart(data!.cart);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [client]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const logout = async () => {
    await client.mutate({ mutation: LOGOUT }).catch(() => {});
    await clearToken();
    await client.clearStore();
    setCart(undefined);
    load();
  };

  return (
    <View style={{ flex: 1 }}>
      {!!error && <Text style={{ padding: 16 }}>{error}</Text>}
      <FlatList
        data={cart?.items}
        refreshing={loading}
        onRefresh={load}
        keyExtractor={(i) => i.uid}
        renderItem={({ item }) => (
          <Text style={{ padding: 12 }}>{item.quantity} x {item.product.name}</Text>
        )}
        ListFooterComponent={
          cart && <Text style={{ padding: 12 }}>
            Total: {cart.prices.grand_total.value} {cart.prices.grand_total.currency}
          </Text>
        }
      />
      {loggedIn
        ? <Button title="Log out" onPress={logout} />
        : <Button title="Log in" onPress={() => router.push('/login')} />}
    </View>
  );
}
