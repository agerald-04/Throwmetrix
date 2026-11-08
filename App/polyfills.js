import * as ReactNative from 'react-native';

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
