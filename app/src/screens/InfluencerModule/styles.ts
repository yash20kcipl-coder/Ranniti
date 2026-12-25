import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';
import { listSize, listText } from '../VoterModule/listTokens';

export const influencerStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    listContent: {
      flexGrow: 1,
      paddingBottom: 32,
    },
    emptyWrap: {
      alignItems: 'center',
      paddingBottom: 24,
    },
    createBtn: {
      marginTop: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 18,
      height: listSize.control,
      borderRadius: listSize.radius,
      backgroundColor: theme.colors.primary,
    },
    createBtnText: {
      ...listText.bodyStrong,
      color: '#FFFFFF',
    },
  });

export default influencerStyles;
