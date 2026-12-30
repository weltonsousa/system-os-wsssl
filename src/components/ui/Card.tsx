import React, { HTMLAttributes, forwardRef } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    noPadding?: boolean;
}

const Card = forwardRef<HTMLDivElement, CardProps>(({
    className = '',
    children,
    noPadding = false,
    ...props
}, ref) => {
    return (
        <div
            ref={ref}
            className={`bg-white border border-slate-200/80 rounded-[var(--radius-card)] shadow-card ${noPadding ? '' : 'p-6'} ${className}`}
            {...props}
        >
            {children}
        </div>
    );
});

Card.displayName = 'Card';

export default Card;
