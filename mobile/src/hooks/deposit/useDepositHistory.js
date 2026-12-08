import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { groupByDay, groupDeposits } from '../../utils/deposit';
import { useDateRangeFilter } from '../useDateRangeFilter';

// Bank sampah's deposit history: one entry per deposit (all plastic types of one sack together),
// grouped by day, newest first. Reloads whenever the tab is opened.
export const useDepositHistory = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const bank = useSelector(state => state.user.walletAddress);
  const [deposits, setDeposits] = useState(null); // null = first load
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const dateRange = useDateRangeFilter(() => {
    setDeposits(null);
    setError(null);
  });

  const load = useCallback(async () => {
    try {
      setDeposits(
        groupDeposits(await api.bankDeposits(bank, dateRange.fromTimestamp, dateRange.untilTimestamp)),
      );
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, [bank, dateRange.fromTimestamp, dateRange.untilTimestamp]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();
  const dayTitle = date =>
    date.toDateString() === today
      ? t('history.today')
      : date.toDateString() === yesterday
        ? t('history.yesterday')
        : date.toLocaleDateString(i18n.language, { weekday: 'long', day: 'numeric', month: 'long' });
  return {
    ...dateRange,
    days: deposits ? groupByDay(deposits, dayTitle) : null,
    error,
    refreshing,
    onRefresh,
    timeOf: unix => new Date(unix * 1000).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }),
    openDeposit: deposit => navigation.navigate(Routes.DepositDetailScreen, { deposit }),
  };
};
