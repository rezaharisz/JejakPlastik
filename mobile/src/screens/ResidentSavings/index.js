import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react-native';
import api from '../../api';
import { Button } from '../../components/atoms/Button';
import { EmptyState } from '../../components/molecules/EmptyState';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { formatRupiah } from '../../utils/converter';
import { errorMessage } from '../../utils/errors';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const ResidentSavingsScreen = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const address = useSelector(state => state.user.walletAddress);
  const [balances, setBalances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      setError(null);
      try {
        setBalances(await api.residentBalances(address));
      } catch (loadError) {
        setError(loadError);
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [address],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  return (
    <ScreenTemplate
      title={t('home.savingsTitle')}
      onBack={navigation.goBack}
      refreshing={refreshing}
      onRefresh={onRefresh}>
      {loading && !balances.length ? (
        <ActivityIndicator color={variable.color.primary} />
      ) : error && !balances.length ? (
        <View>
          <EmptyState title={errorMessage(error)} />
          <Button title={t('web.retry')} variant="bordered" onPress={() => load()} />
        </View>
      ) : balances.length ? (
        balances.map(item => (
          <View key={item.bank} style={styles.balanceCard}>
            <View style={styles.balanceRow}>
              <View style={styles.bankName}>
                <Building2 size={Metrics.icon.sm} color={variable.color.primary} />
                <Text
                  style={[labelStyles.normalDarkLabel700, styles.bankNameText]}
                  numberOfLines={2}>
                  {item.bankName}
                </Text>
              </View>
              <View style={styles.owedAmount}>
                <Text style={labelStyles.tinyGray15Label400}>{t('cash.stillOwed')}</Text>
                <Text style={labelStyles.normalPrimaryLabel700}>
                  {formatRupiah(item.balanceRp)}
                </Text>
              </View>
            </View>
            <Text style={[labelStyles.smallGray15Label400, styles.breakdown]}>
              {t('home.balanceBreakdown', {
                earned: formatRupiah(item.earnedRp),
                paid: formatRupiah(item.paidRp),
              })}
            </Text>
          </View>
        ))
      ) : (
        <EmptyState title={t('home.noSavings')} fill />
      )}
      {error && balances.length ? (
        <Text style={[labelStyles.errorLabel, styles.loadError]}>{errorMessage(error)}</Text>
      ) : null}
    </ScreenTemplate>
  );
};

export default ResidentSavingsScreen;
