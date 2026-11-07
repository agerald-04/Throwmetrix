import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Dimensions, Alert } from 'react-native';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../config/firebaseConfig'; // Import the auth instance directly

const { width, height } = Dimensions.get('window');

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async () => {
    setError(''); // Clear previous errors
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      console.error(err);
      setError(err.message);
      Alert.alert('Login Failed', err.message);
    }
  };

  return (
    <View style={styles.container}>
      {/* Background Image (Optional, can be added later) */}
      {/* You could add a Jupiter cloud image here for a more immersive experience */}
      {/* <Image
        source={require('../../assets/jupiter-clouds.jpg')}
        style={styles.backgroundImage}
      /> */}
      <View style={styles.overlay}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
        />
        <Text style={styles.title}>Welcome to Jupithrows</Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#6B4226" // Darker brown for placeholder
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#6B4226" // Darker brown for placeholder
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.loginButton} onPress={handleLogin}>
          <Text style={styles.buttonText}>Login</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
          <Text style={styles.signupText}>Don't have an account? <Text style={styles.signupLink}>Sign Up</Text></Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5DEB3', // Warm, light tan/cream - Jupiter's atmosphere
    justifyContent: 'center',
    alignItems: 'center',
  },
  backgroundImage: {
    position: 'absolute',
    width: width,
    height: height,
    resizeMode: 'cover',
    opacity: 0.8, // Slightly less opaque if image is used
  },
  overlay: {
    // backgroundColor: 'rgba(255,255,255,0.7)', // Slightly transparent white overlay for form
    backgroundColor: 'transparent', // Make overlay transparent for a more integrated look
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
  },
  logo: {
    width: 180,
    height: 180,
    resizeMode: 'contain',
    marginBottom: 30,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#36251E', // Dark brown for readability
    marginBottom: 40,
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
    fontSize: 16,
    textAlign: 'center',
  },
  input: {
    width: 320,
    height: 55,
    backgroundColor: 'rgba(255,255,255,0.85)', // Semi-transparent white
    borderRadius: 28,
    paddingHorizontal: 20,
    fontSize: 17,
    color: '#36251E', // Dark brown text
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#D2691E', // Rich brown-orange border
  },
  loginButton: {
    width: 320,
    height: 55,
    backgroundColor: '#D2691E', // Rich brown-orange button
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 25,
  },
  buttonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF', // White text on button
  },
  signupText: {
    color: '#36251E', // Dark brown text
    fontSize: 16,
  },
  signupLink: {
    color: '#FFA500', // Brighter orange for link
    fontWeight: 'bold',
  },
});

export default LoginScreen;
