import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { SetContextLink } from '@apollo/client/link/context';
import { getToken } from './auth';

export const API_URL = process.env.EXPO_PUBLIC_API_URL!;

// shortcut: local .test host unreachable from device, drop in prod
export const fixImg = (u: string) => u.replace(/^https?:\/\/[^/]+/, new URL(API_URL).origin);

const authLink = new SetContextLink(async ({ headers }) => {
  const token = await getToken();
  return { headers: { ...headers, ...(token && { Authorization: `Bearer ${token}` }) } };
});

export const client = new ApolloClient({
  link: authLink.concat(new HttpLink({ uri: API_URL })),
  cache: new InMemoryCache(),
});
