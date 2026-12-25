import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import { useSelector, useDispatch } from 'react-redux';
import { SafeImage } from '../SafeImage';
import { ConfirmModal } from '../ConfirmModal';
import { customDrawerStyles } from './styles';
import { useLanguage } from '../../languages';
import { getAppVersion } from '../../utils/version';
import { formatRoleLabel } from '../../utils/roleLabel';
import { useAppTheme } from '../../hooks/useAppTheme';
import { MaterialDesignIcons } from '../MaterialDesignIcons';
import { hasScreenAccess } from '../../utils/permissionUtils';
import { navigationRef } from '../../navigation/navigationUtils';
import { DRAWER_MENU, SCREENS } from '../../navigation/constants';
import { logoutAction, fetchLinkedProfilesAction } from '../../store/actions/auth';

// Map stack child routes to their parent drawer menu item so the active highlight stays accurate
const SUB_ROUTE_TO_DRAWER_MAP: Record<string, string> = {
  [SCREENS.VOTER_DETAIL]: SCREENS.VOTER_LIST,
  [SCREENS.ADD_EDIT_VOTER]: SCREENS.VOTER_LIST,
  [SCREENS.VOLUNTEER_DETAIL]: SCREENS.TEAM_MANAGEMENT,
  [SCREENS.ONBOARD_TEAM_MEMBER]: SCREENS.TEAM_MANAGEMENT,
};

const CustomDrawer = (props: DrawerContentComponentProps) => {
  const { state } = props;
  const { t } = useLanguage();
  const dispatch = useDispatch();
  const { user, access } = useSelector((s: any) => s.auth);
  const [logoutModalVisible, setLogoutModalVisible] = useState(false);
  const { theme, styles } = useAppTheme<ReturnType<typeof customDrawerStyles>>(customDrawerStyles);

  useEffect(() => {
    if (user?.id || user?.userId) {
      dispatch(fetchLinkedProfilesAction() as any);
    }
  }, [dispatch, user?.id, user?.userId]);

  const drawerCurrentRoute = (state?.routes?.[state?.index ?? 0]?.name || '').toLowerCase();
  const globalCurrentRoute = (
    navigationRef.isReady() ? navigationRef.getCurrentRoute()?.name || '' : ''
  ).toLowerCase();

  const isItemActive = (itemName: string) => {
    const target = itemName.toLowerCase();
    if (drawerCurrentRoute === target) return true;
    if (SUB_ROUTE_TO_DRAWER_MAP[drawerCurrentRoute] === target) return true;
    if (globalCurrentRoute === target) return true;
    if (SUB_ROUTE_TO_DRAWER_MAP[globalCurrentRoute] === target) return true;
    return false;
  };

  const handleItemPress = (item: any) => {
    if (item?.onPress) {
      item.onPress();
    } else {
      props.navigation.navigate(item.name);
    }
    props.navigation.closeDrawer();
  };

  const handleConfirmLogout = () => {
    setLogoutModalVisible(false);
    props.navigation.closeDrawer();
    dispatch(logoutAction() as any);
  };

  const menuCategories = useMemo(() => {
    const categories: Record<string, any[]> = {};
    DRAWER_MENU.forEach((item: any) => {
      if (!hasScreenAccess(access, item.name)) return;
      const cat = item.category || 'MENU';
      if (!categories[cat]) categories[cat] = [];
      categories[cat].push(item);
    });
    return Object.entries(categories);
  }, [access]);

  return (
    <View style={styles.container}>
      {/* Flat Navy Header matching list screens */}
      <View style={styles.header}>
        <Image
          source={require('../../assets/images/ranniti-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.profileSection}>
          <View style={styles.avatarWrap}>
            <SafeImage
              name={user?.name}
              src={user?.avatar}
              style={styles.avatar}
              placeholderType="avatar"
              alt={user?.name || 'User'}
              containerStyles={styles.avatarContainer}
            />
            <View style={styles.statusDot} />
          </View>

          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.name || ''}
            </Text>
            <View style={styles.rolePill}>
              <Text style={styles.userRole} numberOfLines={1}>
                {formatRoleLabel(user?.role, user?.roleName, t('acLeader')) || t('pcLeader')}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Menu Sections */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.drawerContent}
        showsVerticalScrollIndicator={false}
      >
        {menuCategories.map(([category, items], groupIndex) => (
          <View
            key={category}
            style={[styles.group, groupIndex > 0 && styles.groupBorder]}
          >
            <Text style={styles.categoryHeaderText} numberOfLines={1}>
              {items[0]?.categoryKey ? t(items[0].categoryKey) : category}
            </Text>

            {items.map((item: any) => {
              const isActive = isItemActive(item.name);
              return (
                <TouchableOpacity
                  key={item.name}
                  activeOpacity={0.7}
                  onPress={() => handleItemPress(item)}
                  style={[styles.drawerItem, isActive && styles.drawerItemActive]}
                >
                  {isActive && <View style={styles.activeBar} />}

                  <View style={[styles.drawerItemIcon, isActive && styles.drawerItemIconActive]}>
                    <MaterialDesignIcons
                      size={18}
                      name={item.icon}
                      color={isActive ? '#FFFFFF' : theme.colors.textSecondary}
                    />
                  </View>

                  <Text
                    style={[styles.drawerItemText, isActive && styles.drawerItemTextActive]}
                    numberOfLines={1}
                  >
                    {item.labelKey ? t(item.labelKey) : item.label}
                  </Text>

                  {Boolean(item.badge) && (
                    <View style={styles.badgeContainer}>
                      <Text style={styles.badgeText}>{item.badge}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        ))}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.logoutButton}
          onPress={() => setLogoutModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={t('logout')}
        >
          <MaterialDesignIcons name="logout" size={18} color="#DC2626" />
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </TouchableOpacity>

        <Text style={styles.version}>
          {t('appName')} {t('campaignOs')} · v{getAppVersion()}
        </Text>
      </View>

      {/* Reusable Logout Confirmation Modal (Rule #24) */}
      <ConfirmModal
        visible={logoutModalVisible}
        onDismiss={() => setLogoutModalVisible(false)}
        onConfirm={handleConfirmLogout}
        title={t('confirmLogout')}
        message={t('logoutConfirmMessage')}
        confirmText={t('logout')}
        cancelText={t('cancel')}
        variant="danger"
        icon="logout"
      />
    </View>
  );
};

export default CustomDrawer;
