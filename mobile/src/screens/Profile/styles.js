import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  card: {
    paddingHorizontal: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  note: {
    marginTop: Metrics.spacing.sm,
    marginHorizontal: Metrics.spacing.xs,
  },
});
