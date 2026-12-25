import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';
import toast from '../../../utils/toast';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import { Theme, darkColors } from '../../../constants/theme';
import { Modal } from '../../../components/Modal';
import { TranslationKeys } from '../../../languages/en';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface VoterPhotoModalProps {
  visible: boolean;
  hasPhoto: boolean;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  onClose: () => void;
  /** Local file of the new photo, or an empty string when the photo is removed */
  onChange: (uri: string) => void;
}

export const VoterPhotoModal: React.FC<VoterPhotoModalProps> = ({ visible, hasPhoto, t, theme, onClose, onChange }) => {
  const isDark = theme.colors.background === darkColors.background;

  const pickPhoto = async (source: 'camera' | 'gallery') => {
    const options = {
      width: 800,
      height: 800,
      cropping: true,
      forceJpg: true,
      mediaType: 'photo' as const,
      cropperCircleOverlay: true,
      compressImageQuality: 0.8,
      cropperToolbarTitle: t('changePhoto'),
    };
    try {
      const image = source === 'camera'
        ? await ImagePicker.openCamera(options)
        : await ImagePicker.openPicker(options);
      onChange(image.path.startsWith('/') ? `file://${image.path}` : image.path);
      onClose();
    } catch (error: any) {
      if (error?.code !== 'E_PICKER_CANCELLED') toast.error(t('photoPickFailed'));
    }
  };

  const galleryIconBg = isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5';
  const galleryIconColor = isDark ? '#34D399' : '#059669';
  const removeBg = isDark ? 'rgba(248, 113, 113, 0.14)' : '#FEF2F2';
  const removeBorder = isDark ? 'rgba(248, 113, 113, 0.28)' : '#FECACA';

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.handleWrap}>
        <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
      </View>

      <View style={styles.content}>
        <View style={styles.tileRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            onPress={() => pickPhoto('camera')}
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: theme.colors.vegBackground }]}>
              <MaterialDesignIcons name="camera-outline" size={22} color={theme.colors.primary} />
            </View>
            <Text style={[styles.tileLabel, { color: theme.colors.text }]} numberOfLines={2}>
              {t('takePhoto')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            onPress={() => pickPhoto('gallery')}
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: galleryIconBg }]}>
              <MaterialDesignIcons name="image-outline" size={22} color={galleryIconColor} />
            </View>
            <Text style={[styles.tileLabel, { color: theme.colors.text }]} numberOfLines={2}>
              {t('chooseFromGallery')}
            </Text>
          </TouchableOpacity>
        </View>

        {hasPhoto && (
          <TouchableOpacity
            activeOpacity={0.75}
            accessibilityRole="button"
            onPress={() => {
              onChange('');
              onClose();
            }}
            style={[
              styles.removeBtn,
              {
                backgroundColor: removeBg,
                borderColor: removeBorder,
              },
            ]}
          >
            <MaterialDesignIcons name="trash-can-outline" size={18} color={theme.colors.error} />
            <Text style={[styles.removeLabel, { color: theme.colors.error }]}>
              {t('removePhoto')}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 14,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 10,
  },
  tileRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tile: {
    flex: 1,
    minHeight: 102,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12),
    textAlign: 'center',
  },
  removeBtn: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  removeLabel: {
    fontFamily: FontFamily.bold,
    fontSize: rfValue(12.5),
  },
});
