import React, { useState, useEffect, useCallback } from 'react';
import { View, StatusBar, StyleSheet, LogBox } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './config/firebaseConfig';
import AuthNavigator from './navigation/AuthNavigator';

// Ignore known expo-notifications advisory messages in Expo Go
LogBox.ignoreLogs([
  '`expo-notifications` functionality is not fully supported in Expo Go:',
  'expo-notifications: Android Push notifications',
  /expo-notifications.*not fully supported in Expo Go/,
  /Android Push notifications.*removed from Expo Go/,
]);

// Keep the native splash screen visible while loading initial resources/session
SplashScreen.preventAutoHideAsync().catch(() => {});

const customDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#080B11',
    card: '#0F172A',
    text: '#F8FAFC',
    border: 'rgba(56, 189, 248, 0.2)',
    primary: '#00F2FE',
  },
};

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);

  useEffect(() => {
    // Listen for auth/session ready in the background
    const unsubscribe = onAuthStateChanged(auth, () => {
      setAppIsReady(true);
    });
    return unsubscribe;
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady) {
      // Hide the native splash screen once the root view layout has completed
      await SplashScreen.hideAsync().catch(() => {});
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" translucent />
      <View style={styles.root} onLayout={onLayoutRootView}>
        <SafeAreaView style={styles.safeArea} edges={['right', 'left']}>
          <NavigationContainer theme={customDarkTheme}>
            <AuthNavigator />
          </NavigationContainer>
        </SafeAreaView>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#080B11',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#080B11',
  },
});
