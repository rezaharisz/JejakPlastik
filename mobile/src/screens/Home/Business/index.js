import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import {
  Banknote,
  ChevronRight,
  Keyboard,
  Layers,
  PackageOpen,
  ScanLine,
  Tags,
} from 'lucide-react-native';
import { Button } from '../../../components/atoms/Button';
import { Gap } from '../../../components/atoms/Gap';
import { EmptyState } from '../../../components/molecules/EmptyState';
import { LotCard } from '../../../components/molecules/LotCard';
import { QrScannerModal } from '../../../components/organisms/QrScannerModal';
import { Routes } from '../../../navigators/config/routes';
import constants from '../../../utils/constants';
import { formatKg, formatRupiah } from '../../../utils/converter';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const BusinessHome = ({ home }) => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const role = useSelector(state => state.user.profile.role);
  const {
    myLots,
    waitingOnSender,
    activeLots,
    selectMode,
    selected,
    toggleSelectMode,
    toggleSelected,
    todayDeposits,
    summary,
  } = home;
  const sender = t(
    role === constants.role.recycler ? 'common.rolePengepul' : 'common.roleBankSampah',
  );
  const todayGrams = todayDeposits.reduce((s, d) => s + d.grams, 0);
  // One deposit can hold several plastic types (one row each, same transaction).
  const todayCount = new Set(todayDeposits.map(d => d.tx ?? d.lot)).size;
  const todayRp = todayDeposits.reduce((s, d) => s + d.amountRp, 0);

  return (
    <>
      {role === constants.role.bankSampah ? (
        <>
          {/* Today's tally; the full list lives in the Deposits tab. */}
          <Pressable
            onPress={() => navigation.navigate(Routes.DepositHistoryScreen)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.todayCard, pressed && styles.pressed]}>
            <View style={styles.todayTop}>
              <Text style={[labelStyles.smallLightLabel400, styles.flex]}>{t('home.today')}</Text>
              <Text style={labelStyles.smallLightLabel600}>{t('home.seeAll')}</Text>
              <ChevronRight size={Metrics.icon.sm} color={variable.color.light} />
            </View>
            <Text style={labelStyles.hugeLightLabel700}>
              {t('home.todayDeposits', { count: todayCount })} · {formatKg(todayGrams)}
            </Text>
            <Text style={labelStyles.tinyLightLabel400}>
              {t('home.todayPaid', { amount: formatRupiah(todayRp) })}
            </Text>
          </Pressable>
          <Gap height={Metrics.spacing.sm} />
          <Button title={t('home.newDeposit')} iconName={ScanLine} onPress={home.openScanner} />
          <Gap height={Metrics.spacing.sm} />
          <Pressable
            onPress={() => navigation.navigate(Routes.BankItemsScreen)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.catalogCard, pressed && styles.pressed]}>
            <View style={styles.catalogIcon}>
              <Tags size={Metrics.icon.md} color={variable.color.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={labelStyles.normalDarkLabel700}>{t('catalog.title')}</Text>
              <Text style={labelStyles.tinyGray15Label400}>{t('catalog.subtitle')}</Text>
            </View>
            <ChevronRight size={Metrics.icon.sm} color={variable.color.primary} />
          </Pressable>
          <Gap height={Metrics.spacing.sm} />
          <Pressable
            onPress={() => navigation.navigate(Routes.BankCashPaymentsScreen)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.catalogCard, pressed && styles.pressed]}>
            <View style={styles.catalogIcon}>
              <Banknote size={Metrics.icon.md} color={variable.color.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={labelStyles.normalDarkLabel700}>{t('cash.title')}</Text>
              <Text style={labelStyles.tinyGray15Label400}>{t('cash.subtitle')}</Text>
            </View>
            <ChevronRight size={Metrics.icon.sm} color={variable.color.primary} />
          </Pressable>
          <QrScannerModal
            visible={home.scannerOpen}
            onClose={home.closeScanner}
            onScanned={home.onScanned}
            title={t('home.scanMemberCard')}
            hint={t('home.scanMemberCardHint')}
          />
          <Gap height={Metrics.spacing.lg} />
        </>
      ) : (
        <>
          {/* Pengepul / recycler: today's tally; the full list lives in the Transactions tab. */}
          <Pressable
            onPress={() => navigation.navigate(Routes.HandoverHistoryScreen)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.todayCard, pressed && styles.pressed]}>
            <View style={styles.todayTop}>
              <Text style={[labelStyles.smallLightLabel400, styles.flex]}>{t('home.today')}</Text>
              <Text style={labelStyles.smallLightLabel600}>{t('home.seeAll')}</Text>
              <ChevronRight size={Metrics.icon.sm} color={variable.color.light} />
            </View>
            <Text style={labelStyles.hugeLightLabel700}>
              {t('home.received', { count: summary.received.count })} ·{' '}
              {formatKg(summary.received.grams)}
            </Text>
            <Text style={labelStyles.tinyLightLabel400}>
              {role === constants.role.recycler
                ? summary.recycled.count
                  ? t('home.recycledToday', {
                      count: summary.recycled.count,
                      weight: formatKg(summary.recycled.grams),
                    })
                  : t('home.recycledNone')
                : summary.handedOver.count
                  ? t('home.handedOver', {
                      count: summary.handedOver.count,
                      weight: formatKg(summary.handedOver.grams),
                    })
                  : t('home.handedOverNone')}
              {'  ·  '}
              {t('home.inStock', {
                count: summary.stock.count,
                weight: formatKg(summary.stock.grams),
              })}
            </Text>
          </Pressable>
          <Gap height={Metrics.spacing.sm} />
          <Button title={t('scan.scanHandoverQr')} iconName={ScanLine} onPress={home.openScanner} />
          <Pressable
            onPress={() => navigation.navigate(Routes.ScanScreen)}
            hitSlop={Metrics.spacing.sm}
            accessibilityRole="button"
            style={styles.typeCodeLink}>
            <Keyboard size={Metrics.icon.sm} color={variable.color.primary} />
            <Text style={labelStyles.smallPrimaryLabel600}>{t('home.typeCode')}</Text>
          </Pressable>
          <QrScannerModal
            visible={home.scannerOpen}
            onClose={home.closeScanner}
            onScanned={home.onScanned}
            title={t('scan.scanHandoverQr')}
            hint={t('scan.scanHandoverQrDesc', { sender })}
          />
          <Gap height={Metrics.spacing.md} />
        </>
      )}

      {waitingOnSender.length ? (
        <>
          <Text style={labelStyles.mediumDarkLabel700}>{t('home.waitingSender')}</Text>
          <Text style={labelStyles.smallGray15Label400}>{t('home.waitingSenderHint')}</Text>
          <Gap height={Metrics.spacing.sm} />
          {waitingOnSender.map(lot => (
            <LotCard
              key={lot.address}
              lot={lot}
              subtitle={t('home.fromHolder', { name: lot.holderName })}
              onPress={() => navigation.navigate(Routes.LotDetailScreen, { lot: lot.address })}
            />
          ))}
          <Gap height={Metrics.spacing.lg} />
        </>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={labelStyles.mediumDarkLabel700}>{t('common.lots')}</Text>
        {activeLots.length >= 2 ? (
          <Pressable onPress={toggleSelectMode} hitSlop={Metrics.spacing.sm} style={styles.inline}>
            <Layers size={Metrics.icon.sm} color={variable.color.primary} />
            <Text style={labelStyles.smallPrimaryLabel600}>
              {selectMode ? t('common.cancel') : t('lot.merge')}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {selectMode ? (
        <Text style={labelStyles.smallGray15Label400}>{t('lot.mergeHint')}</Text>
      ) : null}
      {selectMode && home.mixesMaterials ? (
        <Text style={labelStyles.smallOrangeLabel500}>{t('lot.mergeMixed')}</Text>
      ) : null}
      <Gap height={Metrics.spacing.sm} />

      {myLots.length === 0 ? (
        <EmptyState
          icon={PackageOpen}
          title={t('home.noLots')}
          description={t(
            role === constants.role.bankSampah ? 'home.noLotsBank' : 'home.noLotsOther',
          )}
          fill
        />
      ) : (
        myLots.map(lot => (
          <LotCard
            key={lot.address}
            lot={lot}
            selectable={selectMode && lot.status === constants.lotStatus.active}
            selected={selected.includes(lot.address)}
            subtitle={lot.offeredToName ? t('home.offeredTo', { name: lot.offeredToName }) : null}
            onPress={() =>
              selectMode
                ? toggleSelected(lot)
                : navigation.navigate(Routes.LotDetailScreen, { lot: lot.address })
            }
          />
        ))
      )}
    </>
  );
};

export default BusinessHome;
