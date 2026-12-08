import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { fetchLots } from '../../redux/LotReducer';
import { signAndWait } from '../../utils/action';
import { showError, showSuccess } from '../../utils/errors';
import constants from '../../utils/constants';
import { usePolling } from '../usePolling';
import { useScanResolver } from '../scan/useScanResolver';

// Business home: incoming offers, my Lots, and merging selected Lots into one bag.
export const useBusinessHome = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const address = useSelector(state => state.user.walletAddress);
  const role = useSelector(state => state.user.profile.role);
  const { myLots, incomingOffers, isFetching } = useSelector(state => state.lot);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState([]);
  const [merging, setMerging] = useState(false);

  usePolling(() => dispatch(fetchLots({ silent: true })), constants.timing.listPollMs, !merging);

  // The scanner opens from Home. Bank sampah ("New deposit"): a member card goes to the deposit
  // form. Pengepul / recycler ("Scan handover QR"): a handover QR goes to Accept.
  const resolveScan = useScanResolver();
  const [scannerOpen, setScannerOpen] = useState(false);
  useFocusEffect(useCallback(() => () => setScannerOpen(false), []));
  const onScanned = async data => {
    const problem = await resolveScan(data);
    if (!problem) setScannerOpen(false);
    return problem;
  };

  const onRefresh = () => dispatch(fetchLots());

  const activeLots = myLots.filter(l => l.status === constants.lotStatus.active);
  // The program computes the merged weight itself; this preview is the same sum, read-only.
  const selectedGrams = myLots.filter(l => selected.includes(l.address)).reduce((s, l) => s + l.weightGrams, 0);
  const selectedMaterials = new Set(myLots.filter(l => selected.includes(l.address)).map(l => l.material));

  // Bank sampah: today's deposits as a quick tally (what used to be the notebook page).
  const isBank = role === constants.role.bankSampah;
  const [todayDeposits, setTodayDeposits] = useState([]);
  usePolling(
    async () => {
      try {
        const midnight = new Date();
        midnight.setHours(0, 0, 0, 0);
        setTodayDeposits(await api.bankDeposits(address, Math.floor(midnight.getTime() / 1000)));
      } catch {
        // offline: keep the last tally
      }
    },
    constants.timing.listPollMs * 2,
    isBank,
  );

  // Pengepul / recycler: today's handovers (received and handed over) for the summary card.
  const [todayHandovers, setTodayHandovers] = useState([]);
  usePolling(
    async () => {
      try {
        const midnight = new Date();
        midnight.setHours(0, 0, 0, 0);
        setTodayHandovers(await api.handovers(address, Math.floor(midnight.getTime() / 1000)));
      } catch {
        // offline: keep the last tally
      }
    },
    constants.timing.listPollMs * 2,
    !isBank,
  );
  const sumOf = rows => ({ count: rows.length, grams: rows.reduce((s, r) => s + r.grams, 0) });
  const isRecycled = l => l.status === constants.lotStatus.recycled;
  const midnight = new Date().setHours(0, 0, 0, 0) / 1000;
  const inStock = myLots.filter(l => !isRecycled(l));
  const summary = {
    received: sumOf(todayHandovers.filter(r => r.direction === 'in')),
    handedOver: sumOf(todayHandovers.filter(r => r.direction === 'out')),
    // Recycler: Lots marked recycled today (recycled Lots stay in the list, locked, but are not stock).
    recycled: sumOf(
      myLots.filter(l => isRecycled(l) && (l.recycled?.at ?? 0) >= midnight).map(l => ({ grams: l.weightGrams })),
    ),
    stock: { count: inStock.length, grams: inStock.reduce((s, l) => s + l.weightGrams, 0) },
  };

  const toggleSelectMode = () => {
    setSelectMode(v => !v);
    setSelected([]);
  };

  const toggleSelected = lot => {
    if (lot.status !== constants.lotStatus.active) return;
    setSelected(prev => (prev.includes(lot.address) ? prev.filter(a => a !== lot.address) : [...prev, lot.address]));
  };

  const onMerge = async () => {
    setMerging(true);
    try {
      const action = await api.mergeLots({ holder: address, lots: selected });
      const done = await signAndWait(action);
      showSuccess(t('lot.mergedTitle'), t('lot.mergedDesc', { code: done.result.code }));
      setSelectMode(false);
      setSelected([]);
      await dispatch(fetchLots());
    } catch (e) {
      showError(e);
    } finally {
      setMerging(false);
    }
  };

  return {
    scannerOpen,
    openScanner: () => setScannerOpen(true),
    closeScanner: () => setScannerOpen(false),
    onScanned,
    myLots,
    // New offers are opened only by scanning the sender's QR or typing the code (both people
    // are at the scale anyway). Home lists just the ones I weighed >3% off: they wait on the sender.
    waitingOnSender: incomingOffers.filter(l => l.status === constants.lotStatus.flagged),
    activeLots,
    selectedGrams,
    mixesMaterials: selectedMaterials.size > 1,
    todayDeposits,
    summary,
    isFetching,
    onRefresh,
    selectMode,
    selected,
    toggleSelectMode,
    toggleSelected,
    merging,
    onMerge,
  };
};
