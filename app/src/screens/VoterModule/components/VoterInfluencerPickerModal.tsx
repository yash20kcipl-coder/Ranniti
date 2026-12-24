import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { MdFlatList } from '../../../components';
import { Theme } from '../../../constants/theme';
import { Modal } from '../../../components/Modal';
import { TranslationKeys } from '../../../languages/en';
import { Skeleton } from '../../../components/Skeleton';
import { SafeImage } from '../../../components/SafeImage';
import { ExternalInfluencerForm } from '../../../components/ExternalInfluencerForm';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { formatPhoneNumber } from '../../../utils/phoneUtils';

export interface InfluencerOption {
  id: string;
  name?: string;
  engName?: string;
  epicNo?: string;
  houseNo?: string;
  mobileNo?: string;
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
  title,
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

  const renderPerson = ({ item }: { item: InfluencerOption }) => {
    const isLinked = String(item.id) === selectedId;
    const name = influencerName(item);
    return (
      <View style={[styles.row, { borderBottomColor: theme.colors.border }]}>
        <SafeImage name={name} style={styles.avatar} placeholderType="avatar" containerStyles={styles.avatar} />
        <View style={styles.flex1}>
          <Text style={[styles.name, { color: theme.colors.text }]}>{name}</Text>
          <Text style={[styles.details, { color: theme.colors.textSecondary }]}>{influencerDetails(item, t)}</Text>
        </View>
        {isLinked ? (
          <View style={styles.linked}>
            <MaterialDesignIcons name="check" size={listSize.icon} color={theme.colors.primary} />
            <Text style={[styles.linkText, { color: theme.colors.primary }]}>{t('linked')}</Text>
          </View>
        ) : (
          <TouchableOpacity
            activeOpacity={0.7}
            accessibilityRole="button"
            onPress={() => onSelect(String(item.id))}
            accessibilityLabel={`${t('linkPerson')} ${name}`}
            style={[styles.linkButton, { backgroundColor: theme.colors.primary + '15' }]}
          >
            <Text style={[styles.linkText, { color: theme.colors.primary }]}>{t('linkPerson')}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (isCreating && onCreated) {
    return (
      <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.formCard}>
        <ExternalInfluencerForm
          boothId={boothId}
          searchText={search}
          onCreated={onCreated}
          onCancel={() => setIsCreating(false)}
        />
      </Modal>
    );
  }

  return (
    <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.card}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
        <TouchableOpacity
          onPress={onClose}
          style={styles.closeButton}
          accessibilityRole="button"
          accessibilityLabel={t('cancel')}
        >
          <MaterialDesignIcons name="close" size={22} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={[styles.searchBox, { backgroundColor: theme.colors.inputBackground }]}>
        <MaterialDesignIcons name="magnify" size={20} color={theme.colors.textSecondary} />
        <TextInput
          value={search}
          autoCorrect={false}
          accessibilityLabel={t('search')}
          cursorColor={theme.colors.primary}
          style={[styles.searchInput, { color: theme.colors.text }]}
          onChangeText={(text) => {
            setSearch(text);
            onSearch(text);
          }}
        />
      </View>

      <View style={styles.flex1}>
        {loading || (searching && matches.length === 0) ? (
          [0, 1, 2, 3].map((row) => <Skeleton key={row} height={48} style={styles.skeleton} />)
        ) : matches.length === 0 ? (
          <>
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
                <MaterialDesignIcons name="plus" size={20} color="#FFFFFF" />
                <Text style={[styles.linkText, styles.createText]}>{t('createInfluencerBtn')}</Text>
              </TouchableOpacity>
            )}
          </>
        ) : (
          <MdFlatList
            data={matches}
            renderItem={renderPerson}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            keyExtractor={(item: InfluencerOption) => String(item.id)}
          />
        )}
      </View>

      {Boolean(selectedId) && (
        <TouchableOpacity onPress={onRemove} style={styles.removeButton} accessibilityRole="button">
          <Text style={[styles.linkText, { color: theme.colors.error }]}>{t('removeLink')}</Text>
        </TouchableOpacity>
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  card: {
    width: '92%',
    height: 560,
    padding: 16,
    maxHeight: '88%',
    borderRadius: listSize.radius,
  },
  formCard: {
    width: '92%',
    padding: 16,
    borderRadius: listSize.radius,
  },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  title: {
    ...detailText.title,
    flex: 1,
  },
  closeButton: {
    width: listSize.control,
    height: listSize.control,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  searchBox: {
    gap: 8,
    height: 44,
    marginVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
    flexDirection: 'row',
    borderRadius: listSize.radius,
  },
  searchInput: {
    ...detailText.body,
    flex: 1,
    padding: 0,
  },
  row: {
    gap: 12,
    minHeight: 60,
    paddingVertical: 8,
    alignItems: 'center',
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  avatar: {
    width: listSize.control,
    height: listSize.control,
    borderRadius: listSize.control / 2,
  },
  name: detailText.name,
  details: detailText.caption,
  linked: {
    gap: 4,
    alignItems: 'center',
    flexDirection: 'row',
  },
  linkButton: {
    minHeight: listSize.control,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: listSize.radius,
  },
  linkText: detailText.bodyStrong,
  skeleton: {
    marginBottom: 12,
  },
  empty: {
    ...detailText.body,
    paddingVertical: 24,
    textAlign: 'center',
  },
  createButton: {
    gap: 8,
    minHeight: 44,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    borderRadius: listSize.radius,
  },
  createText: {
    color: '#FFFFFF',
  },
  removeButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
});
