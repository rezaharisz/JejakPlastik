import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Button } from '../../atoms/Button';
import { BottomSheet } from '../BottomSheet';
import { localDateKey, parseDateKey } from '../../../utils/deposit';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

const startOfMonth = date => new Date(date.getFullYear(), date.getMonth(), 1);
const shiftMonth = (date, amount) => new Date(date.getFullYear(), date.getMonth() + amount, 1);
const calendarWeeks = month => {
  const firstDay = startOfMonth(month);
  const leadingDays = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [
    ...Array(leadingDays).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
};

const DateRangeFilter = ({
  fromDate,
  toDate,
  onFromDateChange,
  onToDateChange,
  filterError,
  canApply,
  onApply,
  onReset,
}) => {
  const { t, i18n } = useTranslation();
  const [pickerField, setPickerField] = useState(null);
  const [visibleMonth, setVisibleMonth] = useState(startOfMonth(new Date()));
  const selectedDate = parseDateKey(pickerField === 'from' ? fromDate : toDate);
  const minDate = pickerField === 'to' ? parseDateKey(fromDate) : null;
  const maxDate = pickerField === 'from' ? parseDateKey(toDate) : null;
  const earliestDate = minDate ?? new Date(1900, 0, 1);
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Date(2024, 0, index + 1).toLocaleDateString(i18n.language, { weekday: 'short' }),
  );
  const weeks = calendarWeeks(visibleMonth);
  const canGoBack = shiftMonth(visibleMonth, -1) >= startOfMonth(earliestDate);
  const canGoForward = !maxDate || shiftMonth(visibleMonth, 1) <= startOfMonth(maxDate);
  const showPicker = field => {
    const date = parseDateKey(field === 'from' ? fromDate : toDate) ?? new Date();
    setVisibleMonth(startOfMonth(date));
    setPickerField(field);
  };
  const chooseDate = date => {
    const value = localDateKey(date);
    if (pickerField === 'from') onFromDateChange(value);
    else onToDateChange(value);
    setPickerField(null);
  };
  const dateLabel = value =>
    parseDateKey(value).toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <>
      <View style={styles.filterCard}>
        <View style={styles.dateFields}>
          <Pressable
            onPress={() => showPicker('from')}
            accessibilityRole="button"
            accessibilityLabel={`${t('history.fromDate')}: ${dateLabel(fromDate)}`}
            style={({ pressed }) => [styles.dateField, pressed && styles.pressed]}>
            <Text style={labelStyles.tinyGray15Label400}>{t('history.fromDate')}</Text>
            <View style={styles.dateValue}>
              <Text style={[labelStyles.smallDarkLabel700, styles.flex]}>{dateLabel(fromDate)}</Text>
              <CalendarDays size={Metrics.icon.sm} color={variable.color.primary} />
            </View>
          </Pressable>
          <View style={styles.rangeDivider} />
          <Pressable
            onPress={() => showPicker('to')}
            accessibilityRole="button"
            accessibilityLabel={`${t('history.toDate')}: ${dateLabel(toDate)}`}
            style={({ pressed }) => [styles.dateField, pressed && styles.pressed]}>
            <Text style={labelStyles.tinyGray15Label400}>{t('history.toDate')}</Text>
            <View style={styles.dateValue}>
              <Text style={[labelStyles.smallDarkLabel700, styles.flex]}>{dateLabel(toDate)}</Text>
              <CalendarDays size={Metrics.icon.sm} color={variable.color.primary} />
            </View>
          </Pressable>
        </View>
        {filterError ? <Text style={styles.filterError}>{t(filterError)}</Text> : null}
        <View style={styles.filterActions}>
          <Button
            title={t('history.applyDateFilter')}
            onPress={onApply}
            isActive={canApply}
            wrapperStyle={styles.flex}
          />
          <Button
            title={t('history.lastThreeDays')}
            onPress={onReset}
            variant="light"
            wrapperStyle={styles.resetButton}
          />
        </View>
      </View>
      <BottomSheet
        visible={Boolean(pickerField)}
        title={t(pickerField === 'from' ? 'history.fromDate' : 'history.toDate')}
        onClose={() => setPickerField(null)}
        footer={
          <Button
            title={t('common.cancel')}
            variant="bordered"
            onPress={() => setPickerField(null)}
          />
        }>
        <View style={styles.calendarHeader}>
          <Pressable
            onPress={() => setVisibleMonth(month => shiftMonth(month, -1))}
            disabled={!canGoBack}
            accessibilityRole="button"
            accessibilityLabel={t('history.previousMonth')}
            style={[styles.monthButton, !canGoBack && styles.monthButtonDisabled]}>
            <ChevronLeft size={Metrics.icon.md} color={canGoBack ? variable.color.primary : variable.color.hint} />
          </Pressable>
          <Text style={labelStyles.normalDarkLabel700}>
            {visibleMonth.toLocaleDateString(i18n.language, { month: 'long', year: 'numeric' })}
          </Text>
          <Pressable
            onPress={() => setVisibleMonth(month => shiftMonth(month, 1))}
            disabled={!canGoForward}
            accessibilityRole="button"
            accessibilityLabel={t('history.nextMonth')}
            style={[styles.monthButton, !canGoForward && styles.monthButtonDisabled]}>
            <ChevronRight size={Metrics.icon.md} color={canGoForward ? variable.color.primary : variable.color.hint} />
          </Pressable>
        </View>
        <View style={styles.calendar}>
          <View style={styles.calendarRow}>
            {weekdays.map((day, index) => (
              <View key={`${day}-${index}`} style={styles.calendarCell}>
                <Text style={labelStyles.tinyGray15Label400}>{day}</Text>
              </View>
            ))}
          </View>
          {weeks.map((week, weekIndex) => (
            <View key={`week-${weekIndex}`} style={styles.calendarRow}>
              {week.map((date, dayIndex) => {
                if (!date) return <View key={`empty-${weekIndex}-${dayIndex}`} style={styles.calendarCell} />;
                const disabled = date < earliestDate || (maxDate && date > maxDate);
                const selected = selectedDate && localDateKey(date) === localDateKey(selectedDate);
                return (
                  <Pressable
                    key={localDateKey(date)}
                    onPress={() => chooseDate(date)}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={date.toLocaleDateString(i18n.language, {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                    accessibilityState={{ disabled, selected: Boolean(selected) }}
                    style={[
                      styles.calendarCell,
                      styles.calendarDay,
                      selected && styles.calendarDaySelected,
                      disabled && styles.calendarDayDisabled,
                    ]}>
                    <Text
                      style={[
                        labelStyles.smallDarkLabel500,
                        selected && styles.calendarDayTextSelected,
                        disabled && styles.calendarDayTextDisabled,
                      ]}>
                      {date.getDate()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </BottomSheet>
    </>
  );
};

export { DateRangeFilter };
