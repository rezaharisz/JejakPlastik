import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  balanceCard: {
    padding: Metrics.padding.outer,
    borderRadius: Metrics.radius.lg,
    backgroundColor: variable.color.primary,
  },
  balanceHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  balanceCopy: {
    flex: 1,
    gap: Metrics.spacing.xs,
  },
  balanceIcon: {
    width: Metrics.icon.xl + Metrics.spacing.xs,
    height: Metrics.icon.xl + Metrics.spacing.xs,
    borderRadius: Metrics.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.secondary,
  },
  bankBalanceEntry: {
    paddingVertical: Metrics.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.2)',
  },
  bankBalanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Metrics.spacing.md,
    marginBottom: Metrics.spacing.xs,
  },
  bankBalanceLast: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  owedAmount: {
    alignItems: 'flex-end',
  },
  viewAllBalances: {
    marginTop: Metrics.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: Metrics.paddingVertical.outer,
  },
  viewAllContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Metrics.spacing.xs,
  },
  bankName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.xs,
  },
  bankNameText: {
    flex: 1,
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
  sheetButtons: {
    flexDirection: 'row',
    gap: Metrics.spacing.sm,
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
});
