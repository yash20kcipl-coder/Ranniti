import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { TabView, Route } from 'react-native-tab-view';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState } from '../../store/store';
import { SCREENS } from '../../navigation/constants';
import {
  fetchSyncedContactsAction,
  syncDeviceContactsAction,
  removeSyncedContactAction,
  setDeviceContactsAction,
} from '../../store/actions/contactSync';
import { fetchVoterByIdAction } from '../../store/actions/voters';
import { SyncedContactVoter, DeviceContactItem } from '../../store/reducers/contactSync';
import { useLanguage } from '../../languages';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useDebouncedEffect } from '../../hooks/useDebouncedEffect';
import { Skeleton } from '../../components/Skeleton';
import { ConfirmModal } from '../../components/ConfirmModal';
import { MaterialDesignIcons } from '../../components/MaterialDesignIcons';
import { hasVoterPermission } from '../../utils/permissionUtils';
import { canEditAnyVoterField } from '../VoterModule/voterForm';
import { listSize, listText } from '../VoterModule/listTokens';
import { Voter } from '../../store/reducers/voters';
import { SearchHeaderWithFilter } from '../../components/SearchHeaderWithFilter';
import { PermissionsPopUp } from '../../components/Permissions';
import { MdFlatList } from '../../components';
import { MyContactCard } from './components/MyContactCard';
import { SyncedContactCard } from './components/SyncedContactCard';
import { fetchDeviceContacts } from '../../utils/contactReader';
import toast from '../../utils/toast';
import { Theme } from '../../constants/theme';

export const ContactSyncScreen: React.FC = () => {
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { t } = useLanguage();
  const layout = useWindowDimensions();
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === '#0F172A';
  const styles = useMemo(() => getStyles(theme, isDark), [theme, isDark]);

  const { deviceContacts, syncedVoters, loading, syncing, totalSyncedCount, pagination } = useSelector(
    (state: RootState) => state.contactSync
  );
  const userAccess = useSelector((state: RootState) => (state.auth as any).access);
  const canEditSyncedVoter = canEditAnyVoterField((permission) =>
    hasVoterPermission(userAccess, permission)
  );

  const [index, setIndex] = useState(0);
  const [search, setSearch] = useState('');
  const [isUnlinkingLoading, setIsUnlinkingLoading] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [unlinkingTarget, setUnlinkingTarget] = useState<SyncedContactVoter | null>(null);
  const [loadingEditVoterId, setLoadingEditVoterId] = useState<string | null>(null);

  const syncedByPhone = useMemo(() => {
    const map = new Map<string, SyncedContactVoter>();
    syncedVoters.forEach((v) => {
      const key = (v.devicePhone || v.mobileNo || '').replace(/\D/g, '').slice(-10);
      if (key) {
        map.set(key, v);
      }
    });
    return map;
  }, [syncedVoters]);

  const handleOpenVoterDetail = useCallback(
    (item: SyncedContactVoter) => {
      if (!item?.voterId) return;
      const englishName = item.englishName || item.name || '';
      const hindiName = item.hindiName || '';
      const mobile = item.mobileNo || item.devicePhone || '';
      const boothNo = item.boothName || (item.boothNo ? `${t('booth')} #${item.boothNo}` : '');
      const initialVoter: Voter = {
        id: item.voterId,
        name: englishName || hindiName,
        englishName,
        hindiName,
        relativeName: '',
        age: 0,
        gender: '' as Voter['gender'],
        epicNo: item.epicNo || '',
        mobile,
        mobileNo: mobile,
        email: item.email || '',
        image: item.avatar || '',
        avatar: item.avatar || '',
        pcName: '',
        acName: '',
        wardNo: '',
        boothNo,
        boothName: item.boothName || '',
        boothNumber: item.boothNo || '',
        serialNo: 0,
        houseNo: item.houseNo || '',
        village: item.village || '',
        address: '',
        supportingParty: '',
        politicalView: 'Pending',
        status: item.status || 'Active',
      };
      navigation.navigate(SCREENS.VOTER_DETAIL, { voter: initialVoter });
    },
    [navigation, t]
  );

  const handleOpenMyContactDetail = useCallback(
    (item: DeviceContactItem) => {
      const key = item.phone.replace(/\D/g, '').slice(-10);
      const matched = syncedByPhone.get(key);
      if (matched) {
        handleOpenVoterDetail(matched);
      }
    },
    [syncedByPhone, handleOpenVoterDetail]
  );

  const handleOpenEditVoter = useCallback(
    async (item: SyncedContactVoter) => {
      if (loadingEditVoterId) return;
      try {
        setLoadingEditVoterId(item.voterId);
        const fullVoter = await dispatch(fetchVoterByIdAction(item.voterId));
        if (fullVoter) {
          navigation.navigate(SCREENS.ADD_EDIT_VOTER, { voter: fullVoter });
        } else {
          toast.error(t('failedToLoadVoterDetails'));
        }
      } finally {
        setLoadingEditVoterId(null);
      }
    },
    [dispatch, loadingEditVoterId, navigation, t]
  );

  const routes = useMemo<Route[]>(
    () => [
      { key: 'synced_contacts', title: t('syncedContacts') || 'Synced Contacts' },
      { key: 'my_contacts', title: t('myContacts') || 'My Contacts' },
    ],
    [t]
  );

  useDebouncedEffect(
    () => {
      dispatch(fetchSyncedContactsAction(1, false, search));
    },
    [search],
    150
  );

  const handleRefresh = useCallback(() => {
    dispatch(fetchSyncedContactsAction(1, false, search));
  }, [dispatch, search]);

  const handleLoadMore = useCallback(() => {
    if (!loading && pagination.page < pagination.totalPages) {
      dispatch(fetchSyncedContactsAction(pagination.page + 1, true, search));
    }
  }, [dispatch, loading, pagination.page, pagination.totalPages, search]);

  const handleSyncPress = useCallback(() => {
    setShowPermissionModal(true);
  }, []);

  const handleRefreshMyContacts = useCallback(() => {
    if (deviceContacts.length === 0) {
      setShowPermissionModal(true);
    } else {
      handleRefresh();
    }
  }, [deviceContacts.length, handleRefresh]);

  const handlePermissionChecked = useCallback(
    async (granted: boolean) => {
      setShowPermissionModal(false);
      if (!granted) {
        toast.error(t('permissionDenied') || 'Contacts permission denied');
        return;
      }

      try {
        const contacts = await fetchDeviceContacts();
        if (contacts.length > 0) {
          dispatch(setDeviceContactsAction(contacts));
          dispatch(
            syncDeviceContactsAction(
              contacts.map((c) => ({ name: c.name, phone: c.phone }))
            )
          );
        } else {
          dispatch(syncDeviceContactsAction());
        }
      } catch {
        toast.error('Failed to read device contacts');
      }
    },
    [dispatch, t]
  );

  const handleConfirmUnlink = async () => {
    if (!unlinkingTarget) return;
    setIsUnlinkingLoading(true);
    try {
      await dispatch(removeSyncedContactAction(unlinkingTarget.voterId));
    } finally {
      setIsUnlinkingLoading(false);
      setUnlinkingTarget(null);
    }
  };

  const filteredDeviceContacts = useMemo(() => {
    if (!search || !search.trim()) return deviceContacts;
    const term = search.trim().toLowerCase();
    const cleanSearchDigits = term.replace(/\D/g, '');
    return deviceContacts.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (cleanSearchDigits.length > 0 && c.phone.replace(/\D/g, '').includes(cleanSearchDigits))
    );
  }, [deviceContacts, search]);

  const renderSkeletonList = () => (
    <View style={styles.skeletonContainer}>
      {[1, 2, 3, 4, 5, 6].map((key) => (
        <View key={key} style={styles.skeletonRow}>
          <View style={styles.skeletonHeader}>
            <Skeleton width={listSize.avatar} height={listSize.avatar} borderRadius={listSize.avatar / 2} />
            <View style={styles.skeletonCol}>
              <Skeleton width="58%" height={14} borderRadius={4} />
              <Skeleton width="42%" height={11} borderRadius={4} />
              <Skeleton width="34%" height={11} borderRadius={4} />
            </View>
          </View>
          <View style={styles.skeletonBottom}>
            <View style={styles.skeletonActions}>
              <Skeleton width={listSize.rowControl} height={listSize.rowControl} borderRadius={listSize.radius} />
              <Skeleton width={listSize.rowControl} height={listSize.rowControl} borderRadius={listSize.radius} />
              <Skeleton width={listSize.rowControl} height={listSize.rowControl} borderRadius={listSize.radius} />
            </View>
            <Skeleton width="28%" height={12} borderRadius={4} />
          </View>
        </View>
      ))}
    </View>
  );

  const renderMyContactsScene = () => (
    <MdFlatList<DeviceContactItem>
      data={filteredDeviceContacts}
      paginationProps={{ count: 50 }}
      contentContainerStyle={styles.listContent}
      refresh={handleRefreshMyContacts}
      renderItem={({ item }: { item: DeviceContactItem }) => (
        <MyContactCard
          item={item}
          theme={theme}
          onPress={handleOpenMyContactDetail}
        />
      )}
      ListEmptyComponent={
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <MaterialDesignIcons name="phone" size={28} color={theme.colors.textSecondary} />
          </View>
          <Text style={styles.emptyTitle}>{t('noDeviceContacts')}</Text>
          <Text style={styles.emptySubtitle}>{t('noDeviceContactsDesc')}</Text>
          <TouchableOpacity
            style={styles.emptyActionBtn}
            onPress={handleSyncPress}
            disabled={syncing}
            activeOpacity={0.8}
          >
            <MaterialDesignIcons name="refresh" size={14} color="#FFFFFF" />
            <Text style={styles.emptyActionBtnText}>{t('syncContactsBtn')}</Text>
          </TouchableOpacity>
        </View>
      }
    />
  );

  const renderSyncedContactsScene = () => {
    if (loading && syncedVoters.length === 0) {
      return renderSkeletonList();
    }

    return (
      <MdFlatList<SyncedContactVoter>
        data={syncedVoters}
        contentContainerStyle={styles.listContent}
        refresh={handleRefresh}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        renderItem={({ item }: { item: SyncedContactVoter }) => (
          <SyncedContactCard
            item={item}
            theme={theme}
            onPress={handleOpenVoterDetail}
            onRequestUnlink={setUnlinkingTarget}
            canEditVoter={canEditSyncedVoter}
            isLoadingEdit={loadingEditVoterId === item.voterId}
            onRequestEdit={handleOpenEditVoter}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <MaterialDesignIcons name="users" size={28} color={theme.colors.textSecondary} />
            </View>
            <Text style={styles.emptyTitle}>{t('noSyncedContacts')}</Text>
            <Text style={styles.emptySubtitle}>{t('noSyncedContactsDesc')}</Text>
          </View>
        }
      />
    );
  };

  const renderScene = ({ route }: { route: Route }) => {
    switch (route.key) {
      case 'my_contacts':
        return renderMyContactsScene();
      case 'synced_contacts':
        return renderSyncedContactsScene();
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <SearchHeaderWithFilter
        showBackButton
        value={search}
        loadingCount={loading}
        onChangeText={setSearch}
        placeholder={t('search')}
        activeFilterId={routes[index]?.key}
        filterOptions={routes.map((r) => ({ id: r.key, label: r.title || '' }))}
        onSelectFilterOption={(id) => {
          const newIdx = routes.findIndex((r) => r.key === id);
          if (newIdx !== -1) {
            setIndex(newIdx);
          }
        }}
      />

      {/* Compact Single-Line Sync Bar */}
      <View style={styles.syncBanner}>
        <View style={styles.syncBannerInfo}>
          <View style={styles.syncIconBox}>
            <MaterialDesignIcons name="users" size={14} color={theme.colors.primary} />
          </View>
          <Text style={styles.syncCountText} numberOfLines={1}>
            <Text style={styles.syncCountVal}>{totalSyncedCount.toLocaleString()}</Text>{' '}
            {t('matchedInPhone')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.syncBtn, syncing && styles.syncBtnDisabled]}
          onPress={handleSyncPress}
          disabled={syncing}
          activeOpacity={0.8}
        >
          <View style={[styles.syncBtnInner, syncing && styles.hidden]}>
            <MaterialDesignIcons name="refresh" size={14} color="#FFFFFF" />
            <Text style={styles.syncBtnText}>{t('syncContactsBtn')}</Text>
          </View>
          {syncing ? (
            <View style={styles.syncSpinner} pointerEvents="none">
              <ActivityIndicator size="small" color="#FFFFFF" />
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      <TabView
        lazy
        style={styles.tabView}
        renderScene={renderScene}
        renderTabBar={() => null}
        onIndexChange={setIndex}
        navigationState={{ index, routes }}
        initialLayout={{ width: layout.width }}
      />

      <ConfirmModal
        variant="danger"
        cancelText={t('cancel')}
        title={t('unlinkContact')}
        isLoading={isUnlinkingLoading}
        onConfirm={handleConfirmUnlink}
        confirmText={t('unlinkContact')}
        visible={Boolean(unlinkingTarget)}
        message={t('unlinkContactConfirm')}
        onDismiss={() => setUnlinkingTarget(null)}
      />
      {showPermissionModal && (
        <PermissionsPopUp
          type="contacts"
          onCheck={handlePermissionChecked}
          onClose={() => setShowPermissionModal(false)}
        />
      )}
    </View>
  );
};

const getStyles = (theme: Theme, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface || '#FFFFFF',
    },
    tabView: {
      flex: 1,
    },
    syncBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: theme.colors.surface || '#FFFFFF',
      paddingHorizontal: 16,
      paddingVertical: 9,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border || '#E2E8F0',
      gap: 10,
    },
    syncBannerInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
      minWidth: 0,
    },
    syncIconBox: {
      width: 28,
      height: 28,
      borderRadius: 8,
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.16)' : '#EFF6FF',
      alignItems: 'center',
      justifyContent: 'center',
    },
    syncCountText: {
      ...listText.body,
      color: theme.colors.textSecondary || '#64748B',
      flex: 1,
    },
    syncCountVal: {
      ...listText.bodyStrong,
      color: theme.colors.text || '#0F172A',
      fontVariant: ['tabular-nums'],
    },
    syncBtn: {
      backgroundColor: theme.colors.primary || '#1E40AF',
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      minHeight: 34,
      justifyContent: 'center',
    },
    syncBtnInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    hidden: {
      opacity: 0,
    },
    syncSpinner: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'center',
      alignItems: 'center',
    },
    syncBtnDisabled: {
      opacity: 0.65,
    },
    syncBtnText: {
      ...listText.captionStrong,
      color: '#FFFFFF',
    },
    listContent: {
      flexGrow: 1,
      paddingBottom: 32,
    },
    skeletonContainer: {
      flex: 1,
      backgroundColor: theme.colors.surface || '#FFFFFF',
    },
    skeletonRow: {
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderColor: theme.colors.border || '#E2E8F0',
      gap: 10,
    },
    skeletonHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    skeletonCol: {
      flex: 1,
      gap: 5,
    },
    skeletonBottom: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    skeletonActions: {
      flexDirection: 'row',
      gap: 8,
    },
    emptyContainer: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 32,
      paddingVertical: 60,
      gap: 8,
    },
    emptyIconCircle: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 4,
    },
    emptyTitle: {
      ...listText.name,
      color: theme.colors.text || '#1E293B',
      textAlign: 'center',
    },
    emptySubtitle: {
      ...listText.caption,
      color: theme.colors.textSecondary || '#64748B',
      textAlign: 'center',
    },
    emptyActionBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: theme.colors.primary || '#1E40AF',
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 8,
      marginTop: 8,
    },
    emptyActionBtnText: {
      ...listText.captionStrong,
      color: '#FFFFFF',
    },
  });

export default ContactSyncScreen;
