import React from 'react';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { CARD_BORDER_RADIUS } from '../../../constants/cardTheme';
import { View, Text, StyleSheet, StyleProp, ViewStyle, TouchableOpacity } from 'react-native';

export interface SectionContainerProps {
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  rightElement?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  headerStyle?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  accentColor?: string;
  onPressHeader?: () => void;
}

export const SectionContainer: React.FC<SectionContainerProps> = ({
  title,
  subtitle,
  icon,
  rightElement,
  children,
  style,
  headerStyle,
  contentStyle,
  accentColor,
  onPressHeader,
}) => {
  const { theme } = useAppTheme(() => ({}));
  const isDark = theme.colors.background === '#0F172A';
  const HeaderWrapper = onPressHeader ? TouchableOpacity : View;
  const dividerColor = isDark ? 'rgba(148, 163, 184, 0.14)' : '#F1F5F9';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface || '#FFFFFF',
          borderColor: theme.colors.border || '#E2E8F0',
        },
        style,
      ]}
    >
      {(title || icon || rightElement) && (
        <HeaderWrapper
          {...(onPressHeader ? { activeOpacity: 0.7, onPress: onPressHeader } : {})}
          style={[styles.headerRow, { borderBottomColor: dividerColor }, headerStyle]}
        >
          <View style={styles.headerLeft}>
            {icon && (
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: accentColor
                      ? `${accentColor}${isDark ? '22' : '12'}`
                      : isDark
                        ? 'rgba(148, 163, 184, 0.12)'
                        : '#F1F5F9',
                  },
                ]}
              >
                {icon}
              </View>
            )}
            <View style={styles.titleTextColumn}>
              {title && (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.title,
                    { color: theme.colors.text || '#0F172A' },
                  ]}
                >
                  {title}
                </Text>
              )}
              {subtitle && (
                <Text
                  numberOfLines={1}
                  style={[
                    styles.subtitle,
                    { color: theme.colors.textSecondary || '#64748B' },
                  ]}
                >
                  {subtitle}
                </Text>
              )}
            </View>
          </View>
          {rightElement && <View style={styles.headerRight}>{rightElement}</View>}
        </HeaderWrapper>
      )}

      <View style={[styles.contentBody, contentStyle]}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: .5,
    overflow: 'hidden',
    borderRadius: CARD_BORDER_RADIUS.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  iconContainer: {
    width: 24,
    height: 24,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  titleTextColumn: {
    flex: 1,
    gap: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(13.5),
    letterSpacing: -0.1,
  },
  subtitle: {
    fontFamily: FontFamily.medium,
    fontSize: rfValue(11),
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    flexShrink: 0,
  },
  contentBody: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
