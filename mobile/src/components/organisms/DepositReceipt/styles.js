import { StyleSheet } from 'react-native';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  head: {
    alignItems: 'center',
    gap: Metrics.spacing.xs,
    marginTop: Metrics.spacing.lg,
    marginBottom: Metrics.spacing.lg,
  },
  note: {
    marginTop: Metrics.spacing.xs,
  },
});
