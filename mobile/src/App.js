import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { LogBox, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Font from 'expo-font';
import * as NativeSplash from 'expo-splash-screen';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { LoadingScreen } from './components/organisms/LoadingScreen';
import Toast from 'react-native-toast-message';
import { store } from './redux/store';
import { hydrateUser } from './redux/UserReducer';
import { initLanguage } from './i18n';
import RootNavigator from './navigators/RootNavigator';
import variable from './styles/variable';

// @gorhom/bottom-sheet passes hook dependency arrays that Reanimated 4 ignores on native; harmless.
// Reanimated only warns in debug builds (release never shows it). LogBox hides the in-app warning;
// the console filter keeps it out of the Metro terminal too. Every other warning still shows.
const IGNORED_WARNINGS = ['[Reanimated] Dependencies should only be used on the web'];
LogBox.ignoreLogs(IGNORED_WARNINGS);
if (__DEV__) {
  const warn = console.warn;
  console.warn = (...args) => {
    const first = typeof args[0] === 'string' ? args[0] : '';
    if (IGNORED_WARNINGS.some(text => first.includes(text))) return;
    warn(...args);
  };
}

// Keep the native splash (logo on green) up until fonts and language are loaded.
NativeSplash.preventAutoHideAsync().catch(() => {});

const AppContent = () => {
  const dispatch = useDispatch();
  const [ready, setReady] = useState(false);
  const isLoading = useSelector(state => state.loading.isLoading);

  useEffect(() => {
    const load = async () => {
      await Font.loadAsync({
        'Poppins-Regular': require('./assets/fonts/Poppins-Regular.ttf'),
        'Poppins-Medium': require('./assets/fonts/Poppins-Medium.ttf'),
        'Poppins-SemiBold': require('./assets/fonts/Poppins-SemiBold.ttf'),
        'Poppins-Bold': require('./assets/fonts/Poppins-Bold.ttf'),
        'Poppins-ExtraBold': require('./assets/fonts/Poppins-ExtraBold.ttf'),
      });
      await initLanguage();
      setReady(true);
      NativeSplash.hideAsync().catch(() => {});
      dispatch(hydrateUser());
    };
    load();
  }, [dispatch]);

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: variable.color.primary }} />;
  }

  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <RootNavigator />
      <LoadingScreen visible={isLoading} />
      <Toast />
    </NavigationContainer>
  );
};

const App = () => (
  <GestureHandlerRootView style={{ flex: 1 }}>
    <SafeAreaProvider>
      <Provider store={store}>
        <BottomSheetModalProvider>
          <AppContent />
        </BottomSheetModalProvider>
      </Provider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);

export default App;
