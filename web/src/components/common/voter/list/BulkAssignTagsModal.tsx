import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { VOTER_TAG_OPTIONS } from '@/constants/dropdownOptions';
import { VoterTagIcon } from '../VoterTagIcons';

export interface BulkAssignTagsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  isLoading?: boolean;
  onConfirm: (tags: string[], mode: 'add' | 'remove' | 'replace') => Promise<void> | void;
}

const MODE_OPTIONS: Array<{ value: 'add' | 'remove' | 'replace'; label: string; desc: string }> = [
  { value: 'add', label: 'Add Tags', desc: 'Keep existing tags and add selected' },
  { value: 'remove', label: 'Remove Tags', desc: 'Remove selected tags from voters' },
  { value: 'replace', label: 'Replace Tags', desc: 'Overwrite existing tags with selected' },
];

export const BulkAssignTagsModal: React.FC<BulkAssignTagsModalProps> = ({
  isOpen,
  onClose,
  selectedCount,
  isLoading = false,
  onConfirm,
}) => {
  const [selectedTags, setSelectedTags] = useState<string[]>(['booth_team']);
  const [mode, setMode] = useState<'add' | 'remove' | 'replace'>('add');

  useEffect(() => {
    if (isOpen) {
      setSelectedTags(['booth_team']);
      setMode('add');
    }
  }, [isOpen]);

  const toggleTag = (val: string) => {
    setSelectedTags((prev) =>
      prev.includes(val) ? prev.filter((t) => t !== val) : [...prev, val]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode !== 'replace' && selectedTags.length === 0) return;
    await onConfirm(selectedTags, mode);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Assign Voter Tags"
      subtitle={`Update tags for ${selectedCount} selected voter${selectedCount === 1 ? '' : 's'}`}
      onSubmit={handleSubmit}
      submitText={mode === 'remove' ? 'Remove Tags' : 'Apply Tags'}
      isLoading={isLoading}
      isSubmitDisabled={mode !== 'replace' && selectedTags.length === 0}
      maxWidth="md"
    >
      <div className="space-y-5">
        {/* Action Mode */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Action Mode
          </label>
          <div className="grid grid-cols-3 gap-2">
            {MODE_OPTIONS.map((opt) => {
              const active = mode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMode(opt.value)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-indigo-50 dark:bg-indigo-500/15 border-indigo-400 dark:border-indigo-500/50 text-indigo-800 dark:text-indigo-200'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[10px] opacity-80 mt-0.5 leading-tight">{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tag Multi-Select */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Select Tags
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VOTER_TAG_OPTIONS.map((opt) => {
              const val = String(opt.value);
              const isSelected = selectedTags.includes(val);
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => toggleTag(val)}
                  className={`px-3.5 py-3 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-200'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <VoterTagIcon
                      tag={val}
                      size={15}
                      className={isSelected ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}
                    />
                    <span>{opt.label}</span>
                  </span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      isSelected
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default BulkAssignTagsModal;
