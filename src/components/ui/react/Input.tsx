import React from 'react';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  leadingIcon?: React.ReactNode;
  trailingAction?: React.ReactNode;
  invalid?: boolean;
  wrapClassName?: string;
}

/** Text, search, email, and password input wrapper using `.kix-input-wrap`. */
export function Input({
  leadingIcon,
  trailingAction,
  invalid = false,
  wrapClassName = '',
  className = '',
  ...rest
}: InputProps) {
  const wrapClasses = [
    'kix-input-wrap',
    invalid ? 'is-invalid' : '',
    wrapClassName,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <label className={wrapClasses}>
      {leadingIcon && <span className="kix-input-icon">{leadingIcon}</span>}
      <input className={`kix-input ${className}`.trim()} {...rest} />
      {trailingAction}
    </label>
  );
}
