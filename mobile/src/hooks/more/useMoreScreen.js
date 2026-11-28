import { Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import Constants from 'expo-constants';
import { signOut } from '../../redux/UserReducer';
import { Routes } from '../../navigators/config/routes';

// More tab: short profile summary, password, sign out.
export const useMoreScreen = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const { profile, hasBackup } = useSelector(state => state.user);

  const openChangePassword = () => navigation.navigate(Routes.ChangePasswordScreen);

  // Sign out deletes the key from this phone; the password brings the account back. Without a
  // password (older accounts, or status unknown while offline) that would lose the account, so
  // only then we stop and offer to create one first.
  const onSignOut = () => {
    if (hasBackup === true) {
      dispatch(signOut());
      return;
    }
    Alert.alert(t('more.noPasswordTitle'), t('more.noPasswordDesc'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.setPin'), onPress: openChangePassword },
    ]);
  };

  return {
    profile,
    hasBackup,
    appVersion: `${Constants.expoConfig?.name ?? ''} ${Constants.expoConfig?.version ?? ''}`.trim(),
    openProfile: () => navigation.navigate(Routes.ProfileScreen),
    openChangePassword,
    onSignOut,
  };
};
