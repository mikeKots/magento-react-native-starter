import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

export default function Order() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <View style={{ padding: 24 }}><Text>Order {id}</Text></View>;
}
