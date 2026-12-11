import { Alert, Button, FlatList, Image, Text, View } from 'react-native';
import { gql } from '@apollo/client';
import { useApolloClient, useQuery } from '@apollo/client/react';
import { fixImg } from '../../lib/apollo';
import { getCartId } from '../../lib/cart';

const PRODUCTS = gql`
  query {
    products(search: "", pageSize: 20) {
      items {
        sku name
        small_image { url }
        price_range { minimum_price { final_price { value currency } } }
      }
    }
  }
`;
const ADD = gql`
  mutation ($cartId: String!, $sku: String!) {
    addProductsToCart(cartId: $cartId, cartItems: [{ sku: $sku, quantity: 1 }]) {
      user_errors { code message }
    }
  }
`;

type Product = {
  sku: string; name: string;
  small_image?: { url: string } | null;
  price_range: { minimum_price: { final_price: { value: number; currency: string } } };
};

export default function Products() {
  const client = useApolloClient();
  const { data, loading, error } = useQuery<{ products: { items: Product[] } }>(PRODUCTS);

  const add = async (sku: string) => {
    try {
      const cartId = await getCartId(client);
      const { data: r } = await client.mutate<{
        addProductsToCart: { user_errors: { message: string }[] };
      }>({ mutation: ADD, variables: { cartId, sku } });
      const errs = r!.addProductsToCart.user_errors;
      Alert.alert(errs.length ? 'Error' : 'Added', errs.map((e) => e.message).join('\n') || sku);
    } catch (e) {
      Alert.alert('Error', (e as Error).message);
    }
  };

  if (error) return <Text style={{ padding: 16 }}>{error.message}</Text>;
  return (
    <FlatList
      data={data?.products.items}
      refreshing={loading}
      keyExtractor={(p) => p.sku}
      renderItem={({ item: p }) => {
        const price = p.price_range.minimum_price.final_price;
        return (
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 }}>
            {p.small_image?.url && (
              <Image source={{ uri: fixImg(p.small_image.url) }} style={{ width: 64, height: 64 }} />
            )}
            <View style={{ flex: 1 }}>
              <Text>{p.name}</Text>
              <Text>{price.value} {price.currency}</Text>
            </View>
            <Button title="Add to cart" onPress={() => add(p.sku)} />
          </View>
        );
      }}
    />
  );
}
