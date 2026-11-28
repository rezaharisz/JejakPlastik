import { StyleSheet } from 'react-native';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Metrics.spacing.sm,
    paddingVertical: 2,
    borderRadius: Metrics.radius.circle,
  },
});
