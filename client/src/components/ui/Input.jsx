import React, { forwardRef } from 'react';

/**
 * Reusable Accessible Input Component for PlateGuard AI
 * Supports leading/trailing icons, error validation, helper text, and electric cyan focus rings.
 */
export const Input = forwardRef(({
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
}, ref) => {
  const inputId = id || name || `pg-input-${Math.random().toString(36).substring(2, 9)}`;

  return (
    <div className={`flex flex-col gap-1.5 w-full text-left ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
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
          className={`w-full bg-[#07152B]/90 border rounded-xl text-sm text-[#F8FAFC] placeholder-[#64748B] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#20D9FF] focus:border-[#20D9FF] disabled:opacity-50 disabled:cursor-not-allowed ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${TrailingIcon ? 'pr-10' : 'pr-3.5'} py-2.5 ${
            error
              ? 'border-rose-500/70 focus:ring-rose-500 focus:border-rose-500'
              : 'border-white/10 hover:border-white/20'
          } ${className}`}
          {...props}
        />

        {TrailingIcon && (
          <button
            type="button"
            onClick={onTrailingIconClick}
            tabIndex={onTrailingIconClick ? 0 : -1}
            className={`absolute right-3.5 flex items-center text-[#94A3B8] transition-colors ${
              onTrailingIconClick ? 'hover:text-[#20D9FF] cursor-pointer' : 'pointer-events-none'
            }`}
          >
            <TrailingIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      {error ? (
        <span className="text-[11px] text-rose-400 font-medium flex items-center gap-1">
          {error}
        </span>
      ) : helperText ? (
        <span className="text-[11px] text-[#64748B]">{helperText}</span>
      ) : null}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;
