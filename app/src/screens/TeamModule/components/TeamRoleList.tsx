import React, { useState, useCallback } from 'react';
import { View, FlatList, RefreshControl } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../../store/store';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { fetchTeamMembersAction } from '../../../store/actions/team';
import { useDebouncedEffect } from '../../../hooks/useDebouncedEffect';
import { EMPTY_TEAM_BUCKET, TeamMember } from '../../../store/reducers/team';
import { teamStyles } from '../styles';
import { TeamSkeleton } from './TeamSkeleton';
import { TeamMemberCard } from './TeamMemberCard';
import { TeamEmptyState } from './TeamEmptyState';

interface TeamRoleListProps {
  role: string;
  search: string;
  isActive: boolean;
  canManage: boolean;
  onClearSearch: () => void;
  onAddPress: () => void;
  onEditMember: (member: TeamMember) => void;
  onDeleteMember: (member: TeamMember) => void;
}

export const TeamRoleList: React.FC<TeamRoleListProps> = ({
  role,
  search,
  isActive,
  canManage,
  onClearSearch,
  onAddPress,
  onEditMember,
  onDeleteMember,
}) => {
  const dispatch = useDispatch<any>();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { styles, theme } = useAppTheme<ReturnType<typeof teamStyles>>(teamStyles);
  const bucket = useSelector(
    (state: RootState) => state.team.byRole[role] ?? EMPTY_TEAM_BUCKET
  );

  const normalizedSearch = search.trim();
  const isStale = !bucket.loaded || bucket.queryKey !== normalizedSearch;
  const showSkeleton = bucket.loading || (isStale && !bucket.error);
  const displayedMembers = isStale ? [] : bucket.members;

  // Fetch only when this role tab is active and its cached bucket is missing or matches a different search
  useDebouncedEffect(
    () => {
      if (!isActive || !isStale) return;
      dispatch(
        fetchTeamMembersAction({
          role,
          search: normalizedSearch || undefined,
          page: 1,
          append: false,
        })
      );
    },
    [dispatch, role, normalizedSearch, isActive, isStale],
    150
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await dispatch(
        fetchTeamMembersAction({
          role,
          search: normalizedSearch || undefined,
          page: 1,
          append: false,
        })
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [dispatch, role, normalizedSearch]);

  const handleLoadMore = useCallback(() => {
    if (
      !bucket.loading &&
      !bucket.loadingMore &&
      !isStale &&
      bucket.pagination.hasMore &&
      bucket.members.length > 0 &&
      bucket.pagination.page < bucket.pagination.totalPages
    ) {
      dispatch(
        fetchTeamMembersAction({
          role,
          search: normalizedSearch || undefined,
          page: bucket.pagination.page + 1,
          append: true,
        })
      );
    }
  }, [
    dispatch,
    role,
    normalizedSearch,
    isStale,
    bucket.loading,
    bucket.loadingMore,
    bucket.pagination,
    bucket.members.length,
  ]);

  return (
    <FlatList
      data={displayedMembers}
      keyExtractor={(item) => String(item.id)}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.4}
      ListFooterComponent={bucket.loadingMore ? <TeamSkeleton /> : undefined}
      renderItem={({ item }: { item: TeamMember }) => (
        <TeamMemberCard
          member={item}
          onEdit={onEditMember}
          onDelete={onDeleteMember}
          canManage={canManage}
        />
      )}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
      ListEmptyComponent={
        showSkeleton ? (
          <View>
            <TeamSkeleton />
            <TeamSkeleton />
            <TeamSkeleton />
            <TeamSkeleton />
            <TeamSkeleton />
          </View>
        ) : (
          <TeamEmptyState
            onClearFilters={onClearSearch}
            canCreate={canManage}
            hasFilters={Boolean(normalizedSearch)}
            onAddPress={onAddPress}
          />
        )
      }
    />
  );
};

export default TeamRoleList;
