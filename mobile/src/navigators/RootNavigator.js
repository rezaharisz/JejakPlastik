import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import SplashScreen from '../screens/Splash';
import OnboardingScreen from '../screens/Onboarding';
import DepositScreen from '../screens/Deposit';
import LotDetailScreen from '../screens/LotDetail';
import AcceptScreen from '../screens/Accept';
import TraceScreen from '../screens/Trace';
import ProfileScreen from '../screens/Profile';
import DepositDetailScreen from '../screens/DepositDetail';
import WebViewScreen from '../screens/WebView';
import ChangePasswordScreen from '../screens/ChangePassword';
import ScanScreen from '../screens/Scan';
import BankItemsScreen from '../screens/BankItems';
import BankCashPaymentsScreen from '../screens/BankCashPayments';
import ResidentSavingsScreen from '../screens/ResidentSavings';
import BottomTabNavigator from './BottomTabNavigator';
import { Routes, noHeader } from './config/routes';

const Stack = createNativeStackNavigator();

const RootNavigator = () => {
  const isHydrated = useSelector(state => state.user.isHydrated);
  const hasProfile = useSelector(state => Boolean(state.user.profile));

  return (
    <Stack.Navigator screenOptions={noHeader}>
      {!isHydrated ? (
        <Stack.Screen name={Routes.SplashScreen} component={SplashScreen} />
      ) : !hasProfile ? (
        <Stack.Screen name={Routes.OnboardingScreen} component={OnboardingScreen} />
      ) : (
        <>
          <Stack.Screen name={Routes.MainPage} component={BottomTabNavigator} />
          <Stack.Screen name={Routes.BankItemsScreen} component={BankItemsScreen} />
          <Stack.Screen name={Routes.BankCashPaymentsScreen} component={BankCashPaymentsScreen} />
          <Stack.Screen name={Routes.ResidentSavingsScreen} component={ResidentSavingsScreen} />
          <Stack.Screen name={Routes.ScanScreen} component={ScanScreen} />
          <Stack.Screen name={Routes.DepositScreen} component={DepositScreen} />
          <Stack.Screen name={Routes.DepositDetailScreen} component={DepositDetailScreen} />
          <Stack.Screen name={Routes.WebViewScreen} component={WebViewScreen} />
          <Stack.Screen name={Routes.LotDetailScreen} component={LotDetailScreen} />
          <Stack.Screen name={Routes.AcceptScreen} component={AcceptScreen} />
          <Stack.Screen name={Routes.TraceScreen} component={TraceScreen} />
          <Stack.Screen name={Routes.ProfileScreen} component={ProfileScreen} />
          <Stack.Screen name={Routes.ChangePasswordScreen} component={ChangePasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
};

export default RootNavigator;
