import { StyleSheet } from 'react-native';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';

export default StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Metrics.padding.outer,
    backgroundColor: variable.color.primary,
  },
  tagline: {
    textAlign: 'center',
    opacity: 0.85,
  },
});
