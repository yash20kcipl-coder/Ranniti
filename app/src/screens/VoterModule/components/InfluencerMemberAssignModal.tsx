import React, { memo, useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  Keyboard,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { Modal } from '../../../components/Modal';
import { SafeImage } from '../../../components/SafeImage';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { useLanguage } from '../../../languages';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { Theme, darkColors } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { listSize, listText } from '../listTokens';
import toast from '../../../utils/toast';
import {
  fetchFamilyCandidatesAction,
  fetchSocialCandidatesAction,
  bulkAssignInfluencerAction,
} from '../../../store/actions/voters';

export interface InfluencerTarget {
  id: string;
  name: string;
  epicNo?: string;
  boothId?: string;
  boothName?: string;
  houseNo?: string;
  avatar?: string;
  memberCount?: number;
}

export interface InfluencerMemberAssignModalProps {
  visible: boolean;
  onClose: () => void;
  influencer: InfluencerTarget | null;
  type: 'family' | 'social';
  onSuccess?: () => void;
}

interface CandidateRowProps {
  item: any;
  type: 'family' | 'social';
  isSelected: boolean;
  isLast: boolean;
  theme: Theme;
  isDark: boolean;
  t: (key: any) => string;
  onToggle: (id: string) => void;
}

const CandidateRow = memo<CandidateRowProps>(({
  item,
  type,
  isSelected,
  isLast,
  theme,
  isDark,
  t,
  onToggle,
}) => {
  const voterId = String(item.id);
  const linkedInfluencerId = type === 'family' ? item.familyInfluencerId : item.socialInfluencerId;
  const fullName =
    [item.engFirstName, item.engMiddleName, item.engSurname].filter(Boolean).join(' ') ||
    item.engName ||
    item.englishName ||
    item.name ||
    item.epicNo;
  const nativeName =
    [item.firstName, item.middleName, item.surname].filter(Boolean).join(' ') ||
    item.hindiName ||
    item.name ||
    '';
  const hasNativeSub = Boolean(nativeName && fullName && nativeName !== fullName);
  const metaText = [
    item.epicNo,
    item.houseNo ? `${t('houseNo')} ${item.houseNo}` : '',
    item.age ? `${item.age} ${t('years')}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onToggle(voterId)}
      style={[
        rowStyles.row,
        {
          backgroundColor: isSelected ? theme.colors.vegBackground : theme.colors.surface,
          borderBottomWidth: isLast ? 0 : 1,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <SafeImage
        uri={item.avatar || undefined}
        name={fullName}
        placeholderType="avatar"
        style={rowStyles.avatar}
        containerStyles={rowStyles.avatar}
      />

      <View style={rowStyles.info}>
        <Text
          style={[
            rowStyles.name,
            { color: isSelected ? theme.colors.primary : theme.colors.text },
          ]}
          numberOfLines={1}
        >
          {fullName}
        </Text>
        {hasNativeSub && (
          <Text style={[rowStyles.meta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {nativeName}
          </Text>
        )}
        {Boolean(metaText) && (
          <Text style={[rowStyles.meta, { color: theme.colors.textSecondary }]} numberOfLines={1}>
            {metaText}
          </Text>
        )}
      </View>

      {Boolean(linkedInfluencerId) && !isSelected && (
        <View
          style={[
            rowStyles.linkedPill,
            { backgroundColor: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FEF3C7' },
          ]}
        >
          <Text
            style={[
              rowStyles.linkedPillText,
              { color: isDark ? '#FCD34D' : '#92400E' },
            ]}
          >
            {t('linked') || 'Linked'}
          </Text>
        </View>
      )}

      <View
        style={[
          rowStyles.checkbox,
          {
            borderColor: isSelected ? theme.colors.primary : theme.colors.border,
            backgroundColor: isSelected ? theme.colors.primary : 'transparent',
          },
        ]}
      >
        {isSelected && <MaterialDesignIcons name="check" size={13} color="#FFFFFF" />}
      </View>
    </TouchableOpacity>
  );
});

export const InfluencerMemberAssignModal: React.FC<InfluencerMemberAssignModalProps> = ({
  visible,
  onClose,
  influencer,
  type,
  onSuccess,
}) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const { theme, styles } = useAppTheme(modalStyles);
  const isDark = theme.colors.background === darkColors.background;

  const [search, setSearch] = useState('');
  const [draftSearch, setDraftSearch] = useState('');
  const [sameSurnameOnly, setSameSurnameOnly] = useState(type === 'family');
  const [sameHouseOnly, setSameHouseOnly] = useState(false);
  const [unassignedOnly, setUnassignedOnly] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [candidates, setCandidates] = useState<any[]>([]);
  const [selectedVoterIds, setSelectedVoterIds] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setSearch('');
      setDraftSearch('');
      setSameSurnameOnly(type === 'family');
      setSameHouseOnly(false);
      setUnassignedOnly(false);
      setPage(1);
      setTotalPages(1);
      setTotalCount(0);
      setCandidates([]);
      setSelectedVoterIds([]);
    }
  }, [visible, influencer?.id, type]);

  const fetchCandidates = useCallback(
    async (pageNum: number, isLoadMore: boolean = false) => {
      if (!visible || !influencer?.id) return;
      if (isLoadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      try {
        const params: any = {
          influencerId: influencer.id,
          boothId: influencer.boothId || undefined,
          search: search.trim() || undefined,
          unassignedOnly: unassignedOnly ? 'true' : undefined,
          page: pageNum,
          limit: 15,
        };

        if (type === 'family') {
          params.sameSurnameOnly = sameSurnameOnly ? 'true' : undefined;
          params.sameHouseOnly = sameHouseOnly ? 'true' : undefined;
        }

        const action = type === 'family' ? fetchFamilyCandidatesAction : fetchSocialCandidatesAction;
        const res = await dispatch(action(params));
        const list = res?.voters || res?.data || [];

        setCandidates((prev) => (isLoadMore ? [...prev, ...list] : list));
        setPage(pageNum);
        setTotalCount((prev) => res?.pagination?.total ?? (isLoadMore ? prev : list.length));
        setTotalPages(res?.pagination?.totalPages ?? 1);
      } catch (err: any) {
        toast.error(err?.response?.data?.message || t('membersLoadFailed'));
      } finally {
        if (isLoadMore) {
          setLoadingMore(false);
        } else {
          setLoading(false);
        }
      }
    },
    [
      visible,
      influencer?.id,
      influencer?.boothId,
      type,
      search,
      sameSurnameOnly,
      sameHouseOnly,
      unassignedOnly,
      dispatch,
      t,
    ]
  );

  useEffect(() => {
    if (!visible || !influencer?.id) return;
    const timer = setTimeout(() => {
      fetchCandidates(1, false);
    }, 100);
    return () => clearTimeout(timer);
  }, [fetchCandidates, visible, influencer?.id]);

  const handleLoadMore = useCallback(() => {
    if (loading || loadingMore || page >= totalPages || candidates.length === 0) return;
    fetchCandidates(page + 1, true);
  }, [loading, loadingMore, page, totalPages, candidates.length, fetchCandidates]);

  const toggleSelectVoter = useCallback((id: string) => {
    setSelectedVoterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const selectedSet = useMemo(() => new Set(selectedVoterIds), [selectedVoterIds]);

  const isAllPageSelected = useMemo(
    () => candidates.length > 0 && candidates.every((v) => selectedSet.has(String(v.id))),
    [candidates, selectedSet]
  );

  const handleToggleSelectAll = useCallback(() => {
    const pageIds = candidates.map((v) => String(v.id));
    if (isAllPageSelected) {
      const removeSet = new Set(pageIds);
      setSelectedVoterIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setSelectedVoterIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  }, [candidates, isAllPageSelected]);

  const handleSubmit = async () => {
    if (!influencer?.id) return;
    if (selectedVoterIds.length === 0) {
      toast.error(t('selectAtLeastOne') || 'Please select at least one voter to link.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await dispatch(
        bulkAssignInfluencerAction({
          influencerId: influencer.id,
          influencerType: type,
          voterIds: selectedVoterIds,
        })
      );
      if (!result?.updatedCount) {
        toast.error(t('influencerLinkFailed'));
        return;
      }
      toast.success(`${result.updatedCount} ${t('membersLinkedSuccess')}`);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t('influencerLinkFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  const keyExtractor = useCallback(
    (item: any, index: number) => (item?.id ? String(item.id) : String(index)),
    []
  );

  const renderItem = useCallback(
    ({ item, index }: { item: any; index: number }) => (
      <CandidateRow
        item={item}
        type={type}
        isSelected={selectedSet.has(String(item.id))}
        isLast={index === candidates.length - 1}
        theme={theme}
        isDark={isDark}
        t={t}
        onToggle={toggleSelectVoter}
      />
    ),
    [type, selectedSet, candidates.length, theme, isDark, t, toggleSelectVoter]
  );

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.sheetHandleWrap}>
        <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
      </View>

      {/* Single Compact Influencer Summary Row */}
      {influencer && (
        <View style={styles.influencerSummary}>
          <SafeImage
            uri={influencer.avatar || undefined}
            name={influencer.name}
            placeholderType="avatar"
            style={styles.influencerAvatar}
            containerStyles={styles.influencerAvatar}
          />
          <View style={styles.influencerDetails}>
            <Text style={styles.influencerName} numberOfLines={1}>
              {influencer.name}
            </Text>
            {Boolean(influencer.boothName || influencer.houseNo) && (
              <Text style={styles.influencerMeta} numberOfLines={1}>
                {[
                  influencer.boothName,
                  influencer.houseNo ? `${t('houseNo')} ${influencer.houseNo}` : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            )}
          </View>
          <View style={styles.memberCountPill}>
            <Text style={styles.memberCountText}>
              {influencer.memberCount || 0} {t('linked')}
            </Text>
          </View>
        </View>
      )}

      {/* Search Bar (submit-only with Search button to avoid per-keystroke API load) */}
      <View style={styles.searchWrap}>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <TextInput
              style={styles.searchInput}
              placeholder={t('search')}
              placeholderTextColor={theme.colors.textSecondary}
              value={draftSearch}
              autoCorrect={false}
              autoCapitalize="none"
              returnKeyType="search"
              onChangeText={setDraftSearch}
              onSubmitEditing={() => {
                Keyboard.dismiss();
                const cleaned = draftSearch.trim();
                setDraftSearch(cleaned);
                setSearch(cleaned);
                setPage(1);
              }}
            />
            {Boolean(draftSearch) && (
              <TouchableOpacity
                onPress={() => {
                  setDraftSearch('');
                  if (search) {
                    setSearch('');
                    setPage(1);
                  }
                }}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel={t('clearSearch')}
              >
                <MaterialDesignIcons name="close-circle" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              Keyboard.dismiss();
              const cleaned = draftSearch.trim();
              setDraftSearch(cleaned);
              setSearch(cleaned);
              setPage(1);
            }}
            style={styles.searchBtn}
            accessibilityRole="button"
            accessibilityLabel={t('searchButton')}
          >
            <MaterialDesignIcons name="magnify" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Chips */}
      <View style={styles.filterRow}>
        {type === 'family' && (
          <>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setSameSurnameOnly((p) => !p);
                setPage(1);
              }}
              style={[styles.filterChip, sameSurnameOnly && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, sameSurnameOnly && styles.filterChipTextActive]}>
                {t('sameSurname') || 'Same Surname'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setSameHouseOnly((p) => !p);
                setPage(1);
              }}
              style={[styles.filterChip, sameHouseOnly && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, sameHouseOnly && styles.filterChipTextActive]}>
                {t('sameHouse') || 'Same House'}
              </Text>
            </TouchableOpacity>
          </>
        )}

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => {
            setUnassignedOnly((p) => !p);
            setPage(1);
          }}
          style={[styles.filterChip, unassignedOnly && styles.filterChipActive]}
        >
          <Text style={[styles.filterChipText, unassignedOnly && styles.filterChipTextActive]}>
            {t('unassignedOnly') || 'Unassigned Only'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Subheader: Count & Select All */}
      <View style={styles.subHeaderRow}>
        <Text style={styles.candidatesCountText}>
          {totalCount.toLocaleString()} {t('votersCount')}
        </Text>
        {candidates.length > 0 && (
          <TouchableOpacity onPress={handleToggleSelectAll} activeOpacity={0.7}>
            <Text style={styles.selectAllText}>
              {isAllPageSelected ? t('deselectAll') || 'Deselect All' : t('selectAll') || 'Select All'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Candidates List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
        </View>
      ) : candidates.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>
            {t('noCandidatesFound') || 'No voter candidates found matching filters.'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={candidates}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          removeClippedSubviews={false}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          style={styles.flatList}
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
              </View>
            ) : undefined
          }
        />
      )}

      {/* Footer Actions */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={onClose}
          disabled={submitting}
          activeOpacity={0.75}
        >
          <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.submitBtn,
            (selectedVoterIds.length === 0 || submitting) && styles.submitBtnDisabled,
          ]}
          onPress={handleSubmit}
          disabled={selectedVoterIds.length === 0 || submitting}
          activeOpacity={0.8}
        >
          <Text style={[styles.submitBtnText, submitting && styles.hidden]}>
            {t('linkSelectedMembers') || 'Link Selected'} ({selectedVoterIds.length})
          </Text>
          {submitting && (
            <View style={styles.spinnerOverlay} pointerEvents="none">
              <ActivityIndicator size="small" color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    gap: 12,
  },
  avatar: {
    width: listSize.avatar,
    height: listSize.avatar,
    borderRadius: listSize.avatar / 2,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  name: {
    ...listText.name,
  },
  meta: {
    fontFamily: FontFamily.body,
    fontSize: rfValue(11),
  },
  linkedPill: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  linkedPillText: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(11),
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

const modalStyles = (theme: Theme) =>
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
    influencerSummary: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingBottom: 10,
      gap: 10,
    },
    influencerAvatar: {
      width: 38,
      height: 38,
      borderRadius: 19,
    },
    influencerDetails: {
      flex: 1,
      minWidth: 0,
      gap: 1,
    },
    influencerName: {
      ...listText.name,
      color: theme.colors.text,
    },
    influencerMeta: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(11),
      color: theme.colors.textSecondary,
    },
    memberCountPill: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 6,
      backgroundColor: theme.colors.vegBackground,
    },
    memberCountText: {
      color: theme.colors.primary,
      fontSize: rfValue(11),
      fontFamily: FontFamily.bold,
      fontVariant: ['tabular-nums'],
    },
    searchWrap: {
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    searchBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.inputBackground,
      paddingHorizontal: 12,
      height: 40,
      borderRadius: 10,
      gap: 8,
    },
    searchBtn: {
      width: 40,
      height: 40,
      borderRadius: 10,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.primary,
    },
    searchInput: {
      flex: 1,
      fontSize: rfValue(13),
      fontFamily: FontFamily.body,
      color: theme.colors.text,
      paddingVertical: 0,
    },
    filterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      paddingHorizontal: 16,
      gap: 6,
      marginBottom: 8,
    },
    filterChip: {
      paddingHorizontal: 11,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: theme.colors.inputBackground,
    },
    filterChipActive: {
      backgroundColor: theme.colors.primary,
    },
    filterChipText: {
      fontSize: rfValue(11.5),
      fontFamily: FontFamily.medium,
      color: theme.colors.text,
    },
    filterChipTextActive: {
      fontFamily: FontFamily.bold,
      color: '#FFFFFF',
    },
    subHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    candidatesCountText: {
      fontSize: rfValue(11),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
      fontVariant: ['tabular-nums'],
    },
    selectAllText: {
      fontSize: rfValue(11.5),
      fontFamily: FontFamily.bold,
      color: theme.colors.primary,
    },
    flatList: {
      flexGrow: 0,
    },
    centerContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 36,
      paddingHorizontal: 24,
    },
    emptyText: {
      fontSize: rfValue(12.5),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    footerLoader: {
      paddingVertical: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 12,
      borderTopWidth: 1,
      borderTopColor: theme.colors.border,
      gap: 10,
    },
    cancelBtn: {
      flex: 1,
      height: 42,
      borderRadius: 10,
      backgroundColor: theme.colors.inputBackground,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cancelBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.bold,
      color: theme.colors.textSecondary,
    },
    submitBtn: {
      flex: 2,
      height: 42,
      borderRadius: 10,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    submitBtnDisabled: {
      opacity: 0.5,
    },
    submitBtnText: {
      color: '#FFFFFF',
      fontSize: rfValue(13),
      fontFamily: FontFamily.bold,
    },
    hidden: {
      opacity: 0,
    },
    spinnerOverlay: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'center',
      alignItems: 'center',
    },
  });
