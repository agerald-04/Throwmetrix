import { NavigationContainer } from '@react-navigation/native';
import AuthNavigator from './navigation/AuthNavigator'; // Adjust path if needed
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }} edges={['right', 'left']}>
        <NavigationContainer>
          <AuthNavigator />
        </NavigationContainer>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}