import React from 'react';
import { Text, Pressable, ActivityIndicator } from 'react-native';
import { useSelector } from 'react-redux';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import { Gap } from '../Gap';
import styles from './styles';

const Button = ({
  onPress,
  title,
  size = 'normal', // 'tiny' | 'small' | 'normal'
  backgroundColor = variable.color.primary,
  labelStyle,
  wrapperStyle,
  iconName, // Lucide component, e.g. iconName={ScanLine}
  iconSize = Metrics.icon.sm,
  iconColor,
  iconPosition = 'left', // 'left' | 'right'
  variant = 'filled', // 'filled' | 'light' | 'bordered'
  isActive = true,
  showSpinner = false,
}) => {
  const isLoading = useSelector(state => state.loading.isLoading);
  const isLoadingModal = useSelector(state => state.loading.isLoadingModal);
  const disabled = !isActive || isLoading || isLoadingModal;

  const variantStyle = {
    filled: { backgroundColor: isActive ? backgroundColor : variable.color.gray14 },
    light: { backgroundColor: variable.color.primarySoft },
    bordered: styles.bordered,
  }[variant];

  const defaultLabelStyle =
    variant === 'filled'
      ? size === 'normal'
        ? labelStyles.normalLightLabel600
        : labelStyles.smallLightLabel500
      : size === 'normal'
        ? labelStyles.normalPrimaryLabel600
        : labelStyles.smallPrimaryLabel500;

  const resolvedIconColor =
    iconColor ?? (variant === 'filled' ? variable.color.light : variable.color.primary);

  const icon = iconName ? React.createElement(iconName, { size: iconSize, color: resolvedIconColor }) : null;
  const label = (
    <Text style={[labelStyle || defaultLabelStyle, labelStyles.centerVerticalText]}>{title}</Text>
  );

  return (
    <Pressable
      style={({ pressed }) => [
        styles.base,
        styles[size],
        variantStyle,
        pressed && { opacity: variable.buttonOpacity },
        wrapperStyle,
      ]}
      onPress={onPress}
      disabled={disabled}>
      {showSpinner ? (
        <ActivityIndicator color={resolvedIconColor} />
      ) : iconPosition === 'right' ? (
        <>
          {label}
          {icon && <Gap width={Metrics.spacing.sm} />}
          {icon}
        </>
      ) : (
        <>
          {icon}
          {icon && <Gap width={Metrics.spacing.sm} />}
          {label}
        </>
      )}
    </Pressable>
  );
};

export { Button };
