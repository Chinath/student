const sampleStudents = [
  ["S001", "陈一鸣", "高一", "1班", 92, 88, 98, 96, 3.8, 91, 27],
  ["S002", "李若溪", "高一", "1班", 81, 84, 92, 88, 2.9, 82, 23],
  ["S003", "王子涵", "高一", "2班", 59, 72, 76, 61, 1.2, 54, 12],
  ["S004", "赵明轩", "高一", "2班", 68, 69, 83, 73, 1.8, 65, 17],
  ["S005", "周雨桐", "高二", "3班", 74, 78, 88, 80, 2.1, 70, 20],
  ["S006", "刘宇航", "高二", "3班", 48, 63, 68, 52, 0.8, 46, 9],
  ["S007", "孙嘉怡", "高二", "4班", 86, 82, 96, 91, 3.1, 88, 25],
  ["S008", "吴昊然", "高二", "4班", 62, 70, 79, 66, 1.4, 58, 14],
  ["S009", "郑可欣", "高三", "5班", 77, 73, 91, 85, 2.7, 78, 22],
  ["S010", "冯思远", "高三", "5班", 55, 58, 72, 57, 1.1, 49, 11],
  ["S011", "蒋依诺", "高三", "6班", 89, 91, 97, 94, 3.5, 90, 28],
  ["S012", "韩梓豪", "高三", "6班", 71, 80, 85, 76, 1.9, 68, 18],
  ["S013", "唐沐辰", "高一", "1班", 65, 77, 81, 70, 1.6, 60, 15],
  ["S014", "许安琪", "高一", "2班", 95, 93, 99, 98, 4.0, 95, 29],
  ["S015", "何俊熙", "高二", "3班", 52, 69, 71, 55, 1.0, 51, 10],
  ["S016", "林芷晴", "高二", "4班", 83, 79, 93, 90, 3.0, 84, 24],
  ["S017", "马浩宇", "高三", "5班", 46, 61, 64, 50, 0.7, 43, 8],
  ["S018", "罗思涵", "高三", "6班", 79, 75, 90, 82, 2.4, 77, 21],
  ["S019", "高睿泽", "高一", "1班", 58, 66, 74, 62, 1.3, 55, 13],
  ["S020", "梁语晨", "高二", "4班", 88, 86, 95, 92, 3.3, 89, 26],
  ["S021", "谢星辰", "高三", "6班", 69, 74, 86, 71, 1.7, 66, 16],
  ["S022", "宋嘉宁", "高一", "2班", 73, 68, 89, 84, 2.5, 75, 19],
  ["S023", "邓皓轩", "高二", "3班", 61, 64, 78, 65, 1.5, 59, 14],
  ["S024", "叶清欢", "高三", "5班", 91, 87, 98, 95, 3.7, 92, 28]
].map(([id, name, grade, cls, score, lastScore, attendance, homework, studyHours, participation, loginDays]) => ({
  id, name, grade, cls, score, lastScore, attendance, homework, studyHours, participation, loginDays
}));

const weights = { score: 0.26, trend: 0.18, attendance: 0.18, homework: 0.16, participation: 0.12, study: 0.1 };
const featureNames = { score: "成绩缺口", trend: "成绩下滑", attendance: "出勤不足", homework: "作业完成", participation: "课堂参与", study: "学习时长" };
const $ = (id) => document.getElementById(id);
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const finite = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
const mean = (arr, key) => {
  const vals = arr.map((x) => Number(x[key])).filter(Number.isFinite);
  return vals.reduce((s, x) => s + x, 0) / Math.max(vals.length, 1);
};
const median = (arr, key) => {
  const vals = arr.map((x) => Number(x[key])).filter(Number.isFinite).sort((a, b) => a - b);
  return vals.length ? vals[Math.floor(vals.length / 2)] : 0;
};
let students = sampleStudents.map((x) => ({ ...x }));
let selectedId = students[0].id;
let analyzed = [];

function riskFactors(s) {
  const score = finite(s.score, 60), last = finite(s.lastScore, score);
  const attendance = finite(s.attendance, 80), homework = finite(s.homework, 75);
  const participation = finite(s.participation, 70), studyHours = finite(s.studyHours, 1.8);
  return {
    score: clamp((75 - score) / 35),
    trend: clamp((last - score) / 20),
    attendance: clamp((90 - attendance) / 30),
    homework: clamp((88 - homework) / 35),
    participation: clamp((82 - participation) / 40),
    study: clamp((2.6 - studyHours) / 2.6)
  };
}

function analyzeStudent(s) {
  const f = riskFactors(s);
  const riskScore = Math.round(Object.keys(weights).reduce((sum, k) => sum + f[k] * weights[k], 0) * 100);
  const level = riskScore >= 70 ? "高风险" : riskScore >= 40 ? "中风险" : "低风险";
  const engagement = Math.round((finite(s.attendance, 80) * 0.25 + finite(s.homework, 75) * 0.25 + finite(s.participation, 70) * 0.25 + clamp(finite(s.studyHours, 1.8) / 4) * 100 * 0.25));
  const mainRisk = Object.entries(f).sort((a, b) => b[1] * weights[b[0]] - a[1] * weights[a[0]])[0][0];
  return { ...s, riskFactors: f, riskScore, level, engagement, trend: finite(s.score, 60) - finite(s.lastScore, finite(s.score, 60)), mainRisk };
}

function standardize(rows, keys) {
  const stats = keys.map((k) => {
    const m = mean(rows, k);
    const sd = Math.sqrt(mean(rows.map((x) => ({ v: (x[k] - m) ** 2 })), "v")) || 1;
    return { k, m, sd };
  });
  return rows.map((r) => stats.map(({ k, m, sd }) => (finite(r[k], m) - m) / sd));
}

function kMeans(rows, k = 3, iters = 24) {
  const keys = ["attendance", "homework", "studyHours", "participation", "trend"];
  const pts = standardize(rows, keys);
  let centers = [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]].map((p) => [...p]);
  let labels = Array(rows.length).fill(0);
  for (let n = 0; n < iters; n++) {
    labels = pts.map((p) => centers.map((c) => dist(p, c)).indexOf(Math.min(...centers.map((c) => dist(p, c)))));
    centers = centers.map((c, i) => {
      const group = pts.filter((_, idx) => labels[idx] === i);
      return group.length ? c.map((_, d) => mean(group.map((g) => ({ v: g[d] })), "v")) : c;
    });
  }
  const names = nameClusters(rows, labels, k);
  return { labels, centers, names, keys };
}

function dist(a, b) {
  return Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
}

function nameClusters(rows, labels, k) {
  return Array.from({ length: k }, (_, i) => {
    const g = rows.filter((_, idx) => labels[idx] === i);
    const avgScore = mean(g, "score");
    const avgEngagement = mean(g, "engagement");
    if (avgScore > 82 && avgEngagement > 86) return "稳定高绩效型";
    if (avgScore < 65 && avgEngagement < 70) return "低投入高风险型";
    return "波动待提升型";
  });
}

function itemize(s) {
  const items = [];
  if (s.score < 60) items.push("成绩不及格");
  if (s.score < 70) items.push("成绩偏低");
  if (s.trend < -8) items.push("成绩明显下滑");
  if (s.attendance < 80) items.push("出勤不足");
  if (s.homework < 70) items.push("作业薄弱");
  if (s.studyHours < 1.5) items.push("学习时长不足");
  if (s.participation < 60) items.push("课堂参与低");
  if (s.level === "高风险") items.push("高风险");
  if (s.level === "中风险") items.push("中风险");
  return items;
}

function mineRules(rows, minSupport) {
  const tx = rows.map(itemize);
  const outcomes = ["高风险", "中风险"];
  const bases = [...new Set(tx.flat())].filter((x) => !outcomes.includes(x));
  const combos = bases.flatMap((a, i) => [[a], ...bases.slice(i + 1).map((b) => [a, b])]);
  const supportOf = (need) => tx.filter((t) => need.every((x) => t.includes(x))).length / tx.length;
  return combos.flatMap((pre) => outcomes.map((out) => {
    const both = supportOf([...pre, out]);
    const preSup = supportOf(pre);
    const outSup = supportOf([out]);
    return { pre, out, support: both, confidence: preSup ? both / preSup : 0, lift: outSup ? both / preSup / outSup : 0 };
  }))
    .filter((r) => r.support >= minSupport && r.confidence >= 0.55)
    .sort((a, b) => b.lift - a.lift || b.confidence - a.confidence)
    .slice(0, 8);
}

function mineRules(rows, minSupport) {
  const tx = rows.map((s) => {
    const items = [s.level];
    if (s.score < 60) items.push("成绩不及格");
    if (s.score >= 60 && s.score < 70) items.push("成绩偏低");
    if (s.score >= 85) items.push("成绩优秀");
    if (s.attendance < 75) items.push("严重缺勤");
    if (s.attendance >= 75 && s.attendance < 85) items.push("出勤不足");
    if (s.homework < 65) items.push("作业薄弱");
    if (s.homework >= 65 && s.homework < 80) items.push("作业一般");
    if (s.studyHours < 1.2) items.push("学习时长严重不足");
    if (s.studyHours >= 1.2 && s.studyHours < 2) items.push("学习时长不足");
    if (s.participation < 60) items.push("课堂参与低");
    if (s.trend < -10) items.push("成绩明显下滑");
    if (s.trend > 6) items.push("成绩提升");
    return items;
  });
  const outcomes = ["高风险", "中风险"];
  const bases = [...new Set(tx.flat())].filter((x) => !outcomes.includes(x));
  const supportOf = (need) => tx.filter((t) => need.every((x) => t.includes(x))).length / tx.length;
  const combos = ruleCombos(bases, 1).concat(ruleCombos(bases, 2), ruleCombos(bases, 3));
  const rules = combos.flatMap((pre) => outcomes.map((out) => {
    const support = supportOf([...pre, out]);
    const preSupport = supportOf(pre);
    const outSupport = supportOf([out]);
    return {
      pre,
      out,
      support,
      coverage: Math.round(support * tx.length),
      confidence: support / Math.max(preSupport, 0.001),
      lift: support / Math.max(preSupport * outSupport, 0.001)
    };
  })).filter((r) => r.coverage > 0 && r.support >= minSupport && r.confidence >= 0.55 && r.lift >= 1.05);
  return pruneAppRules(rules).sort((a, b) => b.lift - a.lift || b.confidence - a.confidence || b.coverage - a.coverage).slice(0, 8);
}

function ruleCombos(items, size, start = 0, prefix = []) {
  if (prefix.length === size) return [prefix];
  return items.slice(start).flatMap((item, i) => ruleCombos(items, size, start + i + 1, [...prefix, item]));
}

function pruneAppRules(rules) {
  return rules.filter((rule) => !rules.some((other) =>
    other !== rule &&
    other.out === rule.out &&
    other.pre.length < rule.pre.length &&
    other.pre.every((x) => rule.pre.includes(x)) &&
    other.confidence >= rule.confidence &&
    other.lift >= rule.lift
  ));
}

function getFiltered() {
  const grade = $("gradeFilter").value;
  const risk = $("riskFilter").value;
  const q = $("searchInput").value.trim().toLowerCase();
  return analyzed.filter((s) =>
    (grade === "all" || s.grade === grade) &&
    (risk === "all" || s.level === risk) &&
    (!q || [s.id, s.name, s.cls].some((v) => String(v).toLowerCase().includes(q)))
  );
}

function render() {
  analyzed = students.map(analyzeStudent);
  const km = kMeans(analyzed);
  analyzed = analyzed.map((s, i) => ({ ...s, cluster: km.labels[i], clusterName: km.names[km.labels[i]] }));
  if (!analyzed.some((s) => s.id === selectedId)) selectedId = analyzed[0]?.id;
  fillGradeFilter();
  renderCleaning();
  const rows = getFiltered();
  renderKpis(rows);
  renderTable(rows);
  renderProfile(analyzed.find((s) => s.id === selectedId));
  renderClusters(rows, km);
  renderRules(rows);
  renderModel(rows);
  drawRiskChart(rows);
  drawScatter(rows);
  drawClusterChart(km);
}

function fillGradeFilter() {
  const select = $("gradeFilter");
  const old = select.value || "all";
  const grades = ["all", ...new Set(students.map((s) => s.grade))];
  select.innerHTML = grades.map((g) => `<option value="${g}">${g === "all" ? "全部" : g}</option>`).join("");
  select.value = grades.includes(old) ? old : "all";
}

function renderKpis(rows) {
  const high = rows.filter((s) => s.level === "高风险").length;
  $("studentCount").textContent = rows.length;
  $("highRiskCount").textContent = high;
  $("highRiskRate").textContent = `${Math.round(high / Math.max(rows.length, 1) * 100)}%`;
  $("avgScore").textContent = mean(rows, "score").toFixed(1);
  $("scoreTrend").textContent = `平均趋势 ${mean(rows, "trend").toFixed(1)}`;
  $("dataScope").textContent = rows.length === students.length ? "全量数据" : "筛选结果";
}

function renderTable(rows) {
  $("studentRows").innerHTML = [...rows].sort((a, b) => b.riskScore - a.riskScore).map((s) => `
    <tr>
      <td><div class="student-name"><b>${s.name}</b><span>${s.id}</span></div></td>
      <td>${s.grade}${s.cls}</td>
      <td>${s.score}</td>
      <td>${s.trend > 0 ? "+" : ""}${s.trend}</td>
      <td>${s.attendance}%</td>
      <td><span class="risk-badge ${badge(s.level)}">${s.level} ${s.riskScore}</span></td>
      <td><button class="profile-button" data-id="${s.id}">查看</button></td>
    </tr>`).join("");
  document.querySelectorAll(".profile-button").forEach((b) => b.onclick = () => {
    selectedId = b.dataset.id;
    renderProfile(analyzed.find((s) => s.id === selectedId));
  });
}

function renderProfile(s) {
  if (!s) return $("studentProfile").innerHTML = `<div class="profile-empty">暂无选中学生</div>`;
  $("selectedSubtitle").textContent = `${s.name} · ${s.grade}${s.cls} · ${s.clusterName}`;
  const angle = `${s.riskScore}%`;
  $("studentProfile").innerHTML = `
    <div class="profile-card">
      <div class="profile-score">
        <div><h3>${s.name}</h3><p>${s.level}，主要风险因子：${featureNames[s.mainRisk]}</p></div>
        <div class="score-ring" style="--risk-angle:${angle}">${s.riskScore}</div>
      </div>
      <div class="factor-list">${Object.entries(s.riskFactors).map(([k, v]) => factorRow(featureNames[k], v * 100)).join("")}</div>
      <div class="insight-box">${advice(s)}</div>
    </div>`;
}

function renderClusters(rows) {
  const groups = [0, 1, 2].map((i) => rows.filter((s) => s.cluster === i));
  $("clusterCards").innerHTML = groups.map((g, i) => {
    const name = g[0]?.clusterName || `聚类 ${i + 1}`;
    return `<div class="cluster-card">
      <h3>${name}<span class="pill">${g.length}人</span></h3>
      <p>${clusterDesc(name)}</p>
      <div class="cluster-stats">
        <div><span>平均成绩</span><b>${mean(g, "score").toFixed(1)}</b></div>
        <div><span>平均出勤</span><b>${mean(g, "attendance").toFixed(1)}%</b></div>
        <div><span>平均风险</span><b>${mean(g, "riskScore").toFixed(1)}</b></div>
      </div>
    </div>`;
  }).join("");
}

function renderRules(rows) {
  const min = Number($("supportRange").value);
  $("supportLabel").textContent = `支持度 ≥ ${Math.round(min * 100)}% · 已去冗余`;
  const rules = mineRules(rows, min);
  $("rulesList").innerHTML = rules.length ? rules.map((r) => `
    <div class="rule-card">
      <div><strong>${r.pre.join(" + ")} → ${r.out}</strong><p>覆盖 ${r.coverage} 人；当这些行为特征同时出现时，学生进入“${r.out}”的概率显著上升。</p></div>
      <div class="rule-metrics">
        <span>覆盖人数<b>${r.coverage}</b></span><span>支持度<b>${pct(r.support)}</b></span><span>置信度<b>${pct(r.confidence)}</b></span><span>提升度<b>${r.lift.toFixed(2)}</b></span>
      </div>
    </div>`).join("") : `<div class="insight-box">当前筛选条件下没有达到阈值的强关联规则，可降低最小支持度或扩大样本范围。</div>`;
}

function renderModel(rows) {
  $("featureBars").innerHTML = Object.entries(weights).map(([k, v]) => factorRow(featureNames[k], v * 100, `${Math.round(v * 100)}%`)).join("");
  const top = Object.entries(weights).sort((a, b) => b[1] - a[1])[0];
  $("modelInsight").textContent = `当前模型采用加权风险评分思想，最高权重为“${featureNames[top[0]]}”。筛选范围内平均风险分为 ${mean(rows, "riskScore").toFixed(1)}，可优先关注高风险与成绩持续下滑学生。`;
  const high = rows.filter((s) => s.level !== "低风险").sort((a, b) => b.riskScore - a.riskScore).slice(0, 4);
  $("interventionList").innerHTML = high.map((s) => `<div class="intervention"><strong>${s.name} · ${s.level}</strong>${advice(s)}</div>`).join("") || `<div class="intervention">当前筛选范围风险较低，建议维持常规跟踪。</div>`;
}

function qualityReport(rows) {
  const nums = ["score", "lastScore", "attendance", "homework", "studyHours", "participation", "loginDays"];
  const miss = rows.reduce((n, s) => n + ["id", "name", "grade", "cls", ...nums].filter((k) => s[k] === "" || s[k] == null || (nums.includes(k) && !Number.isFinite(Number(s[k])))).length, 0);
  const seen = new Set(), dup = rows.filter((s) => seen.size === seen.add(s.id).size).length;
  const ranges = { score: [0, 100], lastScore: [0, 100], attendance: [0, 100], homework: [0, 100], studyHours: [0, 8], participation: [0, 100], loginDays: [0, 31] };
  const badRange = rows.reduce((n, s) => n + Object.entries(ranges).filter(([k, [a, b]]) => Number.isFinite(Number(s[k])) && (Number(s[k]) < a || Number(s[k]) > b)).length, 0);
  const zOut = ["score", "studyHours"].reduce((n, k) => {
    const m = mean(rows, k), sd = Math.sqrt(mean(rows.map((s) => ({ v: (finite(s[k], m) - m) ** 2 })), "v")) || 1;
    return n + rows.filter((s) => Math.abs((finite(s[k], m) - m) / sd) > 2).length;
  }, 0);
  return { miss, dup, badRange, zOut, score: Math.max(0, 100 - miss * 4 - dup * 10 - badRange * 6 - zOut * 3) };
}

function renderCleaning() {
  const r = qualityReport(students);
  const cards = [["质量评分", r.score, "越高越适合建模"], ["缺失值", r.miss, "需要填补或核验"], ["重复学号", r.dup, "建议去重"], ["异常/离群", r.badRange + r.zOut, "需修正或标记"]];
  $("qualityCards").innerHTML = cards.map(([a, b, c]) => `<div class="quality-card"><span>${a}</span><strong>${b}</strong><small>${c}</small></div>`).join("");
  $("cleaningLog").innerHTML = [
    r.miss ? `检测到 ${r.miss} 个缺失字段，将使用中位数或“未知”补齐。` : "未发现缺失字段。",
    r.dup ? `检测到 ${r.dup} 条重复学号记录，一键清洗会保留首次出现记录。` : "未发现重复学号。",
    r.badRange ? `检测到 ${r.badRange} 个超出业务范围的数值，将按合法区间截断。` : "数值范围通过业务规则检查。",
    r.zOut ? `检测到 ${r.zOut} 个统计离群点，已在报告中标记供人工复核。` : "未发现明显统计离群点。"
  ].map((x) => `<div class="log-item">${x}</div>`).join("");
}

function cleanStudents(rows) {
  const nums = ["score", "lastScore", "attendance", "homework", "studyHours", "participation", "loginDays"];
  const ranges = { score: [0, 100], lastScore: [0, 100], attendance: [0, 100], homework: [0, 100], studyHours: [0, 8], participation: [0, 100], loginDays: [0, 31] };
  const med = Object.fromEntries(nums.map((k) => [k, median(rows, k)]));
  const seen = new Set();
  return rows.filter((s, i) => {
    const key = s.id || `__row${i}`;
    return !seen.has(key) && seen.add(key);
  }).map((s, i) => {
    const row = { ...s, id: s.id || `C${i + 1}`, name: s.name || `学生${i + 1}`, grade: s.grade || "未知", cls: s.cls || "未分班" };
    nums.forEach((k) => { const [a, b] = ranges[k]; row[k] = clamp(finite(row[k], med[k]), a, b); });
    return row;
  });
}

function drawRiskChart(rows) {
  const c = $("riskChart"), ctx = prep(c), levels = ["低风险", "中风险", "高风险"];
  const vals = levels.map((l) => rows.filter((s) => s.level === l).length);
  barChart(ctx, c, levels, vals, ["#2f9e68", "#c47c16", "#c94040"]);
}

function drawScatter(rows) {
  const c = $("scatterChart"), ctx = prep(c);
  axes(ctx, c, "学习投入", "综合成绩");
  rows.forEach((s) => {
    const x = 44 + (c.width - 74) * s.engagement / 100;
    const y = c.height - 36 - (c.height - 66) * s.score / 100;
    ctx.fillStyle = s.level === "高风险" ? "#c94040" : s.level === "中风险" ? "#c47c16" : "#2f9e68";
    ctx.beginPath(); ctx.arc(x, y, 5 + s.riskScore / 30, 0, Math.PI * 2); ctx.fill();
  });
}

function drawClusterChart(km) {
  const c = $("clusterChart"), ctx = prep(c);
  const labels = ["出勤", "作业", "时长", "参与", "趋势"];
  ctx.font = "13px Microsoft YaHei"; ctx.textAlign = "center";
  km.centers.forEach((center, r) => center.forEach((v, col) => {
    const x = 54 + col * 66, y = 48 + r * 70, alpha = clamp((v + 2) / 4, 0.08, 0.9);
    ctx.fillStyle = `rgba(15,139,141,${alpha})`; ctx.fillRect(x, y, 48, 44);
    ctx.fillStyle = "#172326"; ctx.fillText(v.toFixed(1), x + 24, y + 28);
  }));
  labels.forEach((l, i) => ctx.fillText(l, 78 + i * 66, 28));
  km.names.forEach((n, i) => { ctx.textAlign = "right"; ctx.fillText(n.slice(0, 6), 48, 75 + i * 70); });
}

function prep(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  return ctx;
}

function barChart(ctx, c, labels, vals, colors) {
  const max = Math.max(...vals, 1), w = (c.width - 90) / vals.length;
  ctx.font = "13px Microsoft YaHei"; ctx.textAlign = "center";
  vals.forEach((v, i) => {
    const h = (c.height - 74) * v / max, x = 52 + i * w, y = c.height - 36 - h;
    ctx.fillStyle = colors[i]; ctx.fillRect(x, y, w * 0.58, h);
    ctx.fillStyle = "#172326"; ctx.fillText(v, x + w * 0.29, y - 8);
    ctx.fillStyle = "#637277"; ctx.fillText(labels[i], x + w * 0.29, c.height - 14);
  });
}

function axes(ctx, c, xLabel, yLabel) {
  ctx.strokeStyle = "#dce5e8"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(44, 18); ctx.lineTo(44, c.height - 36); ctx.lineTo(c.width - 20, c.height - 36); ctx.stroke();
  ctx.fillStyle = "#637277"; ctx.font = "12px Microsoft YaHei";
  ctx.fillText(xLabel, c.width - 72, c.height - 12); ctx.save();
  ctx.translate(16, 96); ctx.rotate(-Math.PI / 2); ctx.fillText(yLabel, 0, 0); ctx.restore();
}

function factorRow(label, val, text = `${Math.round(val)}分`) {
  return `<div class="feature-row"><span>${label}</span><div class="bar"><span style="width:${clamp(val / 100) * 100}%"></span></div><b>${text}</b></div>`;
}

function advice(s) {
  const map = {
    score: "建议安排知识点诊断测验，定位薄弱章节并进行分层补救。",
    trend: "建议班主任与任课教师联合访谈，关注近期学习状态变化。",
    attendance: "建议建立出勤跟踪与家校沟通机制，先恢复稳定到课。",
    homework: "建议采用作业清单和错题复盘，提升提交率与完成质量。",
    participation: "建议通过小组任务和课堂提问提高参与度。",
    study: "建议制定每周学习时间计划，并跟踪线上学习活跃度。"
  };
  return map[s.mainRisk];
}

function clusterDesc(name) {
  if (name.includes("高绩效")) return "成绩、出勤和作业表现稳定，可作为学习行为正样本，用于提炼优秀学生画像。";
  if (name.includes("高风险")) return "学习投入不足且成绩承压，应优先纳入预警名单，进行个性化帮扶。";
  return "行为与成绩存在波动，适合采用阶段性跟踪和小目标反馈。";
}

function badge(level) {
  return level === "高风险" ? "high" : level === "中风险" ? "mid" : "low";
}

function pct(n) {
  return `${Math.round(n * 100)}%`;
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).map((l) => l.split(",").map((x) => x.trim()));
  const head = lines.shift();
  const idx = (name) => head.indexOf(name);
  const pick = (r, names) => {
    const i = names.map(idx).find((n) => n >= 0);
    return i >= 0 ? r[i] : "";
  };
  const num = (r, names) => {
    const v = pick(r, names);
    return v === "" ? NaN : Number(v);
  };
  return lines.map((r, i) => ({
    id: pick(r, ["id", "学号"]) || `U${i + 1}`,
    name: pick(r, ["name", "姓名"]) || `学生${i + 1}`,
    grade: pick(r, ["grade", "年级"]) || "未知",
    cls: pick(r, ["className", "班级"]) || "",
    score: num(r, ["score", "成绩"]),
    lastScore: num(r, ["lastScore", "上次成绩"]),
    attendance: num(r, ["attendance", "出勤率"]),
    homework: num(r, ["homework", "作业完成率"]),
    studyHours: num(r, ["studyHours", "学习时长"]),
    participation: num(r, ["participation", "参与度"]),
    loginDays: num(r, ["loginDays", "登录天数"])
  })).filter((s) => s.name);
}

document.querySelectorAll(".nav-item").forEach((btn) => btn.onclick = () => {
  document.querySelectorAll(".nav-item,.view").forEach((x) => x.classList.remove("active"));
  btn.classList.add("active");
  $(btn.dataset.section).classList.add("active");
});
["gradeFilter", "riskFilter", "searchInput", "supportRange"].forEach((id) => $(id).addEventListener("input", render));
$("cleanData").onclick = () => { students = cleanStudents(students); selectedId = students[0]?.id; render(); };
$("resetData").onclick = () => { students = sampleStudents.map((x) => ({ ...x })); selectedId = students[0].id; render(); };
$("csvInput").onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => { students = parseCsv(reader.result); selectedId = students[0]?.id; render(); };
  reader.readAsText(file, "utf-8");
};
render();
window.getMiningData = () => analyzed.map((s) => ({ ...s }));
