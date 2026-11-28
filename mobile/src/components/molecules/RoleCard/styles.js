import { StyleSheet } from 'react-native';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';

export default StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Metrics.spacing.md,
    padding: Metrics.padding.inner,
    borderRadius: Metrics.radius.lg,
    borderWidth: 1,
    borderColor: variable.color.borderCard,
    backgroundColor: variable.color.light,
  },
  cardSelected: {
    borderColor: variable.color.primary,
    backgroundColor: variable.color.primarySoft,
  },
  iconWrap: {
    width: Metrics.icon.xxl,
    height: Metrics.icon.xxl,
    borderRadius: Metrics.radius.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: variable.color.primarySoft,
  },
  iconWrapSelected: {
    backgroundColor: variable.color.primary,
  },
  texts: {
    flex: 1,
  },
});
