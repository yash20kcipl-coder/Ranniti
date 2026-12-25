import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ViewStyle,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Modal } from './Modal';
import { useLanguage } from '../languages';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { MaterialDesignIcons } from './MaterialDesignIcons';
import React, { useState, useMemo, useRef, useEffect } from 'react';

export interface AutocompleteSuggestion {
  id?: string;
  name: string;
  sublabel?: string;
  category?: string;
  raw?: any;
}

export interface AppAutocompleteInputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  onSelectSuggestion?: (item: AutocompleteSuggestion | string | any) => void;
  suggestions: (string | AutocompleteSuggestion)[];
  onRemoteSearch?: (query: string) => Promise<(string | AutocompleteSuggestion | any)[]>;
  placeholder?: string;
  icon?: string;
  disabled?: boolean;
  error?: string;
  allowCustom?: boolean;
  containerStyle?: ViewStyle;
  buttonStyle?: ViewStyle;
  panelStyle?: ViewStyle;
  testID?: string;
}

export const AppAutocompleteInput: React.FC<AppAutocompleteInputProps> = ({
  label,
  value = '',
  onChangeText,
  onSelectSuggestion,
  suggestions = [],
  onRemoteSearch,
  placeholder,
  icon,
  disabled = false,
  error,
  allowCustom = true,
  containerStyle,
  buttonStyle,
  panelStyle,
  testID,
}) => {
  const { theme } = useAppTheme();
  const { t } = useLanguage();
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<AutocompleteSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<any>(null);
  const prevQueryRef = useRef<string>('');
  const searchInputRef = useRef<any>(null);

  // Synchronize internal search query when opening modal
  const handleOpen = () => {
    if (disabled) return;
    setSearchQuery(value || '');
    setRemoteResults([]);
    setIsSearching(false);
    prevQueryRef.current = '';
    setModalVisible(true);
  };

  const handleClose = () => {
    setModalVisible(false);
    setRemoteResults([]);
    setIsSearching(false);
    prevQueryRef.current = '';
  };

  // Normalize suggestions into uniform objects
  const normalizedSuggestions = useMemo<AutocompleteSuggestion[]>(() => {
    const set = new Set<string>();
    const list: AutocompleteSuggestion[] = [];

    (suggestions || []).forEach((item) => {
      if (!item) return;
      const name = typeof item === 'string' ? item.trim() : item.name?.trim();
      if (!name) return;
      const key = name.toLowerCase();
      if (!set.has(key)) {
        set.add(key);
        if (typeof item === 'string') {
          list.push({ name });
        } else {
          list.push({
            id: item.id,
            name,
            sublabel: item.sublabel,
            category: item.category,
            raw: (item as any).raw || item,
          });
        }
      }
    });

    return list;
  }, [suggestions]);

  // Filter suggestions based on live search query
  const filteredSuggestions = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return normalizedSuggestions.slice(0, 30);
    return normalizedSuggestions
      .filter((s) => {
        const matchName = s.name.toLowerCase().includes(q);
        const matchSub = s.sublabel && s.sublabel.toLowerCase().includes(q);
        const matchCat = s.category && s.category.toLowerCase().includes(q);
        return matchName || matchSub || matchCat;
      })
      .slice(0, 30);
  }, [normalizedSuggestions, searchQuery]);

  // Trigger remote search when local list is empty and input has at least 2 chars
  useEffect(() => {
    const q = searchQuery.trim();
    if (!modalVisible || !onRemoteSearch || q.length < 2) {
      setRemoteResults([]);
      setIsSearching(false);
      prevQueryRef.current = '';
      return;
    }

    if (filteredSuggestions.length > 0) {
      setRemoteResults([]);
      setIsSearching(false);
      prevQueryRef.current = '';
      return;
    }

    if (q === prevQueryRef.current) return;

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        prevQueryRef.current = q;
        const res = await onRemoteSearch(q);
        const mapped: AutocompleteSuggestion[] = (res || []).map((item: any) => {
          if (typeof item === 'string') return { name: item };
          const sublabelParts = [item.talukaName, item.districtName, item.stateName].filter(Boolean);
          return {
            id: item.id,
            name: item.name || '',
            sublabel: item.sublabel || (sublabelParts.length > 0 ? sublabelParts.join(', ') : undefined),
            category: item.category || item.categoryName,
            raw: item,
          };
        });
        setRemoteResults(mapped);
      } catch {
        setRemoteResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [modalVisible, searchQuery, filteredSuggestions.length, onRemoteSearch]);

  // Check if search query matches an existing suggestion exactly
  const hasExactMatch = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    if (normalizedSuggestions.some((s) => s.name.toLowerCase() === q)) return true;
    if (remoteResults.some((s) => s.name.toLowerCase() === q)) return true;
    return false;
  }, [normalizedSuggestions, remoteResults, searchQuery]);

  // Handle selecting an existing suggestion
  const handleSelect = (item: AutocompleteSuggestion) => {
    onChangeText(item.name);
    onSelectSuggestion?.(item.raw || item);
    setModalVisible(false);
  };

  // Handle adding custom free-text entry
  const handleAddNewCustom = () => {
    const clean = searchQuery.trim();
    if (!clean) return;
    onChangeText(clean);
    onSelectSuggestion?.(clean);
    setModalVisible(false);
  };

  // Clear current input value
  const handleClear = (e?: any) => {
    e?.stopPropagation?.();
    onChangeText('');
    setSearchQuery('');
  };

  const displayList = useMemo(() => {
    if (filteredSuggestions.length > 0) return filteredSuggestions;
    return remoteResults;
  }, [filteredSuggestions, remoteResults]);

  // Auto-focus text input when modal opens
  useEffect(() => {
    if (modalVisible) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus?.();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [modalVisible]);

  return (
    <View style={[styles.container, containerStyle]} testID={testID}>
      {/* Header Label Row */}
      {Boolean(label) && (
        <View style={styles.headerRow}>
          <Text style={[styles.headerLabel, { color: theme.colors.text }]}>
            {label}
          </Text>
          {Boolean(value) && !disabled && (
            <TouchableOpacity onPress={handleClear} activeOpacity={0.7} style={styles.clearBtn}>
              <Text style={[styles.clearText, { color: theme.colors.primary }]}>
                {t('clear') || 'Clear'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Trigger Button Field */}
      <TouchableOpacity
        style={[
          styles.triggerBox,
          {
            backgroundColor: disabled ? theme.colors.inputBackground : theme.colors.surface,
            borderColor: error ? theme.colors.error : theme.colors.border,
          },
          disabled && styles.triggerDisabled,
          buttonStyle,
        ]}
        activeOpacity={0.75}
        onPress={handleOpen}
        disabled={disabled}
      >
        {icon ? (
          <MaterialDesignIcons
            name={icon as any}
            size={18}
            color={theme.colors.textSecondary}
            style={styles.triggerLeftIcon}
          />
        ) : null}

        <Text
          style={[
            styles.triggerText,
            { color: value ? theme.colors.text : theme.colors.textSecondary },
          ]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>

        <View style={styles.triggerRightActions}>
          {Boolean(value) && !disabled ? (
            <TouchableOpacity
              onPress={handleClear}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MaterialDesignIcons name="close-circle" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
          <MaterialDesignIcons name="magnify" size={18} color={theme.colors.textSecondary} />
        </View>
      </TouchableOpacity>

      {/* Validation Error Message */}
      {Boolean(error) && (
        <Text style={[styles.errorText, { color: theme.colors.error }]}>
          {error}
        </Text>
      )}

      {/* Flush Bottom Sheet Autocomplete Picker */}
      <Modal
        visible={modalVisible}
        position="bottom"
        onDismiss={handleClose}
        contentContainerStyle={panelStyle}
      >
        <View style={styles.sheetHandleWrap}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
        </View>

        {/* Search / Free-Text Input Box */}
        <View style={styles.searchWrap}>
          <View style={[styles.searchBox, { backgroundColor: theme.colors.inputBackground }]}>
            <MaterialDesignIcons name="magnify" size={16} color={theme.colors.textSecondary} />
            <TextInput
              ref={searchInputRef}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={placeholder || t('selectOrType')}
              placeholderTextColor={theme.colors.textSecondary}
              style={[styles.searchInput, { color: theme.colors.text }]}
              autoCorrect={false}
              autoCapitalize="words"
              returnKeyType="done"
              onSubmitEditing={handleAddNewCustom}
            />
            {Boolean(searchQuery) && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialDesignIcons name="close-circle" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* "+ Add new '{searchQuery}'" Banner */}
        {allowCustom && !hasExactMatch && Boolean(searchQuery.trim()) && (
          <TouchableOpacity
            style={[
              styles.addNewCard,
              {
                backgroundColor: theme.colors.vegBackground,
                borderColor: theme.colors.cardBorder,
              },
            ]}
            activeOpacity={0.75}
            onPress={handleAddNewCustom}
          >
            <View style={[styles.addNewIconWrap, { backgroundColor: theme.colors.primary + '1A' }]}>
              <MaterialDesignIcons name="plus" size={16} color={theme.colors.primary} />
            </View>
            <View style={styles.addNewTextWrap}>
              <Text style={[styles.addNewTitle, { color: theme.colors.primary }]} numberOfLines={1}>
                {t('addNew')}: &ldquo;{searchQuery.trim()}&rdquo;
              </Text>
              <Text style={[styles.addNewSubtitle, { color: theme.colors.textSecondary }]}>
                {t('willBeAddedToDb')}
              </Text>
            </View>
            <MaterialDesignIcons name="chevron-right" size={18} color={theme.colors.primary} />
          </TouchableOpacity>
        )}

        {/* Suggestions List */}
        {isSearching && (
          <View
            style={[
              styles.searchingRow,
              {
                backgroundColor: theme.colors.background,
                borderBottomColor: theme.colors.border,
              },
            ]}
          >
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text style={[styles.searchingText, { color: theme.colors.textSecondary }]}>
              {t('searchingDatabase')}
            </Text>
          </View>
        )}

        {!isSearching && remoteResults.length > 0 && filteredSuggestions.length === 0 && (
          <View
            style={[
              styles.remoteHeaderRow,
              {
                backgroundColor: theme.colors.background,
                borderBottomColor: theme.colors.border,
              },
            ]}
          >
            <MaterialDesignIcons name="database-search" size={14} color={theme.colors.primary} />
            <Text style={[styles.remoteHeaderText, { color: theme.colors.primary }]}>
              {t('databaseResults')}
            </Text>
          </View>
        )}

        <FlatList
          data={displayList}
          keyExtractor={(item, index) => `${item.name}-${index}`}
          removeClippedSubviews={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.list}
          renderItem={({ item, index }: { item: AutocompleteSuggestion; index: number }) => {
            const isSelected = item.name.toLowerCase() === value.toLowerCase().trim();
            const isLast = index === displayList.length - 1;
            return (
              <TouchableOpacity
                style={[
                  styles.suggestionItem,
                  {
                    backgroundColor: isSelected ? theme.colors.vegBackground : theme.colors.surface,
                    borderBottomWidth: isLast ? 0 : 1,
                    borderBottomColor: theme.colors.border,
                  },
                ]}
                activeOpacity={0.7}
                onPress={() => handleSelect(item)}
              >
                <View style={styles.suggestionLeft}>
                  <Text
                    style={[
                      styles.suggestionText,
                      { color: isSelected ? theme.colors.primary : theme.colors.text },
                      isSelected && styles.suggestionTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {item.name}
                  </Text>
                  {item.sublabel ? (
                    <Text
                      style={[styles.suggestionSublabel, { color: theme.colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {item.sublabel}
                    </Text>
                  ) : null}
                </View>

                {isSelected && (
                  <MaterialDesignIcons name="check" size={18} color={theme.colors.primary} />
                )}
              </TouchableOpacity>
            );
          }}
          ListFooterComponent={
            filteredSuggestions.length > 0 && onRemoteSearch && searchQuery.trim().length >= 2 && remoteResults.length === 0 && !isSearching ? (
              <TouchableOpacity
                style={[styles.searchMoreBtn, { borderTopColor: theme.colors.border }]}
                activeOpacity={0.7}
                onPress={async () => {
                  setIsSearching(true);
                  try {
                    const res = await onRemoteSearch(searchQuery.trim());
                    const mapped: AutocompleteSuggestion[] = (res || []).map((item: any) => {
                      if (typeof item === 'string') return { name: item };
                      const sublabelParts = [item.talukaName, item.districtName, item.stateName].filter(Boolean);
                      return {
                        id: item.id,
                        name: item.name || '',
                        sublabel: item.sublabel || (sublabelParts.length > 0 ? sublabelParts.join(', ') : undefined),
                        category: item.category || item.categoryName,
                        raw: item,
                      };
                    });
                    setRemoteResults(mapped);
                  } catch {
                    setRemoteResults([]);
                  } finally {
                    setIsSearching(false);
                  }
                }}
              >
                <MaterialDesignIcons name="database-search" size={14} color={theme.colors.primary} />
                <Text style={[styles.searchMoreText, { color: theme.colors.primary }]}>
                  {t('searchDatabaseMore')}
                </Text>
              </TouchableOpacity>
            ) : undefined
          }
          ListEmptyComponent={
            isSearching ? (
              <View style={styles.emptyContainer}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  {t('searchingDatabase')}
                </Text>
              </View>
            ) : (
              <View style={styles.emptyContainer}>
                <MaterialDesignIcons name="format-list-bulleted" size={24} color={theme.colors.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  {searchQuery.trim()
                    ? (onRemoteSearch ? t('noDatabaseResults') : t('noSuggestionsFound'))
                    : t('selectOrType')}
                </Text>
              </View>
            )
          }
        />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  headerLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13.5),
  },
  clearBtn: {
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  clearText: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(12),
  },
  triggerBox: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  triggerDisabled: {
    opacity: 0.6,
  },
  triggerLeftIcon: {
    marginRight: 2,
  },
  triggerText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: rfValue(13),
  },
  triggerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(11.5),
    marginTop: 4,
  },
  sheetHandleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 10,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  searchWrap: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamily.body,
    fontSize: rfValue(13),
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  addNewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 10,
  },
  addNewIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNewTextWrap: {
    flex: 1,
  },
  addNewTitle: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12.5),
  },
  addNewSubtitle: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(11),
    marginTop: 1,
  },
  list: {
    flexGrow: 0,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 0,
  },
  suggestionLeft: {
    flex: 1,
    marginRight: 8,
  },
  suggestionText: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(13),
  },
  suggestionTextActive: {
    fontFamily: FontFamily.bold,
  },
  suggestionSublabel: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(11),
    marginTop: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    gap: 8,
  },
  emptyText: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(12.5),
    textAlign: 'center',
  },
  searchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  searchingText: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(12),
  },
  remoteHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  remoteHeaderText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  searchMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  searchMoreText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12),
  },
});
