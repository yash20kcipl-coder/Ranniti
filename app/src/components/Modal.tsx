import React from 'react';
import { SafeView } from './SafeView';
import { useAppTheme } from '../hooks/useAppTheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, SlideInRight, SlideInDown } from 'react-native-reanimated';
import { StyleSheet, ViewStyle, Modal as RNModal, View, TouchableWithoutFeedback, Platform } from 'react-native';

interface ModalProps {
  visible: boolean;
  onDismiss: () => void;
  children: React.ReactNode;
  contentContainerStyle?: ViewStyle | ViewStyle[];
  position?: 'center' | 'right' | 'bottom';
  entering?: any;
  exiting?: any;
}

export const Modal = ({
  visible,
  onDismiss,
  children,
  contentContainerStyle,
  position = 'center',
  entering,
}: ModalProps) => {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const isRight = position === 'right';
  const isBottom = position === 'bottom';

  const defaultEntering = isRight
    ? SlideInRight.duration(260)
    : isBottom
      ? SlideInDown.duration(220)
      : FadeIn;

  const overlayContent = (
    <View
      style={[
        styles.modalOverlay,
        isRight && styles.modalOverlayRight,
        isBottom && [styles.modalOverlayBottom, { paddingTop: insets.top }],
      ]}
    >
      <TouchableWithoutFeedback onPress={onDismiss}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>
      <Animated.View
        entering={entering || defaultEntering}
        style={[
          styles.modalContainer,
          isRight && styles.modalContainerRight,
          isBottom && [styles.modalContainerBottom, { paddingBottom: insets.bottom }],
          { backgroundColor: theme.colors.surface },
          contentContainerStyle,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );

  return (
    <RNModal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onDismiss}
      statusBarTranslucent={Platform.OS === 'android'}
    >
      {isBottom ? (
        // Keep backdrop & sheet flush to the physical bottom edge; apply bottom inset inside the sheet
        <View style={styles.safeArea}>{overlayContent}</View>
      ) : (
        <SafeView hideTop={false} style={styles.safeArea}>
          {overlayContent}
        </SafeView>
      )}
    </RNModal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
  },
  modalOverlayRight: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'stretch',
  },
  modalOverlayBottom: {
    justifyContent: 'flex-end',
    alignItems: 'stretch',
  },
  modalContainer: {
    padding: 20,
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    flexShrink: 1,
  },
  modalContainerRight: {
    padding: 0,
    borderRadius: 0,
    height: '100%',
    shadowOffset: { width: -2, height: 0 },
    elevation: 10,
    flexShrink: 0,
  },
  modalContainerBottom: {
    width: '100%',
    padding: 0,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    maxHeight: '90%',
    elevation: 10,
    shadowOffset: { width: 0, height: -2 },
    flexShrink: 1,
  },
});
