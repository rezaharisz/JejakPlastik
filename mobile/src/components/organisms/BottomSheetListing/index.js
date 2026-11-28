import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Keyboard, Pressable, Text, View } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetFlatList,
  BottomSheetModal,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Check, Search } from 'lucide-react-native';
import labelStyles from '../../../styles/label-styles';
import variable from '../../../styles/variable';
import { Metrics } from '../../../styles/metrics';
import styles from './styles';

// Searchable list in a bottom sheet (ported from scwms-app). Open with sheetRef.current.present().
//   itemKey: [field] or [field1, field2] shown as "field1 - field2"; itemHeader: small label above.
const BottomSheetListing = ({
  sheetRef,
  title,
  isSearchQuery = true,
  textQuery,
  onQueryTextChange,
  listItem,
  itemKey,
  itemHeader,
  onSelectItem,
  onClose,
  selectedKey, // optional: value of itemKey[0] to mark as selected
  loading = false,
  emptyText,
}) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const snapPoints = useMemo(() => ['50%', `${90 - insets.top / 8}%`], [insets.top]);
  const flatListRef = useRef(null);

  const renderBackdrop = useCallback(
    props => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} pressBehavior="close" />,
    [],
  );

  const [isOpen, setIsOpen] = useState(false);

  const handleSheetChange = useCallback(index => {
    setIsOpen(index >= 0);
    if (index >= 0) flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    Keyboard.dismiss();
    onClose?.();
  }, [onClose]);

  // BottomSheetModal does not handle the Android back button, so without this Back closes the
  // screen (or the app) behind the sheet. While the sheet is open, Back only closes the sheet.
  useEffect(() => {
    if (!isOpen) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      sheetRef.current?.dismiss();
      return true;
    });
    return () => sub.remove();
  }, [isOpen, sheetRef]);

  const handleSearchFocus = useCallback(() => sheetRef.current?.snapToIndex(1), [sheetRef]);

  const renderItem = useCallback(
    ({ item }) => {
      const selected = selectedKey != null && item[itemKey[0]] === selectedKey;
      return (
        <Pressable
          onPress={() => onSelectItem(item)}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
          <View style={styles.flex}>
            {itemHeader ? <Text style={labelStyles.tinyHintLabel500}>{item[itemHeader]}</Text> : null}
            <Text style={selected ? labelStyles.normalPrimaryLabel600 : labelStyles.normalDarkLabel400}>
              {itemKey.length > 1 ? `${item[itemKey[0]]} - ${item[itemKey[1]]}` : item[itemKey[0]]}
            </Text>
          </View>
          {selected ? <Check size={Metrics.icon.md} color={variable.color.primary} /> : null}
        </Pressable>
      );
    },
    [itemHeader, itemKey, onSelectItem, selectedKey],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={snapPoints}
      enablePanDownToClose
      enableDynamicSizing={false}
      onDismiss={handleClose}
      onChange={handleSheetChange}
      backdropComponent={renderBackdrop}
      handleIndicatorStyle={styles.handle}
      backgroundStyle={styles.background}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize">
      <View style={styles.stickyHeader}>
        <Text style={[labelStyles.mediumDarkLabel600, styles.title]}>{title}</Text>
        {isSearchQuery ? (
          <View style={styles.searchBox}>
            <Search color={variable.color.hint} size={Metrics.icon.sm} />
            <BottomSheetTextInput
              style={[labelStyles.normalDarkLabel400, styles.searchField]}
              value={textQuery}
              onChangeText={onQueryTextChange}
              onFocus={handleSearchFocus}
              placeholder={t('common.search')}
              placeholderTextColor={variable.color.hint}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        ) : null}
      </View>

      <BottomSheetFlatList
        ref={flatListRef}
        data={listItem}
        keyExtractor={(item, index) => String(item[itemKey[0]] ?? index)}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + Metrics.padding.outer }]}
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator style={styles.empty} color={variable.color.primary} />
          ) : (
            <Text style={[labelStyles.smallGray15Label400, styles.empty]}>{emptyText ?? t('common.noResults')}</Text>
          )
        }
      />
    </BottomSheetModal>
  );
};

export { BottomSheetListing };
