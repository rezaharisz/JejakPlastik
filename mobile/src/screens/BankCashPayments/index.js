import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Banknote, Building2, ChevronRight, Clock3 } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { TextField } from '../../components/atoms/TextField';
import { BottomSheet } from '../../components/molecules/BottomSheet';
import { EmptyState } from '../../components/molecules/EmptyState';
import { useBankCashPayments } from '../../hooks/bank/useBankCashPayments';
import constants from '../../utils/constants';
import { errorMessage } from '../../utils/errors';
import { formatDate, formatRupiah } from '../../utils/converter';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const BankCashPaymentsScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const role = useSelector(state => state.user.profile?.role);
  const cash = useBankCashPayments();
  const maxPaymentRp = Math.min(cash.history?.balanceRp ?? 0, 1_000_000_000);
  const canRecord = Number.isSafeInteger(Number(cash.paymentAmount)) &&
    Number(cash.paymentAmount) > 0 &&
    Number(cash.paymentAmount) <= maxPaymentRp;
  const setCappedPaymentAmount = value => {
    const digits = value.replace(/\D/g, '');
    cash.setPaymentAmount(digits ? String(Math.min(Number(digits), maxPaymentRp)) : '');
  };

  if (role !== constants.role.bankSampah) {
    return (
      <ScreenTemplate title={t('cash.title')} onBack={navigation.goBack}>
        <EmptyState title={t('cash.bankOnly')} />
      </ScreenTemplate>
    );
  }

  if (cash.loading && !cash.balances.length) {
    return (
      <ScreenTemplate title={t('cash.title')} subtitle={t('cash.subtitle')} onBack={navigation.goBack}>
        <ActivityIndicator color={variable.color.primary} />
      </ScreenTemplate>
    );
  }

  if (cash.loadError && !cash.balances.length) {
    return (
      <ScreenTemplate
        title={t('cash.title')}
        onBack={navigation.goBack}
        footer={<Button title={t('web.retry')} variant="bordered" onPress={() => cash.loadBalances()} />}>
        <EmptyState title={errorMessage(cash.loadError)} />
      </ScreenTemplate>
    );
  }

  return (
    <>
      <ScreenTemplate
        title={t('cash.title')}
        subtitle={t('cash.subtitle')}
        onBack={navigation.goBack}
        refreshing={cash.refreshing}
        onRefresh={cash.onRefresh}>
        {cash.balances.length ? (
          cash.balances.map(resident => (
            <Pressable
              key={resident.address}
              onPress={() => cash.openResident(resident)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.residentCard, pressed && styles.pressed]}>
              <View style={styles.residentHeading}>
                <View style={styles.residentIcon}>
                  <Building2 size={Metrics.icon.sm} color={variable.color.primary} />
                </View>
                <View style={styles.flex}>
                  <Text style={labelStyles.normalDarkLabel700} numberOfLines={1}>
                    {resident.residentName}
                  </Text>
                  <Text style={labelStyles.tinyGray15Label400}>{t('cash.remainingBalance')}</Text>
                </View>
                <View style={styles.amountWrap}>
                  <Text style={labelStyles.normalPrimaryLabel700}>{formatRupiah(resident.balanceRp)}</Text>
                </View>
                <ChevronRight size={Metrics.icon.sm} color={variable.color.hint} />
              </View>
              <View style={styles.summaryRow}>
                <Text style={labelStyles.tinyGray15Label400}>
                  {t('cash.earned')}: {formatRupiah(resident.earnedRp)}
                </Text>
                <Text style={labelStyles.tinyGray15Label400}>
                  {t('cash.paid')}: {formatRupiah(resident.paidRp)}
                </Text>
              </View>
            </Pressable>
          ))
        ) : (
          <EmptyState
            icon={Banknote}
            title={t('cash.noResidents')}
            description={t('cash.noResidentsDesc')}
            fill
          />
        )}
      </ScreenTemplate>

      <BottomSheet
        visible={Boolean(cash.selectedResident)}
        onClose={cash.closeResident}
        dismissable={!cash.saving}
        title={cash.selectedResident?.residentName}
        footer={
          cash.history?.balanceRp > 0 ? (
            <Button
              title={t('cash.recordPayment')}
              onPress={cash.recordPayment}
              isActive={canRecord && !cash.saving && !cash.historyLoading}
              showSpinner={cash.saving}
            />
          ) : null
        }>
        {cash.historyLoading ? (
          <ActivityIndicator color={variable.color.primary} />
        ) : cash.historyError ? (
          <View>
            <EmptyState title={errorMessage(cash.historyError)} />
            <Button
              title={t('web.retry')}
              variant="bordered"
              onPress={() => cash.loadHistory(cash.selectedResident)}
            />
          </View>
        ) : cash.history ? (
          <>
            <View style={styles.balanceSummary}>
              <View style={styles.summaryItem}>
                <Text style={labelStyles.tinyGray15Label400}>{t('cash.earned')}</Text>
                <Text style={labelStyles.smallDarkLabel600}>{formatRupiah(cash.history.earnedRp)}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={labelStyles.tinyGray15Label400}>{t('cash.paid')}</Text>
                <Text style={labelStyles.smallDarkLabel600}>{formatRupiah(cash.history.paidRp)}</Text>
              </View>
              <View style={styles.summaryItem}>
                <Text style={labelStyles.tinyGray15Label400}>{t('cash.stillOwed')}</Text>
                <Text style={labelStyles.smallPrimaryLabel700}>{formatRupiah(cash.history.balanceRp)}</Text>
              </View>
            </View>
            {cash.history.balanceRp > 0 ? (
              <>
                <TextField
                  label={t('cash.paymentAmount')}
                  value={cash.paymentAmount}
                  onChangeText={setCappedPaymentAmount}
                  keyboardType="number-pad"
                  placeholder="0"
                  maxLength={String(maxPaymentRp).length}
                  editable={!cash.saving}
                />
                <Text style={labelStyles.tinyGray15Label400}>
                  {t('cash.maximumPayment', { amount: formatRupiah(maxPaymentRp) })}
                </Text>
                <Gap height={Metrics.spacing.sm} />
                <TextField
                  label={t('cash.noteOptional')}
                  value={cash.paymentNote}
                  onChangeText={cash.setPaymentNote}
                  placeholder={t('cash.noteHint')}
                  maxLength={240}
                  multiline
                  inputStyle={styles.multiline}
                  textAlignVertical="top"
                  editable={!cash.saving}
                />
              </>
            ) : (
              <Text style={labelStyles.smallGray15Label400}>{t('cash.fullyPaid')}</Text>
            )}
            <Gap height={Metrics.spacing.lg} />
            <View style={styles.historyHeading}>
              <Clock3 size={Metrics.icon.sm} color={variable.color.primary} />
              <Text style={labelStyles.normalDarkLabel700}>{t('cash.paymentHistory')}</Text>
            </View>
            {!cash.history.payments.length ? (
              <Text style={labelStyles.smallGray15Label400}>{t('cash.noPayments')}</Text>
            ) : (
              cash.history.payments.map(payment => (
                <View key={payment.id} style={styles.paymentRow}>
                  <View style={styles.flex}>
                    <Text style={labelStyles.smallDarkLabel600}>
                      {payment.kind === 'PAYMENT' ? t('cash.cashPayment') : t('cash.adjustment')}
                    </Text>
                    <Text style={labelStyles.tinyGray15Label400}>{formatDate(payment.createdAt)}</Text>
                    {payment.note ? <Text style={labelStyles.tinyGray15Label400}>{payment.note}</Text> : null}
                  </View>
                  <Text style={payment.amountRp < 0 ? labelStyles.smallOrangeLabel500 : labelStyles.smallDarkLabel600}>
                    {payment.amountRp < 0 ? '-' : payment.kind === 'ADJUSTMENT' ? '+' : ''}
                    {formatRupiah(Math.abs(payment.amountRp))}
                  </Text>
                </View>
              ))
            )}
          </>
        ) : null}
      </BottomSheet>
    </>
  );
};

export default BankCashPaymentsScreen;
