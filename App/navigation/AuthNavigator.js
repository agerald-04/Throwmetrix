import React, { useState, useEffect } from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebaseConfig';
import LoginScreen from '../screens/Auth/LoginScreen';
import SignupScreen from '../screens/Auth/SignupScreen';
import TabNavigator from './TabNavigator';
import AnalyzeThrowScreen from '../screens/AnalyzeThrowScreen';
import AthleteProfileScreen from '../screens/AthleteProfileScreen';

const AuthStack = createStackNavigator();

export default function AuthNavigator() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return unsubscribe;
  }, []);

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
          <AuthStack.Screen
            name="AthleteProfile"
            component={AthleteProfileScreen}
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
