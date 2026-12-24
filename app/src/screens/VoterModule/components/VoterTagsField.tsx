import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { TranslationKeys } from '../../../languages/en';
import { getVoterTagOptions } from '../../../constants/dropdownOptions';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface VoterTagsFieldProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  t: (key: TranslationKeys) => string;
  theme: Theme;
}

export const VoterTagsField: React.FC<VoterTagsFieldProps> = ({ tags, onChange, t, theme }) => (
  <>
    <Text style={[styles.title, { color: theme.colors.text }]}>{t('voterTags')}</Text>
    <View style={styles.tagsRow}>
      {getVoterTagOptions(t).map((option) => {
        const isSelected = tags.includes(option.id);
        const color = isSelected ? theme.colors.primary : theme.colors.text;
        return (
          <TouchableOpacity
            key={option.id}
            activeOpacity={0.75}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            onPress={() => onChange(isSelected ? tags.filter((tag) => tag !== option.id) : [...tags, option.id])}
            style={[
              styles.tag,
              {
                backgroundColor: isSelected ? theme.colors.primary + '15' : theme.colors.surface,
                borderColor: isSelected ? theme.colors.primary : theme.colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.checkbox,
                { borderColor: isSelected ? theme.colors.primary : theme.colors.textSecondary },
                isSelected && { backgroundColor: theme.colors.primary },
              ]}
            >
              {isSelected && <MaterialDesignIcons name="check" size={14} color="#FFFFFF" />}
            </View>
            <Text style={[styles.tagText, { color }]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  </>
);

const styles = StyleSheet.create({
  title: {
    ...detailText.name,
    marginBottom: 8,
  },
  tagsRow: {
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
    flexDirection: 'row',
  },
  tag: {
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    paddingHorizontal: 12,
    alignItems: 'center',
    flexDirection: 'row',
    borderRadius: listSize.radius,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagText: detailText.bodyStrong,
});
