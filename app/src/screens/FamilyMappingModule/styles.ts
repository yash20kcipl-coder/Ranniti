import { StyleSheet } from 'react-native';
import { Theme } from '../../constants/theme';

export const familyMappingStyles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.surface,
    },
    listContent: {
      flexGrow: 1,
      paddingBottom: 32,
    },
  });

export default familyMappingStyles;
