# Spike: compare lib/sky.js against PyEphem (no refraction: pressure 0)
import json, sys, math, datetime, ephem
rows = json.load(sys.stdin)
def angdiff(a, b): return abs((a - b + 180) % 360 - 180)
def sep(az1, al1, az2, al2):
    r = math.radians
    c = math.sin(r(al1))*math.sin(r(al2)) + math.cos(r(al1))*math.cos(r(al2))*math.cos(r(az1-az2))
    return math.degrees(math.acos(max(-1, min(1, c))))
res = {'sun': [], 'moon': [], 'frac': []}
for x in rows:
    o = ephem.Observer(); o.lat = str(x['lat']); o.lon = str(x['lon']); o.pressure = 0; o.elevation = 0
    o.date = datetime.datetime.fromtimestamp(x['t'] / 1000, datetime.UTC).replace(tzinfo=None)
    for body, key in ((ephem.Sun(), 'sun'), (ephem.Moon(), 'moon')):
        body.compute(o)
        res[key].append(sep(x[key]['azimuth'], x[key]['altitude'], math.degrees(body.az), math.degrees(body.alt)))
        if key == 'moon': res['frac'].append(abs(x['moon']['fraction'] - body.moon_phase))
for k, v in res.items():
    v.sort(); print(k, 'median %.3f  p95 %.3f  max %.3f' % (v[len(v)//2], v[int(len(v)*0.95)], v[-1]), '(deg)' if k != 'frac' else '(fraction)')
