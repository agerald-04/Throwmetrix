import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

// Import the screen components
import HomeStackNavigator from './HomeStackNavigator'; // Import the HomeStackNavigator
import HomeScreen from '../screens/HomeScreen'; // Adjusted path
import FoldersScreen from '../screens/FoldersScreen'; // Adjusted path
import SettingsScreen from '../screens/SettingsScreen'; // Adjusted path

const Tab = createBottomTabNavigator();

const TabNavigator = () => { // Changed component name from DashboardScreen to TabNavigator
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'HomeScreen') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Folders') {
            iconName = focused ? 'folder' : 'folder-outline';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#D87F00', // Vibrant Jupiter orange for active tab
        tabBarInactiveTintColor: '#9CA3AF', // Muted gray for inactive tab
        tabBarStyle: {
          backgroundColor: '#201140', // Darker purple for tab bar background
          borderTopWidth: 1,
          borderTopColor: 'rgba(100, 200, 255, 0.2)', // Subtle cyan border
          height: 65, // Slightly increased height for better visual
          paddingBottom: 8,
          elevation: 15,
          shadowColor: '#00FFFF',
          shadowOffset: { width: 0, height: -5 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 13,
          fontWeight: 'bold',
        },
        headerShown: false, // Hide header for the tab navigator itself
      })}
    >
      <Tab.Screen name="HomeScreen" component={HomeStackNavigator} />
      <Tab.Screen name="Folders" component={FoldersScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};

export default TabNavigator;
