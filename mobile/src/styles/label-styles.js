import { StyleSheet } from 'react-native';
import variable from './variable';
import { Metrics } from './metrics';

const fontFamily = {
  400: 'Poppins-Regular',
  500: 'Poppins-Medium',
  600: 'Poppins-SemiBold',
  700: 'Poppins-Bold',
  800: 'Poppins-ExtraBold',
};

// Labels are generated for every size x color x weight, so names always follow
// `<size><Color>Label<weight>`, for example `smallDarkLabel500` or `normalPrimaryLabel700`.
// To add a color, add it here; it must exist in variable.color.
const LABEL_COLORS = {
  Dark: 'dark',
  Light: 'light',
  Primary: 'primary',
  PrimaryDark: 'primaryDark',
  Gray4: 'gray4',
  Gray15: 'gray15',
  Hint: 'hint',
  Red: 'red',
  Green: 'green',
  Orange: 'orange',
  Warning: 'warning',
};

const LABEL_WEIGHTS = ['400', '500', '600', '700', '800'];

const buildLabels = () => {
  const labels = {};
  Object.entries(Metrics.fontSize).forEach(([size, fontSize]) => {
    Object.entries(LABEL_COLORS).forEach(([colorName, colorKey]) => {
      LABEL_WEIGHTS.forEach(weight => {
        labels[`${size}${colorName}Label${weight}`] = {
          fontSize,
          color: variable.color[colorKey],
          fontWeight: weight,
          fontFamily: fontFamily[weight],
        };
      });
    });
  });
  return labels;
};

const labelStyles = StyleSheet.create({
  ...buildLabels(),

  // Other
  errorLabel: {
    color: variable.color.warning,
    fontSize: Metrics.fontSize.small,
    fontWeight: '400',
    fontFamily: fontFamily[400],
  },
  tagPrimary: {
    alignSelf: 'flex-start',
    paddingHorizontal: Metrics.spacing.sm,
    paddingVertical: 2,
    borderRadius: Metrics.radius.sm,
    backgroundColor: variable.color.primary,
  },
  tagSoft: {
    alignSelf: 'flex-start',
    paddingHorizontal: Metrics.spacing.sm,
    paddingVertical: 2,
    borderRadius: Metrics.radius.sm,
    backgroundColor: variable.color.primarySoft,
  },
  centerVerticalText: {
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  monospace: {
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
});

export default labelStyles;
