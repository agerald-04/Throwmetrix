import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  ActivityIndicator,
  StatusBar,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';

const { width, height } = Dimensions.get('window');
const MIN_DISPLAY_TIME_MS = 1600;
const TRACK_WIDTH = 180;
const BAR_WIDTH = 70;

const StartupScreen = ({ isReady, onFinish }) => {
  const [modalVisible, setModalVisible] = useState(true);
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const exitScaleAnim = useRef(new Animated.Value(1)).current;
  const logoPulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.4)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  // 1. Initial mount: hide static OS splash & trigger continuous telemetry animations
  useEffect(() => {
    // Hide native splash immediately so the dynamic startup screen is visible
    SplashScreen.hideAsync().catch(() => {});

    // Minimum display timer so users clearly see the branding and slogan
    const minTimer = setTimeout(() => {
      setMinTimePassed(true);
    }, MIN_DISPLAY_TIME_MS);

    // Fallback safety timer: dismiss within 6s even if network is stalled
    const fallbackTimer = setTimeout(() => {
      setMinTimePassed(true);
    }, 6000);

    // Continuous breathing animation on the logo
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(logoPulseAnim, {
          toValue: 1.03,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(logoPulseAnim, {
          toValue: 0.98,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // Ambient glow pulse
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, {
          toValue: 0.85,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowAnim, {
          toValue: 0.35,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    glowLoop.start();

    // Sleek progress bar glide
    const progressLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(progressAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    progressLoop.start();

    return () => {
      clearTimeout(minTimer);
      clearTimeout(fallbackTimer);
      pulseLoop.stop();
      glowLoop.stop();
      progressLoop.stop();
    };
  }, []);

  // 2. Smooth transition when session state is ready and min time has elapsed
  useEffect(() => {
    if (isReady && minTimePassed && !isExiting) {
      setIsExiting(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(exitScaleAnim, {
          toValue: 1.04,
          duration: 500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setModalVisible(false);
        onFinish?.();
      });
    }
  }, [isReady, minTimePassed, isExiting, fadeAnim, exitScaleAnim, onFinish]);

  // Interpolate progress bar horizontal translation
  const barTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-BAR_WIDTH / 2, TRACK_WIDTH - BAR_WIDTH / 2],
  });

  return (
    <Modal
      visible={modalVisible}
      transparent={true}
      statusBarTranslucent={true}
      animationType="none"
    >
      <Animated.View
        style={[
          styles.container,
          {
            opacity: fadeAnim,
            transform: [{ scale: exitScaleAnim }],
          },
        ]}
        pointerEvents={isExiting ? 'none' : 'auto'}
      >
        <StatusBar barStyle="light-content" backgroundColor="#080B11" translucent />

        {/* Ambient glowing radial behind logo */}
        <Animated.View
          style={[
            styles.ambientGlow,
            {
              opacity: glowAnim,
            },
          ]}
        />

        {/* Centered Brand Content */}
        <View style={styles.centerContent}>
          {/* Animated Logo Container */}
          <Animated.View
            style={[
              styles.logoWrapper,
              {
                transform: [{ scale: logoPulseAnim }],
              },
            ]}
          >
            <Image
              source={require('../assets/appLogo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </Animated.View>

          {/* Brand Title */}
          <Text style={styles.title}>Throwmetrix</Text>

          {/* Slogan Badge */}
          <View style={styles.sloganBadge}>
            <Ionicons name="trending-up-outline" size={15} color="#00F2FE" style={styles.sloganIcon} />
            <Text style={styles.sloganText}>Control your own trajectory</Text>
          </View>

          {/* Sleek Loading Indicator */}
          <View style={styles.loaderContainer}>
            {/* Animated telemetry progress track */}
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressBar,
                  {
                    transform: [{ translateX: barTranslateX }],
                  },
                ]}
              />
            </View>

            {/* Telemetry status row */}
            <View style={styles.statusRow}>
              <ActivityIndicator size="small" color="#00F2FE" style={styles.spinner} />
              <Text style={styles.statusText}>INITIALIZING TELEMETRY...</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B11',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ambientGlow: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.15)',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 114,
    height: 114,
    borderRadius: 30,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 242, 254, 0.4)',
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
  },
  logo: {
    width: 86,
    height: 86,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.6,
    textAlign: 'center',
    marginTop: 22,
  },
  sloganBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 12,
    marginBottom: 36,
  },
  sloganIcon: {
    marginRight: 7,
  },
  sloganText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#00F2FE',
    letterSpacing: 0.35,
  },
  loaderContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  progressTrack: {
    width: TRACK_WIDTH,
    height: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: 0.5,
    borderColor: 'rgba(56, 189, 248, 0.15)',
    marginBottom: 16,
  },
  progressBar: {
    width: BAR_WIDTH,
    height: '100%',
    backgroundColor: '#00F2FE',
    borderRadius: 2,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    marginRight: 8,
    transform: [{ scale: 0.85 }],
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38BDF8',
    letterSpacing: 1.4,
  },
});

export default StartupScreen;
