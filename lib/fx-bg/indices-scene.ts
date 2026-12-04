// Indices page hero: the animated layers over the owner's backdrop (fxlyf-indices-background-8k.zip, 2026-11-24).
// Shared by the rebuild (components/backgrounds/IndicesHeroBackdrop.tsx) and the local reference site
// (scripts/build-indices-background.mjs transpiles this file to hashgraphvc-local/fx-bg/indices/indices-scene.js,
// so both sites run the same code; edit only this file).
//
// 1) mountIndicesScene: one 2D canvas over the backdrop picture, drawn at the screen's real pixel density
//    so it stays razor sharp on high-DPI / 4K screens: light comets travelling along the picture's two glowing price
//    lines (each peak flashes as the light passes) and along the floor streaks, live-price beacons with rings at the
//    lines' right ends, flat ripples spreading over the floor from under the globe, soft bokeh lights in the fog, and
//    drifting / twinkling light particles. The canvas covers only the lit part of the picture, up to 2x density.
//    All paths were traced from the picture itself (1672x941 coordinates), and the canvas uses the same "cover,
//    right-aligned, vertically centred" framing as the picture, so the light stays on the lines at every size.
// 2) mountIndicesArt: the page's globe + ticker-cards picture is shown as a globe layer and three card layers
//    (pre-split by the build script) so the cards can float on their own, each with a live pulse on its icon; a soft
//    glow breathes behind the globe, a satellite light circles it on a tilted orbit, the arrow pulses with light and an
//    energy spark runs up it, the globe's grid nodes twinkle.
// 3) watchIndicesAnimations: every CSS animation of the hero (all named "fx-idx-*") pauses off screen and in hidden
//    tabs; the canvas does the same by itself. Reduced motion: one still frame, no CSS animation.
// No white light sweeps across the background (the owner asked for those to be removed on Forex).

export const ART_W = 1672;
export const ART_H = 941;

// The two glowing price lines, traced pixel by pixel from the picture (bright-core tracker, every 3 px).
const PRICE_UPPER = [615,543.8,618,544.4,621,541.2,624,541.6,627,539.6,630,539.9,633,537.2,636,534.2,639,530.7,642,531.4,645,533.3,648,532.1,651,533.1,654,534.3,657,531.6,660,529.4,663,528,666,525,669,526.4,672,526.5,675,529.1,678,528.7,681,530.4,684,530,687,528.6,690,525.7,693,524.3,696,519.7,699,517,702,513.1,705,514.6,708,513,711,513,714,512.5,717,509.2,720,506.9,723,502.8,726,499.9,729,501.6,732,506.3,735,509.1,738,509.9,741,515.1,744,514.7,747,514,750,512.6,753,510.7,756,513.8,759,516.4,762,521.5,765,522,768,526.1,771,523.9,774,522.2,777,521,780,517.9,783,514.5,786,510.9,789,511.8,792,508.5,795,504.7,798,500.3,801,497.6,804,491.8,807,490.4,810,492,813,490.2,816,488.9,819,491.4,822,487.8,825,483,828,479.8,831,476.7,834,471.1,837,470,840,470.7,843,470.9,846,468.4,849,466.3,852,462.4,855,459.7,858,462.1,861,462,864,463.5,867,465.1,870,465,873,462.8,876,460.9,879,462.6,882,461.5,885,458.1,888,454.7,891,453.1,894,449.8,897,447,900,449.4,903,450.3,906,451.5,909,451.5,912,452.4,915,453.5,918,450.2,921,447.9,924,450.2,927,450.7,930,447.2,933,442.9,936,437.3,939,435.6,942,443.2,945,444.3,948,444.6,951,442.7,954,439.6,957,436.6,960,435.7,963,434.4,966,431.4,969,427.6,972,424.2,975,424.4,978,420.8,981,417.2,984,415.6,987,416.7,990,417.5,993,414.6,996,412.6,999,410.3,1002,406.7,1005,406.5,1008,410,1011,410.5,1014,413.1,1017,413.6,1020,412.6,1023,410.6,1026,408.8,1029,411.7,1032,415.4,1035,418.4,1038,420.9,1041,417.9,1044,421.9,1047,424.6,1050,426.8,1053,430.9,1056,430.1,1059,428.6,1062,428.4,1065,426.6,1068,427.8,1071,429.4,1074,428.6,1077,431.8,1080,434.6,1083,436.6,1086,434.5,1089,432.4,1092,430.6,1095,428.8,1098,427.4,1101,427.3,1104,429.3,1107,430.7,1110,432.9,1113,434.7,1116,435,1119,437.6,1122,435.9,1125,435.7,1128,433.3,1131,432.2,1134,429.7,1137,426.4,1140,424.5,1143,423.9,1146,425.6,1149,427,1152,428.1,1155,427,1158,426.6,1161,424,1164,421.9,1167,419.2,1170,417.2,1173,415,1176,413.3,1179,415.3,1182,419.5,1185,417.1,1188,415.2,1191,412.8,1194,413.2,1197,414.2,1200,415,1203,411.9,1206,411,1209,410.9,1212,410,1215,406.5,1218,403.7,1221,399.6,1224,396.3,1227,394.5,1230,393.4,1233,394.9,1236,393.3,1239,393.9,1242,391.5,1245,388.5,1248,383.8,1251,380.3,1254,377.6,1257,378,1260,377.1,1263,374.1,1266,370.9,1269,368.7,1272,365.6,1275,367.6,1278,368.4,1281,370.6,1284,369.5,1287,362,1290,359,1293,359,1296,361,1299,366.9,1302,364.7,1305,361.8,1308,363.2,1311,363.8,1314,365.3,1317,366.1,1320,367.8,1323,364.9,1326,363.4,1329,362.9,1332,359.1,1335,357.9,1338,355.5,1341,351.7,1344,347.9,1347,345.7,1350,343.6,1353,343.4,1356,339.4,1359,335.8,1362,331.8,1365,330.8,1368,331.8,1371,329.2,1374,325.7,1377,326.9,1380,324.9,1383,322,1386,319.6,1389,320.6,1392,321,1395,322,1398,319.3,1401,317.5,1404,315.3,1407,312.7,1410,313.7,1413,314.9,1416,313.4,1419,312,1422,316.1,1425,314.3,1428,314.5,1431,311.8,1434,308.3,1437,306.5,1440,307.1,1443,307.5,1446,305.3,1449,302.5,1452,300,1455,297.2,1458,294.1,1461,294.4,1464,295.5,1467,296.9,1470,296.4,1473,295.7,1476,295.3,1479,292.4,1482,290.3,1485,292.6,1488,294.9,1491,296.4,1494,298.2,1497,297,1500,300,1503,300.6,1506,299.1,1509,297.6,1512,296.7,1515,295.5,1518,291.9,1521,288.6,1524,284.9,1527,280.5,1530,280.4,1533,281.8,1536,281.4,1539,279.7,1542,280.9,1545,278.2,1548,274.9,1551,270.6,1554,270.9,1557,268,1560,265,1563,262.5,1566,259.9,1569,257,1572,258.6,1575,259.5,1578,262,1581,261,1584,261.5,1587,264.3,1590,264.4,1593,262.1,1596,260.2,1599,256.9,1602,254,1605,250.4,1608,247.5,1611,249.2,1614,248,1617,246.4,1620,245.8,1623,243.4,1626,242,1629,237.7,1632,234.2,1635,230.7,1638,227.2,1641,223.3,1644,220.5,1647,223.5,1650,223.3,1653,226.8,1656,227.7,1659,229.5,1662,227,1665,225.9,1668,224.7,1671,221.5,1690,217.5];
const PRICE_LOWER = [1035,781.1,1038,781.2,1041,780.6,1044,779,1047,777.6,1050,776.1,1053,776,1056,776.4,1059,774.7,1062,775,1065,775.4,1068,774.7,1071,775.8,1074,776.4,1077,774.7,1080,773.1,1083,770.5,1086,769.8,1089,771.4,1092,770.8,1095,768.8,1098,766.4,1101,765.6,1104,764.2,1107,762.6,1110,761,1113,763.3,1116,764.5,1119,763.6,1122,765.5,1125,765.3,1128,766.4,1131,769,1134,769.4,1137,768.8,1140,768.4,1143,770.6,1146,771,1149,772.2,1152,770.5,1155,770.5,1158,770.3,1161,769.5,1164,768.6,1167,766.1,1170,764.3,1173,761.6,1176,759.1,1179,756.3,1182,757.1,1185,756,1188,756.5,1191,758.4,1194,756.3,1197,755.7,1200,755,1203,751.1,1206,749.3,1209,747.8,1212,745,1215,743.3,1218,744.8,1221,745.8,1224,746,1227,747.2,1230,746.4,1233,746,1236,741.6,1239,738.6,1242,737.4,1245,734,1248,733.6,1251,735.2,1254,736.4,1257,736.3,1260,734.9,1263,733.5,1266,734.9,1269,736.5,1272,736.1,1275,733,1278,733,1281,732.6,1284,729,1287,725,1290,725,1293,721.8,1296,722.5,1299,723.1,1302,721.5,1305,720.6,1308,719.9,1311,718.4,1314,718.2,1317,715.9,1320,714,1323,711.8,1326,710.6,1329,714.1,1332,715.1,1335,717.6,1338,719.1,1341,718.8,1344,720.6,1347,721.9,1350,720.8,1353,719.1,1356,718,1359,718.3,1362,719.9,1365,722,1368,722.9,1371,725.7,1374,725.7,1377,724.5,1380,723.8,1383,728.1,1386,730.5,1389,731,1392,734.7,1395,736.3,1398,734.7,1401,734.1,1404,734.2,1407,733.7,1410,733.1,1413,730.9,1416,731.1,1419,727.5,1422,723.6,1425,723.4,1428,721.6,1431,715.9,1434,714.4,1437,711,1440,711.9,1443,712.6,1446,711.4,1449,711.7,1452,709.4,1455,704.7,1458,705,1461,701,1464,701.8,1467,701.2,1470,700,1473,694.9,1476,693.1,1479,693.5,1482,693.6,1485,691.4,1488,687.5,1491,686.2,1494,686.7,1497,687.4,1500,684.8,1503,682.8,1506,680.5,1509,680.8,1512,682.7,1515,685.3,1518,685.7,1521,686.6,1524,685.5,1527,684.4,1530,682.3,1533,683.2,1536,684.5,1539,684.4,1542,687.1,1545,691.1,1548,688.7,1551,690,1554,690.6,1557,692.7,1560,691.5,1563,694.6,1566,691.8,1569,689.6,1572,689.5,1575,684.7,1578,682,1581,679,1584,680.3,1587,682.3,1590,680.8,1593,681.7,1596,680.4,1599,677.5,1602,674.3,1605,671.9,1608,672.6,1611,671.9,1614,668.3,1617,666.2,1620,659.9,1623,655.8,1626,655,1629,652.9,1632,649.7,1635,651.2,1638,653.7,1641,652.1,1644,652.3,1647,654.4,1650,654.4,1653,650.7,1656,646.6,1659,644.4,1662,646.1,1665,645.6,1668,643.3,1671,640.3,1690,637.3];

// Floor waves: the picture's own bright floor streaks, traced outward from their light points and smoothed with a
// cubic fit (only the stretches where a real line exists), every 8 px.
const FLOOR: number[][] = [
  [1460,467.4,1468,461.2,1476,455.3,1484,449.7,1492,444.3,1500,439.1,1508,434.2,1516,429.4,1524,424.9,1532,420.6,1540,416.5,1548,412.5,1556,408.8,1564,405.2,1572,401.7,1580,398.4,1588,395.3,1596,392.2,1604,389.3,1612,386.5,1620,383.8,1628,381.2,1636,378.7,1644,376.2,1652,373.9,1660,371.6,1668,369.3],
  [1304,584.3,1312,582.5,1320,580.6,1328,578.4,1336,576.1,1344,573.6,1352,570.9,1360,568,1368,565,1376,561.8,1384,558.5,1392,555.1,1400,551.5,1408,547.9,1416,544.1,1424,540.3,1432,536.4,1440,532.4,1448,528.4,1456,524.3,1464,520.2,1472,516,1480,511.9,1488,507.7,1496,503.5,1504,499.3,1512,495.2,1520,491.1,1528,487,1536,483,1544,479,1552,475.1,1560,471.3,1568,467.6,1576,464,1584,460.5,1592,457.1,1600,453.8,1608,450.7,1616,447.7,1624,444.9,1632,442.3,1640,439.8,1648,437.5,1656,435.4,1664,433.6],
  [1451,609.6,1459,606.1,1467,602.7,1475,599.4,1483,596.2,1491,593.1,1499,590.1,1507,587.2,1515,584.3,1523,581.5,1531,578.8,1539,576.1,1547,573.5,1555,570.9,1563,568.3,1571,565.8,1579,563.3,1587,560.7,1595,558.2,1603,555.7,1611,553.1,1619,550.5,1627,547.9,1635,545.3,1643,542.6,1651,539.8,1659,537,1667,534.1],
  [632,625.4,640,624.5,648,623.3,656,621.8,664,620.1,672,618.1,680,615.9,688,613.6,696,611,704,608.4,712,605.5,720,602.6,728,599.7,736,596.6,744,593.5,752,590.4,760,587.3,768,584.2,776,581.2,784,578.2,792,575.3,800,572.5,808,569.9,816,567.4,824,565.1,832,562.9,840,561,848,559.4,856,557.9,864,556.8,872,555.9,880,555.4,888,555.2,896,555.4],
  [600,668.2,608,666.8,616,665.4,624,664,632,662.6,640,661.3,648,660,656,658.8,664,657.5,672,656.3,680,655.2,688,654,696,652.9,704,651.8,712,650.7,720,649.7,728,648.6,736,647.6,744,646.6,752,645.7,760,644.7,768,643.7,776,642.8,784,641.9,792,641,800,640.1,808,639.2,816,638.3,824,637.4,832,636.6],
  [653,704.6,661,706.2,669,707.8,677,709.6,685,711.4,693,713.4,701,715.4,709,717.4,717,719.5,725,721.7,733,723.8,741,726,749,728.3,757,730.5,765,732.8,773,735,781,737.3,789,739.5,797,741.7,805,743.9,813,746,821,748.1,829,750.1,837,752,845,753.9,853,755.7,861,757.5],
  [693,705,701,706.3,709,707.7,717,709.2,725,710.8,733,712.5,741,714.3,749,716.1,757,718,765,720,773,722,781,724,789,726.1,797,728.2,805,730.3,813,732.4,821,734.6,829,736.7,837,738.8,845,740.8,853,742.8,861,744.8,869,746.7,877,748.6,885,750.4,893,752.1,901,753.7,909,755.3,917,756.7,925,758,933,759.2],
  [605,712.1,613,714.8,621,717.5,629,720.1,637,722.7,645,725.2,653,727.8,661,730.3,669,732.8,677,735.2,685,737.7,693,740.1,701,742.5,709,745,717,747.4,725,749.7,733,752.1,741,754.5,749,756.9,757,759.3,765,761.7,773,764.1,781,766.5,789,768.9,797,771.3,805,773.7,813,776.2,821,778.6,829,781.1,837,783.6,845,786.1,853,788.7,861,791.3,869,793.9,877,796.5,885,799.2,893,801.9,901,804.7,909,807.5,917,810.3,925,813.2,933,816.2,941,819.1,949,822.2],
  [822,763.7,830,764.6,838,765.5,846,766.4,854,767.4,862,768.4,870,769.3,878,770.3,886,771.3,894,772.3,902,773.4,910,774.4,918,775.4,926,776.4,934,777.5,942,778.5,950,779.5,958,780.6,966,781.6,974,782.6,982,783.6,990,784.6,998,785.6,1006,786.6,1014,787.6,1022,788.6,1030,789.6,1038,790.5,1046,791.5,1054,792.4,1062,793.3,1070,794.2,1078,795,1086,795.9],
  [1045,802,1053,804.2,1061,806.4,1069,808.7,1077,811.1,1085,813.4,1093,815.8,1101,818.3,1109,820.8,1117,823.3,1125,825.8,1133,828.4,1141,831,1149,833.6,1157,836.3,1165,838.9,1173,841.6,1181,844.4,1189,847.1,1197,849.9,1205,852.7,1213,855.5,1221,858.3,1229,861.1,1237,864,1245,866.9,1253,869.7,1261,872.6,1269,875.5,1277,878.4,1285,881.3,1293,884.3,1301,887.2,1309,890.1,1317,893,1325,896,1333,898.9,1341,901.8,1349,904.7,1357,907.6,1365,910.6,1373,913.5,1381,916.4,1389,919.2,1397,922.1,1405,925,1413,927.8,1421,930.7,1429,933.5,1437,936.3],
  [1452,803.8,1460,802.4,1468,800.9,1476,799.4,1484,797.9,1492,796.4,1500,794.8,1508,793.2,1516,791.6,1524,790,1532,788.4,1540,786.7,1548,785,1556,783.4,1564,781.7,1572,780,1580,778.3,1588,776.5,1596,774.8,1604,773.1,1612,771.3,1620,769.6,1628,767.8,1636,766],
  [1187,808.8,1195,810.6,1203,812.4,1211,814.2,1219,816,1227,817.7,1235,819.4,1243,821,1251,822.7,1259,824.2,1267,825.8,1275,827.3,1283,828.8,1291,830.3,1299,831.7,1307,833,1315,834.4,1323,835.7,1331,836.9,1339,838.2,1347,839.3,1355,840.5,1363,841.6,1371,842.6,1379,843.7,1387,844.6,1395,845.6,1403,846.4,1411,847.3],
  [1423,809.4,1431,807.9,1439,806.4,1447,804.9,1455,803.4,1463,801.9,1471,800.3,1479,798.8,1487,797.2,1495,795.7,1503,794.1,1511,792.5,1519,790.9,1527,789.3,1535,787.7,1543,786.1,1551,784.4,1559,782.7,1567,781.1,1575,779.4,1583,777.7,1591,775.9,1599,774.2,1607,772.5,1615,770.7,1623,768.9,1631,767.1,1639,765.2,1647,763.4,1655,761.5,1663,759.6],
];

interface Path { x: Float32Array; y: Float32Array; s: Float32Array; len: number }

function toPath(flat: number[]): Path {
  const n = flat.length / 2, x = new Float32Array(n), y = new Float32Array(n), s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = flat[i * 2]; y[i] = flat[i * 2 + 1];
    if (i) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
  }
  return { x, y, s, len: s[n - 1] };
}
// point and unit direction at arc length d
function at(p: Path, d: number, out: Float32Array) {
  const n = p.s.length;
  if (d <= 0) d = 0; else if (d >= p.len) d = p.len;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p.s[m] <= d) lo = m; else hi = m; }
  const seg = p.s[hi] - p.s[lo] || 1, t = (d - p.s[lo]) / seg;
  const dx = p.x[hi] - p.x[lo], dy = p.y[hi] - p.y[lo], l = Math.hypot(dx, dy) || 1;
  out[0] = p.x[lo] + dx * t; out[1] = p.y[lo] + dy * t; out[2] = dx / l; out[3] = dy / l;
}
// arc length of the first point at or right of x
function arcAtX(p: Path, x: number) {
  for (let i = 0; i < p.x.length; i++) if (p.x[i] >= x) return p.s[i];
  return p.len;
}
// the line's local tops (sharp peaks of the zigzag), as arc lengths, at least minGap apart
function peaksOf(p: Path, minGap = 34): number[] {
  const out: number[] = [], n = p.y.length;
  for (let i = 4; i < n - 4; i++) {
    let top = true;
    for (let k = -4; k <= 4 && top; k++) if (k && p.y[i + k] < p.y[i]) top = false;
    if (top && p.y[i - 4] - p.y[i] > 3 && p.y[i + 4] - p.y[i] > 3 && (!out.length || p.s[i] - out[out.length - 1] > minGap)) out.push(p.s[i]);
  }
  return out;
}

// small deterministic random (same scene on every load and on both sites)
function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

interface Comet { path: Path; period: number; offset: number; tail: number; width: number; lime: boolean; alpha: number; peaks: number[] }
interface Mote { path: Path | null; u: number; speed: number; off: number; r: number; tw: number; ph: number; lime: boolean; x: number; y: number; vx: number; vy: number; a: number }
interface Orb { x: number; y: number; ax: number; ay: number; fx: number; fy: number; ph: number; r: number; a: number }

function sprite(rgb: string, core = true) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (core) {
    gr.addColorStop(0, 'rgba(255,255,240,1)');
    gr.addColorStop(0.18, `rgba(${rgb},0.95)`);
    gr.addColorStop(0.45, `rgba(${rgb},0.28)`);
  } else {
    // soft out-of-focus disc (bokeh): flat middle, soft rim, no white core
    gr.addColorStop(0, `rgba(${rgb},0.75)`);
    gr.addColorStop(0.62, `rgba(${rgb},0.55)`);
    gr.addColorStop(0.8, `rgba(${rgb},0.2)`);
  }
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return c;
}

export interface IndicesSceneOptions { still?: boolean }

export function mountIndicesScene(canvas: HTMLCanvasElement, host: HTMLElement, opts: IndicesSceneOptions = {}): () => void {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  const upper = toPath(PRICE_UPPER), lower = toPath(PRICE_LOWER);
  const floors = FLOOR.map(toPath);
  const LIME = '216,247,111', MINT = '92,255,158';
  const spLime = sprite(LIME), spMint = sprite(MINT), spBokeh = sprite('120,235,160', false);

  // Light comets: two on each price line (lime), one on each longer floor streak (mint). Periods are long and
  // staggered so only a few lights are out at once (calm, not busy). Passing a peak of a price line makes it flash.
  const upPeaks = peaksOf(upper), loPeaks = peaksOf(lower);
  const comets: Comet[] = [
    { path: upper, period: 7.2, offset: 0, tail: 230, width: 2.2, lime: true, alpha: 1, peaks: upPeaks },
    { path: upper, period: 7.2, offset: 3.9, tail: 170, width: 1.8, lime: true, alpha: 0.75, peaks: upPeaks },
    { path: lower, period: 6.4, offset: 1.6, tail: 170, width: 2, lime: true, alpha: 0.95, peaks: loPeaks },
    { path: lower, period: 6.4, offset: 4.8, tail: 120, width: 1.6, lime: true, alpha: 0.6, peaks: loPeaks },
  ];
  const fr = rng(7);
  floors.forEach((path, i) => {
    if (path.len < 180) return;
    comets.push({ path, period: 6.5 + fr() * 6, offset: fr() * 12, tail: Math.min(210, path.len * 0.5), width: 1.25 + fr() * 0.5, lime: i % 4 === 1, alpha: 0.5 + fr() * 0.3, peaks: [] });
  });

  // live-price beacons near the right-hand end of each price line (the "now" of the chart)
  const beacons = [{ path: upper, d: arcAtX(upper, 1641), ph: 0 }, { path: lower, d: arcAtX(lower, 1629), ph: 1.3 }];
  // floor ripples: flat rings spreading over the floor from the light under the globe
  const RIPPLE = { x: 1105, y: 684, period: 7.5, n: 3 };

  const motes: Mote[] = [], orbs: Orb[] = [];
  const build = (w: number) => {
    motes.length = 0; orbs.length = 0;
    const r = rng(11), small = w < 768;
    const nFloor = small ? 34 : 58, nFog = small ? 10 : 20, nOrb = small ? 4 : 7;
    for (let i = 0; i < nFloor; i++) {
      const path = r() < 0.15 ? (r() < 0.6 ? upper : lower) : floors[(r() * floors.length) | 0];
      motes.push({ path, u: r(), speed: 6 + r() * 16, off: (r() - 0.5) * 26, r: 0.5 + r() * r() * 1.6, tw: 0.6 + r() * 1.6, ph: r() * 6.28, lime: r() < 0.4, x: 0, y: 0, vx: 0, vy: 0, a: 0.35 + r() * 0.6 });
    }
    for (let i = 0; i < nFog; i++) {
      motes.push({ path: null, u: 0, speed: 0, off: 0, r: 0.4 + r() * 0.9, tw: 0.3 + r() * 0.8, ph: r() * 6.28, lime: r() < 0.3, x: 640 + r() * 1040, y: 60 + r() * 560, vx: 3 + r() * 7, vy: -(2 + r() * 5), a: 0.18 + r() * 0.3 });
    }
    for (let i = 0; i < nOrb; i++) {
      orbs.push({ x: 780 + r() * 860, y: 110 + r() * 430, ax: 20 + r() * 40, ay: 12 + r() * 24, fx: 0.025 + r() * 0.03, fy: 0.02 + r() * 0.03, ph: r() * 6.28, r: 16 + r() * 30, a: 0.05 + r() * 0.06 });
    }
  };

  // cx/cy: where the canvas sits in the hero. It covers only the part of the picture that has light (the paths'
  // bounding box), not the dark left side: fewer pixels to clear and composite every frame.
  let W = 0, H = 0, dpr = 1, s = 1, ox = 0, oy = 0, cx = 0, cy = 0;
  const BOX = { x0: 490, y0: 40, x1: ART_W, y1: 960 };
  const resize = () => {
    const r = host.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    // cover, right-aligned, vertically centred: the same framing as the picture (object-position: 100% 50%)
    s = Math.max(W / ART_W, H / ART_H); ox = W - ART_W * s; oy = (H - ART_H * s) / 2;
    cx = Math.max(0, Math.floor(ox + BOX.x0 * s)); cy = Math.max(0, Math.floor(oy + BOX.y0 * s));
    const cw = Math.max(1, W - cx), ch = Math.max(1, Math.min(H, Math.ceil(oy + BOX.y1 * s)) - cy);
    // the screen's real pixel density (sharp on high-DPI / 4K screens), up to 2x, capped by total pixels
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const MAX_PX = 8e6;
    if (cw * ch * dpr * dpr > MAX_PX) dpr = Math.sqrt(MAX_PX / (cw * ch));
    canvas.style.left = `${cx}px`; canvas.style.top = `${cy}px`;
    canvas.style.width = `${cw}px`; canvas.style.height = `${ch}px`;
    // only reallocate when the size really changes (assigning width/height clears the canvas)
    const bw = Math.round(cw * dpr), bh = Math.round(ch * dpr);
    if (canvas.width !== bw) canvas.width = bw;
    if (canvas.height !== bh) canvas.height = bh;
    if (!motes.length || (W < 768) !== (motes.length < 50)) build(W);
    // redraw at once: never leave a cleared (blank) canvas on screen until the next frame
    draw(t);
  };

  const A = new Float32Array(4), B = new Float32Array(4);
  const rgba = (rgb: string, a: number) => `rgba(${rgb},${a.toFixed(3)})`;
  const glowAt = (sp: HTMLCanvasElement, x: number, y: number, R: number, a: number) => {
    if (a < 0.01) return;
    ctx.globalAlpha = a; ctx.drawImage(sp, x - R, y - R, R * 2, R * 2);
  };

  const drawComet = (c: Comet, time: number, k: number) => {
    const p = c.path, travel = p.len + c.tail;
    const prog = (((time + c.offset) % c.period) + c.period) % c.period / c.period;
    const head = prog * travel * 1.08 - c.tail * 0.04;
    if (head < 0 || head - c.tail > p.len) return;
    // fade in at the start of the line and out at its end
    const env = Math.min(1, head / Math.min(120, p.len * 0.3)) * Math.min(1, Math.max(0, (p.len + c.tail * 0.3 - head) / (c.tail * 0.8)));
    if (env <= 0.01) return;
    const rgb = c.lime ? LIME : MINT;
    const lo = Math.max(0, head - c.tail), hi = Math.min(p.len, head);
    if (hi - lo > 1) {
      // the tail is ONE path along the line's own zigzag, stroked twice (soft glow, crisp core) with a gradient
      // that fades towards the tail end: no overlapping pieces, so no bright beads at the joints
      ctx.beginPath();
      at(p, lo, A); ctx.moveTo(A[0], A[1]);
      for (let d = lo + 3; d < hi; d += 3) { at(p, d, B); ctx.lineTo(B[0], B[1]); }
      at(p, hi, B); ctx.lineTo(B[0], B[1]);
      const f0 = (lo - (head - c.tail)) / c.tail, f1 = (hi - (head - c.tail)) / c.tail, a = env * c.alpha;
      const glow = ctx.createLinearGradient(A[0], A[1], B[0], B[1]);
      glow.addColorStop(0, rgba(rgb, f0 * f0 * a * 0.2)); glow.addColorStop(1, rgba(rgb, f1 * f1 * a * 0.2));
      ctx.globalAlpha = 1; ctx.strokeStyle = glow; ctx.lineWidth = c.width * 5.5 * k; ctx.stroke();
      const core = ctx.createLinearGradient(A[0], A[1], B[0], B[1]);
      core.addColorStop(0, rgba(rgb, f0 * f0 * a)); core.addColorStop(0.7, rgba(rgb, Math.max(f0 * f0, 0.49 * f1 * f1) * a)); core.addColorStop(1, rgba(rgb, f1 * f1 * a));
      ctx.strokeStyle = core; ctx.lineWidth = c.width * 1.1 * k; ctx.stroke();
    }
    if (head <= p.len) {
      at(p, head, A);
      const sp = c.lime ? spLime : spMint;
      glowAt(sp, A[0], A[1], c.width * 9 * k, env * c.alpha);
      glowAt(sp, A[0], A[1], c.width * 26 * k, env * c.alpha * 0.35);
    }
    // peaks the head has just passed flash and fade (a small four-point star)
    for (const pk of c.peaks) {
      const since = head - pk;
      if (since < 0 || since > 150) continue;
      const f = 1 - since / 150, a = f * f * env * c.alpha;
      at(p, pk, A);
      glowAt(spLime, A[0], A[1], (5 + 7 * f) * k, a);
      ctx.globalAlpha = a * 0.8; ctx.strokeStyle = 'rgb(240,255,210)'; ctx.lineWidth = 0.8 * k;
      const L = (6 + 10 * f) * k;
      ctx.beginPath(); ctx.moveTo(A[0] - L, A[1]); ctx.lineTo(A[0] + L, A[1]); ctx.moveTo(A[0], A[1] - L); ctx.lineTo(A[0], A[1] + L); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const draw = (time: number) => {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (ox - cx), dpr * (oy - cy));
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const k = 1 / s; // one CSS pixel in picture units

    // soft bokeh lights drifting very slowly in the fog
    for (const o of orbs) {
      const x = o.x + Math.sin(time * o.fx * 6.28 + o.ph) * o.ax, y = o.y + Math.cos(time * o.fy * 6.28 + o.ph) * o.ay;
      glowAt(spBokeh, x, y, o.r * k, o.a * (0.7 + 0.3 * Math.sin(time * 0.4 + o.ph)));
    }

    // floor ripples (flat rings, like a signal spreading over the floor from under the globe)
    ctx.strokeStyle = `rgb(${MINT})`; ctx.lineWidth = 1.2 * k;
    for (let i = 0; i < RIPPLE.n; i++) {
      const ph = ((time / RIPPLE.period + i / RIPPLE.n) % 1 + 1) % 1;
      const rx = 50 + ph * 560, ry = rx * 0.14;
      const a = Math.pow(Math.sin(Math.PI * ph), 1.5) * (1 - ph) * 0.3;
      if (a < 0.005) continue;
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.ellipse(RIPPLE.x, RIPPLE.y, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const c of comets) drawComet(c, time, k);

    // live-price beacons: steady glow + rings
    for (const b of beacons) {
      at(b.path, b.d, A);
      const pulse = 0.75 + 0.25 * Math.sin(time * 2.4 + b.ph);
      glowAt(spLime, A[0], A[1], 7 * k, 0.9 * pulse);
      glowAt(spLime, A[0], A[1], 20 * k, 0.25 * pulse);
      ctx.strokeStyle = `rgb(${LIME})`; ctx.lineWidth = 1.1 * k;
      for (let i = 0; i < 2; i++) {
        const ph = ((time / 2.6 + b.ph / 6.28 + i / 2) % 1 + 1) % 1;
        ctx.globalAlpha = (1 - ph) * (1 - ph) * 0.55;
        ctx.beginPath(); ctx.arc(A[0], A[1], (4 + ph * 26) * k, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // particles
    for (const m of motes) {
      let x: number, y: number, a: number;
      if (m.path) {
        const len = m.path.len, d = ((m.u * len + m.speed * time) % len + len) % len;
        at(m.path, d, A);
        const wob = Math.sin(time * 0.6 + m.ph) * 4;
        x = A[0] - A[3] * (m.off + wob); y = A[1] + A[2] * (m.off + wob);
        // fade near the ends of the path so nothing pops
        const edge = Math.min(d, len - d) / 40;
        if (edge <= 0) continue;
        a = m.a * (0.55 + 0.45 * Math.sin(time * m.tw * 2.2 + m.ph)) * Math.min(1, edge);
      } else {
        // fog motes drift up and to the right, wrapping inside the lit part of the picture (faded at every edge)
        x = 640 + ((((m.x - 640 + m.vx * time) % 1040) + 1040) % 1040);
        y = 60 + ((((m.y - 60 + m.vy * time) % 560) + 560) % 560);
        const fade = Math.min(1, (y - 60) / 80, (620 - y) / 80, (x - 640) / 120, (1680 - x) / 120);
        if (fade <= 0) continue;
        a = m.a * fade * (0.5 + 0.5 * Math.sin(time * m.tw * 1.7 + m.ph));
      }
      glowAt(m.lime ? spLime : spMint, x, y, m.r * 4.2 * k, a);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };

  // clock: advances only while running, so pausing never makes anything jump
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let still = !!opts.still || motion.matches;
  let t = still ? 3.4 : 0, last = 0, raf = 0, visible = true, alive = true;
  const running = () => alive && !still && visible && !document.hidden;
  // Render on the display clock; bounded decorative buffers preserve the frame budget on phones.
  const frame = (now: number) => {
    raf = 0;
    if (!running()) return;
    if (!canvas.isConnected) { stop(); return; }
    // a long gap (tab switch, a stall) is not replayed as a jump: at most one ordinary frame of time passes
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now; t += dt;
    draw(t);
    raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (running() && !raf) { last = 0; raf = requestAnimationFrame(frame); } else if (!running() && raf) { cancelAnimationFrame(raf); raf = 0; } };

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); });
  io.observe(host);
  const onVis = () => kick();
  document.addEventListener('visibilitychange', onVis);
  const onMotion = () => { still = motion.matches; kick(); if (still) draw(t); };
  motion.addEventListener('change', onMotion);
  resize();
  kick();

  function stop() {
    alive = false;
    if (raf) cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', onVis);
    motion.removeEventListener('change', onMotion);
  }
  return stop;
}

// ---- Globe + ticker cards ----------------------------------------------------------------------------------------
// The page's picture (globe + three ticker cards in one image) is replaced, once the layers are ready, by the same
// picture split into four layers by scripts/build-indices-background.mjs (indices-globe.webp, indices-card-1..3.webp,
// each the full picture size and transparent elsewhere). Every layer gets the original's own filter (drop shadow +
// lime glow) in full, so nothing is cut at a seam, and the cards can float on their own. The original <img> stays in
// place, invisible (layout, alt text), and is shown again if the layers cannot load.
const NODES: Array<[number, number, number]> = [
  // grid nodes on the globe: x %, y % of the picture, delay s
  [33.7, 11.9, 0], [33.7, 31.7, 1.9], [33.7, 54.2, 3.4], [11.8, 51.2, 0.9], [13.8, 67.8, 4.6], [33.2, 83.0, 2.7],
];

export function mountIndicesArt(wrapper: HTMLElement, img: HTMLImageElement, base = '/fx-bg/indices'): () => void {
  if (wrapper.querySelector(':scope > .fx-idx-art')) return () => {};
  const span = (cls: string) => { const n = document.createElement('span'); n.className = cls; return n; };
  const picture = (cls: string, stem: string) => {
    const p = document.createElement('picture');
    p.style.display = 'contents';
    const m = document.createElement('source');
    m.type = 'image/avif'; m.media = '(max-width: 540px)'; m.srcset = `${base}/${stem}-1x.avif`;
    const a = document.createElement('source');
    a.type = 'image/avif'; a.srcset = `${base}/${stem}.avif`;
    const c = new Image();
    c.className = cls; c.alt = ''; c.decoding = 'sync'; c.draggable = false; c.src = `${base}/${stem}.webp`;
    p.append(m, a, c);
    return { el: p, img: c };
  };
  const art = span('fx-idx-art');
  art.setAttribute('aria-hidden', 'true');
  art.style.setProperty('--fx-idx-mask', `url("${base}/indices-arrow-mask.png")`);

  // soft light behind the globe: a sibling of the picture (z-index -1 inside the wrapper), so it is not shadowed
  const glow = span('fx-idx-glow');
  glow.setAttribute('aria-hidden', 'true');
  const globe = picture('fx-idx-art__layer fx-idx-art__globe', 'indices-globe');
  const arrow = span('fx-idx-art__arrow');
  const energy = span('fx-idx-art__energy'), track = span('fx-idx-art__track');
  track.append(span('fx-idx-art__spark')); energy.append(track);
  art.append(globe.el, arrow, energy);
  for (const [x, y, d] of NODES) {
    const n = span('fx-idx-art__node');
    n.style.left = `${x}%`; n.style.top = `${y}%`; n.style.animationDelay = `${d}s`;
    art.append(n);
  }
  // a tilted orbit ring around the globe with a satellite light (brighter on the near side, dim on the far side)
  const orbit = span('fx-idx-orbit'), plane = span('fx-idx-orbit__plane'), spin = span('fx-idx-orbit__spin');
  spin.append(span('fx-idx-orbit__sat')); plane.append(spin);
  orbit.append(span('fx-idx-orbit__ring'), plane);
  art.append(orbit);
  // each card floats in its own box together with a "live" pulse ring on its arrow icon
  const layers = [globe.img];
  for (let i = 1; i <= 3; i++) {
    const box = span(`fx-idx-art__card fx-idx-art__card--${i}`);
    const c = picture('fx-idx-art__layer', `indices-card-${i}`);
    box.append(c.el, span('fx-idx-art__live'));
    layers.push(c.img); art.append(box);
  }

  // place the layers exactly over the picture's box (offset* ignore the wrapper's float transform)
  const place = () => {
    const x = img.offsetLeft, y = img.offsetTop, w = img.offsetWidth, h = img.offsetHeight;
    art.style.left = `${x}px`; art.style.top = `${y}px`; art.style.width = `${w}px`; art.style.height = `${h}px`;
    // the glow is centred on the globe and larger than it; its gradient fades out fully inside its own box
    glow.style.left = `${x - w * 0.16}px`; glow.style.top = `${y - h * 0.35}px`;
    glow.style.width = `${w * 0.96}px`; glow.style.height = `${h * 1.7}px`;
  };
  const ro = new ResizeObserver(place);
  let done = false;
  const insert = (ok: boolean) => {
    if (done || !img.isConnected) return;
    done = true;
    wrapper.prepend(glow);
    if (!ok) return; // layers missing: keep the original picture, still with the glow behind it
    art.style.setProperty('--fx-idx-src', `url("${globe.img.currentSrc || `${base}/indices-globe.webp`}")`);
    const f = getComputedStyle(img).filter;
    for (const l of layers) l.style.filter = f && f !== 'none' ? f : '';
    wrapper.append(art);
    place(); ro.observe(img); ro.observe(wrapper);
    wrapper.setAttribute('data-fx-idx-split', '');
  };
  const decoded = (c: HTMLImageElement) => (c.decode ? c.decode() : Promise.resolve());
  Promise.all(layers.map(decoded)).then(() => insert(true), () => insert(false));
  return () => { ro.disconnect(); wrapper.removeAttribute('data-fx-idx-split'); art.remove(); glow.remove(); };
}

// Pause the hero's CSS animations (all named fx-idx-*) off screen and in hidden tabs. The orbit's satellite is
// counter-rotated against its spinning arm; lib/motion/animation-saver.ts pauses elements one by one (the small
// satellite can leave the view before the arm does), and once their clocks differ the satellite would turn into a
// tilted streak: while running, it is re-aligned to the arm every 0.5 s.
export function watchIndicesAnimations(section: HTMLElement): () => void {
  let visible = true, timer = 0;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ours = () => section.getAnimations({ subtree: true }).filter((a) => (a as CSSAnimation).animationName?.startsWith('fx-idx-'));
  const sync = () => {
    const all = ours();
    const spin = all.find((a) => (a as CSSAnimation).animationName === 'fx-idx-spin');
    const sat = all.find((a) => (a as CSSAnimation).animationName === 'fx-idx-sat');
    const t = spin?.currentTime, c = sat?.currentTime;
    if (spin && sat && typeof t === 'number' && typeof c === 'number') {
      if (Math.abs(t - c) > 30) sat.currentTime = t;
      if (sat.playState !== spin.playState) { if (spin.playState === 'paused') sat.pause(); else sat.play(); }
    }
  };
  const apply = () => {
    const run = visible && !document.hidden && !reduce.matches;
    section.toggleAttribute('data-fx-idx-paused', !run);
    for (const a of ours()) { if (run) a.play(); else a.pause(); }
    clearInterval(timer);
    if (run) { sync(); timer = window.setInterval(sync, 500); }
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; apply(); }, { rootMargin: '100px 0px' });
  io.observe(section);
  document.addEventListener('visibilitychange', apply);
  reduce.addEventListener('change', apply);
  return () => { io.disconnect(); clearInterval(timer); document.removeEventListener('visibilitychange', apply); reduce.removeEventListener('change', apply); };
}
