(function () {
  var MODELS = [
    { id: "sonnet", name: "Claude Sonnet（$3 输入 / $15 输出）", inPrice: 3.0, outPrice: 15.0 },
    { id: "gpt", name: "GPT 主力模型（$2.5 输入 / $10 输出）", inPrice: 2.5, outPrice: 10.0 },
    { id: "gemini", name: "Gemini Pro（$1.25 输入 / $5 输出）", inPrice: 1.25, outPrice: 5.0 },
    { id: "opus", name: "Claude Opus（$15 输入 / $75 输出）", inPrice: 15.0, outPrice: 75.0 }
  ];

  var PLANS = [
    { id: "gpt-plus", name: "ChatGPT Plus", usd: 20, cat: "chat", desc: "官方标准档 · 综合多模态与联网" },
    { id: "claude-pro", name: "Claude Pro", usd: 20, cat: "chat", desc: "官方标准档 · 长文档与代码分析" },
    { id: "gemini-pro", name: "Gemini AI Pro", usd: 20, cat: "chat", desc: "官方标准档 · 长上下文与云盘生态" },
    { id: "perplexity-pro", name: "Perplexity Pro", usd: 20, cat: "search", desc: "学术检索与来源引用整理" },
    { id: "cursor-pro", name: "Cursor Pro", usd: 20, cat: "code", desc: "AI 编辑器补全与对话额" },
    { id: "gh-copilot", name: "GitHub Copilot", usd: 10, cat: "code", desc: "轻量代码补全主力" },
    { id: "canva-pro", name: "Canva Pro", usd: 12.99, cat: "design", desc: "汇报 PPT 与海报排版" },
    { id: "claude-max", name: "Claude Max 5x", usd: 100, cat: "heavy", desc: "重度工程高频档" },
    { id: "gpt-pro", name: "ChatGPT Pro", usd: 200, cat: "heavy", desc: "顶配科研与高算力档" },
    { id: "gemini-ultra", name: "Gemini Ultra", usd: 249.99, cat: "heavy", desc: "重度多模态视频与高配额档" }
  ];

  var PRESETS = {
    student: ["gemini-pro", "canva-pro"],
    dev: ["claude-pro", "cursor-pro"],
    light: ["gpt-plus"],
    clear: []
  };

  var state = {
    inTok: 20000,
    outTok: 1500,
    calls: 25,
    days: 22,
    fx: 7.25,
    selected: { "claude-pro": true }
  };

  function el(id) { return document.getElementById(id); }
  function rmb(usd) { return usd * state.fx; }
  function fmtYen(v) { return "¥" + Math.round(v).toLocaleString("zh-CN"); }

  function initTabs() {
    var tabs = document.querySelectorAll(".tab");
    tabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = btn.getAttribute("data-tab");
        tabs.forEach(function (t) {
          var active = t === btn;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        el("panel-breakeven").classList.toggle("active", target === "breakeven");
        el("panel-budget").classList.toggle("active", target === "budget");
      });
    });
  }

  function initBreakeven() {
    var sel = el("model-select");
    MODELS.forEach(function (m) {
      var opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.name;
      sel.appendChild(opt);
    });
    sel.addEventListener("change", updateBreakeven);

    var segBtns = document.querySelectorAll("#ctx-seg .seg-btn");
    segBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        segBtns.forEach(function (x) { x.classList.remove("active"); });
        b.classList.add("active");
        state.inTok = Number(b.getAttribute("data-in"));
        state.outTok = Number(b.getAttribute("data-out"));
        updateBreakeven();
      });
    });

    el("calls-range").addEventListener("input", function (e) {
      state.calls = Number(e.target.value);
      updateBreakeven();
    });
    el("days-range").addEventListener("input", function (e) {
      state.days = Number(e.target.value);
      updateBreakeven();
    });
    el("fx-input").addEventListener("input", function (e) {
      var v = parseFloat(e.target.value);
      if (v >= 5 && v <= 10) {
        state.fx = v;
        updateBreakeven();
        renderPlans();
        updateBudget();
      }
    });
  }

  function updateBreakeven() {
    var mid = el("model-select").value || "sonnet";
    var model = MODELS.filter(function (m) { return m.id === mid; })[0] || MODELS[0];
    var perCallUsd = (state.inTok / 1e6) * model.inPrice + (state.outTok / 1e6) * model.outPrice;
    var perCallRmb = rmb(perCallUsd);
    var apiMoRmb = perCallRmb * state.calls * state.days;
    var sub20Rmb = rmb(20);
    var sub100Rmb = rmb(100);
    var beCalls = Math.ceil(20 / (perCallUsd * state.days));

    el("calls-val").textContent = String(state.calls);
    el("days-val").textContent = String(state.days);
    el("kpi-api").textContent = fmtYen(apiMoRmb);
    el("kpi-per-call").textContent = "单次约 ¥" + perCallRmb.toFixed(2);
    el("kpi-sub20").textContent = fmtYen(sub20Rmb);
    el("kpi-be").textContent = beCalls + " 次/天";
    el("kpi-be-note").textContent = state.calls >= beCalls ? "已超过临界点" : "低于临界点";

    var maxV = Math.max(apiMoRmb, sub100Rmb, sub20Rmb, 1);
    el("bar-api-txt").textContent = fmtYen(apiMoRmb);
    el("bar-20-txt").textContent = fmtYen(sub20Rmb);
    el("bar-100-txt").textContent = fmtYen(sub100Rmb);
    el("bar-api").style.width = Math.min(100, (apiMoRmb / maxV) * 100) + "%";
    el("bar-20").style.width = Math.min(100, (sub20Rmb / maxV) * 100) + "%";
    el("bar-100").style.width = Math.min(100, (sub100Rmb / maxV) * 100) + "%";

    var verdict = el("be-verdict");
    if (apiMoRmb > sub20Rmb) {
      verdict.classList.remove("api-win");
      var extra = apiMoRmb > sub100Rmb ? "（已高于 $100 档，可评估更高额度档位）" : "";
      verdict.textContent = "结论：包月明显更划算，每月比纯 API 省约 " + fmtYen(apiMoRmb - sub20Rmb) + extra + "。";
    } else {
      verdict.classList.add("api-win");
      verdict.textContent = "结论：当前用量偏轻，按量 API 更省钱；每天达到 " + beCalls + " 次后开月卡回本。";
    }
  }

  function renderPlans() {
    var box = el("plan-list");
    box.innerHTML = "";
    PLANS.forEach(function (p) {
      var checked = !!state.selected[p.id];
      var row = document.createElement("label");
      row.className = "plan-item" + (checked ? " selected" : "");
      row.innerHTML =
        '<div class="plan-left">' +
          '<input type="checkbox" class="plan-check" ' + (checked ? "checked" : "") + '>' +
          '<div><div class="plan-name">' + p.name + '</div><div class="plan-desc">' + p.desc + '</div></div>' +
        '</div>' +
        '<div class="plan-price"><strong>' + fmtYen(rmb(p.usd)) + '</strong><small>$' + p.usd + '/月</small></div>';
      row.querySelector("input").addEventListener("change", function (e) {
        if (e.target.checked) state.selected[p.id] = true;
        else delete state.selected[p.id];
        row.classList.toggle("selected", e.target.checked);
        updateBudget();
      });
      box.appendChild(row);
    });
  }

  function initBudget() {
    document.querySelectorAll(".chip[data-preset]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-preset");
        state.selected = {};
        (PRESETS[key] || []).forEach(function (id) { state.selected[id] = true; });
        renderPlans();
        updateBudget();
      });
    });

    el("btn-export").addEventListener("click", exportCanvasCard);
    el("btn-copy").addEventListener("click", copyTextBill);
  }

  function getSelectedPlans() {
    return PLANS.filter(function (p) { return !!state.selected[p.id]; });
  }

  function updateBudget() {
    var chosen = getSelectedPlans();
    var totalUsd = chosen.reduce(function (s, p) { return s + p.usd; }, 0);
    var totalRmb = rmb(totalUsd);
    el("sum-mo").textContent = fmtYen(totalRmb);
    el("sum-usd").textContent = "$" + totalUsd.toFixed(2) + " / 月";
    el("sum-yr").textContent = fmtYen(totalRmb * 12);
    el("sum-count").textContent = "已选 " + chosen.length + " 项";

    var chatCount = chosen.filter(function (p) { return p.cat === "chat"; }).length;
    var warn = el("overlap-warn");
    if (chatCount >= 2) {
      warn.classList.remove("hidden");
      warn.textContent = "防重复提醒：你同时勾选了 " + chatCount + " 个 $20 主力对话订阅，建议先只留 1 个主力，每月立省约 " + fmtYen(rmb(20 * (chatCount - 1))) + "。";
    } else {
      warn.classList.add("hidden");
    }
  }

  function copyTextBill() {
    var chosen = getSelectedPlans();
    var totalUsd = chosen.reduce(function (s, p) { return s + p.usd; }, 0);
    var lines = ["AI 订阅月度预算清单（官方参考价，汇率 " + state.fx + "）："];
    if (chosen.length === 0) lines.push("暂未选择任何订阅项目");
    chosen.forEach(function (p) {
      lines.push("- " + p.name + "：$" + p.usd + "/月（约 " + fmtYen(rmb(p.usd)) + "）");
    });
    lines.push("合计：$" + totalUsd.toFixed(2) + "/月（约 " + fmtYen(rmb(totalUsd)) + "/月，年约 " + fmtYen(rmb(totalUsd * 12)) + "）");
    var text = lines.join("\n");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        el("btn-copy").textContent = "已复制账单";
        setTimeout(function () { el("btn-copy").textContent = "复制文字账单"; }, 1800);
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    el("btn-copy").textContent = "已复制账单";
    setTimeout(function () { el("btn-copy").textContent = "复制文字账单"; }, 1800);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function exportCanvasCard() {
    var chosen = getSelectedPlans();
    var totalUsd = chosen.reduce(function (s, p) { return s + p.usd; }, 0);
    var c = el("card-canvas");
    var rowH = 74;
    var h = Math.max(560, 320 + chosen.length * rowH + 140);
    c.width = 750;
    c.height = h;
    var ctx = c.getContext("2d");

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 750, h);

    ctx.fillStyle = "#1e293b";
    roundRect(ctx, 40, 40, 670, h - 80, 28);
    ctx.fill();

    ctx.fillStyle = "#93c5fd";
    ctx.font = "600 22px -apple-system, PingFang SC, sans-serif";
    ctx.fillText("AI 订阅防重复预算清单（官方参考价）", 78, 108);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 50px -apple-system, PingFang SC, sans-serif";
    ctx.fillText(fmtYen(rmb(totalUsd)) + " / 月", 78, 178);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 22px -apple-system, PingFang SC, sans-serif";
    ctx.fillText("约 $" + totalUsd.toFixed(2) + " · 年折合 " + fmtYen(rmb(totalUsd * 12)) + " · 汇率 " + state.fx, 78, 222);

    ctx.strokeStyle = "rgba(148,163,184,0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(78, 256);
    ctx.lineTo(672, 256);
    ctx.stroke();

    var y = 304;
    if (chosen.length === 0) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "500 24px -apple-system, PingFang SC, sans-serif";
      ctx.fillText("暂未勾选订阅项目", 78, y);
    } else {
      chosen.forEach(function (p) {
        ctx.fillStyle = "rgba(255,255,255,0.06)";
        roundRect(ctx, 74, y - 38, 602, 58, 14);
        ctx.fill();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 24px -apple-system, PingFang SC, sans-serif";
        ctx.fillText(p.name, 96, y);
        ctx.fillStyle = "#60a5fa";
        ctx.font = "700 24px -apple-system, PingFang SC, sans-serif";
        var txt = "$" + p.usd + " ≈ " + fmtYen(rmb(p.usd));
        var w = ctx.measureText(txt).width;
        ctx.fillText(txt, 654 - w, y);
        y += rowH;
      });
    }

    ctx.fillStyle = "#64748b";
    ctx.font = "500 18px -apple-system, PingFang SC, sans-serif";
    ctx.fillText("仅供参考 · 实际价格以官网结算页为准 · 本地离线生成", 78, h - 78);

    var dataUrl = c.toDataURL("image/png");
    el("download-link").href = dataUrl;
    el("export-wrap").classList.remove("hidden");
  }

  initTabs();
  initBreakeven();
  renderPlans();
  initBudget();
  updateBreakeven();
  updateBudget();
})();
