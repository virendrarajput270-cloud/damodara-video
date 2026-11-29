import sys
p=sys.argv[1]; s=open(p).read()
old=r'''(boil > 0 ? `<path d="M -58 -112 Q -80 ${-120 - 30 * boil} -48 ${-124 - 14 * boil} Q 0 ${-150 - 40 * boil} 48 ${-124 - 14 * boil} Q 80 ${-120 - 30 * boil} 58 -112 Z" fill="#fffaf0" stroke="${INK}" stroke-width="4"/><path d="M -56 -110 Q -66 -60 -52 -52 M 56 -110 Q 70 -60 54 -52" stroke="#fffaf0" stroke-width="9" fill="none" stroke-linecap="round"/>` : "");'''
new=r'''(boil > 0 ? `${[[-40, 0, 22], [-14, -10, 26], [16, -6, 26], [42, 0, 21]].map(([x, dy, r]) => `<circle cx="${x}" cy="${-124 - dy - 30 * boil}" r="${r + 6 * boil}" fill="#fffaf0" stroke="${INK}" stroke-width="4"/>`).join("")}<path d="M -56 -112 Q -68 -84 -58 -70 M 56 -112 Q 70 -84 60 -70" stroke="#fffaf0" stroke-width="12" fill="none" stroke-linecap="round"/>` : "");'''
R=[
(old,new),
('fill="#cfd3d8"','fill="#d9a441"'),
('<Disc x={ox} z={ZK} rx={900} rz={420} color="#8a2c3c" ink={false} op={0.9} />','<Disc x={ox} z={ZK + 300} rx={1800} rz={1000} color="#8a2c3c" ink={false} op={1} />'),
]
for a,b in R:
    c=s.count(a); print(c,a[:40]); s=s.replace(a,b)
open(p,'w').write(s)
