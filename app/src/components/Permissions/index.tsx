import React, { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { Modal } from '../Modal';
import { MaterialDesignIcons } from '../MaterialDesignIcons';
import { checkMultiple, requestMultiple, openSettings } from 'react-native-permissions';
import permissionsConfig from './permissionsConfig';
import { useAppTheme } from '../../hooks/useAppTheme';
import { useLanguage } from '../../languages';
import { Theme } from '../../constants/theme';
import { FontFamily } from '../../utils/typography';
import { rfValue } from '../../utils/responsive';

const PERMISSION_ICONS: Record<PermissionsPopUpProps['type'], string> = {
  location: 'map-marker-outline',
  camera: 'camera-outline',
  storage: 'file-document-outline',
  notifications: 'shield',
  microphone: 'shield',
  contacts: 'account-outline',
};

interface PermissionsPopUpProps {
  type: 'location' | 'camera' | 'storage' | 'notifications' | 'microphone' | 'contacts';
  onCheck: (granted: boolean) => void;
  onClose?: () => void;
}

export const PermissionsPopUp: React.FC<PermissionsPopUpProps> = ({
  type,
  onCheck,
  onClose,
}) => {
  const [visible, setVisible] = useState(false);
  const { theme, styles } = useAppTheme(getStyles);
  const { t } = useLanguage();
  const [permissionState, setPermissionState] = useState({
    title: '',
    description: '',
    blockedText: '',
    permissionsList: [] as any[],
  });

  const configItem = permissionsConfig.find((item) => item.type === type);

  useEffect(() => {
    if (!configItem) return;

    setPermissionState((prev) => ({
      ...prev,
      title: configItem.permission_title,
      description: configItem.permission_description,
      permissionsList: typeof configItem.permissions === 'function' ? [] : configItem.permissions || [],
    }));

    const performSilentCheck = async () => {
      if (typeof configItem.permissions === 'function') {
        const result = await configItem.permissions();
        if (result.status === 'granted') {
          onCheck(true);
        } else {
          // Open visually since consent missing
          setVisible(true);
          if (result.status === 'blocked') {
            setPermissionState((prev) => ({
              ...prev,
              blockedText: 'Permission is permanently blocked. Please enable it in Settings.',
            }));
          }
        }
      } else if (configItem.permissions) {
        const statuses = await checkMultiple(configItem.permissions);
        const values = Object.values(statuses);
        if (values.every((status) => status === 'granted')) {
          onCheck(true);
        } else {
          setVisible(true);
          if (values.some((status) => status === 'blocked')) {
            setPermissionState((prev) => ({
              ...prev,
              blockedText: 'Permission is permanently blocked. Please enable it in Settings.',
            }));
          }
        }
      }
    };

    setTimeout(() => { performSilentCheck(); }, 400);
  }, [type, configItem, onCheck]);

  const handleClose = () => {
    setVisible(false);
    onClose?.();
  };

  const handleRequest = async () => {
    if (permissionState.blockedText) {
      openSettings();
      handleClose();
      return;
    }

    if (configItem) {
      if (typeof configItem.requestUserPermission === 'function') {
        const res = await configItem.requestUserPermission();
        if (res.status === 'granted') {
          onCheck(true);
          handleClose();
        } else {
          onCheck(false);
          if (res.status === 'blocked') {
            setPermissionState(p => ({ ...p, blockedText: 'Permission permanently blocked.' }));
          } else {
            handleClose();
          }
        }
      } else if (configItem.permissions) {
        const results = await requestMultiple(configItem.permissions);
        const values = Object.values(results);
        if (values.every((status) => status === 'granted')) {
          onCheck(true);
          handleClose();
        } else {
          const isBlocked = values.some((status) => status === 'blocked');
          if (isBlocked) {
            setPermissionState((prev) => ({
              ...prev,
              blockedText: 'Permission is permanently blocked. Please enable it in Settings.',
            }));
          } else {
            onCheck(false);
            handleClose();
          }
        }
      }
    }
  };

  return (
    <Modal visible={visible} position="bottom" onDismiss={handleClose}>
      <View style={styles.handleWrap}>
        <View style={styles.handle} />
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.iconWell}>
            <MaterialDesignIcons
              name={PERMISSION_ICONS[type] || 'shield'}
              size={22}
              color={theme.colors.primary}
            />
          </View>
          <View style={styles.textCol}>
            <Text style={styles.title}>{permissionState.title}</Text>
            <Text style={styles.description}>{permissionState.description}</Text>
          </View>
        </View>

        {Boolean(permissionState.blockedText) && (
          <View style={styles.blockedBox}>
            <Text style={styles.blockedText}>{permissionState.blockedText}</Text>
          </View>
        )}

        <View style={styles.footer}>
          <TouchableOpacity
            onPress={handleClose}
            activeOpacity={0.75}
            style={[styles.btn, styles.cancelBtn]}
          >
            <Text style={[styles.btnText, styles.cancelBtnText]}>{t('cancel')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleRequest}
            activeOpacity={0.8}
            style={[styles.btn, styles.primaryBtn]}
          >
            <Text style={[styles.btnText, styles.primaryBtnText]}>
              {permissionState.blockedText ? 'Open Settings' : 'Allow'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const getStyles = (theme: Theme) => StyleSheet.create({
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconWell: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: theme.colors.vegBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: rfValue(14.5),
    fontFamily: FontFamily.bold,
    color: theme.colors.text,
  },
  description: {
    fontSize: rfValue(12.5),
    fontFamily: FontFamily.body,
    color: theme.colors.textSecondary,
    lineHeight: rfValue(18),
  },
  blockedBox: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: theme.colors.secondaryLight,
  },
  blockedText: {
    fontSize: rfValue(12),
    fontFamily: FontFamily.medium,
    color: theme.colors.error,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cancelBtnText: {
    color: theme.colors.textSecondary,
    fontFamily: FontFamily.bold,
  },
  primaryBtn: {
    backgroundColor: theme.colors.primary,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontFamily: FontFamily.bold,
  },
  btnText: {
    fontSize: rfValue(13),
  },
});
export default PermissionsPopUp;
