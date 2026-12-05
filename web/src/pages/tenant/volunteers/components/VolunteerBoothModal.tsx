import React, { useState, useEffect, useMemo } from 'react';
import { Building, Search, Check, Users, MapPin } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { FormInput } from '@/components/common/FormInput';
import type { VolunteerRecord } from '@/redux/reducers/volunteer';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { fetchVolunteerBooths } from '@/redux/actions/volunteer';

export interface VolunteerBoothModalProps {
  isOpen: boolean;
  onClose: () => void;
  volunteer: VolunteerRecord | null;
  potentialParentLeaders: VolunteerRecord[];
  pcs: any[];
  acs: any[];
  wards: any[];
  onSubmit: (volunteerId: string, assignedAcId: string | null, boothIds: string[]) => Promise<void>;
  isLoading: boolean;
}

export const VolunteerBoothModal: React.FC<VolunteerBoothModalProps> = ({
  isOpen,
  onClose,
  volunteer,
  potentialParentLeaders,
  pcs,
  acs,
  wards,
  onSubmit,
  isLoading,
}) => {
  const dispatch = useAppDispatch();
  const { availableBooths = [], boothsLoading = false } = useAppSelector((state) => state.volunteer);

  const [formPcId, setFormPcId] = useState('');
  const [formAcId, setFormAcId] = useState('');
  const [formWardId, setFormWardId] = useState('');
  const [formBoothIds, setFormBoothIds] = useState<string[]>([]);
  const [boothSearch, setBoothSearch] = useState('');

  const isSupporter = volunteer?.role === 'supporter';

  // Initialize PC, AC, and selected booths when modal opens for a volunteer
  useEffect(() => {
    if (!isOpen || !volunteer) return;

    let acIdToUse = volunteer.assignedAcId || '';
    let pcIdToUse = '';

    if (acIdToUse) {
      const acObj = acs.find((a: any) => a.id === acIdToUse);
      if (acObj) pcIdToUse = acObj.pcId || acObj.pc_id || '';
    }

    if (!pcIdToUse && volunteer.assignedBoothIds && volunteer.assignedBoothIds.length > 0) {
      const boothObj = availableBooths.find((b: any) => volunteer.assignedBoothIds?.includes(b.id));
      if (boothObj) {
        const bAcId = boothObj.acId || boothObj.ac_id;
        const acObj = acs.find((a: any) => a.id === bAcId);
        if (acObj) {
          pcIdToUse = acObj.pcId || acObj.pc_id || '';
          if (!acIdToUse && volunteer.role !== 'pc_leader') {
            acIdToUse = bAcId;
          }
        }
      }
    }

    if (!pcIdToUse && volunteer.parentLeaderId) {
      const parent = potentialParentLeaders.find((p) => p.id === volunteer.parentLeaderId);
      if (parent?.assignedAcId) {
        if (!acIdToUse) acIdToUse = parent.assignedAcId;
        const acObj = acs.find((a: any) => a.id === parent.assignedAcId);
        if (acObj) pcIdToUse = acObj.pcId || acObj.pc_id || '';
      }
    }

    if (!pcIdToUse && pcs.length > 0) {
      pcIdToUse = pcs[0].id;
    }

    setFormPcId(pcIdToUse || '');
    setFormAcId(acIdToUse || '');
    setFormWardId('');
    setFormBoothIds(volunteer.assignedBoothIds || []);
    setBoothSearch('');
  }, [isOpen, volunteer?.id]);

  // Fetch booths when territory changes
  useEffect(() => {
    if (!isOpen || !volunteer) return;
    dispatch(
      fetchVolunteerBooths({
        pcId: formPcId || undefined,
        acId: formAcId || undefined,
      })
    );
  }, [isOpen, volunteer?.id, formPcId, formAcId, dispatch]);

  const filteredAcs = useMemo(() => {
    if (!formPcId) return acs;
    return acs.filter((a: any) => (a.pcId || a.pc_id) === formPcId);
  }, [acs, formPcId]);

  const filteredWards = useMemo(() => {
    if (!wards || wards.length === 0) return [];
    if (!formAcId) return wards;
    return wards.filter((w: any) => (w.acId || w.ac_id) === formAcId);
  }, [wards, formAcId]);

  const acMap = useMemo(() => new Map((acs || []).map((a: any) => [a.id, a.name])), [acs]);
  const wardMap = useMemo(() => new Map((wards || []).map((w: any) => [w.id, w.name])), [wards]);

  const parentLeader = useMemo(() => {
    if (!volunteer?.parentLeaderId) return null;
    return potentialParentLeaders.find((l) => l.id === volunteer.parentLeaderId) || null;
  }, [volunteer?.parentLeaderId, potentialParentLeaders]);

  const candidateBooths = useMemo(() => {
    if (!volunteer) return [];
    let list = availableBooths;

    // Scope strictly to parent leader's assigned booths when reporting to a parent leader
    if (volunteer.parentLeaderId && parentLeader) {
      const parentBoothIds = Array.isArray(parentLeader.assignedBoothIds)
        ? parentLeader.assignedBoothIds
        : [];
      list = list.filter((b: any) => parentBoothIds.includes(b.id));
    }

    if (formAcId) {
      list = list.filter((b: any) => (b.acId || b.ac_id) === formAcId);
    } else if (formPcId) {
      const pcAcIds = acs
        .filter((a: any) => (a.pcId || a.pc_id) === formPcId)
        .map((a: any) => a.id);
      list = list.filter((b: any) => pcAcIds.includes(b.acId || b.ac_id));
    }

    if (formWardId) {
      list = list.filter((b: any) => (b.wardId || b.ward_id) === formWardId);
    }

    return list;
  }, [volunteer, parentLeader, availableBooths, formAcId, formPcId, formWardId, acs]);

  const searchedBooths = useMemo(() => {
    if (!boothSearch.trim()) return candidateBooths;
    const q = boothSearch.trim().toLowerCase();
    return candidateBooths.filter((booth: any) => {
      const bNum = String(booth.boothNumber ?? booth.booth_number ?? '').toLowerCase();
      const bName = String(booth.name || '').toLowerCase();
      const bBuilding = String(booth.locationBuilding || booth.location_building || '').toLowerCase();
      const bAcId = booth.acId || booth.ac_id;
      const bWardId = booth.wardId || booth.ward_id;
      const acName = String(booth.acName || acMap.get(bAcId) || '').toLowerCase();
      const wardName = String(booth.wardName || wardMap.get(bWardId) || '').toLowerCase();

      return (
        bNum.includes(q) ||
        bName.includes(q) ||
        bBuilding.includes(q) ||
        acName.includes(q) ||
        wardName.includes(q) ||
        `booth ${bNum}`.includes(q)
      );
    });
  }, [candidateBooths, boothSearch, acMap, wardMap]);

  const handleToggleBooth = (boothId: string) => {
    setFormBoothIds((prev) =>
      prev.includes(boothId) ? prev.filter((id) => id !== boothId) : [...prev, boothId]
    );
  };

  const allFilteredSelected =
    searchedBooths.length > 0 && searchedBooths.every((b: any) => formBoothIds.includes(b.id));

  const handleToggleAll = () => {
    if (allFilteredSelected) {
      const unselectIds = searchedBooths.map((b: any) => b.id);
      setFormBoothIds((prev) => prev.filter((id) => !unselectIds.includes(id)));
    } else {
      const selectIds = searchedBooths.map((b: any) => b.id);
      setFormBoothIds((prev) => Array.from(new Set([...prev, ...selectIds])));
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!volunteer) return;
    await onSubmit(volunteer.id, formAcId || null, formBoothIds);
  };

  if (!volunteer) return null;

  return (
    <Modal
      maxWidth="3xl"
      isOpen={isOpen}
      onClose={onClose}
      onSubmit={handleFormSubmit}
      isLoading={isLoading}
      title={`Assign booths — ${volunteer.name}`}
      subtitle="Assign polling booth jurisdiction and territorial responsibilities."
      submitText="Save booth assignment"
      cancelText="Cancel"
      footerMessage={
        <span className="text-[13px] text-slate-600 dark:text-slate-300 font-medium">
          <strong className="text-[#4338CA] dark:text-indigo-400">
            {formBoothIds.length === 1 ? '1 booth' : `${formBoothIds.length} booths`}
          </strong>{' '}
          selected
        </span>
      }
    >
      <div className="space-y-4">
        {/* Territory Selectors (PC only if >1, AC, Ward) */}
        {(pcs.length > 1 || acs.length > 1 || filteredWards.length > 0) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pcs.length > 1 && (
              <FormInput
                label="Parliamentary constituency"
                required
                type="select"
                searchable={true}
                clearable={false}
                placeholder="Select constituency"
                value={formPcId}
                options={pcs.map((p: any) => ({
                  value: p.id,
                  label: `${p.name} ${p.pcNumber ? `(#${p.pcNumber})` : ''}`,
                }))}
                onChange={(e) => {
                  setFormPcId(e.target.value);
                  setFormAcId('');
                  setFormWardId('');
                  setFormBoothIds([]);
                }}
              />
            )}

            {acs.length > 1 && (
              <FormInput
                label="Assembly area"
                type="select"
                searchable={true}
                clearable={true}
                disabled={!formPcId && pcs.length > 1}
                placeholder="All assembly areas"
                value={formAcId}
                options={filteredAcs.map((a: any) => ({
                  value: a.id,
                  label: `${a.name} ${a.acNumber ? `(#${a.acNumber})` : ''}`,
                }))}
                onChange={(e) => {
                  setFormAcId(e.target.value || '');
                  setFormWardId('');
                  setFormBoothIds([]);
                }}
                onClear={() => {
                  setFormAcId('');
                  setFormWardId('');
                  setFormBoothIds([]);
                }}
              />
            )}

            {filteredWards.length > 0 && (
              <FormInput
                label="Ward"
                type="select"
                searchable={true}
                clearable={true}
                placeholder="All wards"
                value={formWardId}
                options={filteredWards.map((w: any) => ({
                  value: w.id,
                  label: w.wardNumber ? `Ward #${w.wardNumber} - ${w.name}` : w.name,
                }))}
                onChange={(e) => setFormWardId(e.target.value || '')}
                onClear={() => setFormWardId('')}
              />
            )}
          </div>
        )}

        {/* Polling Booths Header Row */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-semibold text-[#0F172A] dark:text-white">
            Polling booths{' '}
            <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              ({candidateBooths.length} available)
            </span>
          </span>
          {searchedBooths.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="min-h-[32px] px-2.5 rounded-lg text-[13px] font-semibold text-[#4338CA] dark:text-indigo-400 hover:bg-[#EEF2FF] dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {allFilteredSelected
                ? 'Clear selection'
                : boothSearch.trim() || formWardId
                  ? `Select these ${searchedBooths.length}`
                  : 'Select all'}
            </button>
          )}
        </div>

        {/* Booth Search Bar */}
        <FormInput
          type="text"
          placeholder="Search by booth number, station, building or ward"
          value={boothSearch}
          onChange={(e) => setBoothSearch(e.target.value)}
          icon={<Search size={15} className="text-slate-400" />}
          clearable={true}
          onClear={() => setBoothSearch('')}
        />

        {/* Scrollable Booths Grid */}
        <div className="min-h-[240px] max-h-[360px] overflow-y-auto pr-1 space-y-2">
          {boothsLoading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 space-y-2">
              <div className="w-5 h-5 border-2 border-[#4338CA] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-medium">Loading polling booths...</span>
            </div>
          ) : candidateBooths.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 space-y-1">
              <Building size={26} className="text-slate-300 dark:text-slate-600 mb-1" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                No booths available
              </p>
              <p className="text-xs max-w-xs text-slate-500">
                {volunteer.parentLeaderId && parentLeader && (!parentLeader.assignedBoothIds || parentLeader.assignedBoothIds.length === 0)
                  ? `${parentLeader.name} has no booths assigned yet.`
                  : !formPcId
                    ? 'Select a constituency above to see its polling booths.'
                    : 'No polling booths found for this selection.'}
              </p>
            </div>
          ) : searchedBooths.length === 0 ? (
            <div className="py-10 text-center text-slate-500 dark:text-slate-400 text-xs space-y-1">
              <p>No booths match "{boothSearch}". Try a booth number or station name.</p>
              <button
                type="button"
                onClick={() => setBoothSearch('')}
                className="text-[12px] font-semibold text-[#4338CA] dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {searchedBooths.map((booth: any) => {
                const isChecked = formBoothIds.includes(booth.id);
                const boothNo = booth.boothNumber ?? booth.booth_number ?? '';
                const stationName =
                  booth.name || booth.locationBuilding || booth.location_building || 'Polling Station';
                const bAcId = booth.acId || booth.ac_id;
                const acLabel = booth.acName || acMap.get(bAcId);
                const bWardId = booth.wardId || booth.ward_id;
                const wardLabel =
                  booth.wardName ||
                  wardMap.get(bWardId) ||
                  (booth.wardNumber || booth.ward_number
                    ? `Ward ${booth.wardNumber || booth.ward_number}`
                    : null);
                const totalVoters = booth.totalVoters ?? booth.total_voters ?? booth.voterCount;

                return (
                  <div
                    key={booth.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleToggleBooth(booth.id)}
                    onKeyDown={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        handleToggleBooth(booth.id);
                      }
                    }}
                    className={`group relative flex items-start gap-3 p-3.5 rounded-[14px] border cursor-pointer select-none transition-all ${isChecked
                      ? 'border-[#4338CA] bg-gradient-to-r from-indigo-50/80 to-white dark:from-indigo-950/40 dark:to-slate-800/90 dark:border-indigo-500 shadow-xs ring-1 ring-indigo-500/20'
                      : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-800/70 hover:border-indigo-300 dark:hover:border-slate-600 hover:bg-slate-50/50 dark:hover:bg-slate-800/90'
                      }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-all ${isChecked
                        ? 'bg-[#4338CA] text-white border border-[#4338CA] shadow-2xs'
                        : 'border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 group-hover:border-indigo-400'
                        }`}
                    >
                      {isChecked && <Check size={12} strokeWidth={3} className="text-white" />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[14px] font-bold ${isChecked
                            ? 'text-[#4338CA] dark:text-indigo-300'
                            : 'text-[#0F172A] dark:text-white'
                            }`}
                        >
                          Booth {boothNo}
                        </span>
                        {acLabel && (
                          <span className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/50">
                            {acLabel}
                          </span>
                        )}
                      </div>

                      <p className="text-[12.5px] text-slate-600 dark:text-slate-400 truncate mt-1">
                        {stationName}
                      </p>

                      <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                        {wardLabel && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-purple-50 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300 border border-purple-200/70 dark:border-purple-800/40">
                            <MapPin size={11} className="shrink-0 text-purple-600 dark:text-purple-400" />
                            <span className="truncate max-w-[140px]">{wardLabel}</span>
                          </span>
                        )}
                        {totalVoters !== null && totalVoters !== undefined && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/40 tabular-nums">
                            <Users size={11} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{Number(totalVoters).toLocaleString()} voters</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default VolunteerBoothModal;
