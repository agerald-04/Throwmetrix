import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebaseConfig';
import LoginScreen from '../screens/Auth/LoginScreen';
import SignupScreen from '../screens/Auth/SignupScreen';
import TabNavigator from './TabNavigator'; // Import the new TabNavigator
import AnalyzeThrowScreen from '../screens/AnalyzeThrowScreen';

const AuthStack = createStackNavigator();

export default function AuthNavigator() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#080B11' }}>
        <ActivityIndicator size="large" color="#00F2FE" />
      </View>
    );
  }

  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false, gestureEnabled: false }}>
      {user ? (
        <>
          <AuthStack.Screen name="Dashboard" component={TabNavigator} />
          <AuthStack.Screen 
            name="AnalyzeThrow" 
            component={AnalyzeThrowScreen} 
            options={{ presentation: 'modal' }}
          />
        </>
      ) : (
        <>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Signup" component={SignupScreen} />
        </>
      )}
    </AuthStack.Navigator>
  );
}
