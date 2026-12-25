/**
 * A made-up forecast for a weather entity, for the browser test harness and the docs
 * site (neither has a Home Assistant behind it): what `weather/subscribe_forecast`
 * would send. Hourly entries start at the hour that is running and step the
 * temperature by one a hour from the entity's own; daily entries are stamped at noon.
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
    return Array.from({ length: type === 'daily' ? 7 : 14 }, (_, i) => ({
        datetime: new Date(noon.getTime() + i * step).toISOString(),
        condition: 'rainy',
        temperature: base + 100 + i,
        templow: base + 90 + i,
        humidity: 60,
        wind_speed: 12
    }));
}
