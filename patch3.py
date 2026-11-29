import sys
p=sys.argv[1]; s=open(p).read()
R=[
('C(x, -130, ZK + 250','C(x, -100, ZK + 250'),
('b("puja", "xclose", -190,','b("puja", "low", -260,'),
('z={ZK - 20} svg={postSVG}','z={ZK + 25} svg={postSVG}'),
('b("rasoi", "close", -480,','b("rasoi", "mid", -480,'),
('b("yard", "wide", 0, () => [kr(0, { expr: "calm" }), ya(-420, { expr: "calm" }), gp("g1", 400','b("yard", "wide", -60, () => [kr(0, { expr: "calm" }), ya(-300, { expr: "calm" }), gp("g1", 400'),
('{ropeCard(X, 0, -420, 6)}<Card x={X(-500)} z={ZK + 16} svg={coilSVG(6)}','{ropeCard(X, 0, -300, 6)}<Card x={X(-420)} z={ZK + 16} svg={coilSVG(6)}'),
]
for a,b in R:
    c=s.count(a); print(c,a[:45]); s=s.replace(a,b)
open(p,'w').write(s)
