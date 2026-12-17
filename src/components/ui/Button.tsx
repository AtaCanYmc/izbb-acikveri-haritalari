import {forwardRef, type ButtonHTMLAttributes, type ReactNode} from 'react';
import {buttonClassName, type ButtonSize, type ButtonVariant} from './buttonStyles.ts';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: ButtonSize;
    leadingIcon?: ReactNode;
    trailingIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
    variant = 'secondary',
    size = 'md',
    leadingIcon,
    trailingIcon,
    className,
    children,
    type = 'button',
    ...rest
}, ref) => (
    <button ref={ref} type={type} className={buttonClassName(variant, size, className)} {...rest}>
        {leadingIcon}
        {children}
        {trailingIcon}
    </button>
));

Button.displayName = 'Button';
