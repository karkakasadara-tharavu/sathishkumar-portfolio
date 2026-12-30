(() => {
  // 1. Light / Dark theme toggle (respects system preference until user overrides)
  const root = document.documentElement;
  const toggleBtn = document.getElementById("theme-toggle");

  const getEffectiveTheme = () => {
    const saved = localStorage.getItem("sa-theme");
    if (saved === "light" || saved === "dark") return saved;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };

  const applyTheme = (theme, persist = false) => {
    if (persist) {
      root.setAttribute("data-theme", theme);
      localStorage.setItem("sa-theme", theme);
    }
    if (toggleBtn) {
      const isDark = theme === "dark";
      toggleBtn.setAttribute("aria-pressed", String(isDark));
      toggleBtn.querySelector(".theme-label").textContent = isDark ? "Light" : "Dark";
    }
  };

  const savedTheme = localStorage.getItem("sa-theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme, true);
  } else {
    applyTheme(getEffectiveTheme(), false);
  }

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (!localStorage.getItem("sa-theme")) {
      applyTheme(e.matches ? "dark" : "light", false);
    }
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      const next = getEffectiveTheme() === "dark" ? "light" : "dark";
      applyTheme(next, true);
    });
  }

  // 2. Interactive Architecture Blueprint Tabs
  const tabs = document.querySelectorAll(".tab-btn");
  const panels = document.querySelectorAll(".diagram-panel");

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.getAttribute("aria-controls");
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      panels.forEach((p) => {
        p.hidden = p.id !== targetId;
      });
    });
  });

  // 3. Clickable SVG Node Inspector
  const nodeNotes = {
    "sf-wh": {
      title: "Snowflake Warehouses (Single Write Owner)",
      body: "One engine owns writes, Iceberg compaction, manifest rewrites, and snapshot expiration per domain table—preventing competing maintenance jobs and commit conflicts."
    },
    "sf-horizon": {
      title: "Snowflake Horizon Catalog",
      body: "Enforces native Dynamic Data Masking and Row Access Policies for Snowflake SQL consumers, and exposes table metadata via the Horizon Iceberg REST Catalog API."
    },
    "rest-api": {
      title: "Iceberg REST / Apache Polaris Bridge",
      body: "Replaces expensive JDBC pushdown (Database Federation) with metadata-only Catalog Federation. Databricks resolves Iceberg snapshots here, then reads Parquet directly from cloud storage."
    },
    "db-uc": {
      title: "Databricks Unity Catalog Foreign Catalog",
      body: "Critical security rule: because Databricks reads Parquet directly from storage, Snowflake-native masking does not run during Databricks reads. Curated Gold views in Unity Catalog mirror Row Filters, Column Masks, and audit logging."
    },
    "db-genie": {
      title: "AI/BI Genie & Serverless SQL",
      body: "Domain analysts and Genie spaces query strictly curated Unity Catalog views—never raw foreign tables—delivering zero-copy analytics without spinning up Snowflake warehouses."
    },
    "iceberg-store": {
      title: "Enterprise Cloud Object Storage (Apache Iceberg)",
      body: "Single copy of Parquet files + Iceberg metadata in the same cloud region. Direct end-user IAM is blocked; all access flows via vended credentials or scoped External Locations."
    },
    "sandbox": {
      title: "1. Dev Sandbox UI & Drift Sync",
      body: "Production Genie spaces stay locked to CAN_RUN. Analysts iterate in Dev, and platform teams periodically run `databricks bundle generate genie-space` to pull UI improvements back into Git via PR."
    },
    "git-pr": {
      title: "2. Git + Declarative Automation Bundles",
      body: "Genie spaces live as thin YAML pointers (`bundle/databricks.yml`) plus parameterized `.geniespace.json` files using `${CATALOG_NAME}` tokens—decoupled from upstream data-pipeline bundles."
    },
    "validator": {
      title: "3. Pre-Flight Governance Validator",
      body: "`scripts/validate_genie_bundle.py` blocks PRs with >8 tables, raw/bronze references, hardcoded dev/prod catalogs, personal emails, prompt bloat (>10 text rules), or benchmark questions leaked into example SQL."
    },
    "oidc-prod": {
      title: "4. Service Principal OIDC Promotion",
      body: "Zero static PATs. GitHub Actions authenticates via OIDC Service Principals, substitutes target catalog tokens, runs `databricks bundle validate`, and enforces code-declared group RBAC in QA and Prod."
    },
    "ctx-1": {
      title: "Layer 1 · Unity Catalog Metadata",
      body: "Clear table/column comments, synonyms, and PK/FK constraints are the highest-leverage prompt engineering layer—fix metadata before adding text instructions."
    },
    "ctx-2": {
      title: "Layer 2 · Curated Gold Views",
      body: "Pre-join complex dimensions and pre-calculate fiscal calendars/status flags upstream so Genie never guesses joins across 30 normalized tables."
    },
    "ctx-3": {
      title: "Layer 3 · Certified SQL Expressions",
      body: "Encode canonical formulas (Net Revenue, Gross Margin %) as SQL expressions and example queries so every user gets the exact same definition."
    },
    "ctx-4": {
      title: "Layer 4 · Minimal Text Instructions",
      body: "Reserve plain-text rules strictly for edge-case business behavior that cannot be expressed in SQL or metadata, and keep them short and non-contradictory."
    },
    "p-parse": {
      title: "P · Parse Legacy Estates",
      body: "Extract MSTR Schema/Application Objects (Attributes, Metrics, Documents) and Cognos Framework Manager lineage plus 90-day usage telemetry before writing a single line of DAX."
    },
    "p-rat": {
      title: "R · Rationalize (Cut 40–60% Clutter)",
      body: "Retire unused reports, consolidate parameterized duplicates into single governed Power BI reports, and route pixel-perfect printouts to Paginated Reports."
    },
    "p-infer": {
      title: "I · Infer Canonical Star Grain & RLS",
      body: "Strip out report-level SQL workarounds, standardize fact grain, and translate legacy MSTR Security Filters / Cognos Security Views into centralized RLS bridge tables."
    },
    "p-synth": {
      title: "S · Synthesize in PBIP + TMDL",
      body: "Author Direct Lake semantic models in human-readable TMDL under Git, using M-parameter Deployment Pipeline rules so QA/Prod models cleanly rebind to target Lakehouses."
    },
    "p-mig": {
      title: "M · Migrate & Prove Parity",
      body: "Run legacy BI and Power BI in parallel across fiscal periods and regional slices—signing off cutover only when automated variance stays under 0.01%."
    },
    "saa-1": {
      title: "SAA Layer 1 · Arrival Assurance",
      body: "Confirms upstream mirrors, files, or lakehouse partitions landed inside their SLA window with non-zero payloads before triggering downstream refreshes."
    },
    "saa-2": {
      title: "SAA Layer 2 · Schema Assurance",
      body: "Detects column renames and breaking type shifts early—protecting Direct Lake semantic models with pre-flight checks and safe legacy column fallbacks."
    },
    "saa-3": {
      title: "SAA Layer 3 · Quality & Quarantine",
      body: "Isolates failing rows (null keys, invalid codes) into a Quarantine table tagged with `pipeline_run_id` instead of letting bad data silently poison dashboards."
    },
    "saa-4": {
      title: "SAA Layer 4 · Volume & KPI Parity",
      body: "Checks rolling row-count bands and reconciles headline KPIs between legacy MSTR/Cognos outputs and Power BI prior to production cutover."
    }
  };

  document.querySelectorAll(".svg-node").forEach((node) => {
    const activate = () => {
      const diagram = node.getAttribute("data-diagram");
      const key = node.getAttribute("data-node");
      const panel = document.getElementById(`panel-${diagram}`);
      const inspector = document.getElementById(`inspector-${diagram}`);
      const info = nodeNotes[key];
      if (!panel || !inspector || !info) return;

      panel.querySelectorAll(".svg-node").forEach((n) => n.classList.remove("is-selected"));
      node.classList.add("is-selected");
      const badge = document.createElement("span");
      badge.className = "inspector-badge";
      badge.textContent = "Selected Component";
      const para = document.createElement("p");
      const strong = document.createElement("strong");
      strong.textContent = `${info.title}: `;
      para.append(strong, document.createTextNode(info.body));
      inspector.replaceChildren(badge, para);
    };

    node.addEventListener("click", activate);
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });
})();
