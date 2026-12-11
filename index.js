import { installProductionConsoleGuard } from './src/utils/logger';
installProductionConsoleGuard();

if (
  typeof __DEV__ !== 'undefined' &&
  !__DEV__ &&
  typeof globalThis !== 'undefined' &&
  typeof globalThis.window !== 'undefined' &&
  globalThis.window.__REACT_DEVTOOLS_GLOBAL_HOOK__
) {
  try {
    const hook = globalThis.window.__REACT_DEVTOOLS_GLOBAL_HOOK__;
    hook.inject = () => {};
    hook.onCommitFiberRoot = () => {};
    hook.onCommitFiberUnmount = () => {};
  } catch {
    // Hook congelado por extensión externa
  }
}

import 'react-native-reanimated';
import { enableScreens } from 'react-native-screens';
import { registerRootComponent } from 'expo';

enableScreens(true);

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
