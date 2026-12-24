"""HHAR(실제 스마트폰·손목 기기 기록, CC BY 4.0)에서 40초 토막을 뽑아 scripts/check-sense.js 가 읽을 JSON으로 만든다.
자료: https://doi.org/10.24432/C5689X  (여기서는 Hugging Face imics-lab-txst/hhar 의 parquet 사본을 썼다)
쓰는 법: python3 scripts/hhar-export.py <parquet 폴더> held.json nexus4_1 s3_1 s3mini_1 samsungold_1"""
import sys, glob, os, json, numpy as np, pandas as pd
src, dst, devices, out = sys.argv[1], sys.argv[2], sys.argv[3:], []
for p in devices:
    for f in sorted(glob.glob(f'{src}/sub-*__{p}_acc.parquet')):
        d = pd.read_parquet(f)
        if len(d) < 5000: continue
        x = d.iloc[:, [i for i, c in enumerate(d.columns) if '_acc_' in c]].values.astype('f8'); t = d.arrival_time_s.values
        lab = d.activity.astype(object).where(d.activity.notna(), '').values
        dt = np.median(np.diff(t[::50])) / 50; step = max(1, int(round(1 / dt / 50))); n = int(40 / dt)
        for act in ('stand', 'walk', 'stairsup'):
            idx = np.where(lab == act)[0]; i = k = 0
            while i + n < len(idx) and k < 6:  # 사람·기기·동작마다 여섯 토막까지
                a, b = idx[i], idx[i] + n
                if b < len(x) and (lab[a:b] == act).all() and np.diff(t[a:b]).max() < 1 and abs(t[b - 1] - t[a] - 40) < 4:
                    out.append(dict(s=os.path.basename(f)[4], p=p, act=act, hz=round(1 / dt / step, 1), x=np.round(x[a:b:step], 3).tolist())); k += 1; i += n
                else: i += n // 4
json.dump(out, open(dst, 'w')); print(len(out), '토막', len({o['s'] for o in out}), '명')
