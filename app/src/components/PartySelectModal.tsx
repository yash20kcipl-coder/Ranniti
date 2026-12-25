import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
} from 'react-native';
import { Modal } from './Modal';
import toast from '../utils/toast';
import { SafeImage } from './SafeImage';
import { useLanguage } from '../languages';
import { RootState } from '../store/store';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { Theme, darkColors } from '../constants/theme';
import { useDispatch, useSelector } from 'react-redux';
import { PartyMasterItem } from '../store/reducers/master';
import { MaterialDesignIcons } from './MaterialDesignIcons';
import { fetchMasterPartiesAction } from '../store/actions/master';
import React, { memo, useCallback, useState, useMemo, useEffect } from 'react';

const ROW_HEIGHT = 56;

export interface PartySelectModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectParty: (partyId: string | null, partyName: string) => void;
  currentPartyId?: string | null;
  currentPartyName?: string | null;
  voterName?: string;
  title?: string;
  canEdit?: boolean;
}

interface PartyOptionRowProps {
  party: PartyMasterItem;
  isSelected: boolean;
  primaryColor: string;
  textColor: string;
  secondaryColor: string;
  dividerColor: string;
  selectedBg: string;
  onPress: (party: PartyMasterItem, isSelected: boolean) => void;
}

const PartyOptionRow = memo<PartyOptionRowProps>(({
  party,
  isSelected,
  primaryColor,
  textColor,
  secondaryColor,
  dividerColor,
  selectedBg,
  onPress,
}) => {
  const shortLabel = party.abbreviation || party.name;
  const showFullName = Boolean(party.abbreviation && party.name !== party.abbreviation);

  return (
    <TouchableOpacity
      style={[
        rowStyles.row,
        isSelected
          ? { backgroundColor: selectedBg, borderRadius: 10, borderBottomWidth: 0 }
          : { borderRadius: 0, borderBottomWidth: 1, borderBottomColor: dividerColor },
      ]}
      activeOpacity={0.7}
      onPress={() => onPress(party, isSelected)}
    >
      <View style={rowStyles.logoBox}>
        {party.symbolLogo ? (
          <SafeImage
            uri={party.symbolLogo}
            placeholderType="landscape"
            name={party.name}
            resizeMode="contain"
            style={rowStyles.logoImg}
            containerStyles={rowStyles.logoImg}
          />
        ) : (
          <MaterialDesignIcons
            name="flag"
            size={20}
            color={party.color || (isSelected ? primaryColor : secondaryColor)}
          />
        )}
      </View>

      <View style={rowStyles.infoCol}>
        <Text
          style={[
            rowStyles.mainText,
            {
              color: isSelected ? primaryColor : textColor,
              fontFamily: isSelected ? FontFamily.bold : FontFamily.medium,
            },
          ]}
          numberOfLines={1}
        >
          {shortLabel}
        </Text>
        {showFullName && (
          <Text
            style={[rowStyles.subText, { color: secondaryColor }]}
            numberOfLines={1}
          >
            {party.name}
          </Text>
        )}
      </View>

      {isSelected && (
        <MaterialDesignIcons name="check-circle" size={18} color={primaryColor} />
      )}
    </TouchableOpacity>
  );
});

export const PartySelectModal: React.FC<PartySelectModalProps> = ({
  visible,
  onClose,
  onSelectParty,
  currentPartyId,
  currentPartyName,
  canEdit = true,
}) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const { theme, styles } = useAppTheme(partySelectModalStyles);
  const isDark = theme.colors.background === darkColors.background;
  const [search, setSearch] = useState('');

  const parties: PartyMasterItem[] = useSelector(
    (state: RootState) => state.master.parties || []
  );

  // Hydrate master parties from API on open if not loaded
  useEffect(() => {
    if (visible && parties.length === 0) {
      dispatch(fetchMasterPartiesAction());
    }
  }, [visible, dispatch, parties.length]);

  // Clear search query on dismiss
  useEffect(() => {
    if (!visible) {
      setSearch('');
    }
  }, [visible]);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parties;
    return parties.filter(
      (p) =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.abbreviation && p.abbreviation.toLowerCase().includes(q))
    );
  }, [parties, search]);

  const undecidedLabel = t('undecidedIndependent') || 'Undecided';

  const handleSelect = useCallback(
    (partyId: string | null, partyName: string) => {
      if (!canEdit) {
        toast.error(
          t('noPermissionEditParty') ||
          'You do not have permission to change political party support'
        );
        return;
      }
      onSelectParty(partyId, partyName);
      onClose();
    },
    [canEdit, onClose, onSelectParty, t]
  );

  const handlePressParty = useCallback(
    (party: PartyMasterItem, isSelected: boolean) => {
      if (isSelected) {
        handleSelect(null, undecidedLabel);
      } else {
        handleSelect(party.id, party.abbreviation || party.name);
      }
    },
    [handleSelect, undecidedLabel]
  );

  const isIndependentSelected =
    !currentPartyId ||
    currentPartyId === 'null' ||
    currentPartyId === 'undefined' ||
    currentPartyName === 'Independent' ||
    currentPartyName === 'Undecided' ||
    currentPartyName === 'Independent / Undecided' ||
    currentPartyName === undecidedLabel ||
    !currentPartyName;

  const isPartySelected = useCallback(
    (party: PartyMasterItem) =>
      Boolean(currentPartyId) &&
      String(currentPartyId) !== 'null' &&
      String(currentPartyId) !== 'undefined' &&
      (String(currentPartyId) === String(party.id) ||
        Boolean(
          currentPartyName &&
          currentPartyName !== 'Independent' &&
          currentPartyName !== 'Undecided' &&
          currentPartyName !== 'Independent / Undecided' &&
          currentPartyName !== undecidedLabel &&
          (currentPartyName.toLowerCase() === (party.abbreviation || '').toLowerCase() ||
            currentPartyName.toLowerCase() === (party.name || '').toLowerCase())
        )),
    [currentPartyId, currentPartyName, undecidedLabel]
  );

  const primaryCol = theme.colors.primary;
  const searchBg = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';
  const dividerCol = isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9';
  const selectedBg = isDark ? 'rgba(59, 130, 246, 0.14)' : '#EFF6FF';
  const iconBadgeBg = isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9';

  const keyExtractor = useCallback((item: PartyMasterItem) => item.id, []);

  const renderItem = useCallback(
    ({ item }: { item: PartyMasterItem }) => (
      <PartyOptionRow
        party={item}
        isSelected={isPartySelected(item)}
        primaryColor={primaryCol}
        textColor={theme.colors.text}
        secondaryColor={theme.colors.textSecondary}
        dividerColor={dividerCol}
        selectedBg={selectedBg}
        onPress={handlePressParty}
      />
    ),
    [isPartySelected, primaryCol, theme.colors.text, theme.colors.textSecondary, dividerCol, selectedBg, handlePressParty]
  );

  const showUndecided = useMemo(() => {
    const q = search.trim().toLowerCase();
    return !q || 'independent'.includes(q) || 'undecided'.includes(q) || undecidedLabel.toLowerCase().includes(q);
  }, [search, undecidedLabel]);

  const listHeader = useMemo(() => {
    if (!showUndecided) return undefined;
    return (
      <TouchableOpacity
        style={[
          rowStyles.row,
          isIndependentSelected
            ? { backgroundColor: selectedBg, borderRadius: 10, borderBottomWidth: 0 }
            : { borderRadius: 0, borderBottomWidth: 1, borderBottomColor: dividerCol },
        ]}
        activeOpacity={0.7}
        onPress={() => handleSelect(null, undecidedLabel)}
      >
        <View
          style={[
            rowStyles.logoBox,
            { backgroundColor: isIndependentSelected ? selectedBg : iconBadgeBg, borderRadius: 8 },
          ]}
        >
          <MaterialDesignIcons
            name="flag-outline"
            size={18}
            color={isIndependentSelected ? primaryCol : theme.colors.textSecondary}
          />
        </View>
        <View style={rowStyles.infoCol}>
          <Text
            style={[
              rowStyles.mainText,
              {
                color: isIndependentSelected ? primaryCol : theme.colors.text,
                fontFamily: isIndependentSelected ? FontFamily.bold : FontFamily.medium,
              },
            ]}
            numberOfLines={1}
          >
            {undecidedLabel}
          </Text>
        </View>
        {isIndependentSelected && (
          <MaterialDesignIcons name="check-circle" size={18} color={primaryCol} />
        )}
      </TouchableOpacity>
    );
  }, [showUndecided, isIndependentSelected, selectedBg, dividerCol, iconBadgeBg, primaryCol, theme.colors.text, theme.colors.textSecondary, handleSelect, undecidedLabel]);

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.sheetHandleWrap}>
        <View
          style={[
            styles.sheetHandle,
            { backgroundColor: isDark ? '#475569' : '#CBD5E1' },
          ]}
        />
      </View>

      {parties.length > 5 && (
        <View style={styles.searchWrap}>
          <View style={[styles.searchBar, { backgroundColor: searchBg }]}>
            <MaterialDesignIcons
              name="search"
              size={16}
              color={theme.colors.textSecondary}
            />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t('search')}
              placeholderTextColor={theme.colors.textSecondary}
              style={[styles.searchInput, { color: theme.colors.text }]}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
            />
            {Boolean(search) && (
              <TouchableOpacity
                onPress={() => setSearch('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialDesignIcons
                  name="close-circle"
                  size={16}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      <FlatList
        data={filteredParties}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        initialNumToRender={16}
        maxToRenderPerBatch={16}
        windowSize={9}
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.flatList}
        contentContainerStyle={styles.flatListContent}
        ListEmptyComponent={
          Boolean(search) && !showUndecided ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {t('noSuggestionsFound') || 'No matching political parties found'}
              </Text>
            </View>
          ) : undefined
        }
      />
    </Modal>
  );
};

const rowStyles = StyleSheet.create({
  row: {
    height: ROW_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
  },
  logoBox: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  logoImg: {
    width: 32,
    height: 32,
    borderRadius: 0,
    backgroundColor: 'transparent',
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  mainText: {
    fontSize: rfValue(13),
  },
  subText: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(11),
  },
});

const partySelectModalStyles = (theme: Theme) =>
  StyleSheet.create({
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
    searchWrap: {
      paddingHorizontal: 12,
      paddingTop: 4,
      paddingBottom: 8,
    },
    searchBar: {
      flexDirection: 'row',
      alignItems: 'center',
      borderRadius: 10,
      paddingHorizontal: 12,
      height: 40,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontFamily: FontFamily.body,
      fontSize: rfValue(13),
      paddingVertical: 0,
    },
    flatList: {
      flexGrow: 0,
    },
    flatListContent: {
      paddingHorizontal: 10,
      paddingTop: 4,
      paddingBottom: 18,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 28,
    },
    emptyText: {
      fontFamily: FontFamily.medium,
      fontSize: rfValue(12.5),
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
  });
