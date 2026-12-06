import type { ComponentDoc } from "./components-core.js";

export const EXTRA_COMPONENTS: readonly ComponentDoc[] = [
  {
    slug: "accordion",
    name: "Accordion",
    tag: "<gz-accordion>",
    category: "Surfaces",
    summary:
      "Stacked disclosure sections with single- or multi-expand mode and roving arrow-key header navigation.",
    snippet: `<gz-accordion>
  <gz-accordion-item value="signatures" heading="Webhook signatures" open>
    Verify the X-Cakework-Signature-256 header against your workspace signing secret.
  </gz-accordion-item>
  <gz-accordion-item value="retries" heading="Retry schedule">
    Failed 5xx deliveries retry with exponential backoff up to six times over 24 hours.
  </gz-accordion-item>
</gz-accordion>`,
    useCases: [
      "Use over <gz-tabs> when readers scan stacked sections instead of switching peer views.",
      "Group FAQs, troubleshooting steps, or optional settings into independently collapsible rows.",
      'Place badges or custom trigger markup in slot="heading" on <gz-accordion-item>.',
    ],
    cautions: [
      "Without multiple, setting open on several items collapses every item after the first on mount.",
      "Assign a unique value to each <gz-accordion-item> when handling gz-toggle events.",
      "Never hide required form fields or critical errors inside a collapsed panel (closed panels are inert).",
    ],
    related: ["tabs", "card", "divider"],
    anatomy: [
      {
        part: "accordion",
        description: "Bordered container stacking slotted <gz-accordion-item> elements.",
      },
      {
        part: "header (item)",
        description: 'Heading wrapper (role="heading" aria-level="3") around the trigger.',
      },
      {
        part: "trigger (item)",
        description: "Full-width native <button> controlling aria-expanded and aria-controls.",
      },
      {
        part: "icon (item)",
        description: 'Trailing chevron rotating 180deg when open (aria-hidden="true").',
      },
      {
        part: "region (item)",
        description:
          'Collapsible role="region" linked via aria-labelledby and set inert while closed.',
      },
      {
        part: "content (item)",
        description: "Padded slot container for the revealed body.",
      },
    ],
    attributes: [
      {
        name: "multiple",
        type: "boolean",
        defaultValue: "false",
        description:
          "Allows several panels open at once. When false, opening one collapses siblings.",
      },
      {
        name: "value (item)",
        type: "string",
        defaultValue: '""',
        description: "Identifier emitted in gz-toggle event detail.",
      },
      {
        name: "heading (item)",
        type: "string",
        defaultValue: '""',
        description: 'Plain-text trigger label used when slot="heading" is absent.',
      },
      {
        name: "open (item)",
        type: "boolean",
        defaultValue: "false",
        description: "Controls and reflects panel expansion state.",
      },
      {
        name: "disabled (item)",
        type: "boolean",
        defaultValue: "false",
        description: "Disables the trigger and skips it during arrow-key navigation.",
      },
    ],
    slots: [
      { name: "(default)", description: "One or more <gz-accordion-item> children." },
      {
        name: "heading (item)",
        description: "Custom header markup replacing the heading attribute.",
      },
      {
        name: "(item default)",
        description: "Collapsible body content inside the region.",
      },
    ],
    events: [
      {
        name: "gz-toggle",
        detail: "{ value: string; open: boolean }",
        description: "Fired by <gz-accordion-item> when toggled by the user.",
      },
    ],
    tokens: [
      "--gz-bg-canvas",
      "--gz-bg-hover",
      "--gz-bg-active",
      "--gz-border-default",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-fg-muted",
      "--gz-accent",
      "--gz-focus-ring",
      "--gz-radius-lg",
      "--gz-duration-base",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Moves focus across headers and interactive controls inside open panels.",
      },
      {
        key: "Enter / Space",
        action: "Toggles the focused header and emits gz-toggle.",
      },
      {
        key: "ArrowDown",
        action: "Focuses the next enabled header, wrapping to the first.",
      },
      {
        key: "ArrowUp",
        action: "Focuses the previous enabled header, wrapping to the last.",
      },
      { key: "Home / End", action: "Focuses the first or last enabled header." },
    ],
    ariaNotes: [
      'Auto: wires <button> aria-expanded and aria-controls to role="region", wrapped in role="heading" aria-level="3".',
      'Auto: sets aria-hidden="true" and inert on closed regions so hidden controls stay unreachable by Tab.',
      "Auto: animates via CSS grid-template-rows and removes transitions under prefers-reduced-motion: reduce.",
      'You provide: specific heading text (or slot="heading") and unique value attributes for gz-toggle.',
    ],
    practices: [
      {
        title: "Write specific headings instead of generic labels",
        good: "Name the topic in each heading so readers locate the right panel without opening others.",
        bad: "Avoid generic labels like More details that hide what each panel contains.",
        goodCode: `<gz-accordion>
  <gz-accordion-item value="tls" heading="TLS certificate renewal">
    Certificates renew automatically 30 days before expiration.
  </gz-accordion-item>
  <gz-accordion-item value="ciphers" heading="Supported cipher suites">
    Connections require TLS 1.3 or ECDHE-ECDSA with AES-GCM.
  </gz-accordion-item>
</gz-accordion>`,
        badCode: `<gz-accordion>
  <gz-accordion-item value="item-1" heading="More details">
    Certificates renew automatically 30 days before expiration.
  </gz-accordion-item>
  <gz-accordion-item value="item-2" heading="Additional info">
    Connections require TLS 1.3 or ECDHE-ECDSA with AES-GCM.
  </gz-accordion-item>
</gz-accordion>`,
      },
      {
        title: "Add multiple when sections stay open together",
        good: "Set multiple on <gz-accordion> so readers can compare panels and keep several open on mount.",
        bad: "Without multiple, only the first open item stays expanded on mount and siblings auto-collapse.",
        goodCode: `<gz-accordion multiple>
  <gz-accordion-item value="dns" heading="DNS records" open>
    Point your CNAME record to edge.example.com.
  </gz-accordion-item>
  <gz-accordion-item value="tls" heading="TLS verification" open>
    Wait up to five minutes for automatic certificate issuance.
  </gz-accordion-item>
</gz-accordion>`,
        badCode: `<gz-accordion>
  <gz-accordion-item value="dns" heading="DNS records" open>
    Point your CNAME record to edge.example.com.
  </gz-accordion-item>
  <gz-accordion-item value="tls" heading="TLS verification" open>
    Wait up to five minutes for automatic certificate issuance.
  </gz-accordion-item>
</gz-accordion>`,
      },
    ],
  },
  {
    slug: "avatar",
    name: "Avatar",
    tag: "<gz-avatar>",
    category: "Surfaces",
    summary:
      "Identity thumbnail showing a cropped photo with automatic initials fallback on load failure.",
    snippet: `<gz-avatar name="Mina Sato" size="md"></gz-avatar>
<gz-avatar name="Cakework Core" initials="CW" shape="rounded"></gz-avatar>`,
    useCases: [
      'Identify people beside comments, commits, or activity rows with shape="circle".',
      'Identify teams, workspaces, or integrations with shape="rounded" and explicit initials.',
      "Use instead of raw <img> when photos are optional or may fail to load.",
    ],
    cautions: [
      "Single-word names derive the first two letters automatically. Set initials explicitly for custom acronyms.",
      "Omitting both name and alt leaves <img> alt empty and renders a ? fallback on error.",
      "Never attach click handlers directly to <gz-avatar>. Wrap it in <gz-button>, <gz-menu>, or <a>.",
    ],
    related: ["badge", "menu", "card"],
    anatomy: [
      {
        part: "avatar",
        description: "Circle or rounded-square frame holding the image or monogram.",
      },
      {
        part: "image",
        description: "Native <img> with object-fit: cover when src loads.",
      },
      {
        part: "initials",
        description: "Uppercase 1- to 2-character fallback when src is missing or errors.",
      },
    ],
    attributes: [
      {
        name: "src",
        type: "string",
        defaultValue: '""',
        description: "Image URL. Falls back to initials if loading fails.",
      },
      {
        name: "alt",
        type: "string",
        defaultValue: '""',
        description: "Accessible label for image or fallback. Defaults to name.",
      },
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Person or workspace name used for derived initials and fallback aria-label.",
      },
      {
        name: "initials",
        type: "string",
        defaultValue: '""',
        description:
          "Explicit 1- to 2-character monogram overriding automatic derivation from name.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "Sets size to 1.75rem (sm), --gz-control-md / 36px (md), or 3rem (lg).",
      },
      {
        name: "shape",
        type: '"circle" | "rounded"',
        defaultValue: '"circle"',
        description: "Circle (--gz-radius-full) or rounded square (--gz-radius-md).",
      },
    ],
    slots: [],
    events: [],
    tokens: [
      "--gz-bg-surface",
      "--gz-border-subtle",
      "--gz-fg-secondary",
      "--gz-control-md",
      "--gz-radius-full",
      "--gz-radius-md",
      "--gz-text-xs",
      "--gz-text-base",
    ],
    keyboard: [
      {
        key: "None",
        action: "Non-interactive visual element. Wrap in a button or link for click actions.",
      },
    ],
    ariaNotes: [
      "Auto: sets <img> alt to alt || name and recovers to initials on load error (resets when src changes).",
      'Auto: fallback uses role="img" with aria-label and aria-hidden="true" on initials so full names are announced.',
      "You provide: name (or alt) whenever passing src, and a wrapping button or link if clickable.",
    ],
    practices: [
      {
        title: "Always provide name alongside src",
        good: "Pass name (or alt) with src so <img> has alt text and falls back to initials.",
        bad: "Passing src alone leaves alt empty and renders a ? monogram on network failure.",
        goodCode: `<gz-avatar src="/avatars/kenji.png" name="Kenji Mori"></gz-avatar>`,
        badCode: `<gz-avatar src="/avatars/kenji.png"></gz-avatar>`,
      },
      {
        title: "Distinguish people from workspaces with shape",
        good: 'Use circle for individual people and shape="rounded" for organizations, teams, or integrations.',
        bad: "Avoid mixing circle and rounded shapes for the same entity type in one list.",
        goodCode: `<gz-avatar name="Mina Sato" shape="circle"></gz-avatar>
<gz-avatar name="Cakework" initials="CW" shape="rounded"></gz-avatar>`,
        badCode: `<gz-avatar name="Mina Sato" shape="rounded"></gz-avatar>
<gz-avatar name="Nadia Okafor" shape="circle"></gz-avatar>`,
      },
    ],
  },
  {
    slug: "breadcrumb",
    name: "Breadcrumb",
    tag: "<gz-breadcrumb>",
    category: "Navigation",
    summary:
      "Hierarchical <nav>/<ol> location trail with automatic current-page state and decorative chevron separators.",
    snippet: `<gz-breadcrumb label="Workspace navigation">
  <gz-breadcrumb-item href="#/workspaces">Workspaces</gz-breadcrumb-item>
  <gz-breadcrumb-item href="#/workspaces/cakework">cakework-core</gz-breadcrumb-item>
  <gz-breadcrumb-item>Webhooks</gz-breadcrumb-item>
</gz-breadcrumb>`,
    useCases: [
      "Show direct ancestors in nested hierarchies (Workspace > Project > Environment).",
      "Use instead of <gz-tabs> for vertical hierarchy navigation rather than peer view switching.",
      "Use headings or <gz-progress> instead of breadcrumbs for linear multi-step wizards.",
    ],
    cautions: [
      "Leaving href on the last item without current renders a redundant self-link.",
      "Set a unique label when placing more than one <gz-breadcrumb> landmark on a page.",
      'Setting target="_blank" automatically adds rel="noopener noreferrer" on ancestor links.',
    ],
    related: ["pagination", "tabs", "menu"],
    anatomy: [
      { part: "nav", description: "Native <nav> landmark carrying aria-label." },
      {
        part: "list",
        description: "Semantic <ol> wrapping slotted <gz-breadcrumb-item> children.",
      },
      {
        part: "item (item)",
        description: "Inline wrapper holding the link or current label and separator.",
      },
      {
        part: "link (item)",
        description: "Native <a> rendered when href is set and current is false.",
      },
      {
        part: "current (item)",
        description: "Non-interactive <span> for the active page or items without href.",
      },
      {
        part: "separator (item)",
        description:
          'Decorative chevron (aria-hidden="true"), hidden automatically on the last item.',
      },
    ],
    attributes: [
      {
        name: "label",
        type: "string",
        defaultValue: '"Breadcrumb"',
        description: "Accessible name applied as aria-label on <nav>.",
      },
      {
        name: "href (item)",
        type: "string",
        defaultValue: '""',
        description: "Destination URL for ancestor items.",
      },
      {
        name: "target (item)",
        type: "string",
        defaultValue: '""',
        description: 'Link browsing context. "_blank" auto-adds rel="noopener noreferrer".',
      },
      {
        name: "current (item)",
        type: "boolean",
        defaultValue: "false",
        description: 'Marks the item aria-current="page" and renders plain text.',
      },
    ],
    slots: [
      { name: "(default)", description: "Ordered sequence of <gz-breadcrumb-item> children." },
      { name: "(item default)", description: "Visible text label for one trail step." },
    ],
    events: [],
    tokens: [
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-fg-muted",
      "--gz-accent",
      "--gz-focus-ring",
      "--gz-radius-sm",
      "--gz-space-1_5",
      "--gz-text-sm",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus across ancestor links." },
      { key: "Enter", action: "Activates the focused ancestor link." },
    ],
    ariaNotes: [
      'Auto: renders <nav aria-label> and <ol>, assigning role="listitem" to each <gz-breadcrumb-item>.',
      'Auto: sets aria-current="page" on the last item unless another item sets current explicitly.',
      'Auto: hides separator chevrons with aria-hidden="true" and suppresses the final separator via data-last.',
      "You provide: a distinct label when multiple breadcrumbs exist, and omit href on the current page.",
    ],
    practices: [
      {
        title: "Keep the current page non-clickable",
        good: "Omit href (or set current) on the active item so it renders as plain text.",
        bad: "Leaving href on the active item without current creates a redundant self-link.",
        goodCode: `<gz-breadcrumb label="Project navigation">
  <gz-breadcrumb-item href="#/projects">Projects</gz-breadcrumb-item>
  <gz-breadcrumb-item href="#/projects/core">cakework-core</gz-breadcrumb-item>
  <gz-breadcrumb-item>Webhooks</gz-breadcrumb-item>
</gz-breadcrumb>`,
        badCode: `<gz-breadcrumb label="Project navigation">
  <gz-breadcrumb-item href="#/projects">Projects</gz-breadcrumb-item>
  <gz-breadcrumb-item href="#/projects/core">cakework-core</gz-breadcrumb-item>
  <gz-breadcrumb-item href="#/projects/core/webhooks">Webhooks</gz-breadcrumb-item>
</gz-breadcrumb>`,
      },
      {
        title: "Avoid repeating parent prefixes in item labels",
        good: "Name only each level, because preceding items already supply the parent context.",
        bad: "Repeating parent prefixes causes early wrapping and obscures the current page title.",
        goodCode: `<gz-breadcrumb label="Environment navigation">
  <gz-breadcrumb-item href="#/projects/api">api</gz-breadcrumb-item>
  <gz-breadcrumb-item href="#/projects/api/staging">Staging</gz-breadcrumb-item>
  <gz-breadcrumb-item>Environment variables</gz-breadcrumb-item>
</gz-breadcrumb>`,
        badCode: `<gz-breadcrumb label="Environment navigation">
  <gz-breadcrumb-item href="#/projects/api">Project: api</gz-breadcrumb-item>
  <gz-breadcrumb-item href="#/projects/api/staging">api Staging Environment</gz-breadcrumb-item>
  <gz-breadcrumb-item>api Staging Environment Variables</gz-breadcrumb-item>
</gz-breadcrumb>`,
      },
    ],
  },
  {
    slug: "divider",
    name: "Divider",
    tag: "<gz-divider>",
    category: "Surfaces",
    summary:
      "1px hairline separator for horizontal sections, centered short labels, or vertical inline partitions.",
    snippet: `<gz-divider></gz-divider>
<gz-divider>Or continue with</gz-divider>
<div style="display: flex; align-items: center; gap: 0.75rem;">
  <span>Production</span>
  <gz-divider orientation="vertical"></gz-divider>
  <span>us-east-1</span>
</div>`,
    useCases: [
      "Use only after spacing and gap alone cannot visually separate distinct groups.",
      "Center a 1-3 word label (such as Or) between flanking horizontal hairlines.",
      "Use <gz-menu-divider> inside <gz-menu> instead of <gz-divider> for menu spacing.",
    ],
    cautions: [
      "Vertical dividers require a flex parent for align-self: stretch. Block parents collapse them to 1em.",
      'Slotted labels work only in horizontal mode. orientation="vertical" ignores slot content.',
      "Horizontal labels set white-space: nowrap, so long sentences overflow narrow containers.",
    ],
    related: ["card", "accordion", "menu"],
    anatomy: [
      {
        part: "line",
        description:
          "1px hairline (--gz-border-subtle), split into two flanking rules around horizontal labels.",
      },
      {
        part: "label",
        description:
          "Centered nowrap label wrapper shown when the horizontal default slot has content.",
      },
    ],
    attributes: [
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        defaultValue: '"horizontal"',
        description: "Full-width horizontal rule or stretch-height vertical hairline.",
      },
    ],
    slots: [
      {
        name: "(default)",
        description: "Optional 1-3 word label centered in horizontal mode (ignored when vertical).",
      },
    ],
    events: [],
    tokens: ["--gz-border-subtle", "--gz-fg-muted", "--gz-space-3", "--gz-text-xs"],
    keyboard: [
      {
        key: "None",
        action: "Non-interactive structural separator. Does not receive focus.",
      },
    ],
    ariaNotes: [
      'Auto: sets role="separator" with matching aria-orientation and marks decorative line spans aria-hidden="true".',
      "Auto: hides the label container on slotchange when the default slot is empty.",
      "You provide: a flex parent for vertical dividers and short labels in horizontal mode.",
    ],
    practices: [
      {
        title: "Keep horizontal divider labels short",
        good: "Limit slotted text to 1-3 words because the label enforces white-space: nowrap.",
        bad: "Full sentences inside <gz-divider> cannot wrap and overflow narrow cards or dialogs.",
        goodCode: `<gz-divider>Or continue with</gz-divider>`,
        badCode: `<gz-divider>Configure SAML 2.0 single sign-on settings</gz-divider>`,
      },
      {
        title: "Use vertical dividers inside flex rows",
        good: 'Place orientation="vertical" inside a flex container so align-self: stretch matches row height.',
        bad: "Inside a block container, align-self: stretch does nothing and height collapses to 1em.",
        goodCode: `<div style="display: flex; align-items: center; gap: 0.75rem;">
  <span>Ready</span>
  <gz-divider orientation="vertical"></gz-divider>
  <span>42s</span>
</div>`,
        badCode: `<div>
  <span>Ready</span>
  <gz-divider orientation="vertical"></gz-divider>
  <span>42s</span>
</div>`,
      },
    ],
  },
  {
    slug: "drawer",
    name: "Drawer",
    tag: "<gz-drawer>",
    category: "Overlays",
    summary:
      "Edge-anchored top-layer modal <dialog> for side inspectors, filter panels, and mobile navigation.",
    snippet: `<gz-drawer id="inspector" heading="Deployment inspector" placement="right" size="md">
  <p>Inspect build logs, environment variables, and rollout health.</p>
  <gz-button slot="footer" variant="secondary">Close</gz-button>
  <gz-button slot="footer">Save changes</gz-button>
</gz-drawer>`,
    useCases: [
      "Use over <gz-dialog> for tall inspectors, filters, or forms keeping table context visible.",
      'Anchor slide-in navigation to placement="left" and detail or filter panels to placement="right".',
      "Use <gz-popover> instead for compact non-modal controls anchored to a trigger.",
    ],
    cautions: [
      "Native <dialog> does not lock background scroll over the backdrop. Lock document scroll yourself when needed.",
      'When replacing heading with slot="header", set label or the <dialog> loses its accessible name.',
      "Narrow viewports clamp drawer width to calc(100vw - var(--gz-space-8)) regardless of size.",
    ],
    related: ["dialog", "popover", "menu"],
    anatomy: [
      {
        part: "dialog",
        description: "Top-layer <dialog> pinned to the left or right edge at 100dvh.",
      },
      {
        part: "header",
        description: "Top bar holding heading, optional header slot, and close button.",
      },
      {
        part: "heading",
        description: 'Title element (role="heading" aria-level="2") wired to aria-labelledby.',
      },
      {
        part: "close",
        description:
          'Native close <button> (aria-label="Close") rendered when dismissible is true.',
      },
      {
        part: "body",
        description:
          "Scrollable content region isolating scroll with overscroll-behavior: contain.",
      },
      {
        part: "footer",
        description: 'Pinned action bar hidden automatically when slot="footer" is empty.',
      },
    ],
    attributes: [
      {
        name: "open",
        type: "boolean",
        defaultValue: "false",
        description: "Controls and reflects modal open state alongside show() and close().",
      },
      {
        name: "heading",
        type: "string",
        defaultValue: '""',
        description: "Visible drawer title linked via aria-labelledby.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Fallback aria-label when heading is omitted.",
      },
      {
        name: "placement",
        type: '"left" | "right"',
        defaultValue: '"right"',
        description: "Viewport edge the drawer anchors to and slides from.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        defaultValue: '"md"',
        description: "Sets --gz-drawer-width to 18rem (sm), 24rem (md), or 32rem (lg).",
      },
      {
        name: "dismissible",
        type: "boolean",
        defaultValue: "true",
        description: "Shows the close button and allows Escape and backdrop dismissal.",
      },
    ],
    slots: [
      { name: "header", description: "Optional content beside the heading." },
      { name: "(default)", description: "Scrollable main drawer body." },
      { name: "footer", description: "Optional right-aligned pinned footer actions." },
    ],
    events: [
      {
        name: "gz-open",
        detail: "undefined",
        description: "Fired when the drawer opens.",
      },
      {
        name: "gz-close",
        detail: "{ returnValue: string }",
        description: "Fired after closing via close(returnValue), button, Escape, or backdrop.",
      },
      {
        name: "gz-cancel",
        detail: "undefined (cancelable)",
        description: "Fired on Escape or backdrop click. Call preventDefault() to stay open.",
      },
    ],
    tokens: [
      "--gz-drawer-width",
      "--gz-bg-elevated",
      "--gz-border-default",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-shadow-md",
      "--gz-duration-slow",
      "--gz-ease-out",
      "--gz-focus-ring",
    ],
    keyboard: [
      {
        key: "Tab / Shift+Tab",
        action: "Traps focus inside the drawer while outside content stays inert.",
      },
      {
        key: "Escape",
        action: "Fires cancelable gz-cancel and closes the drawer when dismissible.",
      },
    ],
    ariaNotes: [
      "Auto: calls showModal() for top-layer rendering, inert background, and focus restoration on close.",
      'Auto: configures closedby="any" or "none" with a pointer-outside fallback for backdrop dismissal.',
      "Auto: slides with @starting-style and falls back to a 100ms fade under prefers-reduced-motion: reduce.",
      "You provide: heading or label for the dialog name, and document scroll locking if required.",
    ],
    practices: [
      {
        title: "Place action buttons in the footer slot",
        good: 'Put Save, Apply, and Cancel in slot="footer" so actions stay pinned while body scrolls.',
        bad: "Actions placed at the end of the default slot scroll out of view in tall panels.",
        goodCode: `<gz-drawer heading="Filter deployments" placement="right" size="md">
  <gz-select name="env" label="Environment"></gz-select>
  <gz-select name="status" label="Status"></gz-select>
  <gz-button slot="footer" variant="secondary">Reset</gz-button>
  <gz-button slot="footer">Apply filters</gz-button>
</gz-drawer>`,
        badCode: `<gz-drawer heading="Filter deployments" placement="right" size="md">
  <gz-select name="env" label="Environment"></gz-select>
  <gz-select name="status" label="Status"></gz-select>
  <div style="display: flex; gap: 0.5rem;">
    <gz-button variant="secondary">Reset</gz-button>
    <gz-button>Apply filters</gz-button>
  </div>
</gz-drawer>`,
      },
      {
        title: "Set label when replacing heading with custom header markup",
        good: 'Set label when using slot="header" without heading so the <dialog> keeps an accessible name.',
        bad: 'Omitting both heading and label leaves the <dialog> unnamed even with visible slot="header" text.',
        goodCode: `<gz-drawer label="Deployment inspector" placement="right" size="md">
  <div slot="header" style="display: flex; align-items: center; gap: 0.5rem;">
    <span>Deployment #418</span>
    <gz-badge variant="success">Live</gz-badge>
  </div>
  <p>Deployed 4 minutes ago to us-east-1.</p>
</gz-drawer>`,
        badCode: `<gz-drawer placement="right" size="md">
  <div slot="header" style="display: flex; align-items: center; gap: 0.5rem;">
    <span>Deployment #418</span>
    <gz-badge variant="success">Live</gz-badge>
  </div>
  <p>Deployed 4 minutes ago to us-east-1.</p>
</gz-drawer>`,
      },
    ],
  },
  {
    slug: "empty-state",
    name: "Empty State",
    tag: "<gz-empty-state>",
    category: "Feedback",
    summary: "Centered placeholder explaining why a view is empty and offering the next action.",
    snippet: `<gz-empty-state
  heading="No webhooks configured"
  description="Create an HTTPS endpoint to receive signed delivery events."
>
  <gz-button slot="actions" size="sm">Create webhook</gz-button>
</gz-empty-state>`,
    useCases: [
      "Guide first-time setup before records exist, or explain zero search and filter matches.",
      "Use <gz-skeleton> instead while initial data is still loading.",
      "Use compact inside cards or drawers to tighten vertical padding from 2.5rem to 1.5rem.",
    ],
    cautions: [
      "Never render an empty state during initial fetches. Show <gz-skeleton> until the request settles.",
      'Add aria-hidden="true" on decorative SVGs in slot="icon" so screen readers skip them.',
      'Keep description copy to 1-2 sentences (36ch max measure) and limit slot="actions" to 1-2 buttons.',
    ],
    related: ["skeleton", "banner", "table"],
    anatomy: [
      {
        part: "container",
        description: "Centered bordered surface (--gz-bg-subtle) with vertical flex gap.",
      },
      {
        part: "icon",
        description: 'Framed icon box hidden automatically when slot="icon" is empty.',
      },
      {
        part: "heading",
        description: "Semibold title from the heading attribute.",
      },
      {
        part: "description",
        description: "36ch-capped block combining description attribute and default slot.",
      },
      {
        part: "actions",
        description: 'Centered flex-wrap row hidden automatically when slot="actions" is empty.',
      },
    ],
    attributes: [
      {
        name: "heading",
        type: "string",
        defaultValue: '""',
        description: "Primary title stating the empty condition.",
      },
      {
        name: "description",
        type: "string",
        defaultValue: '""',
        description: "Short explanation of the empty state or next step.",
      },
      {
        name: "compact",
        type: "boolean",
        defaultValue: "false",
        description: "Tightens vertical padding from 2.5rem to 1.5rem and shrinks the icon frame.",
      },
    ],
    slots: [
      { name: "icon", description: "Optional decorative SVG icon above the heading." },
      { name: "(default)", description: "Optional rich copy rendered below description." },
      { name: "actions", description: "Optional primary and secondary action buttons." },
    ],
    events: [],
    tokens: [
      "--gz-bg-subtle",
      "--gz-bg-canvas",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-radius-lg",
      "--gz-radius-md",
      "--gz-space-10",
      "--gz-space-6",
    ],
    keyboard: [
      {
        key: "Tab",
        action: 'Moves focus to buttons or links in slot="actions" or the default slot.',
      },
    ],
    ariaNotes: [
      "Auto: hides empty icon, description, and actions wrappers on slotchange so screen readers skip them.",
      'You provide: aria-hidden="true" on decorative SVGs in slot="icon" and clear recovery actions.',
    ],
    practices: [
      {
        title: "State both the empty reason and the recovery action",
        good: 'Explain why the view is empty and provide a recovery button in slot="actions".',
        bad: "A bare count like 0 results leaves users unsure whether filters or errors caused it.",
        goodCode: `<gz-empty-state
  heading="No matching deployments"
  description="Clear the active environment filter to see all releases."
>
  <gz-button slot="actions" variant="secondary" size="sm">Clear filters</gz-button>
</gz-empty-state>`,
        badCode: `<gz-empty-state
  heading="No matching deployments"
  description="0 results found."
></gz-empty-state>`,
      },
      {
        title: "Use compact inside nested surfaces",
        good: "Set compact inside cards, drawers, or narrow columns to tighten vertical padding from 2.5rem to 1.5rem.",
        bad: "Full-page padding inside nested cards leaves oversized empty margins around the message.",
        goodCode: `<gz-card heading="Recent deliveries">
  <gz-empty-state
    compact
    heading="No recent deliveries"
    description="New webhook events appear here automatically."
  ></gz-empty-state>
</gz-card>`,
        badCode: `<gz-card heading="Recent deliveries">
  <gz-empty-state
    heading="No recent deliveries"
    description="New webhook events appear here automatically."
  ></gz-empty-state>
</gz-card>`,
      },
    ],
  },
  {
    slug: "menu",
    name: "Menu",
    tag: "<gz-menu>",
    category: "Overlays",
    summary:
      "Top-layer action dropdown with WAI-ARIA navigation, safe-polygon nested submenus, and Floating UI positioning.",
    snippet: `<gz-menu label="Deployment actions" placement="bottom-start">
  <gz-button slot="trigger" variant="secondary" size="sm">Actions</gz-button>
  <gz-menu-item value="promote">Promote to production</gz-menu-item>
  <gz-menu label="Export">
    <gz-menu-item slot="trigger" value="export">Export</gz-menu-item>
    <gz-menu-item value="export-csv">CSV</gz-menu-item>
    <gz-menu-item value="export-json">JSON</gz-menu-item>
  </gz-menu>
  <gz-menu-divider></gz-menu-divider>
  <gz-menu-item value="delete" variant="danger">Delete deployment</gz-menu-item>
</gz-menu>`,
    useCases: [
      "Group overflow commands (Edit, Duplicate, Delete) behind a compact trigger button.",
      "Use <gz-select> instead when picking a single value submitted in FormData.",
      "Use <gz-popover> instead when the floating panel needs inputs, checkboxes, or rich content.",
    ],
    cautions: [
      'Slot a focusable control (<gz-button>) in root slot="trigger", and <gz-menu-item slot="trigger"> for nested submenus.',
      "Set explicit value attributes on items so handlers do not break on label or suffix changes.",
      "Limit submenus to 2-3 levels so panels stay inside viewport width without tedious backtracking.",
    ],
    related: ["popover", "button", "dialog"],
    anatomy: [
      {
        part: "trigger",
        description: 'Wrapper around slot="trigger" syncing aria-haspopup and aria-expanded.',
      },
      {
        part: "panel",
        description: 'Top-layer popover="auto" list (role="menu") positioned via Floating UI.',
      },
      {
        part: "item (gz-menu-item)",
        description:
          'Command row (role="menuitem") with prefix, label, suffix, and auto submenu chevron.',
      },
      {
        part: "label (gz-menu-item)",
        description: "Ellipsis-truncating text wrapper inside each item.",
      },
      {
        part: "line (gz-menu-divider)",
        description: 'Horizontal hairline (role="separator") dividing command groups.',
      },
    ],
    attributes: [
      {
        name: "open",
        type: "boolean",
        defaultValue: "false",
        description: "Controls and reflects panel open state.",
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
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: 'Accessible name applied as aria-label on role="menu".',
      },
      {
        name: "value (item)",
        type: "string",
        defaultValue: '""',
        description: "Value emitted in gz-select. Falls back to trimmed text content.",
      },
      {
        name: "disabled (item)",
        type: "boolean",
        defaultValue: "false",
        description: 'Blocks selection, sets aria-disabled="true", and skips item on arrow keys.',
      },
      {
        name: "accessible-when-disabled (item)",
        type: "boolean",
        defaultValue: "false",
        description: "Keeps a disabled item keyboard-focusable while still blocking selection.",
      },
      {
        name: "variant (item)",
        type: '"default" | "danger"',
        defaultValue: '"default"',
        description:
          "Applies --gz-danger-fg text and --gz-danger-bg highlight for destructive actions.",
      },
    ],
    slots: [
      {
        name: "trigger",
        description:
          'Focusable button on root menus, or <gz-menu-item slot="trigger"> for submenus.',
      },
      {
        name: "(default)",
        description: "<gz-menu-item>, <gz-menu-divider>, and nested <gz-menu> children.",
      },
      { name: "prefix (item)", description: "Optional leading icon inside <gz-menu-item>." },
      { name: "(item default)", description: "Visible action label inside <gz-menu-item>." },
      { name: "suffix (item)", description: "Optional trailing shortcut hint or metadata." },
    ],
    events: [
      {
        name: "gz-select",
        detail: "{ value: string }",
        description: "Bubbles from activated leaf item, then closes the full menu tree.",
      },
      {
        name: "gz-open",
        detail: "undefined",
        description: "Fired when the menu opens.",
      },
      {
        name: "gz-close",
        detail: "undefined",
        description: "Fired when closed via selection, Escape, Tab, or outside click.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-bg-hover",
      "--gz-bg-active",
      "--gz-border-default",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-fg-muted",
      "--gz-danger-bg",
      "--gz-danger-fg",
      "--gz-shadow-md",
      "--gz-radius-lg",
      "--gz-accent",
    ],
    keyboard: [
      {
        key: "Enter / Space / ArrowDown (on Trigger)",
        action: "Opens menu and focuses the first enabled item.",
      },
      {
        key: "ArrowUp (on Trigger)",
        action: "Opens menu and focuses the last enabled item.",
      },
      {
        key: "ArrowDown / ArrowUp (in Menu)",
        action: "Focuses next or previous enabled item, wrapping at ends.",
      },
      {
        key: "ArrowRight (on Submenu Trigger)",
        action: "Opens nested submenu and focuses its first enabled item.",
      },
      {
        key: "ArrowLeft (in Submenu)",
        action: "Closes active submenu and focuses its parent trigger item.",
      },
      { key: "Home / End (in Menu)", action: "Focuses the first or last enabled item." },
      {
        key: "Printable characters (in Menu)",
        action: "Typeahead focuses the next item matching the typed prefix.",
      },
      {
        key: "Enter / Space (in Menu)",
        action: "Activates a leaf item (emits gz-select, closes tree) or opens a submenu.",
      },
      { key: "Escape", action: "Closes active menu and restores focus to its trigger." },
      { key: "Tab", action: "Closes the menu tree and moves focus to the next control." },
    ],
    ariaNotes: [
      'Auto: syncs aria-haspopup="menu" and aria-expanded on triggers, role="menu" on panels, and role="menuitem" with tabindex="-1" on items.',
      'Auto: positions panels in the top layer (popover="auto") with Floating UI autoUpdate(), offset(), flip(), and shift({ padding: 8 }).',
      "Auto: protects submenu hover with a 4-corner safe polygon and 50ms settle timeout, plus prefix typeahead.",
      "Auto: restores focus to the trigger on Escape or selection unless the gz-select handler moves focus elsewhere.",
      "You provide: label on <gz-menu>, focusable root triggers, and accessible-when-disabled if disabled items need keyboard discovery.",
    ],
    practices: [
      {
        title: "Separate destructive actions at the bottom",
        good: 'Put a <gz-menu-divider> above variant="danger" items to prevent accidental deletions.',
        bad: "Never place destructive items like Delete next to routine actions at the top.",
        goodCode: `<gz-menu-item value="edit">Edit</gz-menu-item>
<gz-menu-divider></gz-menu-divider>
<gz-menu-item value="delete" variant="danger">Delete</gz-menu-item>`,
        badCode: `<gz-menu-item value="delete" variant="danger">Delete</gz-menu-item>
<gz-menu-item value="edit">Edit</gz-menu-item>`,
      },
      {
        title: "Provide explicit item values and menu labels",
        good: "Set label on <gz-menu> and stable value attributes on items independent of label text.",
        bad: "Do not switch on raw textContent when labels translate or include shortcut suffixes.",
        goodCode: `<gz-menu label="Release actions">
  <gz-button slot="trigger" variant="secondary" size="sm">Release</gz-button>
  <gz-menu-item value="promote">
    Promote
    <span slot="suffix"><kbd>P</kbd></span>
  </gz-menu-item>
</gz-menu>`,
        badCode: `<gz-menu>
  <gz-button slot="trigger" variant="secondary" size="sm">Release</gz-button>
  <gz-menu-item>Promote P</gz-menu-item>
</gz-menu>`,
      },
      {
        title: "Nest submenus with a slotted menu item trigger",
        good: 'Use <gz-menu-item slot="trigger"> inside nested <gz-menu> for automatic chevrons and safe-polygon hover.',
        bad: "Never use <gz-button> as a submenu trigger because roving focus expects <gz-menu-item>.",
        goodCode: `<gz-menu label="Table actions">
  <gz-button slot="trigger" variant="secondary" size="sm">Table actions</gz-button>
  <gz-menu-item value="refresh">Refresh rows</gz-menu-item>
  <gz-menu label="Export">
    <gz-menu-item slot="trigger" value="export">Export</gz-menu-item>
    <gz-menu-item value="export-csv">CSV</gz-menu-item>
    <gz-menu-item value="export-json">JSON</gz-menu-item>
  </gz-menu>
</gz-menu>`,
        badCode: `<gz-menu label="Table actions">
  <gz-button slot="trigger" variant="secondary" size="sm">Table actions</gz-button>
  <gz-menu-item value="refresh">Refresh rows</gz-menu-item>
  <gz-menu label="Export">
    <gz-button slot="trigger" size="sm">Export</gz-button>
    <gz-menu-item value="export-csv">CSV</gz-menu-item>
    <gz-menu-item value="export-json">JSON</gz-menu-item>
  </gz-menu>
</gz-menu>`,
      },
    ],
  },
  {
    slug: "pagination",
    name: "Pagination",
    tag: "<gz-pagination>",
    category: "Navigation",
    summary:
      "Numbered page bar with automatic ellipsis collapsing, tabular numerals, and compact summary mode.",
    snippet: `<gz-pagination
  page="4"
  total-pages="12"
  sibling-count="1"
  label="Deployments pagination"
></gz-pagination>`,
    useCases: [
      "Page through tables, search results, or audit logs when total page count is known.",
      "Use compact in cards, drawers, or mobile views to show Page X of Y.",
      "Sync page with URL query parameters for shareable, bookmarkable result pages.",
    ],
    cautions: [
      "<gz-pagination> updates page locally but never fetches data. Handle gz-change to load or slice rows.",
      "Omit pagination when total-pages is 1 unless reserving vertical space to avoid layout shift.",
      "Set a unique label when rendering multiple pagination bars on one page.",
    ],
    related: ["table", "breadcrumb", "segmented"],
    anatomy: [
      {
        part: "nav",
        description:
          "Semantic <nav> landmark holding previous, page controls or summary, and next.",
      },
      {
        part: "prev",
        description: 'Previous-page <button> (aria-label="Previous page"), disabled on page 1.',
      },
      {
        part: "page",
        description: 'Numbered page <button> carrying aria-current="page" when active.',
      },
      {
        part: "ellipsis",
        description:
          'Non-interactive overflow marker (aria-hidden="true") for collapsed page ranges.',
      },
      {
        part: "summary",
        description: 'Polite live-region text ("Page X of Y") in compact mode.',
      },
      {
        part: "next",
        description: 'Next-page <button> (aria-label="Next page"), disabled on the last page.',
      },
    ],
    attributes: [
      {
        name: "page",
        type: "number",
        defaultValue: "1",
        description: "Current 1-indexed page, clamped to [1, total-pages].",
      },
      {
        name: "total-pages",
        type: "number",
        defaultValue: "1",
        description: "Total available pages (minimum 1).",
      },
      {
        name: "sibling-count",
        type: "number",
        defaultValue: "1",
        description: "Adjacent page buttons shown on each side of page.",
      },
      {
        name: "compact",
        type: "boolean",
        defaultValue: "false",
        description: 'Replaces page buttons with a "Page X of Y" live summary.',
      },
      {
        name: "label",
        type: "string",
        defaultValue: '"Pagination"',
        description: "Accessible name applied as aria-label on <nav>.",
      },
    ],
    slots: [],
    events: [
      {
        name: "gz-change",
        detail: "{ page: number }",
        description: "Fired when the user selects a different page.",
      },
    ],
    tokens: [
      "--gz-bg-canvas",
      "--gz-bg-hover",
      "--gz-bg-active",
      "--gz-border-default",
      "--gz-border-strong",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-fg-muted",
      "--gz-ink-solid",
      "--gz-ink-solid-hover",
      "--gz-ink-solid-fg",
      "--gz-ink-rim",
      "--gz-control-sm",
      "--gz-focus-ring",
    ],
    keyboard: [
      { key: "Tab", action: "Moves focus across Previous, numbered pages, and Next." },
      {
        key: "Enter / Space",
        action: "Activates the focused button and emits gz-change.",
      },
    ],
    ariaNotes: [
      'Auto: wraps controls in <nav aria-label>, labels Previous/Next/page buttons, and sets aria-current="page" on active.',
      'Auto: hides ellipsis icons with aria-hidden="true" and announces compact summaries via aria-live="polite".',
      "Auto: applies tabular-nums so digits do not jitter as page numbers change.",
      "You provide: a distinct label per pagination landmark and data fetching in the gz-change listener.",
    ],
    practices: [
      {
        title: "Pair pagination with result range context",
        good: "Show the visible item range beside <gz-pagination> and pass a descriptive label.",
        bad: "Unlabeled page numbers hide total record counts and leave generic Pagination landmarks.",
        goodCode: `<div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
  <span>Showing 31-40 of 120</span>
  <gz-pagination page="4" total-pages="12" label="Deployments pagination"></gz-pagination>
</div>`,
        badCode: `<gz-pagination page="4" total-pages="12"></gz-pagination>`,
      },
      {
        title: "Use compact in narrow containers",
        good: "Set compact in mobile views, cards, or drawers so controls stay on one line.",
        bad: "High sibling-count values inside narrow containers cause page buttons to wrap or overflow.",
        goodCode: `<gz-pagination page="4" total-pages="24" compact label="Audit log pagination"></gz-pagination>`,
        badCode: `<gz-pagination page="4" total-pages="24" sibling-count="4" label="Audit log pagination"></gz-pagination>`,
      },
    ],
  },
  {
    slug: "progress",
    name: "Progress",
    tag: "<gz-progress>",
    category: "Feedback",
    summary:
      "Linear determinate or indeterminate progress bar with tabular percentage readout and status variants.",
    snippet: `<gz-progress
  label="Uploading release bundle"
  value="68"
  show-value
></gz-progress>`,
    useCases: [
      "Use determinate mode (value + max) for uploads, migrations, or quota usage.",
      "Use indeterminate mode when active work has an unknown total duration.",
      "Use <gz-skeleton> instead of progress bars when loading page or card layouts.",
    ],
    cautions: [
      "Passing max <= 0 falls back to 100. Guard zero-byte totals before computing a determinate ratio.",
      "Combining indeterminate with value or show-value hides the percentage and omits aria-valuenow.",
      "Do not convey warning or danger quota states by color alone. State the threshold in text.",
    ],
    related: ["skeleton", "banner", "badge"],
    anatomy: [
      {
        part: "header",
        description: "Top row for label and percentage, omitted when both are absent.",
      },
      { part: "label", description: "Visible task label above the track." },
      {
        part: "value",
        description: "Rounded percentage shown when show-value is true and determinate.",
      },
      {
        part: "track",
        description: 'Full-width pill track with role="progressbar" and ARIA value attributes.',
      },
      {
        part: "fill",
        description: "Status-colored bar sized to value/max or sweeping when indeterminate.",
      },
    ],
    attributes: [
      {
        name: "value",
        type: "number",
        defaultValue: "0",
        description: "Current progress amount, clamped between 0 and max.",
      },
      {
        name: "max",
        type: "number",
        defaultValue: "100",
        description: "100% completion ceiling (falls back to 100 if <= 0).",
      },
      {
        name: "indeterminate",
        type: "boolean",
        defaultValue: "false",
        description: "Loops an activity sweep and omits aria-valuenow.",
      },
      {
        name: "size",
        type: '"sm" | "md"',
        defaultValue: '"md"',
        description: "Track thickness: 4px (sm) or 6px (md).",
      },
      {
        name: "variant",
        type: '"default" | "success" | "warning" | "danger"',
        defaultValue: '"default"',
        description: "Fill color: monochrome ink or semantic status tone.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: 'Visible label above track and aria-label on role="progressbar".',
      },
      {
        name: "show-value",
        type: "boolean",
        defaultValue: "false",
        description: "Shows trailing rounded percentage in determinate mode.",
      },
    ],
    slots: [],
    events: [],
    tokens: [
      "--gz-bg-surface",
      "--gz-fg-secondary",
      "--gz-fg-muted",
      "--gz-ink-solid",
      "--gz-success-fg",
      "--gz-warning-fg",
      "--gz-danger-solid",
      "--gz-radius-full",
      "--gz-duration-base",
    ],
    keyboard: [
      {
        key: "None",
        action: "Read-only status indicator. Does not receive focus.",
      },
    ],
    ariaNotes: [
      'Auto: sets role="progressbar", aria-label (default "Progress"), aria-valuemin="0", aria-valuemax, and aria-valuenow (omitted when indeterminate).',
      "Auto: formats percentages with tabular-nums and stops indeterminate motion under prefers-reduced-motion: reduce.",
      "You provide: a specific label describing the task so screen readers do not announce generic Progress.",
    ],
    practices: [
      {
        title: "Label every progress bar",
        good: "Set a specific label so screen readers announce the task instead of generic Progress.",
        bad: "Omitting label leaves an unnamed bar whose ARIA label falls back to Progress.",
        goodCode: `<gz-progress label="Monthly webhook quota" value="86" variant="warning" show-value></gz-progress>`,
        badCode: `<gz-progress value="86" variant="warning"></gz-progress>`,
      },
      {
        title: "Match indeterminate and value/max to known totals",
        good: "Use indeterminate alone while totals are unknown, then switch to value, max, and show-value.",
        bad: "Combining indeterminate with value and show-value suppresses the percentage readout and aria-valuenow.",
        goodCode: `<gz-progress label="Preparing release archive" indeterminate></gz-progress>
<gz-progress label="Uploading release archive" value="48" max="64" show-value></gz-progress>`,
        badCode: `<gz-progress label="Uploading release archive" value="48" max="64" indeterminate show-value></gz-progress>`,
      },
    ],
  },
  {
    slug: "radio-group",
    name: "Radio Group",
    tag: "<gz-radio-group>",
    category: "Forms",
    summary:
      "Form-associated single-choice group with roving arrow-key selection, option descriptions, and native validation.",
    snippet: `<gz-radio-group name="strategy" label="Rollout strategy" value="canary" required>
  <gz-radio value="instant">
    Instant cutover
    <span slot="description">Route 100% of traffic once health checks pass.</span>
  </gz-radio>
  <gz-radio value="canary">
    Canary (10% to 100%)
    <span slot="description">Shift 10% of requests for 15 minutes before full promotion.</span>
  </gz-radio>
</gz-radio-group>`,
    useCases: [
      "Use over <gz-select> for 2-6 choices where visible options or descriptions aid decisions.",
      "Use <gz-segmented> instead for compact immediate view switches outside form submission.",
      "Use <gz-checkbox> instead when users can select zero or multiple options.",
    ],
    cautions: [
      "Give every <gz-radio> a unique non-empty value. Duplicates match the first child, and empty values fail required.",
      'Reserve orientation="horizontal" for 2-3 short labels without slot="description" to prevent misaligned columns.',
      'Use the label attribute instead of external text so role="radiogroup" receives aria-labelledby automatically.',
    ],
    related: ["checkbox", "segmented", "select"],
    anatomy: [
      {
        part: "field",
        description: "Vertical stack holding label, group, error, and hint.",
      },
      {
        part: "label",
        description: "Group heading linked to radiogroup via aria-labelledby.",
      },
      {
        part: "group",
        description: 'Flex container (role="radiogroup") in vertical or horizontal layout.',
      },
      {
        part: "error / hint",
        description: 'Validation alert (role="alert") and hint linked via aria-describedby.',
      },
      {
        part: "control (gz-radio)",
        description: "Interactive row aligning the 16px indicator with label and description.",
      },
      {
        part: "indicator / dot (gz-radio)",
        description: "16px radio circle with spring-animated center dot when checked.",
      },
      {
        part: "label / description (gz-radio)",
        description: "Option label and auto-collapsing secondary description slot.",
      },
    ],
    attributes: [
      {
        name: "name",
        type: "string",
        defaultValue: '""',
        description: "Form field key submitted in FormData when selected.",
      },
      {
        name: "value",
        type: "string",
        defaultValue: '""',
        description: "Value of the currently selected <gz-radio>.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Visible group heading linked via aria-labelledby.",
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
        description: "Custom validation message marking the group invalid.",
      },
      {
        name: "required",
        type: "boolean",
        defaultValue: "false",
        description: "Requires a non-empty selection for native form submission.",
      },
      {
        name: "disabled",
        type: "boolean",
        defaultValue: "false",
        description: "Disables all radios and inherits fieldset[disabled].",
      },
      {
        name: "orientation",
        type: '"vertical" | "horizontal"',
        defaultValue: '"vertical"',
        description: "Vertical stack or wrapping horizontal row.",
      },
      {
        name: "value (radio)",
        type: "string",
        defaultValue: '""',
        description: "Unique non-empty value on each <gz-radio>.",
      },
      {
        name: "checked (radio)",
        type: "boolean",
        defaultValue: "false",
        description: "Reflects selection. An initial checked child seeds empty group value.",
      },
      {
        name: "disabled (radio)",
        type: "boolean",
        defaultValue: "false",
        description: "Disables one <gz-radio> and skips it during arrow navigation.",
      },
    ],
    slots: [
      { name: "(default)", description: "Two or more <gz-radio> children." },
      { name: "(radio default)", description: "Primary label text for one radio." },
      {
        name: "description (radio)",
        description: "Optional secondary copy beneath the radio label.",
      },
    ],
    events: [
      {
        name: "gz-change",
        detail: "{ value: string }",
        description: "Fired by <gz-radio-group> when selection changes.",
      },
    ],
    tokens: [
      "--gz-bg-elevated",
      "--gz-border-control",
      "--gz-border-control-hover",
      "--gz-ink-solid",
      "--gz-ink-solid-hover",
      "--gz-ink-solid-fg",
      "--gz-ink-rim",
      "--gz-fg-primary",
      "--gz-fg-secondary",
      "--gz-danger-fg",
      "--gz-accent",
      "--gz-focus-ring",
      "--gz-radius-full",
      "--gz-ease-spring",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Focuses the selected radio (or first enabled radio) via roving tabindex.",
      },
      {
        key: "ArrowDown / ArrowRight",
        action: "Selects and focuses the next enabled radio, wrapping around.",
      },
      {
        key: "ArrowUp / ArrowLeft",
        action: "Selects and focuses the previous enabled radio, wrapping around.",
      },
      { key: "Space", action: "Selects the focused radio if unchecked." },
    ],
    ariaNotes: [
      "Auto: form-associated (formAssociated = true) supporting FormData, checkValidity(), reportValidity(), form.reset(), and fieldset[disabled].",
      'Auto: syncs role="radiogroup", role="radio", aria-checked, roving tabindex, aria-disabled, aria-labelledby, and error-first aria-describedby.',
      "Auto: disables spring dot transitions under prefers-reduced-motion: reduce.",
      "You provide: label on <gz-radio-group> and unique non-empty value attributes on every <gz-radio>.",
    ],
    practices: [
      {
        title: "Stack options vertically when adding descriptions",
        good: 'Use default orientation="vertical" whenever options have slot="description" so indicators align cleanly.',
        bad: "Horizontal orientation with descriptions wraps unevenly and separates radio circles from labels.",
        goodCode: `<gz-radio-group name="plan" label="Plan" value="pro" orientation="vertical">
  <gz-radio value="starter">
    Starter
    <span slot="description">Up to 3 projects and 100k requests per month.</span>
  </gz-radio>
  <gz-radio value="pro">
    Pro
    <span slot="description">Includes SAML SSO and 90-day audit logs.</span>
  </gz-radio>
  <gz-radio value="enterprise">
    Enterprise
    <span slot="description">Dedicated VPC peering and custom SLAs.</span>
  </gz-radio>
</gz-radio-group>`,
        badCode: `<gz-radio-group name="plan" label="Plan" value="pro" orientation="horizontal">
  <gz-radio value="starter">
    Starter
    <span slot="description">Up to 3 projects and 100k requests per month.</span>
  </gz-radio>
  <gz-radio value="pro">
    Pro
    <span slot="description">Includes SAML SSO and 90-day audit logs.</span>
  </gz-radio>
  <gz-radio value="enterprise">
    Enterprise
    <span slot="description">Dedicated VPC peering and custom SLAs.</span>
  </gz-radio>
</gz-radio-group>`,
      },
      {
        title: "Always provide a group label",
        good: 'Set label on <gz-radio-group> so aria-labelledby wires to role="radiogroup" automatically.',
        bad: 'An unlinked paragraph above the radios leaves role="radiogroup" without an accessible name.',
        goodCode: `<gz-radio-group name="region" label="Primary region" value="us-east-1" orientation="horizontal">
  <gz-radio value="us-east-1">us-east-1</gz-radio>
  <gz-radio value="eu-west-1">eu-west-1</gz-radio>
  <gz-radio value="ap-northeast-1">ap-northeast-1</gz-radio>
</gz-radio-group>`,
        badCode: `<p>Primary region</p>
<gz-radio-group name="region" value="us-east-1" orientation="horizontal">
  <gz-radio value="us-east-1">us-east-1</gz-radio>
  <gz-radio value="eu-west-1">eu-west-1</gz-radio>
  <gz-radio value="ap-northeast-1">ap-northeast-1</gz-radio>
</gz-radio-group>`,
      },
    ],
  },
  {
    slug: "skeleton",
    name: "Skeleton",
    tag: "<gz-skeleton>",
    category: "Feedback",
    summary:
      "Decorative shimmer placeholder matching text, blocks, or circles to prevent loading layout shift.",
    snippet: `<div style="display: flex; align-items: center; gap: 0.75rem;">
  <gz-skeleton variant="circle" width="2.5rem"></gz-skeleton>
  <gz-skeleton variant="text" lines="2" width="14rem"></gz-skeleton>
</div>`,
    useCases: [
      "Use over a spinner when loading known card, table row, or profile layouts.",
      "Use <gz-progress> instead for determinate uploads, builds, or background jobs.",
      'Use variant="text" with lines for multi-line copy (last line auto-shortens to 72%).',
    ],
    cautions: [
      'The lines attribute applies only to variant="text". Block and circle variants always render one bone.',
      'Host sets aria-hidden="true", so aria-label on <gz-skeleton> is ignored. Set aria-busy="true" on the container.',
      "Skip skeletons for cached or sub-100ms loads to avoid visual flash.",
    ],
    related: ["progress", "empty-state", "card"],
    anatomy: [
      {
        part: "group",
        description: 'Vertical flex stack (aria-hidden="true") holding placeholder bones.',
      },
      {
        part: "bone",
        description:
          "Shimmering shape for text, block, or circle. Last multi-line text narrows to 72%.",
      },
    ],
    attributes: [
      {
        name: "variant",
        type: '"text" | "block" | "circle"',
        defaultValue: '"text"',
        description: "Text line (0.875rem), block (5rem), or circle (--gz-control-md).",
      },
      {
        name: "width",
        type: "string",
        defaultValue: '""',
        description: "Explicit CSS width. Also sets circle height when height is omitted.",
      },
      {
        name: "height",
        type: "string",
        defaultValue: '""',
        description: "Explicit CSS height overriding the variant default.",
      },
      {
        name: "lines",
        type: "number",
        defaultValue: "1",
        description: 'Stacked text line count for variant="text" (ignored on block/circle).',
      },
    ],
    slots: [],
    events: [],
    tokens: [
      "--gz-bg-surface",
      "--gz-bg-hover",
      "--gz-control-md",
      "--gz-radius-sm",
      "--gz-radius-md",
      "--gz-radius-full",
      "--gz-space-2",
      "--gz-ease-in-out",
    ],
    keyboard: [
      {
        key: "None",
        action: "Decorative loading placeholder. Never receives keyboard focus.",
      },
    ],
    ariaNotes: [
      'Auto: sets aria-hidden="true" on the host and inner group so screen readers ignore bones.',
      "Auto: disables shimmer animation and shows a flat fill under prefers-reduced-motion: reduce.",
      'You provide: aria-busy="true" on the loading parent container, removed once real content mounts.',
    ],
    practices: [
      {
        title: "Mirror the real component geometry",
        good: "Compose circle, text, and block bones matching loaded heights and gaps to prevent shift.",
        bad: "One oversized block causes layout jump when the real multi-element row mounts.",
        goodCode: `<div style="display: flex; align-items: center; gap: 0.75rem;" aria-busy="true">
  <gz-skeleton variant="circle" width="2.25rem"></gz-skeleton>
  <gz-skeleton variant="text" lines="2" width="12rem"></gz-skeleton>
</div>`,
        badCode: `<gz-skeleton variant="block" height="16rem"></gz-skeleton>`,
      },
      {
        title: "Announce loading at the region level",
        good: 'Set aria-busy="true" on the wrapping container while loading, then remove it on completion.',
        bad: 'Putting aria-label on <gz-skeleton> has no effect because the host sets aria-hidden="true".',
        goodCode: `<section aria-busy="true" aria-label="Recent deployments">
  <gz-skeleton variant="text" lines="3"></gz-skeleton>
</section>`,
        badCode: `<gz-skeleton variant="text" aria-label="Loading recent deployments"></gz-skeleton>`,
      },
    ],
  },
  {
    slug: "code-block",
    name: "Code Block",
    tag: "<gz-code-block>",
    category: "Surfaces",
    summary:
      "Monospace code surface with header bar, built-in copy button, optional prompt, and line numbers.",
    snippet: `<gz-code-block label="src/main.ts" language="ts" line-numbers start-line="1">
import { initTheme } from "@cakeworkco/glaze";

initTheme();
</gz-code-block>`,
    useCases: [
      "Display copyable CLI commands or multi-line snippets with file labels and language tags.",
      "Use inline <code> instead of <gz-code-block> for short identifiers inside prose.",
      "Add a non-selectable prompt (such as $) on single-line commands excluded from clipboard copy.",
    ],
    cautions: [
      "Default slot strips blank edges and shared indent. Use the code property to preserve exact indentation.",
      "Unescaped HTML in the default slot parses as live DOM. Pass escaped code attribute or element.code instead.",
      "The prompt prefix renders only on single-line snippets. Multi-line blocks omit prompt automatically.",
    ],
    related: ["copy-button", "card", "tabs"],
    anatomy: [
      {
        part: "container",
        description: "Bordered outer surface wrapping header and code body.",
      },
      {
        part: "header",
        description: "Top row holding label, language, and copy button.",
      },
      {
        part: "label",
        description: "Left-aligned title or file path in the header.",
      },
      { part: "language", description: "Muted monospace language tag in the header." },
      {
        part: "body",
        description: "Full-width horizontally scrollable code region.",
      },
      {
        part: "line-numbers",
        description: "Non-selectable tabular-nums gutter shown when line-numbers is true.",
      },
      {
        part: "prompt",
        description: "Non-selectable leading shell prompt on single-line snippets.",
      },
      { part: "pre", description: "Horizontally scrollable <pre> element." },
      { part: "code", description: "Inner <code> element displaying monospace text." },
      {
        part: "copy",
        description: 'Embedded <gz-copy-button size="sm"> aligned to header right.',
      },
    ],
    attributes: [
      {
        name: "code",
        type: "string",
        defaultValue: '""',
        description: "Explicit code string. Falls back to dedented default slot text.",
      },
      {
        name: "label",
        type: "string",
        defaultValue: '""',
        description: "Optional title or file path in the header.",
      },
      {
        name: "language",
        type: "string",
        defaultValue: '""',
        description: "Optional language tag beside the header label.",
      },
      {
        name: "prompt",
        type: "string",
        defaultValue: '""',
        description: "Non-selectable prefix (such as $) for single-line commands only.",
      },
      {
        name: "copyable",
        type: "boolean",
        defaultValue: "true",
        description: "Renders the embedded <gz-copy-button> in the header.",
      },
      {
        name: "copy-label",
        type: "string",
        defaultValue: '"Copy"',
        description: "Idle label forwarded to <gz-copy-button>.",
      },
      {
        name: "copied-label",
        type: "string",
        defaultValue: '"Copied"',
        description: "Confirmation label forwarded to <gz-copy-button>.",
      },
      {
        name: "line-numbers",
        type: "boolean",
        defaultValue: "false",
        description: "Shows a non-selectable line-number gutter beside the code.",
      },
      {
        name: "start-line",
        type: "number",
        defaultValue: "1",
        description: "Starting line index when line-numbers is enabled (minimum 1).",
      },
    ],
    slots: [
      {
        name: "(default)",
        description: "Fallback plain-text source when code is empty (auto-dedented).",
      },
    ],
    events: [
      {
        name: "gz-copy",
        detail: "{ value: string }",
        description: "Bubbles from embedded <gz-copy-button> on clipboard copy.",
      },
    ],
    tokens: [
      "--gz-bg-subtle",
      "--gz-bg-surface",
      "--gz-border-subtle",
      "--gz-fg-primary",
      "--gz-fg-muted",
      "--gz-font-mono",
      "--gz-text-xs",
      "--gz-radius-md",
    ],
    keyboard: [
      {
        key: "Tab",
        action: "Focuses the embedded <gz-copy-button> when copyable is true.",
      },
      {
        key: "Enter / Space",
        action: "Copies code text to the clipboard.",
      },
    ],
    ariaNotes: [
      'Auto: marks prompt and line-number gutter aria-hidden="true" and user-select: none so selection and screen readers get only code.',
      "Auto: delegates clipboard feedback and polite status announcements to the embedded <gz-copy-button>.",
      "You provide: escaped code attribute or JS element.code whenever displaying HTML markup.",
    ],
    practices: [
      {
        title: "Use the code attribute or property for HTML snippets",
        good: "Pass escaped markup via code (or element.code in JS) so tags render literally.",
        bad: "Unescaped HTML in the default slot parses as live DOM and copies only text.",
        goodCode: `<gz-code-block
  label="Button markup"
  language="html"
  code="&lt;gz-button&gt;Save&lt;/gz-button&gt;"
></gz-code-block>`,
        badCode: `<gz-code-block label="Button markup" language="html">
  <gz-button>Save</gz-button>
</gz-code-block>`,
      },
      {
        title: "Match start-line to the source file",
        good: "Set start-line on file excerpts so displayed line numbers match referenced source lines.",
        bad: "Starting an excerpt at line 1 breaks references when surrounding docs cite line 42.",
        goodCode: `<gz-code-block label="flake.nix" language="nix" line-numbers start-line="42">
devShells.default = pkgs.mkShell {
  packages = [ pkgs.nodejs_22 pkgs.pnpm ];
};
</gz-code-block>`,
        badCode: `<gz-code-block label="flake.nix" language="nix" line-numbers>
devShells.default = pkgs.mkShell {
  packages = [ pkgs.nodejs_22 pkgs.pnpm ];
};
</gz-code-block>`,
      },
    ],
  },
];
