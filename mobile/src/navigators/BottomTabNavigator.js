import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { ArrowLeftRight, Home, Menu, ReceiptText } from 'lucide-react-native';
import HomeScreen from '../screens/Home';
import DepositHistoryScreen from '../screens/DepositHistory';
import HandoverHistoryScreen from '../screens/HandoverHistory';
import MoreScreen from '../screens/More';
import { Routes, noHeader } from './config/routes';
import constants from '../utils/constants';
import variable from '../styles/variable';
import { Metrics } from '../styles/metrics';
import labelStyles from '../styles/label-styles';

const Tab = createBottomTabNavigator();

// Residents open their QR card from Home. Bank sampah, pengepul and recyclers scan from Home
// ("New deposit" / "Scan handover QR"); their second tab is the history: deposits for a bank
// sampah, Lots received and handed over for pengepul and recyclers.
const HOME = { name: Routes.HomeScreen, component: HomeScreen, icon: Home, label: 'common.home' };
const MORE = { name: Routes.MoreScreen, component: MoreScreen, icon: Menu, label: 'common.more' };
const TABS_BY_ROLE = {
  [constants.role.resident]: [HOME, MORE],
  [constants.role.bankSampah]: [
    HOME,
    { name: Routes.DepositHistoryScreen, component: DepositHistoryScreen, icon: ReceiptText, label: 'history.tab' },
    MORE,
  ],
  other: [
    HOME,
    { name: Routes.HandoverHistoryScreen, component: HandoverHistoryScreen, icon: ArrowLeftRight, label: 'handovers.tab' },
    MORE,
  ],
};

const BottomTabNavigator = () => {
  const { t } = useTranslation();
  const role = useSelector(state => state.user.profile?.role);
  const tabs = TABS_BY_ROLE[role] ?? TABS_BY_ROLE.other;

  return (
    <Tab.Navigator
      screenOptions={{
        ...noHeader,
        tabBarActiveTintColor: variable.color.primary,
        tabBarInactiveTintColor: variable.color.hint,
        tabBarLabelStyle: labelStyles.miniDarkLabel500,
      }}>
      {tabs.map(tab => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            title: t(tab.label),
            tabBarIcon: ({ color }) =>
              React.createElement(tab.icon, { size: Metrics.icon.md, color }),
          }}
        />
      ))}
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;
