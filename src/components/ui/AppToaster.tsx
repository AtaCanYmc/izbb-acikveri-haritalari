import {Toaster} from 'react-hot-toast';

/**
 * react-hot-toast styled with design tokens, so notifications follow the
 * light, dark and high-contrast themes without a re-render.
 */
export const AppToaster = () => (
    <Toaster
        position="bottom-center"
        toastOptions={{
            className: 'app-toast',
            style: {
                background: 'var(--surface)',
                color: 'var(--fg)',
                border: '1px solid var(--line)',
                borderRadius: 'var(--radius-card)',
                boxShadow: 'var(--elev-3)',
                fontFamily: 'var(--font-sans)',
                fontSize: '0.875rem',
                lineHeight: '1.25rem',
                padding: '10px 14px',
                maxWidth: 'min(92vw, 420px)',
            },
            success: {iconTheme: {primary: 'var(--ok)', secondary: 'var(--surface)'}},
            error: {iconTheme: {primary: 'var(--danger)', secondary: 'var(--surface)'}, duration: 5000},
            loading: {iconTheme: {primary: 'var(--accent)', secondary: 'var(--line)'}},
        }}
    />
);
