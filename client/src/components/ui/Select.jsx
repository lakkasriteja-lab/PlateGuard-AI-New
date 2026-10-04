import React, { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Reusable Accessible Select Component for PlateGuard AI
 * Supports options arrays, leading icons, error validation, and custom chevron indicators.
 */
export const Select = forwardRef(({
  label,
  id,
  name,
  value,
  defaultValue,
  onChange,
  options = [],
  placeholder = 'Select an option',
  error,
  helperText,
  disabled = false,
  required = false,
  icon: Icon,
  className = '',
  containerClassName = '',
  ...props
}, ref) => {
  const selectId = id || name || `pg-select-${Math.random().toString(36).substring(2, 9)}`;

  return (
    <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-semibold text-[#94A3B8] flex items-center gap-1"
        >
          {label}
          {required && <span className="text-rose-400">*</span>}
        </label>
      )}

      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3.5 flex items-center pointer-events-none text-[#94A3B8]">
            <Icon className="w-4 h-4" />
          </div>
        )}

        <select
          ref={ref}
          id={selectId}
          name={name}
          value={value}
          defaultValue={defaultValue}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={`w-full bg-[#07152B]/90 border rounded-xl text-sm text-[#F8FAFC] appearance-none cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#20D9FF] focus:border-[#20D9FF] disabled:opacity-50 disabled:cursor-not-allowed ${
            Icon ? 'pl-10' : 'pl-3.5'
          } pr-10 py-2.5 ${
            error
              ? 'border-rose-500/70 focus:ring-rose-500 focus:border-rose-500'
              : 'border-white/10 hover:border-white/20'
          } ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled className="bg-[#0D1D36] text-[#64748B]">
              {placeholder}
            </option>
          )}
          {options.map((opt) => {
            const isObj = typeof opt === 'object' && opt !== null;
            const optVal = isObj ? opt.value : opt;
            const optLabel = isObj ? opt.label : opt;
            return (
              <option
                key={String(optVal)}
                value={optVal}
                className="bg-[#0D1D36] text-[#F8FAFC] py-1"
              >
                {optLabel}
              </option>
            );
          })}
        </select>

        <div className="absolute right-3.5 flex items-center pointer-events-none text-[#94A3B8]">
          <ChevronDown className="w-4 h-4" />
        </div>
      </div>

      {error ? (
        <span className="text-[11px] text-rose-400 font-medium">{error}</span>
      ) : helperText ? (
        <span className="text-[11px] text-[#64748B]">{helperText}</span>
      ) : null}
    </div>
  );
});

Select.displayName = 'Select';

export default Select;
