import { useCallback, useState } from 'react';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { Routes } from '../../navigators/config/routes';
import { groupByDay } from '../../utils/deposit';
import { useDateRangeFilter } from '../useDateRangeFilter';

// Pengepul / recycler "Transactions" tab: every Lot they received or handed over, grouped by
// day, newest first. Reloads whenever the tab is opened.
export const useHandoverHistory = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const address = useSelector(state => state.user.walletAddress);
  const [rows, setRows] = useState(null); // null = first load
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const dateRange = useDateRangeFilter(() => {
    setRows(null);
    setError(null);
  });

  const load = useCallback(async () => {
    try {
      setRows(await api.handovers(address, dateRange.fromTimestamp, dateRange.untilTimestamp));
      setError(null);
    } catch (e) {
      setError(e);
    }
  }, [address, dateRange.fromTimestamp, dateRange.untilTimestamp]);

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
    days: rows ? groupByDay(rows, dayTitle) : null,
    error,
    refreshing,
    onRefresh,
    timeOf: unix => new Date(unix * 1000).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }),
    openLot: row => navigation.navigate(Routes.LotDetailScreen, { lot: row.lot }),
  };
};
