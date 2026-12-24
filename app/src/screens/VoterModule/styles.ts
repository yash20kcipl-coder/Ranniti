import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';
import { getShadow } from '../../utils/shadow';
import { listSize, listText } from './listTokens';

export const voterListStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    listContent: {
      flexGrow: 1,
      paddingBottom: 32,
    },
    listSelecting: {
      paddingBottom: 104,
    },
    voterRow: {
      gap: 8,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    voterCard: {
      borderWidth: 1,
      borderRadius: 16,
    },
    voterCardVoted: {
      borderColor: '#86EFAC',
      backgroundColor: '#F0FDF4',
    },
    cardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    voterPressable: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatar: {
      width: listSize.avatar,
      height: listSize.avatar,
      borderRadius: listSize.avatar / 2,
    },
    avatarText: listText.name,
    voterInfo: {
      flex: 1,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    voterName: {
      ...listText.name,
      flexShrink: 1,
      color: theme.colors.text,
    },
    nativeName: {
      ...listText.body,
      color: theme.colors.textSecondary,
    },
    tagText: {
      ...listText.captionStrong,
      color: '#0F766E',
    },
    partyTag: {
      gap: 8,
      maxWidth: 112,
      minHeight: listSize.rowControl,
      flexDirection: 'row',
      alignItems: 'center',
    },
    partyLogo: {
      width: 24,
      height: 24,
      borderRadius: 0,
      backgroundColor: 'transparent',
    },
    partyText: {
      ...listText.bodyStrong,
      flexShrink: 1,
      color: theme.colors.text,
    },
    bottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    actionsBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    contactBtn: {
      width: listSize.rowControl,
      height: listSize.rowControl,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionBtn: {
      gap: 8,
      paddingHorizontal: 12,
      flexDirection: 'row',
      alignItems: 'center',
      height: listSize.rowControl,
      borderRadius: listSize.radius,
      backgroundColor: '#EEF1F6',
    },
    actionBtnVoted: {
      backgroundColor: '#DCFCE7',
    },
    actionBtnText: listText.bodyStrong,
    boothInfo: {
      flex: 1,
      alignItems: 'flex-end',
    },
    locationText: {
      ...listText.caption,
      textAlign: 'right',
      color: theme.colors.textSecondary,
    },
    serialNoText: {
      ...listText.bodyStrong,
      color: theme.colors.text,
    },
    selectionBar: {
      position: 'absolute',
      left: 16,
      right: 16,
      bottom: 16,
      gap: 8,
      padding: 12,
      borderWidth: 1,
      borderRadius: 16,
      flexDirection: 'row',
      alignItems: 'center',
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      ...getShadow(8, '#000000', 0.18),
    },
    selectionCount: {
      ...listText.bodyStrong,
      flex: 1,
      color: theme.colors.text,
    },
    selectionAssignBtn: {
      gap: 8,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      height: listSize.control,
      borderRadius: listSize.radius,
      backgroundColor: theme.colors.primary,
    },
    selectionAssignBtnDisabled: {
      opacity: 0.4,
    },
    selectionAssignText: {
      ...listText.bodyStrong,
      color: '#FFFFFF',
    },
    selectionCloseBtn: {
      width: listSize.control,
      height: listSize.control,
      borderRadius: listSize.radius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.inputBackground,
    },
  });
