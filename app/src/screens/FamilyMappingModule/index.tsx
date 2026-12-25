import NoData from '../../components/NoData';
import { RootState } from '../../store/store';
import { useLanguage } from '../../languages';
import { familyMappingStyles } from './styles';
import { FamilyCard } from './components/FamilyCard';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useSelector, useDispatch } from 'react-redux';
import { BoothMasterItem } from '../../store/reducers/master';
import { FamilyGroup } from '../../store/reducers/familyMapping';
import { FamilyListHeader } from './components/FamilyListHeader';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import { FamilyCardSkeleton } from './components/FamilyCardSkeleton';
import { View, FlatList, RefreshControl } from 'react-native';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { fetchFilterMasterDataAction } from '../../store/actions/master';
import { fetchFamilyHeadsAction } from '../../store/actions/familyMapping';
import { BoothSelectModal } from '../../components/BoothSelectModal';

export const FamilyMappingScreen: React.FC = () => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { theme, styles } = useAppTheme<ReturnType<typeof familyMappingStyles>>(familyMappingStyles);

  // Redux state
  const user = useSelector((state: RootState) => state.auth?.user);
  const masterWards = useSelector((state: RootState) => state.master?.wards || []);
  const masterBooths = useSelector((state: RootState) => state.master?.booths || []);
  const {
    families,
    totalFamilies,
    totalMembers,
    page,
    totalPages,
    hasMore,
    loading,
    loadingMore,
  } = useSelector((state: RootState) => state.familyMapping);

  const assignedBoothIds: string[] = user?.assignedBoothIds || [];
  const isVolunteer = user?.role === 'supporter' || user?.role === 'sub_leader' || user?.role === 'volunteer';

  // Local state
  const [search, setSearch] = useState('');
  const [isBoothModalOpen, setIsBoothModalOpen] = useState(false);
  const [selectedBoothIds, setSelectedBoothIds] = useState<string[]>([]);
  const [expandedFamilyIds, setExpandedFamilyIds] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);

  // Fetch master booth/ward data on mount
  useEffect(() => {
    dispatch(fetchFilterMasterDataAction());
  }, [dispatch]);

  // Debounced fetch for family mapping data
  useDebouncedEffect(
    () => {
      dispatch(
        fetchFamilyHeadsAction({
          search,
          boothIds: selectedBoothIds.length > 0 ? selectedBoothIds : undefined,
          page: 1,
          append: false,
        })
      );
    },
    [dispatch, search, selectedBoothIds],
    150
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await dispatch(
        fetchFamilyHeadsAction({
          search,
          boothIds: selectedBoothIds.length > 0 ? selectedBoothIds : undefined,
          page: 1,
          append: false,
        })
      );
    } finally {
      setRefreshing(false);
    }
  }, [dispatch, search, selectedBoothIds]);

  const handleLoadMore = useCallback(() => {
    if (!loading && !loadingMore && hasMore && families.length > 0 && page < totalPages) {
      dispatch(
        fetchFamilyHeadsAction({
          search,
          boothIds: selectedBoothIds.length > 0 ? selectedBoothIds : undefined,
          page: page + 1,
          append: true,
        })
      );
    }
  }, [dispatch, loading, loadingMore, hasMore, families.length, page, totalPages, search, selectedBoothIds]);

  const handleToggle = useCallback((familyId: string) => {
    setExpandedFamilyIds((prev) => ({ ...prev, [familyId]: !prev[familyId] }));
  }, []);

  const selectableBooths = useMemo(() => {
    if (isVolunteer && assignedBoothIds.length > 0) {
      return masterBooths.filter((b: any) =>
        assignedBoothIds.map(String).includes(String(b.id))
      );
    }
    return masterBooths;
  }, [masterBooths, isVolunteer, assignedBoothIds]);

  const selectedBoothName = useMemo(() => {
    if (selectedBoothIds.length === 0) return undefined;
    if (selectedBoothIds.length === 1) {
      const found = masterBooths.find((b: BoothMasterItem) => String(b.id) === String(selectedBoothIds[0]));
      return found ? (found.name || `${t('booth')} #${found.boothNumber}`) : `1 ${t('booth')}`;
    }
    return `${selectedBoothIds.length} ${t('booths')}`;
  }, [selectedBoothIds, masterBooths, t]);

  const canGoBack = Boolean(navigation?.canGoBack && navigation.canGoBack());
  const handleBackPress = () => {
    if (canGoBack) {
      navigation.goBack();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  return (
    <View style={styles.container}>
      <FamilyListHeader
        search={search}
        onSearch={setSearch}
        onBackPress={handleBackPress}
        onFilterPress={() => setIsBoothModalOpen(true)}
        totalFamilies={totalFamilies || families.length}
        totalMembers={totalMembers}
        selectedBoothName={selectedBoothName}
        onClearBoothFilter={() => setSelectedBoothIds([])}
        isVolunteer={isVolunteer}
        loading={loading && families.length === 0}
      />

      <FlatList<FamilyGroup>
        data={families}
        keyExtractor={(item) => String(item.familyId)}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={loadingMore ? <FamilyCardSkeleton /> : undefined}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        renderItem={({ item }: { item: FamilyGroup }) => (
          <FamilyCard
            item={item}
            isExpanded={Boolean(expandedFamilyIds[item.familyId])}
            onToggle={handleToggle}
          />
        )}
        ListEmptyComponent={
          loading ? (
            <View>
              <FamilyCardSkeleton />
              <FamilyCardSkeleton />
              <FamilyCardSkeleton />
              <FamilyCardSkeleton />
              <FamilyCardSkeleton />
            </View>
          ) : (
            <NoData
              text={t('noFamiliesFound')}
              description={t('tryAdjustingFilters')}
              icon="home-search-outline"
            />
          )
        }
      />

      <BoothSelectModal
        visible={isBoothModalOpen}
        onDismiss={() => setIsBoothModalOpen(false)}
        selectedBoothIds={selectedBoothIds}
        onSelectBooths={(boothIds) => {
          setSelectedBoothIds(boothIds);
          setIsBoothModalOpen(false);
        }}
        booths={selectableBooths}
        wards={masterWards}
        singleSelect={false}
      />
    </View>
  );
};

export default FamilyMappingScreen;
