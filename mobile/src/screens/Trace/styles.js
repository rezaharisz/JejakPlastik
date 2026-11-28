import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  note: {
    flexDirection: 'row',
    gap: Metrics.spacing.sm,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.md,
    backgroundColor: variable.color.primarySoft,
  },
  flex: {
    flex: 1,
  },
});
