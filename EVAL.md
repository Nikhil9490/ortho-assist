# Extraction evaluation

Run: 2026-12-14T17:17:25.510Z

Synthetic test set: 15 patients. Gold = fixture facts verified against the chart text. Note p2 contains a deliberately fabricated citation in the fixture; the model does not reproduce it, so p2 is judged on criterion statuses only.

```
p1   Maria Alvarez      facts  9  dropped 0  ready Y (want Y)  urgent N (want N)  live
p3   Linda Chen         facts  4  dropped 0  ready Y (want Y)  urgent Y (want Y)  live
p4   Robert Hayes       facts  4  dropped 0  ready N (want N)  urgent N (want N)  live
p5   Priya Nair         facts  9  dropped 0  ready Y (want Y)  urgent N (want N)  live
p6   Thomas Brennan     facts  6  dropped 0  ready N (want N)  urgent N (want N)  live
p2   James Okafor       facts  5  dropped 0  ready N (want N)  urgent N (want N)  live
p7   Sophie Laurent     facts  5  dropped 0  ready Y (want Y)  urgent N (want N)  live
p8   Derek Williams     facts  7  dropped 0  ready Y (want Y)  urgent N (want N)  live
p9   Aisha Rahman       facts  3  dropped 0  ready N (want N)  urgent N (want N)  live
p10  Kevin O'Neill      facts  8  dropped 0  ready Y (want Y)  urgent N (want N)  live
p11  Helen Park         facts  3  dropped 0  ready N (want N)  urgent N (want N)  live
p12  George Mitchell    facts  5  dropped 0  ready Y (want Y)  urgent N (want N)  live
p13  Nadia Hussain      facts  5  dropped 0  ready N (want N)  urgent N (want N)  live
p14  Margaret Doyle     facts  4  dropped 0  ready Y (want Y)  urgent Y (want Y)  live
p15  Samuel Ortiz       facts  5  dropped 0  ready Y (want Y)  urgent N (want N)  live

Model: openai/gpt-oss-120b
Criterion accuracy (vs chart-labeled criteria): 123/123 = 100.0%
Hand-labeled level checks (required, pathways, ready, urgent): 98/98 = 100.0%
False "met" criteria: 0  (target 0)
False "ready" packets: 0  (target 0)
Citation validity: 82/82 = 100.0%   (facts dropped by validation: 0)
Gap recall: 12/12 = 100.0%
Mean time per patient (incl. pacing on live calls): 6605 ms
```
