import { useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { setPin } from '../../redux/UserReducer';
import { isValidPassword } from '../../utils/keybackup';
import { showSuccess } from '../../utils/errors';

// Create or change the password that locks this account's key backup.
export const useChangePasswordScreen = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { profile, hasBackup } = useSelector(state => state.user);
  const [password, setPasswordValue] = useState('');
  const [confirm, setConfirmValue] = useState('');
  const [errors, setErrors] = useState({});

  const setPassword = v => {
    setPasswordValue(v);
    setErrors(prev => ({ ...prev, password: undefined }));
  };
  const setConfirm = v => {
    setConfirmValue(v);
    setErrors(prev => ({ ...prev, confirm: undefined }));
  };

  const onSave = async () => {
    const next = {};
    if (!isValidPassword(password)) next.password = t('auth.pinInvalid');
    else if (password !== confirm) next.confirm = t('auth.pinMismatch');
    setErrors(next);
    if (Object.keys(next).length) return;

    const result = await dispatch(setPin(password));
    if (setPin.fulfilled.match(result)) {
      showSuccess(t('auth.pinSaved'), t('auth.pinSavedDesc', { phone: profile.phone }));
      navigation.goBack();
    }
  };

  return { hasBackup, password, setPassword, confirm, setConfirm, errors, onSave, onBack: navigation.goBack };
};
