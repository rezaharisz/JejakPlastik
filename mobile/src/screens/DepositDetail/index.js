import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { DepositReceipt } from '../../components/organisms/DepositReceipt';

// One past deposit, opened from the history: the same receipt as right after recording.
const DepositDetailScreen = ({ navigation, route }) => {
  const { t, i18n } = useTranslation();
  const { deposit } = route.params;
  const when = new Date(deposit.createdAt * 1000).toLocaleString(i18n.language, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <ScreenTemplate title={t('history.receipt')} onBack={navigation.goBack}>
      <DepositReceipt
        heading={when}
        lines={deposit.items}
        amountRp={deposit.amountRp}
        residentName={deposit.residentName}
        confirmedBy={deposit.confirmedBy}
        tx={deposit.tx}
      />
    </ScreenTemplate>
  );
};

export default DepositDetailScreen;
