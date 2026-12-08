import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Archive, ChevronDown, ChevronUp, Clock3, Plus, RotateCcw, Tags, Trash2 } from 'lucide-react-native';
import { ScreenTemplate } from '../../components/templates/ScreenTemplate';
import { Button } from '../../components/atoms/Button';
import { Gap } from '../../components/atoms/Gap';
import { TextField } from '../../components/atoms/TextField';
import { BottomSheet } from '../../components/molecules/BottomSheet';
import { EmptyState } from '../../components/molecules/EmptyState';
import api from '../../api';
import constants from '../../utils/constants';
import { errorMessage, showError, showSuccess } from '../../utils/errors';
import { formatRupiah } from '../../utils/converter';
import { MATERIAL_COLOR, MATERIAL_NUMBER } from '../../utils/lot';
import labelStyles from '../../styles/label-styles';
import variable from '../../styles/variable';
import { Metrics } from '../../styles/metrics';
import styles from './styles';

const signatureOf = items =>
  JSON.stringify(items.filter(item => !item.archived).map(item => [item.material, Number(item.rpPerKg), item.enabled]));

const draftOf = items => items.map(item => ({ ...item, rpPerKg: String(item.rpPerKg) }));
const normalizeName = name => String(name ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

const BankItemsScreen = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const bank = useSelector(state => state.user.walletAddress);
  const role = useSelector(state => state.user.profile?.role);
  const [items, setItems] = useState([]);
  const [baseline, setBaseline] = useState('');
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [creating, setCreating] = useState(false);
  const [removingItem, setRemovingItem] = useState(null);
  const [removing, setRemoving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const catalog = await api.bankPrices(bank);
      const next = draftOf(catalog.items);
      setItems(next);
      setBaseline(signatureOf(next));
    } catch (error) {
      setLoadError(error);
    } finally {
      setLoading(false);
    }
  }, [bank]);

  useEffect(() => {
    if (role === constants.role.bankSampah && bank) load();
    else setLoading(false);
  }, [bank, load, role]);

  const updateItem = (material, update) =>
    setItems(current => current.map(item => (item.material === material ? { ...item, ...update } : item)));
  const displayName = item =>
    item.name || t(`material.${item.material}.name`, { defaultValue: item.material });
  const activeItems = items.filter(item => !item.archived);
  const archivedItems = items.filter(item => item.archived);
  const normalizedNewName = normalizeName(newName);
  const duplicateItem = normalizedNewName
    ? items.find(item => normalizeName(displayName(item)) === normalizedNewName)
    : null;
  const suggestedItems =
    normalizedNewName.length >= 2
      ? items
          .filter(item => {
            const name = normalizeName(displayName(item));
            return name.includes(normalizedNewName) || normalizedNewName.includes(name);
          })
          .sort((left, right) => {
            const leftExact = normalizeName(displayName(left)) === normalizedNewName;
            const rightExact = normalizeName(displayName(right)) === normalizedNewName;
            return Number(rightExact) - Number(leftExact);
          })
          .slice(0, 4)
      : [];
  const enabledCount = activeItems.filter(item => item.enabled).length;
  const hasInvalidEnabledPrice = activeItems.some(item => {
    const price = Number(item.rpPerKg);
    return item.enabled && (!Number.isSafeInteger(price) || price <= 0 || price > 1_000_000_000);
  });
  const changed = Boolean(items.length) && signatureOf(items) !== baseline;
  const canSave = !loading && !saving && changed && enabledCount > 0 && !hasInvalidEnabledPrice;

  const save = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const saved = await api.saveBankPrices(
        bank,
        activeItems.map(item => ({
          material: item.material,
          rpPerKg: Number(item.rpPerKg),
          enabled: item.enabled,
        })),
      );
      const next = draftOf(saved.items);
      setItems(next);
      setBaseline(signatureOf(next));
      showSuccess(t('catalog.savedTitle'), t('catalog.savedDesc'));
    } catch (error) {
      showError(error);
    } finally {
      setSaving(false);
    }
  };

  const createMaterial = async () => {
    const price = Number(newPrice);
    if (
      !newName.trim() ||
      newName.trim().length > 40 ||
      duplicateItem ||
      !Number.isSafeInteger(price) ||
      price <= 0 ||
      price > 1_000_000_000
    ) {
      return;
    }
    setCreating(true);
    try {
      const created = await api.createBankMaterial(bank, newName.trim(), price);
      const next = draftOf(created.items);
      setItems(next);
      setBaseline(signatureOf(next));
      setAdding(false);
      setNewName('');
      setNewPrice('');
      showSuccess(t('catalog.addedTitle'), t('catalog.addedDesc'));
    } catch (error) {
      showError(error);
    } finally {
      setCreating(false);
    }
  };

  const removeMaterial = async () => {
    if (!removingItem || changed || removing) return;
    setRemoving(true);
    try {
      const result = await api.removeBankMaterial(bank, removingItem.material);
      const next = draftOf(result.items);
      setItems(next);
      setBaseline(signatureOf(next));
      setRemovingItem(null);
      showSuccess(t('catalog.removedTitle'), t('catalog.removedDesc'));
    } catch (error) {
      showError(error);
    } finally {
      setRemoving(false);
    }
  };

  const restoreMaterial = async material => {
    if (changed || saving) return;
    setSaving(true);
    try {
      const result = await api.restoreBankMaterial(bank, material);
      const next = draftOf(result.items);
      setItems(next);
      setBaseline(signatureOf(next));
      showSuccess(t('catalog.restoredTitle'), t('catalog.restoredDesc'));
    } catch (error) {
      showError(error);
    } finally {
      setSaving(false);
    }
  };

  const canCreate = Boolean(newName.trim()) && newName.trim().length <= 40 && !duplicateItem &&
    Number.isSafeInteger(Number(newPrice)) && Number(newPrice) > 0 && Number(newPrice) <= 1_000_000_000;

  const closeAddSheet = () => {
    if (creating) return;
    setAdding(false);
    setNewName('');
    setNewPrice('');
  };

  if (role !== constants.role.bankSampah) {
    return (
      <ScreenTemplate title={t('catalog.title')} onBack={navigation.goBack}>
        <EmptyState title={t('catalog.bankOnly')} />
      </ScreenTemplate>
    );
  }

  if (loading && !items.length) {
    return (
      <ScreenTemplate title={t('catalog.title')} onBack={navigation.goBack}>
        <ActivityIndicator color={variable.color.primary} />
      </ScreenTemplate>
    );
  }

  if (loadError && !items.length) {
    return (
      <ScreenTemplate
        title={t('catalog.title')}
        onBack={navigation.goBack}
        footer={<Button title={t('web.retry')} variant="bordered" onPress={load} />}>
        <EmptyState title={errorMessage(loadError)} />
      </ScreenTemplate>
    );
  }

  return (
    <ScreenTemplate
      title={t('catalog.title')}
      subtitle={t('catalog.subtitle')}
      onBack={navigation.goBack}
      footer={
        <View style={styles.footer}>
          <Text style={labelStyles.tinyGray15Label400}>
            {t('catalog.enabledCount', { count: enabledCount })}
          </Text>
          {enabledCount === 0 ? (
            <Text style={styles.validation}>{t('catalog.minimumActive')}</Text>
          ) : null}
          <Button
            title={t('catalog.save')}
            iconName={Tags}
            onPress={save}
            isActive={canSave}
            showSpinner={saving}
          />
        </View>
      }>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Tags size={Metrics.icon.lg} color={variable.color.primaryDark} />
        </View>
        <View style={styles.flex}>
          <Text style={labelStyles.normalLightLabel700}>{t('catalog.heroTitle')}</Text>
          <Text style={labelStyles.smallLightLabel400}>{t('catalog.heroHint')}</Text>
        </View>
      </View>
      {loadError ? (
        <Text style={[labelStyles.tinyGray15Label400, styles.loadWarning]}>
          {errorMessage(loadError)}
        </Text>
      ) : null}
      <Gap height={Metrics.spacing.md} />
      <View style={styles.note}>
        <Clock3 size={Metrics.icon.sm} color={variable.color.primary} />
        <Text style={[labelStyles.tinyGray15Label400, styles.flex]}>{t('catalog.futureOnly')}</Text>
      </View>
      <Gap height={Metrics.spacing.md} />

      <Button
        title={t('catalog.addType')}
        iconName={Plus}
        variant="light"
        onPress={() => setAdding(true)}
        isActive={!changed && !saving && !creating}
      />
      {changed ? (
        <Text style={[labelStyles.tinyGray15Label400, styles.actionHint]}>{t('catalog.saveBeforeManage')}</Text>
      ) : null}
      <Gap height={Metrics.spacing.md} />

      {activeItems.map(item => {
        const custom = item.material.startsWith('CUSTOM:');
        const color = MATERIAL_COLOR[item.material] ?? variable.color.gray15;
        const isExpanded = Boolean(expanded[item.material]);
        const history = item.history ?? [];

        return (
          <View key={item.material} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.materialMark, { backgroundColor: color }]}>
                <Text style={labelStyles.tinyLightLabel700}>
                  {custom ? '+' : MATERIAL_NUMBER[item.material] ?? item.material}
                </Text>
              </View>
              <View style={styles.flex}>
                <Text style={labelStyles.normalDarkLabel700}>
                  {item.name || t(`material.${item.material}.name`, { defaultValue: item.material })}
                </Text>
                <Text style={labelStyles.tinyGray15Label400}>
                  {t(item.archived ? 'catalog.removed' : item.enabled ? 'catalog.accepting' : 'catalog.paused')}
                </Text>
              </View>
              <Switch
                value={item.enabled}
                onValueChange={enabled => updateItem(item.material, { enabled })}
                disabled={saving}
                trackColor={{ true: variable.color.primary }}
                accessibilityLabel={t('catalog.toggleMaterial', {
                  material: item.name || t(`material.${item.material}.name`, { defaultValue: item.material }),
                })}
              />
              {custom ? (
                <Pressable
                  onPress={() => setRemovingItem(item)}
                  disabled={changed || saving || removing || (item.enabled && enabledCount <= 1)}
                  accessibilityRole="button"
                  accessibilityLabel={t('catalog.removeType', { material: item.name })}
                  style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
                  <Trash2 size={Metrics.icon.sm} color={variable.color.warning} />
                </Pressable>
              ) : null}
            </View>

            {!custom && !item.archived ? (
              <Text style={[labelStyles.tinyGray15Label400, styles.description]}>
                {t(`material.${item.material}.desc`, { defaultValue: '' })}
              </Text>
            ) : null}
            {custom && item.enabled && enabledCount <= 1 ? (
              <Text style={[labelStyles.tinyGray15Label400, styles.actionHint]}>{t('catalog.minimumActive')}</Text>
            ) : null}

            <Text style={labelStyles.smallDarkLabel500}>{t('catalog.pricePerKg')}</Text>
            <View style={[styles.priceField, (!item.enabled || item.archived) && styles.priceFieldDisabled]}>
              <Text style={labelStyles.normalGray15Label500}>Rp</Text>
              <TextInput
                value={item.rpPerKg}
                onChangeText={value =>
                  updateItem(item.material, { rpPerKg: value.replace(/\D/g, '').slice(0, 10) })
                }
                placeholder="0"
                placeholderTextColor={variable.color.hint}
                keyboardType="number-pad"
                maxLength={10}
                editable={!saving && !item.archived}
                style={[labelStyles.normalDarkLabel700, styles.priceInput]}
                accessibilityLabel={t('catalog.priceFor', {
                  material: item.name || t(`material.${item.material}.name`, { defaultValue: item.material }),
                })}
              />
              <Text style={labelStyles.smallGray15Label400}>/kg</Text>
            </View>
            {item.enabled && (!Number(item.rpPerKg) || Number(item.rpPerKg) > 1_000_000_000) ? (
              <Text style={styles.validation}>{t('catalog.invalidPrice')}</Text>
            ) : null}

            <Pressable
              onPress={() => setExpanded(current => ({ ...current, [item.material]: !isExpanded }))}
              accessibilityRole="button"
              accessibilityState={{ expanded: isExpanded }}
              style={({ pressed }) => [styles.historyToggle, pressed && styles.pressed]}>
              <Clock3 size={Metrics.icon.sm} color={variable.color.primary} />
              <Text style={[labelStyles.smallPrimaryLabel600, styles.flex]}>
                {t('catalog.history')}
              </Text>
              {history.length ? (
                <Text style={labelStyles.tinyGray15Label400}>
                  {t('catalog.historyCount', { count: history.length })}
                </Text>
              ) : null}
              {isExpanded ? (
                <ChevronUp size={Metrics.icon.sm} color={variable.color.primary} />
              ) : (
                <ChevronDown size={Metrics.icon.sm} color={variable.color.primary} />
              )}
            </Pressable>

            {isExpanded ? (
              <View style={styles.historyList}>
                {history.length ? (
                  history.map((change, index) => (
                    <View key={`${change.changedAt}-${index}`} style={styles.historyRow}>
                      <View style={[styles.historyDot, { backgroundColor: color }]} />
                      <View style={styles.flex}>
                        <Text style={labelStyles.smallDarkLabel500}>
                          {formatRupiah(change.rpPerKg)}/kg
                        </Text>
                        <Text style={labelStyles.tinyGray15Label400}>
                          {new Date(change.changedAt * 1000).toLocaleDateString(
                            i18n.language === 'id' ? 'id-ID' : 'en-US',
                            { day: 'numeric', month: 'short', year: 'numeric' },
                          )}
                          {' · '}
                          {t(change.archived ? 'catalog.removed' : change.enabled ? 'catalog.accepting' : 'catalog.paused')}
                        </Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={labelStyles.tinyGray15Label400}>{t('catalog.noHistory')}</Text>
                )}
              </View>
            ) : null}
          </View>
        );
      })}
      {archivedItems.length ? (
        <>
          <Gap height={Metrics.spacing.sm} />
          <View style={styles.archivedHeading}>
            <Archive size={Metrics.icon.sm} color={variable.color.gray15} />
            <Text style={labelStyles.smallDarkLabel600}>{t('catalog.removedTypes')}</Text>
          </View>
          <Text style={[labelStyles.tinyGray15Label400, styles.archivedHint]}>{t('catalog.removedHint')}</Text>
          {archivedItems.map(item => {
            const isExpanded = Boolean(expanded[item.material]);
            const history = item.history ?? [];
            return (
              <View key={item.material} style={[styles.card, styles.archivedCard]}>
                <View style={styles.cardHeader}>
                  <View style={[styles.materialMark, { backgroundColor: variable.color.gray15 }]}>
                    <Text style={labelStyles.tinyLightLabel700}>+</Text>
                  </View>
                  <View style={styles.flex}>
                    <Text style={labelStyles.normalDarkLabel700}>{item.name}</Text>
                    <Text style={labelStyles.tinyGray15Label400}>{t('catalog.removed')}</Text>
                  </View>
                  <Button
                    title={t('catalog.restore')}
                    size="small"
                    variant="light"
                    iconName={RotateCcw}
                    onPress={() => restoreMaterial(item.material)}
                    isActive={!changed && !saving}
                  />
                </View>
                <Text style={[labelStyles.smallGray15Label400, styles.archivedPrice]}>
                  {formatRupiah(Number(item.rpPerKg))}/kg
                </Text>
                <Pressable
                  onPress={() => setExpanded(current => ({ ...current, [item.material]: !isExpanded }))}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isExpanded }}
                  style={({ pressed }) => [styles.historyToggle, pressed && styles.pressed]}>
                  <Clock3 size={Metrics.icon.sm} color={variable.color.primary} />
                  <Text style={[labelStyles.smallPrimaryLabel600, styles.flex]}>{t('catalog.history')}</Text>
                  {history.length ? (
                    <Text style={labelStyles.tinyGray15Label400}>{t('catalog.historyCount', { count: history.length })}</Text>
                  ) : null}
                  {isExpanded ? (
                    <ChevronUp size={Metrics.icon.sm} color={variable.color.primary} />
                  ) : (
                    <ChevronDown size={Metrics.icon.sm} color={variable.color.primary} />
                  )}
                </Pressable>
                {isExpanded ? (
                  <View style={styles.historyList}>
                    {history.length ? (
                      history.map((change, index) => (
                        <View key={`${change.changedAt}-${index}`} style={styles.historyRow}>
                          <View style={[styles.historyDot, { backgroundColor: variable.color.gray15 }]} />
                          <View style={styles.flex}>
                            <Text style={labelStyles.smallDarkLabel500}>{formatRupiah(change.rpPerKg)}/kg</Text>
                            <Text style={labelStyles.tinyGray15Label400}>
                              {new Date(change.changedAt * 1000).toLocaleDateString(
                                i18n.language === 'id' ? 'id-ID' : 'en-US',
                                { day: 'numeric', month: 'short', year: 'numeric' },
                              )}
                              {' · '}
                              {t(change.archived ? 'catalog.removed' : change.enabled ? 'catalog.accepting' : 'catalog.paused')}
                            </Text>
                          </View>
                        </View>
                      ))
                    ) : (
                      <Text style={labelStyles.tinyGray15Label400}>{t('catalog.noHistory')}</Text>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </>
      ) : null}

      <BottomSheet
        visible={adding}
        title={t('catalog.addType')}
        onClose={closeAddSheet}
        dismissable={!creating}
        footer={
          <View style={styles.sheetActions}>
            <Button
              title={t('common.cancel')}
              variant="bordered"
              wrapperStyle={styles.flex}
              onPress={closeAddSheet}
              isActive={!creating}
            />
            <Button
              title={t('catalog.createType')}
              wrapperStyle={styles.flex}
              onPress={createMaterial}
              isActive={canCreate && !creating}
              showSpinner={creating}
            />
          </View>
        }>
        <Text style={[labelStyles.smallGray15Label400, styles.formHint]}>{t('catalog.addTypeHint')}</Text>
        <TextField
          label={t('catalog.typeName')}
          placeholder={t('catalog.typeNamePlaceholder')}
          value={newName}
          onChangeText={setNewName}
          maxLength={40}
          autoCapitalize="words"
          editable={!creating}
          error={duplicateItem ? t('catalog.duplicateName') : undefined}
        />
        {suggestedItems.length ? (
          <View style={styles.suggestions}>
            <Text style={labelStyles.tinyGray15Label400}>
              {t(duplicateItem ? 'catalog.existingMatch' : 'catalog.similarTypes')}
            </Text>
            {suggestedItems.map(item => (
              <View key={item.material} style={styles.suggestionRow}>
                <Text style={[labelStyles.smallDarkLabel500, styles.flex]}>{displayName(item)}</Text>
                <Text style={labelStyles.tinyGray15Label400}>
                  {t(item.archived ? 'catalog.removed' : item.enabled ? 'catalog.accepting' : 'catalog.paused')}
                </Text>
              </View>
            ))}
          </View>
        ) : null}
        <Gap height={Metrics.spacing.sm} />
        <TextField
          label={t('catalog.pricePerKg')}
          placeholder="0"
          value={newPrice}
          onChangeText={value => setNewPrice(value.replace(/\D/g, '').slice(0, 10))}
          keyboardType="number-pad"
          editable={!creating}
        />
      </BottomSheet>

      <BottomSheet
        visible={Boolean(removingItem)}
        title={t('catalog.removeTitle')}
        onClose={() => !removing && setRemovingItem(null)}
        dismissable={!removing}
        footer={
          <View style={styles.sheetActions}>
            <Button
              title={t('common.cancel')}
              variant="bordered"
              wrapperStyle={styles.flex}
              onPress={() => setRemovingItem(null)}
              isActive={!removing}
            />
            <Button
              title={t('catalog.remove')}
              wrapperStyle={styles.flex}
              backgroundColor={variable.color.warning}
              onPress={removeMaterial}
              isActive={!removing && !changed}
              showSpinner={removing}
            />
          </View>
        }>
        <Text style={labelStyles.smallGray15Label400}>
          {t('catalog.removeDesc', { material: removingItem?.name })}
        </Text>
      </BottomSheet>
    </ScreenTemplate>
  );
};

export default BankItemsScreen;
