import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  flex: {
    flex: 1,
  },
  filterCard: {
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  dateFields: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
  },
  dateField: {
    flex: 1,
    gap: Metrics.spacing.xs,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.fieldBackground,
  },
  dateValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
  },
  rangeDivider: {
    width: Metrics.spacing.sm,
    height: 1,
    backgroundColor: variable.color.borderCard,
  },
  filterActions: {
    flexDirection: 'row',
    gap: Metrics.spacing.sm,
    marginTop: Metrics.spacing.xs,
  },
  resetButton: {
    flex: 1,
    minWidth: 0,
  },
  filterError: {
    marginTop: Metrics.spacing.xs,
    color: variable.color.warning,
    fontSize: Metrics.fontSize.tiny,
    fontFamily: 'Poppins-Medium',
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthButton: {
    width: Metrics.touchTarget,
    height: Metrics.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Metrics.radius.circle,
    backgroundColor: variable.color.primarySoft,
  },
  monthButtonDisabled: {
    opacity: variable.disabledOpacity,
  },
  calendar: {
    gap: Metrics.spacing.xs,
  },
  calendarRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  calendarCell: {
    flex: 1,
    minHeight: Metrics.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDay: {
    maxWidth: Metrics.touchTarget + 4,
    alignSelf: 'center',
    borderRadius: Metrics.radius.circle,
  },
  calendarDaySelected: {
    backgroundColor: variable.color.primary,
  },
  calendarDayDisabled: {
    opacity: variable.disabledOpacity,
  },
  calendarDayTextSelected: {
    color: variable.color.light,
  },
  calendarDayTextDisabled: {
    color: variable.color.hint,
  },
});
