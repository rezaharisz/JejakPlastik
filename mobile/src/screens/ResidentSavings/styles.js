import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  balanceCard: {
    padding: Metrics.padding.inner,
    marginBottom: Metrics.spacing.sm,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Metrics.spacing.md,
  },
  bankName: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.sm,
  },
  bankNameText: {
    flex: 1,
  },
  owedAmount: {
    alignItems: 'flex-end',
  },
  breakdown: {
    marginTop: Metrics.spacing.sm,
    paddingTop: Metrics.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: variable.color.borderCard,
  },
  loadError: {
    marginTop: Metrics.spacing.sm,
  },
});
