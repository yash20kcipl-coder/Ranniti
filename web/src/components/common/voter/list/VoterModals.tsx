import React from 'react';
import { VoterInfluencerManageModal } from '@/components/common/influencer';
import { ConfirmModal } from '@/components/common/ConfirmModal';

interface VoterModalsProps {
  isDeleteModalOpen: boolean;
  setIsDeleteModalOpen: (open: boolean) => void;
  selectedVoter: any;
  onDeleteConfirm: () => Promise<void>;
  manageInfluencerVoter: any | null;
  setManageInfluencerVoter: (voter: any | null) => void;
  onInfluencerSuccess: () => void;
  isSuperAdmin?: boolean;
}

export const VoterModals: React.FC<VoterModalsProps> = ({
  isDeleteModalOpen,
  setIsDeleteModalOpen,
  selectedVoter,
  onDeleteConfirm,
  manageInfluencerVoter,
  setManageInfluencerVoter,
  onInfluencerSuccess,
  isSuperAdmin,
}) => {
  return (
    <>
      {/* DELETE CONFIRM MODAL */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={onDeleteConfirm}
        title="Delete Voter Record"
        description={`Are you sure you want to delete voter record with EPIC '${selectedVoter?.epicNo}'? This action cannot be undone.`}
        confirmText="Delete Record"
        variant="danger"
      />

      {/* UNIFIED INFLUENCER MANAGEMENT MODAL */}
      <VoterInfluencerManageModal
        isOpen={Boolean(manageInfluencerVoter)}
        onClose={() => setManageInfluencerVoter(null)}
        voter={manageInfluencerVoter}
        isSuperAdmin={isSuperAdmin}
        onSuccess={() => {
          setManageInfluencerVoter(null);
          onInfluencerSuccess();
        }}
      />
    </>
  );
};
