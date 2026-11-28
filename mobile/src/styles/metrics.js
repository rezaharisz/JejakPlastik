import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

// Base guideline size (design based on iPhone 11 = width 375)
const guidelineBaseWidth = 375;
const guidelineBaseHeight = 812;

// scale => based on phone width
const scale = size => (width / guidelineBaseWidth) * size;
// verticalScale => based on phone height
const verticalScale = size => (height / guidelineBaseHeight) * size;
// moderateScale => based on average
const moderateScale = (size, factor = 0.5) => size + (scale(size) - size) * factor;

export const Metrics = {
  padding: {
    outer: moderateScale(16),
    inner: moderateScale(12),
  },

  paddingHorizontal: {
    outer: scale(16),
    inner: scale(12),
  },

  paddingVertical: {
    outer: verticalScale(12),
    inner: verticalScale(8),
  },

  spacing: {
    xs: scale(4),
    sm: scale(8),
    md: scale(16),
    lg: scale(24),
    xlg: scale(60),
  },

  radius: {
    sm: scale(4), // chips, small inputs
    md: scale(8), // default buttons, cards
    lg: scale(16), // bigger cards, modals
    xl: scale(32),
    circle: 99,
  },

  icon: {
    sm: moderateScale(18),
    md: moderateScale(20),
    lg: moderateScale(24),
    xl: moderateScale(32),
    xxl: moderateScale(50),
  },

  // Logo mark sizes (bottle height)
  logo: {
    sm: scale(40),
    md: scale(64),
    lg: scale(120),
  },

  // QR code sizes
  qr: {
    md: scale(200),
    lg: scale(260),
  },

  // Minimum tap target
  touchTarget: 44,

  fontSize: {
    mini: moderateScale(10),
    tiny: moderateScale(12),
    small: moderateScale(14),
    normal: moderateScale(16),
    medium: moderateScale(18),
    large: moderateScale(20),
    extraLarge: moderateScale(22),
    huge: moderateScale(24),
    extraHuge: moderateScale(32),
    doubleExtraHuge: moderateScale(64),
  },
};
