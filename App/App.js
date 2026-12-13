import React, { useState, useEffect } from 'react';
import { View, StatusBar, StyleSheet } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './config/firebaseConfig';
import AuthNavigator from './navigation/AuthNavigator';
import StartupScreen from './screens/StartupScreen';

// Ensure native splash doesn't block custom StartupScreen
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
  const [sessionReady, setSessionReady] = useState(false);
  const [showStartup, setShowStartup] = useState(true);

  useEffect(() => {
    // Hide the native splash screen immediately so our StartupScreen is displayed right away
    SplashScreen.hideAsync().catch(() => {});

    // Listen for auth/session ready in the background
    const unsubscribe = onAuthStateChanged(auth, () => {
      setSessionReady(true);
    });
    return unsubscribe;
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" translucent />
      <View style={styles.root}>
        {/* Main application navigation mounts and loads in background */}
        <SafeAreaView style={styles.safeArea} edges={['right', 'left']}>
          <NavigationContainer theme={customDarkTheme}>
            <AuthNavigator />
          </NavigationContainer>
        </SafeAreaView>

        {/* Start-up loading screen displays first and transitions smoothly */}
        {showStartup && (
          <StartupScreen
            isReady={sessionReady}
            onFinish={() => setShowStartup(false)}
          />
        )}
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
