import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { Modal } from '../Modal';
import FormInput from '../FormInput';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { createTenantExternalInfluencerAction } from '@/redux/actions/voterTenant';
import { createSuperAdminExternalInfluencerAction } from '@/redux/actions/voterSuperAdmin';
import { UserPlus } from 'lucide-react';

export interface CreateExternalInfluencerModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultBoothId?: string;
  initialName?: string;
  initialMobile?: string;
  isSuperAdmin?: boolean;
  onCreated?: (influencer: any) => void;
}

export const CreateExternalInfluencerModal: React.FC<CreateExternalInfluencerModalProps> = ({
  isOpen,
  onClose,
  defaultBoothId = '',
  initialName = '',
  initialMobile = '',
  isSuperAdmin,
  onCreated,
}) => {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.user.myprofile || state.user.user);
  const isSuperAdminResolved =
    isSuperAdmin ?? (currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'super_admin');

  const [name, setName] = useState('');
  const [mobileNo, setMobileNo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialName || '');
      setMobileNo(initialMobile || '');
    }
  }, [isOpen, initialName, initialMobile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Influencer name is required.');
      return;
    }
    if (!mobileNo.trim() || mobileNo.trim().length < 6) {
      toast.error('Valid mobile number is required.');
      return;
    }

    try {
      setSubmitting(true);
      const createAction = isSuperAdminResolved
        ? createSuperAdminExternalInfluencerAction
        : createTenantExternalInfluencerAction;

      const created = await dispatch(
        createAction({
          name: name.trim(),
          mobileNo: mobileNo.trim(),
          boothId: defaultBoothId || null,
          socialInfluencerScope: defaultBoothId ? 'booth' : 'ac',
        })
      );

      toast.success('External influencer created successfully!');
      setName('');
      setMobileNo('');
      if (onCreated) onCreated(created);
      onClose();
    } catch {
      // Error already handled by action errorHandler
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="md"
      title="Create External Influencer"
      subtitle="Add an out-of-AC influencer by name and mobile number"
    >
      <form onSubmit={handleSubmit} className="space-y-4 py-1">
        <FormInput
          label="Influencer Name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter full name"
        />

        <FormInput
          label="Mobile Number"
          name="mobileNo"
          type="tel"
          required
          value={mobileNo}
          onChange={(e) => setMobileNo(e.target.value)}
          placeholder="Enter 10-digit mobile number"
        />

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="py-2 px-5 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-500 shadow-md transition-all disabled:opacity-50 flex items-center gap-1.5"
          >
            <UserPlus className="w-4 h-4" />
            <span>{submitting ? 'Creating...' : 'Create Influencer'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};
