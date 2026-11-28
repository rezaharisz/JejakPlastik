import React, { useContext } from 'react';
import { Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { ChevronLeft } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// Page layout: safe area, title/subtitle, scrollable body (with optional pull-to-refresh) and a
// footer pinned to the bottom.
// With `onBack` the back button and title form a fixed header above the scroll (like scwms-app's
// HeaderBack); without it (tab screens) the title is a large heading that scrolls with the page.
const ScreenTemplate = ({
  title,
  subtitle,
  children,
  footer,
  scroll = true,
  onBack,
  refreshing = false,
  onRefresh,
}) => {
  // The app draws edge to edge, behind Android's navigation bar. Inside the tabs the tab bar already
  // sits above it; on other screens (onboarding, pushed pages) leave room for it at the bottom.
  const inTabs = useContext(BottomTabBarHeightContext) !== undefined;
  const insets = useSafeAreaInsets();
  const bottomInset = inTabs ? 0 : insets.bottom;
  const contentStyle = StyleSheet.flatten([styles.content, footer && styles.contentWithFooter]);
  // No footer: the page itself must end above the navigation bar.
  const bottomPad = { paddingBottom: contentStyle.paddingBottom + (footer ? 0 : bottomInset) };

  // Scrolls the focused input above the keyboard (same component scwms-app uses).
  const Body = scroll ? KeyboardAwareScrollView : View;
  const scrollProps = scroll
    ? {
        // With a footer below, the page only needs a small gap at the end, not a large one.
        // Must be one flat object: the keyboard-aware scroll view reads `.paddingBottom` from it
        // to add the keyboard height, and an array would reset the padding to 0.
        contentContainerStyle: { ...contentStyle, ...bottomPad },
        keyboardShouldPersistTaps: 'handled',
        enableOnAndroid: true,
        // Room below the focused field so hints/errors under it stay visible too.
        extraScrollHeight: Metrics.spacing.xlg * 2,
        showsVerticalScrollIndicator: false,
        refreshControl: onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[variable.color.primary]} />
        ) : undefined,
      }
    : {};

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {onBack ? (
        <View style={styles.header}>
          <Pressable
            onPress={onBack}
            style={styles.back}
            hitSlop={Metrics.spacing.sm}
            accessibilityRole="button"
            accessibilityLabel={title}>
            <ChevronLeft size={Metrics.icon.lg} color={variable.color.dark} />
            {title ? (
              <Text style={[labelStyles.largeDarkLabel700, styles.headerTitle]} numberOfLines={1}>
                {title}
              </Text>
            ) : null}
          </Pressable>
        </View>
      ) : null}
      <Body
        style={[styles.body, !scroll && contentStyle, !scroll && bottomPad]}
        {...scrollProps}>
        {title && !onBack ? <Text style={labelStyles.hugeDarkLabel700}>{title}</Text> : null}
        {subtitle ? <Text style={[labelStyles.smallGray15Label400, styles.subtitle]}>{subtitle}</Text> : null}
        {title && !onBack && !subtitle ? <View style={styles.titleGap} /> : null}
        {children}
      </Body>
      {footer ? (
        <View style={[styles.footer, { paddingBottom: Metrics.paddingVertical.outer + bottomInset }]}>{footer}</View>
      ) : null}
    </SafeAreaView>
  );
};

export { ScreenTemplate };
