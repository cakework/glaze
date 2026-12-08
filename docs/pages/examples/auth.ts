import { html, nothing, type TemplateResult } from "lit";
import { icons } from "../../../src/icons/icons.js";
import {
  type CheckboxChangeDetail,
  type InputEventDetail,
  type RadioGroupChangeDetail,
  type SegmentedChangeDetail,
  toast,
} from "../../../src/index.js";
import type { PreviewScope } from "../examples.js";

type AuthMode = "register" | "signin";

const authState = {
  mode: "register" as AuthMode,
  fullName: "",
  email: "",
  password: "",
  workspaceType: "team",
  acceptedTerms: false,
  registerSubmitted: false,
  signInEmail: "mina@example.com",
  signInPassword: "",
  rememberMe: true,
  signInSubmitted: false,
};

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function renderAuthExample(_scope: PreviewScope, refresh: () => void): TemplateResult {
  const emailValid = isValidEmail(authState.email);
  const passwordValid = authState.password.length >= 8;
  const stepOneReady = authState.fullName.trim().length > 0 && emailValid && passwordValid;

  const fullNameError =
    authState.registerSubmitted && authState.fullName.trim().length === 0
      ? "Enter your full name."
      : "";
  const emailError =
    authState.registerSubmitted && !emailValid ? "Enter a valid work email address." : "";
  const passwordError =
    authState.registerSubmitted && !passwordValid
      ? "Use at least 8 characters for your password."
      : "";
  const termsError =
    authState.registerSubmitted && !authState.acceptedTerms
      ? "Accept the terms of service to continue."
      : "";

  const signInEmailValid = isValidEmail(authState.signInEmail);
  const signInEmailError =
    authState.signInSubmitted && !signInEmailValid ? "Enter a valid email address." : "";
  const signInPasswordError =
    authState.signInSubmitted && authState.signInPassword.length === 0
      ? "Enter your account password."
      : "";

  return html`
    <div class="ex-auth-canvas">
      <div class="ex-auth-shell">
        <section class="ex-auth-context" aria-label="Platform overview">
          <div class="ex-land-brand">
            <span class="ex-brand-mark" aria-hidden="true"></span>
            <span class="ex-brand-name">Cakework Cloud</span>
          </div>

          <h3 class="ex-auth-headline">Set up a workspace for your team.</h3>

          <p class="ex-feature-copy">
            Create an account to connect repositories, manage deployment environments, and issue
            scoped API credentials.
          </p>

          <ul class="ex-check-list">
            <li>
              <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
              <span>Private Nix binary cache included with every workspace</span>
            </li>
            <li>
              <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
              <span>Separate preview, staging, and production environments</span>
            </li>
            <li>
              <span class="ex-check-icon" aria-hidden="true">${icons.check}</span>
              <span>Audit log retention and scoped API tokens</span>
            </li>
          </ul>

          <gz-divider></gz-divider>

          <dl class="ex-auth-facts">
            <div class="ex-auth-fact">
              <dt>Regions</dt>
              <dd class="ex-mono-muted">ap-northeast-1, us-east-1, eu-central-1</dd>
            </div>
            <div class="ex-auth-fact">
              <dt>Authentication</dt>
              <dd class="ex-mono-muted">Passkey, GitHub, Google SSO, SAML 2.0</dd>
            </div>
          </dl>
        </section>

        <gz-card variant="elevated" class="ex-auth-card">
          <div class="ex-auth-card-body">
            <div class="ex-auth-mode-row">
              <gz-segmented
                size="sm"
                label="Authentication mode"
                .value=${authState.mode}
                @gz-change=${(event: CustomEvent<SegmentedChangeDetail>) => {
                  authState.mode = event.detail.value as AuthMode;
                  refresh();
                }}
              >
                <gz-segmented-item value="register">Create account</gz-segmented-item>
                <gz-segmented-item value="signin">Sign in</gz-segmented-item>
              </gz-segmented>
            </div>

            ${
              authState.mode === "register"
                ? html`
                    <div class="ex-auth-header">
                      <h4 class="ex-auth-card-title">Create your workspace</h4>
                      <gz-progress
                        size="sm"
                        .value=${stepOneReady ? 100 : 50}
                        variant=${stepOneReady && authState.acceptedTerms ? "success" : "default"}
                        label=${
                          stepOneReady
                            ? "Step 2 of 2 · Workspace setup"
                            : "Step 1 of 2 · Account details"
                        }
                        show-value
                      ></gz-progress>
                    </div>

                    <div class="ex-social-grid">
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "GitHub OAuth",
                            description: "Sample preview: continue with your GitHub account.",
                            variant: "neutral",
                          })}
                      >
                        Continue with GitHub
                      </gz-button>
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "Google Workspace",
                            description: "Sample preview: continue with Google Workspace SSO.",
                            variant: "neutral",
                          })}
                      >
                        Continue with Google
                      </gz-button>
                    </div>

                    <gz-divider>Or continue with email</gz-divider>

                    <form
                      class="ex-form-stack"
                      novalidate
                      @submit=${(event: SubmitEvent) => {
                        event.preventDefault();
                        authState.registerSubmitted = true;
                        if (
                          authState.fullName.trim().length > 0 &&
                          emailValid &&
                          passwordValid &&
                          authState.acceptedTerms
                        ) {
                          toast.show({
                            title: "Account created",
                            description: `Sample preview: ${
                              authState.workspaceType === "team"
                                ? "Team workspace"
                                : "Personal sandbox"
                            } is ready for ${authState.fullName.trim()}.`,
                            variant: "success",
                          });
                        } else {
                          toast.show({
                            title: "Review highlighted fields",
                            description: "Complete all required registration fields to continue.",
                            variant: "danger",
                          });
                        }
                        refresh();
                      }}
                    >
                      <gz-input
                        label="Full name"
                        name="fullName"
                        autocomplete="name"
                        placeholder="Aoi Takahashi"
                        required
                        .value=${authState.fullName}
                        .error=${fullNameError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.fullName = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-input
                        type="email"
                        label="Work email"
                        name="email"
                        autocomplete="email"
                        placeholder="aoi@example.com"
                        required
                        .value=${authState.email}
                        .error=${emailError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.email = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-input
                        type="password"
                        label="Password"
                        name="password"
                        autocomplete="new-password"
                        placeholder="At least 8 characters"
                        hint="Use a passphrase or password manager."
                        password-toggle
                        required
                        .value=${authState.password}
                        .error=${passwordError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.password = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-radio-group
                        label="Workspace type"
                        name="workspaceType"
                        .value=${authState.workspaceType}
                        @gz-change=${(event: CustomEvent<RadioGroupChangeDetail>) => {
                          authState.workspaceType = event.detail.value;
                          refresh();
                        }}
                      >
                        <gz-radio value="team">
                          Team workspace
                          <span slot="description">
                            Shared environments, RBAC policies, and audit logs.
                          </span>
                        </gz-radio>
                        <gz-radio value="personal">
                          Personal sandbox
                          <span slot="description">
                            Single-user workspace for solo experiments and prototypes.
                          </span>
                        </gz-radio>
                      </gz-radio-group>

                      <gz-divider></gz-divider>

                      <div class="ex-checkbox-block">
                        <gz-checkbox
                          name="terms"
                          required
                          .checked=${authState.acceptedTerms}
                          @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                            authState.acceptedTerms = event.detail.checked;
                            refresh();
                          }}
                        >
                          I accept the Terms of Service and Privacy Policy
                        </gz-checkbox>
                        ${
                          termsError
                            ? html`<span class="ex-inline-error" role="alert">${termsError}</span>`
                            : nothing
                        }
                      </div>

                      <gz-button type="submit" variant="primary">Create account</gz-button>
                    </form>
                  `
                : html`
                    <div class="ex-auth-header">
                      <h4 class="ex-auth-card-title">Sign in to Cakework Cloud</h4>
                      <p class="ex-page-subtitle">
                        Use single sign-on or your workspace email credentials.
                      </p>
                    </div>

                    <div class="ex-social-grid">
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "GitHub OAuth",
                            description: "Sample preview: sign in with your GitHub account.",
                            variant: "success",
                          })}
                      >
                        Continue with GitHub
                      </gz-button>
                      <gz-button
                        variant="secondary"
                        size="sm"
                        @click=${() =>
                          toast.show({
                            title: "Google Workspace",
                            description: "Sample preview: sign in with Google Workspace SSO.",
                            variant: "success",
                          })}
                      >
                        Continue with Google
                      </gz-button>
                    </div>

                    <gz-divider>Or sign in with email</gz-divider>

                    <form
                      class="ex-form-stack"
                      novalidate
                      @submit=${(event: SubmitEvent) => {
                        event.preventDefault();
                        authState.signInSubmitted = true;
                        if (signInEmailValid && authState.signInPassword.length > 0) {
                          toast.show({
                            title: "Signed in",
                            description: `Sample preview: signed in as ${authState.signInEmail.trim()}.`,
                            variant: "success",
                          });
                        } else {
                          toast.show({
                            title: "Sign in failed",
                            description: "Enter both your work email and password.",
                            variant: "danger",
                          });
                        }
                        refresh();
                      }}
                    >
                      <gz-input
                        type="email"
                        label="Work email"
                        name="signInEmail"
                        autocomplete="username"
                        placeholder="mina@example.com"
                        required
                        .value=${authState.signInEmail}
                        .error=${signInEmailError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.signInEmail = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-input
                        type="password"
                        label="Password"
                        name="signInPassword"
                        autocomplete="current-password"
                        placeholder="Enter password"
                        password-toggle
                        required
                        .value=${authState.signInPassword}
                        .error=${signInPasswordError}
                        @gz-input=${(event: CustomEvent<InputEventDetail>) => {
                          authState.signInPassword = event.detail.value;
                          refresh();
                        }}
                      ></gz-input>

                      <gz-checkbox
                        name="rememberMe"
                        .checked=${authState.rememberMe}
                        @gz-change=${(event: CustomEvent<CheckboxChangeDetail>) => {
                          authState.rememberMe = event.detail.checked;
                          refresh();
                        }}
                      >
                        Keep this browser signed in for 30 days
                      </gz-checkbox>

                      <gz-button type="submit" variant="primary">Sign in</gz-button>
                    </form>
                  `
            }
          </div>
        </gz-card>
      </div>
    </div>
  `;
}
