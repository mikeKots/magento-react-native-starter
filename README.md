# magento-react-native-starter

Expo (React Native) app on top of Magento 2 GraphQL, plus a Magento module that sends order status push notifications.

```
app/      Expo app: TypeScript, expo-router, Apollo Client 4
magento/  Mike_MobilePush module (app/code/Mike/MobilePush)
```

## What's inside

**Mobile app**
- Login with `generateCustomerToken`. The customer token is stored in `expo-secure-store` (iOS Keychain; on Android it is encrypted with a key from the Android Keystore), not in AsyncStorage.
- An Apollo auth link adds `Authorization: Bearer <token>` to every request.
- Catalog: `products` query in a FlatList, and "Add to cart" with `addProductsToCart`.
- Guest cart: `createGuestCart`, with the id kept in AsyncStorage. After login, `mergeCarts` moves it into `customerCart`.
- Logout: `revokeCustomerToken`, then the token is cleared and the Apollo cache reset.
- Push: gets an Expo push token, calls `registerDeviceToken`, and opens `/order/:id` when a notification is tapped.

**Magento module `Mike_MobilePush`**
- `mobile_device_token` table stores device push tokens. It has a foreign key to `customer_entity` with `ON DELETE CASCADE`, and `token` is unique.
- GraphQL `registerDeviceToken(token, platform)` and `unregisterDeviceToken(token)` work for customers only and validate their input. Register is an upsert by token.
- An observer on `sales_order_save_after` publishes to the `mike.push.order_status` queue when the order status changes. Order save never depends on the push provider.
- The consumer loads the customer's tokens and POSTs them to the Expo Push API, which delivers through FCM/APNs. Tokens that come back as `DeviceNotRegistered` are deleted.
- The queue runs on MySQL (`connection="db"`), so RabbitMQ is not required. The module logs to `var/log/mobile_push.log`.

## Run

Backend (Warden):
```bash
cp -R magento/app/code/Mike <magento-root>/app/code/
bin/magento module:enable Mike_MobilePush && bin/magento setup:upgrade
bin/magento queue:consumers:start mike.push.order_status.consumer
```

A device can't reach the `.test` domain, so expose the store through a tunnel:
```bash
cloudflared tunnel --url https://localhost:443 --http-host-header app.<project>.test --no-tls-verify
```

App:
```bash
cd app
cp .env.example .env   # EXPO_PUBLIC_API_URL=https://<tunnel>.trycloudflare.com/graphql
npm install
npx eas init           # adds the projectId that push tokens need
npx expo start
```

Test customer (sample data): `roni_cost@example.com` / `roni_cost3@example.com`.

Check the push flow: call `registerDeviceToken` from Altair, change the order status in the admin, run the consumer, then read `var/log/mobile_push.log`.

## Not done / trade-offs
- Push delivery was checked only against the Expo API. A real device needs a dev build plus FCM/APNs credentials. In production, use FCM HTTP v1 with a service account.
- The observer should use `sales_order_save_commit_after` with AMQP, so a message is never sent for a rolled-back save.
- The consumer sends at most 100 messages per Expo request and does not chunk. Push receipts are not polled, and only `DeviceNotRegistered` is handled.
- Configurable products need options before they can go in the cart. The app only shows Magento's error.
- Product image URLs are rewritten to the tunnel host, which is a local-dev shortcut.
- There is no checkout, and the order screen is a stub.
- The customer token expires after 1 hour (Magento default) and there is no refresh. The app does not catch the expired-token error to send the user back to login.
- If the stored guest cart expires or is already ordered, the app does not create a new one automatically.
- A quick tunnel gets a new URL on every restart, so `.env` must be updated each time.
- No automated tests. Verification was done manually with curl/Altair, `tsc` and `expo export`.
