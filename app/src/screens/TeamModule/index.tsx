import {
  fetchTeamMembersAction,
  deleteTeamMemberAction,
} from '../../store/actions/team';
import { teamStyles } from './styles';
import { useLanguage } from '../../languages';
import { RootState } from '../../store/store';
import { SCREENS } from '../../navigation/constants';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useSelector, useDispatch } from 'react-redux';
import { TabView, Route } from 'react-native-tab-view';
import { useNavigation } from '@react-navigation/native';
import { canCreateTeamMember } from '../../utils/permissionUtils';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, FlatList, RefreshControl, useWindowDimensions } from 'react-native';

import { Fab, ConfirmModal } from '../../components';
import { TeamSkeleton } from './components/TeamSkeleton';
import { TeamListHeader } from './components/TeamListHeader';
import { TeamMemberCard } from './components/TeamMemberCard';
import { TeamEmptyState } from './components/TeamEmptyState';

export const AddTeamMemberScreen: React.FC<{ route?: any }> = ({ route }) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const layout = useWindowDimensions();
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [memberToDelete, setMemberToDelete] = useState<any | null>(null);
  const auth = useSelector((state: RootState) => state.auth);
  const userAccess = (auth as any).access;
  const isAuthorizedToCreate = canCreateTeamMember(userAccess);
  const { styles, theme } = useAppTheme<ReturnType<typeof teamStyles>>(teamStyles);
  const { members, loading, loadingMore, isSubmitting, pagination } = useSelector(
    (state: RootState) => state.team
  );

  const routes = useMemo<Route[]>(() => {
    const list: Route[] = [];
    if (userAccess?.canCreateRoles?.includes('ac_leader') || (auth as any).role === 'pc_leader') {
      list.push({ key: 'ac_leader', title: t('acLeader') || 'Leader' });
    }
    list.push({ key: 'sub_leader', title: t('subLeader') || 'Sub Leader' });
    list.push({ key: 'supporter', title: t('supporter') || 'Supporter' });
    return list;
  }, [auth, userAccess, t]);

  const [index, setIndex] = useState(() => {
    if (route?.params?.initialRoleFilter && routes?.length) {
      const idx = routes.findIndex((r) => r.key === route.params.initialRoleFilter);
      return idx !== -1 ? idx : 0;
    }
    return 0;
  });

  const [selectedRoleFilter, setSelectedRoleFilter] = useState(
    route?.params?.initialRoleFilter || routes[0]?.key || 'sub_leader'
  );

  useEffect(() => {
    if (route?.params?.initialRoleFilter) {
      const targetRole = route.params.initialRoleFilter;
      const targetIdx = routes.findIndex((r) => r.key === targetRole);
      if (targetIdx !== -1) {
        setIndex(targetIdx);
        setSelectedRoleFilter(targetRole);
      }
    }
  }, [route?.params?.initialRoleFilter, routes]);

  // Debounced fetch for team members (page 1)
  useDebouncedEffect(() => {
    dispatch(fetchTeamMembersAction({
      search: search.trim() || undefined,
      role: selectedRoleFilter === 'all' ? undefined : selectedRoleFilter,
      page: 1,
      append: false,
    }));
  }, [dispatch, search, selectedRoleFilter], 150);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await dispatch(
        fetchTeamMembersAction({
          search: search.trim() || undefined,
          role: selectedRoleFilter === 'all' ? undefined : selectedRoleFilter,
          page: 1,
          append: false,
        })
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [dispatch, search, selectedRoleFilter]);

  const handleLoadMore = useCallback(() => {
    if (
      !loading &&
      !loadingMore &&
      pagination?.hasMore &&
      members.length > 0 &&
      pagination.page < pagination.totalPages
    ) {
      dispatch(
        fetchTeamMembersAction({
          search: search.trim() || undefined,
          role: selectedRoleFilter === 'all' ? undefined : selectedRoleFilter,
          page: pagination.page + 1,
          append: true,
        })
      );
    }
  }, [dispatch, loading, loadingMore, pagination, members.length, search, selectedRoleFilter]);

  const handleIndexChange = useCallback(
    (newIndex: number) => {
      const newRole = routes[newIndex]?.key || routes[0]?.key || 'sub_leader';
      setIndex(newIndex);
      setSelectedRoleFilter(newRole);
    },
    [routes]
  );

  const handleEditMember = useCallback(
    (member: any) => {
      navigation.navigate(SCREENS.ONBOARD_TEAM_MEMBER, { member });
    },
    [navigation]
  );

  const handleDeleteMember = useCallback((member: any) => {
    setMemberToDelete(member);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (memberToDelete) {
      dispatch(
        deleteTeamMemberAction(memberToDelete.id, () => {
          setMemberToDelete(null);
        })
      );
    }
  }, [dispatch, memberToDelete]);

  const canGoBack = Boolean(navigation?.canGoBack && navigation.canGoBack());
  const handleBackPress = () => {
    if (canGoBack) {
      navigation.goBack();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  const renderScene = useCallback(() => (
    <FlatList
      data={members}
      keyExtractor={(item) => String(item.id)}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
      onEndReached={handleLoadMore}
      onEndReachedThreshold={0.4}
      ListFooterComponent={loadingMore ? <TeamSkeleton /> : undefined}
      renderItem={({ item }: { item: any }) => (
        <TeamMemberCard
          member={item}
          onEdit={handleEditMember}
          onDelete={handleDeleteMember}
          canManage={isAuthorizedToCreate}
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
        loading ? (
          <View>
            <TeamSkeleton />
            <TeamSkeleton />
            <TeamSkeleton />
            <TeamSkeleton />
            <TeamSkeleton />
          </View>
        ) : (
          <TeamEmptyState
            onClearFilters={() => {
              setSearch('');
              setIndex(0);
              setSelectedRoleFilter(routes[0]?.key || 'sub_leader');
            }}
            canCreate={isAuthorizedToCreate}
            hasFilters={Boolean(search.trim())}
            onAddPress={() => navigation.navigate(SCREENS.ONBOARD_TEAM_MEMBER)}
          />
        )
      }
    />
  ), [
    loading,
    loadingMore,
    isRefreshing,
    members,
    handleRefresh,
    handleLoadMore,
    theme,
    styles.listContent,
    search,
    routes,
    isAuthorizedToCreate,
    handleEditMember,
    handleDeleteMember,
    navigation,
  ]);

  return (
    <View style={styles.container}>
      <TeamListHeader
        search={search}
        onSearch={setSearch}
        onBackPress={handleBackPress}
        tabs={routes.map((r) => ({ id: r.key, label: r.title || '' }))}
        activeTabId={routes[index]?.key || ''}
        onSelectTab={(id) => {
          const newIdx = routes.findIndex((r) => r.key === id);
          if (newIdx !== -1) handleIndexChange(newIdx);
        }}
        totalCount={pagination?.total ?? members.length}
        loading={loading && members.length === 0}
      />

      <TabView
        lazy
        style={styles.tabView}
        renderScene={renderScene}
        renderTabBar={() => null}
        onIndexChange={handleIndexChange}
        navigationState={{ index, routes }}
        initialLayout={{ width: layout.width }}
      />

      {isAuthorizedToCreate && (
        <Fab
          size={20}
          icon="plus"
          onPress={() => navigation.navigate(SCREENS.ONBOARD_TEAM_MEMBER)}
        />
      )}

      <ConfirmModal
        visible={Boolean(memberToDelete)}
        title={t('deleteConfirmTitle') || 'Remove Team Member'}
        message={
          memberToDelete
            ? `${t('deleteConfirmMessage') || 'Are you sure you want to remove this team member? This action cannot be undone.'} (${memberToDelete.name})`
            : ''
        }
        confirmText={t('delete') || 'Delete'}
        cancelText={t('cancel') || 'Cancel'}
        variant="danger"
        isLoading={isSubmitting}
        onDismiss={() => {
          if (!isSubmitting) {
            setMemberToDelete(null);
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
};

export default AddTeamMemberScreen;
