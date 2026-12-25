import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';
import { listSize, listText } from '../../screens/VoterModule/listTokens';

export const appModalStyles = (theme: Theme, insets?: any) =>
  StyleSheet.create({
    // Center Modal
    container: {
      width: '90%',
      maxWidth: 380,
      maxHeight: '85%',
      padding: 20,
      borderRadius: 16,
      borderWidth: 0.5,
      borderColor: theme.colors.border,
      overflow: 'hidden',
      alignSelf: 'center',
      backgroundColor: theme.colors.surface,
    },
    centerHeader: {
      position: 'absolute',
      top: 12,
      right: 12,
      zIndex: 10,
    },
    centerBody: {
      width: '100%',
      alignItems: 'center',
      gap: 10,
    },
    centerIconWrap: {
      width: 56,
      height: 56,
      borderRadius: 28,
      backgroundColor: `${theme.colors.primary}18`,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 2,
    },
    centerTitle: {
      ...listText.title,
      color: theme.colors.text,
      textAlign: 'center',
    },
    centerMessage: {
      ...listText.body,
      color: theme.colors.textSecondary,
      textAlign: 'center',
      paddingHorizontal: 8,
    },
    footer: {
      flexDirection: 'row',
      width: '100%',
      gap: 10,
      marginTop: 10,
    },

    // Shared Header (Bottom & Right)
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
      alignSelf: 'center',
      marginTop: 10,
      marginBottom: 6,
    },
    sheetHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 0.5,
      borderBottomColor: theme.colors.border,
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1,
      gap: 10,
    },
    headerIconBox: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: `${theme.colors.primary}14`,
      justifyContent: 'center',
      alignItems: 'center',
    },
    titleBlock: {
      flex: 1,
      gap: 1,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    headerTitle: {
      ...listText.name,
      color: theme.colors.text,
      flexShrink: 1,
    },
    headerSubtitle: {
      ...listText.caption,
      color: theme.colors.textSecondary,
    },
    badgePill: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: `${theme.colors.primary}14`,
    },
    badgeText: {
      ...listText.captionStrong,
      color: theme.colors.primary,
      fontVariant: ['tabular-nums'],
    },
    closeIconBtn: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: theme.colors.inputBackground,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingWrap: {
      paddingVertical: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },

    // Bottom Sheet
    bottomContainer: {
      width: '100%',
      paddingBottom: insets?.bottom || 0,
      backgroundColor: theme.colors.surface,
    },
    bottomScroll: {
      flexGrow: 0,
    },
    bottomContentPadded: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      paddingBottom: 20,
    },
    bottomContentFlush: {
      paddingBottom: 16,
    },
    bottomFooter: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 16,
      paddingTop: 12,
      paddingBottom: 16,
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },

    // Right Sidebar
    sidebarContainer: {
      backgroundColor: theme.colors.surface,
      width: '86%',
      maxWidth: 380,
      height: '100%',
      borderTopLeftRadius: 16,
      borderBottomLeftRadius: 16,
      overflow: 'hidden',
      flexDirection: 'column',
      paddingTop: insets?.top || 0,
      paddingBottom: insets?.bottom || 0,
    },
    sidebarScroll: {
      flex: 1,
    },
    sidebarContentContainer: {
      paddingHorizontal: 16,
      paddingVertical: 14,
      paddingBottom: 24,
    },
    sidebarFooter: {
      flexDirection: 'row',
      paddingHorizontal: 16,
      paddingVertical: 12,
      gap: 10,
      borderTopWidth: 0.5,
      borderTopColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },

    // Buttons
    button: {
      flex: 1,
      height: 44,
      borderRadius: listSize.radius,
      justifyContent: 'center',
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.inputBackground,
      borderWidth: 0.5,
      borderColor: theme.colors.border,
    },
    primaryButtonText: {
      ...listText.bodyStrong,
      color: '#FFFFFF',
    },
    secondaryButtonText: {
      ...listText.bodyStrong,
      color: theme.colors.text,
    },
  });
