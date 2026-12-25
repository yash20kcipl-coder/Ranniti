import { deleteTeamMemberAction } from '../../store/actions/team';
import { EMPTY_TEAM_BUCKET, TeamMember } from '../../store/reducers/team';
import { teamStyles } from './styles';
import { useLanguage } from '../../languages';
import { RootState } from '../../store/store';
import { SCREENS } from '../../navigation/constants';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useSelector, useDispatch } from 'react-redux';
import { TabView, Route } from 'react-native-tab-view';
import { useNavigation } from '@react-navigation/native';
import { canCreateTeamMember } from '../../utils/permissionUtils';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';

import { Fab, ConfirmModal } from '../../components';
import { TeamRoleList } from './components/TeamRoleList';
import { TeamListHeader } from './components/TeamListHeader';

export const AddTeamMemberScreen: React.FC<{ route?: any }> = ({ route }) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const layout = useWindowDimensions();
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [memberToDelete, setMemberToDelete] = useState<TeamMember | null>(null);
  const auth = useSelector((state: RootState) => state.auth);
  const userAccess = (auth as any).access;
  const isAuthorizedToCreate = canCreateTeamMember(userAccess);
  const { styles } = useAppTheme<ReturnType<typeof teamStyles>>(teamStyles);
  const isSubmitting = useSelector((state: RootState) => state.team.isSubmitting);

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

  const safeIndex = routes.length > 0 ? Math.min(index, routes.length - 1) : 0;
  const activeRole = routes[safeIndex]?.key || 'sub_leader';

  const activeBucket = useSelector(
    (state: RootState) => state.team.byRole[activeRole] ?? EMPTY_TEAM_BUCKET
  );
  const normalizedSearch = search.trim();
  const activeBucketStale = !activeBucket.loaded || activeBucket.queryKey !== normalizedSearch;

  useEffect(() => {
    if (route?.params?.initialRoleFilter) {
      const targetRole = route.params.initialRoleFilter;
      const targetIdx = routes.findIndex((r) => r.key === targetRole);
      if (targetIdx !== -1) {
        setIndex(targetIdx);
      }
    }
  }, [route?.params?.initialRoleFilter, routes]);

  const handleIndexChange = useCallback((newIndex: number) => {
    setIndex(newIndex);
  }, []);

  const handleAddPress = useCallback(() => {
    navigation.navigate(SCREENS.ONBOARD_TEAM_MEMBER);
  }, [navigation]);

  const handleClearSearch = useCallback(() => {
    setSearch('');
  }, []);

  const handleEditMember = useCallback(
    (member: TeamMember) => {
      navigation.navigate(SCREENS.ONBOARD_TEAM_MEMBER, { member });
    },
    [navigation]
  );

  const handleDeleteMember = useCallback((member: TeamMember) => {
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

  const renderScene = useCallback(
    ({ route: sceneRoute }: { route: Route }) => (
      <TeamRoleList
        role={sceneRoute.key}
        search={search}
        isActive={sceneRoute.key === activeRole}
        canManage={isAuthorizedToCreate}
        onClearSearch={handleClearSearch}
        onAddPress={handleAddPress}
        onEditMember={handleEditMember}
        onDeleteMember={handleDeleteMember}
      />
    ),
    [
      search,
      activeRole,
      isAuthorizedToCreate,
      handleClearSearch,
      handleAddPress,
      handleEditMember,
      handleDeleteMember,
    ]
  );

  return (
    <View style={styles.container}>
      <TeamListHeader
        search={search}
        onSearch={setSearch}
        onBackPress={handleBackPress}
        tabs={routes.map((r) => ({ id: r.key, label: r.title || '' }))}
        activeTabId={activeRole}
        onSelectTab={(id) => {
          const newIdx = routes.findIndex((r) => r.key === id);
          if (newIdx !== -1) handleIndexChange(newIdx);
        }}
        totalCount={activeBucketStale ? 0 : activeBucket.pagination.total}
        loading={
          (activeBucketStale && !activeBucket.error) ||
          (activeBucket.loading && activeBucket.members.length === 0)
        }
      />

      <TabView
        lazy
        style={styles.tabView}
        renderScene={renderScene}
        renderTabBar={() => null}
        onIndexChange={handleIndexChange}
        navigationState={{ index: safeIndex, routes }}
        initialLayout={{ width: layout.width }}
      />

      {isAuthorizedToCreate && (
        <Fab
          size={20}
          icon="plus"
          onPress={handleAddPress}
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
