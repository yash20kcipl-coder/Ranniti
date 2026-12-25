import React from 'react';
import { Modal } from './Modal';
import { useLanguage } from '../languages';
import { Theme } from '../constants/theme';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { ZoomIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { MaterialDesignIcons } from './MaterialDesignIcons';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';

export type ConfirmVariant = 'danger' | 'warning' | 'info' | 'success' | 'primary';

export interface ConfirmModalProps {
  visible?: boolean;
  isOpen?: boolean;
  title?: string;
  message?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  confirmVariant?: ConfirmVariant;
  isLoading?: boolean;
  loading?: boolean;
  icon?: string;
  position?: 'center' | 'bottom';
  onConfirm: () => void | Promise<void>;
  onDismiss?: () => void;
  onClose?: () => void;
  children?: React.ReactNode;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  visible,
  isOpen,
  title,
  message,
  description,
  confirmText,
  cancelText,
  variant,
  confirmVariant,
  isLoading,
  loading,
  icon,
  position = 'center',
  onConfirm,
  onDismiss,
  onClose,
  children,
}) => {
  const { t } = useLanguage();
  const { theme, styles } = useAppTheme(confirmModalStyles);

  const isModalVisible = Boolean(visible ?? isOpen);
  const handleDismiss = onDismiss ?? onClose ?? (() => { });
  const actualIsLoading = Boolean(isLoading ?? loading);
  const actualVariant = variant ?? confirmVariant ?? 'danger';

  const actualTitle = title ?? t('areYouSure') ?? 'Are you sure?';
  const actualMessage = message ?? description ?? '';
  const actualConfirmText = confirmText ?? (actualVariant === 'danger' ? t('delete') ?? 'Delete' : t('confirm') ?? 'Confirm');
  const actualCancelText = cancelText ?? t('cancel') ?? 'Cancel';

  const getVariantConfig = () => {
    switch (actualVariant) {
      case 'danger':
        return {
          icon: icon || 'delete',
          color: theme.colors.error,
          bgColor: theme.colors.error + '18',
          borderColor: theme.colors.error + '30',
          btnBg: theme.colors.error,
        };
      case 'warning':
        return {
          icon: icon || 'alert',
          color: theme.colors.warning,
          bgColor: theme.colors.warning + '18',
          borderColor: theme.colors.warning + '30',
          btnBg: theme.colors.warning,
        };
      case 'success':
        return {
          icon: icon || 'check-circle',
          color: '#10B981',
          bgColor: '#10B98118',
          borderColor: '#10B98130',
          btnBg: '#10B981',
        };
      case 'info':
        return {
          icon: icon || 'info',
          color: theme.colors.info,
          bgColor: theme.colors.info + '18',
          borderColor: theme.colors.info + '30',
          btnBg: theme.colors.info,
        };
      case 'primary':
      default:
        return {
          icon: icon || 'alert',
          color: theme.colors.primary,
          bgColor: theme.colors.primary + '18',
          borderColor: theme.colors.primary + '30',
          btnBg: theme.colors.primary,
        };
    }
  };

  const isBottom = position === 'bottom';
  const config = getVariantConfig();

  return (
    <Modal
      visible={isModalVisible}
      onDismiss={() => {
        if (!actualIsLoading) {
          handleDismiss();
        }
      }}
      position={isBottom ? 'bottom' : 'center'}
      contentContainerStyle={isBottom ? styles.bottomContainer : styles.container}
      entering={isBottom ? SlideInDown.duration(220) : ZoomIn.duration(280)}
      exiting={isBottom ? SlideOutDown.duration(180) : FadeOut.duration(200)}
    >
      {isBottom && <View style={styles.sheetHandle} />}
      <View style={styles.content}>
        {/* Variant Icon Circle */}
        <View
          style={[
            styles.iconWrapper,
            {
              backgroundColor: config.bgColor,
              borderColor: config.borderColor,
            },
          ]}
        >
          <MaterialDesignIcons
            name={config.icon}
            size={24}
            color={config.color}
          />
        </View>

        {/* Modal Title */}
        <Text style={styles.title} numberOfLines={2}>
          {actualTitle}
        </Text>

        {/* Modal Description */}
        {Boolean(actualMessage) && (
          <Text style={styles.message}>
            {actualMessage}
          </Text>
        )}

        {children}
      </View>

      {/* Action Buttons Row */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.button, styles.cancelButton]}
          onPress={handleDismiss}
          disabled={actualIsLoading}
          activeOpacity={0.7}
        >
          <Text style={styles.cancelButtonText}>{actualCancelText}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.confirmButton,
            { backgroundColor: config.btnBg },
            actualIsLoading && styles.disabledButton,
          ]}
          onPress={onConfirm}
          disabled={actualIsLoading}
          activeOpacity={0.8}
        >
          {actualIsLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.confirmButtonText}>{actualConfirmText}</Text>
          )}
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const confirmModalStyles = (theme: Theme, insets?: any) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.colors.surface,
      width: '86%',
      maxWidth: 360,
      alignSelf: 'center',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
      paddingHorizontal: 20,
      paddingVertical: 20,
      alignItems: 'center',
    },
    bottomContainer: {
      backgroundColor: theme.colors.surface,
      width: '100%',
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: Math.max(insets?.bottom || 0, 20),
      alignItems: 'center',
    },
    sheetHandle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.border,
      marginBottom: 16,
    },
    content: {
      alignItems: 'center',
      width: '100%',
      marginBottom: 18,
    },
    iconWrapper: {
      width: 48,
      height: 48,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
      borderWidth: 1,
    },
    title: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(15.5),
      color: theme.colors.text,
      textAlign: 'center',
      marginBottom: 6,
      lineHeight: rfValue(21),
    },
    message: {
      fontFamily: FontFamily.body,
      fontSize: rfValue(12.5),
      color: theme.colors.textSecondary,
      textAlign: 'center',
      lineHeight: rfValue(18),
      paddingHorizontal: 4,
    },
    footer: {
      flexDirection: 'row',
      width: '100%',
      gap: 10,
      alignItems: 'center',
    },
    button: {
      flex: 1,
      height: 42,
      borderRadius: 10,
      justifyContent: 'center',
      alignItems: 'center',
      flexDirection: 'row',
    },
    cancelButton: {
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    cancelButtonText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13),
      color: theme.colors.textSecondary,
    },
    confirmButton: {},
    confirmButtonText: {
      fontFamily: FontFamily.bold,
      fontSize: rfValue(13),
      color: '#FFFFFF',
    },
    disabledButton: {
      opacity: 0.6,
    },
  });

export default ConfirmModal;
