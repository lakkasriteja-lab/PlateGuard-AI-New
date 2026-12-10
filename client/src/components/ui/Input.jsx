import React, { forwardRef, useId } from 'react';

export const Input = forwardRef(
  (
    {
      label,
      id,
      name,
      type = 'text',
      placeholder = '',
      value,
      defaultValue,
      onChange,
      onBlur,
      onFocus,
      error,
      helperText,
      disabled = false,
      required = false,
      icon: Icon,
      trailingIcon: TrailingIcon,
      onTrailingIconClick,
      className = '',
      containerClassName = '',
      ...props
    },
    ref
  ) => {
    const autoId = useId();
    const inputId = id || name || autoId;

    return (
      <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
        {label && (
          <label htmlFor={inputId} className="text-xs font-medium text-[#334155] flex items-center gap-1">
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

          <input
            ref={ref}
            id={inputId}
            name={name}
            type={type}
            placeholder={placeholder}
            value={value}
            defaultValue={defaultValue}
            onChange={onChange}
            onBlur={onBlur}
            onFocus={onFocus}
            disabled={disabled}
            required={required}
            className={`w-full bg-white border rounded-md text-sm text-[#0F172A] placeholder-[#94A3B8] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] disabled:bg-[#F8FAFC] disabled:text-[#64748B] disabled:cursor-not-allowed ${
              Icon ? 'pl-9' : 'pl-3'
            } ${TrailingIcon ? 'pr-9' : 'pr-3'} py-2 ${
              error ? 'border-[#B91C1C] focus:ring-[#B91C1C]/20 focus:border-[#B91C1C]' : 'border-[#CBD5E1] hover:border-[#94A3B8]'
            } ${className}`}
            {...props}
          />

          {TrailingIcon && (
            <button
              type="button"
              onClick={onTrailingIconClick}
              tabIndex={onTrailingIconClick ? 0 : -1}
              className={`absolute right-3 flex items-center text-[#64748B] ${
                onTrailingIconClick ? 'hover:text-[#0F172A] cursor-pointer' : 'pointer-events-none'
              }`}
            >
              <TrailingIcon className="w-4 h-4" />
            </button>
          )}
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

Input.displayName = 'Input';
export default Input;
