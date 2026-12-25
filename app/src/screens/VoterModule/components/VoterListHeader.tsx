import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Keyboard,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { goBack } from '../../../navigation';
import { Theme } from '../../../constants/theme';
import { useLanguage } from '../../../languages';
import { listSize, listText } from '../listTokens';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ListFilter, Plus, Search, X } from 'lucide-react-native';
import { FilterOption } from '../../../components/ScrollableFilterPills';

type ViewMode = 'voters' | 'societies';

interface VoterListHeaderProps {
  search: string;
  onSearch: (text: string) => void;
  onFilterPress?: () => void;
  onAddPress?: () => void;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  voterCount?: number;
  societyCount?: number;
  filterOptions: FilterOption[];
  activeFilterId: string;
  onSelectFilterOption: (id: string) => void;
  selectionMode: boolean;
  /** Leave out to hide the Select button */
  onToggleSelectionMode?: () => void;
}

export const VoterListHeader: React.FC<VoterListHeaderProps> = ({
  search,
  onSearch,
  onFilterPress,
  onAddPress,
  viewMode,
  onChangeViewMode,
  voterCount,
  societyCount,
  filterOptions,
  activeFilterId,
  onSelectFilterOption,
  selectionMode,
  onToggleSelectionMode,
}) => {
  const { t } = useLanguage();
  const { top } = useSafeAreaInsets();
  const { theme, styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);
  const [draft, setDraft] = useState(search);

  // Follow outside changes to the applied search, e.g. when its filter chip is removed
  useEffect(() => {
    setDraft(search);
  }, [search]);

  // Typing stays local; a request is sent only from here
  const handleSearch = () => {
    Keyboard.dismiss();
    onSearch(draft.trim());
  };

  const handleClear = () => {
    setDraft('');
    if (search) onSearch('');
  };

  const tabs: { mode: ViewMode; label: string; count?: number }[] = [
    { mode: 'voters', label: t('allVoters'), count: voterCount },
    { mode: 'societies', label: t('bySociety'), count: societyCount },
  ];

  return (
    <View>
      <View style={[styles.header, { paddingTop: top + 4 }]}>
        <View style={styles.titleRow}>
          <TouchableOpacity
            onPress={goBack}
            activeOpacity={0.7}
            style={styles.backBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('back')}
          >
            <ArrowLeft {...({ size: 18, color: '#FFFFFF' } as any)} />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>{t('votersTitle')}</Text>
          {onAddPress && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onAddPress}
              style={styles.addBtn}
              accessibilityRole="button"
              accessibilityLabel={t('addVoter')}
            >
              <Plus {...({ size: listSize.icon, color: '#1E40AF' } as any)} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <TextInput
              value={draft}
              autoCorrect={false}
              returnKeyType="search"
              cursorColor="#1E40AF"
              onChangeText={setDraft}
              placeholder={t('search')}
              style={styles.searchInput}
              onSubmitEditing={handleSearch}
              placeholderTextColor="#64748B"
            />
            {Boolean(draft) && (
              <TouchableOpacity
                hitSlop={8}
                onPress={handleClear}
                style={styles.clearBtn}
                accessibilityRole="button"
                accessibilityLabel={t('clearSearch')}
              >
                <X {...({ size: listSize.icon, color: '#64748B' } as any)} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleSearch}
            style={styles.searchBtn}
            accessibilityRole="button"
            accessibilityLabel={t('searchButton')}
          >
            <Search {...({ size: listSize.icon, color: '#1E40AF' } as any)} />
          </TouchableOpacity>
          {onFilterPress && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onFilterPress}
              style={styles.filterBtn}
              accessibilityRole="button"
              accessibilityLabel={t('filter')}
            >
              <ListFilter {...({ size: listSize.icon, color: '#FFFFFF' } as any)} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.tabRow}>
          {tabs.map(({ mode, label, count }) => {
            const isActive = mode === viewMode;
            return (
              <TouchableOpacity
                key={mode}
                activeOpacity={0.8}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => onChangeViewMode(mode)}
                style={[styles.tab, isActive && styles.tabActive]}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={[styles.tabText, isActive && styles.tabTextActive]}
                >
                  {count === undefined ? label : `${label} ${count.toLocaleString()}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.chipRow}>
        <ScrollView
          horizontal
          style={styles.chipScroll}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipContent}
        >
          {filterOptions.map((option) => {
            const isActive = option.id === activeFilterId;
            return (
              <TouchableOpacity
                key={option.id}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                onPress={() => onSelectFilterOption(option.id)}
                style={[styles.chip, isActive && styles.chipActive]}
              >
                <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
        {onToggleSelectionMode && (
          <TouchableOpacity
            activeOpacity={0.7}
            hitSlop={8}
            style={styles.selectBtn}
            accessibilityRole="button"
            onPress={onToggleSelectionMode}
          >
            <Text style={[styles.selectText, { color: theme.colors.primary }]}>
              {selectionMode ? t('cancel') : t('selectVoters')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export default VoterListHeader;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      gap: 8,
      paddingHorizontal: 16,
      backgroundColor: theme.colors.header,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    backBtn: {
      width: 38,
      height: 38,
      borderWidth: 0.5,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.18)',
      borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    title: {
      flex: 1,
      ...listText.title,
      color: '#FFFFFF',
    },
    filterBtn: {
      width: listSize.control,
      height: listSize.control,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
    },
    addBtn: {
      width: listSize.control,
      height: listSize.control,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
    },
    searchRow: {
      gap: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },
    searchBox: {
      flex: 1,
      height: listSize.control,
      paddingLeft: 16,
      paddingRight: 4,
      borderRadius: listSize.radius,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#FFFFFF',
    },
    searchInput: {
      flex: 1,
      padding: 0,
      fontFamily: listText.body.fontFamily,
      fontSize: listText.body.fontSize,
      color: '#0F172A',
    },
    clearBtn: {
      width: 40,
      height: listSize.control,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchBtn: {
      width: listSize.control,
      height: listSize.control,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#FFFFFF',
    },
    tabRow: {
      flexDirection: 'row',
    },
    tab: {
      flex: 1,
      height: listSize.control,
      paddingHorizontal: 4,
      borderBottomWidth: 3,
      alignItems: 'center',
      justifyContent: 'center',
      borderBottomColor: 'transparent',
    },
    tabActive: {
      borderBottomColor: '#FFFFFF',
    },
    tabText: {
      ...listText.body,
      color: '#D3DDFA',
    },
    tabTextActive: {
      ...listText.bodyStrong,
      color: '#FFFFFF',
    },
    chipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    chipScroll: {
      flex: 1,
    },
    chipContent: {
      gap: 8,
      paddingHorizontal: 16,
    },
    chip: {
      height: 32,
      borderRadius: 16,
      paddingHorizontal: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.inputBackground,
    },
    chipActive: {
      backgroundColor: theme.colors.text,
    },
    chipText: {
      ...listText.bodyStrong,
      color: theme.colors.textSecondary,
    },
    chipTextActive: {
      color: theme.colors.surface,
    },
    selectBtn: {
      height: 32,
      paddingHorizontal: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selectText: {
      ...listText.bodyStrong,
    },
  });
