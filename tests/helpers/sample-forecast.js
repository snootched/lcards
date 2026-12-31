/**
 * A made-up forecast for a weather entity, for the browser test harness and the docs
 * site (neither has a Home Assistant behind it): what `weather/subscribe_forecast`
 * would send. Hourly entries start at the hour that is running and step the
 * temperature by one a hour from the entity's own; daily entries are stamped at noon.
 * The days are 100 degrees over the entity's temperature, so a test can tell them from the
 * hours; an entity made for a picture gives its own in the attribute `sample_days`
 * ([condition, high, low] a day), and with `sample_skip_today` its days begin tomorrow.
 * Browser-safe (no node imports).
 */

/**
 * @param {any} entity - the weather entity's state object (its temperature is the start)
 * @param {'hourly' | 'twice_daily' | 'daily'} type
 * @param {number} [now] - ms
 * @returns {any[]}
 */
export function sampleForecast(entity, type, now = Date.now()) {
    const base = Number(entity?.attributes?.temperature) || 10;
    const H = 3_600_000;
    if (type === 'hourly') {
        const start = Math.floor(now / H) * H;
        return Array.from({ length: 48 }, (_, i) => ({
            datetime: new Date(start + i * H).toISOString(),
            condition: i % 6 < 3 ? 'cloudy' : 'sunny',
            temperature: base + i,
            humidity: 40 + (i % 20),
            wind_speed: 5 + (i % 7),
            precipitation: 0
        }));
    }
    const step = type === 'daily' ? 24 * H : 12 * H;
    const noon = new Date(now);
    noon.setHours(12, 0, 0, 0);
    // (`sample_skip_today`: the days begin tomorrow, as some services' do in the evening)
    const first = type === 'daily' && entity?.attributes?.sample_skip_today ? 1 : 0;
    return Array.from({ length: type === 'daily' ? 7 : 14 }, (_, n) => {
        const i = n + first, own = entity?.attributes?.sample_days?.[i % (entity.attributes.sample_days.length || 1)];
        return {
            datetime: new Date(noon.getTime() + i * step).toISOString(),
            condition: own?.[0] ?? 'rainy',
            temperature: own?.[1] ?? base + 100 + i,
            templow: own?.[2] ?? base + 90 + i,
            humidity: 60,
            wind_speed: 12
        };
    });
}
