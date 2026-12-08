import { useCallback, useState } from 'react';
import { Share } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api, { traceUrl } from '../../api';
import { fetchLots } from '../../redux/LotReducer';
import { signAndWait } from '../../utils/action';
import { showError, showSuccess } from '../../utils/errors';
import { formatKg, kgInputToGrams } from '../../utils/converter';
import { HANDOVER_TO, NEXT_ROLE, materialLabel } from '../../utils/lot';
import constants from '../../utils/constants';
import { usePolling } from '../usePolling';

// Lot detail for the holder (offer, cancel, split, resolve a flag) and for a receiver
// waiting on a flagged handover.
export const useLotDetail = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { lot: lotAddress } = useRoute().params;
  const address = useSelector(state => state.user.walletAddress);
  const role = useSelector(state => state.user.profile.role);

  const [lot, setLot] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [busy, setBusy] = useState(null); // offer | cancel | split | agree | disagree | recycle
  const [sheet, setSheet] = useState(null); // 'offer' | 'split' | 'recycle' | null
  const [receivers, setReceivers] = useState(null); // null while loading, [] when nobody can receive
  const [receiversError, setReceiversError] = useState(null);
  const [splitA, setSplitA] = useState('');
  const [splitB, setSplitB] = useState('');

  const load = useCallback(async () => {
    try {
      setLot(await api.getLot(lotAddress));
    } catch (e) {
      setLoadError(e);
    }
  }, [lotAddress]);

  // While an offer is open the receiver may accept at any moment: keep the screen fresh.
  const live = !lot || [constants.lotStatus.offered, constants.lotStatus.flagged].includes(lot.status);
  usePolling(load, constants.timing.pollIntervalMs * 2, live && !busy);

  const isHolder = lot?.holder === address;
  const isReceiver = lot?.offeredTo === address;

  const run = async (kind, request, onDone) => {
    setBusy(kind);
    try {
      const done = await signAndWait(await request());
      await onDone?.(done.result);
      await load();
      dispatch(fetchLots({ silent: true }));
    } catch (e) {
      showError(e);
    } finally {
      setBusy(null);
    }
  };

  const openOffer = async () => {
    setSheet('offer');
    setReceivers(null);
    setReceiversError(null);
    try {
      const all = await api.participants();
      const next = NEXT_ROLE[role];
      const allowed = HANDOVER_TO[role] ?? [];
      setReceivers(
        all
          .filter(p => p.address !== address && allowed.includes(p.role))
          .sort((a, b) => (a.role === next ? -1 : 0) - (b.role === next ? -1 : 0)),
      );
    } catch (e) {
      setReceiversError(e);
      setReceivers([]);
    }
  };

  const onOffer = receiver => {
    setSheet(null);
    run('offer', () => api.offerLot({ holder: address, lot: lotAddress, receiver: receiver.address }));
  };

  const onCancelOffer = () => run('cancel', () => api.cancelOffer({ holder: address, lot: lotAddress }));

  const onResolve = agree =>
    run(agree ? 'agree' : 'disagree', () => api.resolveFlag({ holder: address, lot: lotAddress, agree }));

  const gramsA = kgInputToGrams(splitA);
  const gramsB = kgInputToGrams(splitB);
  const splitValid = lot && gramsA > 0 && gramsB > 0 && gramsA + gramsB <= lot.weightGrams;

  const onSplit = () => {
    setSheet(null);
    run(
      'split',
      () => api.splitLot({ holder: address, lot: lotAddress, gramsA, gramsB }),
      result => {
        showSuccess(t('lot.splitTitle'), result.parts.map(p => p.code).join(' · '));
        navigation.goBack();
      },
    );
  };

  // Final step (recycler only). On-chain the Lot becomes RECYCLED and can never change again.
  const onRecycle = () => {
    setSheet(null);
    run(
      'recycle',
      () => api.recycleLot({ holder: address, lot: lotAddress }),
      result => showSuccess(t('lot.recycledTitle'), t('lot.recycledDesc', { code: result.code })),
    );
  };

  const onShare = () =>
    Share.share({
      message: t('lot.shareText', {
        code: lot.offerCode,
        weight: formatKg(lot.weightGrams),
        material: materialLabel(t, lot.material, lot.materialName),
        name: lot.offeredToName,
        url: traceUrl(lot.code),
      }),
    });

  return {
    lot,
    loadError,
    isHolder,
    isReceiver,
    // A recycler is the last step: its Lots are processed, not handed on.
    canHandOver: (HANDOVER_TO[role] ?? []).length > 0,
    busy,
    sheet,
    setSheet,
    receivers,
    receiversError,
    // Roles this user may hand over to, for the "nobody yet" message.
    receiverRoles: HANDOVER_TO[role] ?? [],
    openOffer,
    onOffer,
    onCancelOffer,
    onResolve,
    splitA,
    setSplitA,
    splitB,
    setSplitB,
    splitValid,
    onSplit,
    onRecycle,
    onShare,
  };
};
