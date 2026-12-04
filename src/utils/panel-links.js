/**
 * Links into the LCARdS config panel (registered at /lcards-config by the integration,
 * custom_components/lcards/__init__.py). A tab opens by its name: ?tab=fonts
 * (LCARdSConfigPanel.TAB_NAMES).
 * @module utils/panel-links
 */

export const CONFIG_PANEL_PATH = '/lcards-config';

/** @param {string} tab - a LCARdSConfigPanel.TAB_NAMES key */
export const configPanelTab = (tab) => `${CONFIG_PANEL_PATH}?tab=${encodeURIComponent(tab)}`;
