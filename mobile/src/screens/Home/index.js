import React from 'react';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Layers } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { useBusinessHome } from '../../hooks/home/useBusinessHome';
import constants from '../../utils/constants';
import { formatKg } from '../../utils/converter';
import { areaLabel } from '../../utils/region';
import ResidentHome from './ResidentHome';
import BusinessHome from './BusinessHome';

const ResidentHomeScreen = ({ profile }) => {
  const { t } = useTranslation();
  return (
    <ScreenTemplate
      title={t('common.hello', { name: profile.name })}
      subtitle={areaLabel(profile.area)}>
      <ResidentHome />
    </ScreenTemplate>
  );
};

const BusinessHomeScreen = ({ profile }) => {
  const { t } = useTranslation();
  const home = useBusinessHome();
  const footer =
    home.selectMode && home.selected.length >= 2 ? (
      <Button
        title={t('lot.mergeCount', { count: home.selected.length, weight: formatKg(home.selectedGrams) })}
        iconName={Layers}
        onPress={home.onMerge}
        showSpinner={home.merging}
        isActive={!home.merging}
      />
    ) : null;

  return (
    <ScreenTemplate
      title={t('common.hello', { name: profile.organizationName ?? profile.name })}
      subtitle={`${t(`common.role${roleKey(profile.role)}`)} · ${areaLabel(profile.area)}`}
      refreshing={home.isFetching}
      onRefresh={home.onRefresh}
      footer={footer}>
      <BusinessHome home={home} />
    </ScreenTemplate>
  );
};

const roleKey = role =>
  ({
    [constants.role.bankSampah]: 'BankSampah',
    [constants.role.pengepul]: 'Pengepul',
    [constants.role.recycler]: 'Recycler',
  })[role];

const HomeScreen = () => {
  const profile = useSelector(state => state.user.profile);
  return profile.role === constants.role.resident ? (
    <ResidentHomeScreen profile={profile} />
  ) : (
    <BusinessHomeScreen profile={profile} />
  );
};

export default HomeScreen;
