import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { View, Text, StyleSheet } from 'react-native';
import { Button } from './Button';
import toast from '../utils/toast';
import { useLanguage } from '../languages';
import { AppTextInput } from './AppTextInput';
import { rfValue } from '../utils/responsive';
import { FontFamily } from '../utils/typography';
import { useAppTheme } from '../hooks/useAppTheme';
import { createExternalInfluencerAction } from '../store/actions/influencers';

interface ExternalInfluencerFormProps {
  /** Booth the influencer belongs to; without it they cover the whole Vidhan Sabha */
  boothId?: string;
  /** What the user searched for, used to fill in the name or the mobile number */
  searchText: string;
  onCancel: () => void;
  onCreated: (influencer: any) => void;
  hideTitle?: boolean;
}

/** Adds an influencer who is not in the voter list. */
export const ExternalInfluencerForm: React.FC<ExternalInfluencerFormProps> = ({
  boothId,
  searchText,
  onCancel,
  onCreated,
  hideTitle = false,
}) => {
  const { t } = useLanguage();
  const { theme } = useAppTheme();
  const dispatch = useDispatch<any>();
  const search = searchText.trim();
  const isNumber = /^\d+$/.test(search);
  const [name, setName] = useState(isNumber ? '' : search);
  const [mobileNo, setMobileNo] = useState(isNumber ? search : '');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error(t('enterInfluencerName'));
      return;
    }
    if (mobileNo.trim().length < 6) {
      toast.error(t('enterExternalMobileNumber'));
      return;
    }

    setSubmitting(true);
    try {
      const created = await dispatch(
        createExternalInfluencerAction({
          name: name.trim(),
          mobileNo: mobileNo.trim(),
          boothId: boothId || null,
          socialInfluencerScope: boothId ? 'booth' : 'ac',
        })
      );
      toast.success(t('externalInfluencerCreated'));
      onCreated(created);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || t('influencerCreateFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View>
      {!hideTitle && (
        <Text style={[styles.title, { color: theme.colors.text }]}>{t('createExternalInfluencer')}</Text>
      )}
      <AppTextInput label={`${t('influencerName')} *`} value={name} onChangeText={setName} />
      <AppTextInput
        maxLength={15}
        value={mobileNo}
        keyboardType="phone-pad"
        onChangeText={setMobileNo}
        label={`${t('mobileNumberLabel')} *`}
      />
      <View style={styles.actions}>
        <Button
          variant="outline"
          onPress={onCancel}
          title={t('cancel')}
          disabled={submitting}
          style={styles.cancelButton}
        />
        <Button
          loading={submitting}
          onPress={handleSubmit}
          style={styles.submitButton}
          title={t('createInfluencerBtn')}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  title: {
    marginBottom: 12,
    fontSize: rfValue(16),
    fontFamily: FontFamily.heading,
  },
  actions: {
    gap: 8,
    flexDirection: 'row',
  },
  cancelButton: {
    flex: 1,
    paddingHorizontal: 8,
  },
  submitButton: {
    flex: 2,
    paddingHorizontal: 8,
  },
});
