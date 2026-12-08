import { useEffect, useRef, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import api from '../../api';
import { fetchLots } from '../../redux/LotReducer';
import { ActionCancelled, signAndWait } from '../../utils/action';
import { showError } from '../../utils/errors';
import { kgInputToGrams } from '../../utils/converter';
import constants from '../../utils/constants';

// Bank sampah records a deposit for the scanned resident.
//   form -> waiting (resident taps Confirm on their phone, then both sign) -> done (receipt)
// With "resident has no phone" the operator confirms alone (printed member card).
// One deposit = one sack: the operator ticks each plastic type in it and weighs each one. Every
// type becomes its own Lot, but all go in one transaction, so the resident confirms once.
export const useDepositScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { resident } = useRoute().params;
  const bank = useSelector(state => state.user.walletAddress);

  const [residentUser, setResidentUser] = useState(null);
  const [prices, setPrices] = useState([]);
  // Ticked plastic types -> typed weight in kg (text, as typed). PET is ticked to start with.
  const [weights, setWeights] = useState({ [constants.material.pet]: '' });
  const [residentHasPhone, setResidentHasPhone] = useState(true);
  const [phase, setPhase] = useState('form'); // form | waiting | done
  const [action, setAction] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState(null);
  // Each submit gets an attempt number; cancelling or leaving the screen ends that attempt.
  const attempt = useRef(0);
  const unmounted = useRef(false);

  useEffect(() => {
    unmounted.current = false;
    Promise.all([api.getUser(resident), api.bankPrices(bank)])
      .then(([user, catalog]) => {
        if (user.role !== constants.role.resident) throw new Error('Resident is not registered');
        setResidentUser(user);
        const available = catalog.items.filter(item => item.enabled && !item.archived);
        setPrices(available);
        setWeights(current => {
          const selected = Object.keys(current).filter(material => available.some(item => item.material === material));
          return selected.length ? current : available[0] ? { [available[0].material]: '' } : {};
        });
      })
      .catch(setLoadError);
    return () => {
      unmounted.current = true;
    };
  }, [bank, resident]);

  const toggleMaterial = material =>
    setWeights(prev => {
      const next = { ...prev };
      if (material in next) delete next[material];
      else next[material] = '';
      return next;
    });
  const setWeight = (material, value) => setWeights(prev => ({ ...prev, [material]: value }));

  // In price-list order, so the receipt and the resident's screen list types the same way.
  const items = prices
    .filter(p => p.material in weights)
    .map(p => {
      const grams = kgInputToGrams(weights[p.material]);
      return {
        material: p.material,
        materialName: p.name,
        grams,
        rpPerKg: p.rpPerKg,
        estimatedRp: Math.round((grams / 1000) * p.rpPerKg),
      };
    });
  const grams = items.reduce((sum, i) => sum + i.grams, 0);
  const estimatedRp = items.reduce((sum, i) => sum + i.estimatedRp, 0);
  const canSubmit = items.length > 0 && items.every(i => i.grams > 0);
  const selectedCount = prices.filter(item => item.material in weights).length;

  const onSubmit = async () => {
    if (!canSubmit) return;
    const mine = ++attempt.current;
    const isCancelled = () => unmounted.current || attempt.current !== mine;
    setSubmitting(true);
    try {
      const created = await api.createDeposit({
        bank,
        resident,
        residentHasPhone,
        items: items.map(({ material, grams: g }) => ({ material, grams: g })),
      });
      setAction(created);
      setPhase('waiting');
      const done = await signAndWait(created, { onUpdate: a => !isCancelled() && setAction(a), isCancelled });
      setAction(done);
      setPhase('done');
      dispatch(fetchLots({ silent: true }));
    } catch (e) {
      if (isCancelled() || e instanceof ActionCancelled) return;
      showError(e);
      setPhase('form');
    } finally {
      setSubmitting(false);
    }
  };

  const onCancelWaiting = async () => {
    attempt.current += 1;
    setPhase('form');
    try {
      if (action) await api.rejectAction(action.id, bank);
    } catch {
      // already finished or rejected
    }
  };

  const onFinish = () => navigation.goBack();

  return {
    residentUser,
    loadError,
    prices,
    weights,
    selectedCount,
    canSelectMore: selectedCount < constants.maxDepositTypes,
    toggleMaterial,
    setWeight,
    items,
    grams,
    estimatedRp,
    canSubmit,
    residentHasPhone,
    setResidentHasPhone,
    phase,
    action,
    submitting,
    onSubmit,
    onCancelWaiting,
    onFinish,
  };
};
