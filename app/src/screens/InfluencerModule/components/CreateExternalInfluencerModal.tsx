import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Modal } from '../../../components/Modal';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { ExternalInfluencerForm } from '../../../components/ExternalInfluencerForm';

interface CreateExternalInfluencerModalProps {
  visible: boolean;
  onClose: () => void;
  defaultBoothId?: string;
  searchText: string;
  onCreated: () => void;
}

export const CreateExternalInfluencerModal: React.FC<CreateExternalInfluencerModalProps> = ({
  visible,
  onClose,
  defaultBoothId,
  searchText,
  onCreated,
}) => {
  const { theme } = useAppTheme();

  return (
    <Modal visible={visible} position="bottom" onDismiss={onClose}>
      <View style={styles.handleWrap}>
        <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
      </View>
      <View style={styles.content}>
        <ExternalInfluencerForm
          hideTitle
          boothId={defaultBoothId}
          searchText={searchText}
          onCancel={onClose}
          onCreated={() => {
            onCreated();
            onClose();
          }}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
});
