import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useDispatch } from 'react-redux';
import { Modal } from '../../../components/Modal';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';
import { createExternalInfluencerAction } from '../../../store/actions/influencers';
import { useLanguage } from '../../../languages';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { Theme } from '../../../constants/theme';
import { rfValue } from '../../../utils/responsive';
import { FontFamily } from '../../../utils/typography';
import toast from '../../../utils/toast';

interface CreateExternalInfluencerModalProps {
  visible: boolean;
  onClose: () => void;
  defaultBoothId?: string;
  initialName?: string;
  initialMobile?: string;
  onCreated?: () => void;
}

export const CreateExternalInfluencerModal: React.FC<CreateExternalInfluencerModalProps> = ({
  visible,
  onClose,
  defaultBoothId,
  initialName = '',
  initialMobile = '',
  onCreated,
}) => {
  const { t } = useLanguage();
  const dispatch = useDispatch<any>();
  const { theme, styles } = useAppTheme(modalStyles);

  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setName(initialName || '');
      setMobileNo(initialMobile || '');
    }
  }, [visible, initialName, initialMobile]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error(t('enterInfluencerName'));
      return;
    }
    if (!mobileNo.trim() || mobileNo.trim().length < 6) {
      toast.error(t('enterExternalMobileNumber'));
      return;
    }

    try {
      setSubmitting(true);
      await dispatch(
        createExternalInfluencerAction({
          name: name.trim(),
          mobileNo: mobileNo.trim(),
          boothId: defaultBoothId || null,
          socialInfluencerScope: defaultBoothId ? 'booth' : 'ac',
        })
      );
      toast.success(t('externalInfluencerCreated'));
      if (onCreated) onCreated();
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to create influencer';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      onDismiss={onClose}
      contentContainerStyle={styles.modalCard}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title}>{t('createExternalInfluencer')}</Text>
            <Text style={styles.subtitle}>{t('createInfluencerSubtitle')}</Text>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <MaterialDesignIcons name="close" size={20} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{t('influencerName')} *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder={t('enterInfluencerName')}
              placeholderTextColor={theme.colors.textSecondary}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{t('mobileNumberLabel')} *</Text>
            <TextInput
              style={styles.input}
              value={mobileNo}
              onChangeText={setMobileNo}
              placeholder={t('enterExternalMobileNumber')}
              placeholderTextColor={theme.colors.textSecondary}
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={submitting}>
              <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.submitBtnText}>{t('createInfluencerBtn')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const modalStyles = (theme: Theme) =>
  StyleSheet.create({
    modalCard: {
      width: '92%',
      maxWidth: 420,
      padding: 18,
      borderRadius: 16,
    },
    container: {
      width: '100%',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: 14,
    },
    headerTextWrap: {
      flex: 1,
      paddingRight: 10,
    },
    title: {
      fontSize: rfValue(16),
      fontFamily: FontFamily.heading,
      color: theme.colors.text,
    },
    subtitle: {
      fontSize: rfValue(12),
      fontFamily: FontFamily.body,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    closeBtn: {
      padding: 4,
    },
    form: {
      gap: 14,
    },
    fieldGroup: {
      gap: 6,
    },
    label: {
      fontSize: rfValue(12),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: rfValue(13),
      fontFamily: FontFamily.body,
      color: theme.colors.text,
      backgroundColor: theme.colors.surface,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 6,
    },
    cancelBtn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
    },
    cancelBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.medium,
      color: theme.colors.textSecondary,
    },
    submitBtn: {
      flex: 2,
      paddingVertical: 12,
      borderRadius: 10,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
    },
    submitBtnDisabled: {
      opacity: 0.6,
    },
    submitBtnText: {
      fontSize: rfValue(13),
      fontFamily: FontFamily.bodyBold,
      color: '#FFFFFF',
    },
  });
