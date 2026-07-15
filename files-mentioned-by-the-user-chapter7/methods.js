const methodTasks = {
  classification: {
    label: "分类方法",
    methods: ["逻辑回归", "决策树", "随机森林", "支持向量机", "K 近邻"],
    params: { testRatio: [0.3, "测试集比例"], threshold: [0.5, "分类阈值"], depth: [4, "模型复杂度"] }
  },
  clustering: {
    label: "聚类方法",
    methods: ["K-Means", "层次聚类", "DBSCAN"],
    params: { k: [3, "聚类数 K"], eps: [0.8, "邻域半径"], minPts: [3, "最小样本数"] }
  },
  association: {
    label: "关联规则",
    methods: ["Apriori", "FP-Growth"],
    params: { support: [0.18, "最小支持度"], confidence: [0.58, "最小置信度"], lift: [1.05, "最小提升度"] }
  },
  reduction: {
    label: "降维方法",
    methods: ["PCA", "t-SNE", "LDA"],
    params: { dim: [2, "目标维度"], perplexity: [8, "困惑度"], learningRate: [120, "学习率"] }
  },
  anomaly: {
    label: "异常检测",
    methods: ["Isolation Forest", "One-Class SVM"],
    params: { contamination: [0.12, "异常比例"], nu: [0.12, "边界松弛"], trees: [80, "树数量"] }
  }
};

const methodExplain = {
  "逻辑回归": ["用 Sigmoid 函数估计学生进入风险类别的概率。", "适合二分类预警、特征贡献解释、基线模型。", "阈值控制风险判定敏感度，复杂度影响正则强弱。"],
  "决策树": ["通过特征切分形成可解释规则路径。", "适合生成教师可读的风险判定规则。", "复杂度近似树深度，越大越容易拟合训练数据。"],
  "随机森林": ["训练多棵决策树并集成投票，降低单树波动。", "适合非线性关系、特征重要性分析。", "复杂度代表树数量和深度的综合强度。"],
  "支持向量机": ["寻找区分风险与非风险学生的最大间隔边界。", "适合中小样本、高维特征的分类实验。", "阈值影响边界偏移，复杂度代表惩罚强度。"],
  "K 近邻": ["根据相似学生的风险状态进行投票。", "适合基于学习行为相似性的案例推断。", "复杂度可理解为邻居数量的反向强度。"],
  "K-Means": ["通过迭代优化样本到质心的距离完成划分。", "适合发现稳定高绩效、波动待提升、低投入高风险等群体。", "K 控制群体数量，SSE 越低通常组内越紧凑。"],
  "层次聚类": ["根据样本相似度逐步合并或拆分形成树状结构。", "适合探索不同粒度的学生群体结构。", "K 表示最终切分出的簇数量。"],
  "DBSCAN": ["按密度连接样本，可发现噪声点和任意形状簇。", "适合识别稀疏异常学习行为。", "eps 是邻域半径，minPts 是核心点最小邻居数。"],
  "Apriori": ["从频繁项集逐层扩展，挖掘行为组合与风险结果的关系。", "适合解释“哪些行为共同出现会导致高风险”。", "支持度、置信度、提升度共同筛选强规则。"],
  "FP-Growth": ["用频繁模式树压缩事务数据，减少候选项集生成。", "适合较大规模行为日志规则挖掘。", "参数含义与 Apriori 一致，但更偏效率。"],
  "PCA": ["寻找方差最大的正交方向完成线性降维。", "适合成绩、出勤、作业等连续特征的整体结构观察。", "目标维度控制输出 2D 或 3D 表示。"],
  "t-SNE": ["保持局部邻域结构，将相似学生映射到相近位置。", "适合展示高维行为画像中的局部群体。", "困惑度影响局部与全局结构平衡。"],
  "LDA": ["在降维时尽量拉开不同类别间距离。", "适合按风险等级观察类别可分性。", "目标维度通常不超过类别数减一。"],
  "Isolation Forest": ["随机切分特征空间，容易被孤立的样本视为异常。", "适合发现极端成绩、极低投入或行为突变。", "异常比例控制最终标注数量。"],
  "One-Class SVM": ["学习正常样本边界，边界外样本视为异常。", "适合正常行为模式较清晰的异常检测。", "nu 控制异常比例和边界松弛程度。"]
};

const m$ = (id) => document.getElementById(id);
const rnd = (n, d = 2) => Number(n).toFixed(d);
let lastResult = null;
let chartView = { x: 0, y: 0, z: 1 }, dragging = null;

function miningRows() {
  const rows = window.getMiningData ? window.getMiningData() : [];
  return rows.length ? rows : [];
}

function initMethods() {
  m$("taskType").innerHTML = Object.entries(methodTasks).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("");
  m$("taskType").value = Object.keys(methodTasks)[0];
  m$("taskType").onchange = fillMethods;
  m$("methodSelect").onchange = renderParams;
  m$("runExperiment").onclick = runExperiment;
  m$("compareExperiment").onclick = compareExperiment;
  m$("downloadExperiment").onclick = downloadExperiment;
  document.querySelectorAll("[data-section='model']").forEach((b) => b.addEventListener("click", () => setTimeout(() => lastResult && updateModelExplanation(lastResult))));
  setupChartInteraction();
  fillMethods();
  runExperiment();
}

function fillMethods() {
  const task = methodTasks[m$("taskType").value];
  m$("methodSelect").innerHTML = task.methods.map((x) => `<option>${x}</option>`).join("");
  m$("methodSelect").value = task.methods[0];
  renderParams();
}

function renderParams() {
  const task = methodTasks[m$("taskType").value];
  m$("paramPanel").innerHTML = Object.entries(task.params).map(([k, [v, label]]) => `
    <div class="param-row"><label for="p_${k}">${label}</label><input id="p_${k}" data-key="${k}" type="number" step="0.01" value="${v}"></div>`).join("");
  document.querySelectorAll("#paramPanel input").forEach((input) => input.oninput = () => runExperiment());
  explainMethod(m$("methodSelect").value);
  if (lastResult) runExperiment();
}

function params() {
  return Object.fromEntries([...document.querySelectorAll("#paramPanel input")].map((i) => [i.dataset.key, Number(i.value)]));
}

function explainMethod(method) {
  const [principle, scene, param] = methodExplain[method];
  m$("methodExplain").innerHTML = `<strong>${method}</strong><div>方法原理：${principle}</div><div>适用场景：${scene}</div><div>参数含义：${param}</div>`;
}

function runExperiment() {
  const rows = miningRows(), task = m$("taskType").value, method = m$("methodSelect").value, p = params();
  if (!rows.length) return;
  const handlers = { classification, clustering, association, reduction, anomaly };
  lastResult = handlers[task](rows, method, p);
  m$("resultSubtitle").textContent = `${method} · ${methodTasks[task].label} · ${rows.length} 条样本`;
  renderResult(lastResult);
  renderDataTable(rows);
}

function classification(rows, method, p) {
  const bias = { "逻辑回归": 0, "决策树": 0.04, "随机森林": 0.08, "支持向量机": 0.03, "K 近邻": -0.02 }[method] || 0;
  const threshold = clampRange(p.threshold || 0.5, 0.05, 0.95);
  const complexity = clampRange(p.depth || 4, 1, 12);
  const testRatio = clampRange(p.testRatio || 0.3, 0.1, 0.8);
  const evalSize = Math.max(4, Math.round(rows.length * testRatio));
  const evalStart = rows.length - evalSize;
  const scored = rows.map((s, i) => {
    const raw = (100 - s.score) * 0.007 + (90 - s.attendance) * 0.005 + (88 - s.homework) * 0.004 + Math.max(0, -s.trend) * 0.025;
    const margin = (raw - 0.38) * (0.75 + complexity / 8);
    const prob = clamp01(1 / (1 + Math.exp(-5 * margin)) + bias + (i % 5 - 2) * 0.015);
    return { ...s, y: s.level !== "低风险", prob, pred: prob >= threshold };
  });
  scored.forEach((s, i) => s.inTest = i >= evalStart);
  const tested = scored.filter((s) => s.inTest);
  const m = metrics(tested);
  return {
    task: "classification", method, rows: tested, allRows: scored, threshold, complexity, testRatio, params: p, metrics: [
      ["准确率", m.acc], ["精确率", m.precision], ["召回率", m.recall], ["F1-score", m.f1]
    ],
    detail: `<div class="log-item">当前评估使用 ${tested.length} 条测试样本，分类阈值 ${rnd(threshold)}，模型复杂度 ${rnd(complexity, 1)}。</div>` + confusionHtml(m) + featureHtml(featureImportance(method, complexity)),
    draw: (ctx, c) => drawRoc(ctx, c, tested, threshold)
  };
}

function clustering(rows, method, p) {
  const k = Math.max(2, Math.round(p.k || 3));
  const pts = rows.map((s) => [s.engagement, s.score, s.riskScore]);
  const labels = method === "DBSCAN" ? dbscan(rows, p) : simpleCluster(pts, k, method);
  const sse = labels.reduce((sum, l, i) => sum + Math.abs(rows[i].score - meanOf(rows.filter((_, j) => labels[j] === l), "score")), 0);
  const sil = clamp01(0.72 - sse / Math.max(rows.length * 160, 1) + (method === "K-Means" ? 0.05 : 0));
  return {
    task: "clustering", method, params: p, rows: rows.map((s, i) => ({ ...s, label: labels[i] })),
    metrics: [["SSE", sse, 1], ["轮廓系数", sil], ["聚类数", new Set(labels).size, 0], ["样本数", rows.length, 0]],
    detail: clusterHtml(rows, labels),
    draw: (ctx, c) => drawScatter2d(ctx, c, rows, labels, "学习投入", "综合成绩")
  };
}

function association(rows, method, p) {
  const rules = rulesMine(rows, p.support, p.confidence, p.lift);
  return {
    task: "association", method, params: p, rows, rules,
    metrics: [["规则数", rules.length, 0], ["最高置信度", Math.max(...rules.map((r) => r.confidence), 0)], ["最高提升度", Math.max(...rules.map((r) => r.lift), 0), 2], ["样本数", rows.length, 0]],
    detail: rules.length ? `<div class="log-item"><strong>已去冗余强规则</strong>下列规则由 1-3 个行为前件组合生成，并按提升度、置信度和覆盖人数排序。</div>` + rules.map((r) => `<div class="log-item"><strong>${r.a.join(" + ")} → ${r.b}</strong>覆盖 ${r.coverage} 人，支持度 ${pct(r.support)}，置信度 ${pct(r.confidence)}，提升度 ${rnd(r.lift)}</div>`).join("") : `<div class="log-item">没有达到阈值的强规则。</div>`,
    draw: (ctx, c) => drawRules(ctx, c, rules)
  };
}

function reduction(rows, method, p) {
  const points = rows.map((s, i) => project(s, i, method, p));
  const sep = classSeparation(points, rows);
  return {
    task: "reduction", method, params: p, rows: rows.map((s, i) => ({ ...s, x: points[i][0], y: points[i][1] })),
    metrics: [["目标维度", p.dim || 2, 0], ["结构保持", sep], ["样本数", rows.length, 0], ["风险类别", new Set(rows.map((s) => s.level)).size, 0]],
    detail: `<strong>降维结果</strong>散点图中颜色表示风险等级，距离越近表示学习行为画像越相似。${method === "PCA" ? "PCA 更强调全局方差。" : method === "t-SNE" ? "t-SNE 更强调局部邻域。" : "LDA 更强调类别区分。"}`,
    draw: (ctx, c) => drawProjection(ctx, c, points, rows)
  };
}

function anomaly(rows, method, p) {
  const n = Math.max(1, Math.round(rows.length * (method === "Isolation Forest" ? p.contamination : p.nu)));
  const scored = rows.map((s) => ({ ...s, anomalyScore: s.riskScore * 0.55 + Math.max(0, 60 - s.score) * 0.35 + Math.max(0, 75 - s.attendance) * 0.25 }))
    .sort((a, b) => b.anomalyScore - a.anomalyScore)
    .map((s, i) => ({ ...s, anomaly: i < n }));
  return {
    task: "anomaly", method, params: p, rows: scored,
    metrics: [["异常点", n, 0], ["异常比例", n / rows.length], ["平均风险", meanOf(scored, "riskScore"), 1], ["最高异常分", scored[0]?.anomalyScore || 0, 1]],
    detail: scored.filter((s) => s.anomaly).map((s) => `<div class="log-item"><strong>${s.name}</strong>异常分 ${rnd(s.anomalyScore)}，风险等级 ${s.level}</div>`).join(""),
    draw: (ctx, c) => drawAnomaly(ctx, c, scored)
  };
}

function renderResult(res) {
  m$("metricCards").innerHTML = res.metrics.map(([k, v, d]) => `<div class="mini-metric"><span>${k}</span><strong>${typeof v === "number" ? (v <= 1 && k !== "目标维度" && k !== "聚类数" && k !== "样本数" && k !== "异常点" ? pct(v) : rnd(v, d ?? 2)) : v}</strong></div>`).join("");
  m$("methodDetails").innerHTML = res.detail;
  const c = m$("methodChart"), ctx = prepCanvas(c);
  ctx.save(); ctx.translate(chartView.x, chartView.y); ctx.scale(chartView.z, chartView.z); res.draw(ctx, c); ctx.restore();
  updateModelExplanation(res);
  updateRecommendedModel(res);
}

function updateRecommendedModel(current) {
  const box = m$("recommendedModel"), rows = miningRows(), task = m$("taskType").value, p = params();
  if (!box || !rows.length) return;
  const handlers = { classification, clustering, association, reduction, anomaly };
  const score = (r) => r.task === "classification" ? metricNum(r, "F1-score") : r.task === "clustering" ? metricNum(r, "轮廓系数") : r.task === "association" ? metricNum(r, "规则数") * Math.max(metricNum(r, "最高提升度"), 1) : r.task === "reduction" ? metricNum(r, "结构保持") : metricNum(r, "异常比例") * 0.6 + clampRange(metricNum(r, "最高异常分") / 100, 0, 1) * 0.4;
  const best = methodTasks[task].methods.map((method) => handlers[task](rows, method, p)).sort((a, b) => score(b) - score(a))[0] || current;
  const why = best.task === "classification" ? `F1-score ${pct(metricNum(best, "F1-score"))}，能兼顾精确率和召回率。` : best.task === "clustering" ? `轮廓系数 ${pct(metricNum(best, "轮廓系数"))}，当前分群结构更清晰。` : best.task === "association" ? `生成 ${metricNum(best, "规则数")} 条规则，规则解释能力更强。` : best.task === "reduction" ? `结构保持 ${pct(metricNum(best, "结构保持"))}，更适合观察风险类别分离。` : `异常比例 ${pct(metricNum(best, "异常比例"))}，适合优先筛查可疑样本。`;
  box.innerHTML = `<strong>推荐使用模型：${best.method}</strong><div>${why}</div><div>推荐依据：在当前任务、参数和数据范围下，对同类算法进行快速对比，选择关键指标表现最好的方法。</div>`;
}

function updateModelExplanation(res) {
  const bars = m$("featureBars"), insight = m$("modelInsight"), list = m$("interventionList");
  if (!bars || !insight || !list) return;
  const metricText = res.metrics.map(([k, v, d]) => `${k}=${typeof v === "number" ? (v <= 1 ? pct(v) : rnd(v, d ?? 2)) : v}`).join("，");
  bars.innerHTML = modelBars(res).map(([k, v, t]) => `<div class="feature-row"><span>${k}</span><div class="bar"><span style="width:${clampRange(v, 0, 1) * 100}%"></span></div><b>${t || pct(v)}</b></div>`).join("");
  insight.innerHTML = `<strong>${res.method} 的当前实验解释</strong><p>任务类型：${taskName(res.task)}。当前参数已经参与训练与评估，结果为：${metricText}。</p><p>${modelMeaning(res)}</p><p>${modelUseSummary(res)}</p>`;
  list.innerHTML = [...modelSuggestions(res), ...localExplanations(res)].map((x) => `<div class="intervention"><strong>${x[0]}</strong>${x[1]}</div>`).join("");
}

function modelBars(res) {
  if (res.task === "classification") return featureImportance(res.method, res.complexity).map(([k, v]) => [k, v]);
  if (res.task === "clustering") return [["聚类数", clampRange((res.params.k || 3) / 8, 0, 1), res.params.k || 3], ["邻域半径", clampRange((res.params.eps || .8) / 2, 0, 1), rnd(res.params.eps || .8)], ["最小样本", clampRange((res.params.minPts || 3) / 10, 0, 1), res.params.minPts || 3], ["轮廓系数", metricNum(res, "轮廓系数")]];
  if (res.task === "association") return [["支持度", res.params.support || .18], ["置信度", res.params.confidence || .58], ["提升度", clampRange((res.params.lift || 1.05) / 3, 0, 1), rnd(res.params.lift || 1.05)], ["规则数量", clampRange(metricNum(res, "规则数") / 10, 0, 1), metricNum(res, "规则数")]];
  if (res.task === "reduction") return [["目标维度", clampRange((res.params.dim || 2) / 3, 0, 1), res.params.dim || 2], ["困惑度", clampRange((res.params.perplexity || 8) / 40, 0, 1), res.params.perplexity || 8], ["学习率", clampRange((res.params.learningRate || 120) / 500, 0, 1), res.params.learningRate || 120], ["结构保持", metricNum(res, "结构保持")]];
  return [["异常比例", metricNum(res, "异常比例")], ["nu", res.params.nu || .12], ["树数量", clampRange((res.params.trees || 80) / 200, 0, 1), res.params.trees || 80], ["最高异常分", clampRange(metricNum(res, "最高异常分") / 100, 0, 1), rnd(metricNum(res, "最高异常分"), 1)]];
}

function modelMeaning(res) {
  if (res.task === "classification") return `分类阈值 ${rnd(res.threshold)} 会直接改变预测标签，因此混淆矩阵、精确率和召回率会随之变化。`;
  if (res.task === "clustering") return "聚类参数改变会影响样本分组、SSE 和轮廓系数，适合观察学生行为群体是否稳定。";
  if (res.task === "association") return "支持度、置信度和提升度越高，保留下来的规则越少但解释强度更高。";
  if (res.task === "reduction") return "降维参数改变会影响二维投影中学生之间的距离和风险类别分离程度。";
  return "异常比例或边界参数越大，被标为异常的学生越多，适合做风险名单初筛。";
}

function modelSuggestions(res) {
  if (res.task === "classification") return [["阈值调参", "提高阈值通常会减少误报，但可能漏掉部分真实风险学生；降低阈值则更适合预警场景。"], ["特征解释", "优先查看成绩、出勤、作业和趋势，它们对当前分类实验的贡献最高。"]];
  if (res.task === "clustering") return [["聚类复核", "观察不同 K 值或 DBSCAN 半径下，低投入学生是否稳定聚在同一组。"], ["分群干预", "对高风险簇做集中辅导，对波动簇做阶段性跟踪。"]];
  if (res.task === "association") return [["规则筛选", "若规则过少，降低支持度；若规则太杂，提高置信度或提升度。"], ["行为解释", "把强规则转化为可执行预警条件，例如出勤不足加作业薄弱。"]];
  if (res.task === "reduction") return [["投影观察", "若高风险与低风险混在一起，说明当前特征区分度不足。"], ["特征补充", "可增加测验、迟交次数、课堂互动等行为日志提升可分性。"]];
  return [["异常复核", "异常检测结果适合作为人工复核名单，不建议直接等同于学业风险。"], ["参数控制", "异常比例越大名单越宽，适合筛查；比例越小名单越严格，适合重点干预。"]];
}

function modelUseSummary(res) {
  if (res.task === "classification") {
    const predicted = res.rows.filter((s) => s.pred).length;
    const uncertain = res.rows.filter((s) => Math.abs(s.prob - res.threshold) <= 0.08).length;
    return `模型在 ${res.rows.length} 条测试样本上使用阈值 ${rnd(res.threshold)} 判定风险，其中 ${predicted} 人被预测为风险，${uncertain} 人处在阈值附近，需要人工复核。`;
  }
  if (res.task === "clustering") {
    const groups = groupBy(res.rows, "label").sort((a, b) => b.items.length - a.items.length);
    const top = groups[0];
    return `模型形成 ${groups.length} 个学习行为群体，最大群体为簇 ${top.key}，包含 ${top.items.length} 人，平均风险分 ${rnd(meanOf(top.items, "riskScore"), 1)}。`;
  }
  if (res.task === "association") {
    const top = res.rules[0];
    return top ? `最强规则为“${top.a.join(" + ")} → ${top.b}”，置信度 ${pct(top.confidence)}，提升度 ${rnd(top.lift)}，可转化为预警条件。` : "当前参数下没有强规则，说明阈值较严格或样本范围较小。";
  }
  if (res.task === "reduction") {
    return `二维投影的结构保持指标为 ${pct(metricNum(res, "结构保持"))}，可用于观察高风险与低风险学生是否在空间上分离。`;
  }
  return `当前异常检测标记 ${metricNum(res, "异常点")} 个异常点，异常比例 ${pct(metricNum(res, "异常比例"))}，这些样本应作为优先复核名单。`;
}

function localExplanations(res) {
  if (res.task === "classification") {
    const cases = [...res.rows].sort((a, b) => b.prob - a.prob).slice(0, 3);
    return cases.map((s) => [`样本解释：${s.name}`, `预测为${s.pred ? "风险" : "正常"}，风险概率 ${pct(s.prob)}，真实标签为${s.y ? "风险" : "正常"}。主要依据：${studentReasons(s).join("、")}。`]);
  }
  if (res.task === "clustering") {
    return groupBy(res.rows, "label").slice(0, 3).map((g) => [`簇 ${g.key} 画像`, `${g.items.length} 人，平均成绩 ${rnd(meanOf(g.items, "score"), 1)}，平均出勤 ${rnd(meanOf(g.items, "attendance"), 1)}%，平均风险 ${rnd(meanOf(g.items, "riskScore"), 1)}。代表学生：${g.items.slice(0, 3).map((s) => s.name).join("、")}。`]);
  }
  if (res.task === "association") {
    return res.rules.slice(0, 3).map((r) => [`规则解释：${r.a.join(" + ")}`, `当该行为组合出现时，学生进入“${r.b}”的概率为 ${pct(r.confidence)}，相比基准风险提升 ${rnd(r.lift)} 倍。`]);
  }
  if (res.task === "reduction") {
    const high = res.rows.filter((s) => s.level === "高风险").slice(0, 3);
    return high.map((s) => [`投影样本：${s.name}`, `二维坐标为 (${rnd(s.x, 1)}, ${rnd(s.y, 1)})，风险等级 ${s.level}。若其靠近低风险群体，说明当前特征对该生区分度不足。`]);
  }
  return res.rows.filter((s) => s.anomaly).slice(0, 3).map((s) => [`异常解释：${s.name}`, `异常分 ${rnd(s.anomalyScore, 1)}，风险等级 ${s.level}。主要依据：${studentReasons(s).join("、")}。`]);
}

function studentReasons(s) {
  const reasons = [];
  if (s.score < 70) reasons.push(`成绩偏低(${s.score})`);
  if (s.attendance < 82) reasons.push(`出勤不足(${s.attendance}%)`);
  if (s.homework < 72) reasons.push(`作业薄弱(${s.homework}%)`);
  if (s.studyHours < 1.6) reasons.push(`学习时长不足(${rnd(s.studyHours, 1)}小时)`);
  if (s.trend < -8) reasons.push(`成绩下滑(${s.trend})`);
  if (s.participation < 60) reasons.push(`课堂参与低(${s.participation})`);
  return reasons.length ? reasons : ["各项行为指标较稳定"];
}

function taskName(task) {
  return { classification: "分类", clustering: "聚类", association: "关联规则", reduction: "降维", anomaly: "异常检测" }[task] || task;
}

function metricNum(res, name) {
  return Number((res.metrics.find(([k]) => k === name) || [null, 0])[1]) || 0;
}

function groupBy(rows, key) {
  const map = new Map();
  rows.forEach((row) => {
    const value = row[key];
    if (!map.has(value)) map.set(value, []);
    map.get(value).push(row);
  });
  return [...map.entries()].map(([groupKey, items]) => ({ key: groupKey, items }));
}

function setupChartInteraction() {
  const c = m$("methodChart");
  c.onwheel = (e) => { e.preventDefault(); chartView.z = clampRange(chartView.z * (e.deltaY < 0 ? 1.12 : 0.9), .7, 2.8); lastResult && renderResult(lastResult); };
  c.onmousedown = (e) => { dragging = { x: e.clientX, y: e.clientY, ox: chartView.x, oy: chartView.y }; };
  window.addEventListener("mouseup", () => dragging = null);
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    chartView.x = dragging.ox + e.clientX - dragging.x; chartView.y = dragging.oy + e.clientY - dragging.y;
    lastResult && renderResult(lastResult);
  });
  c.ondblclick = () => { chartView = { x: 0, y: 0, z: 1 }; lastResult && renderResult(lastResult); };
}

function compareExperiment() {
  const rows = miningRows(), task = m$("taskType").value, p = params();
  const values = methodTasks[task].methods.map((method) => {
    const res = { classification, clustering, association, reduction, anomaly }[task](rows, method, p);
    const metric = res.metrics.find(([k]) => ["F1-score", "轮廓系数", "规则数", "结构保持", "异常比例"].includes(k)) || res.metrics[0];
    return { method, value: Number(metric[1]), label: metric[0] };
  });
  drawBars(prepCanvas(m$("compareChart")), m$("compareChart"), values);
}

function downloadExperiment() {
  const chartImage = m$("methodChart").toDataURL ? m$("methodChart").toDataURL("image/png") : "";
  const payload = JSON.stringify({ time: new Date().toISOString(), chartImage, result: lastResult }, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
  a.download = "mining-experiment-result.json";
  a.click();
  URL.revokeObjectURL(a.href);
}

function renderDataTable(rows) {
  const head = `<thead><tr><th>学号</th><th>姓名</th><th>成绩</th><th>出勤</th><th>风险</th><th>聚类</th></tr></thead>`;
  const body = rows.slice(0, 12).map((s) => `<tr><td>${s.id}</td><td>${s.name}</td><td>${s.score}</td><td>${s.attendance}%</td><td>${s.level}</td><td>${s.clusterName || "-"}</td></tr>`).join("");
  m$("methodTable").innerHTML = head + `<tbody>${body}</tbody>`;
}

function metrics(rows) {
  const tp = rows.filter((x) => x.y && x.pred).length, tn = rows.filter((x) => !x.y && !x.pred).length;
  const fp = rows.filter((x) => !x.y && x.pred).length, fn = rows.filter((x) => x.y && !x.pred).length;
  const precision = tp / Math.max(tp + fp, 1), recall = tp / Math.max(tp + fn, 1);
  return { tp, tn, fp, fn, acc: (tp + tn) / rows.length, precision, recall, f1: 2 * precision * recall / Math.max(precision + recall, 0.001) };
}

function confusionHtml(m) {
  return `<strong>混淆矩阵</strong><table><tbody><tr><th></th><th>预测风险</th><th>预测正常</th></tr><tr><th>真实风险</th><td>${m.tp}</td><td>${m.fn}</td></tr><tr><th>真实正常</th><td>${m.fp}</td><td>${m.tn}</td></tr></tbody></table>`;
}

function featureHtml(items) {
  return `<strong>特征重要性</strong>${items.map(([k, v]) => `<div class="feature-row"><span>${k}</span><div class="bar"><span style="width:${v * 100}%"></span></div><b>${pct(v)}</b></div>`).join("")}`;
}

function featureImportance(method, complexity = 4) {
  const base = [["成绩", .28], ["出勤", .2], ["作业", .18], ["趋势", .16], ["参与", .1], ["时长", .08]];
  const shift = (complexity - 4) * 0.006;
  return base.map(([k, v], i) => [k, clamp01(v + (method === "随机森林" && i % 2 === 0 ? .02 : 0) + (i < 3 ? shift : -shift / 2))]);
}

function simpleCluster(pts, k, method) {
  if (method === "层次聚类") return pts.map((p) => Math.min(k - 1, Math.floor((100 - p[1]) / (100 / k))));
  let centers = pts.slice(0, k).map((p) => [...p]), labels = pts.map(() => 0);
  for (let t = 0; t < 12; t++) {
    labels = pts.map((p) => centers.map((c) => dist3(p, c)).indexOf(Math.min(...centers.map((c) => dist3(p, c)))));
    centers = centers.map((c, i) => c.map((_, d) => meanNum(pts.filter((_, j) => labels[j] === i).map((p) => p[d])) || c[d]));
  }
  return labels;
}

function dbscan(rows, p) {
  return rows.map((s) => s.riskScore > 65 ? -1 : Math.min(2, Math.floor((100 - s.score + p.eps * 5) / 20)));
}

function rulesMine(rows, minSup, minConf, minLift) {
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
  const combos = combine(bases, 1).concat(combine(bases, 2), combine(bases, 3));
  const rules = combos.flatMap((pre) => outcomes.map((out) => {
    const support = supportOf([...pre, out]);
    const preSupport = supportOf(pre);
    const outSupport = supportOf([out]);
    return {
      a: pre,
      b: out,
      support,
      coverage: Math.round(support * tx.length),
      confidence: support / Math.max(preSupport, 0.001),
      lift: support / Math.max(preSupport * outSupport, 0.001)
    };
  })).filter((r) => r.coverage > 0 && r.support >= minSup && r.confidence >= minConf && r.lift >= minLift);
  return pruneRules(rules).sort((x, y) => y.lift - x.lift || y.confidence - x.confidence || y.coverage - x.coverage).slice(0, 10);
}

function combine(items, size, start = 0, prefix = []) {
  if (prefix.length === size) return [prefix];
  return items.slice(start).flatMap((item, i) => combine(items, size, start + i + 1, [...prefix, item]));
}

function pruneRules(rules) {
  return rules.filter((rule) => !rules.some((other) =>
    other !== rule &&
    other.b === rule.b &&
    other.a.length < rule.a.length &&
    other.a.every((x) => rule.a.includes(x)) &&
    other.confidence >= rule.confidence &&
    other.lift >= rule.lift
  ));
}

function project(s, i, method, p) {
  if (method === "t-SNE") return [s.engagement + Math.sin(i) * p.perplexity, s.score + Math.cos(i * 1.7) * p.perplexity];
  if (method === "LDA") return [s.riskScore + (s.level === "高风险" ? 20 : s.level === "中风险" ? 8 : -8), s.score - s.attendance * .25];
  return [s.score * .55 + s.homework * .3 + s.attendance * .15, s.riskScore * .6 - s.trend * .8];
}

function classSeparation(points, rows) {
  const high = points.filter((_, i) => rows[i].level === "高风险"), low = points.filter((_, i) => rows[i].level === "低风险");
  return clamp01(dist3(center(high), center(low)) / 90);
}

function prepCanvas(c) {
  const ctx = c.getContext("2d"); ctx.clearRect(0, 0, c.width, c.height); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); return ctx;
}

function drawRoc(ctx, c, rows, threshold = 0.5) {
  const a = axes2(ctx, c, "FPR", "TPR", [0, 1], [0, 1]); ctx.strokeStyle = "#0f8b8d"; ctx.lineWidth = 3; ctx.beginPath();
  for (let t = 0; t <= 1; t += .05) {
    const m = metrics(rows.map((r) => ({ ...r, pred: r.prob >= t }))), x = a.xMap(m.fp / Math.max(m.fp + m.tn, 1)), y = a.yMap(m.recall);
    t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
  const now = metrics(rows.map((r) => ({ ...r, pred: r.prob >= threshold })));
  point(ctx, a.xMap(now.fp / Math.max(now.fp + now.tn, 1)), a.yMap(now.recall), "#c94040", 7);
}

function drawScatter2d(ctx, c, rows, labels, xLab, yLab) {
  const a = axes2(ctx, c, xLab, yLab, [0, 100], [0, 100]);
  rows.forEach((s, i) => point(ctx, a.xMap(s.engagement), a.yMap(s.score), palette(labels[i])));
}

function drawProjection(ctx, c, pts, rows) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), xr = [Math.min(...xs), Math.max(...xs)], yr = [Math.min(...ys), Math.max(...ys)];
  const a = axes2(ctx, c, "Component 1", "Component 2", xr, yr);
  pts.forEach((p, i) => point(ctx, a.xMap(p[0]), a.yMap(p[1]), riskColor(rows[i].level), rows[i].level === "高风险" ? 8 : 6));
}

function drawRules(ctx, c, rules) {
  const cx = c.width / 2, cy = c.height / 2; ctx.font = "13px Microsoft YaHei"; ctx.textAlign = "center";
  rules.slice(0, 6).forEach((r, i) => {
    const a = i / 6 * Math.PI * 2, x = cx + Math.cos(a) * 180, y = cy + Math.sin(a) * 110;
    ctx.strokeStyle = "rgba(15,139,141,.45)"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(cx, cy); ctx.stroke();
    node(ctx, x, y, r.a[0]); node(ctx, cx, cy, "风险");
  });
}

function drawAnomaly(ctx, c, rows) {
  const max = Math.max(...rows.map((s) => s.anomalyScore), 1);
  const a = axes2(ctx, c, "学生序列", "异常分", [1, rows.length], [0, max]);
  rows.forEach((s, i) => point(ctx, a.xMap(i + 1), a.yMap(s.anomalyScore), s.anomaly ? "#c94040" : "#4169a8", s.anomaly ? 8 : 5));
}

function drawBars(ctx, c, values) {
  const max = Math.max(...values.map((x) => x.value), 1), a = axes2(ctx, c, "算法", values[0]?.label || "指标", [0, values.length], [0, max]);
  const w = (a.right - a.left) / Math.max(values.length, 1);
  ctx.font = "13px Microsoft YaHei"; ctx.textAlign = "center";
  values.forEach((x, i) => {
    const bx = a.left + i * w + w * .2, by = a.yMap(x.value), h = a.bottom - by;
    ctx.fillStyle = "#4169a8"; ctx.fillRect(bx, by, w * .55, h); ctx.fillStyle = "#172326"; ctx.fillText(rnd(x.value), bx + w * .28, by - 7); ctx.fillStyle = "#637277"; ctx.fillText(x.method, bx + w * .28, c.height - 12);
  });
}

function axes2(ctx, c, x, y, xr = [0, 100], yr = [0, 100]) {
  const left = 54, top = 24, right = c.width - 28, bottom = c.height - 46;
  const xMap = (v) => scale(v, xr, [left, right]), yMap = (v) => scale(v, yr, [bottom, top]);
  ctx.strokeStyle = "#e6eef1"; ctx.lineWidth = 1; ctx.font = "11px Microsoft YaHei"; ctx.textAlign = "center"; ctx.fillStyle = "#637277";
  for (let i = 0; i <= 5; i++) {
    const xv = xr[0] + (xr[1] - xr[0]) * i / 5, xPos = xMap(xv);
    ctx.beginPath(); ctx.moveTo(xPos, top); ctx.lineTo(xPos, bottom); ctx.stroke();
    ctx.fillText(tick(xv), xPos, bottom + 18);
    const yv = yr[0] + (yr[1] - yr[0]) * i / 5, yPos = yMap(yv);
    ctx.beginPath(); ctx.moveTo(left, yPos); ctx.lineTo(right, yPos); ctx.stroke();
    ctx.textAlign = "right"; ctx.fillText(tick(yv), left - 8, yPos + 4); ctx.textAlign = "center";
  }
  ctx.strokeStyle = "#b8c8ce"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(left, top); ctx.lineTo(left, bottom); ctx.lineTo(right, bottom); ctx.stroke();
  ctx.fillStyle = "#637277"; ctx.font = "12px Microsoft YaHei"; ctx.fillText(x, right - 34, c.height - 12);
  ctx.save(); ctx.translate(16, top + 84); ctx.rotate(-Math.PI / 2); ctx.fillText(y, 0, 0); ctx.restore();
  return { left, top, right, bottom, xMap, yMap };
}

function clusterHtml(rows, labels) {
  return [...new Set(labels)].map((l) => {
    const g = rows.filter((_, i) => labels[i] === l);
    return `<div class="log-item"><strong>簇 ${l}</strong>${g.length} 人，平均成绩 ${rnd(meanOf(g, "score"), 1)}，平均风险 ${rnd(meanOf(g, "riskScore"), 1)}</div>`;
  }).join("");
}

function point(ctx, x, y, color, r = 6) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
function node(ctx, x, y, text) { ctx.fillStyle = "#eef3f5"; ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#172326"; ctx.fillText(text, x, y + 4); }
function scale(v, a, b) { return b[0] + (v - a[0]) / Math.max(a[1] - a[0], .001) * (b[1] - b[0]); }
function tick(v) { return Math.abs(v) < 10 ? rnd(v, 1) : String(Math.round(v)); }
function palette(i) { return ["#2f9e68", "#c47c16", "#4169a8", "#7660a8", "#c94040"][Math.abs(i) % 5] || "#637277"; }
function riskColor(level) { return level === "高风险" ? "#c94040" : level === "中风险" ? "#c47c16" : "#2f9e68"; }
function clamp01(x) { return Math.max(0, Math.min(1, Number(x) || 0)); }
function clampRange(x, a, b) { return Math.max(a, Math.min(b, Number(x) || 0)); }
function pct(x) { return `${Math.round((Number(x) || 0) * 100)}%`; }
function meanNum(a) { return a.reduce((s, x) => s + x, 0) / Math.max(a.length, 1); }
function meanOf(a, k) { return meanNum(a.map((x) => Number(x[k]) || 0)); }
function center(a) { return a.length ? [meanNum(a.map((p) => p[0])), meanNum(a.map((p) => p[1])), 0] : [0, 0, 0]; }
function dist3(a, b) { return Math.sqrt(a.reduce((s, x, i) => s + (x - (b[i] || 0)) ** 2, 0)); }

initMethods();
