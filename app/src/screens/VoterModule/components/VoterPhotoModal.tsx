import React from 'react';
import { Text, StyleSheet, TouchableOpacity } from 'react-native';
import ImagePicker from 'react-native-image-crop-picker';
import { listSize } from '../listTokens';
import toast from '../../../utils/toast';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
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

  const renderAction = (icon: string, label: string, onPress: () => void, color = theme.colors.text) => (
    <TouchableOpacity activeOpacity={0.7} accessibilityRole="button" onPress={onPress} style={styles.action}>
      <MaterialDesignIcons name={icon} size={22} color={color} />
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.card}>
      <Text style={[styles.title, { color: theme.colors.text }]}>{t('changePhoto')}</Text>
      {renderAction('camera-outline', t('takePhoto'), () => pickPhoto('camera'))}
      {renderAction('image-outline', t('chooseFromGallery'), () => pickPhoto('gallery'))}
      {hasPhoto &&
        renderAction(
          'trash-can-outline',
          t('removePhoto'),
          () => {
            onChange('');
            onClose();
          },
          theme.colors.error
        )}
      {renderAction('close', t('cancel'), onClose, theme.colors.textSecondary)}
    </Modal>
  );
};

const styles = StyleSheet.create({
  card: {
    width: '88%',
    maxWidth: 380,
    padding: 16,
    borderRadius: listSize.radius,
  },
  title: {
    ...detailText.title,
    marginBottom: 8,
  },
  action: {
    gap: 12,
    minHeight: 48,
    alignItems: 'center',
    flexDirection: 'row',
  },
  actionText: detailText.name,
});
