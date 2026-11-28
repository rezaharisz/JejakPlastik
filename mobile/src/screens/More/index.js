import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, KeyRound, LogOut } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Gap } from '../../components/atoms/Gap';
import { MenuItem } from '../../components/molecules/MenuItem';
import { useMoreScreen } from '../../hooks/more/useMoreScreen';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const initialsOf = name =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('');

const MoreScreen = () => {
  const { t } = useTranslation();
  const m = useMoreScreen();
  const { profile } = m;
  const displayName = profile.organizationName ?? profile.name;
  const protectedAccount = m.hasBackup === true;

  return (
    <ScreenTemplate title={t('common.more')}>
      <Pressable
        onPress={m.openProfile}
        accessibilityRole="button"
        style={({ pressed }) => [styles.profileCard, pressed && styles.pressed]}>
        <View style={styles.avatar}>
          <Text style={labelStyles.largeLightLabel700}>{initialsOf(displayName)}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={labelStyles.mediumDarkLabel700} numberOfLines={1}>
            {displayName}
          </Text>
          {profile.organizationName ? (
            <Text style={labelStyles.smallGray15Label400} numberOfLines={1}>
              {profile.name}
            </Text>
          ) : null}
          <Text style={labelStyles.smallGray15Label400}>{profile.phone}</Text>
          <Text style={labelStyles.smallPrimaryLabel600}>{t('more.viewProfile')}</Text>
        </View>
        <ChevronRight size={Metrics.icon.md} color={variable.color.hint} />
      </Pressable>

      <Gap height={Metrics.spacing.lg} />
      <Text style={[labelStyles.smallGray15Label600, styles.section]}>{t('more.account')}</Text>
      <View style={styles.group}>
        <MenuItem
          icon={KeyRound}
          title={protectedAccount ? t('auth.changePin') : t('auth.setPin')}
          subtitle={protectedAccount ? t('auth.pinOnDesc', { phone: profile.phone }) : t('auth.pinOffDesc')}
          tone={protectedAccount ? 'default' : 'warning'}
          onPress={m.openChangePassword}
        />
        <MenuItem icon={LogOut} title={t('common.signOut')} subtitle={t('more.signOutDesc')} onPress={m.onSignOut} chevron={false} last />
      </View>

      <Gap height={Metrics.spacing.lg} />
      <Text style={[labelStyles.tinyHintLabel400, styles.version]}>{m.appVersion}</Text>
    </ScreenTemplate>
  );
};

export default MoreScreen;
