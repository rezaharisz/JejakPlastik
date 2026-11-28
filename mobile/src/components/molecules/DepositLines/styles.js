import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  card: {
    paddingHorizontal: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    paddingVertical: Metrics.paddingVertical.inner,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: variable.color.borderCard,
  },
  total: {
    borderTopWidth: 1,
    borderTopColor: variable.color.borderCard,
    marginTop: -1,
  },
  flex: {
    flex: 1,
  },
});
