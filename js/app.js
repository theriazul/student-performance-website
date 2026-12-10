(() => {
  const root = document.documentElement;
  const themeButtons = [...document.querySelectorAll("[data-mode]")];
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  function applyTheme(mode) {
    const resolved = mode === "system" ? (systemDark.matches ? "dark" : "light") : mode;
    root.dataset.mode = mode;
    root.dataset.theme = resolved;
    themeButtons.forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
    try { localStorage.setItem("sp-theme-mode", mode); } catch (_) {}
  }
  let savedMode = "system";
  try { savedMode = localStorage.getItem("sp-theme-mode") || "system"; } catch (_) {}
  applyTheme(savedMode);
  themeButtons.forEach(button => button.addEventListener("click", () => applyTheme(button.dataset.mode)));
  systemDark.addEventListener?.("change", () => {
    if (root.dataset.mode === "system") applyTheme("system");
  });

  const menuButton = document.getElementById("mobileMenu");
  const nav = document.getElementById("navLinks");
  menuButton.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
    nav.classList.remove("open"); menuButton.setAttribute("aria-expanded", "false");
  }));

  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, {threshold: 0.12});
  document.querySelectorAll(".reveal").forEach(el => revealObserver.observe(el));

  const categories = {
    school:["GP","MS"], sex:["F","M"], address:["R","U"], famsize:["GT3","LE3"],
    Pstatus:["A","T"], Mjob:["at_home","health","other","services","teacher"],
    Fjob:["at_home","health","other","services","teacher"], reason:["course","home","other","reputation"],
    guardian:["father","mother","other"], schoolsup:["no","yes"], famsup:["no","yes"],
    fatherd:["no","yes"], activities:["no","yes"], nursery:["no","yes"], higher:["no","yes"],
    internet:["no","yes"], romantic:["no","yes"]
  };
  const ranges = {
    age:[15,22,16], Medu:[0,4,2], Fedu:[0,4,2], traveltime:[1,4,1],
    studytime:[1,4,2], failures:[0,3,0], famrel:[1,5,4], freetime:[1,5,3],
    goout:[1,5,3], Dalc:[1,5,1], Walc:[1,5,1], health:[1,5,3], absences:[0,32,0]
  };
  const featureOrder = ["school","sex","age","address","famsize","Pstatus","Medu","Fedu","Mjob","Fjob","reason","guardian","traveltime","studytime","failures","schoolsup","famsup","fatherd","activities","nursery","higher","internet","romantic","famrel","freetime","goout","Dalc","Walc","health","absences"];
  const fields = document.getElementById("featureFields");
  featureOrder.forEach(name => {
    const wrap = document.createElement("div"); wrap.className = "field";
    const label = document.createElement("label"); label.htmlFor = `f-${name}`; label.textContent = name;
    let input;
    if (categories[name]) {
      input = document.createElement("select");
      categories[name].forEach(value => {
        const option = document.createElement("option"); option.value = value; option.textContent = value; input.appendChild(option);
      });
    } else {
      const [min,max,initial] = ranges[name];
      input = document.createElement("input"); input.type = "number";
      input.min = min; input.max = max; input.step = 1; input.value = initial;
      input.required = true;
    }
    input.id = `f-${name}`; input.name = name;
    wrap.append(label,input); fields.appendChild(wrap);
  });

  const apiBase = (window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");
  const apiState = document.getElementById("apiState");
  apiState.textContent = apiBase ? "API connection: configured (checked when you submit)" : "API connection: not configured";
  const form = document.getElementById("predictionForm");
  const button = document.getElementById("predictButton");
  const title = document.getElementById("resultTitle");
  const text = document.getElementById("resultText");
  const badge = document.getElementById("resultBadge");
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!apiBase) {
      title.textContent = "API not connected yet";
      text.textContent = "The research dashboard is ready. To enable real predictions, deploy the Python backend and add its base URL to frontend/js/config.js.";
      badge.className = "result-badge neutral"; badge.textContent = "Connection required";
      return;
    }
    const features = {};
    for (const name of featureOrder) {
      const el = document.getElementById(`f-${name}`);
      features[name] = categories[name] ? el.value : Number(el.value);
      if (!categories[name] && (!Number.isFinite(features[name]) || features[name] < Number(el.min) || features[name] > Number(el.max))) {
        el.focus(); title.textContent = "Check the input range"; text.textContent = `Please enter a valid value for ${name}.`; return;
      }
    }
    button.disabled = true; button.textContent = "Analyzing example…";
    title.textContent = "Requesting model output"; text.textContent = "Sending the example values to the configured research API."; badge.className = "result-badge neutral"; badge.textContent = "Processing";
    try {
      const response = await fetch(`${apiBase}/predict`, {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({features})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || data.error || `API error (${response.status})`);
      const prediction = String(data.prediction);
      title.textContent = prediction === "Below-pass" ? "Below-pass prediction" : prediction === "Pass" ? "Pass prediction" : "Model response";
      text.textContent = "This is the output of the trained research model for the example values submitted.";
      badge.className = `result-badge ${prediction === "Pass" ? "pass" : prediction === "Below-pass" ? "below" : "neutral"}`;
      badge.textContent = prediction;
      apiState.textContent = "API connection: response received";
    } catch (error) {
      title.textContent = "Prediction request failed";
      text.textContent = error.message || "Could not reach the API. Check its deployment status and CORS settings.";
      badge.className = "result-badge neutral"; badge.textContent = "API error";
    } finally {
      button.disabled = false; button.innerHTML = 'Run research prediction <span>↗</span>';
    }
  });
})();
