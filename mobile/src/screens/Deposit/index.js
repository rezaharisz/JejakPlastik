import React, { useState } from 'react';
import { ActivityIndicator, Switch, Text, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Smartphone } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { EmptyState } from '../../components/molecules/EmptyState';
import { MaterialOption } from '../../components/molecules/MaterialOption';
import { DepositItemLine, DepositItemsCard, DepositTotalLine } from '../../components/molecules/DepositLines';
import { DepositReceipt } from '../../components/organisms/DepositReceipt';
import { useDepositScreen } from '../../hooks/deposit/useDepositScreen';
import { errorMessage } from '../../utils/errors';
import { formatKg, formatRupiah } from '../../utils/converter';
import { materialLabel } from '../../utils/lot';
import { areaLabel } from '../../utils/region';
import constants from '../../utils/constants';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const DepositScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const d = useDepositScreen();
  const [justTicked, setJustTicked] = useState(null); // focus the weight of the type just ticked

  if (d.loadError) {
    return (
      <ScreenTemplate title={t('deposit.title')} onBack={navigation.goBack}>
        <EmptyState title={errorMessage(d.loadError)} />
      </ScreenTemplate>
    );
  }
  if (!d.residentUser) {
    return (
      <ScreenTemplate title={t('deposit.title')} onBack={navigation.goBack}>
        <ActivityIndicator color={variable.color.primary} />
      </ScreenTemplate>
    );
  }

  const residentCard = (
    <View style={styles.residentCard}>
      <Text style={labelStyles.smallGray15Label400}>{t('deposit.resident')}</Text>
      <Text style={labelStyles.mediumDarkLabel700}>{d.residentUser.name}</Text>
      <Text style={labelStyles.smallGray15Label400}>{areaLabel(d.residentUser.area)}</Text>
    </View>
  );

  if (d.phase === 'waiting') {
    const residentSigned = d.action?.status === 'AWAITING_SIGNATURES';
    return (
      <ScreenTemplate
        title={t('deposit.title')}
        footer={<Button title={t('common.cancel')} variant="bordered" onPress={d.onCancelWaiting} />}>
        {residentCard}
        <Gap height={Metrics.spacing.lg} />
        <View style={styles.waiting}>
          <Smartphone size={Metrics.icon.xxl} color={variable.color.primary} />
          <ActivityIndicator color={variable.color.primary} />
          <Text style={[labelStyles.normalDarkLabel600, styles.center]}>
            {residentSigned ? t('deposit.recording') : t('deposit.waitingResident', { name: d.residentUser.name })}
          </Text>
        </View>
        <Gap height={Metrics.spacing.md} />
        <DepositItemsCard>
          {d.items.map((item, i) => (
            <DepositItemLine key={item.material} item={item} last={i === d.items.length - 1} />
          ))}
          <DepositTotalLine label={t('deposit.total', { weight: formatKg(d.grams) })} amount={formatRupiah(d.estimatedRp)} />
        </DepositItemsCard>
      </ScreenTemplate>
    );
  }

  if (d.phase === 'done') {
    const r = d.action.result;
    // Older servers return one Lot without `items`.
    const lines = r.items ?? [{ ...d.items[0], lot: r.lot, code: r.code, rpPerKg: r.rpPerKg, amountRp: r.amountRp }];
    return (
      <ScreenTemplate footer={<Button title={t('deposit.next')} onPress={d.onFinish} />}>
        <DepositReceipt
          heading={t('deposit.receiptTitle')}
          lines={lines}
          amountRp={r.amountRp}
          residentName={d.residentUser.name}
          confirmedBy={d.residentHasPhone ? 'RESIDENT_PHONE' : 'OPERATOR'}
          tx={r.tx}
        />
      </ScreenTemplate>
    );
  }

  const missingWeight = d.items.some(i => !i.grams);
  return (
    <ScreenTemplate
      title={t('deposit.title')}
      onBack={navigation.goBack}
      footer={
        <Button
          title={
            d.items.length > 1
              ? t('deposit.submitMany', { count: d.items.length, amount: formatRupiah(d.estimatedRp) })
              : t('deposit.submit', { amount: formatRupiah(d.estimatedRp) })
          }
          onPress={d.onSubmit}
          isActive={d.canSubmit && !d.submitting}
          showSpinner={d.submitting}
        />
      }>
      {residentCard}
      <Gap height={Metrics.spacing.lg} />

      <Text style={labelStyles.smallDarkLabel500}>{t('deposit.material')}</Text>
      <Text style={labelStyles.tinyGray15Label400}>{t('deposit.materialHint')}</Text>
      {d.selectedCount >= constants.maxDepositTypes ? (
        <Text style={[labelStyles.tinyGray15Label400, styles.maxTypesHint]}>{t('deposit.maxTypesReached')}</Text>
      ) : null}
      <Gap height={Metrics.spacing.sm} />
      <View style={styles.options}>
        {d.prices.map(p => {
          const item = d.items.find(i => i.material === p.material);
          const selected = p.material in d.weights;
          return (
            <MaterialOption
              key={p.material}
              code={p.material}
              materialName={p.name}
              rpPerKg={p.rpPerKg}
              selected={selected}
              disabled={!selected && !d.canSelectMore}
              onPress={() => {
                setJustTicked(selected ? null : p.material);
                d.toggleMaterial(p.material);
              }}>
              <View style={styles.weightRow}>
                <View style={styles.weightBox}>
                  <TextInput
                    value={d.weights[p.material]}
                    onChangeText={v => d.setWeight(p.material, v)}
                    placeholder="0,0"
                    placeholderTextColor={variable.color.hint}
                    keyboardType="decimal-pad"
                    autoFocus={justTicked === p.material}
                    style={[labelStyles.largeDarkLabel700, styles.weightInput]}
                    accessibilityLabel={t('deposit.weightFor', { material: materialLabel(t, p.material, p.name) })}
                  />
                  <Text style={labelStyles.normalGray15Label500}>kg</Text>
                </View>
                <Text style={item?.grams ? labelStyles.normalPrimaryLabel700 : labelStyles.smallGray15Label400}>
                  {item?.grams ? `= ${formatRupiah(item.estimatedRp)}` : t('deposit.enterWeight')}
                </Text>
              </View>
            </MaterialOption>
          );
        })}
      </View>

      {d.items.length ? (
        <>
          <Gap height={Metrics.spacing.md} />
          <DepositItemsCard>
            <DepositTotalLine
              label={t('deposit.totalTypes', { count: d.items.length, weight: formatKg(d.grams) })}
              amount={formatRupiah(d.estimatedRp)}
              divider={false}
            />
          </DepositItemsCard>
          {missingWeight ? (
            <Text style={[labelStyles.tinyGray15Label400, styles.note]}>{t('deposit.fillAllWeights')}</Text>
          ) : null}
        </>
      ) : null}
      <Gap height={Metrics.spacing.md} />

      <View style={styles.switchRow}>
        <View style={styles.flex}>
          <Text style={labelStyles.smallDarkLabel500}>{t('deposit.residentConfirms')}</Text>
          <Text style={labelStyles.tinyGray15Label400}>
            {d.residentHasPhone ? t('deposit.residentConfirmsOn') : t('deposit.residentConfirmsOff')}
          </Text>
        </View>
        <Switch
          value={d.residentHasPhone}
          onValueChange={d.setResidentHasPhone}
          trackColor={{ true: variable.color.primary }}
        />
      </View>
    </ScreenTemplate>
  );
};

export default DepositScreen;
