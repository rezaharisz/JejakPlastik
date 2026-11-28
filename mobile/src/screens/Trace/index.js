import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Globe, ShieldCheck } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { EmptyState } from '../../components/molecules/EmptyState';
import { TraceNode } from '../../components/molecules/TraceNode';
import api, { traceUrl } from '../../api';
import { Routes } from '../../navigators/config/routes';
import { errorMessage } from '../../utils/errors';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

// mode 'origin': where this Lot came from (parents, down to the deposits).
// mode 'journey': where it went (merged/split into, and who holds it now). Residents use this.
const TraceScreen = ({ navigation, route }) => {
  const { t, i18n } = useTranslation();
  const { lot, mode = 'origin' } = route.params;
  const [tree, setTree] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setTree(await (mode === 'journey' ? api.journeyOf(lot) : api.traceLot(lot)));
    } catch (e) {
      setError(e);
    }
  }, [lot, mode]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const isJourney = mode === 'journey';

  return (
    <ScreenTemplate
      title={t(isJourney ? 'trace.whereTo' : 'trace.whereFrom')}
      subtitle={t(isJourney ? 'trace.journeyHint' : 'trace.originHint')}
      onBack={navigation.goBack}
      refreshing={refreshing}
      onRefresh={onRefresh}>
      {error ? (
        <EmptyState title={errorMessage(error)} />
      ) : !tree ? (
        <ActivityIndicator color={variable.color.primary} />
      ) : (
        <>
          <TraceNode node={tree} childrenKey={isJourney ? 'childLots' : 'parentLots'} highlight={lot} />
          <Gap height={Metrics.spacing.md} />
          <View style={styles.note}>
            <ShieldCheck size={Metrics.icon.md} color={variable.color.primary} />
            <Text style={[labelStyles.tinyDarkLabel400, styles.flex]}>{t('trace.honestNote')}</Text>
          </View>
          <Gap height={Metrics.spacing.md} />
          <Button
            title={t('trace.openPublicPage')}
            variant="light"
            size="small"
            iconName={Globe}
            onPress={() => navigation.navigate(Routes.WebViewScreen, { url: traceUrl(tree.code, i18n.language?.startsWith('id') ? 'id' : 'en'), title: tree.code })}
          />
        </>
      )}
    </ScreenTemplate>
  );
};

export default TraceScreen;
