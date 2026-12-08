import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { refreshUser } from '../../redux/UserReducer';
import { signAndWait } from '../../utils/action';
import { showError, showSuccess } from '../../utils/errors';
import { formatRupiah } from '../../utils/converter';
import constants from '../../utils/constants';
import { usePolling } from '../usePolling';

// Resident home: balance, deposit history, and the confirm pop-up when a bank sampah
// has weighed a deposit for this resident.
export const useResidentHome = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const address = useSelector(state => state.user.walletAddress);
  const [balances, setBalances] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(null); // 'confirm' | 'reject' | null
  const [refreshing, setRefreshing] = useState(false);
  const busyRef = useRef(false);

  const loadHistory = useCallback(async () => {
    try {
      const [history, bankBalances] = await Promise.all([
        api.residentDeposits(address),
        api.residentBalances(address),
      ]);
      setDeposits(history);
      setBalances(bankBalances);
    } catch {
      // offline: keep the last list
    }
  }, [address]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([loadHistory(), dispatch(refreshUser())]);
    setRefreshing(false);
  };

  // Watch for deposits waiting for this resident's confirmation.
  usePolling(async () => {
    if (busyRef.current) return;
    try {
      const list = await api.pendingDeposits(address);
      setPending(list[0] ?? null);
    } catch {
      // ignore polling errors
    }
  }, constants.timing.pollIntervalMs);

  usePolling(loadHistory, constants.timing.listPollMs * 6);

  const run = async (kind, task) => {
    busyRef.current = true;
    setBusy(kind);
    try {
      await task();
    } catch (e) {
      showError(e);
    } finally {
      busyRef.current = false;
      setBusy(null);
      setPending(null);
    }
  };

  const onConfirm = () =>
    run('confirm', async () => {
      const built = await api.confirmAction(pending.id, address);
      const done = await signAndWait(built);
      showSuccess(t('deposit.confirmedTitle'), t('deposit.confirmedDesc', { amount: formatRupiah(done.result.amountRp) }));
      await Promise.all([loadHistory(), dispatch(refreshUser())]);
    });

  const onReject = () => run('reject', () => api.rejectAction(pending.id, address));

  return { balances, deposits, pending, busy, refreshing, onRefresh, onConfirm, onReject };
};
