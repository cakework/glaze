export type ComponentCategory =
  | "Actions"
  | "Forms"
  | "Surfaces"
  | "Navigation"
  | "Overlays"
  | "Feedback"
  | "Theme";

export interface ComponentAnatomyItem {
  readonly part: string;
  readonly description: string;
}

export interface ComponentAttributeDoc {
  readonly name: string;
  readonly type: string;
  readonly defaultValue: string;
  readonly description: string;
}

export interface ComponentSlotDoc {
  readonly name: string;
  readonly description: string;
}

export interface ComponentEventDoc {
  readonly name: string;
  readonly detail: string;
  readonly description: string;
}

export interface ComponentKeyboardRow {
  readonly key: string;
  readonly action: string;
}

export interface ComponentPracticePair {
  readonly title: string;
  readonly good: string;
  readonly bad: string;
  readonly goodCode?: string;
  readonly badCode?: string;
}

export interface ComponentDoc {
  readonly slug: string;
  readonly name: string;
  readonly tag: string;
  readonly category: ComponentCategory;
  readonly summary: string;
  readonly snippet: string;
  readonly useCases: readonly string[];
  readonly cautions: readonly string[];
  readonly related: readonly string[];
  readonly anatomy: readonly ComponentAnatomyItem[];
  readonly attributes: readonly ComponentAttributeDoc[];
  readonly slots: readonly ComponentSlotDoc[];
  readonly events: readonly ComponentEventDoc[];
  readonly tokens: readonly string[];
  readonly keyboard: readonly ComponentKeyboardRow[];
  readonly ariaNotes: readonly string[];
  readonly practices: readonly ComponentPracticePair[];
}

export const CORE_COMPONENTS: readonly ComponentDoc[] = [
  {
    slug: "button",
    name: "Button",
    tag: "<gz-button>",
    category: "Actions",
    summary:
      "Form-associated action button with five emphasis variants and built-in loading state.",
    snippet: `<gz-button variant="primary">Create release</gz-button>
<gz-button variant="soft">Preview changes</gz-button>
<gz-button variant="secondary">Cancel</gz-button>
<gz-button variant="danger">Delete workspace</gz-button>`,
    useCases: [
      "Use primary for the single main action, soft for a tinted accent alternative, and secondary or ghost for supporting actions.",
      "Use loading for async commands instead of disabled so focus and width stay stable.",
      "Use accessible-when-disabled when a disabled button needs keyboard focus for a tooltip.",
    ],
    cautions: [
      'Default type is "button", not "submit". Set type="submit" explicitly to submit enclosing forms.',
      "Use native <a> links for page navigation instead of click handlers on <gz-button>.",
      "Native disabled removes the button from Tab order and blocks keyboard access to wrapping tooltips.",
    ],
    related: ["copy-button", "segmented", "dialog"],
    anatomy: [
      { part: "button", description: "Native <button> host target with focus ring and hit area." },
      {
        part: "prefix (slot)",
        description: "Leading icon before the label, hidden while loading is true.",
      },
      {
        part: "spinner",
        description: "Centered progress indicator shown when loading is true.",
      },
      { part: "label", description: "Default slot wrapper for button text." },
      { part: "suffix (slot)", description: "Trailing icon after the label." },
    ],
    attributes: [
      {
        name: "variant",
        type: '"primary" | "soft" | "secondary" | "ghost" | "danger"',
        defaultValue: '"primary"',
        description:
          "Emphasis style: primary fill, soft accent tint, secondary bordered surface, ghost transparent, or danger red.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "Height: sm (30px / 1.875rem), md (36px / 2.25rem), or lg (42px / 2.625rem).",
      },
      {
        name: "type",
        type: '"button" | "submit" | "reset"',
        defaultValue: '"button"',
        description:
          'Default "button" does not submit. "submit" calls requestSubmit() and "reset" calls reset().',
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks clicks, dims to 0.5 opacity, and inherits fieldset[disabled].",
      },
      {
        name: "accessible-when-disabled",
        type: "boolean",
        defaultValue: "false",
        description:
          'Uses aria-disabled="true" instead of native disabled so focus and tooltips still work.',
      },
      {
        name: "loading",
        type: "boolean",
        defaultValue: "false",
        description:
          'Overlays spinner, keeps width via visibility: hidden, sets aria-busy="true", and blocks clicks.',
      },
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field identifier stored on the form-associated element.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Optional value paired with name on the host.",
      },
      {
        name: "href",
        type: "string",
        defaultValue: '""',
        description:
          "Renders an anchor <a> with button styling instead of <button> when non-empty.",
      },
      {
        name: "target",
        type: "string",
        defaultValue: '""',
        description: 'Link browsing context when href is set (for example, "_blank").',
      },
      {
        name: "rel",
        type: "string",
        defaultValue: '""',
        description:
          'Link relationship when href is set. Defaults to "noopener noreferrer" when target="_blank".',
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Accessible aria-label applied to the inner button or link element.",
      },
      {
        name: "pressed",
        type: "boolean | undefined",
        defaultValue: "undefined",
        description:
          'Property-only toggle state that sets aria-pressed="true" or "false" on the inner button.',
      },
    ],
    slots: [
      { name: "(default)", description: "Visible button label text." },
      {
        name: "prefix",
        description: "Leading icon before the label, hidden while loading.",
      },
      { name: "suffix", description: "Trailing icon after the label." },
    ],
    events: [
      {
        name: "click",
        detail: "MouseEvent",
        description: "Native click event, stopped in capture phase when disabled or loading.",
      },
    ],
    tokens: [
      "--gz-ink-solid",
      "--gz-ink-solid-hover",
      "--gz-ink-solid-fg",
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-danger-solid",
      "--gz-control-sm",
      "--gz-control-md",
      "--gz-control-lg",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus to or from the button." },
      {
        key: "Enter",
        action: "Activates the button and triggers submit or reset when configured.",
      },
      { key: "Space", action: "Activates the button on key release." },
    ],
    ariaNotes: [
      "Delegates host focus to the inner native <button> and responds to fieldset[disabled].",
      'Sets aria-busy="true" and aria-disabled="true" while loading, keeping focus and constant width.',
      'Uses aria-disabled="true" instead of native disabled when accessible-when-disabled is set.',
      "Provide visible text in the default slot (or aria-label for icon-only buttons).",
      "Disables width and spinner motion when prefers-reduced-motion: reduce is active.",
    ],
    practices: [
      {
        title: "Use loading instead of disabled for in-flight actions",
        good: "Set loading during async work so the button keeps focus, holds width, and blocks duplicate clicks.",
        bad: "Do not toggle disabled during submission because native disabled drops focus back to document body.",
        goodCode: `<gz-button type="submit" loading>Save invoice</gz-button>`,
        badCode: `<gz-button type="submit" disabled>Saving invoice</gz-button>`,
      },
      {
        title: "Pair accessible-when-disabled with tooltips",
        good: "Add accessible-when-disabled inside <gz-tooltip> so keyboard users can focus the button and read the reason.",
        bad: "Do not wrap a plain disabled button in <gz-tooltip> because native disabled removes it from Tab order.",
        goodCode: `<gz-tooltip content="Only billing admins can export invoices"><gz-button variant="secondary" disabled accessible-when-disabled>Export CSV</gz-button></gz-tooltip>`,
        badCode: `<gz-tooltip content="Only billing admins can export invoices"><gz-button variant="secondary" disabled>Export CSV</gz-button></gz-tooltip>`,
      },
    ],
  },
  {
    slug: "copy-button",
    name: "Copy Button",
    tag: "<gz-copy-button>",
    category: "Actions",
    summary: "Copies plain text to the clipboard with a timed inline confirmation.",
    snippet: `<gz-copy-button
  size="sm"
  value="pnpm add @cakeworkco/glaze"
  label="Copy command"
  copied-label="Copied"
></gz-copy-button>`,
    useCases: [
      "Use beside code snippets, CLI commands, API keys, or hashes for one-click copying.",
      "Pick over <gz-button> plus <gz-toast> when you want self-contained inline copied feedback.",
      "Listen to gz-copy-error when restricted contexts require a manual copy fallback.",
    ],
    cautions: [
      "Requires HTTPS or localhost because navigator.clipboard.writeText fails in insecure contexts.",
      "Clipboard write failures emit gz-copy-error silently unless your app listens and shows a fallback.",
      "A long copied-label widens the button on click and shifts adjacent inline content.",
    ],
    related: ["button", "toast", "tooltip"],
    anatomy: [
      {
        part: "button",
        description:
          "Native <button> with 1px border, elevated surface, and success state while copied.",
      },
      { part: "icon", description: "Layered copy icon and animated checkmark SVG." },
      { part: "label", description: "Polite live region displaying label or copied-label." },
    ],
    attributes: [
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Exact string passed to navigator.clipboard.writeText().",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '"Copy"',
        description: "Resting button text before copy.",
      },
      {
        name: "copied-label",
        type: "string",
        defaultValue: '"Copied"',
        description: "Confirmation text shown after a successful copy.",
      },
      {
        name: "timeout",
        type: "number",
        defaultValue: "1400",
        description: "Milliseconds before returning to the resting label.",
      },
      {
        name: "size",
        type: '"sm" | "md"',
        defaultValue: '"sm"',
        description: "Height: sm (30px / 1.875rem) or md (36px / 2.25rem).",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks clipboard writes and dims the button.",
      },
    ],
    slots: [],
    events: [
      {
        name: "gz-copy",
        detail: "{ value: string }",
        description: "Fired after navigator.clipboard.writeText() resolves.",
      },
      {
        name: "gz-copy-error",
        detail: "{ error: unknown }",
        description: "Fired when the Clipboard API is unavailable or rejects.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-fg-primary",
      "--gz-success-bg",
      "--gz-success-border",
      "--gz-success-fg",
      "--gz-control-sm",
      "--gz-control-md",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus to or from the copy button." },
      { key: "Enter", action: "Copies value to the clipboard." },
      { key: "Space", action: "Copies value to the clipboard." },
    ],
    ariaNotes: [
      "Delegates host focus to the inner native <button>.",
      'Renders the label inside aria-live="polite" so screen readers announce the copied state automatically.',
      'Marks copy and checkmark SVGs aria-hidden="true" so assistive tech reads only the label.',
      "Provide a specific label such as Copy token when multiple copy buttons share a page.",
      "Disables checkmark pop and width transitions when prefers-reduced-motion: reduce is active.",
    ],
    practices: [
      {
        title: "Keep label and copied-label close in width",
        good: "Keep label and copied-label short and similar in length to avoid shifting nearby controls.",
        bad: "Do not put a sentence in copied-label because the button widens on click and jumps.",
        goodCode: `<gz-copy-button value="pnpm add @cakeworkco/glaze" label="Copy" copied-label="Copied"></gz-copy-button>`,
        badCode: `<gz-copy-button value="pnpm add @cakeworkco/glaze" label="Copy" copied-label="Copied command to system clipboard"></gz-copy-button>`,
      },
      {
        title: "Keep the button visible beside long commands",
        good: "Put min-width: 0 and overflow-x: auto on <pre>, and flex-shrink: 0 on <gz-copy-button>.",
        bad: "Do not place the button inside a nowrap block where long commands push it off-screen.",
        goodCode: `<div style="display: flex; align-items: center; gap: 0.75rem;"><pre style="margin: 0; min-width: 0; overflow-x: auto;"><code>curl -sS https://api.example.com/v1/health | jq .</code></pre><gz-copy-button style="flex-shrink: 0;" value="curl -sS https://api.example.com/v1/health | jq ." label="Copy" copied-label="Copied"></gz-copy-button></div>`,
        badCode: `<div style="white-space: nowrap;"><code>curl -sS https://api.example.com/v1/health | jq .</code> <gz-copy-button value="curl -sS https://api.example.com/v1/health | jq ." label="Copy"></gz-copy-button></div>`,
      },
    ],
  },
  {
    slug: "segmented",
    name: "Segmented",
    tag: "<gz-segmented>",
    category: "Actions",
    summary:
      "Single-select radiogroup for two to five short options with a sliding active indicator.",
    snippet: `<gz-segmented value="7d" label="Time range">
  <gz-segmented-item value="24h">24h</gz-segmented-item>
  <gz-segmented-item value="7d">7d</gz-segmented-item>
  <gz-segmented-item value="30d">30d</gz-segmented-item>
</gz-segmented>`,
    useCases: [
      "Use for two to five short, equal-weight options like time windows or billing intervals.",
      "Pick over <gz-select> when all options must stay visible for single-click switching.",
      "Use for toolbar view switches (List, Board, Calendar) that update the current surface.",
    ],
    cautions: [
      "Use <gz-select> for more than five choices or multi-word labels that overflow one line.",
      "Use <gz-tabs> instead when each selection reveals a distinct tabpanel below.",
      "Set label on <gz-segmented> because the radiogroup has no visible heading of its own.",
    ],
    related: ["tabs", "select", "theme-toggle"],
    anatomy: [
      { part: "group", description: 'Recessed track container with role="radiogroup".' },
      { part: "indicator", description: "Sliding elevated surface behind the selected item." },
      {
        part: "gz-segmented-item",
        description: 'Slotted option with role="radio" and label part.',
      },
    ],
    attributes: [
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Value of the currently selected <gz-segmented-item>.",
      },
      {
        name: "size",
        type: '"sm" | "md"',
        defaultValue: '"md"',
        description: "Track height: sm (30px / 1.875rem) or md (36px / 2.25rem).",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: 'Disables every option and sets aria-disabled="true" on the group.',
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Accessible name applied as aria-label on the radiogroup.",
      },
      {
        name: "value (item)",
        type: "string",
        defaultValue: '""',
        description: "Unique option value on each <gz-segmented-item>.",
      },
      {
        name: "disabled (item)",
        type: "boolean",
        defaultValue: "false",
        description: "Disables one item and skips it during arrow-key cycling.",
      },
      {
        name: "accessible-when-disabled (item)",
        type: "boolean",
        defaultValue: "false",
        description:
          'Keeps a disabled item focusable during arrow-key cycling with aria-disabled="true".',
      },
    ],
    slots: [
      { name: "(default)", description: "One or more <gz-segmented-item> children." },
      {
        name: "(item default)",
        description: "Visible option text or icon inside <gz-segmented-item>.",
      },
    ],
    events: [
      {
        name: "gz-change",
        detail: "{ value: string }",
        description: "Fired when the user selects a different option.",
      },
    ],
    tokens: [
      "--gz-bg-surface",
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-shadow-sm",
      "--gz-control-sm",
      "--gz-control-md",
      "--gz-focus-ring",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Moves focus to the active item (or first enabled item).",
      },
      {
        key: "ArrowRight / ArrowDown",
        action: "Selects and focuses the next enabled item, wrapping around.",
      },
      {
        key: "ArrowLeft / ArrowUp",
        action: "Selects and focuses the previous enabled item, wrapping around.",
      },
      { key: "Home / End", action: "Selects and focuses the first or last enabled item." },
      { key: "Enter / Space", action: "Activates the focused item." },
    ],
    ariaNotes: [
      'Applies role="radiogroup" on the track and role="radio" on each <gz-segmented-item> automatically.',
      "Manages aria-checked, roving tabindex (0 active, -1 others), and aria-disabled automatically.",
      "Provide the label attribute so screen readers announce the group name via aria-label.",
      "Add accessible-when-disabled on locked items inside <gz-tooltip> so arrow keys can reach them.",
      "Tracks viewport and font resizes with ResizeObserver to keep the indicator aligned.",
    ],
    practices: [
      {
        title: "Keep choices short and bounded",
        good: "Limit tracks to two to five short labels and switch to <gz-select> for longer lists.",
        bad: "Do not pack six or more multi-word labels into a horizontal track that overflows.",
        goodCode: `<gz-segmented value="monthly" label="Billing interval"><gz-segmented-item value="monthly">Monthly</gz-segmented-item><gz-segmented-item value="annual">Annual</gz-segmented-item></gz-segmented>`,
        badCode: `<gz-segmented value="us-east" label="Region"><gz-segmented-item value="us-east">US East (Virginia)</gz-segmented-item><gz-segmented-item value="us-west">US West (Oregon)</gz-segmented-item><gz-segmented-item value="eu-central">EU Central (Frankfurt)</gz-segmented-item><gz-segmented-item value="eu-west">EU West (Dublin)</gz-segmented-item><gz-segmented-item value="ap-northeast">Asia Pacific (Tokyo)</gz-segmented-item><gz-segmented-item value="ap-southeast">Asia Pacific (Singapore)</gz-segmented-item></gz-segmented>`,
      },
      {
        title: "Label the group and expose locked options",
        good: "Set label on <gz-segmented> and add accessible-when-disabled on locked items wrapped in <gz-tooltip>.",
        bad: "Do not omit label or leave disabled options unreachable when a tooltip explains the lock.",
        goodCode: `<gz-segmented value="csv" label="Export format"><gz-segmented-item value="csv">CSV</gz-segmented-item><gz-tooltip content="Available on Enterprise plans"><gz-segmented-item value="parquet" disabled accessible-when-disabled>Parquet</gz-segmented-item></gz-tooltip></gz-segmented>`,
        badCode: `<gz-segmented value="csv"><gz-segmented-item value="csv">CSV</gz-segmented-item><gz-segmented-item value="parquet" disabled>Parquet</gz-segmented-item></gz-segmented>`,
      },
    ],
  },
  {
    slug: "input",
    name: "Input",
    tag: "<gz-input>",
    category: "Forms",
    summary:
      "Form-associated single-line text field with built-in label, hint, error alert, and slots.",
    snippet: `<gz-input
  name="domain"
  type="url"
  label="Application URL"
  placeholder="https://app.example.com"
  hint="HTTPS URL used for OAuth redirects."
  required
  clearable
></gz-input>`,
    useCases: [
      "Use for single-line free-form values with native constraints (required, pattern, minlength, maxlength, type).",
      "Enable clearable on search or filter fields for one-click and Escape reset.",
      "Use prefix and suffix slots for inline units, currency symbols, or icons.",
    ],
    cautions: [
      "Any non-empty error string overrides native constraint validity until you clear it on gz-input.",
      'password-toggle renders only when type="password" and does nothing on other input types.',
      "Use label instead of placeholder because placeholder text vanishes as soon as typing begins.",
    ],
    related: ["textarea", "select", "button"],
    anatomy: [
      {
        part: "field",
        description: "Vertical stack spacing label, control frame, error, and hint.",
      },
      { part: "label", description: "Native <label> linked by ID to the inner <input>." },
      { part: "control", description: "Bordered frame around the input and inline buttons." },
      { part: "input", description: "Native <input> receiving delegated focus." },
      {
        part: "clear",
        description: "Clear button shown when clearable is true and value is non-empty.",
      },
      {
        part: "password-toggle",
        description: 'Reveal toggle rendered when type="password" and password-toggle is true.',
      },
      {
        part: "error / hint",
        description: 'Validation alert (role="alert") and hint linked via aria-describedby.',
      },
    ],
    attributes: [
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field key submitted in native FormData.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Current string synced with inner <input> and FormData.",
      },
      {
        name: "type",
        type: '"text" | "email" | "password" | "search" | "url" | "tel" | "number"',
        defaultValue: '"text"',
        description: "Native <input> type controlling keyboard layout and validation.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Visible <label> text linked to the inner <input>.",
      },
      {
        name: "hint",
        type: "string",
        defaultValue: '""',
        description: "Helper text linked via aria-describedby.",
      },
      {
        name: "error",
        type: "string",
        defaultValue: '""',
        description:
          'Renders role="alert", sets aria-invalid="true", and overrides native validity until cleared.',
      },
      {
        name: "placeholder",
        type: "string",
        defaultValue: '""',
        description: "Short format example shown when value is empty.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description:
          "Height and text: sm (30px / 1.875rem, 13px), md (36px / 2.25rem, 14px), lg (42px / 2.625rem, 16px).",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks editing, dims control, and excludes value from validation.",
      },
      {
        name: "readonly",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks editing while keeping text selectable and submittable.",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Requires a non-empty value on form submission.",
      },
      {
        name: "clearable",
        type: "boolean",
        defaultValue: "false",
        description: "Shows a clear button when non-empty and editable.",
      },
      {
        name: "password-toggle",
        type: "boolean",
        defaultValue: "false",
        description: 'Shows a reveal button only when type="password".',
      },
      {
        name: "minlength",
        type: "number | undefined",
        defaultValue: "undefined",
        description: "Minimum allowed character count.",
      },
      {
        name: "maxlength",
        type: "number | undefined",
        defaultValue: "undefined",
        description: "Maximum allowed character count.",
      },
      {
        name: "pattern",
        type: "string | undefined",
        defaultValue: "undefined",
        description: "Regular expression matched against the value.",
      },
      {
        name: "autocomplete",
        type: "string",
        defaultValue: '""',
        description: "Browser autofill token such as email or current-password.",
      },
    ],
    slots: [
      {
        name: "prefix",
        description: "Leading icon or static text inside the left control edge.",
      },
      {
        name: "suffix",
        description: "Trailing icon or text after clear and password-toggle buttons.",
      },
    ],
    events: [
      {
        name: "gz-input",
        detail: "{ value: string }",
        description: "Fired on every keystroke and on clear.",
      },
      {
        name: "gz-change",
        detail: "{ value: string }",
        description: "Fired when the value commits on blur or clear.",
      },
      {
        name: "gz-clear",
        detail: '{ value: "" }',
        description: "Fired when the clear button clears the field.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-bg-subtle",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-fg-primary",
      "--gz-fg-muted",
      "--gz-danger-fg",
      "--gz-control-sm",
      "--gz-control-md",
      "--gz-control-lg",
      "--gz-focus-ring",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Moves focus through the input and visible clear or password-toggle buttons.",
      },
      { key: "Enter", action: "Submits the enclosing form when a submit button exists." },
      {
        key: "Escape",
        action: "Clears a non-empty clearable field and keeps focus in the input.",
      },
      {
        key: "Enter / Space (on Clear)",
        action: "Clears value, emits gz-clear, gz-input, and gz-change, and refocuses the input.",
      },
    ],
    ariaNotes: [
      "Form-associated via ElementInternals for FormData, validation, reset, and disabled fieldsets.",
      "Links label by ID and connects error and hint via aria-describedby in error-first order.",
      'Sets aria-invalid="true" and renders error with role="alert" when error is non-empty or invalid.',
      "Returns focus to the inner <input> after clicking Clear or pressing Escape.",
      "Provide label (or aria-label) on every field and clear error on gz-input.",
    ],
    practices: [
      {
        title: "Clear error when the user edits the field",
        good: "Set error for server failures and clear it on gz-input so native constraints resume.",
        bad: "Do not leave a stale error string because it overrides checkValidity() and blocks form submission.",
        goodCode: `<gz-input id="handle" name="handle" label="Workspace handle" required error="Handle is already taken."></gz-input><script>document.getElementById("handle").addEventListener("gz-input", (e) => { e.currentTarget.error = ""; });</script>`,
        badCode: `<gz-input name="handle" label="Workspace handle" required value="acme-new" error="Handle is already taken."></gz-input>`,
      },
      {
        title: 'Use password-toggle only with type="password"',
        good: 'Pair type="password" with password-toggle so Glaze manages reveal state, aria-pressed, and focus.',
        bad: 'Do not set password-toggle on type="text" or build a duplicate reveal button in slot="suffix".',
        goodCode: `<gz-input name="api_token" type="password" label="Access token" password-toggle clearable autocomplete="current-password"></gz-input>`,
        badCode: `<gz-input name="api_token" type="text" label="Access token" password-toggle></gz-input>`,
      },
    ],
  },
  {
    slug: "textarea",
    name: "Textarea",
    tag: "<gz-textarea>",
    category: "Forms",
    summary:
      "Form-associated multi-line text field with optional auto-resize and native constraint validation.",
    snippet: `<gz-textarea
  name="notes"
  label="Release notes"
  placeholder="Summarize schema or API changes"
  hint="Expands automatically as you type."
  rows="3"
  auto-resize
></gz-textarea>`,
    useCases: [
      "Use instead of <gz-input> whenever users need line breaks or paragraph-length text.",
      "Enable auto-resize for short-to-medium notes that grow with content without nested scrollbars.",
      "Omit auto-resize when users need a fixed box with a manual vertical resize handle.",
    ],
    cautions: [
      "Enabling auto-resize removes the manual resize handle and expands height continuously with content.",
      "Any non-empty error string overrides native constraint validity until you clear it on gz-input.",
      "maxlength silently stops extra keystrokes without rendering an inline error alert.",
    ],
    related: ["input", "select", "button"],
    anatomy: [
      { part: "field", description: "Vertical stack spacing label, textarea, error, and hint." },
      { part: "label", description: "Native <label> linked by ID to the inner <textarea>." },
      {
        part: "textarea",
        description: "Native <textarea> with manual vertical resize or auto-resize.",
      },
      {
        part: "error / hint",
        description: "Validation alert and helper text linked via aria-describedby.",
      },
    ],
    attributes: [
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field key submitted in native FormData.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Multi-line string synced with inner <textarea> and FormData.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Visible <label> text linked to the inner <textarea>.",
      },
      {
        name: "hint",
        type: "string",
        defaultValue: '""',
        description: "Helper text linked via aria-describedby.",
      },
      {
        name: "error",
        type: "string",
        defaultValue: '""',
        description:
          'Renders role="alert", sets aria-invalid="true", and overrides native validity until cleared.',
      },
      {
        name: "placeholder",
        type: "string",
        defaultValue: '""',
        description: "Short format example shown when value is empty.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description:
          "Padding and text: sm (6px 10px / 0.375rem 0.625rem, 13px), md (8px 12px / 0.5rem 0.75rem, 14px), lg (10px 16px / 0.625rem 1rem, 16px).",
      },
      {
        name: "rows",
        type: "number",
        defaultValue: "3",
        description: "Initial visible row count.",
      },
      {
        name: "auto-resize",
        type: "boolean",
        defaultValue: "false",
        description:
          "Grows height via field-sizing: content (scrollHeight fallback) and hides the resize handle.",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks editing and hides the resize handle.",
      },
      {
        name: "readonly",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks editing while keeping text selectable and submittable.",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Requires a non-empty value on form submission.",
      },
      {
        name: "minlength",
        type: "number | undefined",
        defaultValue: "undefined",
        description: "Minimum allowed character count.",
      },
      {
        name: "maxlength",
        type: "number | undefined",
        defaultValue: "undefined",
        description: "Maximum allowed character count.",
      },
    ],
    slots: [],
    events: [
      {
        name: "gz-input",
        detail: "{ value: string }",
        description: "Fired on every text change.",
      },
      {
        name: "gz-change",
        detail: "{ value: string }",
        description: "Fired when the edited value commits on blur.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-bg-subtle",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-fg-primary",
      "--gz-fg-muted",
      "--gz-danger-fg",
      "--gz-radius-md",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus to or from the textarea." },
      { key: "Enter", action: "Inserts a newline character inside the text." },
    ],
    ariaNotes: [
      "Form-associated via ElementInternals for FormData, validation, reset, and disabled fieldsets.",
      "Links label by ID and connects error and hint via aria-describedby.",
      'Sets aria-invalid="true" and renders error with role="alert" when invalid.',
      "Provide label and place formatting guidance in hint instead of placeholder.",
      "Uses CSS field-sizing: content with scrollHeight fallback when auto-resize is enabled.",
    ],
    practices: [
      {
        title: "Set rows to 3 or more",
        good: "Set rows to at least 3 so multi-line affordances stay obvious with or without auto-resize.",
        bad: 'Do not set rows="1" because it mimics a single-line input and causes cramped scrolling.',
        goodCode: `<gz-textarea name="reason" label="Audit reason" rows="3" auto-resize></gz-textarea>`,
        badCode: `<gz-textarea name="reason" label="Audit reason" rows="1"></gz-textarea>`,
      },
      {
        title: "Pair maxlength with error for custom rules",
        good: "Use maxlength for hard character caps and error for multi-line rules like JSON validation.",
        bad: "Do not rely on maxlength alone to explain failures because browsers block extra characters silently.",
        goodCode: `<gz-textarea name="policy" label="Access policy (JSON)" rows="4" error="Invalid JSON on line 3: unexpected trailing comma."></gz-textarea>`,
        badCode: `<gz-textarea name="policy" label="Access policy (JSON)" rows="4" maxlength="500"></gz-textarea>`,
      },
    ],
  },
  {
    slug: "select",
    name: "Select",
    tag: "<gz-select>",
    category: "Forms",
    summary:
      "Form-associated dropdown that mirrors light-DOM <option> and <optgroup> children into a native <select>.",
    snippet: `<gz-select name="region" label="Delivery region" placeholder="Choose a region" required>
  <optgroup label="Americas">
    <option value="us-east-1">US East (Virginia)</option>
    <option value="us-west-2">US West (Oregon)</option>
  </optgroup>
  <optgroup label="Europe & Asia">
    <option value="eu-central-1">EU Central (Frankfurt)</option>
    <option value="ap-northeast-1">Asia Pacific (Tokyo)</option>
  </optgroup>
</gz-select>`,
    useCases: [
      "Use for single selection from five or more options or multi-word labels.",
      "Pick over custom listboxes when you want native OS pickers and built-in typeahead.",
      "Use standard <optgroup> children to group long lists by region, category, or tier.",
    ],
    cautions: [
      "Without placeholder or selected, <gz-select> auto-selects option 0 even when required is set.",
      "Only direct <option> and <optgroup> children are mirrored, and arbitrary HTML children are ignored.",
      "Use <gz-segmented> for two to five short options that must stay visible inline.",
    ],
    related: ["segmented", "input", "checkbox"],
    anatomy: [
      {
        part: "field",
        description: "Vertical stack spacing label, control frame, error, and hint.",
      },
      { part: "label", description: "Native <label> linked by ID to the inner <select>." },
      {
        part: "control",
        description: "Relative wrapper holding the native select and chevron icon.",
      },
      { part: "select", description: "Native <select> mirroring light-DOM options." },
      { part: "chevron", description: "Non-interactive downward chevron indicator." },
      {
        part: "error / hint",
        description: "Validation alert and helper text linked via aria-describedby.",
      },
    ],
    attributes: [
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field key submitted in native FormData.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Selected <option> value synced with inner <select> and FormData.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Visible <label> text linked to the inner <select>.",
      },
      {
        name: "hint",
        type: "string",
        defaultValue: '""',
        description: "Helper text linked via aria-describedby.",
      },
      {
        name: "error",
        type: "string",
        defaultValue: '""',
        description:
          'Renders role="alert", sets aria-invalid="true", and overrides native validity until cleared.',
      },
      {
        name: "placeholder",
        type: "string",
        defaultValue: '""',
        description: "Hidden disabled empty prompt shown until the user picks an option.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description:
          "Height and text: sm (30px / 1.875rem, 13px), md (36px / 2.25rem, 14px), lg (42px / 2.625rem, 16px).",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks selection and inherits fieldset[disabled].",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Requires a non-empty option on form submission.",
      },
    ],
    slots: [
      {
        name: "(default)",
        description: "Light-DOM <option> and <optgroup> children mirrored via MutationObserver.",
      },
    ],
    events: [
      {
        name: "gz-change",
        detail: "{ value: string }",
        description: "Fired when the user picks a new option.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-bg-subtle",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-fg-primary",
      "--gz-fg-muted",
      "--gz-danger-fg",
      "--gz-control-sm",
      "--gz-control-md",
      "--gz-control-lg",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus to or from the native select." },
      {
        key: "Space / ArrowDown / ArrowUp",
        action: "Opens the native list or moves through options.",
      },
      {
        key: "Type characters",
        action: "Jumps to matching options via native browser typeahead.",
      },
      { key: "Escape", action: "Closes the option list without changing value." },
    ],
    ariaNotes: [
      "Wraps a native <select> in Shadow DOM for built-in screen reader, mobile picker, and typeahead support.",
      "Observes light-DOM <option> and <optgroup> changes automatically with MutationObserver.",
      "Form-associated via ElementInternals for FormData, required validation, reset, and disabled fieldsets.",
      "Links label by ID and connects error and hint via aria-describedby.",
      "Provide label and pair required with placeholder when option 0 is not a safe default.",
    ],
    practices: [
      {
        title: "Pair placeholder with required when no default is safe",
        good: "Add placeholder with required to insert an empty prompt that blocks submission until selected.",
        bad: "Do not omit placeholder on a required select because <gz-select> auto-selects option 0.",
        goodCode: `<gz-select name="region" label="Data region" placeholder="Select a region" required><option value="us-east-1">US East (Virginia)</option><option value="eu-central-1">EU Central (Frankfurt)</option></gz-select>`,
        badCode: `<gz-select name="region" label="Data region" required><option value="us-east-1">US East (Virginia)</option><option value="eu-central-1">EU Central (Frankfurt)</option></gz-select>`,
      },
      {
        title: "Separate machine values from readable labels",
        good: "Put internal codes in value and human-readable names inside <option> elements.",
        bad: "Do not show raw machine identifiers like eu_c1_prod_v2 as visible option labels.",
        goodCode: `<gz-select name="region" label="Data region"><optgroup label="Europe"><option value="eu-central-1">EU Central (Frankfurt)</option><option value="eu-west-1">EU West (Dublin)</option></optgroup></gz-select>`,
        badCode: `<gz-select name="region" label="Data region"><option value="eu-central-1">eu_c1_prod_v2</option><option value="eu-west-1">eu_w1_prod_v2</option></gz-select>`,
      },
    ],
  },
  {
    slug: "checkbox",
    name: "Checkbox",
    tag: "<gz-checkbox>",
    category: "Forms",
    summary:
      "Form-associated multi-select checkbox with indeterminate support, description slot, and native FormData behavior.",
    snippet: `<gz-checkbox name="scopes" value="invoices:read" checked>
  Read invoices
  <span slot="description">Allows downloading monthly PDF statements and line items.</span>
</gz-checkbox>`,
    useCases: [
      "Use for picking zero, one, or several independent options submitted together in a form.",
      "Use indeterminate for parent select-all boxes when only some child items are checked.",
      "Use with required for explicit acknowledgments like terms acceptance before form submission.",
    ],
    cautions: [
      "indeterminate is visual only and does not submit a mixed state in FormData.",
      'Shared name groups default every checked box to "on" unless each sets a distinct value.',
      "Clicking an indeterminate box clears indeterminate and resolves directly to checked or unchecked.",
    ],
    related: ["switch", "select", "button"],
    anatomy: [
      {
        part: "base",
        description: "Native <label> wrapping hidden input, box, and text stack.",
      },
      {
        part: "input",
        description: 'Visually hidden native <input type="checkbox"> receiving focus.',
      },
      {
        part: "control",
        description: "16px bordered square showing check or indeterminate bar icon.",
      },
      { part: "label", description: "Default slot wrapper for primary label text." },
      {
        part: "description",
        description: "Optional helper slot wired to aria-describedby automatically.",
      },
    ],
    attributes: [
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field key submitted only when checked.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '"on"',
        description: 'Value submitted in FormData when checked (defaults to "on").',
      },
      {
        name: "checked",
        type: "boolean",
        defaultValue: "false",
        description: "Marks the checkbox as checked.",
      },
      {
        name: "indeterminate",
        type: "boolean",
        defaultValue: "false",
        description: "Shows a mixed horizontal bar for partial parent selection.",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks toggling and inherits fieldset[disabled].",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Requires the box to be checked before submission.",
      },
    ],
    slots: [
      { name: "(default)", description: "Visible primary label text." },
      {
        name: "description",
        description: "Optional secondary helper text linked via aria-describedby.",
      },
    ],
    events: [
      {
        name: "gz-change",
        detail: "{ checked: boolean; value: string }",
        description: "Fired when the user toggles via click or Space.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-ink-solid",
      "--gz-ink-solid-fg",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-danger-fg",
      "--gz-radius-sm",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus to or from the checkbox." },
      { key: "Space", action: "Toggles checked state and clears indeterminate." },
    ],
    ariaNotes: [
      'Wraps a native <input type="checkbox"> inside <label> so checked, unchecked, and mixed states announce natively.',
      "Submits value in FormData only when checked, and restores defaultChecked while clearing indeterminate on reset.",
      'Wires aria-describedby automatically only when slot="description" has assigned content.',
      "Provide visible label text in the default slot for every checkbox.",
    ],
    practices: [
      {
        title: "Set distinct value attributes in a named group",
        good: "Give each checkbox a unique value so FormData.getAll(name) returns the selected identifiers.",
        bad: 'Do not omit value on grouped checkboxes because every checked box submits "on".',
        goodCode: `<fieldset><legend>API scopes</legend><gz-checkbox name="scopes" value="invoices:read" checked>Read invoices</gz-checkbox><gz-checkbox name="scopes" value="invoices:write">Manage invoices</gz-checkbox></fieldset>`,
        badCode: `<fieldset><legend>API scopes</legend><gz-checkbox name="scopes" checked>Read invoices</gz-checkbox><gz-checkbox name="scopes">Manage invoices</gz-checkbox></fieldset>`,
      },
      {
        title: "Omit name on indeterminate select-all boxes",
        good: "Leave name unset on select-all parent boxes because FormData ignores indeterminate and submits only checked.",
        bad: "Do not name an indeterminate parent checkbox expecting FormData to carry a mixed state.",
        goodCode: `<div style="display: flex; flex-direction: column; gap: 0.5rem;"><gz-checkbox indeterminate>All notification channels</gz-checkbox><gz-checkbox name="channels" value="email" checked>Email</gz-checkbox><gz-checkbox name="channels" value="slack">Slack</gz-checkbox></div>`,
        badCode: `<gz-checkbox name="all_channels" value="all" indeterminate>All notification channels</gz-checkbox>`,
      },
    ],
  },
  {
    slug: "switch",
    name: "Switch",
    tag: "<gz-switch>",
    category: "Forms",
    summary:
      'Form-associated binary toggle with role="switch" for enabling or disabling a single setting.',
    snippet: `<gz-switch name="redact_headers" value="enabled" checked>
  Redact authorization headers
  <span slot="description">Strips bearer tokens before storing request logs.</span>
</gz-switch>`,
    useCases: [
      "Use for immediate on/off settings or feature flags persisted on gz-change.",
      "Pick over <gz-checkbox> when a control represents a live binary state, not list selection.",
      "Use inside settings forms when a binary preference submits with other fields.",
    ],
    cautions: [
      "Toggling does not submit a form. Listen to gz-change to persist instant settings.",
      "Keep the label static instead of rewriting it between Enable and Disable on toggle.",
      "Use <gz-checkbox> instead when you need an indeterminate state or multi-item selection.",
    ],
    related: ["checkbox", "segmented", "theme-toggle"],
    anatomy: [
      {
        part: "base",
        description: "Native <label> wrapping hidden switch input, track, and text stack.",
      },
      { part: "input", description: 'Visually hidden <input type="checkbox" role="switch">.' },
      {
        part: "track",
        description: "Pill-shaped track that fills when checked.",
      },
      { part: "thumb", description: "Circular thumb sliding along the track with spring easing." },
      {
        part: "label / description",
        description: "Primary setting label and optional description slot.",
      },
    ],
    attributes: [
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field key submitted only when checked.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '"on"',
        description: 'Value submitted in FormData when checked (defaults to "on").',
      },
      {
        name: "checked",
        type: "boolean",
        defaultValue: "false",
        description: "Turns the switch on.",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks toggling and inherits fieldset[disabled].",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Requires the switch to be on before submission.",
      },
    ],
    slots: [
      { name: "(default)", description: "Visible primary setting label." },
      {
        name: "description",
        description: "Optional explanation linked automatically via aria-describedby.",
      },
    ],
    events: [
      {
        name: "gz-change",
        detail: "{ checked: boolean; value: string }",
        description: "Fired when the user toggles the switch.",
      },
    ],
    tokens: [
      "--gz-bg-surface",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-ink-solid",
      "--gz-ink-solid-fg",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-danger-fg",
      "--gz-radius-full",
      "--gz-ease-spring",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus to or from the switch." },
      { key: "Space", action: "Toggles the switch state." },
      { key: "Enter", action: "Toggles the switch state." },
    ],
    ariaNotes: [
      'Sets role="switch" and synchronized aria-checked on the inner input for on/off screen reader output.',
      "Form-associated via ElementInternals for FormData, validation, reset, and disabled fieldsets.",
      'Wires aria-describedby automatically only when slot="description" has assigned content.',
      'Keep the default slot short and move side-effect caveats into slot="description".',
      "Disables spring thumb motion when prefers-reduced-motion: reduce is active.",
    ],
    practices: [
      {
        title: "Use switch for settings and checkbox for lists",
        good: "Use <gz-switch> for live binary settings and <gz-checkbox> for multi-item lists submitted together.",
        bad: "Do not use <gz-switch> to select table rows waiting on a bulk-action submit button.",
        goodCode: `<gz-switch name="auto_archive" checked>Auto-archive inactive projects</gz-switch>`,
        badCode: `<gz-switch name="selected_rows" value="row_1">Select invoice #1042</gz-switch>`,
      },
      {
        title: 'Put side effects in slot="description"',
        good: 'Move caveats into slot="description" so aria-describedby wires up while the label stays concise.',
        bad: "Do not pack full caveats into the default slot where screen readers announce them as the name.",
        goodCode: `<gz-switch name="sso_only">Require SSO sign-in<span slot="description">Disables password login for all non-owner members immediately.</span></gz-switch>`,
        badCode: `<gz-switch name="sso_only">Require SSO sign-in (disables password login for all non-owner members immediately)</gz-switch>`,
      },
    ],
  },
  {
    slug: "theme-toggle",
    name: "Theme Toggle",
    tag: "<gz-theme-toggle>",
    category: "Theme",
    summary:
      "Three-way Light, Dark, and System theme switcher with localStorage persistence and cross-tab sync.",
    snippet: `<gz-theme-toggle show-labels label="Color theme"></gz-theme-toggle>`,
    useCases: [
      "Use in headers or settings to let users choose Light, Dark, or OS System.",
      "Omit show-labels in compact toolbars and add show-labels in full settings panels.",
      "Listen to gz-theme-change when third-party charts or editors need the resolved theme.",
    ],
    cautions: [
      "Call initTheme() once at startup so OS changes and cross-tab storage events stay synced.",
      "Load the inline <head> script from Getting Started before stylesheets to prevent a wrong-theme flash.",
      "Never write localStorage key gz-theme directly. Call setTheme() so every toggle stays synced.",
    ],
    related: ["segmented", "switch"],
    anatomy: [
      { part: "group", description: 'Container with role="group" holding the three mode buttons.' },
      {
        part: "indicator",
        description: "Sliding elevated highlight behind the active mode button.",
      },
      {
        part: "option",
        description: "Native <button> for Light, Dark, or System with aria-pressed.",
      },
      {
        part: "label",
        description: "Visible mode text rendered when show-labels is set.",
      },
    ],
    attributes: [
      {
        name: "label",
        type: "string",
        defaultValue: '"Theme"',
        description: "Accessible name applied as aria-label on the group.",
      },
      {
        name: "show-labels",
        type: "boolean",
        defaultValue: "false",
        description: "Shows Light, Dark, and System text beside icons.",
      },
    ],
    slots: [],
    events: [
      {
        name: "gz-theme-change",
        detail: '{ mode: "system" | "light" | "dark"; resolved: "light" | "dark" }',
        description: "Fired when the user picks a mode on this toggle.",
      },
    ],
    tokens: [
      "--gz-bg-surface",
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-shadow-xs",
      "--gz-control-sm",
      "--gz-radius-md",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus through Light, Dark, and System buttons." },
      {
        key: "Enter / Space",
        action: "Activates the focused mode and updates documentElement.dataset.theme.",
      },
    ],
    ariaNotes: [
      'Groups three native <button type="button"> controls inside role="group" with aria-label.',
      "Sets aria-label, title, and aria-pressed on each button automatically, even when show-labels is false.",
      'Syncs multiple toggles through the shared theme store and updates <meta name="color-scheme"> with data-theme.',
      "Call initTheme() once at startup and provide a specific label if multiple theme controls exist.",
    ],
    practices: [
      {
        title: "Keep System alongside Light and Dark",
        good: "Use <gz-theme-toggle> directly so users can switch between Light, Dark, and OS System mode.",
        bad: "Do not replace it with a two-state switch that drops OS theme schedule support.",
        goodCode: `<gz-theme-toggle show-labels label="Color theme"></gz-theme-toggle>`,
        badCode: `<gz-switch>Dark mode</gz-switch>`,
      },
      {
        title: "Scope local theme previews with data-theme",
        good: 'Set data-theme="light" or data-theme="dark" on a preview container instead of changing the page theme.',
        bad: "Do not mutate document.documentElement.dataset.theme just to force a single dark preview card.",
        goodCode: `<section data-theme="dark"><gz-card>Always dark preview</gz-card></section>`,
        badCode: `<script>document.documentElement.dataset.theme = "dark";</script>`,
      },
    ],
  },
];
