import { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import { fetchLots } from '../../redux/LotReducer';
import { Routes } from '../../navigators/config/routes';
import { signAndWait } from '../../utils/action';
import { showError, showSuccess } from '../../utils/errors';
import { formatKg, kgInputToGrams } from '../../utils/converter';
import constants from '../../utils/constants';

// Receiver re-weighs and accepts a handover. Reached by QR (lot + nonce), typed code, or the
// incoming list on Home. Within 3% the Lot moves; outside it is flagged for the sender.
export const useAcceptScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { lot: lotAddress, nonce, code } = useRoute().params;
  const receiver = useSelector(state => state.user.walletAddress);

  const [lot, setLot] = useState(null);
  const [problem, setProblem] = useState(null);
  const [weight, setWeight] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .getLot(lotAddress)
      .then(async found => {
        setLot(found);
        // Check before the receiver bothers weighing.
        if (found.status === constants.lotStatus.merged && found.children[0]) {
          const child = await api.getLot(found.children[0]).catch(() => null);
          setProblem(child ? t('api.mergedInto', { code: child.code }) : t('api.codeUsed'));
        } else if (found.status !== constants.lotStatus.offered || (nonce && String(nonce) !== found.nonce)) {
          setProblem(t('api.codeUsed'));
        } else if (found.offeredTo !== receiver) {
          setProblem(t('api.notReceiver'));
        }
      })
      .catch(e => setProblem(e));
  }, [lotAddress, nonce, receiver, t]);

  const grams = kgInputToGrams(weight);
  const diffPct = lot && grams ? Math.abs(grams - lot.weightGrams) / lot.weightGrams : 0;
  const outsideTolerance = diffPct > constants.weightTolerance;
  // Accepted window, rounded inwards to 10 g so the shown bounds (2 decimals) are really inside it.
  // On small Lots this is tight: 1.2 kg allows only 1.17–1.23 kg.
  const margin = lot ? lot.weightGrams * constants.weightTolerance : 0;
  const range = lot
    ? {
        min: formatKg(Math.ceil((lot.weightGrams - margin) / 10) * 10),
        max: formatKg(Math.floor((lot.weightGrams + margin) / 10) * 10),
      }
    : null;
  const diff = lot && grams ? { pct: Math.round(diffPct * 100), more: grams > lot.weightGrams } : null;

  const onAccept = async () => {
    setSubmitting(true);
    try {
      const body = code ? { receiver, code, receivedGrams: grams } : { receiver, lot: lotAddress, nonce, receivedGrams: grams };
      const done = await signAndWait(await api.acceptLot(body));
      dispatch(fetchLots({ silent: true }));
      if (done.result.status === constants.lotStatus.active) {
        showSuccess(t('accept.doneTitle'), t('accept.doneDesc', { code: done.result.code, weight: formatKg(grams) }));
      } else {
        showSuccess(t('accept.flaggedTitle'), t('accept.flaggedDesc'));
      }
      navigation.replace(Routes.LotDetailScreen, { lot: lotAddress });
    } catch (e) {
      showError(e);
    } finally {
      setSubmitting(false);
    }
  };

  return { lot, problem, weight, setWeight, grams, outsideTolerance, range, diff, submitting, onAccept };
};
