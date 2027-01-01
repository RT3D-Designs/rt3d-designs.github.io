// Bag tag shapes (2026-11-03), shared by Tag Studio and the customer bag-tag designer.
// A tag is two flat layers: the backing (filament 1) and the raised letters and emotes on top (filament 2).
// Both are drawn as pictures (white on black, in mm through a scaled canvas), then traced into closed parts by the
// shared engine (Engine.traceToMesh), exactly like the bumper names, just flat instead of wrapped.
//  - name-shaped: the backing is the name grown outwards by a margin (the letters' picture stamped round in rings),
//    plus a tab at the left for the ring hole or strap slot (like the user's LAILA tag)
//  - fixed shapes: luggage tag, rectangle, round, shield, heart, with up to two lines and a raised rim
// Attachments: key (5 mm hole for a split keyring), clip (8 mm, carabiner), tie (4 mm, cable tie), slot (strap slot),
// loop (built-in TPU strap with a mushroom stud that pops through a hole near its root). The loop is Frank's coupon design
// (Fusion doc Bag_Tag_TPU_Loop): buyers can't pick it until the print is proven (LOOP_READY in app.js and designer.js).
"use strict";

const Tags = (() => {
  const SIZES = { S: { len: 70, cap: 11, h: 38, d: 50 }, M: { len: 100, cap: 15, h: 52, d: 64 }, L: { len: 130, cap: 19, h: 66, d: 80 } };
  const HOLES = { key: 5, clip: 8, tie: 4 };
  const T_BACK = 2.4, T_FRONT = 1.2;               // backing thickness, raised letters (mm)
  // the built-in loop, from Frank's coupon (hole_d is the middle size until the test print picks one)
  const LOOP = { len: 110, w: 12, rootR: 3, holeInset: 10, holeD: 5, studInset: 6, neckD: 5, neckH: 2.6, headD: 8, headRim: 0.8, tipD: 5 };
  // ---- shapes drawn with Canva (2026-12-26): outlines in a 1000 x 1000 box, y down, a = width / height ----
  const canva = {"bone":{"a":1.805,"p":[124,-1,172,2,229,46,248,73,271,126,299,236,334,255,366,250,685,253,703,230,716,161,735,103,779,34,812,9,844,-3,873,-1,917,25,944,57,971,111,988,161,998,236,998,310,990,374,975,425,949,483,947,500,951,523,985,609,997,684,998,776,983,856,955,927,924,969,885,996,838,1002,790,978,758,939,723,862,701,770,685,753,322,751,299,770,281,851,261,905,210,976,166,1001,134,1003,76,972,41,925,22,886,7,833,-1,782,-1,684,5,638,19,586,48,523,53,500,48,477,21,420,6,368,-1,310,-1,230,9,161,37,86,76,28]},"paw":{"a":1.051,"p":[309,0,361,0,398,14,457,47,498,54,543,47,605,12,643,-1,688,-2,721,9,758,38,782,74,809,164,836,207,866,230,948,265,974,293,993,328,1001,363,1002,398,991,449,957,508,906,551,883,586,873,617,871,691,863,738,833,812,803,857,755,908,699,948,636,978,532,1002,465,1002,413,993,316,958,234,900,197,859,148,773,133,723,127,617,115,582,94,551,48,513,32,492,7,441,-1,406,-1,371,6,336,22,300,66,258,137,230,168,207,191,172,212,94,234,51,268,18]},"cat":{"a":1.043,"p":[105,0,146,1,205,31,273,88,358,180,371,185,479,166,532,166,637,184,740,78,820,17,861,1,884,-2,903,1,925,17,946,51,961,117,960,273,939,402,965,453,989,516,1002,578,1002,656,997,695,975,762,952,809,918,852,850,908,768,954,652,989,551,1002,412,998,288,972,187,928,146,903,89,855,52,809,16,734,3,676,-2,602,16,508,65,402,43,281,43,121,48,86,71,27,86,10]},"fish":{"a":1.675,"p":[394,-1,440,5,505,43,588,44,609,58,631,98,634,160,639,180,729,325,738,333,755,325,812,230,843,191,903,129,960,96,982,97,993,108,1001,144,1001,211,994,289,974,402,948,489,945,510,973,608,994,727,1002,809,1001,871,994,897,982,908,960,909,929,896,892,870,815,793,760,715,745,709,735,716,684,820,652,868,612,913,563,955,517,980,465,996,385,1002,292,976,228,936,157,869,97,789,40,686,18,634,4,582,-1,510,7,464,25,406,55,338,97,268,161,186,212,138,249,114,317,40,345,20]},"lovely":{"a":1.157,"p":[215,0,294,-1,366,21,423,56,502,134,577,61,638,21,713,-2,800,3,860,28,903,61,952,122,982,183,993,223,1002,288,994,393,966,493,925,590,862,694,762,819,702,879,642,929,551,987,502,1002,449,987,355,926,272,853,191,764,125,673,69,576,30,480,7,393,-2,314,6,231,24,170,57,108,101,57,162,16]},"puffy":{"a":1.342,"p":[459,0,524,-2,595,16,656,52,711,103,755,168,782,229,806,315,818,402,874,437,905,464,940,507,966,553,987,612,998,667,1001,717,994,776,984,822,956,886,933,922,898,958,850,987,799,1002,724,1002,483,966,415,971,248,1002,207,1002,146,985,105,959,61,913,30,858,12,808,0,749,-2,680,13,598,37,534,92,456,174,397,187,306,200,251,235,170,269,117,303,78,350,40,405,13]},"pointstar":{"a":1.034,"p":[500,0,537,10,560,34,674,301,689,308,956,341,978,355,995,379,1001,410,996,437,977,467,813,613,781,648,784,686,831,923,824,962,796,992,770,1002,730,997,500,855,274,993,252,1002,219,1000,200,990,180,969,171,950,169,927,217,670,217,648,201,628,15,460,-1,425,0,391,19,358,52,337,256,315,322,303,334,287,437,38,463,10]},"petals":{"a":0.925,"p":[477,0,523,-1,585,14,627,39,649,64,666,103,671,142,666,185,643,267,646,274,712,219,750,195,804,174,854,170,892,181,940,214,979,267,993,299,1002,338,995,391,981,417,959,438,896,476,794,505,915,546,948,566,987,605,1001,641,1001,680,985,733,965,769,936,801,904,826,869,840,831,844,796,838,754,820,715,795,646,735,667,833,667,890,655,925,632,957,604,978,550,997,508,1002,454,997,408,983,375,961,349,929,334,883,333,843,357,744,354,737,281,798,242,823,192,841,165,845,138,841,92,822,46,779,15,729,-1,665,12,614,54,568,119,533,214,505,131,484,88,467,52,445,15,406,4,381,-1,345,9,299,37,246,65,212,100,187,131,174,169,169,212,177,254,195,358,273,333,167,333,117,345,78,365,48,392,27,431,9]},"cloudy":{"a":1.547,"p":[478,0,541,-2,580,14,615,42,645,79,688,168,748,155,793,166,838,198,877,256,892,291,905,345,912,399,912,443,949,488,969,522,986,567,998,626,1001,680,994,749,975,814,943,874,892,917,844,932,803,928,755,909,717,958,675,990,646,1002,589,1002,535,976,475,911,430,952,398,971,366,982,325,981,261,949,217,902,150,914,102,899,64,868,31,818,12,768,3,729,-2,631,7,567,35,498,70,453,124,415,145,320,161,281,185,246,217,214,252,196,283,190,331,199,363,113,400,54,443,15]},"softstar":{"a":1.047,"p":[476,0,509,-2,532,3,558,15,578,35,693,265,742,276,914,294,964,322,994,369,1001,412,985,467,818,647,847,831,851,906,844,933,828,962,801,985,772,999,700,999,498,888,296,997,243,1003,217,999,195,988,159,949,144,902,145,867,173,694,176,649,25,490,2,447,-2,424,1,369,17,337,49,308,105,289,255,276,303,265,405,51,431,19]},"daisy":{"a":0.992,"p":[471,0,521,-1,571,15,612,46,645,89,710,72,737,71,780,84,815,106,846,138,867,180,878,226,873,272,929,299,965,332,990,375,1000,418,1000,441,986,494,935,567,960,609,975,655,973,701,950,759,925,793,892,817,842,836,792,842,770,908,741,950,703,980,653,997,622,1001,575,992,544,977,498,942,448,981,409,996,371,1001,317,989,274,966,243,935,221,893,208,839,197,834,154,834,89,806,48,762,26,709,27,636,39,605,64,567,30,529,10,494,-3,437,0,398,15,356,35,328,69,297,122,272,119,211,139,154,181,106,236,77,278,71,351,89,378,52,405,26,432,11]},"hexagon":{"a":1.142,"p":[292,0,708,-2,762,15,783,35,801,61,972,407,1000,484,1001,516,995,545,815,907,786,957,754,987,722,999,698,1002,295,1002,249,988,221,965,196,926,13,561,-1,516,2,467,83,297,209,53,242,18]},"moon":{"a":0.901,"p":[532,0,582,-2,603,3,629,23,637,46,627,76,574,138,544,186,523,236,505,304,506,407,521,468,553,540,612,621,671,675,713,704,823,755,970,786,988,798,1001,825,993,856,972,878,928,909,869,940,755,981,637,1002,527,1002,414,981,300,940,207,883,129,814,63,726,16,620,-2,529,3,433,29,338,88,232,158,152,241,92,325,49,430,15]},"rainbow":{"a":1.378,"p":[484,0,545,3,606,17,665,42,703,67,787,145,839,216,874,281,910,364,952,493,987,676,1001,818,1001,911,989,956,971,982,952,996,926,1002,906,998,861,970,839,966,810,970,745,1002,719,997,700,985,684,965,671,933,655,831,640,769,607,680,558,617,532,601,500,594,465,602,435,622,413,647,390,684,368,738,351,796,328,938,313,970,294,990,268,1001,248,1001,190,970,161,966,132,973,94,997,68,1002,34,987,14,960,-1,911,-1,813,22,604,38,524,66,427,95,347,127,276,161,216,210,149,277,81,326,48,381,22]},"tulip":{"a":0.98,"p":[480,0,520,-2,545,5,574,20,607,51,649,116,672,173,689,237,701,251,717,245,758,181,799,135,844,106,889,96,930,108,962,141,988,201,1002,277,1002,442,993,522,963,651,916,763,848,857,775,920,676,972,553,1002,447,1001,332,974,242,928,162,863,101,783,52,683,19,570,2,446,-2,333,11,213,29,161,60,120,86,103,115,96,168,110,235,169,287,245,303,252,312,241,342,141,385,65,430,20,455,5]},"mushroom":{"a":1.086,"p":[442,0,550,-2,637,15,734,54,817,109,896,190,949,273,985,367,1001,461,997,504,982,542,960,567,928,585,860,596,687,572,684,582,716,680,738,789,738,836,728,879,698,931,655,968,588,992,522,1002,439,997,367,979,317,947,280,898,262,840,261,781,277,699,313,586,312,574,302,570,191,591,137,595,76,585,46,570,18,539,6,512,-1,469,9,387,36,307,74,234,144,147,223,81,284,46,363,15]},"arch":{"a":0.745,"p":[449,0,537,-2,600,6,707,32,771,58,817,84,880,131,923,175,964,236,992,313,1002,400,1002,949,992,978,966,995,746,1002,54,998,24,992,4,975,-2,949,-2,371,19,265,51,207,82,167,120,131,180,86,239,54,312,27,380,10]},"ticket":{"a":1.59,"p":[90,-1,900,-3,933,8,954,27,982,69,997,122,1002,165,1001,340,993,361,963,383,943,410,926,457,922,505,926,543,940,582,963,614,993,634,1001,649,1001,835,996,888,985,926,967,960,946,982,900,1002,110,1003,77,994,47,974,23,941,2,878,-2,835,-1,660,5,638,37,617,65,574,78,527,78,479,70,437,57,407,37,380,7,361,0,348,-1,165,10,92,27,53,54,20]},"butterfly":{"a":1.249,"p":[82,0,114,-1,160,14,242,73,281,112,325,167,364,229,395,290,412,300,425,294,454,257,490,243,536,250,556,264,578,293,588,297,601,293,653,204,712,121,761,71,837,16,886,-1,915,-2,949,12,974,35,986,53,997,86,1002,151,990,229,968,318,933,420,903,482,862,527,814,555,805,571,810,592,843,623,870,661,884,694,893,735,893,792,884,841,863,898,833,947,797,981,765,996,735,1000,693,988,663,965,637,931,613,882,581,792,565,781,552,787,523,821,503,826,480,822,443,784,425,784,417,796,383,894,366,927,333,969,297,992,252,1000,232,996,199,980,163,945,133,890,117,849,107,800,104,755,112,706,124,673,154,627,193,592,197,567,186,553,150,535,121,512,75,441,29,310,9,229,-1,159,-1,106,13,53,39,19]},"crown":{"a":1.367,"p":[480,0,524,2,544,17,565,47,579,102,579,167,661,367,673,383,690,373,831,228,839,214,857,153,888,116,912,106,939,107,966,124,990,158,998,186,1001,228,990,274,962,316,955,335,914,758,916,781,940,828,943,912,931,958,912,985,891,997,861,1002,126,1002,92,989,65,953,56,921,57,833,81,781,82,767,41,340,34,316,9,279,-1,247,-1,191,9,158,30,126,58,107,85,106,112,118,143,158,157,214,165,228,306,374,323,381,337,358,416,172,421,79,429,54,452,19]},"sun":{"a":0.979,"p":[484,-1,523,1,557,35,581,91,597,175,608,186,623,182,674,132,735,94,778,83,810,94,828,119,829,168,810,228,777,295,779,309,792,314,867,300,943,302,968,310,986,323,998,340,1002,361,994,389,962,425,918,457,849,488,842,498,849,516,925,554,962,582,994,618,1001,653,996,670,983,684,943,702,892,707,792,690,779,698,779,716,803,761,829,835,829,881,818,902,803,914,781,921,738,911,685,878,624,820,609,815,598,825,581,909,557,965,530,993,502,1001,473,993,449,968,423,910,405,825,394,816,380,820,323,875,269,910,226,921,194,909,175,881,175,839,189,786,225,712,222,696,208,690,104,707,47,699,13,681,-2,646,9,614,39,581,93,543,151,516,160,502,151,488,90,459,54,435,18,403,-1,365,1,347,10,330,32,312,75,300,133,300,208,316,222,312,227,295,193,228,175,168,175,126,186,101,201,90,219,84,254,89,323,129,380,183,395,186,406,175,416,112,438,46,459,16]},"shell":{"a":1.11,"p":[474,0,519,-1,573,19,616,57,655,110,724,98,754,101,785,113,820,136,840,159,863,200,875,250,879,307,931,337,964,371,986,409,1001,455,1001,511,993,545,968,602,942,645,891,707,836,763,771,815,709,856,703,867,700,928,685,962,655,988,614,1001,389,1002,358,995,331,981,313,962,301,939,291,860,191,785,87,682,28,595,10,553,-1,508,-1,462,15,405,33,375,58,347,122,307,125,242,133,208,147,178,176,140,215,113,249,101,300,101,348,108,379,63,409,30,437,13]},"bear":{"a":1.096,"p":[139,0,186,-2,230,11,273,40,314,92,325,98,460,71,529,70,599,79,679,99,721,48,752,22,785,6,821,-2,858,-1,901,12,938,36,961,60,990,108,1002,156,1001,212,991,252,971,292,931,344,960,432,975,500,980,560,975,624,953,716,928,772,898,821,865,861,781,928,704,966,599,993,485,1002,361,984,259,948,182,900,119,840,87,796,65,752,32,652,24,596,25,520,41,436,73,344,36,298,12,256,-1,204,-2,168,10,112,44,54,80,23]},"bunny":{"a":0.769,"p":[245,0,292,3,326,14,353,30,388,66,410,102,431,155,448,244,450,300,459,310,481,314,519,314,541,304,557,182,578,116,599,76,648,25,704,3,738,-1,773,3,803,12,833,28,869,73,882,112,881,178,860,261,812,383,911,462,969,538,997,617,1002,660,997,706,985,746,958,799,893,873,854,902,798,934,691,975,597,994,502,1001,386,991,283,967,180,923,107,873,47,809,17,756,-2,693,-2,627,21,551,73,475,122,429,178,393,186,380,137,261,119,198,114,122,120,89,137,55,163,28,198,10]}};
  // the outline as a Path2D, stretched to the box x, y, w, h
  function canvaPath(name, x, y, w, h) {
    const q = canva[name].p, p = new Path2D();
    for (let i = 0; i < q.length; i += 2) p[i ? "lineTo" : "moveTo"](x + q[i] / 1000 * w, y + q[i + 1] / 1000 * h);
    p.closePath(); return p;
  }
  // pet tags (2026-12-26): two small sizes, sold as their own product
  const PET_SIZES = { S: { len: 40, cap: 8, h: 26, d: 34 }, L: { len: 52, cap: 10, h: 34, d: 44 } };
  const sizeOf = t => t.p ? PET_SIZES[t.z] || PET_SIZES.L : SIZES[t.z] || SIZES.M;
  // the new shapes. art: the outline; wide: sized by its length (else by its height); k: that size's factor;
  // box: where the words go, as fractions of the shape; strap: a built-in loop leaves from the left (else the top);
  // hole: its usual place is inside the left end (else in a tab on top)
  const ART = {
    cloud: { art: "cloudy", k: 1.05, box: [0.14, 0.36, 0.72, 0.46] }, star: { art: "softstar", k: 1.22, box: [0.27, 0.4, 0.46, 0.34] },
    flower: { art: "daisy", k: 1.14, box: [0.18, 0.3, 0.64, 0.4] }, hexagon: { art: "hexagon", k: 1.02, box: [0.14, 0.24, 0.72, 0.52] },
    arch: { art: "arch", k: 1.18, box: [0.1, 0.34, 0.8, 0.52] }, ticket: { art: "ticket", wide: 1, k: 0.92, box: [0.22, 0.17, 0.68, 0.66], strap: 1, hole: 1 },
    bone: { art: "bone", wide: 1, k: 1, box: [0.13, 0.29, 0.74, 0.42], strap: 1, rim: 0 }, paw: { art: "paw", k: 1.12, box: [0.2, 0.47, 0.6, 0.31] },
    cat: { art: "cat", k: 1.1, box: [0.13, 0.4, 0.74, 0.42] }, fish: { art: "fish", wide: 1, k: 1, box: [0.09, 0.3, 0.6, 0.42], strap: 1 },
  };
  const PET_SHAPES = ["bone", "paw", "cat", "fish", "round", "heart"];
  const LABELS = {
    shapes: { name: "Name-shaped", luggage: "Luggage tag", rect: "Rectangle", round: "Round", shield: "Shield", heart: "Heart", cloud: "Cloud", star: "Star", flower: "Flower", hexagon: "Hexagon", arch: "Arch", ticket: "Ticket", bone: "Bone", paw: "Paw", cat: "Cat", fish: "Fish" },
    attach: { hole: "Round hole", slot: "Strap slot", loop: "Built-in TPU loop" },
  };
  // the three old hole choices still read (old codes and saved jobs), they just aren't offered any more
  for (const [k, v] of [["key", "Keyring hole"], ["clip", "Clip hole"], ["tie", "Cable-tie hole"]]) Object.defineProperty(LABELS.attach, k, { value: v });
  const HOLE_D = { min: 3, max: 10, usual: 5 };
  const holeD = t => Math.min(HOLE_D.max, Math.max(HOLE_D.min, +t.d || HOLES[t.a] || (t.p ? 4 : HOLE_D.usual)));
  const MAX_CHARMS = 6;
  const HEART = "M12 21.2C7.4 17.6 2.5 13.6 2.5 8.9 2.5 5.9 4.8 3.6 7.6 3.6c1.8 0 3.4.9 4.4 2.4 1-1.5 2.6-2.4 4.4-2.4 2.8 0 5.1 2.3 5.1 5.3 0 4.7-4.9 8.7-9.5 12.3z";

  const canvasMm = (wmm, hmm, cell) => {
    const c = document.createElement("canvas"); c.width = Math.ceil(wmm / cell); c.height = Math.ceil(hmm / cell);
    const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff";
    g.scale(1 / cell, 1 / cell);                                   // draw in mm from here on
    return { c, g };
  };
  const measure = (text, font, em, gap) => Engine.drawText(document.createElement("canvas").getContext("2d"), text, font, em, gap, 0, 0, true);
  // the slot / hole shapes, as Path2D in mm
  const circlePath = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; };
  const roundRect = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); return p; };
  // what the attachment needs: a tab size and the cut-out (centred on (0, 0); vertical = slot runs up/down)
  function attachment(a, cap, vertical = true, d = HOLE_D.usual) {
    if (a === "loop") return { w: 0, h: LOOP.w + 2 * LOOP.rootR, loop: true };
    if (a !== "slot") { const r = d / 2 + 3.4; return { w: r * 2, h: r * 2, tab: (x, y) => circlePath(x, y, r), cut: (x, y) => circlePath(x, y, d / 2), loop: false }; }
    const len = Math.min(26, Math.max(14, cap * 1.6)), sw = 4.6;
    const [w, h] = vertical ? [sw + 7.5, len + 7.5] : [len + 7.5, sw + 7.5];
    return { w, h, tab: (x, y) => roundRect(x - w / 2, y - h / 2, w, h, 5), cut: (x, y) => vertical ? roundRect(x - sw / 2, y - len / 2, sw, len, sw / 2) : roundRect(x - len / 2, y - sw / 2, len, sw, sw / 2), loop: a === "loop" };
  }
  // the strap on the backing, running left (or up) from its root at (x, y), flared into the tag so the root doesn't tear.
  // Returns where the stud goes.
  function drawStrap(g, x, y, up, inset) {
    const { len, w, rootR: r, holeInset, holeD, studInset } = LOOP, hw = w / 2, p = new Path2D();
    p.moveTo(inset, -hw - r); p.lineTo(0, -hw - r); p.quadraticCurveTo(0, -hw, -r, -hw); p.lineTo(-len + hw, -hw);
    p.arc(-len + hw, 0, hw, -Math.PI / 2, Math.PI / 2, true);
    p.lineTo(-r, hw); p.quadraticCurveTo(0, hw, 0, hw + r); p.lineTo(inset, hw + r); p.closePath();
    g.save(); g.translate(x, y); if (up) g.rotate(Math.PI / 2);
    g.fill(p);
    g.globalCompositeOperation = "destination-out"; g.fill(circlePath(-holeInset, 0, holeD / 2));
    g.restore();
    return up ? { x, y: y - len + studInset } : { x: x - len + studInset, y };
  }
  // the stud, standing on the strap (it starts a little inside the strap so the two fuse), as a closed mesh
  function studMesh(x, y) {
    const { neckD, neckH, headD, headRim, tipD } = LOOP, under = (headD - neckD) / 2, lead = (headD - tipD) / 2, n = 48;
    const z0 = T_BACK + neckH, ring = [[neckD / 2, T_BACK - 0.4], [neckD / 2, z0], [headD / 2, z0 + under], [headD / 2, z0 + under + headRim], [tipD / 2, z0 + under + headRim + lead]];
    const verts = [x, y, ring[0][1], x, y, ring[ring.length - 1][1]], tris = [], at = (i, j) => 2 + i * n + ((j + n) % n);
    for (const [r, z] of ring) for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; verts.push(x + r * Math.cos(a), y + r * Math.sin(a), z); }
    for (let j = 0; j < n; j++) {
      tris.push(0, at(0, j + 1), at(0, j), 1, at(ring.length - 1, j), at(ring.length - 1, j + 1));
      for (let i = 0; i < ring.length - 1; i++) tris.push(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i + 1, j));
    }
    return { verts, tris, top: ring[ring.length - 1][1] };
  }
  // grow a white picture outwards by r mm (stamping it round in rings): the name-shaped tag's outline
  function grow(src, dst, rPx) {
    const g = dst.getContext("2d"); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighten";
    for (let rr = rPx; rr > 0; rr -= Math.max(1.5, rPx / 5)) {
      const n = Math.max(12, Math.ceil(Math.PI * 2 * rr / 1.5));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.drawImage(src, Math.cos(a) * rr, Math.sin(a) * rr); }
    }
    g.drawImage(src, 0, 0); g.restore();
  }
  // The spine through the middle of a name-shaped backing (so a space or an icon never leaves a loose piece) is kept
  // inside the backing's own reach: on each row between its leftmost and rightmost dot, and on each column between its
  // top and bottom dot. The name's measured width can start before a script capital's first stroke, or run past a
  // capital's last, and the spine's square end then stuck out of the outline as a spike (the user's FREYA, 2026-11-21).
  function spineInside(dst, src) {
    const w = dst.width, h = dst.height, g = dst.getContext("2d", { willReadFrequently: true });
    const img = g.getImageData(0, 0, w, h), d = img.data, s = src.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const r0 = new Int32Array(h).fill(w), r1 = new Int32Array(h).fill(-1), c0 = new Int32Array(w).fill(h), c1 = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4] > 127) { if (x < r0[y]) r0[y] = x; r1[y] = x; if (y < c0[x]) c0[x] = y; c1[x] = y; }
    for (let y = 0; y < h; y++) for (let x = r0[y]; x <= r1[y]; x++) {
      const i = (y * w + x) * 4; if (s[i] > d[i] && y >= c0[x] && y <= c1[x]) { d[i] = d[i + 1] = d[i + 2] = s[i]; d[i + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
  }
  function shapePath(shape, w, h) {
    if (ART[shape]) return canvaPath(ART[shape].art, 0, 0, w, h);
    if (shape === "round") return circlePath(w / 2, h / 2, w / 2);
    if (shape === "rect") return roundRect(0, 0, w, h, Math.min(w, h) * 0.14);
    if (shape === "luggage") {
      const p = new Path2D(), c = h * 0.28, r = Math.min(w, h) * 0.12;
      p.moveTo(c, 0); p.lineTo(w - r, 0); p.quadraticCurveTo(w, 0, w, r); p.lineTo(w, h - r); p.quadraticCurveTo(w, h, w - r, h);
      p.lineTo(c, h); p.lineTo(0, h - c); p.lineTo(0, c); p.closePath(); return p;
    }
    if (shape === "shield") {
      const p = new Path2D();
      p.moveTo(w * 0.5, 0); p.quadraticCurveTo(w * 0.78, h * 0.08, w, h * 0.08); p.lineTo(w, h * 0.45);
      p.quadraticCurveTo(w * 0.95, h * 0.82, w * 0.5, h); p.quadraticCurveTo(w * 0.05, h * 0.82, 0, h * 0.45); p.lineTo(0, h * 0.08);
      p.quadraticCurveTo(w * 0.22, h * 0.08, w * 0.5, 0); p.closePath(); return p;
    }
    const p = new Path2D(); p.addPath(new Path2D(HEART), new DOMMatrix().scale(w / 19.2, h / 17.6).translate(-2.4, -3.6)); return p;   // heart
  }
  // Where the strap slot and the charms may go. The slot always sits just outside the shape, on whichever side it was
  // dragged towards; a charm can hang over the edge a little but never leave the tag (RT, 2026-12-26). Worked out on a
  // coarse picture of the body alone. Positions are mm from the tag's middle, y down.
  function keepOn(tag, S, w, h, line, em, margin, cap, charms, at) {
    const c = 0.5, R = Math.max(w, h) / 2 + 45, body = canvasMm(2 * R, 2 * R, c);
    if (tag.s === "name") {
      Engine.drawText(body.g, line.x, line.font, em, 0.3, R, R);
      const out = canvasMm(2 * R, 2 * R, c); grow(body.c, out.c, margin / c); body.c = out.c;
    } else { body.g.translate(R - w / 2, R - h / 2); body.g.fill(shapePath(tag.s, w, h)); }
    const n = body.c.width, data = body.c.getContext("2d").getImageData(0, 0, n, body.c.height).data;
    const on = (x, y) => { const i = Math.round((x + R) / c), j = Math.round((y + R) / c); return i >= 0 && j >= 0 && i < n && j < body.c.height && data[(j * n + i) * 4] > 127; };
    for (const q of charms) {
      const reach = q.size * 0.2;
      for (let k = 0; k < 400; k++) {
        const d = Math.hypot(q.x, q.y); if (d < 0.6) break;
        const ux = -q.x / d, uy = -q.y / d; if (on(q.x, q.y) || on(q.x + ux * reach, q.y + uy * reach)) break;
        q.x += ux * 0.5; q.y += uy * 0.5;
      }
    }
    if (!at) return null;
    const d = Math.hypot(at.x, at.y), ux = d < 1 ? at.dx : at.x / d, uy = d < 1 ? at.dy : at.y / d;
    const att = attachment("slot", S.cap, Math.abs(ux) / w >= Math.abs(uy) / h, 0);
    const sw = att.w - 7.5 + 4.4, sh = att.h - 7.5 + 4.4;          // the cut, with a little solid wall round it
    const hits = t => { for (let y = -sh / 2; y <= sh / 2; y += 0.8) for (let x = -sw / 2; x <= sw / 2; x += 0.8) if (on(ux * t + x, uy * t + y)) return true; return false; };
    let t = R - 15; while (t > 0 && !hits(t - 0.4)) t -= 0.4;
    return { x: ux * t, y: uy * t, att };
  }
  // where the text goes on a fixed shape (x, y, w, h in mm)
  function textBox(shape, w, h, att) {
    if (ART[shape]) { const [x, y, bw, bh] = ART[shape].box; return { x: w * x, y: h * y, w: w * bw, h: h * bh }; }
    if (shape === "luggage" || shape === "rect") { const x0 = att.w + 6; return { x: x0, y: h * 0.12, w: w - x0 - 5, h: h * 0.76 }; }
    if (shape === "round") return { x: w * 0.16, y: h * 0.25, w: w * 0.68, h: h * 0.5 };
    if (shape === "shield") return { x: w * 0.16, y: h * 0.18, w: w * 0.68, h: h * 0.46 };
    return { x: w * 0.2, y: h * 0.2, w: w * 0.6, h: h * 0.36 };     // heart
  }

  // the picture shrunk by r mm all round (growing its negative): an even rim for any outline
  function shrink(pic, cell, r) {
    const flip = src => { const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "difference"; g.drawImage(src, 0, 0); return c; };
    const neg = flip(pic), big = document.createElement("canvas"); big.width = pic.width; big.height = pic.height;
    const g = big.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, big.width, big.height); grow(neg, big, r / cell);
    return flip(big);
  }
  // How far the text on a fixed shape can grow (1 = not at all, up to 3): the biggest scale at which every letter still
  // sits inside the rim with a little clear space, and clear of the hole or slot. Tested on a coarse picture.
  function roomToGrow(shape, w, h, box, drawLines, pet) {
    const cell = 0.4, m = pet ? 2.4 : 5.4;       // the rim's inner edge is 4 mm in from the outline; keep 1.4 mm clear of it
    let room = canvasMm(w, h, cell);
    if (ART[shape]) {
      room.g.fill(shapePath(shape, w, h));
      const inner = shrink(room.c, cell, pet ? 2.4 : 4.6); room = canvasMm(w, h, cell); room.g.setTransform(1, 0, 0, 1, 0, 0); room.g.drawImage(inner, 0, 0); room.g.scale(1 / cell, 1 / cell);
    } else {
      room.g.save(); room.g.translate(w / 2, h / 2); room.g.scale((w - 2 * m) / w, (h - 2 * m) / h); room.g.translate(-w / 2, -h / 2);
      room.g.fill(shapePath(shape, w, h)); room.g.restore();
    }
    if (shape === "luggage" || shape === "rect") { room.g.fillStyle = "#000"; room.g.fillRect(0, 0, box.x, h); }
    const R = room.g.getImageData(0, 0, room.c.width, room.c.height).data;
    const fits = k => {
      const t = canvasMm(w, h, cell); drawLines(t.g, k, 0, 0);
      const a = t.g.getImageData(0, 0, t.c.width, t.c.height).data;
      for (let i = 0; i < a.length; i += 4) if (a[i] > 100 && R[i] < 200) return false;
      return true;
    };
    if (!fits(1.02)) return 1;
    if (fits(3)) return 3;
    let lo = 1.02, hi = 3;
    for (let n = 0; n < 9; n++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
    return lo;
  }

  // a charm's picture: one of the Canva shapes ("@paw") or an emote, size mm across, turned a degrees, middle at (x, y)
  function drawCharm(g, e, x, y, size, a) {
    g.canvas.rt3dCharm = true;                   // a charm's picture, not part of the words
    g.save(); g.translate(x, y); if (a) g.rotate(-a * Math.PI / 180);
    if (e[0] === "@") {
      const c = canva[e.slice(1)];
      if (c) { const w = c.a >= 1 ? size : size * c.a, h = c.a >= 1 ? size / c.a : size; g.fill(canvaPath(e.slice(1), -w / 2, -h / 2, w, h)); }
    } else Emotes.draw(g, e, -size / 2, -size / 2, size);
    g.restore();
  }
  // where the charms are: [emote, x, y, size, turn], x and y from the tag's middle (y up), all as percent of its length
  const charmsOf = tag => { const S = sizeOf(tag); return (tag.ch || []).slice(0, MAX_CHARMS).map(([e, x, y, s, a]) => ({ e: String(e), x: x * S.len / 100, y: -y * S.len / 100, size: Math.min(S.len * 0.6, Math.max(5, s * S.len / 100)), a: a || 0 })); };

  // tag: { s, z, c, k, a, b, l: [{ x, font }], d, h, ch, p }  (font = engine font string, e.g. "Arial Black" or "700|Outfit";
  // b = text size on the fixed shapes: 0 or missing standard, 1 bigger, 2 biggest that fits
  // d = hole diameter mm; h = [x, y] where the hole or slot was moved to (percent of the length from the middle, y up);
  // ch = charms; p = 1 for a pet tag)
  // returns { back, front, cell, w, h, cx, cy (mm: the tag's own middle, whatever hangs off it), warn: [...], loop,
  //   fit (how far the text could grow, 1 = no room), hole: { x, y, r } from the middle (y down) or null }
  function layout(tag, cell) {
    const S = sizeOf(tag), warn = [], gap = 0.3, pad = 1.5;
    const lines = tag.l.filter(l => l.x && l.x.trim());
    const named = tag.s === "name", art = ART[tag.s], d = holeD(tag);
    let w, h, box, em, tw, margin, cap, line, path;
    if (named) {
      line = lines[0] || { x: "NAME", font: "Arial Black" };
      em = S.cap / 0.72; tw = measure(line.x, line.font, em, gap);
      margin = Math.max(2.6, S.cap * 0.24);
      const att = attachment(tag.a, S.cap, true, d), avail = S.len - 2 * margin - att.w * 0.7;
      if (tw > avail) { em *= avail / tw; tw = avail; }
      cap = em * 0.72;
      if (cap < (tag.p ? 4.5 : 6)) warn.push(`"${line.x}" is long for this size: the letters come out ${cap.toFixed(1)} mm tall. Try a bigger size.`);
      w = tw + 2 * margin; h = Math.max(cap * 1.45 + 2 * margin, att.loop ? att.h : 0);
    } else if (art) {
      const c = canva[art.art];
      if (art.wide) { w = S.len * art.k; h = w / c.a; } else { h = S.d * art.k; w = h * c.a; }
    } else {
      w = tag.s === "luggage" || tag.s === "rect" ? S.len : tag.s === "shield" ? S.d * 0.86 : tag.s === "heart" ? S.d * 1.08 : S.d;
      h = tag.s === "luggage" || tag.s === "rect" ? S.h : S.d;
    }
    const sideways = named || tag.s === "luggage" || tag.s === "rect" || !!(art && art.strap);     // the strap leaves from the left
    const topTab = !named && !(tag.s === "luggage" || tag.s === "rect" || (art && art.hole));       // the hole sits in a tab on top
    let att = attachment(tag.a, S.cap, named || !topTab, d);
    // where the hole or slot is, from the middle of the tag (mm, y down)
    let at = null;
    if (!att.loop) {
      if (Array.isArray(tag.h)) at = { x: tag.h[0] * S.len / 100, y: -tag.h[1] * S.len / 100 };
      else if (named) at = { x: -w / 2 - att.w * 0.2, y: 0 };
      else if (topTab) at = { x: 0, y: -h / 2 - att.h * 0.12 };
      else at = { x: -w / 2 + att.w / 2 + 3.5, y: 0 };
    }
    const charms = charmsOf(tag), slot = tag.a === "slot";
    // (Array.isArray(tag.h): a moved slot keeps the direction it was dragged, never the distance)
    const kept = keepOn(tag, S, w, h, line, em, margin, cap, charms, slot ? { x: at.x, y: at.y, ...(!Array.isArray(tag.h) && topTab ? { x: 0, y: 0, dx: 0, dy: -1 } : !Array.isArray(tag.h) ? { x: 0, y: 0, dx: -1, dy: 0 } : { dx: -1, dy: 0 }) } : null);
    if (kept) { at = { x: kept.x, y: kept.y }; att = kept.att; }
    // the room everything needs, around the tag's middle
    let x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2;
    const need = (a, b, c, e) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, e); };
    if (at) need(at.x - att.w / 2, at.y - att.h / 2, at.x + att.w / 2, at.y + att.h / 2);
    for (const c of charms) { const r = c.size * 0.72 + 1.8; need(c.x - r, c.y - r, c.x + r, c.y + r); }
    if (att.loop) { if (sideways) need(-w / 2 - LOOP.len, -LOOP.w / 2 - LOOP.rootR, 0, LOOP.w / 2 + LOOP.rootR); else need(-LOOP.w / 2 - LOOP.rootR, -h / 2 - LOOP.len, LOOP.w / 2 + LOOP.rootR, 0); }
    const W = x1 - x0 + 2 * pad, H = y1 - y0 + 2 * pad, cx = pad - x0, cy = pad - y0;     // the middle, on the picture
    const back = canvasMm(W, H, cell), front = canvasMm(W, H, cell);

    // ---- the body and its words ----
    let fit = 1;
    if (named) {
      Engine.drawText(front.g, line.x, line.font, em, gap, cx, cy);
      grow(front.c, back.c, margin / cell);
      // a spine along the middle of the name, so spaces and emotes never leave a separate piece (it hides behind
      // the letters and shows only as a bridge across gaps)
      const sp = canvasMm(W, H, cell); sp.g.fillRect(cx - tw / 2, cy - cap * 0.22, tw, cap * 0.44);
      spineInside(back.c, sp.c);
    } else {
      const ox = cx - w / 2, oy = cy - h / 2;
      path = shapePath(tag.s, w, h);
      back.g.save(); back.g.translate(ox, oy); back.g.fill(path); back.g.restore();
      // raised rim, 1.4 mm wide, 2 mm in from the edge (rim: 0 leaves it off a shape too thin for one round the words)
      if (tag.p || (art && art.rim === 0)) { /* no rim */ } else if (art) {
        const body = canvasMm(W, H, cell); body.g.drawImage(back.c, 0, 0, body.c.width * cell, body.c.height * cell);
        const rim = canvasMm(W, H, cell); rim.g.setTransform(1, 0, 0, 1, 0, 0); rim.g.drawImage(shrink(body.c, cell, 1.9), 0, 0);
        rim.g.globalCompositeOperation = "difference"; rim.g.drawImage(shrink(body.c, cell, 3.3), 0, 0);
        front.g.save(); front.g.setTransform(1, 0, 0, 1, 0, 0); front.g.drawImage(rim.c, 0, 0); front.g.restore();
      } else {
        const inset = 2.6, sx = (w - 2 * inset) / w, sy = (h - 2 * inset) / h;
        front.g.save(); front.g.translate(cx, cy); front.g.scale(sx, sy); front.g.translate(-w / 2, -h / 2);
        front.g.strokeStyle = "#fff"; front.g.lineWidth = 1.4 / Math.min(sx, sy); front.g.lineJoin = "round"; front.g.stroke(path); front.g.restore();
      }
      // the text: a standard size that always fits its box, which tag.b makes bigger as far as the room inside the rim allows
      box = textBox(tag.s, w, h, slot ? { w: h * 0.2 } : !att.loop && !topTab && at && !Array.isArray(tag.h) ? att : { w: 0 });
      const caps = lines.length > 1 ? [box.h * (tag.p ? 0.4 : 0.42), box.h * (tag.p ? 0.36 : 0.28)] : [box.h * 0.5];
      const heights = lines.slice(0, 2).map((l, i) => {
        let e = caps[i] / 0.72; const t = measure(l.x, l.font, e, gap);
        const most = tag.p && i === 0 && lines.length > 1 ? box.w * 0.84 : box.w;     // a pet's name leaves the number the wider line
        if (t > most) e *= most / t;
        if (!tag.p && e * 0.72 < 5) warn.push(`"${l.x}" is long for this tag: try a bigger size or shorter text.`);
        return e;
      });
      // the lines as one block, k times the standard size, centred on the text box
      const spacing = box.h * 0.12;
      const drawLines = (g, k, x0, y0) => {
        const total = heights.reduce((s, e) => s + e * 0.72 * k, 0) + (heights.length > 1 ? spacing * k : 0);
        let y = y0 + box.y + box.h / 2 - total / 2;
        lines.slice(0, 2).forEach((l, i) => { const capH = heights[i] * 0.72 * k; Engine.drawText(g, l.x, l.font, heights[i] * k, gap, x0 + box.x + box.w / 2, y + capH / 2); y += capH + spacing * k; });
      };
      fit = heights.length ? roomToGrow(tag.s, w, h, box, drawLines, tag.p) : 1;
      // a pet tag is small, so its words are always as big as fits; under 3 mm tall they stop being readable
      if (tag.p) lines.slice(0, 2).forEach((l, i) => { if (heights[i] * 0.72 * fit < 3) warn.push(`"${l.x}" comes out very small: try the large size, a rounder shape or shorter text.`); });
      drawLines(front.g, tag.p || tag.b === 2 ? fit : tag.b === 1 ? 1 + (fit - 1) / 2 : 1, ox, oy);
    }

    // ---- charms: raised like the words, each on its own bit of backing, joined to the tag if it hangs off it ----
    for (const c of charms) {
      const one = canvasMm(W, H, cell); drawCharm(one.g, c.e, cx + c.x, cy + c.y, c.size, c.a);
      const plate = canvasMm(W, H, cell); grow(one.c, plate.c, 1.6 / cell);
      const A = plate.c.getContext("2d").getImageData(0, 0, plate.c.width, plate.c.height).data, B = back.c.getContext("2d").getImageData(0, 0, back.c.width, back.c.height).data;
      let shared = 0; for (let i = 0; i < A.length; i += 4) if (A[i] > 127 && B[i] > 127) shared++;
      back.g.save(); back.g.setTransform(1, 0, 0, 1, 0, 0); back.g.globalCompositeOperation = "lighten"; back.g.drawImage(plate.c, 0, 0); back.g.restore();
      if (shared * cell * cell < 12) { back.g.strokeStyle = "#fff"; back.g.lineWidth = 4; back.g.lineCap = "round"; back.g.beginPath(); back.g.moveTo(cx + c.x, cy + c.y); back.g.lineTo(cx, cy); back.g.stroke(); }
      // (bare: the workspace shows each charm as its own movable piece)
      if (!tag.bare) { front.g.save(); front.g.setTransform(1, 0, 0, 1, 0, 0); front.g.globalCompositeOperation = "lighten"; front.g.drawImage(one.c, 0, 0); front.g.restore(); }
    }

    // ---- the built-in loop: its root sits where the outline really is, so it never floats off or clips ----
    if (att.loop) {
      const flare = LOOP.w / 2 + LOOP.rootR, data = back.c.getContext("2d").getImageData(0, 0, back.c.width, back.c.height).data, cols = back.c.width, rows = back.c.height;
      const on = (i, j) => data[(j * cols + i) * 4] > 127;
      // along the strap's width, how far in from its side the tag starts: the nearest and the deepest of those
      let near = Infinity, far = -Infinity;
      const mid = (sideways ? cy : cx) / cell, half = (LOOP.w / 2) / cell, n = sideways ? cols : rows;
      for (let k = Math.max(0, Math.ceil(mid - half)); k <= Math.min((sideways ? rows : cols) - 1, Math.floor(mid + half)); k++) {
        for (let q = 0; q < n; q++) if (sideways ? on(q, k) : on(k, q)) { near = Math.min(near, q * cell); far = Math.max(far, q * cell); break; }
      }
      if (near === Infinity) near = far = sideways ? cx : cy;
      far = Math.min(far, sideways ? cx : cy);
      const inset = far - near + 2;
      const stud = sideways ? drawStrap(back.g, near, cy, false, inset) : drawStrap(back.g, cx, near, true, inset);
      // the strap itself carries no rim or charm
      return { back: back.c, front: front.c, cell, w: W, h: H, cx, cy, warn, loop: true, stud, fit, hole: null, charms };
    }

    // ---- the hole or slot: a tab round it wherever it is, joined to the tag, and cut through both layers ----
    const hx = cx + at.x, hy = cy + at.y, r = Math.min(att.w, att.h) / 2;
    back.g.strokeStyle = "#fff"; back.g.lineWidth = Math.min(att.w, att.h) * 0.62; back.g.lineCap = "round";
    back.g.beginPath(); back.g.moveTo(hx, hy); back.g.lineTo(cx, cy); back.g.stroke();
    back.g.fill(att.tab(hx, hy));
    const hit = front.c.getContext("2d").getImageData(0, 0, front.c.width, front.c.height).data;
    let covered = 0;
    for (let j = Math.floor((hy - att.h / 2) / cell); j <= (hy + att.h / 2) / cell; j++) for (let i = Math.floor((hx - att.w / 2) / cell); i <= (hx + att.w / 2) / cell; i++)
      if (Math.hypot(i * cell - hx, j * cell - hy) < r - 2.2 && hit[(j * front.c.width + i) * 4] > 127) covered++;
    if ((Array.isArray(tag.h) || slot) && covered * cell * cell > 3) warn.push("The hole is over the words or a charm: move it clear of them.");
    for (const g of [back.g, front.g]) { g.globalCompositeOperation = "destination-out"; g.fill(att.cut(hx, hy)); g.globalCompositeOperation = "source-over"; }
    // the rim must stay clear of the hole area too: blank the front around the attachment
    front.g.globalCompositeOperation = "destination-out"; front.g.fill(att.tab(hx, hy)); front.g.globalCompositeOperation = "source-over";
    return { back: back.c, front: front.c, cell, w: W, h: H, cx, cy, warn, loop: false, fit, hole: { x: at.x, y: at.y, r }, charms };
  }

  // ---- flat parts ----
  // Engine.traceToMesh makes a triangle per pixel, right for curved bumpers but millions of triangles on a flat tag.
  // Flat parts only need their outline: follow the picture's edges into loops (solid on the left, so outers run
  // anticlockwise and holes clockwise), thin the loops, fill top and bottom with earcut and join them with a wall.
  function contours(canvas, cell) {
    const cols = canvas.width, rows = canvas.height;
    const px = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, cols, rows).data;
    const w = cols + 2, h = rows + 2, V = new Float32Array(w * h), T = 0.5;   // one empty node all round, bottom row first
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) V[(j + 1) * w + i + 1] = px[((rows - 1 - j) * cols + i) * 4] / 255;
    const hEdge = (i, j) => (j * w + i) * 2, vEdge = (i, j) => (j * w + i) * 2 + 1;
    const next = new Map();
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = V[j * w + i], b = V[j * w + i + 1], c = V[(j + 1) * w + i + 1], d = V[(j + 1) * w + i];
      const m = (a >= T ? 1 : 0) | (b >= T ? 2 : 0) | (c >= T ? 4 : 0) | (d >= T ? 8 : 0);
      if (m === 0 || m === 15) continue;
      const B = hEdge(i, j), R = vEdge(i + 1, j), U = hEdge(i, j + 1), L = vEdge(i, j), mid = (a + b + c + d) / 4 >= T;
      const seg = { 1: [[B, L]], 2: [[R, B]], 3: [[R, L]], 4: [[U, R]], 6: [[U, B]], 7: [[U, L]], 8: [[L, U]], 9: [[B, U]], 11: [[R, U]], 12: [[L, R]], 13: [[B, R]], 14: [[L, B]],
        5: mid ? [[B, R], [U, L]] : [[B, L], [U, R]], 10: mid ? [[L, B], [R, U]] : [[R, B], [L, U]] }[m];
      for (const [from, to] of seg) next.set(from, to);
    }
    const point = e => {                                     // where the edge crosses the threshold, in mm
      const n = e >> 1, i = n % w, j = (n - i) / w, a = V[n], b = e & 1 ? V[n + w] : V[n + 1], t = Math.min(Math.max((T - a) / (b - a), 0), 1);
      return e & 1 ? [(i - 0.5) * cell, (j - 0.5 + t) * cell] : [(i - 0.5 + t) * cell, (j - 0.5) * cell];
    };
    const loops = [];
    for (const start of next.keys()) {
      if (!next.has(start)) continue;
      const loop = []; let e = start;
      while (next.has(e)) { const to = next.get(e); next.delete(e); loop.push(point(e)); e = to; }
      loops.push(loop);
    }
    return loops;
  }
  const area2 = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s; };   // twice the signed area
  const inside = (pt, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > pt[1]) !== (p[j][1] > pt[1]) && pt[0] < (p[j][0] - p[i][0]) * (pt[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  // Douglas-Peucker on a closed loop, split at the point furthest from the first
  function thin(loop, tol) {
    let far = 0, best = -1;
    loop.forEach((q, i) => { const d = (q[0] - loop[0][0]) ** 2 + (q[1] - loop[0][1]) ** 2; if (d > best) { best = d; far = i; } });
    const keep = new Uint8Array(loop.length); keep[0] = keep[far] = 1;
    const stack = [[0, far], [far, loop.length]];
    while (stack.length) {
      const [s, e] = stack.pop(); if (e - s < 2) continue;
      const A = loop[s], Z = loop[e % loop.length], dx = Z[0] - A[0], dy = Z[1] - A[1], len = Math.hypot(dx, dy) || 1e-9;
      let at = -1, top = tol;
      for (let i = s + 1; i < e; i++) { const d = Math.abs(dx * (loop[i][1] - A[1]) - dy * (loop[i][0] - A[0])) / len; if (d > top) { top = d; at = i; } }
      if (at >= 0) { keep[at] = 1; stack.push([s, at], [at, e]); }
    }
    return loop.filter((_, i) => keep[i]);
  }
  // every edge must be matched by its opposite, or the part isn't closed
  function isClosed(tris) {
    const seen = new Map(), N = 1 << 26;
    const add = (a, b) => { const k = a * N + b, r = b * N + a, o = seen.get(r) || 0; if (o) { if (o === 1) seen.delete(r); else seen.set(r, o - 1); } else seen.set(k, (seen.get(k) || 0) + 1); };
    for (let t = 0; t < tris.length; t += 3) { add(tris[t], tris[t + 1]); add(tris[t + 1], tris[t + 2]); add(tris[t + 2], tris[t]); }
    return seen.size === 0;
  }
  function flatMesh(canvas, cell, toXY, z0, z1) {
    const raw = contours(canvas, cell);
    for (const tol of [cell * 0.25, cell * 0.12, cell * 0.05]) {
      const loops = raw.map(l => thin(l, tol)).filter(l => l.length >= 3 && Math.abs(area2(l)) > 0.04);
      if (!loops.length) return null;
      const outers = loops.filter(l => area2(l) > 0).map(l => ({ l, a: area2(l), holes: [] })).sort((p, q) => p.a - q.a);
      for (const hole of loops.filter(l => area2(l) < 0)) { const o = outers.find(o => inside(hole[0], o.l)); if (o) o.holes.push(hole); }
      const verts = [], tris = [];
      for (const o of outers) {
        const all = [o.l, ...o.holes], base = verts.length / 3, flat = [], holeAt = [];
        for (const l of all) { if (l !== o.l) holeAt.push(flat.length / 2); for (const p of l) flat.push(p[0], p[1]); }
        // two vertices per point: odd = top
        for (let i = 0; i < flat.length; i += 2) { const [x, y] = toXY(flat[i], flat[i + 1]); verts.push(x, y, z0, x, y, z1); }
        const cap = earcut(flat, holeAt);
        let sum = 0;
        for (let t = 0; t < cap.length; t += 3) { const [a, b, c] = [cap[t], cap[t + 1], cap[t + 2]]; sum += (flat[b * 2] - flat[a * 2]) * (flat[c * 2 + 1] - flat[a * 2 + 1]) - (flat[c * 2] - flat[a * 2]) * (flat[b * 2 + 1] - flat[a * 2 + 1]); }
        for (let t = 0; t < cap.length; t += 3) {
          const [a, b, c] = sum > 0 ? [cap[t], cap[t + 1], cap[t + 2]] : [cap[t], cap[t + 2], cap[t + 1]];
          tris.push(base + a * 2 + 1, base + b * 2 + 1, base + c * 2 + 1, base + a * 2, base + c * 2, base + b * 2);
        }
        let start = 0;
        for (const l of all) {
          for (let i = 0; i < l.length; i++) {
            const p = base + (start + i) * 2, q = base + (start + (i + 1) % l.length) * 2;
            tris.push(p, q, q + 1, p, q + 1, p + 1);
          }
          start += l.length;
        }
      }
      if (isClosed(tris)) return { verts, tris };
    }
    // earcut left a gap (very rare): the per-pixel trace is heavy but always closed
    const zs = (u, v, outer) => { const [x, y] = toXY(u, v); return [x, y, outer ? z1 : z0]; };
    return Engine.traceToMesh(canvas, cell, zs);
  }

  // the two parts as closed meshes, centred on (0, 0), sitting on the bed: backing 0–2.4 mm, letters 2.4–3.6 mm
  function parts(tag, cell = 0.1) {
    const L = layout(tag, cell);
    const toXY = c => (u, v) => [u - L.w / 2, v - (c.height * cell - L.h) - L.h / 2];
    const back = flatMesh(L.back, cell, toXY(L.back), 0, T_BACK);
    const front = flatMesh(L.front, cell, toXY(L.front), T_BACK, T_BACK + T_FRONT);
    const stud = L.stud ? studMesh(L.stud.x - L.w / 2, L.h / 2 - L.stud.y) : null;
    return { back, front, stud, w: L.w, h: L.h, cx: L.cx, cy: L.cy, height: stud ? stud.top : T_BACK + T_FRONT, warn: L.warn, loop: L.loop, fit: L.fit };
  }
  // indexed meshes as one plain triangle list (for the 3D view); missing ones are skipped
  const soup = (...meshes) => {
    const list = meshes.filter(Boolean), out = new Float32Array(list.reduce((n, m) => n + m.tris.length * 3, 0)); let at = 0;
    for (const m of list) for (const v of m.tris) { out[at++] = m.verts[v * 3]; out[at++] = m.verts[v * 3 + 1]; out[at++] = m.verts[v * 3 + 2]; }
    return out;
  };

  // canvasMm onwards are also used by the initials designer (RT3D Customisers\initials\initials.js, 2026-11-16)
  return { SIZES, PET_SIZES, sizeOf, HOLES, HOLE_D, holeD, MAX_CHARMS, drawCharm, ART, PET_SHAPES, canva, canvaPath, LOOP, LABELS, T_BACK, T_FRONT, layout, parts, soup, isClosed, canvasMm, flatMesh, contours, thin, area2, inside, grow };
})();
