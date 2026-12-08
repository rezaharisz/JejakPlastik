import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ReceiptText } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Gap } from '../../components/atoms/Gap';
import { DateRangeFilter } from '../../components/molecules/DateRangeFilter';
import { EmptyState } from '../../components/molecules/EmptyState';
import { useDepositHistory } from '../../hooks/deposit/useDepositHistory';
import { errorMessage } from '../../utils/errors';
import { formatKg, formatRupiah } from '../../utils/converter';
import { materialLabel } from '../../utils/lot';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const DepositHistoryScreen = () => {
  const { t } = useTranslation();
  const h = useDepositHistory();

  let body;
  if (!h.days && h.error) body = <EmptyState title={errorMessage(h.error)} fill />;
  else if (!h.days) body = <ActivityIndicator color={variable.color.primary} />;
  else if (!h.days.length) {
    body = <EmptyState icon={ReceiptText} title={t('history.empty')} description={t('history.emptyDesc')} fill />;
  } else {
    body = h.days.map(day => {
      const dayRp = day.deposits.reduce((s, d) => s + d.amountRp, 0);
      return (
        <View key={day.day} style={styles.day}>
          <View style={styles.dayHeader}>
            <Text style={[labelStyles.smallDarkLabel700, styles.flex]}>{day.title}</Text>
            <Text style={labelStyles.smallGray15Label500}>
              {t('home.todayDeposits', { count: day.deposits.length })} · {formatRupiah(dayRp)}
            </Text>
          </View>
          <View style={styles.group}>
            {day.deposits.map((d, i) => (
              <Pressable
                key={d.key}
                onPress={() => h.openDeposit(d)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.row, i < day.deposits.length - 1 && styles.divider, pressed && styles.pressed]}>
                <View style={styles.flex}>
                  <View style={styles.titleLine}>
                    <Text style={[labelStyles.normalDarkLabel700, styles.flex]} numberOfLines={1}>
                      {d.residentName}
                    </Text>
                    <Text style={labelStyles.normalDarkLabel700}>{formatRupiah(d.amountRp)}</Text>
                  </View>
                  <Text style={labelStyles.smallGray15Label400} numberOfLines={2}>
                    {h.timeOf(d.createdAt)} ·{' '}
                    {d.items.map(i2 => `${materialLabel(t, i2.material, i2.materialName)} ${formatKg(i2.grams)}`).join(' · ')}
                  </Text>
                </View>
                <ChevronRight size={Metrics.icon.md} color={variable.color.hint} />
              </Pressable>
            ))}
          </View>
        </View>
      );
    });
  }

  return (
    <ScreenTemplate title={t('history.title')} refreshing={h.refreshing} onRefresh={h.onRefresh}>
      <DateRangeFilter
        fromDate={h.fromDate}
        toDate={h.toDate}
        onFromDateChange={h.onFromDateChange}
        onToDateChange={h.onToDateChange}
        filterError={h.filterError}
        canApply={h.canApply}
        onApply={h.applyRange}
        onReset={h.resetRange}
      />
      <Gap height={Metrics.spacing.md} />
      {body}
    </ScreenTemplate>
  );
};

export default DepositHistoryScreen;
