import React, { useCallback, useRef, useState } from 'react';
import { BackHandler, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { WebView } from 'react-native-webview';
import { ChevronLeft, RotateCw, WifiOff } from 'lucide-react-native';
import { Button } from '../../components/atoms/Button';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

// In-app browser for the links the app shows (Solana explorer, public trace page), so the user
// stays in JejakPlastik. params: { url, title? }. Back goes back inside the page first.
// Refresh is the header button (pull-to-refresh works on iOS only in react-native-webview).
const WebViewScreen = ({ navigation, route }) => {
  const { t } = useTranslation();
  const { url, title } = route.params;
  const web = useRef(null);
  const [pageTitle, setPageTitle] = useState(title ?? '');
  const [canGoBack, setCanGoBack] = useState(false);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!canGoBack) return false;
        web.current?.goBack();
        return true;
      });
      return () => sub.remove();
    }, [canGoBack]),
  );

  const loading = progress > 0 && progress < 1;
  const reload = () => {
    setFailed(false);
    web.current?.reload();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          onPress={navigation.goBack}
          hitSlop={Metrics.spacing.sm}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={styles.headerButton}>
          <ChevronLeft size={Metrics.icon.lg} color={variable.color.dark} />
        </Pressable>
        <Text style={[labelStyles.largeDarkLabel700, styles.title]} numberOfLines={1}>
          {title || pageTitle}
        </Text>
        <Pressable
          onPress={reload}
          hitSlop={Metrics.spacing.sm}
          accessibilityRole="button"
          accessibilityLabel={t('web.refresh')}
          style={styles.headerButton}>
          <RotateCw size={Metrics.icon.md} color={loading ? variable.color.hint : variable.color.dark} />
        </Pressable>
      </View>
      <View style={styles.progressTrack}>
        {loading ? <View style={[styles.progressBar, { width: `${Math.max(progress, 0.1) * 100}%` }]} /> : null}
      </View>

      {failed ? (
        <View style={styles.failed}>
          <WifiOff size={Metrics.icon.xxl} color={variable.color.hint} />
          <Text style={[labelStyles.normalDarkLabel600, styles.center]}>{t('web.failed')}</Text>
          <Button
            title={t('web.retry')}
            size="small"
            iconName={RotateCw}
            onPress={reload}
          />
        </View>
      ) : null}
      <WebView
        ref={web}
        source={{ uri: url }}
        style={[styles.web, failed && styles.hidden]}
        onLoadProgress={e => setProgress(e.nativeEvent.progress)}
        onNavigationStateChange={s => {
          setCanGoBack(s.canGoBack);
          if (s.title && !s.title.startsWith('http')) setPageTitle(s.title);
        }}
        onError={() => setFailed(true)}
        setSupportMultipleWindows={false}
        pullToRefreshEnabled
        allowsBackForwardNavigationGestures
      />
    </SafeAreaView>
  );
};

export default WebViewScreen;
