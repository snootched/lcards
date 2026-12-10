/**
 * @fileoverview How a chart draws new data from its sources (style.animation.value_tween).
 *
 * The animation preset's update speed (animationDurationUpdate, 350 ms for
 * lcars_standard) used to apply to every live data point: the chart repainted for
 * about 24 frames per point while the line glided to its new value. New points now
 * draw at once (one repaint), as the ApexCharts charts did; value_tween turns the
 * glide back on. The first draw and other changes (alert recolour, rule patches,
 * resizes) keep the preset's animation. Gauges, dials and bar races move by
 * animating their updates, so they always do.
 *
 * @module charts/chart-live-updates
 */

/** Chart types whose updates are the movement (a needle, a ring, a race). */
export const ANIMATED_UPDATE_TYPES = new Set(['gauge', 'radialBar', 'barRace']);

/**
 * Set the update animation of an option drawn for new source data.
 * @param {Record<string, any>} option - the built ECharts option (changed in place)
 * @param {Record<string, any>|null|undefined} config - the card config
 * @returns {Record<string, any>} the same option
 */
export function liveUpdateAnimation(option, config) {
    if (!option || ANIMATED_UPDATE_TYPES.has(config?.chart_type)) return option;
    // New data appends points: ECharts animates elements it adds with the entrance
    // duration (animationDuration) and changed ones with the update duration, so a
    // live draw sets both. The first draw does not come through here and keeps the
    // preset's entrance.
    const tween = config?.style?.animation?.value_tween;
    if (tween?.enabled === true && option.animation !== false) {
        const duration = typeof tween.duration === 'number' && tween.duration >= 0
            ? tween.duration
            : option.animationDurationUpdate;
        option.animationDurationUpdate = duration;
        option.animationDuration = duration;
        return option;
    }
    // Zero durations alone still left ECharts repainting for about 350 ms per update
    // (measured: 21 frames per point, the same with the series' or the axes'
    // animation off); only the option-wide switch draws the update in one frame. The
    // next draw that is not live (a change of look) sends the preset's settings again.
    option.animation = false;
    option.animationDurationUpdate = 0;
    option.animationDuration = 0;
    return option;
}
