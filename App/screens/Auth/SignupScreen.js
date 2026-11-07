import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Image, StyleSheet, Dimensions, Alert } from 'react-native';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../config/firebaseConfig'; // Import the auth instance directly

const { width, height } = Dimensions.get('window');

const SignupScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleSignup = async () => {
    setError(''); // Clear previous errors
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      Alert.alert('Signup Failed', 'Passwords do not match.');
      return;
    }

    try {
      await createUserWithEmailAndPassword(auth, email, password);
      Alert.alert('Success', 'Account created successfully!');
    } catch (err) {
      console.error(err);
      setError(err.message);
      Alert.alert('Signup Failed', err.message);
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
        <Text style={styles.title}>Join Jupithrows</Text>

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
        <TextInput
          style={styles.input}
          placeholder="Confirm Password"
          placeholderTextColor="#6B4226" // Darker brown for placeholder
          secureTextEntry
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <TouchableOpacity style={styles.signupButton} onPress={handleSignup}>
          <Text style={styles.buttonText}>Sign Up</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginText}>Already have an account? <Text style={styles.loginLink}>Login</Text></Text>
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
    marginBottom: 30,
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
  signupButton: {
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
  loginText: {
    color: '#36251E', // Dark brown text
    fontSize: 16,
  },
  loginLink: {
    color: '#FFA500', // Brighter orange for link
    fontWeight: 'bold',
  },
});

export default SignupScreen;
