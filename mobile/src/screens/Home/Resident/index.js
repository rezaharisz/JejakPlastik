import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Building2, ChevronRight, QrCode, Recycle, Wallet } from 'lucide-react-native';
import { MemberQrModal } from '../../../components/molecules/MemberQrModal';
import { Button } from '../../../components/atoms/Button';
import { Gap } from '../../../components/atoms/Gap';
import { Pill } from '../../../components/atoms/Pill';
import { BottomSheet } from '../../../components/molecules/BottomSheet';
import { EmptyState } from '../../../components/molecules/EmptyState';
import { useResidentHome } from '../../../hooks/home/useResidentHome';
import { Routes } from '../../../navigators/config/routes';
import { formatDate, formatKg, formatRupiah } from '../../../utils/converter';
import { MATERIAL_COLOR, materialLabel } from '../../../utils/lot';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const ResidentHome = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { balances, deposits, pending, busy, onConfirm, onReject } = useResidentHome();
  const name = useSelector(state => state.user.profile?.name);
  const address = useSelector(state => state.user.walletAddress);
  const [qrVisible, setQrVisible] = useState(false);
  const featuredBalance = balances.find(item => item.balanceRp > 0) ?? balances[0];

  return (
    <>
      <View style={styles.balanceCard}>
        <View style={styles.balanceHeading}>
          <View style={styles.balanceIcon}>
            <Wallet size={Metrics.icon.md} color={variable.color.primaryDark} />
          </View>
          <View style={styles.balanceCopy}>
            <Text style={labelStyles.normalLightLabel700}>{t('home.savingsTitle')}</Text>
            <Text style={labelStyles.tinyLightLabel400}>{t('home.balanceNote')}</Text>
          </View>
        </View>
        <Gap height={Metrics.spacing.xs} />
        {balances.length ? (
          <>
            <View key={featuredBalance.bank} style={[styles.bankBalanceEntry, styles.bankBalanceLast]}>
              <View style={styles.bankBalanceRow}>
                <View style={styles.bankName}>
                  <Building2 size={Metrics.icon.sm} color={variable.color.light} />
                  <Text
                    style={[labelStyles.smallLightLabel500, styles.bankNameText]}
                    numberOfLines={2}>
                    {featuredBalance.bankName}
                  </Text>
                </View>
                <View style={styles.owedAmount}>
                  <Text style={labelStyles.tinyLightLabel400}>{t('cash.stillOwed')}</Text>
                  <Text style={labelStyles.normalLightLabel700}>
                    {formatRupiah(featuredBalance.balanceRp)}
                  </Text>
                </View>
              </View>
              <Text style={labelStyles.tinyLightLabel400}>
                {t('home.balanceBreakdown', {
                  earned: formatRupiah(featuredBalance.earnedRp),
                  paid: formatRupiah(featuredBalance.paidRp),
                })}
              </Text>
            </View>
            {balances.length > 1 ? (
              <Pressable
                onPress={() => navigation.navigate(Routes.ResidentSavingsScreen)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.viewAllBalances, pressed && styles.pressed]}>
                <View style={styles.viewAllContent}>
                  <Text style={[labelStyles.smallLightLabel600, labelStyles.centerVerticalText]}>
                    {t('home.viewAllBalances')}
                  </Text>
                  <ChevronRight size={Metrics.icon.sm} color={variable.color.light} />
                </View>
              </Pressable>
            ) : null}
          </>
        ) : (
          <Text style={labelStyles.normalLightLabel600}>{t('home.noSavings')}</Text>
        )}
      </View>
      <Gap height={Metrics.spacing.sm} />
      <Pressable
        onPress={() => setQrVisible(true)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.qrRow, pressed && styles.pressed]}>
        <View style={styles.qrIcon}>
          <QrCode size={Metrics.icon.lg} color={variable.color.primary} />
        </View>
        <View style={styles.flex}>
          <Text style={labelStyles.normalDarkLabel700}>{t('home.memberCard')}</Text>
          <Text style={labelStyles.smallGray15Label400}>{t('home.memberCardHint')}</Text>
        </View>
        <ChevronRight size={Metrics.icon.md} color={variable.color.hint} />
      </Pressable>
      <MemberQrModal
        visible={qrVisible}
        onClose={() => setQrVisible(false)}
        name={name}
        address={address}
      />
      <Gap height={Metrics.spacing.lg} />

      <Text style={labelStyles.mediumDarkLabel700}>{t('home.myDeposits')}</Text>
      <Text style={labelStyles.smallGray15Label400}>{t('home.myDepositsHint')}</Text>
      <Gap height={Metrics.spacing.sm} />
      {deposits.length === 0 ? (
        <EmptyState
          icon={Recycle}
          title={t('home.noDeposits')}
          description={t('home.noDepositsDesc')}
          fill
        />
      ) : (
        deposits.map(d => (
          <Pressable
            key={d.lot}
            style={({ pressed }) => [styles.depositRow, pressed && styles.pressed]}
            onPress={() =>
              navigation.navigate(Routes.TraceScreen, { lot: d.lot, mode: 'journey' })
            }>
            <View style={styles.flex}>
              <View style={styles.inline}>
                <Text style={labelStyles.normalDarkLabel700}>{formatKg(d.grams)}</Text>
                <Pill
                  label={materialLabel(t, d.material, d.materialName)}
                  color={MATERIAL_COLOR[d.material]}
                />
              </View>
              <Text style={labelStyles.tinyGray15Label400}>
                {d.bankName} · {formatDate(d.createdAt)}
              </Text>
            </View>
            <Text style={labelStyles.normalPrimaryLabel700}>+{formatRupiah(d.amountRp)}</Text>
            <ChevronRight size={Metrics.icon.md} color={variable.color.hint} />
          </Pressable>
        ))
      )}

      <BottomSheet
        visible={Boolean(pending)}
        dismissable={false}
        title={t('deposit.confirmTitle')}
        footer={
          <View style={styles.sheetButtons}>
            <Button
              title={t('deposit.notMine')}
              variant="bordered"
              wrapperStyle={styles.flex}
              onPress={onReject}
              isActive={!busy}
              showSpinner={busy === 'reject'}
            />
            <Button
              title={t('common.confirm')}
              wrapperStyle={styles.flex}
              onPress={onConfirm}
              isActive={!busy}
              showSpinner={busy === 'confirm'}
            />
          </View>
        }>
        {pending ? (
          <>
            <Text style={labelStyles.smallGray15Label400}>
              {t('deposit.confirmDesc', { bank: pending.bankName })}
            </Text>
            {/* One line per plastic type; older servers send one material without `items`. */}
            {(pending.items ?? [{ ...pending.params, estimatedRp: pending.estimatedRp }]).map(
              item => (
                <View key={item.material} style={styles.confirmLine}>
                  <View style={styles.flex}>
                    <Text style={labelStyles.normalDarkLabel600}>
                      {materialLabel(t, item.material, item.materialName)}
                    </Text>
                    <Text style={labelStyles.smallGray15Label400}>{formatKg(item.grams)}</Text>
                  </View>
                  <Text style={labelStyles.normalDarkLabel600}>
                    {formatRupiah(item.estimatedRp)}
                  </Text>
                </View>
              ),
            )}
            <View style={[styles.confirmLine, styles.confirmTotal]}>
              <Text style={[labelStyles.normalDarkLabel700, styles.flex]}>
                {t('deposit.estimated')}
              </Text>
              <Text style={labelStyles.mediumPrimaryLabel700}>
                {formatRupiah(pending.estimatedRp)}
              </Text>
            </View>
          </>
        ) : null}
      </BottomSheet>
    </>
  );
};

export default ResidentHome;
