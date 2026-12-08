import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, PackageCheck, Scale } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { Pill } from '../../components/atoms/Pill';
import { TextField } from '../../components/atoms/TextField';
import { EmptyState } from '../../components/molecules/EmptyState';
import { InfoRow } from '../../components/molecules/InfoRow';
import { useAcceptScreen } from '../../hooks/accept/useAcceptScreen';
import { errorMessage } from '../../utils/errors';
import { formatKg } from '../../utils/converter';
import { MATERIAL_COLOR, materialLabel } from '../../utils/lot';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const AcceptScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const a = useAcceptScreen();

  if (a.problem) {
    return (
      <ScreenTemplate title={t('accept.title')} onBack={navigation.goBack}>
        <EmptyState icon={AlertTriangle} title={errorMessage(a.problem)} />
      </ScreenTemplate>
    );
  }
  if (!a.lot) {
    return (
      <ScreenTemplate title={t('accept.title')} onBack={navigation.goBack}>
        <ActivityIndicator color={variable.color.primary} />
      </ScreenTemplate>
    );
  }

  return (
    <ScreenTemplate
      title={t('accept.title')}
      onBack={navigation.goBack}
      footer={
        <Button
          title={t('accept.submit')}
          iconName={PackageCheck}
          onPress={a.onAccept}
          isActive={a.grams > 0 && !a.submitting}
          showSpinner={a.submitting}
        />
      }>
      <View style={styles.card}>
        <Text style={[labelStyles.smallDarkLabel600, labelStyles.monospace]}>{a.lot.code}</Text>
        <View style={styles.inline}>
          <Text style={labelStyles.hugeDarkLabel700}>{formatKg(a.lot.weightGrams)}</Text>
          <Pill label={materialLabel(t, a.lot.material, a.lot.materialName)} color={MATERIAL_COLOR[a.lot.material]} />
        </View>
        <Text style={labelStyles.smallGray15Label400}>{t('accept.declaredBy', { name: a.lot.holderName })}</Text>
      </View>
      <InfoRow label={t('lot.origin')} value={a.lot.originAreaName ?? '-'} last />
      <Gap height={Metrics.spacing.md} />

      <View style={styles.inline}>
        <Scale size={Metrics.icon.md} color={variable.color.primary} />
        <Text style={labelStyles.normalDarkLabel600}>{t('accept.weighNow')}</Text>
      </View>
      <Text style={labelStyles.smallGray15Label400}>{t('accept.weighHint')}</Text>
      <Gap height={Metrics.spacing.sm} />
      <TextField
        label={t('deposit.weightKg')}
        placeholder="0,0"
        value={a.weight}
        onChangeText={a.setWeight}
        keyboardType="decimal-pad"
        inputStyle={labelStyles.hugeDarkLabel700}
      />
      <Gap height={Metrics.spacing.xs} />
      <Text style={labelStyles.tinyGray15Label400}>{t('accept.range', a.range)}</Text>
      {a.grams > 0 && a.outsideTolerance ? (
        <View style={styles.warn}>
          <AlertTriangle size={Metrics.icon.sm} color={variable.color.orange} />
          <Text style={[labelStyles.smallDarkLabel400, styles.flex]}>
            {t(a.diff.more ? 'accept.outsideMore' : 'accept.outsideLess', { pct: a.diff.pct })}
          </Text>
        </View>
      ) : null}
    </ScreenTemplate>
  );
};

export default AcceptScreen;
