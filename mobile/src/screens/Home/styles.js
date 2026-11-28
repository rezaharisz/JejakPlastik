import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  balanceCard: {
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primary,
  },
  depositRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    marginBottom: Metrics.spacing.sm,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
  },
  pressed: {
    opacity: variable.buttonOpacity,
  },
  confirmLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    paddingVertical: Metrics.paddingVertical.inner,
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  confirmTotal: {
    borderBottomWidth: 0,
  },
  qrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  qrIcon: {
    width: Metrics.icon.xxl,
    height: Metrics.icon.xxl,
    borderRadius: Metrics.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.primarySoft,
  },
  flex: {
    flex: 1,
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  todayCard: {
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primary,
  },
  todayTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
  },
  typeCodeLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Metrics.spacing.xs,
    paddingVertical: Metrics.spacing.sm,
  },
  sheetButtons: {
    flexDirection: 'row',
    gap: Metrics.spacing.sm,
  },
});
