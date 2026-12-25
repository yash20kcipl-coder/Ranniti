import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, RefreshControl, StatusBar } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { RootState } from '../../store/store';
import { useLanguage } from '../../languages';
import { useAppTheme } from '../../hooks/useAppTheme';
import { profileStyles } from './styles';
import {
  logoutAction,
  fetchProfileAndRoleAccessAction,
  fetchLinkedProfilesAction,
  switchProfileAction,
} from '../../store/actions/auth';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatRoleLabel } from '../../utils/roleLabel';

import { ProfileHeaderCard } from './components/ProfileHeaderCard';
import { ProfileContactSection } from './components/ProfileContactSection';
import { ProfileJurisdictionSection } from './components/ProfileJurisdictionSection';
import { ProfileSettingsSection } from './components/ProfileSettingsSection';
import { ProfileSwitchSection, LinkedProfileItem } from './components/ProfileSwitchSection';
import { ProfileLogoutSection } from './components/ProfileLogoutSection';
import { ProfileSkeleton } from './components/ProfileSkeleton';

export const ProfileScreen: React.FC = () => {
  const dispatch = useDispatch<any>();
  const navigation = useNavigation<any>();
  const { t, language, setLanguage } = useLanguage();
  const user = useSelector((state: RootState) => state.auth.user);
  const linkedProfiles = useSelector((state: RootState) => state.auth.linkedProfiles || []);
  const { theme, styles } = useAppTheme<ReturnType<typeof profileStyles>>(profileStyles);

  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(!user);
  const [profilesLoading, setProfilesLoading] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingSwitchProfile, setPendingSwitchProfile] = useState<LinkedProfileItem | null>(null);
  const [isSwitchingProfile, setIsSwitchingProfile] = useState(false);

  const canGoBack = Boolean(navigation?.canGoBack && navigation.canGoBack());
  const handleLeftPress = () => {
    if (canGoBack) {
      navigation.goBack();
    } else if (navigation?.openDrawer) {
      navigation.openDrawer();
    }
  };

  // Hydrate user profile & linked profiles on initial screen mount
  useEffect(() => {
    let mounted = true;
    setProfilesLoading(true);
    Promise.all([
      dispatch(fetchProfileAndRoleAccessAction()),
      dispatch(fetchLinkedProfilesAction()),
    ]).finally(() => {
      if (mounted) {
        setInitialLoading(false);
        setProfilesLoading(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [dispatch]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    Promise.all([
      dispatch(fetchProfileAndRoleAccessAction()),
      dispatch(fetchLinkedProfilesAction()),
    ]).finally(() => {
      setRefreshing(false);
    });
  }, [dispatch]);

  const handleConfirmSwitchProfile = async () => {
    if (!pendingSwitchProfile) return;
    setIsSwitchingProfile(true);
    try {
      await dispatch(switchProfileAction(pendingSwitchProfile.tenantDbName));
    } finally {
      setIsSwitchingProfile(false);
      setPendingSwitchProfile(null);
    }
  };

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await dispatch(logoutAction());
    } finally {
      setIsLoggingOut(false);
      setShowLogoutModal(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentPadding}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
            tintColor="#FFFFFF"
          />
        }
      >
        {initialLoading && !user ? (
          <ProfileSkeleton theme={theme} />
        ) : (
          <>
            <ProfileHeaderCard
              user={user}
              t={t}
              theme={theme}
              canGoBack={canGoBack}
              onLeftPress={handleLeftPress}
            />

            <ProfileContactSection
              user={user}
              t={t}
              theme={theme}
            />

            <ProfileJurisdictionSection
              user={user}
              t={t}
              theme={theme}
            />

            <ProfileSettingsSection
              language={language}
              setLanguage={setLanguage}
              t={t}
              theme={theme}
            />

            <ProfileSwitchSection
              profiles={linkedProfiles}
              loading={profilesLoading}
              onSelectProfile={(profile) => setPendingSwitchProfile(profile)}
              t={t}
              theme={theme}
            />

            <ProfileLogoutSection
              onPressLogout={() => setShowLogoutModal(true)}
              t={t}
              theme={theme}
            />
          </>
        )}
      </ScrollView>

      <ConfirmModal
        position="bottom"
        visible={Boolean(pendingSwitchProfile)}
        variant="info"
        title={t('confirmSwitchProfile')}
        message={
          pendingSwitchProfile
            ? `${pendingSwitchProfile.organizationName} (${formatRoleLabel(pendingSwitchProfile.role, pendingSwitchProfile.roleName, t('acLeader'))})\n\n${t('switchProfileConfirmMsg')}`
            : t('switchProfileConfirmMsg')
        }
        confirmText={t('switchAction')}
        cancelText={t('cancel')}
        icon="account-switch-outline"
        loading={isSwitchingProfile}
        onConfirm={handleConfirmSwitchProfile}
        onClose={() => !isSwitchingProfile && setPendingSwitchProfile(null)}
      />

      <ConfirmModal
        visible={showLogoutModal}
        variant="danger"
        title={t('confirmLogout')}
        message={t('logoutConfirmMessage')}
        confirmText={t('logout')}
        cancelText={t('cancel')}
        icon="logout"
        loading={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onClose={() => setShowLogoutModal(false)}
      />
    </View>
  );
};

export default ProfileScreen;
