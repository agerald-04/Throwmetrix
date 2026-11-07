import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

import HomeScreen from '../screens/HomeScreen';
import AnalyzeThrowScreen from '../screens/AnalyzeThrowScreen';
import ThrowDetailsScreen from '../screens/ThrowDetailsScreen';

const HomeStack = createStackNavigator();

const HomeStackNavigator = () => {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
      <HomeStack.Screen name="AnalyzeThrow" component={AnalyzeThrowScreen} />
      <HomeStack.Screen name="ThrowDetails" component={ThrowDetailsScreen} />
    </HomeStack.Navigator>
  );
};

export default HomeStackNavigator;