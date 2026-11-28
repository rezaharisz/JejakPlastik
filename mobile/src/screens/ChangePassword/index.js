import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { TextField } from '../../components/atoms/TextField';
import { useChangePasswordScreen } from '../../hooks/profile/useChangePasswordScreen';
import { passwordInputProps } from '../../utils/keybackup';
import labelStyles from '../../styles/label-styles';
import { Metrics } from '../../styles/metrics';

const ChangePasswordScreen = () => {
  const { t } = useTranslation();
  const c = useChangePasswordScreen();

  return (
    <ScreenTemplate
      title={c.hasBackup ? t('auth.changePin') : t('auth.setPin')}
      subtitle={t('auth.pinHint')}
      onBack={c.onBack}
      footer={<Button title={t('common.save')} onPress={c.onSave} />}>
      <TextField
        label={t('auth.pin')}
        value={c.password}
        onChangeText={c.setPassword}
        error={c.errors.password}
        autoFocus
        {...passwordInputProps}
      />
      <Gap height={Metrics.spacing.md} />
      <TextField
        label={t('auth.pinConfirm')}
        value={c.confirm}
        onChangeText={c.setConfirm}
        error={c.errors.confirm}
        returnKeyType="done"
        onSubmitEditing={c.onSave}
        {...passwordInputProps}
      />
      <Gap height={Metrics.spacing.md} />
      <Text style={labelStyles.tinyGray15Label400}>{t('auth.pinPrivacy')}</Text>
    </ScreenTemplate>
  );
};

export default ChangePasswordScreen;
