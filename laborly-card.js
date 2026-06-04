/*
 * Lovelace custom card pour Laborly.
 *
 * Affiche en un coup d'œil :
 *   - Header marque (palette ocean #0891B2) + nom user + taux horaire
 *   - 3 KPI : aujourd'hui / semaine / mois (valeur + minutes)
 *   - Barre 7 jours (sparkline minutes)
 *   - Breakdown catégories ce mois (top 5)
 *   - Card foyer si l'user est dans un foyer (composition + restants)
 *   - Dernière entrée (timeline)
 *
 * Installation :
 *   1. Copie ce fichier dans /config/www/laborly-card.js
 *   2. Ajoute la resource Lovelace : Settings → Dashboards → ⋮ → Resources
 *      → /local/laborly-card.js (type: JavaScript Module)
 *   3. Ajoute la card dans ton dashboard :
 *        type: custom:laborly-card
 *        entity_prefix: sensor.laborly  (= prefix par défaut, à adapter)
 *
 * Pas de framework, juste LitElement (déjà chargé par HA). Heritage
 * total du theming HA (--primary-text-color, --card-background-color,
 * etc.) → la card s'adapte automatiquement au thème actif.
 */

const LitElement = customElements.get("home-assistant-main")
  ? Object.getPrototypeOf(customElements.get("home-assistant-main"))
  : Object.getPrototypeOf(customElements.get("hui-view"));
const html = LitElement.prototype.html;
const css = LitElement.prototype.css;

const BRAND_COLOR = "#0891B2";
const BRAND_SOFT = "rgba(8, 145, 178, 0.12)";

const SCOPE_COLOR = {
  membres: "#0891B2",
  enfants: "#F59E0B",
  bebes: "#EC4899",
  personnes_agees: "#8B5CF6",
  individuelle: "#94A3B8",
};
const SCOPE_LABEL = {
  membres: "Foyer",
  enfants: "Enfants",
  bebes: "Bébés",
  personnes_agees: "Personnes âgées",
  individuelle: "Toi",
};

class LaborlyCard extends LitElement {
  static get properties() {
    return {
      hass: {},
      config: {},
    };
  }

  static get styles() {
    return css`
      :host {
        display: block;
      }
      ha-card {
        padding: 0;
        overflow: hidden;
      }
      .header {
        background: var(--brand-color, ${BRAND_COLOR});
        color: white;
        padding: 16px 18px;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .logo {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        font-weight: 700;
      }
      .header-text .title {
        font-size: 18px;
        font-weight: 700;
        line-height: 1.1;
      }
      .header-text .subtitle {
        font-size: 12px;
        opacity: 0.85;
        margin-top: 2px;
      }
      .body {
        padding: 16px;
        display: grid;
        gap: 16px;
      }
      .kpis {
        display: grid;
        grid-template-columns: 1fr 1fr 1fr;
        gap: 10px;
      }
      .kpi {
        background: var(--card-background-color);
        border: 1px solid var(--divider-color);
        border-radius: 12px;
        padding: 10px 12px;
      }
      .kpi .label {
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--secondary-text-color);
      }
      .kpi .value {
        font-size: 22px;
        font-weight: 700;
        color: var(--brand-color, ${BRAND_COLOR});
        margin-top: 4px;
        font-variant-numeric: tabular-nums;
      }
      .kpi .detail {
        font-size: 11px;
        color: var(--secondary-text-color);
        margin-top: 2px;
        font-variant-numeric: tabular-nums;
      }
      .section-title {
        font-size: 13px;
        font-weight: 600;
        color: var(--primary-text-color);
        margin-bottom: 6px;
      }
      .sparkline {
        display: flex;
        align-items: flex-end;
        gap: 4px;
        height: 60px;
      }
      .bar {
        flex: 1;
        background: ${BRAND_SOFT};
        border-radius: 4px 4px 0 0;
        position: relative;
        min-height: 2px;
      }
      .bar .bar-fill {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: var(--brand-color, ${BRAND_COLOR});
        border-radius: 4px 4px 0 0;
      }
      .bar .bar-label {
        position: absolute;
        bottom: -16px;
        left: 0;
        right: 0;
        text-align: center;
        font-size: 9px;
        color: var(--secondary-text-color);
      }
      .sparkline-wrap {
        padding-bottom: 18px;
      }
      .cat-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .cat-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
      }
      .cat-dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .cat-name {
        flex: 1;
        color: var(--primary-text-color);
      }
      .cat-pct {
        color: var(--secondary-text-color);
        font-variant-numeric: tabular-nums;
      }
      .scope-bar {
        display: flex;
        height: 8px;
        border-radius: 4px;
        overflow: hidden;
        background: var(--divider-color);
        margin-top: 8px;
      }
      .scope-bar div {
        height: 100%;
      }
      .household {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 6px;
      }
      .hh-cell {
        background: var(--card-background-color);
        border: 1px solid var(--divider-color);
        border-radius: 8px;
        padding: 6px 4px;
        text-align: center;
      }
      .hh-cell .hh-n {
        font-size: 18px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--primary-text-color);
      }
      .hh-cell .hh-l {
        font-size: 10px;
        color: var(--secondary-text-color);
      }
      .invite-note {
        margin-top: 8px;
        font-size: 12px;
        color: var(--brand-color, ${BRAND_COLOR});
        text-align: right;
      }
      .latest {
        background: var(--card-background-color);
        border: 1px solid var(--divider-color);
        border-radius: 10px;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .latest .latest-icon {
        font-size: 18px;
      }
      .latest .latest-text {
        flex: 1;
      }
      .latest .latest-name {
        font-size: 13px;
        font-weight: 600;
        color: var(--primary-text-color);
      }
      .latest .latest-meta {
        font-size: 11px;
        color: var(--secondary-text-color);
        margin-top: 2px;
      }
      .empty {
        text-align: center;
        color: var(--secondary-text-color);
        font-size: 13px;
        padding: 12px;
      }
      .list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 8px;
        background: var(--card-background-color, transparent);
        border: 1px solid var(--divider-color);
        border-radius: 8px;
      }
      .row .dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .row-text {
        flex: 1;
        min-width: 0;
      }
      .row-name {
        font-size: 13px;
        font-weight: 500;
        color: var(--primary-text-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .row-meta {
        font-size: 11px;
        color: var(--secondary-text-color);
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
    `;
  }

  setConfig(config) {
    this.config = {
      entity_prefix: "sensor.laborly",
      ...config,
    };
  }

  getCardSize() {
    return 6;
  }

  _state(suffix) {
    const id = `${this.config.entity_prefix}_${suffix}`;
    return this.hass?.states?.[id];
  }

  _value(suffix, fallback = "—") {
    const s = this._state(suffix);
    if (!s || s.state === "unavailable" || s.state === "unknown") return fallback;
    return s.state;
  }

  _attrs(suffix) {
    return this._state(suffix)?.attributes ?? {};
  }

  _fmtEuros(v) {
    const n = Number(v);
    if (!isFinite(n)) return "—";
    return n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
  }

  _fmtMinutes(v) {
    const n = Number(v);
    if (!isFinite(n) || n <= 0) return "0 min";
    const h = Math.floor(n / 60);
    const m = n % 60;
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} h`;
    return `${h} h ${String(m).padStart(2, "0")}`;
  }

  render() {
    if (!this.hass) return html``;
    const valueToday = this._value("value_today", "0");
    const valueWeek = this._value("value_week", "0");
    const valueMonth = this._value("value_month", "0");
    const minTodayState = this._state("minutes_today");
    const minWeekState = this._state("minutes_week");
    const minMonthState = this._state("minutes_month");
    const minToday = Number(minTodayState?.state ?? 0);
    const minWeek = Number(minWeekState?.state ?? 0);
    const minMonth = Number(minMonthState?.state ?? 0);

    const last7 = this._attrs("minutes_week").last_7_days ?? [];
    const byCat = this._attrs("minutes_month").by_category ?? [];
    const byScope = this._attrs("minutes_month").by_scope ?? [];

    const hh = this._attrs("household_members");
    const hasHousehold = hh && hh.size > 0;

    const latest = this._attrs("latest_entry_minutes").latest_entry;
    const recentEntries =
      this._attrs("recent_entries").recent_entries ?? [];
    const mealsToday = this._attrs("meals_today").meals_today ?? null;
    const recentDishes =
      this._attrs("recent_dishes").recent_dishes ?? [];

    return html`
      <ha-card>
        <div class="header">
          <div class="logo">L</div>
          <div class="header-text">
            <div class="title">Laborly</div>
            <div class="subtitle">Tout ménage mérite salaire</div>
          </div>
        </div>

        <div class="body">
          ${this._renderKpis(valueToday, valueWeek, valueMonth, minToday, minWeek, minMonth)}
          ${this._renderSparkline(last7)}
          ${this._renderCategories(byCat, minMonth)}
          ${byScope.length > 0 ? this._renderScopes(byScope, minMonth) : ""}
          ${recentEntries.length > 0 ? this._renderRecentEntries(recentEntries) : ""}
          ${mealsToday && mealsToday.count > 0 ? this._renderMealsToday(mealsToday) : ""}
          ${recentDishes.length > 0 ? this._renderRecentDishes(recentDishes) : ""}
          ${hasHousehold ? this._renderHousehold(hh) : ""}
          ${latest ? this._renderLatest(latest) : ""}
        </div>
      </ha-card>
    `;
  }

  _renderRecentEntries(entries) {
    const top = entries.slice(0, 5);
    return html`
      <div>
        <div class="section-title">Tâches récentes</div>
        <div class="list">
          ${top.map((it) => {
            const dt = it.started_at ? new Date(it.started_at) : null;
            const when = dt
              ? dt.toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            const dot = it.category_color || "#999";
            return html`
              <div class="row">
                <span class="dot" style="background:${dot}"></span>
                <div class="row-text">
                  <div class="row-name">${it.task_name || "—"}</div>
                  <div class="row-meta">
                    ${it.category_name ? html`${it.category_name} · ` : ""}
                    ${this._fmtMinutes(it.duration_minutes)} ·
                    ${this._fmtEuros((it.value_cents ?? 0) / 100)}
                    ${when ? html` · ${when}` : ""}
                  </div>
                </div>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  _renderMealsToday(meals) {
    const labels = {
      breakfast: "Petit-déj",
      lunch: "Déjeuner",
      snack: "Goûter",
      dinner: "Dîner",
      other: "Autre",
    };
    const order = ["breakfast", "lunch", "snack", "dinner", "other"];
    const byKind = meals.by_kind || {};
    const blocks = order
      .map((k) => ({ k, items: byKind[k] || [] }))
      .filter((b) => b.items.length > 0);
    if (blocks.length === 0) return "";
    return html`
      <div>
        <div class="section-title">Repas d'aujourd'hui</div>
        <div class="list">
          ${blocks.map(
            (b) => html`
              <div class="row">
                <div class="row-text">
                  <div class="row-name">${labels[b.k] || b.k}</div>
                  <div class="row-meta">
                    ${b.items
                      .map((it) => `${it.icon || ""} ${it.name}`.trim())
                      .join(", ")}
                  </div>
                </div>
              </div>
            `,
          )}
        </div>
      </div>
    `;
  }

  _renderRecentDishes(dishes) {
    const top = dishes.slice(0, 5);
    return html`
      <div>
        <div class="section-title">Plats récents</div>
        <div class="list">
          ${top.map(
            (d) => html`
              <div class="row">
                <div class="row-text">
                  <div class="row-name">
                    ${d.icon ? html`${d.icon} ` : ""}${d.name || "—"}
                  </div>
                  <div class="row-meta">
                    ${d.category ? html`${d.category} · ` : ""}${d.date}
                  </div>
                </div>
              </div>
            `,
          )}
        </div>
      </div>
    `;
  }

  _renderKpis(vT, vW, vM, mT, mW, mM) {
    return html`
      <div class="kpis">
        <div class="kpi">
          <div class="label">Aujourd'hui</div>
          <div class="value">${this._fmtEuros(vT)}</div>
          <div class="detail">${this._fmtMinutes(mT)}</div>
        </div>
        <div class="kpi">
          <div class="label">7 jours</div>
          <div class="value">${this._fmtEuros(vW)}</div>
          <div class="detail">${this._fmtMinutes(mW)}</div>
        </div>
        <div class="kpi">
          <div class="label">30 jours</div>
          <div class="value">${this._fmtEuros(vM)}</div>
          <div class="detail">${this._fmtMinutes(mM)}</div>
        </div>
      </div>
    `;
  }

  _renderSparkline(daily) {
    if (!daily || daily.length === 0) return "";
    const max = Math.max(1, ...daily.map((d) => d.minutes ?? 0));
    return html`
      <div>
        <div class="section-title">7 derniers jours</div>
        <div class="sparkline-wrap">
          <div class="sparkline">
            ${daily.map((d) => {
              const pct = ((d.minutes ?? 0) / max) * 100;
              const dt = new Date(d.date);
              const label = dt.toLocaleDateString("fr-FR", { weekday: "narrow" });
              return html`
                <div class="bar">
                  <div class="bar-fill" style="height:${pct}%"></div>
                  <div class="bar-label">${label}</div>
                </div>
              `;
            })}
          </div>
        </div>
      </div>
    `;
  }

  _renderCategories(byCat, total) {
    if (!byCat || byCat.length === 0 || total <= 0) return "";
    const top = byCat.slice(0, 5);
    return html`
      <div>
        <div class="section-title">Top catégories (mois)</div>
        <div class="cat-list">
          ${top.map((c) => {
            const pct = Math.round(((c.minutes ?? 0) / total) * 100);
            return html`
              <div class="cat-row">
                <div class="cat-dot" style="background:${c.color || "var(--brand-color)"}"></div>
                <div class="cat-name">${c.name}</div>
                <div class="cat-pct">${pct} %</div>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  _renderScopes(byScope, total) {
    if (!byScope || byScope.length < 2 || total <= 0) return "";
    return html`
      <div>
        <div class="section-title">Pour qui</div>
        <div class="scope-bar">
          ${byScope.map((s) => {
            const pct = ((s.minutes ?? 0) / total) * 100;
            const color = SCOPE_COLOR[s.scope] ?? SCOPE_COLOR.individuelle;
            return html`<div style="width:${pct}%;background:${color}"></div>`;
          })}
        </div>
        <div class="cat-list" style="margin-top:8px">
          ${byScope.map((s) => {
            const pct = Math.round(((s.minutes ?? 0) / total) * 100);
            return html`
              <div class="cat-row">
                <div class="cat-dot" style="background:${SCOPE_COLOR[s.scope]}"></div>
                <div class="cat-name">${SCOPE_LABEL[s.scope] || s.scope}</div>
                <div class="cat-pct">${pct} %</div>
              </div>
            `;
          })}
        </div>
      </div>
    `;
  }

  _renderHousehold(hh) {
    const remaining = hh.remaining_invites ?? 0;
    return html`
      <div>
        <div class="section-title">Foyer · ${hh.name || ""}</div>
        <div class="household">
          <div class="hh-cell">
            <div class="hh-n">${hh.adults ?? 0}</div>
            <div class="hh-l">Adultes</div>
          </div>
          <div class="hh-cell">
            <div class="hh-n">${hh.children ?? 0}</div>
            <div class="hh-l">Enfants</div>
          </div>
          <div class="hh-cell">
            <div class="hh-n">${hh.babies ?? 0}</div>
            <div class="hh-l">Bébés</div>
          </div>
          <div class="hh-cell">
            <div class="hh-n">${hh.elders ?? 0}</div>
            <div class="hh-l">Aînés</div>
          </div>
        </div>
        ${remaining > 0
          ? html`<div class="invite-note">
              Plus que ${remaining} invitation${remaining > 1 ? "s" : ""} à envoyer
            </div>`
          : ""}
      </div>
    `;
  }

  _renderLatest(latest) {
    const dt = latest.started_at ? new Date(latest.started_at) : null;
    const when = dt
      ? dt.toLocaleDateString("fr-FR", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";
    return html`
      <div>
        <div class="section-title">Dernière tâche</div>
        <div class="latest">
          <div class="latest-icon">🕒</div>
          <div class="latest-text">
            <div class="latest-name">${latest.task_name || "—"}</div>
            <div class="latest-meta">
              ${this._fmtMinutes(latest.duration_minutes)} · ${this._fmtEuros((latest.value_cents ?? 0) / 100)}
              ${when ? html` · ${when}` : ""}
            </div>
          </div>
        </div>
      </div>
    `;
  }
}

customElements.define("laborly-card", LaborlyCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: "laborly-card",
  name: "Laborly",
  description: "Vue Laborly : KPI + sparkline + catégories + foyer",
  preview: true,
});
