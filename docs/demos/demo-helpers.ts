import { html, nothing, type TemplateResult } from "lit";

export function serializeFormData(form: HTMLFormElement): string {
  const data = new FormData(form);
  const payload: Record<string, string | string[]> = {};
  for (const [key, value] of data.entries()) {
    const str = String(value);
    const existing = payload[key];
    if (existing === undefined) {
      payload[key] = str;
    } else if (Array.isArray(existing)) {
      existing.push(str);
    } else {
      payload[key] = [existing, str];
    }
  }
  return JSON.stringify(payload, null, 2);
}

export function renderFormOutput(json: string): TemplateResult | typeof nothing {
  if (!json) {
    return nothing;
  }
  return html`
    <div class="output-panel" role="status" aria-live="polite">
      <span class="control-label">Submitted FormData</span>
      <pre><code>${json}</code></pre>
    </div>
  `;
}
