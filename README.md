# Video 05 (Damodara) standalone project

GitHub par naya private repo banaiye -> is folder ki saari files upload -> Code -> Codespaces -> Create codespace.
Terminal:
    npm install
    npm run check          # type errors aaye to mujhe paste karein
    mkdir -p out
    for f in 120 600 1500 3300 7000; do npx remotion still src/index.ts Damodara out/s$f.png --frame=$f --gl=swangle --scale=0.5; done
Images out/ se download karke bhejein. Approval ke baad:
    npm run render -- --concurrency=4
Software WebGL dhimi hai; full render me kai ghante lag sakte hain.
Audio: public/mix05.m4a. Timing rough hai (src/govinda05/lines.json).
