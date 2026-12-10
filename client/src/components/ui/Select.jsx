import React, { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';

export const Select = forwardRef(
  (
    {
      label,
      id,
      name,
      value,
      defaultValue,
      onChange,
      options = [],
      placeholder,
      error,
      helperText,
      disabled = false,
      required = false,
      icon: Icon,
      className = '',
      containerClassName = '',
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const selectId = id || name || autoId;

    return (
      <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
        {label && (
          <label htmlFor={selectId} className="text-xs font-medium text-[#334155] flex items-center gap-1">
            {label}
            {required && <span className="text-[#B91C1C]">*</span>}
          </label>
        )}

        <div className="relative flex items-center">
          {Icon && (
            <div className="absolute left-3 flex items-center pointer-events-none text-[#64748B]">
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
            className={`w-full bg-white border rounded-md text-sm text-[#0F172A] appearance-none cursor-pointer transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] disabled:bg-[#F8FAFC] disabled:text-[#64748B] disabled:cursor-not-allowed ${
              Icon ? 'pl-9' : 'pl-3'
            } pr-9 py-2 ${
              error ? 'border-[#B91C1C] focus:ring-[#B91C1C]/20 focus:border-[#B91C1C]' : 'border-[#CBD5E1] hover:border-[#94A3B8]'
            } ${className}`}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => {
              const isObj = typeof opt === 'object' && opt !== null;
              const optVal = isObj ? opt.value : opt;
              const optLabel = isObj ? opt.label : opt;
              return (
                <option key={String(optVal)} value={optVal}>
                  {optLabel}
                </option>
              );
            })}
          </select>

          <div className="absolute right-3 flex items-center pointer-events-none text-[#64748B]">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>

        {error ? (
          <span className="text-xs text-[#B91C1C] font-medium">{error}</span>
        ) : helperText ? (
          <span className="text-xs text-[#64748B]">{helperText}</span>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
export default Select;
