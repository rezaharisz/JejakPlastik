import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  chip: {
    paddingHorizontal: Metrics.padding.inner,
    paddingVertical: Metrics.spacing.sm,
    borderRadius: Metrics.radius.circle,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  chipSelected: {
    backgroundColor: variable.color.primary,
    borderColor: variable.color.primary,
  },
});
