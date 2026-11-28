import { useEffect, useState } from 'react';
import { Alert, BackHandler } from 'react-native';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import api from '../../api';
import {
  signOut,
  saveProfile,
  signInWithPin,
} from '../../redux/UserReducer';
import { hasWallet, getWalletAddress } from '../../utils/wallet';
import { isValidPassword } from '../../utils/keybackup';
import { errorMessage } from '../../utils/errors';
import constants from '../../utils/constants';
import { DEFAULT_REGION, areaFromPicker } from '../../utils/region';

const PHONE_PATTERN = /^(\+62|62|0)8[0-9]{7,12}$/;
const cleanPhone = phone => phone.replace(/[\s-]/g, '');

// Steps: 'role' -> 'profile' (new account) | 'login' (phone + password).
// Form keys `pin`/`pinConfirm` hold the password.
// Keluar deletes the key, so getting back in always needs phone + password. A key can still be
// left on the phone from an older app version; it is only used to warn before replacing an account
// that has no password (that account would be lost).
export const useOnboardingScreen = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [step, setStep] = useState('role');
  const [role, setRole] = useState(null);
  const [form, setForm] = useState({
    name: '',
    organizationName: '',
    phone: '',
    region: DEFAULT_REGION,
    postalCode: '',
    street: '',
    pin: '',
    pinConfirm: '',
  });
  const [login, setLogin] = useState({ phone: '', pin: '' });
  const [errors, setErrors] = useState({});
  const [existing, setExisting] = useState(null); // { user, hasBackup }

  useEffect(() => {
    (async () => {
      if (!(await hasWallet())) return;
      const address = await getWalletAddress();
      try {
        const [user, status] = await Promise.all([api.getUser(address), api.backupStatus(address)]);
        setExisting({ user, hasBackup: status.hasBackup });
      } catch {
        // key not registered yet (or offline): plain onboarding
      }
    })();
  }, []);

  const isBusiness = role && role !== constants.role.resident;

  const setField = (key, value) => {
    setForm(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [key]: undefined }));
  };
  const setLoginField = (key, value) => {
    setLogin(prev => ({ ...prev, [key]: value }));
    setErrors(prev => ({ ...prev, [`login_${key}`]: undefined, login: undefined }));
  };

  /**
   * Starting a new account or signing into another one replaces the key on this phone. That only
   * needs a warning when the old account has no password backup: then it would be lost for good.
   * With a backup it can sign in again any time, so we just go ahead.
   */
  const confirmReplaceExisting = () =>
    new Promise(resolve => {
      if (!existing || existing.hasBackup) return resolve(true);
      const name = existing.user.orgName ?? existing.user.name;
      return Alert.alert(
        t('auth.replaceTitle'),
        t('auth.replaceNoBackup', { name }),
        [
          { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
          { text: t('auth.replaceConfirm'), style: 'destructive', onPress: () => resolve(true) },
        ],
      );
    });

  const validateProfile = () => {
    const next = {};
    if (!form.name.trim()) next.name = t('appMessage.nameRequired');
    if (isBusiness && !form.organizationName.trim()) next.organizationName = t('appMessage.nameRequired');
    if (!PHONE_PATTERN.test(cleanPhone(form.phone))) next.phone = t('appMessage.phoneInvalid');
    if (!form.region.kelurahan) next.region = t('appMessage.kelurahanRequired');
    if (form.postalCode.trim() && !/^\d{5}$/.test(form.postalCode.trim())) next.postalCode = t('address.postalInvalid');
    if (!form.street.trim()) next.street = t('address.streetRequired');
    if (!isValidPassword(form.pin)) next.pin = t('auth.pinInvalid');
    else if (form.pin !== form.pinConfirm) next.pinConfirm = t('auth.pinMismatch');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onContinue = async () => {
    if (step === 'role') {
      if (role) setStep('profile');
      return;
    }
    if (!validateProfile()) return;
    if (existing) {
      if (!(await confirmReplaceExisting())) return;
      await dispatch(signOut()); // drops the old key; it has a backup or the user just agreed to lose it
      setExisting(null);
    }
    dispatch(
      saveProfile({
        profile: {
          role,
          name: form.name.trim(),
          organizationName: isBusiness ? form.organizationName.trim() : null,
          phone: cleanPhone(form.phone),
          regionCode: form.region.kelurahan.code,
          area: areaFromPicker(form.region),
          street: {
            line: form.street.trim(),
            rt: null,
            rw: null,
            postalCode: form.postalCode.trim() || null,
          },
        },
        pin: form.pin,
      }),
    );
  };

  const onSignIn = async () => {
    const next = {};
    if (!PHONE_PATTERN.test(cleanPhone(login.phone))) next.login_phone = t('appMessage.phoneInvalid');
    if (!login.pin) next.login_pin = t('auth.pinRequired');
    setErrors(next);
    if (Object.keys(next).length) return;
    if (existing && !(await confirmReplaceExisting())) return;

    const result = await dispatch(signInWithPin({ phone: cleanPhone(login.phone), pin: login.pin }));
    if (signInWithPin.rejected.match(result)) {
      const e = result.payload ?? {};
      const message =
        e.status === 401
          ? t('auth.wrongPin', { count: e.attemptsLeft ?? 0 })
          : e.status === 429
            ? t('auth.locked')
            : e.status === 404
              ? t('auth.noAccount')
              : errorMessage(e);
      setErrors({ login: message });
      setLogin(prev => ({ ...prev, pin: '' }));
    }
  };

  const goTo = next => {
    setErrors({});
    setStep(next);
  };

  // The steps live in one screen, so Android's Back would leave the app. From "create account" or
  // "sign in" it goes back to choosing a role instead; on the role step it leaves as usual.
  // (An open location sheet registers its own Back handler later, so it still closes first.)
  useEffect(() => {
    if (step === 'role') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goTo('role');
      return true;
    });
    return () => sub.remove();
  }, [step]);

  return {
    step,
    goTo,
    role,
    setRole,
    form,
    setField,
    login,
    setLoginField,
    errors,
    isBusiness,
    onContinue,
    onSignIn,
  };
};
