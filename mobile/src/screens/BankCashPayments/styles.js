import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  flex: {
    flex: 1,
  },
  residentCard: {
    padding: Metrics.padding.inner,
    marginBottom: Metrics.spacing.sm,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  residentHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  residentIcon: {
    width: Metrics.icon.xl,
    height: Metrics.icon.xl,
    borderRadius: Metrics.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.primarySoft,
  },
  amountWrap: {
    alignItems: 'flex-end',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Metrics.spacing.sm,
    marginTop: Metrics.spacing.sm,
    paddingTop: Metrics.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: variable.color.borderCard,
  },
  balanceSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    marginBottom: Metrics.spacing.md,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.primarySoft,
  },
  summaryItem: {
    flex: 1,
    gap: Metrics.spacing.xs,
  },
  multiline: {
    minHeight: Metrics.touchTarget * 1.5,
    paddingTop: Metrics.spacing.sm,
  },
  historyHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
    marginBottom: Metrics.spacing.xs,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    paddingVertical: Metrics.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
});
