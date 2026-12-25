import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Modal } from './Modal';
import { useLanguage } from '../languages';
import { darkColors } from '../constants/theme';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { BoothItem } from '../store/reducers/booths';
import { MaterialDesignIcons } from './MaterialDesignIcons';
import { BoothMasterItem, WardMasterItem } from '../store/reducers/master';

export type BoothOption = BoothItem | BoothMasterItem;

const ROW_HEIGHT = 58;

export interface BoothSelectModalProps<T extends BoothOption = BoothOption> {
  visible: boolean;
  onDismiss: () => void;
  booths: T[];
  wards?: WardMasterItem[];
  singleSelect?: boolean;
  selectedBoothId?: string;
  selectedBoothIds?: string[];
  showAllOption?: boolean;
  allOptionLabel?: string;
  totalCount?: number;
  loading?: boolean;
  onSelectBooth?: (booth: T | null) => void;
  onSelectBooths?: (boothIds: string[]) => void;
}

const isBoothInWard = (b: BoothOption, ward: WardMasterItem): boolean => {
  const bWardId = b.wardId !== undefined && b.wardId !== null ? String(b.wardId).trim().toLowerCase() : null;
  const bWardNum = b.wardNumber !== undefined && b.wardNumber !== null ? String(b.wardNumber).trim().toLowerCase() : null;
  const bWardName = b.wardName ? b.wardName.trim().toLowerCase() : null;

  const wardIdStr = String(ward.id).trim().toLowerCase();
  const wardNumStr = ward.wardNumber !== undefined && ward.wardNumber !== null ? String(ward.wardNumber).trim().toLowerCase() : null;
  const wardNameStr = ward.name ? ward.name.trim().toLowerCase() : null;

  if (bWardId && bWardId === wardIdStr) return true;
  if (wardNumStr && (bWardNum === wardNumStr || bWardId === wardNumStr)) return true;
  if (wardNameStr && (bWardName === wardNameStr || bWardId === wardNameStr)) return true;
  return false;
};

interface BoothRowProps {
  boothNumber?: number | string | null;
  name: string;
  metaText: string;
  totalVoters?: number;
  isSelected: boolean;
  singleSelect: boolean;
  primaryColor: string;
  textColor: string;
  secondaryColor: string;
  badgeBg: string;
  selectedBadgeBg: string;
  dividerColor: string;
  selectedBg: string;
  borderColor: string;
  onPress: () => void;
}

const BoothRow = memo<BoothRowProps>(({
  boothNumber,
  name,
  metaText,
  totalVoters,
  isSelected,
  singleSelect,
  primaryColor,
  textColor,
  secondaryColor,
  badgeBg,
  selectedBadgeBg,
  dividerColor,
  selectedBg,
  borderColor,
  onPress,
}) => (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={onPress}
    style={[
      rowStyles.row,
      isSelected
        ? { backgroundColor: selectedBg, borderRadius: 10, borderBottomWidth: 0 }
        : { borderRadius: 0, borderBottomWidth: 1, borderBottomColor: dividerColor },
    ]}
  >
    <View
      style={[
        rowStyles.numPill,
        { backgroundColor: isSelected ? selectedBadgeBg : badgeBg },
      ]}
    >
      <Text
        style={[
          rowStyles.number,
          { color: isSelected ? primaryColor : secondaryColor },
        ]}
        numberOfLines={1}
      >
        #{boothNumber ?? '—'}
      </Text>
    </View>

    <View style={rowStyles.infoCol}>
      <Text
        style={[
          rowStyles.name,
          {
            color: isSelected ? primaryColor : textColor,
            fontFamily: isSelected ? FontFamily.bold : FontFamily.medium,
          },
        ]}
        numberOfLines={1}
      >
        {name}
      </Text>
      {Boolean(metaText) && (
        <Text
          style={[rowStyles.meta, { color: secondaryColor }]}
          numberOfLines={1}
        >
          {metaText}
        </Text>
      )}
    </View>

    {typeof totalVoters === 'number' && totalVoters > 0 && (
      <Text
        style={[
          rowStyles.countText,
          { color: isSelected ? primaryColor : secondaryColor },
        ]}
      >
        {totalVoters.toLocaleString()}
      </Text>
    )}

    {singleSelect ? (
      isSelected && (
        <MaterialDesignIcons name="check-circle" size={18} color={primaryColor} />
      )
    ) : (
      <View
        style={[
          rowStyles.checkbox,
          {
            borderColor: isSelected ? primaryColor : borderColor,
            backgroundColor: isSelected ? primaryColor : 'transparent',
          },
        ]}
      >
        {isSelected && (
          <MaterialDesignIcons name="check" size={13} color="#FFFFFF" />
        )}
      </View>
    )}
  </TouchableOpacity>
));

export function BoothSelectModal<T extends BoothOption = BoothOption>({
  visible,
  onDismiss,
  booths = [],
  wards = [],
  singleSelect = true,
  selectedBoothId,
  selectedBoothIds = [],
  showAllOption = false,
  allOptionLabel,
  totalCount,
  loading = false,
  onSelectBooth,
  onSelectBooths,
}: BoothSelectModalProps<T>) {
  const { t } = useLanguage();
  const { theme } = useAppTheme();
  const isDark = theme.colors.background === darkColors.background;

  const [query, setQuery] = useState('');
  const [selectedWardId, setSelectedWardId] = useState('');
  const [tempSelectedIds, setTempSelectedIds] = useState<string[]>(selectedBoothIds);

  useEffect(() => {
    if (visible) {
      setQuery('');
      setSelectedWardId('');
      setTempSelectedIds(selectedBoothIds);
    }
  }, [visible, selectedBoothIds]);

  const wardCounts = useMemo(() => {
    const map = new Map<string, number>();
    if (!wards.length) return map;
    wards.forEach((w) => {
      const wId = String(w.id);
      let count = 0;
      for (const b of booths) {
        if (isBoothInWard(b, w)) count += 1;
      }
      map.set(wId, count);
    });
    return map;
  }, [booths, wards]);

  const selectedWardObj = useMemo(() => {
    if (!selectedWardId) return null;
    return wards.find((w) => String(w.id) === selectedWardId) || null;
  }, [wards, selectedWardId]);

  const filteredBooths = useMemo(() => {
    let list = booths;
    if (selectedWardObj) {
      list = list.filter((b) => isBoothInWard(b, selectedWardObj));
    }
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((b) => {
      const bNum = String(b.boothNumber ?? '').toLowerCase();
      const bName = (b.name || '').toLowerCase();
      const bWard = (b.wardName || (b.wardNumber ? `${t('ward')} ${b.wardNumber}` : '')).toLowerCase();
      const bLoc = (b.locationBuilding || '').toLowerCase();
      return (
        bNum.includes(q) ||
        bName.includes(q) ||
        bWard.includes(q) ||
        bLoc.includes(q)
      );
    });
  }, [booths, query, selectedWardObj, t]);

  const tempSelectedSet = useMemo(() => new Set(tempSelectedIds), [tempSelectedIds]);
  const activeSingleId = selectedBoothId || selectedBoothIds[0] || '';

  const areAllFilteredSelected = useMemo(
    () =>
      !singleSelect &&
      filteredBooths.length > 0 &&
      filteredBooths.every((b) => tempSelectedSet.has(String(b.id))),
    [singleSelect, filteredBooths, tempSelectedSet]
  );

  const handlePressRow = useCallback(
    (booth: T) => {
      const id = String(booth.id);
      if (singleSelect) {
        onSelectBooth?.(booth);
        onSelectBooths?.([id]);
        onDismiss();
        return;
      }
      setTempSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    },
    [singleSelect, onSelectBooth, onSelectBooths, onDismiss]
  );

  const handleSelectAllOption = useCallback(() => {
    onSelectBooth?.(null);
    onSelectBooths?.([]);
    onDismiss();
  }, [onSelectBooth, onSelectBooths, onDismiss]);

  const handleToggleAllFiltered = useCallback(() => {
    const filteredIds = filteredBooths.map((b) => String(b.id));
    if (areAllFilteredSelected) {
      const removeSet = new Set(filteredIds);
      setTempSelectedIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setTempSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  }, [filteredBooths, areAllFilteredSelected]);

  const handleApplyMulti = useCallback(() => {
    onSelectBooths?.(tempSelectedIds);
    onDismiss();
  }, [onSelectBooths, tempSelectedIds, onDismiss]);

  const primaryCol = theme.colors.primary;
  const textCol = theme.colors.text;
  const textMuted = theme.colors.textSecondary;
  const borderCol = theme.colors.border;
  const searchBg = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';
  const badgeBg = isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9';
  const selectedBadgeBg = isDark ? 'rgba(59, 130, 246, 0.24)' : '#DBEAFE';
  const dividerCol = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';
  const selectedBg = isDark ? 'rgba(59, 130, 246, 0.14)' : '#EFF6FF';
  const displayTotal = totalCount ?? booths.length;

  const keyExtractor = useCallback((item: T) => String(item.id), []);

  const renderItem = useCallback(
    ({ item }: { item: T }) => {
      const id = String(item.id);
      const isSelected = singleSelect ? id === activeSingleId : tempSelectedSet.has(id);
      const wardLabel = item.wardNumber
        ? `${t('ward')} ${item.wardNumber}`
        : item.wardName?.trim();
      const building = item.locationBuilding?.trim();
      const metaText = [wardLabel, building].filter(Boolean).join(' · ');

      return (
        <BoothRow
          boothNumber={item.boothNumber}
          name={item.name}
          metaText={metaText}
          totalVoters={item.totalVoters}
          isSelected={isSelected}
          singleSelect={singleSelect}
          primaryColor={primaryCol}
          textColor={textCol}
          secondaryColor={textMuted}
          badgeBg={badgeBg}
          selectedBadgeBg={selectedBadgeBg}
          dividerColor={dividerCol}
          selectedBg={selectedBg}
          borderColor={borderCol}
          onPress={() => handlePressRow(item)}
        />
      );
    },
    [singleSelect, activeSingleId, tempSelectedSet, t, primaryCol, textCol, textMuted, badgeBg, selectedBadgeBg, dividerCol, selectedBg, borderCol, handlePressRow]
  );

  const listHeader = useMemo(() => {
    if (!singleSelect || !showAllOption || query.trim() || selectedWardId) {
      return undefined;
    }
    const isAllSelected = !activeSingleId;
    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handleSelectAllOption}
        style={[
          rowStyles.row,
          isAllSelected
            ? { backgroundColor: selectedBg, borderRadius: 10, borderBottomWidth: 0 }
            : { borderRadius: 0, borderBottomWidth: 1, borderBottomColor: dividerCol },
        ]}
      >
        <View
          style={[
            rowStyles.numPill,
            { backgroundColor: isAllSelected ? selectedBadgeBg : badgeBg },
          ]}
        >
          <Text
            style={[
              rowStyles.number,
              { color: isAllSelected ? primaryCol : textMuted },
            ]}
            numberOfLines={1}
          >
            {t('all')}
          </Text>
        </View>
        <View style={rowStyles.infoCol}>
          <Text
            style={[
              rowStyles.name,
              {
                color: isAllSelected ? primaryCol : textCol,
                fontFamily: isAllSelected ? FontFamily.bold : FontFamily.medium,
              },
            ]}
            numberOfLines={1}
          >
            {allOptionLabel || t('allAssignedBooths')}
          </Text>
        </View>
        <Text style={[rowStyles.countText, { color: textMuted }]}>
          {displayTotal}
        </Text>
        {isAllSelected && (
          <MaterialDesignIcons name="check-circle" size={18} color={primaryCol} />
        )}
      </TouchableOpacity>
    );
  }, [singleSelect, showAllOption, query, selectedWardId, activeSingleId, handleSelectAllOption, selectedBg, dividerCol, selectedBadgeBg, badgeBg, primaryCol, textMuted, textCol, t, allOptionLabel, displayTotal]);

  return (
    <Modal visible={visible} position="bottom" onDismiss={onDismiss}>
      <View style={styles.sheetHandleWrap}>
        <View
          style={[
            styles.sheetHandle,
            { backgroundColor: isDark ? '#475569' : '#CBD5E1' },
          ]}
        />
      </View>

      {wards.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.wardScroll}
          contentContainerStyle={styles.wardScrollContent}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setSelectedWardId('')}
            style={[
              styles.wardChip,
              {
                backgroundColor: !selectedWardId ? primaryCol : searchBg,
              },
            ]}
          >
            <Text
              style={[
                styles.wardChipText,
                { color: !selectedWardId ? '#FFFFFF' : textMuted },
              ]}
            >
              {t('allWards') || 'All Wards'} ({booths.length})
            </Text>
          </TouchableOpacity>

          {wards.map((ward) => {
            const wId = String(ward.id);
            const active = selectedWardId === wId;
            return (
              <TouchableOpacity
                key={wId}
                activeOpacity={0.8}
                onPress={() => setSelectedWardId(active ? '' : wId)}
                style={[
                  styles.wardChip,
                  { backgroundColor: active ? primaryCol : searchBg },
                ]}
              >
                <Text
                  style={[
                    styles.wardChipText,
                    { color: active ? '#FFFFFF' : textMuted },
                  ]}
                >
                  {ward.name} ({wardCounts.get(wId) || 0})
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {booths.length > 5 && (
        <View style={styles.searchWrap}>
          <View style={[styles.searchBar, { backgroundColor: searchBg }]}>
            <MaterialDesignIcons name="search" size={16} color={textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('search')}
              placeholderTextColor={textMuted}
              style={[styles.searchInput, { color: textCol }]}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
            />
            {Boolean(query) && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialDesignIcons name="close-circle" size={16} color={textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {!singleSelect && filteredBooths.length > 0 && (
        <View style={styles.bulkRow}>
          <TouchableOpacity
            onPress={handleToggleAllFiltered}
            activeOpacity={0.7}
            style={styles.selectAllBtn}
          >
            <MaterialDesignIcons
              name={areAllFilteredSelected ? 'check-circle' : 'check-square'}
              size={15}
              color={primaryCol}
            />
            <Text style={[styles.selectAllText, { color: primaryCol }]}>
              {areAllFilteredSelected
                ? t('deselectAll') || 'Deselect All'
                : t('selectAll') || 'Select All'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        windowSize={9}
        data={filteredBooths}
        renderItem={renderItem}
        initialNumToRender={16}
        maxToRenderPerBatch={16}
        keyExtractor={keyExtractor}
        removeClippedSubviews={false}
        ListHeaderComponent={listHeader}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.flatList}
        contentContainerStyle={[
          styles.flatListContent,
          !singleSelect && styles.flatListContentMulti,
        ]}
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="small" color={primaryCol} />
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: textMuted }]}>
                {t('noBoothsFound') || 'No polling booths found'}
              </Text>
              {Boolean(query) && (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setQuery('')}
                  style={[styles.clearBtn, { borderColor: primaryCol }]}
                >
                  <Text style={[styles.clearBtnText, { color: primaryCol }]}>
                    {t('clearSearch')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )
        }
      />

      {!singleSelect && (
        <View style={[styles.footer, { borderTopColor: dividerCol }]}>
          <TouchableOpacity
            style={[styles.cancelBtn, { backgroundColor: searchBg }]}
            onPress={onDismiss}
            activeOpacity={0.8}
          >
            <Text style={[styles.cancelBtnText, { color: textMuted }]}>
              {t('cancel')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.applyBtn, { backgroundColor: primaryCol }]}
            onPress={handleApplyMulti}
            activeOpacity={0.85}
          >
            <Text style={styles.applyBtnText}>
              {t('done') || 'Done'} ({tempSelectedIds.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </Modal>
  );
}

export default BoothSelectModal;

const rowStyles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 10,
  },
  numPill: {
    minWidth: 44,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12),
    fontVariant: ['tabular-nums'],
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  name: {
    fontSize: rfValue(13),
  },
  meta: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(11),
  },
  countText: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11.5),
    fontVariant: ['tabular-nums'],
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const styles = StyleSheet.create({
  sheetHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  wardScroll: {
    flexGrow: 0,
    marginBottom: 6,
  },
  wardScrollContent: {
    paddingHorizontal: 12,
    gap: 6,
  },
  wardChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
  },
  wardChipText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
  },
  searchWrap: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 6,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.body,
    fontSize: rfValue(13),
    paddingVertical: 0,
  },
  bulkRow: {
    paddingHorizontal: 14,
    paddingBottom: 4,
    alignItems: 'flex-end',
  },
  selectAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  selectAllText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11.5),
  },
  flatList: {
    flexGrow: 0,
  },
  flatListContent: {
    paddingHorizontal: 10,
    paddingTop: 2,
    paddingBottom: 18,
  },
  flatListContentMulti: {
    paddingBottom: 8,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    gap: 10,
  },
  emptyText: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(12.5),
  },
  clearBtn: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11.5),
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
  },
  cancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13),
  },
  applyBtn: {
    flex: 2,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13),
    color: '#FFFFFF',
  },
});
