/*
 * Simple Climate Card for Home Assistant
 * Basic heaters and fans in one card: one dense row per device with a status
 * pill and small -/+ controls. Single file, no build step, no dependencies.
 */
const CARD_VERSION = '1.0.0';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => String(s).replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const decimals = (step) => (step < 1 ? 1 : 0);

const STYLE = `
:host{display:block}
ha-card{overflow:hidden;container-type:inline-size;background:var(--ha-card-background,var(--card-background-color,transparent))}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}
.title{padding:12px 14px 0;font-size:16px;font-weight:700;color:var(--primary-text-color)}
.row{--c:var(--success-color,#2e9e5b);--t:var(--primary-color,#03a9f4)}
.row.heat{--c:var(--state-climate-heat-color,#ff8c00)}
.row.cool{--c:var(--state-climate-cool-color,#2b9af9)}
.row.off,.row.na{--c:var(--disabled-text-color,#9a9da6)}
.bright .row{--c:#22c55e;--t:#03a9f4}
.bright .row.heat{--c:#ff8a3d}
.bright .row.cool{--c:#38bdf8}
.bright .row.off,.bright .row.na{--c:#9a9da6}
.row+.row{border-top:1px solid var(--divider-color)}
.main{display:grid;grid-template-columns:40px minmax(0,1fr) auto;grid-template-areas:"bd name adj" "bd pill adj";column-gap:10px;row-gap:3px;align-items:center;padding:9px 12px}
.bd{grid-area:bd;width:40px;height:40px;border-radius:50%;background:var(--c);display:grid;place-items:center;margin-top:1px;transition:background .3s}
.bd ha-icon{--mdc-icon-size:22px;color:#111;display:inline-flex}
.heat .bd ha-icon{animation:glow 1.6s ease-in-out infinite}
.spin .bd ha-icon{animation:rot var(--dur,1.4s) linear infinite}
@keyframes glow{50%{transform:scale(1.15)}}
@keyframes rot{to{transform:rotate(360deg)}}
.name{grid-area:name;align-self:end;font-size:16px;font-weight:700;line-height:1;color:var(--primary-text-color);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{grid-area:pill;justify-self:start;align-self:start;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 11px;border-radius:999px;font-size:12px;line-height:1.4;background:color-mix(in srgb,var(--c) 20%,transparent);color:var(--c);transition:background .3s}
.bright .pill{background:var(--c);color:#111;font-weight:600}
.adj{grid-area:adj;align-self:center;display:flex;align-items:stretch;gap:4px}
.stp{width:30px;height:30px;border-radius:50%;background:var(--secondary-background-color,rgba(127,127,127,.15));color:var(--primary-text-color);display:grid;place-items:center}
.stp ha-icon{--mdc-icon-size:14px;color:inherit;display:inline-flex}
.stp:disabled{opacity:.35;cursor:default}
.tgt{width:56px;height:30px;border-radius:999px;display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1.2;background:color-mix(in srgb,var(--t) 20%,transparent);color:var(--t);white-space:nowrap;overflow:hidden}
.bright .tgt{background:var(--t);color:#111;font-weight:600}
.row.off .tgt,.row.na .tgt{background:var(--secondary-background-color,rgba(127,127,127,.15));color:var(--secondary-text-color);font-weight:400}
.row.na .adj{opacity:.35}
@container (max-width:410px){
 .main{grid-template-columns:36px minmax(0,1fr) auto;column-gap:8px;padding:9px 10px}
 .bd{width:36px;height:36px}.bd ha-icon{--mdc-icon-size:20px}
 .adj{gap:3px}.stp{width:28px;height:28px}.tgt{width:50px;height:28px;font-size:13px}
}
.empty{padding:16px;color:var(--secondary-text-color);text-align:center}
`;

/** Turn an entity state into what the row should show. */
function describe(st, pending) {
  const domain = st.entity_id.split('.')[0];
  const a = st.attributes || {};
  const s = st.state;
  if (['unavailable', 'unknown'].includes(s)) {
    return { domain, tone: 'na', icon: 'mdi:help-circle-outline', pill: cap(s), tgt: '—', down: false, up: false, showAdj: domain === 'climate' || !!(Number(a.supported_features) & 1) };
  }
  if (domain === 'fan') {
    const on = s === 'on';
    const supportsPct = !!(Number(a.supported_features) & 1) || a.percentage_step !== undefined;
    const step = num(a.percentage_step) || 100 / 3;
    const pct = pending !== undefined ? pending : num(a.percentage);
    const dur = pct ? `${Math.max(0.5, 2.4 - (pct / 100) * 1.8).toFixed(1)}s` : '1.4s';
    return {
      domain, tone: on ? 'ok' : 'off', icon: on ? 'mdi:fan' : 'mdi:power', spin: on, dur,
      pill: on ? 'On' : 'Off',
      tgt: !on ? 'Off' : pct !== null ? `${Math.round(pct)}%` : 'On',
      showAdj: supportsPct, down: on, up: on ? pct === null || pct < 99.5 : true, step, pct,
    };
  }
  // climate
  const step = num(a.target_temp_step) || (num(a.precision) && a.precision < 1 ? 0.5 : 1);
  const target = pending !== undefined ? pending : num(a.temperature);
  const cur = num(a.current_temperature);
  let tone;
  let label;
  if (s === 'off') { tone = 'off'; label = 'Off'; }
  else if (a.hvac_action === 'heating') { tone = 'heat'; label = 'Heating'; }
  else if (a.hvac_action === 'cooling') { tone = 'cool'; label = 'Cooling'; }
  else if (a.hvac_action === 'idle' || a.hvac_action === 'off') { tone = 'ok'; label = 'Idle'; }
  else if (!a.hvac_action) {
    const heating = cur !== null && target !== null && cur < target;
    tone = heating ? 'heat' : 'ok';
    label = heating ? 'Heating' : 'Idle';
  } else { tone = 'ok'; label = cap(a.hvac_action); }
  const on = s !== 'off';
  return {
    domain, tone, icon: !on ? 'mdi:power' : tone === 'cool' ? 'mdi:snowflake' : 'mdi:fire',
    pill: label + (cur !== null ? ` · ${cur.toFixed(1)}°` : ''),
    tgt: on && target !== null ? `${target.toFixed(decimals(step))}°` : '—',
    showAdj: true, down: on && target !== null, up: on && target !== null, step, target,
    min: num(a.min_temp) ?? 7, max: num(a.max_temp) ?? 35,
  };
}

class SimpleClimateCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._pending = {};
    this._timers = {};
    this.shadowRoot.addEventListener('click', (e) => this._onClick(e));
  }

  static getStubConfig(_hass, entities) {
    return { entities: [{ entity: (entities || []).find((e) => e.startsWith('climate.')) || '' }] };
  }

  static getConfigForm() {
    return {
      schema: [
        { name: 'title', selector: { text: {} } },
        { name: 'pill_style', selector: { select: { mode: 'dropdown', options: [{ value: 'bright', label: 'Bright' }, { value: 'soft', label: 'Soft' }] } } },
        {
          name: 'entities',
          selector: {
            object: {
              multiple: true,
              label_field: 'name',
              fields: {
                name: { label: 'Name', selector: { text: {} } },
                entity: { label: 'Entity', required: true, selector: { entity: { domain: ['climate', 'fan'] } } },
              },
            },
          },
        },
      ],
      computeLabel: (s) => cap(s.name),
    };
  }

  setConfig(config) {
    if (!config || !Array.isArray(config.entities) || !config.entities.length) throw new Error('Specify at least one entry under "entities".');
    config.entities.forEach((e, i) => { if (!e || !e.entity) throw new Error(`entities[${i}] needs an "entity".`); });
    this._config = { pill_style: 'bright', ...config };
    this._render();
  }

  getCardSize() { return this._config ? this._config.entities.length + (this._config.title ? 1 : 0) : 1; }

  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this._config) return;
    let changed = !old;
    this._config.entities.forEach((e) => {
      const id = e.entity;
      if (old && old.states[id] === hass.states[id]) return;
      changed = true;
      const p = this._pending[id];
      const st = hass.states[id];
      if (p !== undefined && st) {
        const cur = num(st.attributes.temperature ?? st.attributes.percentage);
        if (cur !== null && Math.abs(cur - p) < 0.6) delete this._pending[id];
      }
    });
    if (changed) this._render();
  }

  _call(domain, service, data) { this._hass.callService(domain, service, data); }

  _commit(id, domain, value) {
    this._pending[id] = value;
    this._render();
    clearTimeout(this._timers[id]);
    this._timers[id] = setTimeout(() => {
      if (domain === 'fan') this._call('fan', 'set_percentage', { entity_id: id, percentage: Math.round(value) });
      else this._call('climate', 'set_temperature', { entity_id: id, temperature: value });
      this._timers[id] = setTimeout(() => { delete this._pending[id]; this._render(); }, 8000);
    }, 600);
  }

  _onClick(e) {
    const b = e.target.closest('button[data-a]');
    if (!b || !this._hass) return;
    const id = this._config.entities[Number(b.dataset.i)].entity;
    const st = this._hass.states[id];
    if (!st) return;
    const d = describe(st, this._pending[id]);
    const a = b.dataset.a;
    if (a === 'pw') {
      const on = d.domain === 'fan' ? st.state === 'on' : st.state !== 'off';
      this._call(d.domain, on ? 'turn_off' : 'turn_on', { entity_id: id });
      return;
    }
    const dir = a === 'up' ? 1 : -1;
    if (d.domain === 'fan') {
      if (st.state !== 'on') {
        if (dir > 0) this._call('fan', 'turn_on', { entity_id: id, percentage: Math.round(d.step) });
        return;
      }
      const n = Math.round((d.pct ?? 100) / d.step);
      if (dir < 0 && n <= 1) { this._call('fan', 'turn_off', { entity_id: id }); delete this._pending[id]; this._render(); return; }
      this._commit(id, 'fan', Math.min(100, Math.round((n + dir) * d.step)));
      return;
    }
    const base = d.target;
    if (base === null) return;
    const next = Math.round(Math.min(d.max, Math.max(d.min, base + dir * d.step)) * 100) / 100;
    this._commit(id, 'climate', next);
  }

  _render() {
    const c = this._config;
    if (!c || !this._hass) return;
    const rows = c.entities.map((e, i) => {
      const st = this._hass.states[e.entity];
      if (!st) return `<div class="row na"><div class="empty">${esc(e.entity)} not found</div></div>`;
      const d = describe({ ...st, entity_id: e.entity }, this._pending[e.entity]);
      const name = e.name || st.attributes.friendly_name || e.entity;
      const adj = d.showAdj
        ? `<div class="adj"><button class="stp" data-i="${i}" data-a="dn" title="Lower" ${d.down ? '' : 'disabled'}><ha-icon icon="mdi:minus"></ha-icon></button><div class="tgt">${esc(d.tgt)}</div><button class="stp" data-i="${i}" data-a="up" title="Raise" ${d.up ? '' : 'disabled'}><ha-icon icon="mdi:plus"></ha-icon></button></div>`
        : '';
      return `<div class="row ${d.tone} ${d.spin ? 'spin' : ''}" style="${d.dur ? `--dur:${d.dur}` : ''}"><div class="main">
        <button class="bd" data-i="${i}" data-a="pw" title="Turn ${d.tone === 'off' ? 'on' : 'off'}"><ha-icon icon="${d.icon}"></ha-icon></button>
        <div class="name">${esc(name)}</div><div class="pill">${esc(d.pill)}</div>${adj}
      </div></div>`;
    });
    this.shadowRoot.innerHTML = `<style>${STYLE}</style><ha-card class="${c.pill_style === 'soft' ? '' : 'bright'}">${c.title ? `<div class="title">${esc(c.title)}</div>` : ''}${rows.join('')}</ha-card>`;
  }
}

if (!customElements.get('simple-climate-card')) customElements.define('simple-climate-card', SimpleClimateCard);

window.customCards = window.customCards || [];
window.customCards.push({
  type: 'simple-climate-card',
  name: 'Simple Climate Card',
  description: 'Basic heaters and fans in one compact card with status pills and -/+ controls.',
  preview: true,
});

console.info(`%c SIMPLE-CLIMATE-CARD %c ${CARD_VERSION}`, 'color:white;background:blue;font-weight:700', 'color:blue;background:white;font-weight:700');
