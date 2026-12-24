/**
 * @fileoverview A way out of a full-screen preview: an "End test" button over the
 * connection overlay and the Borg assimilation, which cover the panel's own
 * buttons (and, in the Borg style, swap the LCARS font for the Borg one). Esc
 * does the same.
 *
 * Plain DOM, mounted inside <home-assistant> like the screen effect portal (z-index
 * 9100), one step above it. Its font is the system's, which the Borg font swap
 * (it overrides the --lcars-font variables) does not reach.
 *
 * @module utils/test-escape
 */
import { mountDialogNearHomeAssistant } from './lcards-shared-helpers.js';

/**
 * Show the button until the returned function is called.
 * @param {Object} o
 * @param {() => void} o.onEnd - ends the test (the button, Esc)
 * @param {string} [o.label='End test']
 * @param {Element} [o.startEl] - where to look for <home-assistant> from
 * @returns {() => void} removes the button
 */
export function showTestEscape({ onEnd, label = 'End test', startEl }) {
    const host = document.createElement('div');
    host.dataset.lcardsTestEscape = 'true';
    Object.assign(host.style, {
        position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)',
        zIndex: '9200', display: 'flex', alignItems: 'center', gap: '12px',
        padding: '8px 14px 8px 8px', borderRadius: '999px',
        background: 'var(--card-background-color, rgba(20, 20, 20, 0.92))', boxShadow: 'var(--ha-box-shadow-l, 0 4px 16px rgba(0, 0, 0, 0.5))',
        font: '14px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', color: 'var(--primary-text-color, #fff)',
    });
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    Object.assign(button.style, {
        padding: '8px 18px', border: '0', borderRadius: '999px', cursor: 'pointer',
        background: 'var(--primary-color, #03a9f4)', color: 'var(--text-primary-color, #fff)', font: '600 15px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    });
    const hint = document.createElement('span');
    hint.textContent = 'or press Esc';
    hint.style.opacity = '0.75';
    host.append(button, hint);

    let done = false;
    const end = () => { if (!done) onEnd(); };
    const onKey = (/** @type {KeyboardEvent} */ e) => {
        if (e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27) { e.preventDefault(); e.stopPropagation(); end(); }
    };
    // a click must not reach the scene under it (a click there ends the Borg intro only)
    button.addEventListener('click', (e) => { e.stopPropagation(); end(); });
    host.addEventListener('pointerdown', (e) => e.stopPropagation());
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('keydown', onKey, true);
    mountDialogNearHomeAssistant(host, startEl);
    // Focus moves here: the button that started the test is disabled while it runs, and a
    // disabled control that keeps focus gets no key presses, so Esc would go nowhere
    requestAnimationFrame(() => { if (!done) button.focus({ preventScroll: true }); });

    return () => {
        done = true;
        window.removeEventListener('keydown', onKey, true);
        document.removeEventListener('keydown', onKey, true);
        host.remove();
    };
}
