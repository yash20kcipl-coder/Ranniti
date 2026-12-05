import React, { useState, useEffect, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Camera,
  Check,
  CreditCard,
  Loader2,
  X,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { FormInput } from '@/components/common/FormInput';
import type { VolunteerRecord } from '@/redux/reducers/volunteer';
import { FORM_VOLUNTEER_ROLE_OPTIONS } from '@/constants/dropdownOptions';
import { useAppDispatch } from '@/redux/hooks';
import { lookupVolunteerVoterByEpic } from '@/redux/actions/volunteer';

// ─── Role Hierarchy & Helper Guidance ─────────────────────────────────────────
const VALID_PARENT_ROLES: Record<string, string[]> = {
  pc_leader: [],
  ac_leader: ['pc_leader'],
  sub_leader: ['ac_leader'],
  supporter: ['sub_leader'],
};

// ─── Component Props ──────────────────────────────────────────────────────────
export interface VolunteerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingVolunteer: Partial<VolunteerRecord> | null;
  setEditingVolunteer: React.Dispatch<React.SetStateAction<Partial<VolunteerRecord> | null>>;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  potentialParentLeaders: VolunteerRecord[];
}

export const VolunteerFormModal: React.FC<VolunteerFormModalProps> = ({
  isOpen,
  onClose,
  editingVolunteer,
  setEditingVolunteer,
  onSubmit,
  isLoading,
  potentialParentLeaders,
}) => {
  const dispatch = useAppDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);
  const [epicInput, setEpicInput] = useState('');
  const [voterLookupLoading, setVoterLookupLoading] = useState(false);
  const [matchedVoter, setMatchedVoter] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEpicInput(editingVolunteer?.epicNo || '');
      setMatchedVoter(
        editingVolunteer?.voterId
          ? { id: editingVolunteer.voterId, epicNo: editingVolunteer.epicNo || '' }
          : null
      );
    }
  }, [isOpen, editingVolunteer?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = epicInput.trim().toUpperCase();
    if (trimmed.length < 5) {
      if (!trimmed) setMatchedVoter(null);
      return;
    }
    if (matchedVoter?.epicNo && matchedVoter.epicNo.toUpperCase() === trimmed) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setVoterLookupLoading(true);
        const found = await dispatch(lookupVolunteerVoterByEpic(trimmed) as any);
        if (!found) {
          setMatchedVoter(null);
          return;
        }
        setMatchedVoter(found);
        const fullName = [
          found.engFirstName || found.firstName,
          found.engMiddleName || found.middleName,
          found.engSurname || found.surname,
        ]
          .filter(Boolean)
          .join(' ')
          .trim();
        const voterMobile = String(found.mobileNo || '').replace(/\D/g, '').slice(-10);
        setEditingVolunteer((prev) => ({
          ...prev,
          voterId: found.id,
          epicNo: found.epicNo,
          name: prev?.name?.trim() ? prev.name : fullName || prev?.name || '',
          mobile: prev?.mobile?.trim() ? prev.mobile : voterMobile || prev?.mobile || '',
        }));
      } catch {
        setMatchedVoter(null);
      } finally {
        setVoterLookupLoading(false);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [isOpen, epicInput, dispatch]);

  const handleClearVoterLink = () => {
    setEpicInput('');
    setMatchedVoter(null);
    setEditingVolunteer((prev) => ({
      ...prev,
      voterId: null,
      epicNo: null,
    }));
  };

  useEffect(() => {
    if (editingVolunteer?.avatar instanceof File) {
      const url = URL.createObjectURL(editingVolunteer.avatar);
      setPreviewAvatar(url);
      return () => URL.revokeObjectURL(url);
    } else if (typeof editingVolunteer?.avatar === 'string' && editingVolunteer.avatar) {
      setPreviewAvatar(editingVolunteer.avatar);
    } else {
      setPreviewAvatar(null);
    }
  }, [editingVolunteer?.avatar]);

  const handleAvatarFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file (JPG, PNG, WebP)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }
    setEditingVolunteer({ ...editingVolunteer, avatar: file });
  };

  const handleRemoveAvatar = () => {
    setEditingVolunteer({ ...editingVolunteer, avatar: null });
    setPreviewAvatar(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const currentRole = (editingVolunteer?.role || 'supporter') as string;
  const isPcLeader = currentRole === 'pc_leader';
  const isAcLeader = currentRole === 'ac_leader';
  const isSubLeader = currentRole === 'sub_leader';

  const validParentRoles = VALID_PARENT_ROLES[currentRole] ?? [];
  const filteredParentLeaders = useMemo(() => {
    if (isPcLeader) return [];
    return potentialParentLeaders.filter(
      (l) => l.id !== editingVolunteer?.id && validParentRoles.includes(l.role)
    );
  }, [potentialParentLeaders, editingVolunteer?.id, validParentRoles, isPcLeader]);

  const volunteerName = editingVolunteer?.name || '';
  const volunteerMobile = editingVolunteer?.mobile || '';
  const mobileDigits = volunteerMobile.replace(/\D/g, '').slice(0, 10);
  const nameOk = volunteerName.trim().length > 1;
  const phoneOk = mobileDigits.length === 10;
  const parentOk =
    isPcLeader || Boolean(editingVolunteer?.parentLeaderId) || filteredParentLeaders.length === 0;

  const isValid = nameOk && phoneOk && parentOk;

  const missingFields: string[] = [];
  if (!nameOk) missingFields.push('a name');
  if (!phoneOk) missingFields.push('a 10-digit mobile number');
  if (!isPcLeader && filteredParentLeaders.length > 0 && !editingVolunteer?.parentLeaderId) {
    missingFields.push('a reporting leader');
  }

  const nameParts = volunteerName.trim().split(/\s+/).filter(Boolean);
  const initials = nameParts.length
    ? (nameParts[0][0] + (nameParts[1] ? nameParts[1][0] : '')).toUpperCase()
    : 'VT';

  if (!editingVolunteer) return null;

  return (
    <Modal
      maxWidth="2xl"
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={onSubmit}
      isLoading={isLoading}
      isSubmitDisabled={!isValid}
      subtitle="Enter volunteer details, Voter ID link, and mobile app access."
      submitText={editingVolunteer?.id ? 'Update volunteer' : 'Save & assign booths'}
      title={editingVolunteer?.id ? 'Edit volunteer details' : 'Add a new volunteer'}
      cancelText="Cancel"
      footerMessage={
        isValid ? (
          <span className="text-[13px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
            <Check size={14} className="stroke-[2.5]" />
            {editingVolunteer?.hasMobileAccess === false
              ? 'Ready to save (Field-only, no app login).'
              : (
                <>
                  Ready. App login: <strong className="font-semibold">+91 {mobileDigits}</strong>
                </>
              )}
          </span>
        ) : (
          <span className="text-[13px] text-slate-500 dark:text-slate-400">
            Still needed:{' '}
            <strong className="text-slate-700 dark:text-slate-300 font-medium">
              {missingFields.join(', ')}
            </strong>
            .
          </span>
        )
      }
    >
      <div className="space-y-3.5">
        {/* 1. Centered Large Avatar Picker */}
        <div className="flex justify-center">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarFile}
          />
          <div className="relative">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="relative group w-20 h-20 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#3730A3] dark:text-indigo-300 flex items-center justify-center font-bold text-2xl shrink-0 border-2 border-indigo-200/70 dark:border-indigo-800/50 overflow-hidden cursor-pointer hover:ring-4 hover:ring-indigo-500/20 transition-all shadow-sm"
              title="Click to upload photo"
            >
              {previewAvatar ? (
                <img
                  src={previewAvatar}
                  alt={volunteerName || 'Volunteer'}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
              <div className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Camera size={20} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-xs cursor-pointer transition-colors"
              title="Upload photo"
            >
              <Camera size={12} />
            </button>
            {previewAvatar && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-600 hover:bg-red-700 text-white border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-xs cursor-pointer transition-colors"
                title="Remove photo"
              >
                <X size={10} />
              </button>
            )}
          </div>
        </div>

        {/* 2. Optional Voter ID (EPIC No) Linking */}
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <CreditCard size={12} className="text-indigo-500" />
              Voter ID (EPIC No)
              <span className="text-[10px] font-normal text-slate-400">(Optional)</span>
            </span>
            {matchedVoter && (
              <button
                type="button"
                onClick={handleClearVoterLink}
                className="text-[10px] font-semibold text-red-600 hover:text-red-700 dark:text-red-400 flex items-center gap-0.5 cursor-pointer"
              >
                <X size={11} /> Unlink
              </button>
            )}
          </div>
          <FormInput
            placeholder="e.g. ABC1234567"
            value={epicInput}
            icon={voterLookupLoading ? <Loader2 size={13} className="animate-spin text-indigo-500" /> : undefined}
            onChange={(e) => {
              const val = e.target.value.toUpperCase();
              setEpicInput(val);
              const trimmed = val.trim();
              setMatchedVoter(null);
              setEditingVolunteer((prev) => ({
                ...prev,
                voterId: trimmed ? prev?.voterId : null,
                epicNo: trimmed || null,
              }));
            }}
          />
          {matchedVoter && (
            <div className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg px-2.5 py-1 flex items-center gap-1.5">
              <Check size={12} className="shrink-0" />
              <span>
                Linked: <strong className="font-mono">{matchedVoter.epicNo}</strong>
                {matchedVoter.engFirstName || matchedVoter.firstName
                  ? ` (${[matchedVoter.engFirstName || matchedVoter.firstName, matchedVoter.engSurname || matchedVoter.surname].filter(Boolean).join(' ')})`
                  : ''}
              </span>
            </div>
          )}
        </div>

        {/* 3. Full Name & Mobile */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormInput
            label="Full name"
            required
            placeholder="e.g. Rahul Sharma"
            value={volunteerName}
            onChange={(e) => setEditingVolunteer({ ...editingVolunteer, name: e.target.value })}
          />

          <FormInput
            label="Mobile number"
            required
            type="tel"
            placeholder="9876543210"
            value={mobileDigits}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
              setEditingVolunteer({ ...editingVolunteer, mobile: cleaned });
            }}
            icon={<span className="text-xs leading-none font-bold text-slate-500 dark:text-slate-400 select-none">+91</span>}
            helperText={
              mobileDigits.length > 0 && !phoneOk
                ? `${10 - mobileDigits.length} more digit${10 - mobileDigits.length === 1 ? '' : 's'} needed.`
                : undefined
            }
          />
        </div>

        {/* 4. Email & Role (or Role + Reporting Leader) */}
        <div className={`grid grid-cols-1 ${isPcLeader ? 'sm:grid-cols-2' : ''} gap-3`}>
          <FormInput
            label="Email"
            type="email"
            placeholder="rahul@example.com"
            value={editingVolunteer?.email || ''}
            onChange={(e) => setEditingVolunteer({ ...editingVolunteer, email: e.target.value })}
          />
          {isPcLeader && (
            <FormInput
              label="Role"
              required
              type="select"
              searchable={false}
              clearable={false}
              value={currentRole}
              options={FORM_VOLUNTEER_ROLE_OPTIONS.map((o) => ({ label: o.label, value: o.value }))}
              onChange={(e) => {
                const newRole = e.target.value as VolunteerRecord['role'];
                const roleOption = FORM_VOLUNTEER_ROLE_OPTIONS.find((o) => o.value === newRole);
                const newRoleName = roleOption ? roleOption.label : 'Volunteer';
                setEditingVolunteer({
                  ...editingVolunteer,
                  role: newRole,
                  roleName: newRoleName,
                  parentLeaderId: null,
                });
              }}
            />
          )}
        </div>

        {!isPcLeader && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput
              label="Role"
              required
              type="select"
              searchable={false}
              clearable={false}
              value={currentRole}
              options={FORM_VOLUNTEER_ROLE_OPTIONS.map((o) => ({ label: o.label, value: o.value }))}
              onChange={(e) => {
                const newRole = e.target.value as VolunteerRecord['role'];
                const roleOption = FORM_VOLUNTEER_ROLE_OPTIONS.find((o) => o.value === newRole);
                const newRoleName = roleOption ? roleOption.label : 'Volunteer';
                setEditingVolunteer({
                  ...editingVolunteer,
                  role: newRole,
                  roleName: newRoleName,
                  parentLeaderId: null,
                });
              }}
            />

            <FormInput
              label={
                isAcLeader
                  ? 'Reporting PC Leader'
                  : isSubLeader
                    ? 'Reporting AC Leader'
                    : 'Reporting Sub-Leader'
              }
              required
              type="select"
              searchable={true}
              clearable={false}
              placeholder={
                filteredParentLeaders.length === 0
                  ? `No ${isAcLeader ? 'PC Leader' : isSubLeader ? 'AC Leader' : 'Sub-Leader'} found`
                  : `Select ${isAcLeader ? 'PC Leader' : isSubLeader ? 'AC Leader' : 'Sub-Leader'}`
              }
              value={editingVolunteer?.parentLeaderId || ''}
              options={filteredParentLeaders.map((l) => ({
                value: l.id,
                label: `${l.name} ${l.mobile ? `(${l.mobile})` : ''}`,
              }))}
              onChange={(e) => {
                const parentId = e.target.value || null;
                const parent = potentialParentLeaders.find((l) => l.id === parentId);
                setEditingVolunteer({
                  ...editingVolunteer,
                  parentLeaderId: parentId,
                  assignedAcId: parent?.assignedAcId ?? editingVolunteer.assignedAcId ?? null,
                });
              }}
            />
          </div>
        )}

        {/* 5. Mobile App Access Control */}
        <div className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/40">
          <FormInput
            type="switch"
            label="Allow Mobile App Access"
            value={editingVolunteer?.hasMobileAccess !== false}
            onChange={(e) =>
              setEditingVolunteer({
                ...editingVolunteer,
                hasMobileAccess: (e.target as HTMLInputElement).checked,
              })
            }
            helperText={
              editingVolunteer?.hasMobileAccess === false
                ? 'Field-only volunteer (no mobile app login).'
                : 'Can log in to the mobile app using mobile or email.'
            }
          />
        </div>
      </div>
    </Modal>
  );
};

export default VolunteerFormModal;
