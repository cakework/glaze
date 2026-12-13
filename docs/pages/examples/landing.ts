import { html, type TemplateResult } from "lit";
import { type SegmentedChangeDetail, toast } from "../../../src/index.js";
import { prefersReducedMotion } from "../../../src/internal/motion.js";
import type { PreviewScope } from "../examples.js";

type BillingInterval = "monthly" | "annual";

const landingState = {
  billing: "annual" as BillingInterval,
};

function scrollLandingSection(scope: PreviewScope, section: string): void {
  const target = document.getElementById(`ex-land-${section}-${scope}`);
  if (!target) {
    return;
  }
  target.scrollIntoView({
    behavior: prefersReducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

export function renderLandingExample(scope: PreviewScope, refresh: () => void): TemplateResult {
  const isAnnual = landingState.billing === "annual";
  const installCommand = "nix run github:cakework/cloud -- init";
  const releaseStorePath = "/nix/store/4k9v8q2m7x5p1r6n-api-gateway-2.14.0";

  const releaseRegions: readonly {
    readonly code: string;
    readonly city: string;
    readonly status: string;
  }[] = [
    { code: "ap-northeast-1", city: "Tokyo", status: "Active" },
    { code: "us-east-1", city: "Virginia", status: "Active" },
    { code: "eu-central-1", city: "Frankfurt", status: "Active" },
  ];

  const architectureSpecs: readonly {
    readonly title: string;
    readonly copy: string;
    readonly detail: string;
  }[] = [
    {
      title: "Hermetic Nix builds",
      copy: "Lock every runtime, compiler, and native dependency to a content-addressed flake graph with repeatable outputs.",
      detail: "flake.lock -> signed derivation",
    },
    {
      title: "Atomic rollbacks by hash",
      copy: "Every build remains immutable and addressable. Switch production routing back to any previous store path.",
      detail: "zero-downtime pointer swap",
    },
    {
      title: "Isolated branch previews",
      copy: "Provision short-lived preview environments per pull request with scoped secrets and separate state.",
      detail: "pr-412.preview.example.com",
    },
  ];

  const plans: readonly {
    readonly id: string;
    readonly name: string;
    readonly price: string;
    readonly unit: string;
    readonly copy: string;
    readonly cta: string;
    readonly ctaVariant: "primary" | "secondary";
    readonly points: readonly string[];
  }[] = [
    {
      id: "starter",
      name: "Starter",
      price: "$0",
      unit: "per month",
      copy: "For individual engineers shipping side projects and prototypes.",
      cta: "Start free",
      ctaVariant: "secondary",
      points: [
        "1,000 build minutes / month",
        "2 active preview environments",
        "7-day build log retention",
      ],
    },
    {
      id: "team",
      name: "Team",
      price: isAnnual ? "$24" : "$29",
      unit: "per seat / month",
      copy: "For product teams running continuous production deployments.",
      cta: "Start 14-day trial",
      ctaVariant: "primary",
      points: [
        "10,000 build minutes / month",
        "Unlimited branch previews",
        "90-day audit trail & SSO",
      ],
    },
    {
      id: "enterprise",
      name: "Enterprise",
      price: "Custom",
      unit: "annual contract",
      copy: "Dedicated Nix builders, regional data residency, and contract uptime targets.",
      cta: "Contact sales",
      ctaVariant: "secondary",
      points: [
        "Self-hosted or VPC runners",
        "SAML + SCIM provisioning",
        "Direct engineering support",
      ],
    },
  ];

  return html`
    <div class="ex-landing">
      <header class="ex-land-header">
        <div class="ex-land-container ex-land-header-inner">
          <div class="ex-land-brand">
            <span class="ex-brand-mark" aria-hidden="true"></span>
            <span class="ex-brand-name ex-land-wordmark">Cakework Cloud</span>
          </div>

          <nav class="ex-land-nav" aria-label="Product navigation">
            <gz-button
              variant="ghost"
              size="sm"
              @click=${() => scrollLandingSection(scope, "architecture")}
            >
              Architecture
            </gz-button>
            <gz-button
              variant="ghost"
              size="sm"
              @click=${() => scrollLandingSection(scope, "plans")}
            >
              Plans
            </gz-button>
            <gz-button
              variant="ghost"
              size="sm"
              @click=${() => scrollLandingSection(scope, "faq")}
            >
              FAQ
            </gz-button>
          </nav>

          <div class="ex-land-header-actions">
            <gz-button
              variant="ghost"
              size="sm"
              @click=${() =>
                toast.show({
                  title: "Sign in",
                  description: "Sample preview: opens workspace sign-in in a live app.",
                  variant: "neutral",
                })}
            >
              Sign in
            </gz-button>
            <gz-button
              variant="primary"
              size="sm"
              @click=${() =>
                toast.show({
                  title: "Start free",
                  description:
                    "Sample preview: selected the Starter plan (1,000 monthly build minutes).",
                  variant: "success",
                })}
            >
              Start free
            </gz-button>
          </div>
        </div>
      </header>

      <div class="ex-land-body">
        <section class="ex-land-container ex-land-hero" aria-label="Overview">
          <div class="ex-land-hero-copy">
            <h3 class="ex-land-title">
              Build and deploy Nix flakes across your team.
            </h3>
            <p class="ex-land-subtitle">
              Push a commit to build reproducible artifacts, spin up isolated branch previews, and
              roll back any release by hash.
            </p>
            <div class="ex-land-hero-actions">
              <gz-button
                variant="primary"
                @click=${() =>
                  toast.show({
                    title: "Start free",
                    description:
                      "Sample preview: selected the Starter plan (1,000 monthly build minutes).",
                    variant: "success",
                  })}
              >
                Start free
              </gz-button>
              <gz-button
                variant="secondary"
                @click=${() => scrollLandingSection(scope, "architecture")}
              >
                Read architecture
              </gz-button>
            </div>
            <div class="ex-land-install-wrap">
              <gz-code-block label="CLI" prompt="$" .code=${installCommand}></gz-code-block>
            </div>
          </div>

          <aside class="ex-release-specimen" aria-label="Sample release manifest">
            <div class="ex-specimen-head">
              <div class="ex-specimen-title-group">
                <span class="ex-specimen-title">Release manifest</span>
                <span class="ex-mono-muted">api-gateway · v2.14.0</span>
              </div>
              <gz-badge variant="success">Verified</gz-badge>
            </div>

            <dl class="ex-specimen-rows">
              <div class="ex-specimen-row">
                <dt>Commit</dt>
                <dd class="ex-mono">8c41e9a <span class="ex-mono-muted">(main)</span></dd>
              </div>
              <div class="ex-specimen-row">
                <dt>Targets</dt>
                <dd class="ex-mono">x86_64-linux, aarch64-linux</dd>
              </div>
              <div class="ex-specimen-row">
                <dt>Store path</dt>
                <dd class="ex-specimen-path">
                  <code class="ex-mono">/nix/store/4k9v8q…-api-gateway-2.14.0</code>
                  <gz-copy-button
                    size="sm"
                    label="Copy store path"
                    .value=${releaseStorePath}
                  ></gz-copy-button>
                </dd>
              </div>
              <div class="ex-specimen-row">
                <dt>Closure</dt>
                <dd class="ex-mono">41.8 MiB <span class="ex-mono-muted">(14 cached paths)</span></dd>
              </div>
            </dl>

            <div class="ex-specimen-regions">
              <span class="ex-specimen-subhead">Region rollout</span>
              <ul class="ex-specimen-region-list">
                ${releaseRegions.map(
                  (region) => html`
                    <li class="ex-specimen-region-row">
                      <span class="ex-mono">${region.code}</span>
                      <span class="ex-specimen-region-city">${region.city}</span>
                      <span class="ex-specimen-region-status">${region.status}</span>
                    </li>
                  `,
                )}
              </ul>
            </div>

            <div class="ex-specimen-foot">
              <span class="ex-mono-muted">Illustrative preview · cache.example.com</span>
            </div>
          </aside>
        </section>

        <section
          id=${`ex-land-architecture-${scope}`}
          class="ex-land-container ex-land-section"
          aria-label="Architecture"
        >
          <div class="ex-land-section-head">
            <span class="gz-eyebrow">01 / Architecture</span>
            <h4 class="ex-land-heading">How Cakework Cloud runs builds</h4>
          </div>
          <div class="ex-spec-ledger">
            ${architectureSpecs.map(
              (spec) => html`
                <div class="ex-spec-column">
                  <h5 class="ex-feature-title">${spec.title}</h5>
                  <p class="ex-feature-copy">${spec.copy}</p>
                  <span class="ex-mono-muted">${spec.detail}</span>
                </div>
              `,
            )}
          </div>
        </section>

        <section
          id=${`ex-land-plans-${scope}`}
          class="ex-land-container ex-land-section"
          aria-label="Plans"
        >
          <div class="ex-land-pricing-head">
            <div class="ex-land-section-head">
              <span class="gz-eyebrow">02 / Plans</span>
              <h4 class="ex-land-heading">Plans</h4>
              <p class="ex-feature-copy">Start free and pay per active seat as build volume grows.</p>
            </div>
            <gz-segmented
              size="sm"
              label="Billing interval"
              .value=${landingState.billing}
              @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                landingState.billing = event.detail.value as BillingInterval;
                refresh();
              }}
            >
              <gz-segmented-item value="monthly">Monthly</gz-segmented-item>
              <gz-segmented-item value="annual">Annual (Save 17%)</gz-segmented-item>
            </gz-segmented>
          </div>

          <div class="ex-plan-ledger" role="region" aria-label="Plan comparison">
            <div class="ex-plan-ledger-head" aria-hidden="true">
              <span>Plan</span>
              <span>Rate</span>
              <span>Included</span>
              <span></span>
            </div>
            ${plans.map(
              (plan) => html`
                <div class="ex-plan-row">
                  <div class="ex-plan-identity">
                    <h5 class="ex-plan-name">${plan.name}</h5>
                    <p class="ex-feature-copy">${plan.copy}</p>
                  </div>
                  <div class="ex-plan-rate">
                    <span class="ex-plan-amount">${plan.price}</span>
                    <span class="ex-plan-unit">${plan.unit}</span>
                  </div>
                  <ul class="ex-plan-specs">
                    ${plan.points.map((point) => html`<li>${point}</li>`)}
                  </ul>
                  <div class="ex-plan-action">
                    <gz-button
                      variant=${plan.ctaVariant}
                      size="sm"
                      @click=${() =>
                        toast.show({
                          title: plan.id === "starter" ? "Start free" : `${plan.name} plan`,
                          description:
                            plan.id === "enterprise"
                              ? "Sample preview: selected Enterprise sales contact."
                              : plan.id === "starter"
                                ? "Sample preview: selected the Starter plan (1,000 monthly build minutes)."
                                : `Sample preview: selected the ${plan.name} plan (${landingState.billing} billing).`,
                          variant: plan.id === "enterprise" ? "neutral" : "success",
                        })}
                    >
                      ${plan.cta}
                    </gz-button>
                  </div>
                </div>
              `,
            )}
          </div>
        </section>

        <section
          id=${`ex-land-faq-${scope}`}
          class="ex-land-container ex-land-section"
          aria-label="Frequently asked questions"
        >
          <div class="ex-land-section-head">
            <span class="gz-eyebrow">03 / Questions</span>
            <h4 class="ex-land-heading">Frequently asked questions</h4>
          </div>
          <gz-accordion>
            <gz-accordion-item value="nix-cache" heading="How does offline Nix caching work?" open>
              Every build output is signed and mirrored to a private binary cache tied to your
              workspace. Subsequent builds reuse verified store paths without fetching external
              registries.
            </gz-accordion-item>
            <gz-accordion-item value="self-hosted" heading="Can we run self-hosted build runners?">
              Yes. Enterprise workspaces connect private Linux or Apple Silicon runners over mutual
              TLS so source code and build artifacts stay inside your VPC.
            </gz-accordion-item>
            <gz-accordion-item value="regions" heading="Which deployment regions are available?">
              Standard workspaces deploy to Tokyo (ap-northeast-1), Virginia (us-east-1), and
              Frankfurt (eu-central-1) with automatic health-checked failover.
            </gz-accordion-item>
            <gz-accordion-item value="audit" heading="How are audit logs exported?">
              Audit events stream as structured JSON over webhooks or hourly object-storage exports
              compatible with S3 and GCS buckets.
            </gz-accordion-item>
          </gz-accordion>
        </section>

        <section class="ex-land-container ex-land-colophon" aria-label="Get started">
          <div class="ex-cta-band">
            <div class="ex-cta-copy">
              <span class="gz-eyebrow">04 / Start</span>
              <h4 class="ex-land-heading">Ready to connect a repository?</h4>
              <p class="ex-feature-copy">
                Start on the free tier with 1,000 monthly build minutes or talk through
                self-hosted runners with our team.
              </p>
            </div>
            <div class="ex-land-hero-actions">
              <gz-button
                variant="primary"
                @click=${() =>
                  toast.show({
                    title: "Start free",
                    description:
                      "Sample preview: selected the Starter plan (1,000 monthly build minutes).",
                    variant: "success",
                  })}
              >
                Start free
              </gz-button>
              <gz-button
                variant="soft"
                @click=${() =>
                  toast.show({
                    title: "Book demo",
                    description: "Sample preview: opens a demo request form in a live app.",
                    variant: "neutral",
                  })}
              >
                Book demo
              </gz-button>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;
}
