import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Factory, House, KeyRound, LogIn, Store, Truck } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { RoleCard } from '../../components/molecules/RoleCard';
import { Button } from '../../components/atoms/Button';
import { TextField } from '../../components/atoms/TextField';
import { Gap } from '../../components/atoms/Gap';
import { Logo } from '../../components/atoms/Logo';
import { useOnboardingScreen } from '../../hooks/onboarding/useOnboardingScreen';
import constants from '../../utils/constants';
import { passwordInputProps } from '../../utils/keybackup';
import { RegionPicker } from '../../components/organisms/RegionPicker';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const ROLES = [
  { key: constants.role.resident, icon: House, title: 'common.roleResident', desc: 'common.roleResidentDesc' },
  { key: constants.role.bankSampah, icon: Store, title: 'common.roleBankSampah', desc: 'common.roleBankSampahDesc' },
  { key: constants.role.pengepul, icon: Truck, title: 'common.rolePengepul', desc: 'common.rolePengepulDesc' },
  { key: constants.role.recycler, icon: Factory, title: 'common.roleRecycler', desc: 'common.roleRecyclerDesc' },
];

const OnboardingScreen = () => {
  const { t } = useTranslation();
  const o = useOnboardingScreen();

  // --- sign in with phone number + PIN ---
  if (o.step === 'login') {
    return (
      <ScreenTemplate
        title={t('auth.signInTitle')}
        subtitle={t('auth.signInDesc')}
        onBack={() => o.goTo('role')}
        footer={<Button title={t('auth.signIn')} iconName={LogIn} onPress={o.onSignIn} />}>
        <TextField
          label={t('common.phone')}
          placeholder={t('common.phonePlaceholder')}
          value={o.login.phone}
          onChangeText={v => o.setLoginField('phone', v)}
          keyboardType="phone-pad"
          maxLength={constants.variableLength.phoneMax}
          error={o.errors.login_phone}
        />
        <Gap height={Metrics.spacing.md} />
        <TextField
          label={t('auth.password')}
          value={o.login.pin}
          onChangeText={v => o.setLoginField('pin', v)}
          error={o.errors.login_pin}
          {...passwordInputProps}
        />
        {o.errors.login ? (
          <>
            <Gap height={Metrics.spacing.sm} />
            <Text style={labelStyles.errorLabel}>{o.errors.login}</Text>
          </>
        ) : null}
        <Gap height={Metrics.spacing.md} />
        <Text style={labelStyles.tinyGray15Label400}>{t('auth.pinPrivacy')}</Text>
      </ScreenTemplate>
    );
  }

  // --- choose role (start) ---
  if (o.step === 'role') {
    return (
      <ScreenTemplate
        footer={<Button title={t('common.continue')} onPress={o.onContinue} isActive={Boolean(o.role)} />}>
        <View style={styles.brand}>
          <Logo size={Metrics.logo.sm} />
          <Text style={labelStyles.largePrimaryDarkLabel700}>{t('common.appName')}</Text>
        </View>
        <Gap height={Metrics.spacing.md} />

        <Text style={labelStyles.hugeDarkLabel700}>{t('common.chooseRole')}</Text>
        <Text style={[labelStyles.smallGray15Label400, styles.subtitle]}>{t('common.tagline')}</Text>

        {ROLES.map(item => (
          <View key={item.key} style={styles.roleItem}>
            <RoleCard
              icon={item.icon}
              title={t(item.title)}
              description={t(item.desc)}
              selected={o.role === item.key}
              onPress={() => o.setRole(item.key)}
            />
          </View>
        ))}

        <Gap height={Metrics.spacing.sm} />
        <Pressable
          style={styles.signInLink}
          onPress={() => o.goTo('login')}
          hitSlop={Metrics.spacing.sm}
          accessibilityRole="button">
          <KeyRound size={Metrics.icon.sm} color={variable.color.primary} />
          <Text style={[labelStyles.smallDarkLabel400, styles.signInText]}>
            {t('auth.haveAccount')} <Text style={labelStyles.smallPrimaryLabel700}>{t('auth.signInWithPin')}</Text>
          </Text>
        </Pressable>
      </ScreenTemplate>
    );
  }

  // --- new account: profile + PIN ---
  const roleTitle = t(ROLES.find(r => r.key === o.role).title);
  const { form, errors } = o;

  return (
    <ScreenTemplate
      title={roleTitle}
      onBack={() => o.goTo('role')}
      footer={<Button title={t('auth.createAccount')} onPress={o.onContinue} />}>
      {o.isBusiness && (
        <>
          <TextField
            label={t('common.organizationName')}
            placeholder={t('common.organizationNamePlaceholder')}
            value={form.organizationName}
            onChangeText={v => o.setField('organizationName', v)}
            maxLength={constants.variableLength.nameMax}
            error={errors.organizationName}
          />
          <Gap height={Metrics.spacing.md} />
        </>
      )}
      <TextField
        label={t('common.yourName')}
        placeholder={t('common.yourNamePlaceholder')}
        value={form.name}
        onChangeText={v => o.setField('name', v)}
        maxLength={constants.variableLength.nameMax}
        error={errors.name}
      />
      <Gap height={Metrics.spacing.md} />
      <TextField
        label={t('common.phone')}
        placeholder={t('common.phonePlaceholder')}
        value={form.phone}
        onChangeText={v => o.setField('phone', v)}
        keyboardType="phone-pad"
        maxLength={constants.variableLength.phoneMax}
        error={errors.phone}
      />
      <Gap height={Metrics.spacing.md} />
      <RegionPicker value={form.region} onChange={v => o.setField('region', v)} error={errors.region} />
      <Gap height={Metrics.spacing.md} />
      <TextField
        label={t('address.postalCode')}
        placeholder="50275"
        value={form.postalCode}
        onChangeText={v => o.setField('postalCode', v.replace(/\D/g, ''))}
        keyboardType="number-pad"
        maxLength={5}
        error={errors.postalCode}
      />
      <Gap height={Metrics.spacing.md} />
      <TextField
        label={t('address.street')}
        placeholder={t('address.streetPlaceholder')}
        value={form.street}
        onChangeText={v => o.setField('street', v)}
        maxLength={constants.variableLength.addressMax}
        multiline
        inputStyle={styles.multiline}
        error={errors.street}
      />
      <Text style={[labelStyles.tinyGray15Label400, styles.addressNote]}>{t('address.privacy')}</Text>

      <Gap height={Metrics.spacing.lg} />
      <View style={styles.pinBox}>
        <View style={styles.inline}>
          <KeyRound size={Metrics.icon.md} color={variable.color.primary} />
          <Text style={labelStyles.normalDarkLabel600}>{t('auth.pinTitle')}</Text>
        </View>
        <Text style={labelStyles.smallGray15Label400}>{t('auth.pinHint')}</Text>
        <TextField
          label={t('auth.pin')}
          value={form.pin}
          onChangeText={v => o.setField('pin', v)}
          error={errors.pin}
          {...passwordInputProps}
        />
        <TextField
          label={t('auth.pinConfirm')}
          value={form.pinConfirm}
          onChangeText={v => o.setField('pinConfirm', v)}
          error={errors.pinConfirm}
          {...passwordInputProps}
        />
        <Text style={labelStyles.tinyGray15Label400}>{t('auth.pinPrivacy')}</Text>
      </View>
    </ScreenTemplate>
  );
};

export default OnboardingScreen;
