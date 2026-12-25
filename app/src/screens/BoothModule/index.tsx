import {
  fetchAssignedBoothsAction,
  loadMoreAssignedBoothsAction,
  setBoothSearchAction,
} from '../../store/actions/booths';
import { boothStyles } from './styles';
import { RootState } from '../../store/store';
import { BoothCard } from './components/BoothCard';
import { navigatToVoters } from '../../navigation';
import React, { useState, useCallback } from 'react';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { BoothItem } from '../../store/reducers/booths';
import { BoothSkeleton } from './components/BoothSkeleton';
import { BoothListHeader } from './components/BoothListHeader';
import { BoothEmptyState } from './components/BoothEmptyState';
import { View, FlatList, RefreshControl } from 'react-native';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';

export const AssignedBoothsScreen: React.FC = () => {
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { theme, styles } = useAppTheme<ReturnType<typeof boothStyles>>(boothStyles);

  const { booths, loading, loadingMore, pagination, search } = useSelector(
    (state: RootState) => state.booths
  );
  const [searchInput, setSearchInput] = useState(search);
  const [refreshing, setRefreshing] = useState(false);

  // Debounced fetch on search or screen load (Rule 13)
  useDebouncedEffect(() => {
    dispatch(setBoothSearchAction(searchInput));
    dispatch(fetchAssignedBoothsAction(1, false, searchInput));
  }, [dispatch, searchInput], 150);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await dispatch(fetchAssignedBoothsAction(1, false, searchInput));
    } finally {
      setRefreshing(false);
    }
  }, [dispatch, searchInput]);

  const handleLoadMore = useCallback(() => {
    if (
      !loading &&
      !loadingMore &&
      pagination?.hasMore &&
      booths.length > 0 &&
      pagination.page < pagination.totalPages
    ) {
      dispatch(loadMoreAssignedBoothsAction());
    }
  }, [dispatch, loading, loadingMore, pagination, booths.length]);

  const handleClearSearch = useCallback(() => {
    setSearchInput('');
  }, []);

  const handleNavigateToVoters = useCallback((booth: BoothItem) => {
    navigatToVoters({
      boothId: booth.id,
      boothName: booth.name,
      boothNo: String(booth.boothNumber),
    });
  }, []);

  const canGoBack = Boolean(navigation?.canGoBack && navigation.canGoBack());
  const handleBackPress = () => {
    if (canGoBack) {
      navigation.goBack();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  const renderBoothItem = useCallback(
    ({ item }: { item: BoothItem }) => (
      <BoothCard
        booth={item}
        onPress={handleNavigateToVoters}
        onPressVoters={handleNavigateToVoters}
      />
    ),
    [handleNavigateToVoters]
  );

  return (
    <View style={styles.container}>
      <BoothListHeader
        search={searchInput}
        onSearch={setSearchInput}
        onBackPress={handleBackPress}
        totalCount={pagination?.total ?? booths.length}
        loading={loading && booths.length === 0}
      />

      <FlatList<BoothItem>
        data={booths}
        renderItem={renderBoothItem}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        keyExtractor={(item: BoothItem) => String(item.id)}
        ListFooterComponent={loadingMore ? <BoothSkeleton /> : undefined}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor={theme.colors.primary}
          />
        }
        ListEmptyComponent={
          loading ? (
            <View>
              <BoothSkeleton />
              <BoothSkeleton />
              <BoothSkeleton />
              <BoothSkeleton />
              <BoothSkeleton />
            </View>
          ) : (
            <BoothEmptyState
              searchQuery={searchInput}
              onClearSearch={handleClearSearch}
              onRefresh={handleRefresh}
            />
          )
        }
      />
    </View>
  );
};

export default AssignedBoothsScreen;
