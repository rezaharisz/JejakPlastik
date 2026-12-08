import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ChevronRight } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Gap } from '../../components/atoms/Gap';
import { DateRangeFilter } from '../../components/molecules/DateRangeFilter';
import { EmptyState } from '../../components/molecules/EmptyState';
import { useHandoverHistory } from '../../hooks/handover/useHandoverHistory';
import { errorMessage } from '../../utils/errors';
import { formatKg } from '../../utils/converter';
import { materialLabel } from '../../utils/lot';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const HandoverHistoryScreen = () => {
  const { t } = useTranslation();
  const h = useHandoverHistory();

  let body;
  if (!h.days && h.error) body = <EmptyState title={errorMessage(h.error)} fill />;
  else if (!h.days) body = <ActivityIndicator color={variable.color.primary} />;
  else if (!h.days.length) {
    body = <EmptyState icon={ArrowLeftRight} title={t('handovers.emptyRange')} description={t('handovers.emptyRangeDesc')} fill />;
  } else {
    body = h.days.map(day => {
      const inGrams = day.deposits.filter(r => r.direction === 'in').reduce((s, r) => s + r.grams, 0);
      const outGrams = day.deposits.filter(r => r.direction === 'out').reduce((s, r) => s + r.grams, 0);
      return (
        <View key={day.day} style={styles.day}>
          <View style={styles.dayHeader}>
            <Text style={[labelStyles.smallDarkLabel700, styles.flex]}>{day.title}</Text>
            <Text style={labelStyles.smallGray15Label500}>
              {[inGrams && `↓ ${formatKg(inGrams)}`, outGrams && `↑ ${formatKg(outGrams)}`].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <View style={styles.group}>
            {day.deposits.map((r, i) => {
              const incoming = r.direction === 'in';
              const Icon = incoming ? ArrowDownLeft : ArrowUpRight;
              // The receiver's scale is what counts; show the sender's number when they differ.
              const reweighed = r.declaredGrams && r.declaredGrams !== r.grams;
              return (
                <Pressable
                  key={r.id}
                  onPress={() => h.openLot(r)}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.row, i < day.deposits.length - 1 && styles.divider, pressed && styles.pressed]}>
                  <View style={[styles.icon, incoming ? styles.iconIn : styles.iconOut]}>
                    <Icon size={Metrics.icon.sm} color={incoming ? variable.color.primary : variable.color.orange} />
                  </View>
                  <View style={styles.flex}>
                    <View style={styles.titleLine}>
                      <Text style={[labelStyles.normalDarkLabel700, styles.flex]} numberOfLines={1}>
                        {t(incoming ? 'handovers.from' : 'handovers.to', { name: r.counterpartName ?? '-' })}
                      </Text>
                      <Text style={labelStyles.normalDarkLabel700}>{formatKg(r.grams)}</Text>
                    </View>
                    <Text style={labelStyles.smallGray15Label400} numberOfLines={1}>
                      {h.timeOf(r.createdAt)} · {r.material ? materialLabel(t, r.material, r.materialName) : '-'}
                    </Text>
                    <Text style={[labelStyles.tinyGray15Label400, labelStyles.monospace]}>{r.code}</Text>
                    {reweighed ? (
                      <Text style={labelStyles.tinyGray15Label400}>
                        {t('handovers.recorded', { weight: formatKg(r.declaredGrams) })}
                      </Text>
                    ) : null}
                  </View>
                  <ChevronRight size={Metrics.icon.md} color={variable.color.hint} />
                </Pressable>
              );
            })}
          </View>
        </View>
      );
    });
  }

  return (
    <ScreenTemplate title={t('handovers.title')} subtitle={t('handovers.subtitle')} refreshing={h.refreshing} onRefresh={h.onRefresh}>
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

export default HandoverHistoryScreen;
