import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StyleProp, TextStyle } from 'react-native';
import { Theme } from '../../../constants/theme';
import { listSize, listText } from '../../VoterModule/listTokens';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

export interface ProfileInfoTileProps {
  label: string;
  value?: string | number | null;
  icon: string;
  iconColor?: string;
  iconBg?: string;
  valueColor?: string;
  valueStyle?: StyleProp<TextStyle>;
  numberOfLines?: number;
  onPress?: () => void;
  theme: Theme;
  isLast?: boolean;
}

export const ProfileInfoTile: React.FC<ProfileInfoTileProps> = ({
  label,
  value = '—',
  icon,
  iconColor = '#1E40AF',
  iconBg = '#E8EEFD',
  valueColor,
  valueStyle,
  numberOfLines = 1,
  onPress,
  theme,
  isLast = false,
}) => {
  const isPressable = Boolean(onPress);
  const Container = isPressable ? TouchableOpacity : View;
  const containerProps = isPressable ? { activeOpacity: 0.7, onPress } : {};

  return (
    <Container
      {...containerProps}
      style={[
        styles.row,
        !isLast && {
          borderBottomWidth: 0.5,
          borderBottomColor: theme.colors.border,
        },
      ]}
    >
      <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
        <MaterialDesignIcons name={icon} size={16} color={iconColor} />
      </View>

      <View style={styles.textCol}>
        <Text
          style={[styles.label, { color: theme.colors.textSecondary }]}
          numberOfLines={1}
        >
          {label}
        </Text>
        <Text
          style={[
            styles.value,
            { color: valueColor || theme.colors.text },
            valueStyle,
          ]}
          numberOfLines={numberOfLines}
        >
          {value ?? '—'}
        </Text>
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: listSize.radius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 1,
  },
  label: {
    ...listText.caption,
  },
  value: {
    ...listText.bodyStrong,
  },
});
