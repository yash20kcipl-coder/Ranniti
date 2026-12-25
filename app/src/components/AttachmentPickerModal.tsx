import toast from '../utils/toast';
import React, { useState } from 'react';
import { Theme, darkColors } from '../constants/theme';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { useLanguage } from '../languages';
import ImagePicker from 'react-native-image-crop-picker';
import { Modal } from './Modal';
import { MaterialDesignIcons } from './MaterialDesignIcons';
import { pick, types, isErrorWithCode, errorCodes } from '@react-native-documents/picker';
import { View, StyleSheet, Modal as RNModal, Text, TouchableOpacity, ActivityIndicator } from 'react-native';

declare const VideoCompressor: any;
declare const ImageCompressor: any;
declare const createThumbnail: any;

interface AttachmentPickerModalProps {
  visible: boolean;
  onClose: () => void;
  mediaTypesOnly?: boolean;
  onSelectFile?: (fileName: string, fileUri: string, mimeType?: string) => void;
  onSelectFiles?: (files: Array<{ name: string; uri: string; mimeType?: string; thumbnail?: string; size?: number }>) => void;
}

export const AttachmentPickerModal: React.FC<AttachmentPickerModalProps> = ({
  visible,
  onClose,
  onSelectFile,
  onSelectFiles,
  mediaTypesOnly = false,
}) => {
  const { theme, styles } = useAppTheme(getStyles);
  const { t } = useLanguage();
  const isDark = theme.colors.background === darkColors.background;
  const galleryIconBg = isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5';
  const galleryIconColor = isDark ? '#34D399' : '#059669';
  const [loadingText, setLoadingText] = useState('');
  const [isCompressing, setIsCompressing] = useState(false);

  const getNormalizedUri = (uri: string) => {
    if (!uri) return '';
    if (uri.startsWith('file://')) {
      const path = uri.substring(7);
      return 'file://' + encodeURI(path);
    }
    return uri;
  };

  const compressFile = async (path: string, isVideo: boolean): Promise<string> => {
    try {
      if (isVideo) {
        return await VideoCompressor.compress(path, {});
      } else {
        return await ImageCompressor.compress(path, {
          compressionMethod: 'auto',
        });
      }
    } catch (error) {
      console.warn('Compression failed, falling back to original path:', error);
      return path;
    }
  };

  const handleDocumentPick = async () => {
    try {
      const res = await pick({
        type: mediaTypesOnly ? [types.images, types.video] : [types.allFiles],
        allowMultiSelection: !!onSelectFiles,
      });

      if (res && res.length > 0) {
        const sortedRes = [...res].sort((a, b) => {
          const isAVideo = a.type?.startsWith('video') || a.uri.endsWith('.mp4') || a.uri.endsWith('.mov') || a.name?.endsWith('.mp4') || a.name?.endsWith('.mov');
          const isBVideo = b.type?.startsWith('video') || b.uri.endsWith('.mp4') || b.uri.endsWith('.mov') || b.name?.endsWith('.mp4') || b.name?.endsWith('.mov');
          if (isAVideo && !isBVideo) return -1;
          if (!isAVideo && isBVideo) return 1;
          return 0;
        });

        const hasCompressible = sortedRes.some(file => file.type?.startsWith('video') || file.type?.startsWith('image') || file.uri.endsWith('.mp4') || file.uri.endsWith('.mov') || file.name?.endsWith('.mp4') || file.name?.endsWith('.mov'));
        if (hasCompressible) {
          setIsCompressing(true);
        }
        const compressedFiles: Array<{ name: string; uri: string; mimeType?: string; thumbnail?: string; size?: number }> = [];

        for (let i = 0; i < sortedRes.length; i++) {
          const file = sortedRes[i];
          const isVideo = file.type?.startsWith('video') || file.uri.endsWith('.mp4') || file.uri.endsWith('.mov') || file.name?.endsWith('.mp4') || file.name?.endsWith('.mov');
          setLoadingText(`Compressing file ${i + 1} of ${sortedRes.length}...`);

          const isCompressible = file.type?.startsWith('image') || file.type?.startsWith('video') || isVideo || file.type?.includes('image');
          let finalUri = file.uri;

          if (isCompressible) {
            finalUri = await compressFile(file.uri, !!isVideo);
          }

          let thumbnail: string | undefined;
          if (isVideo) {
            try {
              const thumbResponse = await createThumbnail({
                url: finalUri,
                timeStamp: 1000,
              });
              thumbnail = thumbResponse.path;
            } catch (error) {
              console.warn('Failed to generate video thumbnail:', error);
            }
          }

          const mimeType = file.type || (isVideo ? 'video/mp4' : 'image/jpeg');
          compressedFiles.push({
            name: file.name || (isVideo ? 'video.mp4' : 'image.jpg'),
            uri: getNormalizedUri(finalUri),
            mimeType,
            thumbnail: thumbnail ? getNormalizedUri(thumbnail) : undefined,
            size: file.size ?? undefined,
          });
        }

        if (hasCompressible) {
          setLoadingText("Files compressed successfully!");
          if (onSelectFiles) {
            onSelectFiles(compressedFiles);
          } else {
            compressedFiles.forEach(f => onSelectFile?.(f.name, f.uri, f.mimeType));
          }
          setTimeout(() => {
            setIsCompressing(false);
            onClose();
          }, 5000);
        } else {
          if (onSelectFiles) {
            onSelectFiles(compressedFiles);
          } else {
            compressedFiles.forEach(f => onSelectFile?.(f.name, f.uri, f.mimeType));
          }
          onClose();
        }
      }
    } catch (err) {
      setIsCompressing(false);
      if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) {
        // user canceled picking, do nothing
      } else {
        toast.error('Failed to pick document');
      }
    }
  };

  const handleGalleryPick = async () => {
    try {
      if (mediaTypesOnly || !!onSelectFiles) {
        const selections = await ImagePicker.openPicker({
          multiple: true,
          mediaType: 'any',
          compressImageQuality: 0.8,
        });

        if (selections && Array.isArray(selections) && selections.length > 0) {
          const sortedSelections = [...selections].sort((a, b) => {
            const isAVideo = a.mime?.startsWith('video') || a.path.endsWith('.mp4') || a.path.endsWith('.mov');
            const isBVideo = b.mime?.startsWith('video') || b.path.endsWith('.mp4') || b.path.endsWith('.mov');
            if (isAVideo && !isBVideo) return -1;
            if (!isAVideo && isBVideo) return 1;
            return 0;
          });

          const hasCompressible = sortedSelections.some(item => item.mime?.startsWith('video') || item.mime?.startsWith('image') || item.path.endsWith('.mp4') || item.path.endsWith('.mov'));
          if (hasCompressible) {
            setIsCompressing(true);
          }
          const compressedFiles: Array<{ name: string; uri: string; mimeType?: string; thumbnail?: string; size?: number }> = [];

          for (let i = 0; i < sortedSelections.length; i++) {
            const item = sortedSelections[i];
            const isVideo = item.mime?.startsWith('video') || item.path.endsWith('.mp4') || item.path.endsWith('.mov');
            setLoadingText(`Compressing ${isVideo ? 'video' : 'image'} ${i + 1} of ${sortedSelections.length}...`);

            const compressedUri = await compressFile(item.path, !!isVideo);
            let thumbnail: string | undefined;
            if (isVideo) {
              try {
                const thumbResponse = await createThumbnail({
                  url: compressedUri,
                  timeStamp: 1000,
                });
                thumbnail = thumbResponse.path;
              } catch (error) {
                console.warn('Failed to generate video thumbnail:', error);
              }
            }
            const fileName = item.filename || item.path.substring(item.path.lastIndexOf('/') + 1) || (isVideo ? 'video.mp4' : 'image.jpg');
            const mimeType = item.mime || (isVideo ? 'video/mp4' : 'image/jpeg');
            compressedFiles.push({
              name: fileName,
              uri: getNormalizedUri(compressedUri),
              mimeType,
              thumbnail: thumbnail ? getNormalizedUri(thumbnail) : undefined,
              size: item.size ?? undefined,
            });
          }

          if (hasCompressible) {
            setLoadingText("Media compressed successfully!");
            if (onSelectFiles) {
              onSelectFiles(compressedFiles);
            } else {
              compressedFiles.forEach(f => onSelectFile?.(f.name, f.uri, f.mimeType));
            }
            setTimeout(() => {
              setIsCompressing(false);
              onClose();
            }, 5000);
          } else {
            if (onSelectFiles) {
              onSelectFiles(compressedFiles);
            } else {
              compressedFiles.forEach(f => onSelectFile?.(f.name, f.uri, f.mimeType));
            }
            onClose();
          }
        }
      } else {
        const image = await ImagePicker.openPicker({
          width: 1200,
          height: 1200,
          cropping: true,
          compressImageQuality: 0.8,
        });

        if (image && image.path) {
          setIsCompressing(true);
          setLoadingText("Compressing media...");
          const compressedUri = await ImageCompressor.compress(image.path, {
            compressionMethod: 'auto',
          });
          const fileName = image.filename || image.path.substring(image.path.lastIndexOf('/') + 1) || 'gallery_image.jpg';
          setLoadingText("Media compressed successfully!");
          onSelectFile?.(fileName, getNormalizedUri(compressedUri), image.mime || 'image/jpeg');
          setTimeout(() => {
            setIsCompressing(false);
            onClose();
          }, 5000);
        }
      }
    } catch (err: any) {
      setIsCompressing(false);
      if (err?.message !== 'User cancelled image selection') {
        toast.error('Failed to pick media');
      }
    }
  };

  const handleCameraPick = async () => {
    try {
      const image = await ImagePicker.openCamera({
        width: 1200,
        height: 1200,
        cropping: true,
        compressImageQuality: 0.8,
      });

      if (image && image.path) {
        setIsCompressing(true);
        setLoadingText("Compressing captured photo...");
        const compressedUri = await compressFile(image.path, false);
        const fileName = image.filename || image.path.substring(image.path.lastIndexOf('/') + 1) || 'camera_image.jpg';
        setLoadingText("Photo processed successfully!");
        if (onSelectFiles) {
          onSelectFiles([{ name: fileName, uri: getNormalizedUri(compressedUri), mimeType: image.mime || 'image/jpeg', size: image.size ?? undefined }]);
        } else {
          onSelectFile?.(fileName, getNormalizedUri(compressedUri), image.mime || 'image/jpeg');
        }
        setTimeout(() => {
          setIsCompressing(false);
          onClose();
        }, 5000);
      }
    } catch (err: any) {
      if (err?.message !== 'User cancelled image selection') {
        toast.error('Failed to capture photo');
      }
    }
  };

  return (
    <>
      <Modal visible={visible} position="bottom" onDismiss={onClose}>
        <View style={styles.handleWrap}>
          <View style={styles.indicator} />
        </View>

        <View style={styles.content}>
          <View style={styles.optionsContainer}>
            {/* Option 1: Document */}
            <TouchableOpacity
              activeOpacity={0.75}
              accessibilityRole="button"
              style={styles.optionButton}
              onPress={handleDocumentPick}
            >
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.vegBackground }]}>
                <MaterialDesignIcons name="file-document-outline" size={22} color={theme.colors.primary} />
              </View>
              <Text style={styles.optionLabel} numberOfLines={2}>
                {t('documentLabel')}
              </Text>
            </TouchableOpacity>

            {/* Option 2: Gallery */}
            <TouchableOpacity
              activeOpacity={0.75}
              accessibilityRole="button"
              onPress={handleGalleryPick}
              style={styles.optionButton}
            >
              <View style={[styles.iconWrapper, { backgroundColor: galleryIconBg }]}>
                <MaterialDesignIcons name="image-outline" size={22} color={galleryIconColor} />
              </View>
              <Text style={styles.optionLabel} numberOfLines={2}>
                {t('galleryLabel')}
              </Text>
            </TouchableOpacity>

            {/* Option 3: Camera */}
            <TouchableOpacity
              activeOpacity={0.75}
              accessibilityRole="button"
              onPress={handleCameraPick}
              style={styles.optionButton}
            >
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.warning + '1A' }]}>
                <MaterialDesignIcons name="camera-outline" size={22} color={theme.colors.warning} />
              </View>
              <Text style={styles.optionLabel} numberOfLines={2}>
                {t('cameraLabel')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {isCompressing && (
        <RNModal
          transparent
          animationType="fade"
          visible={isCompressing}
          onRequestClose={() => { }}
        >
          <View style={styles.loaderCard}>
            <View style={styles.loaderIconContainer}>
              <View style={styles.spinnerPulseCircle}>
                <ActivityIndicator size="large" color={theme.colors.primary} />
              </View>
            </View>
            <Text style={styles.loaderText}>{loadingText}</Text>
            <Text style={styles.loaderSubtext}>{t('doNotCloseAppWarning')}</Text>
          </View>
        </RNModal>
      )}
    </>
  );
};

const getStyles = (theme: Theme) => StyleSheet.create({
  loaderCard: {
    backgroundColor: 'rgba(18, 18, 18, 0.88)',
    paddingHorizontal: 28,
    paddingVertical: 32,
    alignItems: 'center',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
  },
  loaderIconContainer: {
    marginBottom: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerPulseCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  loaderText: {
    fontSize: rfValue(15.5),
    fontFamily: FontFamily.bodyBold,
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 6,
  },
  loaderSubtext: {
    fontSize: rfValue(12),
    fontFamily: FontFamily.medium,
    color: 'rgba(255, 255, 255, 0.55)',
    textAlign: 'center',
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 14,
  },
  indicator: {
    width: 36,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  optionsContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  optionButton: {
    flex: 1,
    minHeight: 102,
    backgroundColor: theme.colors.background,
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLabel: {
    fontSize: rfValue(12),
    fontFamily: FontFamily.bold,
    color: theme.colors.text,
    textAlign: 'center',
  },
});
