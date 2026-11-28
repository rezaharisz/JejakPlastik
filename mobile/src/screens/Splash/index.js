import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import { Gap } from '../../components/atoms/Gap';
import { Logo } from '../../components/atoms/Logo';
import styles from './styles';

// Shown while the profile loads; continues the native splash (same mark on the same green).
const SplashScreen = () => {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Logo size={Metrics.logo.lg} bottleColor={variable.color.light} trailColor={variable.color.primary} />
      <Gap height={Metrics.spacing.md} />
      <Text style={labelStyles.extraHugeLightLabel700}>{t('common.appName')}</Text>
      <Text style={[labelStyles.smallLightLabel400, styles.tagline]}>{t('common.tagline')}</Text>
      <Gap height={Metrics.spacing.lg} />
      <ActivityIndicator color={variable.color.light} />
    </View>
  );
};

export default SplashScreen;
