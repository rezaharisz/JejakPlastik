import React from 'react';
import { Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { InfoRow } from '../../components/molecules/InfoRow';
import { useProfileScreen } from '../../hooks/profile/useProfileScreen';
import { areaFull, formatStreet } from '../../utils/region';
import labelStyles from '../../styles/label-styles';
import styles from './styles';

const ProfileScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const p = useProfileScreen();
  const { profile } = p;

  return (
    <ScreenTemplate title={t('common.profile')} onBack={navigation.goBack}>
      <View style={styles.card}>
        {profile.organizationName ? (
          <InfoRow label={t('common.organizationName')} value={profile.organizationName} />
        ) : null}
        <InfoRow label={t('common.yourName')} value={profile.name} />
        <InfoRow label={t('common.phone')} value={profile.phone} />
        <InfoRow label={t('address.street')} value={formatStreet(profile.street)} />
        <InfoRow label={t('region.location')} value={areaFull(profile.area)} />
        <InfoRow label={t('common.walletAddress')} value={p.walletAddress} mono last />
      </View>
      <Text style={[labelStyles.tinyGray15Label400, styles.note]}>{t('address.privacy')}</Text>
    </ScreenTemplate>
  );
};

export default ProfileScreen;
