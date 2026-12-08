import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { formatRupiah } from '../../utils/converter';
import { showError, showSuccess } from '../../utils/errors';

export const useBankCashPayments = () => {
  const { t } = useTranslation();
  const bank = useSelector(state => state.user.walletAddress);
  const [balances, setBalances] = useState([]);
  const [selectedResident, setSelectedResident] = useState(null);
  const [history, setHistory] = useState(null);
  const [historyError, setHistoryError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNote, setPaymentNote] = useState('');
  const historyRequestId = useRef(0);

  const loadBalances = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    setLoadError(null);
    try {
      setBalances(await api.bankCashBalances(bank));
    } catch (error) {
      setLoadError(error);
      if (quiet) showError(error);
      return false;
    } finally {
      if (!quiet) setLoading(false);
    }
    return true;
  }, [bank]);

  const loadHistory = useCallback(async resident => {
    const requestId = ++historyRequestId.current;
    setHistory(null);
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const result = await api.residentCashHistory(bank, resident.address);
      if (requestId === historyRequestId.current) setHistory(result);
    } catch (error) {
      if (requestId === historyRequestId.current) setHistoryError(error);
    } finally {
      if (requestId === historyRequestId.current) setHistoryLoading(false);
    }
  }, [bank]);

  useFocusEffect(
    useCallback(() => {
      loadBalances();
    }, [loadBalances]),
  );

  const clearForms = () => {
    setPaymentAmount('');
    setPaymentNote('');
  };

  const openResident = resident => {
    setSelectedResident(resident);
    clearForms();
    loadHistory(resident);
  };

  const clearResident = () => {
    historyRequestId.current += 1;
    setSelectedResident(null);
    setHistory(null);
    setHistoryError(null);
    clearForms();
  };

  const closeResident = () => {
    if (!saving) clearResident();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBalances(true);
    if (selectedResident) await loadHistory(selectedResident);
    setRefreshing(false);
  };

  const recordPayment = async () => {
    const amountRp = Number(paymentAmount);
    const maxPaymentRp = Math.min(history?.balanceRp ?? 0, 1_000_000_000);
    if (!selectedResident || !Number.isSafeInteger(amountRp) || amountRp <= 0 || amountRp > maxPaymentRp) return;
    setSaving(true);
    try {
      await api.recordCashPayment(bank, selectedResident.address, amountRp, paymentNote.trim());
      showSuccess(t('cash.paymentSavedTitle'), t('cash.paymentSavedDesc', { amount: formatRupiah(amountRp) }));
      clearResident();
      await loadBalances(true);
    } catch (error) {
      showError(error);
    } finally {
      setSaving(false);
    }
  };

  return {
    balances,
    selectedResident,
    history,
    historyError,
    loading,
    refreshing,
    historyLoading,
    saving,
    loadError,
    paymentAmount,
    setPaymentAmount,
    paymentNote,
    setPaymentNote,
    openResident,
    closeResident,
    onRefresh,
    recordPayment,
    loadBalances,
    loadHistory,
  };
};
