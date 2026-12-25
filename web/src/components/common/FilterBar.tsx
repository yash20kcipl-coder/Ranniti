export type { Option };
import { FormInput } from './FormInput';
import { createPortal } from 'react-dom';
import type { Option } from './FormInput';
import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Filter, X, RotateCcw, Check, ChevronDown,
  ChevronUp, Sparkles
} from 'lucide-react';

export interface FilterPreset {
  label: string;
  icon?: React.ReactNode;
  apply: () => void;
  applyDraft?: (currentDraft: Record<string, any>) => Record<string, any>;
  isActiveDraft?: (currentDraft: Record<string, any>) => boolean;
  active?: boolean;
}

export interface FilterField {
  key: string;
  label: string;
  type?: 'select' | 'text' | 'date' | 'daterange' | 'pills' | 'notice';
  category?: string;
  categoryIcon?: React.ReactNode;
  gridSpan?: 1 | 2; // 1 = half width (1 col in 2-col grid), 2 = full width (2 cols)
  value: any;
  onChange: (value: any) => void;
  options?: Option[] | ((currentValues: Record<string, any>) => Option[]);
  placeholder?: string | ((currentValues: Record<string, any>) => string | undefined);
  isPrimary?: boolean; // If true, displayed inline on wider screens
  disabled?: boolean | ((currentValues: Record<string, any>) => boolean);
  helperText?: string | ((currentValues: Record<string, any>) => string | undefined);
  hidden?: boolean | ((currentValues: Record<string, any>) => boolean);
  defaultValue?: any;
  excludeFromCount?: boolean;
  onDraftChange?: (
    value: any,
    setDraftValues: React.Dispatch<React.SetStateAction<Record<string, any>>>
  ) => void;
  onDraftRevert?: () => void;
  onOptionSearch?: (query: string, currentValues: Record<string, any>) => Promise<Option[]>;
}

export interface FilterBarProps {
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchDebounceMs?: number;
  filters?: FilterField[];
  presets?: FilterPreset[];
  onReset?: () => void;
  onApply?: (appliedValues: Record<string, any>) => void;
  extraActions?: React.ReactNode;
  embedded?: boolean;
  className?: string;
  controlClassName?: string;
  showDrawerButton?: boolean;
  showResetButton?: boolean;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  searchPlaceholder = 'Search records...',
  searchValue = '',
  onSearchChange,
  searchDebounceMs = 400,
  filters = [],
  presets = [],
  onReset,
  onApply,
  extraActions,
  embedded = false,
  className = '',
  controlClassName = 'rounded-xl !bg-slate-100/80 !border-slate-200 hover:!bg-slate-100 focus:!bg-white dark:!bg-slate-800/70 dark:!border-slate-700/70 dark:hover:!bg-slate-800',
  showDrawerButton = true,
  showResetButton = true,
}) => {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [draftValues, setDraftValues] = useState<Record<string, any>>({});
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [localSearch, setLocalSearch] = useState(searchValue);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync local search when parent updates/resets searchValue externally
  useEffect(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setLocalSearch(searchValue);
  }, [searchValue]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  const handleSearchInputChange = (nextVal: string) => {
    setLocalSearch(nextVal);
    if (!onSearchChange) return;
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null;
      onSearchChange(nextVal);
    }, searchDebounceMs);
  };

  const handleSearchClear = () => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    setLocalSearch('');
    onSearchChange?.('');
  };

  // Sync draft values when drawer opens or when external filters change while drawer is closed
  useEffect(() => {
    if (isDrawerOpen) {
      const initial: Record<string, any> = {};
      filters.forEach((f) => {
        initial[f.key] = f.value ?? '';
      });
      setDraftValues(initial);
    }
  }, [isDrawerOpen]);

  const isFieldActive = (field: FilterField, val: any) => {
    if (field.excludeFromCount) return false;
    if (field.defaultValue !== undefined) {
      return val !== field.defaultValue && val !== '' && val !== null && val !== undefined;
    }
    if (val && typeof val === 'object' && ('startDate' in val || 'endDate' in val)) {
      return Boolean(val.startDate || val.endDate);
    }
    return val !== '' && val !== null && val !== undefined;
  };

  // Calculate committed active filter count (excluding empty values and scope defaults)
  const activeFiltersCount = filters.filter((f) => isFieldActive(f, f.value)).length;

  // Calculate draft active filter count inside drawer
  const draftActiveCount = filters.filter((f) => {
    const val = draftValues[f.key] !== undefined ? draftValues[f.key] : f.value;
    return isFieldActive(f, val);
  }).length;

  // Primary filters shown inline
  const hasExplicitPrimary = filters.some((f) => f.isPrimary);
  const totalFiltersCount = filters.length;
  const inlineFilters: FilterField[] = totalFiltersCount <= 4
    ? filters
    : hasExplicitPrimary
      ? filters.filter((f) => f.isPrimary).slice(0, 2)
      : [];

  // Group filters by category
  const categoriesMap = new Map<string, { icon?: React.ReactNode; fields: FilterField[] }>();

  filters.forEach((field) => {
    const catName = field.category || 'General Filters';
    if (!categoriesMap.has(catName)) {
      categoriesMap.set(catName, { icon: field.categoryIcon, fields: [] });
    }
    categoriesMap.get(catName)!.fields.push(field);
  });

  const categories = Array.from(categoriesMap.entries()).map(([name, data]) => ({
    name,
    icon: data.icon,
    fields: data.fields,
    activeCount: data.fields.filter((f) => isFieldActive(f, f.value)).length,
    draftActiveCount: data.fields.filter((f) => {
      const val = draftValues[f.key] !== undefined ? draftValues[f.key] : f.value;
      return isFieldActive(f, val);
    }).length,
  }));

  const toggleCategory = (catName: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [catName]: !prev[catName],
    }));
  };

  // Prevent scroll when drawer is open
  useEffect(() => {
    if (!isDrawerOpen) return;
    const origOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = origOverflow;
    };
  }, [isDrawerOpen]);

  const handleDraftChange = (key: string, value: any) => {
    setDraftValues((prev) => ({
      ...prev,
      [key]: value,
    }));

    const targetField = filters.find((f) => f.key === key);
    if (targetField?.onDraftChange) {
      targetField.onDraftChange(value, setDraftValues);
    }
  };

  const resolveFieldPlaceholder = (field: FilterField, currentValues: Record<string, any>): string | undefined => {
    if (typeof field.placeholder === 'function') {
      return field.placeholder(currentValues);
    }
    return field.placeholder;
  };

  const resolveFieldOptions = (field: FilterField, currentValues: Record<string, any>): Option[] => {
    if (typeof field.options === 'function') {
      return field.options(currentValues);
    }
    return field.options || [];
  };

  const resolveFieldDisabled = (field: FilterField, currentValues: Record<string, any>): boolean => {
    if (typeof field.disabled === 'function') {
      return field.disabled(currentValues);
    }
    return field.disabled ?? false;
  };

  const resolveFieldHelperText = (field: FilterField, currentValues: Record<string, any>): string | undefined => {
    if (typeof field.helperText === 'function') {
      return field.helperText(currentValues);
    }
    return field.helperText;
  };

  const resolveFieldHidden = (field: FilterField, currentValues: Record<string, any>): boolean => {
    if (typeof field.hidden === 'function') {
      return field.hidden(currentValues);
    }
    return field.hidden ?? false;
  };

  const handleApply = () => {
    // Commit all modified draft values to the parent via field.onChange
    filters.forEach((f) => {
      const draftVal = draftValues[f.key];
      if (draftVal !== undefined && draftVal !== f.value) {
        f.onChange(draftVal);
      }
    });

    if (onApply) {
      onApply(draftValues);
    }

    setIsDrawerOpen(false);
  };

  const handleResetDraft = () => {
    const resetDraft: Record<string, any> = {};
    filters.forEach((f) => {
      resetDraft[f.key] = f.type === 'daterange' ? { startDate: '', endDate: '' } : '';
    });
    setDraftValues(resetDraft);
    if (onReset) {
      onReset();
    } else {
      filters.forEach((f) => f.onChange(f.type === 'daterange' ? { startDate: '', endDate: '' } : ''));
    }
    filters.forEach((f) => {
      if (f.onDraftRevert) {
        f.onDraftRevert();
      }
    });
    setIsDrawerOpen(false);
  };

  const handleCloseDrawer = () => {
    setIsDrawerOpen(false);
    // Revert draft values to current parent values
    const reverted: Record<string, any> = {};
    filters.forEach((f) => {
      reverted[f.key] = f.value ?? '';
    });
    setDraftValues(reverted);
    filters.forEach((f) => {
      if (f.onDraftRevert) {
        f.onDraftRevert();
      }
    });
  };

  const handlePresetClickInDrawer = (preset: FilterPreset) => {
    if (preset.applyDraft) {
      setDraftValues(preset.applyDraft);
    } else {
      preset.apply();
    }
  };

  const isPresetActiveInDrawer = (preset: FilterPreset): boolean => {
    if (preset.isActiveDraft) {
      return preset.isActiveDraft(draftValues);
    }
    return !!preset.active;
  };

  // Render Pill Segmented Option Group
  const renderPillControl = (field: FilterField, isDraftMode: boolean = false) => {
    const activeValues = isDraftMode ? draftValues : filters.reduce((acc, f) => ({ ...acc, [f.key]: f.value }), {});
    const options = resolveFieldOptions(field, activeValues);
    const currentValue = isDraftMode
      ? (draftValues[field.key] !== undefined ? draftValues[field.key] : field.value)
      : field.value;

    return (
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 tracking-wide">
          {field.label}
        </label>
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-950/60 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
          {options.map((opt) => {
            const isSelected = String(currentValue ?? '') === String(opt.value);
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => {
                  if (isDraftMode) {
                    handleDraftChange(field.key, opt.value);
                  } else {
                    field.onChange(opt.value);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all text-center whitespace-nowrap cursor-pointer ${isSelected
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white dark:hover:bg-slate-800/60'
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Render Side Filter Drawer Portal
  const renderDrawer = () => {
    if (!isDrawerOpen) return null;

    return createPortal(
      <div className="fixed inset-0 z-[9999] flex justify-end">
        {/* Backdrop Overlay */}
        <div
          className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm transition-opacity animate-fadeIn"
          onClick={handleCloseDrawer}
        />

        {/* Drawer Panel */}
        <div className="relative w-full max-w-xl h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col z-10 animate-slideLeft">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/20 shadow-xs">
                <Filter className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-slab text-lg font-bold text-slate-800 dark:text-white">Filter &amp; Refine</h3>
                  {draftActiveCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 font-slab text-xs font-bold">
                      {draftActiveCount} active
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Categorized parameters to pinpoint voter records</p>
              </div>
            </div>

            <button
              onClick={handleCloseDrawer}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Close Drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50 dark:bg-slate-900">
            {/* Quick Presets Section */}
            {presets.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-800/30 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300 uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                  <span>Quick Filter Shortcuts</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {presets.map((preset, idx) => {
                    const isSelected = isPresetActiveInDrawer(preset);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handlePresetClickInDrawer(preset)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-slab text-xs font-bold border transition-all cursor-pointer ${isSelected
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/30'
                          : 'bg-white dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-indigo-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700 hover:text-indigo-700 dark:hover:text-white'
                          }`}
                      >
                        {preset.icon}
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Categorized Filter Accordions */}
            {categories.map((category) => {
              const isCollapsed = !!collapsedCategories[category.name];

              return (
                <div
                  key={category.name}
                  className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 transition-all shadow-sm ${isCollapsed ? 'overflow-hidden' : 'overflow-hidden'
                    }`}
                >
                  {/* Category Header Bar */}
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.name)}
                    className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/40 dark:hover:bg-slate-800/70 transition-colors text-left select-none cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {category.icon && <span className="text-indigo-600 dark:text-indigo-400">{category.icon}</span>}
                      <span className="font-slab text-sm font-bold text-slate-800 dark:text-slate-200">{category.name}</span>
                      {category.draftActiveCount > 0 && (
                        <span className="ml-1 px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-500/30 font-slab text-[11px] font-bold">
                          {category.draftActiveCount}
                        </span>
                      )}
                    </div>
                    <div className="text-slate-400 hover:text-slate-700 dark:hover:text-white">
                      {isCollapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    </div>
                  </button>

                  {/* Category Content Grid */}
                  {!isCollapsed && (
                    <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 dark:border-slate-800/60">
                      {category.fields.map((field) => {
                        const isHidden = resolveFieldHidden(field, draftValues);
                        if (isHidden) return null;

                        const isFullWidth = field.gridSpan === 2 || field.type === 'pills' || field.type === 'notice';
                        const fieldValue = draftValues[field.key] !== undefined ? draftValues[field.key] : field.value;

                        return (
                          <div
                            key={field.key}
                            className={isFullWidth ? 'sm:col-span-2' : 'sm:col-span-1'}
                          >
                            {field.type === 'notice' ? (
                              <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-300 text-xs flex items-center gap-2.5">
                                <Sparkles className="w-4 h-4 text-indigo-500 dark:text-indigo-400 shrink-0" />
                                <span className="leading-relaxed">{field.label}</span>
                              </div>
                            ) : field.type === 'pills' ? (
                              renderPillControl(field, true)
                            ) : (
                              <FormInput
                                name={field.key}
                                label={field.label}
                                type={(field.type as any) || 'select'}
                                value={fieldValue}
                                onChange={(e) => handleDraftChange(field.key, (e.target as any)?.value ?? e)}
                                options={resolveFieldOptions(field, draftValues)}
                                placeholder={resolveFieldPlaceholder(field, draftValues) || `Select ${field.label}`}
                                disabled={resolveFieldDisabled(field, draftValues)}
                                helperText={resolveFieldHelperText(field, draftValues)}
                                onOptionSearch={field.onOptionSearch ? (q) => field.onOptionSearch!(q, draftValues) : undefined}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Footer Actions */}
          <div className="p-5 border-t border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900/90 backdrop-blur-md flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleResetDraft}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-slab text-xs font-bold border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>

            <button
              type="button"
              onClick={handleApply}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-slab text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                Apply Filters {draftActiveCount > 0 ? `(${draftActiveCount})` : ''}
              </span>
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  const hasSearch = Boolean(searchValue && searchValue.trim());
  const totalActiveFilterCount = activeFiltersCount + (hasSearch ? 1 : 0);

  return (
    <div
      className={
        embedded
          ? `p-5 bg-white dark:bg-slate-900 ${className}`
          : `p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/60 shadow-2xs ${className}`
      }
    >
      {/* Unified Controls Toolbar Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
        {/* Left Side: Search Field (spans natural flexible space) */}
        {onSearchChange && (
          <div className="flex-1 min-w-[240px]">
            <FormInput
              size="md"
              type="text"
              clearable={true}
              value={localSearch}
              name="filter_search"
              inputClassName={controlClassName}
              placeholder={searchPlaceholder}
              onClear={handleSearchClear}
              onChange={(e) => handleSearchInputChange((e.target as any)?.value ?? e)}
              icon={<Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />}
            />
          </div>
        )}

        {/* Right Side: Filters Group (Inline Filters + Drawer Toggle + Reset + Extra Actions) */}
        <div className="flex flex-wrap items-center justify-start sm:justify-end gap-2 shrink-0">
          {inlineFilters.map((field) => {
            const activeFilterValues = filters.reduce((acc, f) => ({ ...acc, [f.key]: f.value }), {});
            return (
              <div
                key={field.key}
                className={`w-full sm:w-auto sm:min-w-[180px] md:min-w-[200px] ${field.type === 'daterange' ? 'max-w-[280px]' : 'max-w-[260px]'
                  }`}
              >
                <FormInput
                  size="md"
                  name={field.key}
                  value={field.value}
                  inputClassName={controlClassName}
                  options={resolveFieldOptions(field, activeFilterValues)}
                  disabled={resolveFieldDisabled(field, activeFilterValues)}
                  onChange={(e) => field.onChange((e.target as any)?.value ?? e)}
                  placeholder={resolveFieldPlaceholder(field, activeFilterValues) || `Select ${field.label}`}
                  type={field.type === 'pills' || field.type === 'notice' ? 'select' : (field.type || 'select')}
                  onOptionSearch={field.onOptionSearch ? (q) => field.onOptionSearch!(q, activeFilterValues) : undefined}
                />
              </div>
            );
          })}

          {/* Side Drawer / Popup Toggle Button (always shown when > 4 filters or presets exist) */}
          {showDrawerButton && (totalFiltersCount > 4 || presets.length > 0 || hasExplicitPrimary) && (
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3 h-9 ${controlClassName} text-xs font-semibold font-slab border transition-all whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] ${totalActiveFilterCount > 0
                ? 'bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-100/70 dark:hover:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400 border-indigo-200/70 dark:border-indigo-800/60 shadow-[0_1px_2px_rgba(0,0,0,0.02)]'
                : 'bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/60 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/60 shadow-[0_1px_2px_rgba(0,0,0,0.02)]'
                }`}
            >
          <Filter className={`w-3.5 h-3.5 shrink-0 ${totalActiveFilterCount > 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
          <span>Filters</span>
          {totalActiveFilterCount > 0 && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold font-mono">
              {totalActiveFilterCount}
            </span>
          )}
        </button>
          )}

        {/* Quick Reset All button when active filters exist */}
        {showResetButton && totalActiveFilterCount > 0 && onReset && (
          <button
            type="button"
            onClick={onReset}
            className={`inline-flex items-center gap-1.5 px-2.5 h-9 ${controlClassName} text-xs font-semibold font-slab border border-slate-200/70 dark:border-slate-700/60 bg-white dark:bg-slate-800/80 hover:bg-rose-50/80 dark:hover:bg-rose-950/30 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800 shadow-[0_1px_2px_rgba(0,0,0,0.02)] transition-all shrink-0 cursor-pointer`}
            title="Reset all filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}

        {extraActions}
      </div>
    </div>

      { renderDrawer() }
    </div >
  );
};

export default FilterBar;
