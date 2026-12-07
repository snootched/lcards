/**
 * @fileoverview MSD Card Picker Manager
 *
 * Manages hui-card-picker component loading and initialization.
 *
 * The card picker is optional - if it fails to load, the MSD Studio
 * will gracefully degrade to manual card configuration.
 */

import { lcardsLog } from '../../../utils/lcards-logging.js';

export class MSDCardPickerManager {
    /**
     * @param {Object} dialogInstance - Reference to parent MSD Studio dialog
     */
    constructor(dialogInstance) {
        this.dialog = dialogInstance;
        this._cardPickerLoadThrottle = null;
        this._isLoaded = false;
    }

    /**
     * Ensure required components are loaded (max 10 attempts over 1 second)
     * @returns {Promise<boolean>}
     */
    async ensureComponentsLoaded() {
        const maxAttempts = 10;
        let attempts = 0;

        // If hui-card-picker is already available, return immediately
        if (customElements.get("hui-card-picker")) {
            this._isLoaded = true;
            return true;
        }

        lcardsLog.debug('[MSDCardPickerManager] 🔄 Attempting to load card picker...');

        while (!customElements.get("hui-card-picker") && attempts < maxAttempts) {
            lcardsLog.debug(`[MSDCardPickerManager] Load attempt ${attempts + 1}/${maxAttempts}`);
            try {
                await this.loadCustomElements();
                if (customElements.get("hui-card-picker")) {
                    this._isLoaded = true;
                    lcardsLog.debug(`[MSDCardPickerManager] ✅ Card picker loaded after ${attempts + 1} attempts`);
                    return true;
                }
            } catch (e) {
                // Silently fail individual attempts
                lcardsLog.trace('[MSDCardPickerManager] Load attempt failed:', e);
            }

            await new Promise((resolve) => setTimeout(resolve, 100));
            attempts++;
        }

        // Card picker didn't load - editor can function without it
        if (!this._isLoaded) {
            lcardsLog.debug('[MSDCardPickerManager] ℹ️ Card picker not available');
            lcardsLog.debug('[MSDCardPickerManager] 💡 To enable: Close this dialog, click dashboard "Add Card" button, then cancel and reopen MSD Studio');
        }

        return false;
    }

    /**
     * Load custom elements - fire ll-create-card event using shadow DOM traversal
     * @private
     */
    async loadCustomElements() {
        if (customElements.get("hui-card-picker")) {
            lcardsLog.debug('[MSDCardPickerManager] hui-card-picker already available');
            return;
        }

        try {
            // Traverse shadow DOM to find lovelace elements (adapted from legacy button-card)
            // @third-party-ok: the usual walk through Home Assistant's shadow roots, from CB-LCARS (LCARdS's own predecessor, same author)
            /** @type {any} walks HA's shadow roots, so Element and ShadowRoot alternate */
            let root = document.querySelector('home-assistant');
            if (!root) {
                lcardsLog.trace('[MSDCardPickerManager] home-assistant element not found');
                return;
            }

            root = root.shadowRoot;
            if (!root) {
                lcardsLog.trace('[MSDCardPickerManager] home-assistant shadowRoot not found');
                return;
            }

            root = root.querySelector('home-assistant-main');
            root = root && root.shadowRoot;
            root = root && root.querySelector('app-drawer-layout partial-panel-resolver, ha-drawer partial-panel-resolver');
            root = (root && root.shadowRoot) || root;
            root = root && root.querySelector('ha-panel-lovelace');

            if (!root) {
                lcardsLog.trace('[MSDCardPickerManager] ha-panel-lovelace not found in shadow DOM');
                return;
            }

            root = root.shadowRoot;
            root = root && root.querySelector('hui-root');

            if (!root) {
                lcardsLog.trace('[MSDCardPickerManager] hui-root not found');
                return;
            }

            // hui-view opens HA's create-card dialog (which loads hui-card-picker) on an
            // ll-create-card event with the cards path ['views', index, 'cards'].
            const huiView = /** @type {any} */ ((root.shadowRoot || root).querySelector('hui-view'));
            if (!huiView) {
                lcardsLog.trace('[MSDCardPickerManager] hui-view not found');
                return;
            }

            // dispatchEvent() is synchronous, so hui-view's handler has already called
            // showDialog() when it returns; there is no way to suppress the dialog.
            // The cleanup below (finding and closing it) is what keeps it from staying visible.
            huiView.dispatchEvent(new CustomEvent('ll-create-card', {
                bubbles: true,
                composed: true,
                detail: {
                    path: ['views', huiView.index, 'cards'],
                    suggested: ["lcards-button","lcards-slider","lcards-elbow","lcards-chart","lcards-data-grid"]
                }
            }));

            // Poll for hui-dialog-create-card and close it as soon as it appears,
            // instead of a single fixed-delay check. HA's showDialog() (make-dialog-
            // manager.ts) lazy-loads the dialog via an async dialogImport().then(...)
            // chain the first time it's shown in a session — how long that takes is
            // not guaranteed, so a fixed wait can fire before the dialog actually
            // attaches, silently missing it and leaving it visible on screen.
            const homeAssistant = document.querySelector('home-assistant');
            const maxCloseAttempts = 20; // ~1s at 50ms/attempt
            let closed = false;
            for (let attempt = 0; attempt < maxCloseAttempts && !closed; attempt++) {
                await new Promise(resolve => setTimeout(resolve, 50));

                // HA's dialog element: whichever close API this HA version has is probed below
                const createCardDialog = /** @type {any} */ (homeAssistant?.shadowRoot?.querySelector('hui-dialog-create-card'));
                if (!createCardDialog) continue;

                lcardsLog.trace(`[MSDCardPickerManager] Found hui-dialog-create-card (attempt ${attempt + 1}), closing it...`);

                // Try multiple methods to close the dialog
                if (typeof createCardDialog.closeDialog === 'function') {
                    createCardDialog.closeDialog();
                } else if (createCardDialog.close) {
                    createCardDialog.close();
                } else if (createCardDialog.opened !== undefined) {
                    createCardDialog.opened = false;
                }

                // Also try removing it from DOM as last resort
                try {
                    createCardDialog.remove();
                    lcardsLog.trace('[MSDCardPickerManager] Removed hui-dialog-create-card from DOM');
                } catch (e) {
                    lcardsLog.trace('[MSDCardPickerManager] Could not remove dialog:', e.message);
                }

                closed = true;
            }

            if (!closed) {
                lcardsLog.trace('[MSDCardPickerManager] hui-dialog-create-card never appeared within the poll window');
            }

            // Give hui-card-picker's own lazy-load a final moment to settle
            await new Promise(resolve => setTimeout(resolve, 100));

            if (customElements.get("hui-card-picker")) {
                lcardsLog.debug('[MSDCardPickerManager] ✅ hui-card-picker loaded via ll-create-card event');
            } else {
                lcardsLog.trace('[MSDCardPickerManager] hui-card-picker not loaded after event');
            }

        } catch (e) {
            lcardsLog.trace('[MSDCardPickerManager] loadCustomElements failed:', e.message);
        }
    }

    /**
     * Check if picker is loaded and ready
     * @returns {boolean}
     */
    isLoaded() {
        return this._isLoaded;
    }

    /**
     * Cleanup resources
     */
    cleanup() {
        if (this._cardPickerLoadThrottle) {
            clearTimeout(this._cardPickerLoadThrottle);
            this._cardPickerLoadThrottle = null;
        }
        lcardsLog.debug('[MSDCardPickerManager] 🧹 Cleanup complete');
    }
}
