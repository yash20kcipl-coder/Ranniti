import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { listSize } from '../listTokens';
import { detailText } from '../detailTokens';
import { Theme } from '../../../constants/theme';
import { VoterPhotoModal } from './VoterPhotoModal';
import { TranslationKeys } from '../../../languages/en';
import { SafeImage } from '../../../components/SafeImage';
import { GENDER_LABELS } from './VoterDetailHeader';
import { MaterialDesignIcons } from '../../../components/MaterialDesignIcons';

interface VoterEditHeaderProps {
  /** The saved voter; leave out when adding a new one */
  voter?: any;
  photo: string;
  t: (key: TranslationKeys) => string;
  theme: Theme;
  /** Leave out when the photo cannot be changed */
  onChangePhoto?: (uri: string) => void;
}

/** Shows whose record is open, and lets the user change the photo. */
export const VoterEditHeader: React.FC<VoterEditHeaderProps> = ({ voter, photo, t, theme, onChangePhoto }) => {
  const [photoModalVisible, setPhotoModalVisible] = useState(false);

  const nativeName = voter?.hindiName || voter?.name;
  const displayName = voter?.englishName || nativeName;
  const genderKey = GENDER_LABELS[voter?.gender];
  const genderAndAge = [
    genderKey ? t(genderKey) : voter?.gender,
    voter?.age ? `${voter.age} ${t('ageYears')}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const facts = [
    { label: t('boothNo'), value: voter?.boothNumber },
    { label: t('voterSerialNo'), value: voter?.serialNo },
    { label: t('voterIdNo'), value: voter?.epicNo },
  ].filter((fact) => fact.value);

  return (
    <View style={[styles.header, { backgroundColor: theme.colors.header }]}>
      {/* Keeps the area above blue while pulling down */}
      <View style={[styles.pullArea, { backgroundColor: theme.colors.header }]} />
      <View style={styles.identityRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={!onChangePhoto}
          accessibilityRole="button"
          accessibilityLabel={t('changePhoto')}
          onPress={() => setPhotoModalVisible(true)}
        >
          <SafeImage
            uri={photo}
            name={displayName}
            style={styles.avatar}
            placeholderType="avatar"
            containerStyles={styles.avatar}
          />
          {onChangePhoto && (
            <View style={[styles.cameraBadge, { borderColor: theme.colors.header }]}>
              <MaterialDesignIcons name="camera" size={listSize.smallIcon} color={theme.colors.header} />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.identity}>
          {Boolean(displayName) && <Text style={styles.name}>{displayName}</Text>}
          {Boolean(nativeName) && nativeName !== displayName && <Text style={styles.meta}>{nativeName}</Text>}
          {Boolean(genderAndAge) && <Text style={styles.meta}>{genderAndAge}</Text>}
        </View>
      </View>

      {facts.length > 0 && (
        <View style={styles.facts}>
          {facts.map((fact) => (
            <View key={fact.label}>
              <Text style={styles.factLabel}>{fact.label}</Text>
              <Text style={styles.factValue} selectable>
                {fact.value}
              </Text>
            </View>
          ))}
        </View>
      )}

      {onChangePhoto && (
        <VoterPhotoModal
          t={t}
          theme={theme}
          hasPhoto={Boolean(photo)}
          onChange={onChangePhoto}
          visible={photoModalVisible}
          onClose={() => setPhotoModalVisible(false)}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    gap: 12,
    paddingTop: 8,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  pullArea: {
    left: 0,
    right: 0,
    top: -600,
    height: 600,
    position: 'absolute',
  },
  identityRow: {
    gap: 12,
    alignItems: 'center',
    flexDirection: 'row',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  cameraBadge: {
    right: -4,
    bottom: -4,
    width: 26,
    height: 26,
    borderWidth: 2,
    borderRadius: 13,
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  identity: {
    flex: 1,
  },
  name: {
    ...detailText.name,
    color: '#FFFFFF',
  },
  meta: {
    ...detailText.body,
    color: '#D3DDFA',
  },
  facts: {
    rowGap: 8,
    columnGap: 24,
    flexWrap: 'wrap',
    flexDirection: 'row',
  },
  factLabel: {
    ...detailText.caption,
    color: '#D3DDFA',
  },
  factValue: {
    ...detailText.name,
    color: '#FFFFFF',
  },
});
