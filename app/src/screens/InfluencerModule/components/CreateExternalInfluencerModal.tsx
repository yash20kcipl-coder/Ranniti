import React from 'react';
import { StyleSheet } from 'react-native';
import { Modal } from '../../../components/Modal';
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
}) => (
  <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.modalCard}>
    <ExternalInfluencerForm
      boothId={defaultBoothId}
      searchText={searchText}
      onCancel={onClose}
      onCreated={() => {
        onCreated();
        onClose();
      }}
    />
  </Modal>
);

const styles = StyleSheet.create({
  modalCard: {
    width: '92%',
    maxWidth: 420,
    padding: 18,
    borderRadius: 16,
  },
});
