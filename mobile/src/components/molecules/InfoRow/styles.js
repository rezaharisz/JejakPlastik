import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  row: {
    paddingVertical: Metrics.paddingVertical.inner,
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  last: {
    borderBottomWidth: 0,
  },
});
