import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { Modal } from '../../../components/Modal';
import { TranslationKeys } from '../../../languages/en';
import { Skeleton } from '../../../components/Skeleton';
import { SafeImage } from '../../../components/SafeImage';
import { formatPhoneNumber } from '../../../utils/phoneUtils';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalInfluencerForm } from '../../../components/ExternalInfluencerForm';

export interface InfluencerOption {
  id: string;
  name?: string;
  engName?: string;
  epicNo?: string;
  houseNo?: string;
  mobileNo?: string;
  avatar?: string;
  boothNumber?: number | string;
  isExternal?: boolean;
}

type Translate = (key: TranslationKeys) => string;

export const influencerName = (person: InfluencerOption): string =>
  person.engName || person.name || person.epicNo || '';

/** What tells two people with the same name apart. */
export const influencerDetails = (person: InfluencerOption, t: Translate): string =>
  [
    ...(person.isExternal
      ? [t('externalBadge'), person.mobileNo ? formatPhoneNumber(person.mobileNo) : '']
      : [person.epicNo]),
    person.boothNumber && `${t('booth')} ${person.boothNumber}`,
    person.houseNo && `${t('houseNo')} ${person.houseNo}`,
  ]
    .filter(Boolean)
    .join(', ');

interface InfluencerRowProps {
  item: InfluencerOption;
  isLinked: boolean;
  isLast: boolean;
  theme: Theme;
  t: Translate;
  onSelect: (id: string) => void;
}

const InfluencerRow = memo<InfluencerRowProps>(({
  item,
  isLinked,
  isLast,
  theme,
  t,
  onSelect,
}) => {
  const name = influencerName(item);
  const details = influencerDetails(item, t);

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: isLinked ? theme.colors.vegBackground : theme.colors.surface,
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <SafeImage
        uri={item.avatar}
        name={name}
        style={styles.avatar}
        placeholderType="avatar"
        containerStyles={styles.avatar}
      />
      <View style={styles.flex1}>
        <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
          {name}
        </Text>
        {Boolean(details) && (
          <Text style={[styles.details, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {details}
          </Text>
        )}
      </View>
      {isLinked ? (
        <View style={styles.linked}>
          <MaterialDesignIcons name="check-circle" size={18} color={theme.colors.primary} />
          <Text style={[styles.linkText, { color: theme.colors.primary }]}>{t('linked')}</Text>
        </View>
      ) : (
        <TouchableOpacity
          activeOpacity={0.75}
          accessibilityRole="button"
          onPress={() => onSelect(String(item.id))}
          accessibilityLabel={`${t('linkPerson')} ${name}`}
          style={[styles.linkButton, { backgroundColor: theme.colors.vegBackground }]}
        >
          <Text style={[styles.linkText, { color: theme.colors.primary }]}>{t('linkPerson')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

interface VoterInfluencerPickerModalProps {
  visible: boolean;
  title: string;
  people: InfluencerOption[];
  loading: boolean;
  /** A server search is running, so an empty list is not final yet */
  searching: boolean;
  boothId: string;
  selectedId: string;
  emptyText: string;
  t: Translate;
  theme: Theme;
  onClose: () => void;
  onRemove: () => void;
  onSearch: (text: string) => void;
  onSelect: (id: string) => void;
  /** Leave out when a new person cannot be created here, as for a family head */
  onCreated?: (person: InfluencerOption) => void;
}

export const VoterInfluencerPickerModal: React.FC<VoterInfluencerPickerModalProps> = ({
  visible,
  people,
  loading,
  searching,
  boothId,
  selectedId,
  emptyText,
  t,
  theme,
  onClose,
  onRemove,
  onSearch,
  onSelect,
  onCreated,
}) => {
  const [search, setSearch] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (visible) return;
    setSearch('');
    setIsCreating(false);
  }, [visible]);

  const matches = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return people;
    return people.filter((person) =>
      [person.engName, person.name, person.epicNo, person.mobileNo, person.houseNo].some((value) =>
        String(value ?? '').toLowerCase().includes(query)
      )
    );
  }, [people, search]);

  const handleChangeSearch = useCallback(
    (text: string) => {
      setSearch(text);
      onSearch(text);
    },
    [onSearch]
  );

  const keyExtractor = useCallback((item: InfluencerOption) => String(item.id), []);

  const renderPerson = useCallback(
    ({ item, index }: { item: InfluencerOption; index: number }) => (
      <InfluencerRow
        item={item}
        isLinked={String(item.id) === selectedId}
        isLast={index === matches.length - 1}
        theme={theme}
        t={t}
        onSelect={onSelect}
      />
    ),
    [selectedId, matches.length, theme, t, onSelect]
  );

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.sheetHandleWrap}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
      </View>

      {isCreating && onCreated ? (
        <View style={styles.formWrap}>
          <ExternalInfluencerForm
            boothId={boothId}
            searchText={search}
            onCreated={onCreated}
            onCancel={() => setIsCreating(false)}
          />
        </View>
      ) : (
        <>
          <View style={styles.searchWrap}>
            <View style={[styles.searchBox, { backgroundColor: theme.colors.inputBackground }]}>
              <MaterialDesignIcons name="search" size={16} color={theme.colors.textSecondary} />
              <TextInput
                value={search}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                placeholder={t('search')}
                placeholderTextColor={theme.colors.textSecondary}
                accessibilityLabel={t('search')}
                cursorColor={theme.colors.primary}
                style={[styles.searchInput, { color: theme.colors.text }]}
                onChangeText={handleChangeSearch}
              />
              {Boolean(search) && (
                <TouchableOpacity
                  onPress={() => handleChangeSearch('')}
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

          {loading || (searching && matches.length === 0) ? (
            <View style={styles.listContent}>
              {[0, 1, 2, 3].map((row) => (
                <View
                  key={row}
                  style={[
                    styles.row,
                    {
                      borderBottomWidth: row === 3 ? 0 : 1,
                      borderBottomColor: theme.colors.border,
                    },
                  ]}
                >
                  <Skeleton
                    width={listSize.avatar}
                    height={listSize.avatar}
                    borderRadius={listSize.avatar / 2}
                  />
                  <View style={styles.skeletonCol}>
                    <Skeleton width="55%" height={14} borderRadius={4} />
                    <Skeleton width="40%" height={12} borderRadius={4} />
                  </View>
                </View>
              ))}
            </View>
          ) : matches.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={[styles.empty, { color: theme.colors.textSecondary }]}>
                {search.trim() ? t('noMatchingPerson') : emptyText}
              </Text>
              {onCreated && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  onPress={() => setIsCreating(true)}
                  style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
                >
                  <MaterialDesignIcons name="plus" size={18} color="#FFFFFF" />
                  <Text style={[styles.linkText, styles.createText]}>{t('createInfluencerBtn')}</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <FlatList
              data={matches}
              keyExtractor={keyExtractor}
              renderItem={renderPerson}
              removeClippedSubviews={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.flatList}
              contentContainerStyle={styles.listContent}
            />
          )}

          {Boolean(selectedId) && (
            <TouchableOpacity
              onPress={onRemove}
              style={[styles.removeButton, { borderTopColor: theme.colors.border }]}
              accessibilityRole="button"
              activeOpacity={0.7}
            >
              <Text style={[styles.linkText, { color: theme.colors.error }]}>{t('removeLink')}</Text>
            </TouchableOpacity>
          )}
        </>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
    minWidth: 0,
  },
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
  formWrap: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 8,
  },
  searchBox: {
    gap: 8,
    height: 40,
    paddingHorizontal: 12,
    alignItems: 'center',
    flexDirection: 'row',
    borderRadius: 10,
  },
  searchInput: {
    ...detailText.body,
    flex: 1,
    paddingVertical: 0,
  },
  flatList: {
    flexGrow: 0,
  },
  listContent: {
    paddingBottom: 12,
  },
  row: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 11,
    alignItems: 'center',
    flexDirection: 'row',
  },
  avatar: {
    width: listSize.avatar,
    height: listSize.avatar,
    borderRadius: listSize.avatar / 2,
  },
  name: detailText.name,
  details: detailText.caption,
  skeletonCol: {
    flex: 1,
    gap: 5,
  },
  linked: {
    gap: 4,
    alignItems: 'center',
    flexDirection: 'row',
  },
  linkButton: {
    height: 34,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
  },
  linkText: detailText.bodyStrong,
  emptyWrap: {
    paddingHorizontal: 16,
    paddingVertical: 28,
    gap: 14,
  },
  empty: {
    ...detailText.body,
    textAlign: 'center',
  },
  createButton: {
    gap: 6,
    height: 42,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderRadius: 10,
  },
  createText: {
    color: '#FFFFFF',
  },
  removeButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: 1,
  },
});
