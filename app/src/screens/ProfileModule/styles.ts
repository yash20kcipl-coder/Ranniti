import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';

export const profileStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    contentPadding: {
      paddingBottom: 32,
    },
  });
