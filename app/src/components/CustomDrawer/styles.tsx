import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';
import { listSize, listText } from '../../screens/VoterModule/listTokens';
import { rfValue } from '../../utils/responsive';

export const customDrawerStyles = (theme: Theme, insets: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    header: {
      gap: 16,
      paddingTop: insets.top + 8,
      paddingHorizontal: 16,
      paddingBottom: 16,
      backgroundColor: theme.colors.header,
    },
    logo: {
      width: 112,
      height: 30,
    },
    profileSection: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatarWrap: {
      position: 'relative',
    },
    avatarContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.35)',
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
    },
    statusDot: {
      position: 'absolute',
      bottom: 0,
      right: 0,
      width: 12,
      height: 12,
      borderWidth: 2,
      borderRadius: 6,
      backgroundColor: '#10B981',
      borderColor: theme.colors.header,
    },
    userInfo: {
      flex: 1,
      gap: 2,
    },
    userName: {
      ...listText.title,
      color: '#FFFFFF',
    },
    rolePill: {
      alignSelf: 'flex-start',
      backgroundColor: 'rgba(255, 255, 255, 0.16)',
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
    },
    userRole: {
      ...listText.caption,
      color: '#FFFFFF',
      fontSize: rfValue(9),
      textTransform: 'uppercase',
    },
    scrollView: {
      flex: 1,
    },
    drawerContent: {
      paddingVertical: 8,
    },
    group: {
      paddingVertical: 6,
    },
    groupBorder: {
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.border,
      marginTop: 4,
      paddingTop: 10,
    },
    categoryHeaderText: {
      ...listText.captionStrong,
      color: theme.colors.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      paddingHorizontal: 16,
      marginBottom: 4,
    },
    drawerItem: {
      position: 'relative',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 9,
      paddingHorizontal: 16,
    },
    drawerItemActive: {
      backgroundColor: `${theme.colors.primary}12`,
    },
    activeBar: {
      position: 'absolute',
      left: 0,
      top: 6,
      bottom: 6,
      width: 3,
      borderTopRightRadius: 2,
      borderBottomRightRadius: 2,
      backgroundColor: theme.colors.primary,
    },
    drawerItemIcon: {
      width: 34,
      height: 34,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.inputBackground,
    },
    drawerItemIconActive: {
      backgroundColor: theme.colors.primary,
    },
    drawerItemText: {
      flex: 1,
      ...listText.body,
      color: theme.colors.text,
    },
    drawerItemTextActive: {
      ...listText.bodyStrong,
      color: theme.colors.primary,
    },
    badgeContainer: {
      backgroundColor: theme.colors.secondary,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
    },
    badgeText: {
      ...listText.captionStrong,
      color: '#FFFFFF',
    },
    footer: {
      gap: 8,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: Math.max(insets.bottom, 12),
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    logoutButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: listSize.control,
      borderRadius: listSize.radius,
      backgroundColor: '#FEE2E2',
    },
    logoutText: {
      ...listText.bodyStrong,
      color: '#DC2626',
    },
    version: {
      ...listText.caption,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
  });
