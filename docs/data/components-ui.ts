import type { ComponentDoc } from "./components-core.js";

export const UI_COMPONENTS: readonly ComponentDoc[] = [
  {
    slug: "badge",
    name: "Badge",
    tag: "<gz-badge>",
    category: "Surfaces",
    summary: "Non-interactive inline status pill with semantic variants and an optional dot.",
    snippet: `<gz-badge variant="neutral">Queued</gz-badge>
<gz-badge variant="accent">Pinned</gz-badge>
<gz-badge variant="success" dot>Operational</gz-badge>
<gz-badge variant="warning" dot>Degraded</gz-badge>
<gz-badge variant="danger" dot>Failed</gz-badge>`,
    useCases: [
      "Label row status, environment, or version inside tables, cards, and headings.",
      "Add dot for live status labels such as Operational, Degraded, or Failed.",
      "Use for compact inline tags instead of <gz-banner> callouts or clickable <gz-button> controls.",
    ],
    cautions: [
      "Renders a non-focusable <span>, so never attach click handlers or expect keyboard focus.",
      "Uses white-space: nowrap, so keep text to one or two words to prevent overflow.",
      "Include a status word instead of relying on variant color alone.",
    ],
    related: ["banner", "table", "card"],
    anatomy: [
      {
        part: "badge",
        description: "Rounded pill container carrying variant background, border, and text tokens.",
      },
      { part: "dot", description: 'Optional 6px circular dot with aria-hidden="true".' },
      { part: "label", description: "Default slot wrapper for badge text." },
    ],
    attributes: [
      {
        name: "variant",
        type: '"neutral" | "accent" | "success" | "warning" | "danger"',
        defaultValue: '"neutral"',
        description:
          "Sets surface, border, and text tokens. accent uses --gz-accent-bg and --gz-accent-text.",
      },
      {
        name: "dot",
        type: "boolean",
        defaultValue: "false",
        description: "Prepends a 6px dot colored with currentColor from the active variant.",
      },
    ],
    slots: [{ name: "(default)", description: "Short status or category label." }],
    events: [],
    tokens: [
      "--gz-bg-surface",
      "--gz-fg-secondary",
      "--gz-border-subtle",
      "--gz-accent-bg",
      "--gz-accent-border",
      "--gz-accent-text",
      "--gz-success-bg",
      "--gz-success-fg",
      "--gz-success-border",
      "--gz-warning-bg",
      "--gz-warning-fg",
      "--gz-warning-border",
      "--gz-danger-bg",
      "--gz-danger-fg",
      "--gz-danger-border",
      "--gz-radius-full",
    ],
    keyboard: [
      {
        key: "None",
        action: "Static inline indicator that never receives keyboard focus.",
      },
    ],
    ariaNotes: [
      "Renders inline <span> elements so screen readers announce text in document order.",
      'Marks the optional dot with aria-hidden="true" automatically.',
      "Provide a visible status word because variant color alone is not announced.",
    ],
    practices: [
      {
        title: "Pair status badges with real buttons for actions",
        good: "Keep <gz-badge> static and place a sibling <gz-button> beside it for retry actions.",
        bad: "Do not add onclick to <gz-badge> because keyboard users cannot focus or activate it.",
        goodCode: `<div style="display: flex; align-items: center; gap: 0.5rem;"><gz-badge variant="danger" dot>Failed</gz-badge><gz-button variant="secondary" size="sm">Retry build</gz-button></div>`,
        badCode: `<gz-badge variant="danger" onclick="retryBuild()">Failed - retry</gz-badge>`,
      },
      {
        title: "Move multi-word explanations outside the badge",
        good: "Keep <gz-badge> to one or two words and place longer details in adjacent text.",
        bad: "Do not put full sentences in <gz-badge> because white-space: nowrap overflows narrow cells.",
        goodCode: `<div style="display: flex; align-items: center; gap: 0.5rem;"><gz-badge variant="warning">Pending review</gz-badge><span>Waiting for 2 approvals</span></div>`,
        badCode: `<gz-badge variant="warning">Waiting for two maintainers to approve this release</gz-badge>`,
      },
    ],
  },
  {
    slug: "banner",
    name: "Banner",
    tag: "<gz-banner>",
    category: "Surfaces",
    summary:
      "Persistent inline status callout with semantic icon, live-region role, and optional dismissal.",
    snippet: `<gz-banner variant="warning" heading="Approaching monthly quota" dismissible>
  This workspace has used 86% of its monthly API request quota.
</gz-banner>`,
    useCases: [
      "Pick over <gz-toast> for persistent errors, quotas, or maintenance that stay relevant.",
      "Place above a form to summarize multi-field submission failures.",
      "Use dismissible only for informational notices that are safe to hide.",
    ],
    cautions: [
      'warning and danger variants use assertive role="alert", which interrupts screen reader speech immediately.',
      "Setting dismissed hides the host and clears shadow content, so reset dismissed to false to reshow.",
      "Do not stack more than two banners in one view so urgent notices stay scannable.",
    ],
    related: ["toast", "badge", "dialog"],
    anatomy: [
      { part: "banner", description: 'Bordered container carrying role="status" or role="alert".' },
      { part: "icon", description: "Leading status icon matched to variant." },
      { part: "content", description: "Vertical stack for the optional heading and body slot." },
      {
        part: "heading",
        description: "Optional semibold title rendered from the heading attribute.",
      },
      { part: "body", description: "Default slot wrapper for message text and links." },
      { part: "dismiss", description: "Close button rendered when dismissible is true." },
    ],
    attributes: [
      {
        name: "variant",
        type: '"neutral" | "accent" | "success" | "warning" | "danger"',
        defaultValue: '"neutral"',
        description:
          'Sets color, icon, and role: "alert" for warning/danger, "status" for neutral/accent/success. accent uses --gz-accent-bg and --gz-accent-border.',
      },
      {
        name: "heading",
        type: "string",
        defaultValue: '""',
        description: "Optional semibold title rendered above the body slot.",
      },
      {
        name: "dismissible",
        type: "boolean",
        defaultValue: "false",
        description: "Shows a close button that sets dismissed to true and emits gz-dismiss.",
      },
      {
        name: "dismissed",
        type: "boolean",
        defaultValue: "false",
        description: "Hides the host and clears shadow content when true. Set false to restore.",
      },
    ],
    slots: [{ name: "(default)", description: "Message text and optional inline links." }],
    events: [
      {
        name: "gz-dismiss",
        detail: "undefined",
        description: "Fired when the user clicks the dismiss button.",
      },
    ],
    tokens: [
      "--gz-bg-subtle",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-accent-bg",
      "--gz-accent-border",
      "--gz-accent-text",
      "--gz-success-bg",
      "--gz-success-border",
      "--gz-warning-bg",
      "--gz-warning-border",
      "--gz-danger-bg",
      "--gz-danger-border",
      "--gz-radius-md",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Focuses body links and the dismiss button when dismissible.",
      },
      { key: "Enter / Space (on Dismiss)", action: "Dismisses the banner and emits gz-dismiss." },
    ],
    ariaNotes: [
      'Sets role="alert" for warning and danger, and role="status" for neutral, accent, and success automatically.',
      'Hides the leading icon with aria-hidden="true" and labels the dismiss button "Dismiss".',
      "You must match variant to actual urgency so routine notices do not trigger assertive announcements.",
    ],
    practices: [
      {
        title: "Match variant to live-region urgency",
        good: 'Use variant="neutral" for routine notices because it uses polite role="status".',
        bad: 'Do not use variant="danger" for routine maintenance because role="alert" interrupts screen readers immediately.',
        goodCode: `<gz-banner variant="neutral" heading="Scheduled maintenance">Read replicas restart Sunday at 02:00 UTC for 10 minutes.</gz-banner>`,
        badCode: `<gz-banner variant="danger" heading="Scheduled maintenance">Read replicas restart Sunday at 02:00 UTC for 10 minutes.</gz-banner>`,
      },
      {
        title: "Use <gz-banner> for persistent states and <gz-toast> for brief confirmations",
        good: "Use <gz-banner> for ongoing problems that need action, and toast.show() for brief save confirmations.",
        bad: "Do not leave a permanent inline banner on the page for a simple save confirmation.",
        goodCode: `<gz-banner variant="danger" heading="Payment method expired">Update your card in billing settings to resume scheduled exports.</gz-banner>`,
        badCode: `<gz-banner variant="success" heading="Saved">Display name updated.</gz-banner>`,
      },
    ],
  },
  {
    slug: "card",
    name: "Card",
    tag: "<gz-card>",
    category: "Surfaces",
    summary: "Bordered or elevated surface container with auto-collapsing header and footer slots.",
    snippet: `<gz-card variant="default">
  <span slot="header">Usage billing</span>
  <p>Current billing cycle renews in 12 days with metered storage enabled.</p>
  <gz-button slot="footer" variant="secondary" size="sm">Manage plan</gz-button>
</gz-card>`,
    useCases: [
      "Group related settings, metrics, or resource summaries into a distinct surface.",
      'Pick variant="tinted" for a highlighted callout or selected plan card tinted with the active accent.',
      "Use <gz-divider> or spacing instead of nesting cards for minor sub-sections.",
      'Set padding="none" when wrapping full-bleed content such as <gz-table>.',
    ],
    cautions: [
      "Empty header and footer slots auto-collapse via slotchange, removing their border dividers.",
      "Do not make a whole card clickable when it contains links or buttons inside.",
      "Avoid nesting elevated cards inside elevated cards because stacked shadows blur hierarchy.",
    ],
    related: ["table", "badge", "dialog"],
    anatomy: [
      { part: "card", description: "Rounded flex column with border or elevation shadow." },
      {
        part: "header",
        description: 'Top bar with 1px bottom border, auto-hidden when slot="header" is empty.',
      },
      { part: "body", description: "Main content container controlled by padding." },
      {
        part: "footer",
        description:
          'Trailing-aligned action bar with 1px top border, auto-hidden when slot="footer" is empty.',
      },
    ],
    attributes: [
      {
        name: "variant",
        type: '"default" | "subtle" | "elevated" | "tinted"',
        defaultValue: '"default"',
        description:
          "default (1px border), subtle (--gz-bg-subtle with border), elevated (shadow, no border), or tinted (--gz-accent-bg with --gz-accent-border).",
      },
      {
        name: "padding",
        type: '"none" | "sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "Body padding scale: none (0), sm (12px), md (20px), or lg (24px).",
      },
    ],
    slots: [
      {
        name: "header",
        description: "Optional top bar for a heading and trailing badge or action.",
      },
      { name: "(default)", description: "Primary card body content." },
      { name: "footer", description: "Optional bottom action bar aligned to the trailing edge." },
    ],
    events: [],
    tokens: [
      "--gz-bg-canvas",
      "--gz-bg-subtle",
      "--gz-bg-elevated",
      "--gz-accent-bg",
      "--gz-accent-border",
      "--gz-border-default",
      "--gz-border-subtle",
      "--gz-shadow-sm",
      "--gz-radius-lg",
      "--gz-space-3",
      "--gz-space-5",
      "--gz-space-6",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Moves focus through interactive controls placed inside the slots.",
      },
    ],
    ariaNotes: [
      "Auto-hides empty header and footer chrome via slotchange so assistive tech skips empty dividers.",
      'Renders neutral container markup, so you must provide a semantic heading (<h2>, <h3>) in slot="header".',
    ],
    practices: [
      {
        title: 'Place real heading elements inside slot="header"',
        good: 'Use a matching heading tag like <h2> or <h3> inside slot="header" for outline navigation.',
        bad: "Do not style a plain <div> with <b> text as a section card heading.",
        goodCode: `<gz-card><h3 slot="header" style="margin: 0;">API tokens</h3><p style="margin: 0;">3 active service tokens have read access to billing reports.</p></gz-card>`,
        badCode: `<gz-card><div slot="header"><b>API tokens</b></div><p style="margin: 0;">3 active service tokens have read access to billing reports.</p></gz-card>`,
      },
      {
        title: 'Use padding="none" when wrapping full-bleed tables',
        good: 'Set padding="none" around a full-width <gz-table> so rows align flush with card edges.',
        bad: "Do not wrap a full-width table in a padded card when rows must align edge-to-edge.",
        goodCode: `<gz-card padding="none"><gz-table><table><thead><tr><th scope="col">Member</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Maya Lin</td><td>Owner</td></tr></tbody></table></gz-table></gz-card>`,
        badCode: `<gz-card padding="lg"><gz-table><table><thead><tr><th scope="col">Member</th><th scope="col">Role</th></tr></thead><tbody><tr><td>Maya Lin</td><td>Owner</td></tr></tbody></table></gz-table></gz-card>`,
      },
    ],
  },
  {
    slug: "table",
    name: "Table",
    tag: "<gz-table>",
    category: "Surfaces",
    summary:
      "Scrollable wrapper that styles light-DOM <table> markup with tabular numbers and sticky headers.",
    snippet: `<gz-table density="comfortable" sticky-header>
  <table>
    <thead>
      <tr>
        <th scope="col">Invoice</th>
        <th scope="col">Status</th>
        <th scope="col">Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>INV-2041</td>
        <td><gz-badge variant="success" dot>Paid</gz-badge></td>
        <td>$148.00</td>
      </tr>
    </tbody>
  </table>
</gz-table>`,
    useCases: [
      "Present structured multi-column records where users compare values across rows.",
      'Choose density="compact" for dense logs or engineering tables instead of custom cell CSS.',
      "Add bordered when wide specification tables benefit from vertical column dividers.",
      "Use <gz-card> lists instead when rows need multi-line layouts on narrow screens.",
    ],
    cautions: [
      "Place <table> as a direct child of <gz-table> because selectors target gz-table > table.",
      "sticky-header requires both a <thead> wrapper and an explicit height or max-height on <gz-table>.",
      "Styles inject into the light DOM via adoptedStyleSheets once per root node.",
    ],
    related: ["badge", "card", "segmented"],
    anatomy: [
      {
        part: "wrapper",
        description:
          "Bordered scroll container for horizontal overflow and sticky vertical scroll.",
      },
      {
        part: "table (slotted)",
        description: "Semantic light-DOM <table> styled via adoptedStyleSheets.",
      },
    ],
    attributes: [
      {
        name: "density",
        type: '"compact" | "comfortable"',
        defaultValue: '"comfortable"',
        description: "Switches cell padding between comfortable (default) and compact.",
      },
      {
        name: "sticky-header",
        type: "boolean",
        defaultValue: "false",
        description: "Pins <thead> <th> cells to the top of a height-constrained wrapper.",
      },
      {
        name: "bordered",
        type: "boolean",
        defaultValue: "false",
        description: "Adds subtle 1px vertical hairline dividers between adjacent columns.",
      },
    ],
    slots: [
      {
        name: "(default)",
        description: "Direct child <table> with <thead>, <tbody>, <th>, and <td> elements.",
      },
    ],
    events: [],
    tokens: [
      "--gz-bg-canvas",
      "--gz-bg-subtle",
      "--gz-bg-hover",
      "--gz-border-default",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-radius-lg",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus through interactive controls inside table cells." },
      {
        key: "Arrow keys (scrolling)",
        action: "Scrolls the wrapper horizontally or vertically when content overflows.",
      },
    ],
    ariaNotes: [
      "Keeps native <table> in light DOM so screen readers preserve native row and column semantics.",
      "Applies font-variant-numeric: tabular-nums automatically so numeric columns align vertically.",
      'You must provide <thead>, <th scope="col"> or scope="row", and optional <caption> elements.',
    ],
    practices: [
      {
        title: "Keep <table> as a direct child with <thead> and scope",
        good: 'Put <table> directly inside <gz-table> with <thead> and <th scope="col"> so styles and semantics apply.',
        bad: "Do not wrap <table> in an extra <div> or use bold <td> cells as headers.",
        goodCode: `<gz-table><table><thead><tr><th scope="col">Region</th><th scope="col">Latency</th></tr></thead><tbody><tr><td>US East</td><td>24ms</td></tr></tbody></table></gz-table>`,
        badCode: `<gz-table><div><table><tbody><tr><td><b>Region</b></td><td><b>Latency</b></td></tr><tr><td>US East</td><td>24ms</td></tr></tbody></table></div></gz-table>`,
      },
      {
        title: "Constrain height when enabling sticky-header",
        good: "Set height or max-height on <gz-table sticky-header> so rows scroll under pinned <thead> cells.",
        bad: "Do not enable sticky-header without a height limit because the wrapper never scrolls internally.",
        goodCode: `<gz-table sticky-header style="max-height: 16rem;"><table><thead><tr><th scope="col">Event</th><th scope="col">Actor</th></tr></thead><tbody><tr><td>Role updated</td><td>Maya Lin</td></tr><tr><td>Token created</td><td>Sam Patel</td></tr></tbody></table></gz-table>`,
        badCode: `<gz-table sticky-header><table><thead><tr><th scope="col">Event</th><th scope="col">Actor</th></tr></thead><tbody><tr><td>Role updated</td><td>Maya Lin</td></tr><tr><td>Token created</td><td>Sam Patel</td></tr></tbody></table></gz-table>`,
      },
    ],
  },
  {
    slug: "tabs",
    name: "Tabs",
    tag: "<gz-tabs>",
    category: "Surfaces",
    summary: "In-page tabbed views with ARIA tablist wiring, roving focus, and horizontal scroll.",
    snippet: `<gz-tabs value="general" label="Project settings">
  <gz-tab slot="tab" value="general">General</gz-tab>
  <gz-tab slot="tab" value="members">Members</gz-tab>
  <gz-tab slot="tab" value="keys">API keys</gz-tab>

  <gz-tab-panel value="general">Workspace identity settings.</gz-tab-panel>
  <gz-tab-panel value="members">Team roles and SSO settings.</gz-tab-panel>
  <gz-tab-panel value="keys">Scoped service tokens.</gz-tab-panel>
</gz-tabs>`,
    useCases: [
      "Switch peer views of the same record without changing the URL.",
      "Use <nav> with <a> links instead when each view needs a shareable route.",
      "Use <gz-segmented> instead for compact mode toggles that do not own content panels.",
    ],
    cautions: [
      'Every <gz-tab value="..."> must match a <gz-tab-panel value="..."> with the exact same string.',
      "Omitting value defaults to the first enabled tab automatically.",
      "Disabled tabs are skipped by arrow keys unless you set accessible-when-disabled on <gz-tab>.",
    ],
    related: ["segmented", "card", "table"],
    anatomy: [
      {
        part: "tablist",
        description:
          'Horizontal role="tablist" strip with bottom border and overflow scroll controls.',
      },
      { part: "gz-tab", description: 'Tab trigger with role="tab" and label part.' },
      { part: "indicator", description: "2px sliding underline positioned under the active tab." },
      { part: "panels", description: "Container holding <gz-tab-panel> children." },
      {
        part: "gz-tab-panel",
        description: 'Content region with role="tabpanel" linked via aria-labelledby.',
      },
    ],
    attributes: [
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Active tab value. Defaults to the first enabled tab when omitted.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Accessible name applied as aria-label on the tablist.",
      },
      {
        name: "value (tab / panel)",
        type: "string",
        defaultValue: '""',
        description: "Matching string that pairs a <gz-tab> with its <gz-tab-panel>.",
      },
      {
        name: "disabled (tab)",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks activation and skips the tab during arrow-key cycling.",
      },
      {
        name: "accessible-when-disabled (tab)",
        type: "boolean",
        defaultValue: "false",
        description:
          'Keeps a disabled tab focusable with aria-disabled="true" while blocking activation.',
      },
    ],
    slots: [
      {
        name: "tab",
        description: "Accepts <gz-tab> elements (auto-slotted when direct children of <gz-tabs>).",
      },
      { name: "(default)", description: "Accepts <gz-tab-panel> content panels." },
    ],
    events: [
      {
        name: "gz-change",
        detail: "{ value: string }",
        description: "Fired when the user activates a different enabled tab.",
      },
    ],
    tokens: [
      "--gz-accent",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-control-md",
      "--gz-duration-base",
      "--gz-ease-in-out",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Enters the active tab, then moves into the active panel." },
      {
        key: "ArrowRight / ArrowLeft",
        action: "Focuses and activates the next or previous enabled tab, wrapping at ends.",
      },
      { key: "Home / End", action: "Focuses and activates the first or last enabled tab." },
      { key: "Enter / Space", action: "Activates the focused tab." },
    ],
    ariaNotes: [
      "Wires tab and panel ARIA links, roving tabindex, and hidden state on inactive panels.",
      "Adds edge fades, desktop scroll buttons, and scroll-padding on overflow so focused tabs stay visible.",
      "Disables underline animation and switches scroll buttons to instant scrolling under prefers-reduced-motion: reduce.",
      "You must set label on <gz-tabs> and accessible-when-disabled on disabled tabs that need tooltip focus.",
    ],
    practices: [
      {
        title: "Label every tablist",
        good: "Set label on <gz-tabs> so screen readers announce the tab group purpose on focus.",
        bad: "Do not omit label, especially when multiple tab groups share the same screen.",
        goodCode: `<gz-tabs value="general" label="Workspace settings"><gz-tab slot="tab" value="general">General</gz-tab><gz-tab slot="tab" value="billing">Billing</gz-tab><gz-tab-panel value="general">Workspace name and default timezone.</gz-tab-panel><gz-tab-panel value="billing">Payment method and monthly invoices.</gz-tab-panel></gz-tabs>`,
        badCode: `<gz-tabs value="general"><gz-tab slot="tab" value="general">General</gz-tab><gz-tab slot="tab" value="billing">Billing</gz-tab><gz-tab-panel value="general">Workspace name and default timezone.</gz-tab-panel><gz-tab-panel value="billing">Payment method and monthly invoices.</gz-tab-panel></gz-tabs>`,
      },
      {
        title: "Use <nav> links for URL-based page navigation",
        good: "Use <nav> with <a> links when sections map to routes so bookmarking works.",
        bad: "Do not put separate routes in client-only <gz-tabs> where users cannot bookmark or open new tabs.",
        goodCode: `<nav aria-label="Account sections" style="display: flex; gap: 1rem;"><a href="/account/profile">Profile</a><a href="/account/security">Security</a></nav>`,
        badCode: `<gz-tabs value="profile" label="Account sections"><gz-tab slot="tab" value="profile">Profile</gz-tab><gz-tab slot="tab" value="security">Security</gz-tab><gz-tab-panel value="profile">Full profile page for /account/profile.</gz-tab-panel><gz-tab-panel value="security">Full security page for /account/security.</gz-tab-panel></gz-tabs>`,
      },
    ],
  },
  {
    slug: "dialog",
    name: "Dialog",
    tag: "<gz-dialog>",
    category: "Overlays",
    summary:
      "Centered top-layer modal backed by native <dialog> with focus trap and return values.",
    snippet: `<gz-dialog id="revoke-dialog" heading="Revoke API token" size="md">
  <p>Requests signed with this token stop authenticating immediately.</p>
  <gz-button slot="footer" variant="secondary">Cancel</gz-button>
  <gz-button slot="footer" variant="danger">Revoke token</gz-button>
</gz-dialog>`,
    useCases: [
      "Confirm destructive or high-impact actions like revoking tokens or deleting workspaces.",
      "Collect short focused input that must block background page interaction.",
      "Pick <gz-drawer> for slide-over sheets or <gz-popover> for lightweight anchored controls.",
    ],
    cautions: [
      "Uses top-layer showModal(), making outside content inert and bypassing z-index stacking contexts.",
      'Call dialog.close("confirm") instead of setting open = false so gz-close receives a non-empty returnValue.',
      'Set dismissible="false" only when users must choose an explicit footer action.',
    ],
    related: ["popover", "button", "toast"],
    anatomy: [
      { part: "dialog", description: "Native top-layer <dialog> opened via showModal()." },
      {
        part: "header",
        description: "Top bar holding heading, optional header slot, and close button.",
      },
      {
        part: "heading",
        description: 'Title with role="heading" aria-level="2", wired to aria-labelledby.',
      },
      { part: "close-button", description: "Close button rendered when dismissible is true." },
      { part: "body", description: "Scrollable content slot with overscroll-behavior: contain." },
      {
        part: "footer",
        description: 'Trailing-aligned action bar, auto-hidden when slot="footer" is empty.',
      },
    ],
    attributes: [
      {
        name: "open",
        type: "boolean",
        defaultValue: "false",
        description: "Controls and reflects modal open state.",
      },
      {
        name: "heading",
        type: "string",
        defaultValue: '""',
        description: "Visible modal title wired to aria-labelledby.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Fallback aria-label when heading is omitted.",
      },
      {
        name: "dismissible",
        type: "boolean",
        defaultValue: "true",
        description: "Shows close button and allows Escape and backdrop click dismissal.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "Sets max-width: 24rem (sm), 32rem (md), or 44rem (lg).",
      },
    ],
    slots: [
      { name: "header", description: "Optional content beside the heading." },
      { name: "(default)", description: "Main dialog copy, forms, or controls." },
      {
        name: "footer",
        description: "Trailing-aligned action buttons pinned below scrollable body.",
      },
    ],
    events: [
      {
        name: "gz-close",
        detail: "{ returnValue: string }",
        description: "Fired after closing via close(returnValue), Escape, or backdrop.",
      },
      {
        name: "gz-cancel",
        detail: "undefined (cancelable)",
        description: "Fired on Escape or backdrop click. Call preventDefault() to block closing.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-shadow-md",
      "--gz-radius-lg",
      "--gz-duration-slow",
      "--gz-ease-out",
      "--gz-focus-ring",
    ],
    keyboard: [
      {
        key: "Tab / Shift+Tab",
        action: "Traps focus inside the modal while background content stays inert.",
      },
      {
        key: "Escape",
        action: "Fires cancelable gz-cancel and closes when dismissible is true.",
      },
    ],
    ariaNotes: [
      "Calls showModal() automatically to enter the top layer and make outside content inert.",
      'Uses closedby="any" or "none" with a pointer fallback for cross-browser backdrop dismissal.',
      "Auto-wires aria-labelledby to heading or falls back to label. You must supply at least one.",
      "Uses @starting-style entry/exit transitions, shortened to 100ms under prefers-reduced-motion: reduce.",
    ],
    practices: [
      {
        title: "Pass explicit return values to close()",
        good: 'Call dialog.close("confirm") or close("cancel") so gz-close distinguishes confirmation from Escape or backdrop dismissal ("").',
        bad: "Do not set dialog.open = false because gz-close emits an empty returnValue either way.",
        goodCode: `<gz-dialog id="delete-dialog" heading="Delete project"><p>Deleting this project removes all archived exports permanently.</p><gz-button slot="footer" variant="secondary" onclick="this.closest('gz-dialog').close('cancel')">Cancel</gz-button><gz-button slot="footer" variant="danger" onclick="this.closest('gz-dialog').close('confirm')">Delete project</gz-button></gz-dialog>`,
        badCode: `<gz-dialog id="delete-dialog" heading="Delete project"><p>Deleting this project removes all archived exports permanently.</p><gz-button slot="footer" variant="secondary" onclick="this.closest('gz-dialog').open = false">Cancel</gz-button><gz-button slot="footer" variant="danger" onclick="this.closest('gz-dialog').open = false">Delete project</gz-button></gz-dialog>`,
      },
      {
        title: 'Place dialog actions in slot="footer"',
        good: 'Put buttons in slot="footer" (Cancel first, primary last) so actions stay pinned during scroll.',
        bad: "Do not place action buttons in the body slot where tall content scrolls them away.",
        goodCode: `<gz-dialog heading="Export audit log"><p>Download the last 30 days of workspace activity as CSV.</p><gz-button slot="footer" variant="secondary">Cancel</gz-button><gz-button slot="footer" variant="primary">Download CSV</gz-button></gz-dialog>`,
        badCode: `<gz-dialog heading="Export audit log"><p>Download the last 30 days of workspace activity as CSV.</p><gz-button variant="primary">Download CSV</gz-button></gz-dialog>`,
      },
    ],
  },
  {
    slug: "popover",
    name: "Popover",
    tag: "<gz-popover>",
    category: "Overlays",
    summary: "Anchored top-layer floating panel using the Popover API and Floating UI positioning.",
    snippet: `<gz-popover placement="bottom-start">
  <gz-button slot="trigger" variant="secondary">Filter invoices</gz-button>
  <div style="display: flex; flex-direction: column; gap: 0.5rem;">
    <gz-checkbox checked>Paid</gz-checkbox>
    <gz-checkbox>Overdue</gz-checkbox>
  </div>
</gz-popover>`,
    useCases: [
      "Anchor compact interactive controls like filters, checkboxes, or column toggles to a button.",
      "Pick <gz-menu> for action lists needing arrow-key navigation or <gz-tooltip> for text hints.",
      "Pick <gz-dialog> when the task blocks background interaction or collects multi-field forms.",
    ],
    cautions: [
      'Slot a focusable button into slot="trigger", not a plain <span>, so keyboard users can open it.',
      'Uses popover="auto" light dismissal, so clicking outside closes the panel and discards unsaved edits.',
      "Floating UI flip() and shift() can override placement near viewport edges.",
    ],
    related: ["tooltip", "dialog", "button"],
    anatomy: [
      {
        part: "trigger",
        description: 'Wrapper around slot="trigger" handling click toggling and ARIA attributes.',
      },
      { part: "panel", description: 'Top-layer popover="auto" surface positioned by Floating UI.' },
    ],
    attributes: [
      {
        name: "open",
        type: "boolean",
        defaultValue: "false",
        description: "Controls and reflects floating panel visibility.",
      },
      {
        name: "placement",
        type: "Placement (Floating UI)",
        defaultValue: '"bottom-start"',
        description: "Preferred Floating UI side and alignment before flip() and shift().",
      },
      {
        name: "offset",
        type: "number",
        defaultValue: "6",
        description: "Pixel gap between trigger and panel.",
      },
    ],
    slots: [
      { name: "trigger", description: "Focusable control that toggles the popover." },
      {
        name: "(default)",
        description: "Interactive or informational content inside the floating panel.",
      },
    ],
    events: [
      {
        name: "gz-open",
        detail: "undefined",
        description: "Fired when the panel transitions from closed to open.",
      },
      {
        name: "gz-close",
        detail: "undefined",
        description: "Fired on trigger toggle, Escape, or outside click.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-shadow-md",
      "--gz-radius-lg",
      "--gz-duration-base",
      "--gz-ease-out",
    ],
    keyboard: [
      { key: "Enter / Space (on Trigger)", action: "Toggles the popover panel open or closed." },
      { key: "Tab", action: "Moves focus through interactive controls inside the open panel." },
      { key: "Escape", action: "Closes the panel and returns focus to the trigger." },
    ],
    ariaNotes: [
      'Auto-sets aria-expanded and aria-haspopup="dialog" on the slotted trigger element.',
      'Uses popover="auto" top-layer light dismissal plus a fallback outside-pointer listener and suppresses trigger click reopen.',
      "Updates position on scroll and resize with Floating UI collision handling.",
      'You must provide a focusable control (<gz-button> or <button>) in slot="trigger".',
    ],
    practices: [
      {
        title: 'Slot a focusable button into slot="trigger"',
        good: 'Place <gz-button> or <button> in slot="trigger" so keyboard users can focus and toggle the popover.',
        bad: "Do not slot a plain <span> or icon because keyboard users cannot tab to it.",
        goodCode: `<gz-popover><gz-button slot="trigger" variant="secondary">Status filter</gz-button><div style="display: flex; flex-direction: column; gap: 0.5rem;"><gz-checkbox checked>Active</gz-checkbox><gz-checkbox>Archived</gz-checkbox></div></gz-popover>`,
        badCode: `<gz-popover><span slot="trigger">Status filter</span><div style="display: flex; flex-direction: column; gap: 0.5rem;"><gz-checkbox checked>Active</gz-checkbox><gz-checkbox>Archived</gz-checkbox></div></gz-popover>`,
      },
      {
        title: "Keep popovers compact and move multi-field forms to <gz-dialog>",
        good: "Use <gz-popover> for compact filters, <gz-menu> for commands, and <gz-dialog> for multi-field forms.",
        bad: "Do not put a multi-field form in <gz-popover> where clicking outside dismisses in-progress edits.",
        goodCode: `<gz-popover><gz-button slot="trigger" variant="secondary">Columns</gz-button><div style="display: flex; flex-direction: column; gap: 0.5rem;"><gz-checkbox checked>Owner</gz-checkbox><gz-checkbox checked>Updated</gz-checkbox></div></gz-popover>`,
        badCode: `<gz-popover><gz-button slot="trigger" variant="secondary">Edit profile</gz-button><form style="display: flex; flex-direction: column; gap: 0.5rem;"><gz-input name="name" label="Full name"></gz-input><gz-input name="email" label="Email"></gz-input><gz-textarea name="bio" label="Bio" rows="3"></gz-textarea><gz-button type="submit">Save</gz-button></form></gz-popover>`,
      },
    ],
  },
  {
    slug: "toast",
    name: "Toast",
    tag: "<gz-toast>",
    category: "Overlays",
    summary:
      "Transient top-layer notifications stacked in a singleton <gz-toaster> via toast.show().",
    snippet: `import { toast } from "@cakeworkco/glaze";

toast.show({
  title: "Changes saved",
  description: "Updated billing preferences for this workspace.",
  variant: "success",
});`,
    useCases: [
      "Confirm completed async actions like saves, exports, or key rotations without blocking work.",
      "Pick <gz-banner> instead for persistent errors or limits that still need user action.",
      "Pass a stable id to toast.show() to update an existing toast in place.",
    ],
    cautions: [
      "Do not mount <gz-toaster> manually because toast.show() manages a singleton on document.body.",
      "Default duration is 5000ms. Pass duration: 0 only when manual dismissal is required.",
      'Only variant="danger" uses role="alert". Other variants use polite role="status".',
    ],
    related: ["banner", "dialog", "copy-button"],
    anatomy: [
      {
        part: "stack (gz-toaster)",
        description: 'Fixed bottom-right popover="manual" live region stacking active toasts.',
      },
      {
        part: "toast",
        description: 'Elevated card with role="status" or role="alert".',
      },
      { part: "icon", description: "Leading status icon matched to variant." },
      {
        part: "content",
        description: "Stack holding heading, optional description, and default slot.",
      },
      { part: "dismiss", description: "Close button rendered when dismissible is true." },
    ],
    attributes: [
      {
        name: "toast-id",
        type: "string",
        defaultValue: '""',
        description: "Unique identifier emitted in gz-dismiss.",
      },
      {
        name: "heading",
        type: "string",
        defaultValue: '""',
        description: "Primary notification title (set from ToastOptions.title).",
      },
      {
        name: "description",
        type: "string",
        defaultValue: '""',
        description: "Optional supporting detail line.",
      },
      {
        name: "variant",
        type: '"neutral" | "success" | "warning" | "danger"',
        defaultValue: '"neutral"',
        description: 'Sets tint, icon, and role: "alert" for danger, "status" for others.',
      },
      {
        name: "duration",
        type: "number",
        defaultValue: "5000",
        description: "Auto-dismiss timeout in ms. Pass 0 to disable auto-dismissal.",
      },
      {
        name: "dismissible",
        type: "boolean",
        defaultValue: "true",
        description: "Shows a dismiss button on the toast.",
      },
    ],
    slots: [
      {
        name: "(default)",
        description: "Optional extra content rendered beneath description.",
      },
    ],
    events: [
      {
        name: "gz-dismiss",
        detail: "{ id: string }",
        description: "Fired on timeout or manual dismissal.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-shadow-md",
      "--gz-success-bg",
      "--gz-warning-bg",
      "--gz-danger-bg",
      "--gz-radius-lg",
      "--gz-ease-spring",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Focuses the dismiss button and pauses the auto-dismiss timer.",
      },
      { key: "Enter / Space (on Dismiss)", action: "Dismisses the focused toast immediately." },
    ],
    ariaNotes: [
      'Auto-mounts a singleton <gz-toaster> with popover="manual", aria-live="polite", and aria-label="Notifications" on document.body.',
      'Sets role="alert" on danger toasts and role="status" on neutral, success, and warning toasts.',
      "Pauses the remaining timer on pointer hover or inner focus, and resumes on leave or blur.",
      "Replaces spring motion with a 100ms opacity fade under prefers-reduced-motion: reduce.",
    ],
    practices: [
      {
        title: "Pass a stable id to update an existing toast in place",
        good: "Reuse the same id across status updates so <gz-toaster> updates the toast in place.",
        bad: "Do not call toast.show() repeatedly without an id for transitions on the same task.",
        goodCode: `toast.show({ id: "export", title: "Export ready", description: "audit-log.csv downloaded.", variant: "success" });`,
        badCode: `toast.show({ title: "Starting export" }); toast.show({ title: "Export ready", variant: "success" });`,
      },
      {
        title: "Use <gz-banner> for persistent errors",
        good: 'Render a persistent <gz-banner variant="danger"> when an error remains active and needs user action.',
        bad: "Do not report critical errors like expired payment methods only in an auto-dismissing toast.",
        goodCode: `<gz-banner variant="danger" heading="Payment method expired">Update your card in billing settings.</gz-banner>`,
        badCode: `toast.show({ title: "Payment method expired", duration: 2000, variant: "danger" });`,
      },
    ],
  },
  {
    slug: "tooltip",
    name: "Tooltip",
    tag: "<gz-tooltip>",
    category: "Overlays",
    summary: "Non-interactive top-layer text hint opened on hover or keyboard focus.",
    snippet: `<gz-tooltip content="Exports the last 30 days as CSV" placement="top">
  <gz-button variant="ghost" size="sm">Export</gz-button>
</gz-tooltip>`,
    useCases: [
      "Clarify icon-only buttons, shortcuts, or abbreviated labels with a short plain-text hint.",
      "Explain why a control is disabled by pairing with accessible-when-disabled.",
      "Pick <gz-popover> for interactive controls or form hint/error attributes for required input rules.",
    ],
    cautions: [
      "Must wrap a single focusable child because non-focusable elements cannot trigger focusin.",
      "Native disabled buttons block hover and focus events, so use accessible-when-disabled instead.",
      "Never put links or buttons inside a tooltip, and avoid long text touch users cannot hover.",
    ],
    related: ["popover", "button", "copy-button"],
    anatomy: [
      {
        part: "trigger",
        description: "Inline wrapper holding the slotted control and aria-describedby link.",
      },
      {
        part: "tooltip",
        description: 'Non-interactive popover="manual" surface with role="tooltip".',
      },
    ],
    attributes: [
      {
        name: "content",
        type: "string",
        defaultValue: '""',
        description: "Plain text shown inside the tooltip.",
      },
      {
        name: "placement",
        type: "Placement (Floating UI)",
        defaultValue: '"top"',
        description: "Preferred Floating UI side before collision flipping.",
      },
      {
        name: "delay",
        type: "number",
        defaultValue: "250",
        description: "Show delay in ms (forced to 0 under reduced motion).",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Blocks opening and removes aria-describedby.",
      },
    ],
    slots: [
      {
        name: "(default)",
        description: "Single focusable trigger element such as <gz-button> or <a>.",
      },
    ],
    events: [],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-fg-primary",
      "--gz-shadow-md",
      "--gz-radius-md",
      "--gz-duration-base",
      "--gz-ease-out",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Focuses the wrapped control and opens the tooltip immediately.",
      },
      { key: "Escape", action: "Closes the visible tooltip immediately without moving focus." },
    ],
    ariaNotes: [
      'Auto-wires aria-describedby to role="tooltip" whenever content is non-empty and disabled is false.',
      "Opens on mouseenter/focusin, closes on mouseleave/focusout/Escape, and stays open when hovering the tooltip.",
      "Shares a 400ms warm-up window across adjacent tooltips to skip delay on fast transitions.",
      "Positions in the top layer with Floating UI collision handling.",
      "You must wrap a focusable control (or set accessible-when-disabled on disabled Glaze controls).",
    ],
    practices: [
      {
        title: "Wrap a focusable interactive control",
        good: "Wrap <gz-button>, <button>, or <a> so both pointer and keyboard users trigger the tooltip.",
        bad: "Do not wrap a non-focusable <span> or <div> because keyboard users cannot tab there.",
        goodCode: `<gz-tooltip content="Delete API token (Del)"><gz-button variant="ghost" size="sm" aria-label="Delete API token">Delete</gz-button></gz-tooltip>`,
        badCode: `<gz-tooltip content="Delete API token (Del)"><span>Delete</span></gz-tooltip>`,
      },
      {
        title: "Keep required form rules and errors out of tooltips",
        good: "Put input rules in hint and failures in error so touch users see them immediately.",
        bad: "Do not hide password rules or validation errors inside <gz-tooltip> where touch users miss them.",
        goodCode: `<gz-input name="password" type="password" label="New password" hint="At least 12 characters with one number." error="Password must be at least 12 characters."></gz-input>`,
        badCode: `<gz-tooltip content="Password must be at least 12 characters with one number."><gz-input name="password" type="password" label="New password"></gz-input></gz-tooltip>`,
      },
    ],
  },
];
