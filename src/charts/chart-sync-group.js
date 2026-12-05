/**
 * Chart cards linked by `sync_group`: hovering one member shows the same time
 * (crosshair and tooltip) on every other member, and zooming one zooms them all.
 * Members with different windows and timelines take part too: a time outside a
 * member's window shows nothing there.
 *
 * Times are the charts' own x values: wall-clock ms in Home Assistant's zone
 * (chart-time-labels.js), the same for every card on a dashboard.
 *
 * @module charts/chart-sync-group
 */

/**
 * @typedef {Object} SyncMember
 * @property {(time: number|null, source: SyncMember) => void} showTime - show (null: hide) another member's hover time
 * @property {(window: {min: number, max: number}|null, source: SyncMember) => void} applyZoom - zoom to another member's window (null: reset)
 */

/** @type {Map<string, Set<SyncMember>>} */
const groups = new Map();

/**
 * Join a group; returns the function that leaves it.
 * @param {string} group
 * @param {SyncMember} member
 * @returns {() => void}
 */
export function joinSyncGroup(group, member) {
  let set = groups.get(group);
  if (!set) groups.set(group, (set = new Set()));
  set.add(member);
  return () => {
    set.delete(member);
    if (!set.size) groups.delete(group);
  };
}

/**
 * Tell the other members the time under the pointer (null: the pointer left).
 * @param {string} group
 * @param {SyncMember} source
 * @param {number|null} time
 */
export function publishSyncTime(group, source, time) {
  for (const member of groups.get(group) ?? []) {
    if (member !== source) member.showTime(time, source);
  }
}

/**
 * Tell the other members the zoom window (null: zoom reset).
 * @param {string} group
 * @param {SyncMember} source
 * @param {{min: number, max: number}|null} window
 */
export function publishSyncZoom(group, source, window) {
  for (const member of groups.get(group) ?? []) {
    if (member !== source) member.applyZoom(window, source);
  }
}

/** For tests: forget every group. */
export function resetSyncGroups() {
  groups.clear();
}
