import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';

export const teamStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    listContent: {
      flexGrow: 1,
      paddingBottom: 96,
    },
    tabView: {
      flex: 1,
    },
  });

export default teamStyles;
