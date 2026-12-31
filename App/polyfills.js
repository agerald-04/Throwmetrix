import * as ReactNative from 'react-native';

// Silence known advisory warnings from expo-notifications when running in Expo Go
if (typeof console !== 'undefined' && console.warn) {
  const originalWarn = console.warn;
  console.warn = (...args) => {
    const combined = args
      .map((arg) => (typeof arg === 'string' ? arg : (arg?.message || '')))
      .join(' ');
    if (
      combined.includes('expo-notifications') &&
      (combined.includes('not fully supported in Expo Go') ||
       combined.includes('Android Push notifications'))
    ) {
      return;
    }
    originalWarn.apply(console, args);
  };
}

try {
  if (ReactNative.LogBox?.ignoreLogs) {
    ReactNative.LogBox.ignoreLogs([
      '`expo-notifications` functionality is not fully supported in Expo Go:',
      'expo-notifications: Android Push notifications',
      /expo-notifications.*not fully supported in Expo Go/,
      /Android Push notifications.*removed from Expo Go/,
    ]);
  }
} catch {
  // Best-effort
}

// In React Native 0.88+ (Expo SDK 58), InteractionManager was removed from core.
// This polyfill prevents Invariant Violation crashes in libraries that still reference InteractionManager.
try {
  let hasInteractionManager = false;
  try {
    hasInteractionManager = Boolean(ReactNative.InteractionManager);
  } catch {
    hasInteractionManager = false;
  }

  if (!hasInteractionManager) {
    const InteractionManagerPolyfill = {
      runAfterInteractions(task) {
        let handle;
        const promise = new Promise((resolve) => {
          handle = setTimeout(() => {
            resolve(task ? task() : undefined);
          }, 0);
        });
        return {
          then: promise.then.bind(promise),
          done: (...args) => {
            if (promise.done) {
              promise.done(...args);
            }
          },
          cancel: () => clearTimeout(handle),
        };
      },
      createInteractionHandle() {
        return 1;
      },
      clearInteractionHandle() {},
      setDeadline() {},
      addListener() {
        return { remove: () => {} };
      },
    };

    Object.defineProperty(ReactNative, 'InteractionManager', {
      configurable: true,
      enumerable: true,
      get() {
        return InteractionManagerPolyfill;
      },
      set(val) {
        Object.defineProperty(ReactNative, 'InteractionManager', {
          value: val,
          configurable: true,
          enumerable: true,
          writable: true,
        });
      },
    });
  }
} catch {
  // Best-effort polyfill
}
