import React from 'react';
import { ArrowLeft, Pencil } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { TranslationKeys } from '../../../languages/en';

interface VoterDetailTopBarProps {
  title: string;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  onBack: () => void;
  /** Leave out to hide the edit button */
  onEdit?: () => void;
}

export const VoterDetailTopBar: React.FC<VoterDetailTopBarProps> = ({ title, t, theme, onBack, onEdit }) => {
  const { top } = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingTop: top + 8, backgroundColor: theme.colors.header }]}>
      <TouchableOpacity
        onPress={onBack}
        activeOpacity={0.7}
        style={styles.backBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityRole="button"
        accessibilityLabel={t('back')}
      >
        <ArrowLeft {...({ size: 18, color: '#FFFFFF' } as any)} />
      </TouchableOpacity>
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      {onEdit && (
        <TouchableOpacity
          onPress={onEdit}
          activeOpacity={0.7}
          style={styles.editBtn}
          accessibilityRole="button"
          accessibilityLabel={t('edit')}
        >
          <Pencil {...({ size: listSize.icon, color: '#FFFFFF' } as any)} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    gap: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderWidth: 0.5,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  title: {
    ...detailText.title,
    flex: 1,
    color: '#FFFFFF',
  },
  editBtn: {
    width: listSize.control,
    height: listSize.control,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: listSize.radius,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
});
