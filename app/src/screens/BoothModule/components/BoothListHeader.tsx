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
import { ArrowLeft, Search, X } from 'lucide-react-native';

interface BoothListHeaderProps {
  search: string;
  onSearch: (text: string) => void;
  onBackPress: () => void;
  totalCount: number;
  loading?: boolean;
}

export const BoothListHeader: React.FC<BoothListHeaderProps> = ({
  search,
  onSearch,
  onBackPress,
  totalCount,
  loading = false,
}) => {
  const { t } = useLanguage();
  const { top } = useSafeAreaInsets();
  const { styles } = useAppTheme<ReturnType<typeof createStyles>>(createStyles);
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
            {t('assignedBooths')}
          </Text>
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
        </View>
      </View>

      {/* Flat inline summary strip matching VoterListHeader / InfluencerListHeader / FamilyListHeader */}
      <View style={styles.statsStrip}>
        <Text style={styles.statValue}>
          {loading ? '—' : totalCount.toLocaleString()}
        </Text>
        <Text style={styles.statLabel} numberOfLines={1}>
          {t('assignedBooths')}
        </Text>
      </View>
    </View>
  );
};

export default BoothListHeader;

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
    statsStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 10,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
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
  });
