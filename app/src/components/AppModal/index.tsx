import React from 'react';
import { Modal } from '../Modal';
import { appModalStyles } from './styles';
import { useAppTheme } from '../../hooks/useAppTheme';
import { ZoomIn, FadeOut } from 'react-native-reanimated';
import { MaterialDesignIcons } from '../MaterialDesignIcons';
import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';

export interface AppModalProps {
  visible: boolean;
  onDismiss: () => void;
  title: string;
  message?: string;
  badge?: string | number;
  icon?: string;
  position?: 'center' | 'right' | 'bottom';
  loading?: boolean;
  noBodyPadding?: boolean;
  primaryAction?: {
    label: string;
    onPress: () => void;
  };
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
  children?: React.ReactNode;
}

export const AppModal: React.FC<AppModalProps> = ({
  visible,
  onDismiss,
  title,
  message,
  badge,
  icon = 'information-outline',
  position = 'center',
  loading = false,
  noBodyPadding = false,
  primaryAction,
  secondaryAction,
  children,
}) => {
  const { theme, styles } = useAppTheme(appModalStyles);

  const renderFooter = (footerStyle: any) => {
    if (!primaryAction && !secondaryAction) return null;
    return (
      <View style={footerStyle}>
        {secondaryAction && (
          <TouchableOpacity
            style={[styles.button, styles.secondaryButton]}
            onPress={secondaryAction.onPress}
            activeOpacity={0.75}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>{secondaryAction.label}</Text>
          </TouchableOpacity>
        )}

        {primaryAction && (
          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={primaryAction.onPress}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>{primaryAction.label}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (position === 'bottom') {
    return (
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        position="bottom"
        contentContainerStyle={styles.bottomContainer}
      >
        <View style={styles.sheetHandle} />

        <View style={styles.sheetHeader}>
          <View style={styles.headerLeft}>
            {Boolean(icon) && (
              <View style={styles.headerIconBox}>
                <MaterialDesignIcons name={icon as any} size={18} color={theme.colors.primary} />
              </View>
            )}
            <View style={styles.titleBlock}>
              <View style={styles.titleRow}>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {title}
                </Text>
                {badge !== undefined && badge !== null && badge !== '' && (
                  <View style={styles.badgePill}>
                    <Text style={styles.badgeText}>{badge}</Text>
                  </View>
                )}
              </View>
              {Boolean(message) && (
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {message}
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity
            onPress={onDismiss}
            style={styles.closeIconBtn}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <MaterialDesignIcons name="close" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
          </View>
        ) : (
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.bottomScroll}
            contentContainerStyle={
              noBodyPadding ? styles.bottomContentFlush : styles.bottomContentPadded
            }
          >
            {children}
          </ScrollView>
        )}

        {renderFooter(styles.bottomFooter)}
      </Modal>
    );
  }

  if (position === 'right') {
    return (
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        position="right"
        contentContainerStyle={styles.sidebarContainer}
      >
        <View style={styles.sheetHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.headerIconBox}>
              <MaterialDesignIcons name={icon as any} size={20} color={theme.colors.primary} />
            </View>
            <View style={styles.titleBlock}>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {title}
              </Text>
              {Boolean(message) && (
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {message}
                </Text>
              )}
            </View>
          </View>

          <TouchableOpacity
            onPress={onDismiss}
            style={styles.closeIconBtn}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <MaterialDesignIcons name="close" size={18} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="small" color={theme.colors.primary} />
          </View>
        ) : (
          <ScrollView
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.sidebarScroll}
            contentContainerStyle={
              noBodyPadding ? styles.bottomContentFlush : styles.sidebarContentContainer
            }
          >
            {children}
          </ScrollView>
        )}

        {renderFooter(styles.sidebarFooter)}
      </Modal>
    );
  }

  return (
    <Modal
      exiting={FadeOut}
      position="center"
      visible={visible}
      onDismiss={onDismiss}
      entering={ZoomIn.duration(260)}
      contentContainerStyle={styles.container}
    >
      <View style={styles.centerHeader}>
        <TouchableOpacity
          onPress={onDismiss}
          style={styles.closeIconBtn}
          activeOpacity={0.7}
          accessibilityRole="button"
        >
          <MaterialDesignIcons name="close" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.centerBody}>
        <View style={styles.centerIconWrap}>
          <MaterialDesignIcons name={icon as any} size={28} color={theme.colors.primary} />
        </View>
        <Text style={styles.centerTitle}>{title}</Text>
        {Boolean(message) && <Text style={styles.centerMessage}>{message}</Text>}
        {children}
        {renderFooter(styles.footer)}
      </View>
    </Modal>
  );
};
