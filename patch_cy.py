import sys
p=sys.argv[1]; s=open(p).read()
R=[
('loc: Loc; lens: Lens; fx?: number;','loc: Loc; lens: Lens; fx?: number; cy?: number;'),
('c0 = LENS(d.lens, ox + (d.fx ?? 0));','c0 = (() => { const c = LENS(d.lens, ox + (d.fx ?? 0)); return d.cy !== undefined ? { ...c, y: d.cy } : c; })();'),
('b("rasoi", "mid", -300, () => [], undefined),','b("rasoi", "mid", -300, () => [], undefined, { cy: -420 }),'),
('svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />),\n    b("rasoi", "wide", 60','svg={chhinkaSVG(f)} box={[-90, -780, 90, 0]} />, { cy: -430 }),\n    b("rasoi", "wide", 60'),
('box={[-100, -240, 100, 2]} />),\n    b("yard", "mid", -150, (f, p, r)','box={[-100, -240, 100, 2]} />, { cy: -120 }),\n    b("yard", "mid", -150, (f, p, r)'),
]
for a,b in R:
    assert s.count(a)==1,(a,s.count(a)); s=s.replace(a,b)
open(p,'w').write(s); print("patched",len(R))
