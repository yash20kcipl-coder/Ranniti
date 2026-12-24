import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, LayoutChangeEvent } from 'react-native';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface VoterFormAccordionProps {
  title: string;
  icon: string;
  isOpen: boolean;
  /** Marks the section when one of its fields needs correction */
  hasError: boolean;
  theme: Theme;
  onToggle: () => void;
  onLayout: (event: LayoutChangeEvent) => void;
  children: React.ReactNode;
}

/** One section of the voter form: a title that opens and closes its fields. */
export const VoterFormAccordion: React.FC<VoterFormAccordionProps> = ({
  title,
  icon,
  isOpen,
  hasError,
  theme,
  onToggle,
  onLayout,
  children,
}) => {
  const color = isOpen ? theme.colors.primary : theme.colors.text;

  return (
    <View onLayout={onLayout} style={[styles.section, { borderBottomColor: theme.colors.border }]}>
      <TouchableOpacity
        onPress={onToggle}
        activeOpacity={0.7}
        style={styles.titleRow}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
      >
        <MaterialDesignIcons name={icon} size={20} color={isOpen ? color : theme.colors.textSecondary} />
        <Text style={[styles.title, { color }]}>{title}</Text>
        {hasError && <MaterialDesignIcons name="alert-circle" size={18} color={theme.colors.error} />}
        <MaterialDesignIcons
          size={22}
          color={theme.colors.textSecondary}
          name={isOpen ? 'chevron-up' : 'chevron-down'}
        />
      </TouchableOpacity>
      {isOpen && <View style={styles.content}>{children}</View>}
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
  },
  titleRow: {
    gap: 12,
    minHeight: 52,
    alignItems: 'center',
    flexDirection: 'row',
  },
  title: {
    ...detailText.name,
    flex: 1,
  },
  content: {
    paddingTop: 4,
    paddingBottom: 8,
  },
});
