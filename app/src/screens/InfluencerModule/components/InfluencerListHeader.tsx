import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Keyboard,
  TextInput,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Theme } from '../../../constants/theme';
import { useLanguage } from '../../../languages';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { listSize, listText } from '../../VoterModule/listTokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ListFilter, Plus, Search, X } from 'lucide-react-native';

interface InfluencerListHeaderProps {
  search: string;
  onSearch: (text: string) => void;
  onBackPress: () => void;
  onFilterPress: () => void;
  onAddPress?: () => void;
  totalCount: number;
  totalInfluencedVoters: number;
  selectedBoothName?: string;
  onClearBoothFilter?: () => void;
  isVolunteer?: boolean;
  loading?: boolean;
}

export const InfluencerListHeader: React.FC<InfluencerListHeaderProps> = ({
  search,
  onSearch,
  onBackPress,
  onFilterPress,
  onAddPress,
  totalCount,
  totalInfluencedVoters,
  selectedBoothName,
  onClearBoothFilter,
  isVolunteer = false,
  loading = false,
}) => {
  const { t } = useLanguage();
  const { top } = useSafeAreaInsets();
  const { theme, styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);
  const [draft, setDraft] = useState(search);

  useEffect(() => {
    setDraft(search);
  }, [search]);

  const handleSearch = () => {
    Keyboard.dismiss();
    onSearch(draft.trim());
  };

  const handleClear = () => {
    setDraft('');
    if (search) onSearch('');
  };

  const avgReach = totalCount > 0 ? (totalInfluencedVoters / totalCount).toFixed(1) : '0';
  const hasBoothFilter = Boolean(selectedBoothName);

  return (
    <View>
      <View style={[styles.header, { paddingTop: top + 4 }]}>
        <View style={styles.titleRow}>
          <TouchableOpacity
            onPress={onBackPress}
            activeOpacity={0.7}
            style={styles.backBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('back')}
          >
            <ArrowLeft {...({ size: 18, color: '#FFFFFF' } as any)} />
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>
            {t('socialInfluencers')}
          </Text>
          {onAddPress && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onAddPress}
              style={styles.addBtn}
              accessibilityRole="button"
              accessibilityLabel={t('createInfluencerBtn')}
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
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onFilterPress}
            style={[styles.filterBtn, hasBoothFilter && styles.filterBtnActive]}
            accessibilityRole="button"
            accessibilityLabel={t('filter')}
          >
            <ListFilter {...({ size: listSize.icon, color: '#FFFFFF' } as any)} />
            {hasBoothFilter && <View style={styles.filterDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* Flat inline summary & booth filter strip matching VoterListHeader's chipRow */}
      <View style={styles.statsStrip}>
        <View style={styles.statsGroup}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {loading ? '—' : totalCount.toLocaleString()}
            </Text>
            <Text style={styles.statLabel} numberOfLines={1}>
              {t('socialLeaders')}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>
              {loading ? '—' : totalInfluencedVoters.toLocaleString()}
            </Text>
            <Text style={styles.statLabel} numberOfLines={1}>
              {t('votersInfluenced')}
            </Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{loading ? '—' : avgReach}</Text>
            <Text style={styles.statLabel} numberOfLines={1}>
              {t('avgReachPerLeader')}
            </Text>
          </View>
        </View>

        {hasBoothFilter && (
          <View style={styles.chipWrap}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onFilterPress}
              style={styles.boothChip}
              accessibilityRole="button"
            >
              <Text style={styles.boothChipText} numberOfLines={1}>
                {selectedBoothName || (isVolunteer ? t('assignedBooths') : t('filterBooth'))}
              </Text>
            </TouchableOpacity>
            {onClearBoothFilter && (
              <TouchableOpacity
                hitSlop={8}
                onPress={onClearBoothFilter}
                style={styles.chipClose}
                accessibilityRole="button"
                accessibilityLabel={t('clearSearch')}
              >
                <X {...({ size: listSize.smallIcon, color: theme.colors.textSecondary } as any)} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

export default InfluencerListHeader;

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      gap: 8,
      paddingBottom: 12,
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
    filterBtn: {
      width: listSize.control,
      height: listSize.control,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
    },
    filterBtnActive: {
      backgroundColor: 'rgba(255, 255, 255, 0.28)',
    },
    filterDot: {
      position: 'absolute',
      top: 7,
      right: 7,
      width: 7,
      height: 7,
      borderRadius: 3.5,
      backgroundColor: '#FDE047',
    },
    statsStrip: {
      gap: 8,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    statsGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statItem: {
      flex: 1,
      alignItems: 'center',
      gap: 1,
    },
    statValue: {
      ...listText.bodyStrong,
      color: theme.colors.text,
      fontVariant: ['tabular-nums'],
    },
    statLabel: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    statDivider: {
      width: 1,
      height: 24,
      backgroundColor: theme.colors.border,
    },
    chipWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: 6,
      paddingLeft: 12,
      paddingRight: 8,
      paddingVertical: 5,
      borderRadius: 999,
      backgroundColor: `${theme.colors.primary}14`,
    },
    boothChip: {
      maxWidth: 220,
    },
    boothChipText: {
      ...listText.captionStrong,
      color: theme.colors.primary,
    },
    chipClose: {
      width: 20,
      height: 20,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
