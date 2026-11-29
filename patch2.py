import sys
p=sys.argv[1]; s=open(p).read()
post='const postSVG = `<rect x="-38" y="-420" width="76" height="400" fill="#8a5a34" stroke="${INK}" stroke-width="5"/><path d="M -20 -410 L -20 -30 M 8 -410 L 8 -30 M 26 -400 L 26 -60" stroke="#6e4426" stroke-width="4" fill="none"/><rect x="-54" y="-446" width="108" height="30" fill="#6e4426" stroke="${INK}" stroke-width="5"/><path d="M -58 0 L -46 -28 L 46 -28 L 58 0 Z" fill="#b9b2a4" stroke="${INK}" stroke-width="5"/>`;\n'
R=[
('const petalSVG',post+'const petalSVG',1),
('<Pillar3 x={X(0)} z={ZK - 20} h={420} />','<Card x={X(0)} z={ZK - 20} svg={postSVG} box={[-60, -450, 60, 2]} />',3),
('b("yard", "full", 0, () => [kr(0, { expr: "calm" }), ya(-420, { expr: "calm" }), gp("g1", 520, { expr: "smile" }), gp("g2", 700, { expr: "surprise" }), gp("g3", -700, { expr: "happy" })]','b("yard", "wide", 0, () => [kr(0, { expr: "calm" }), ya(-420, { expr: "calm" }), gp("g1", 400, { expr: "smile" }), gp("g2", 560, { expr: "surprise" }), gp("g3", -560, { expr: "happy" })]',1),
('ya(-280, { y: SEAT, expr: "happy" })','ya(-280, { expr: "happy" })',None),
('ya(-150, { expr: "happy", y: SEAT })','ya(-150, { expr: "happy" })',None),
]
for a,b,n in R:
    c=s.count(a); assert c>=1 and (n is None or c==n),(a[:50],c); s=s.replace(a,b); print(c,a[:40])
open(p,'w').write(s)
