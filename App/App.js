import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import AuthNavigator from './navigation/AuthNavigator';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';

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
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#080B11' }} edges={['right', 'left']}>
        <NavigationContainer theme={customDarkTheme}>
          <AuthNavigator />
        </NavigationContainer>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
