import { type CSSResult, css } from "lit";

export type FormTextControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

let controlIdCounter = 0;

export function nextControlId(prefix: string): string {
  controlIdCounter += 1;
  return `${prefix}-${controlIdCounter}`;
}

export function supportsElementInternals(): boolean {
  return (
    typeof HTMLElement !== "undefined" &&
    typeof HTMLElement.prototype.attachInternals === "function"
  );
}

export function attachFormInternals(el: HTMLElement): ElementInternals | null {
  if (typeof el.attachInternals !== "function") {
    return null;
  }
  try {
    return el.attachInternals();
  } catch {
    return null;
  }
}

export interface EvaluatedValidity {
  valid: boolean;
  flags: ValidityStateFlags;
  message: string;
}

export function evaluateValidity(
  control: FormTextControl | null,
  customError?: string,
): EvaluatedValidity {
  if (control?.disabled || (control && "readOnly" in control && control.readOnly)) {
    return {
      valid: true,
      flags: {},
      message: "",
    };
  }

  if (customError) {
    return {
      valid: false,
      flags: { customError: true },
      message: customError,
    };
  }

  if (!control) {
    return {
      valid: true,
      flags: {},
      message: "",
    };
  }

  const validity = control.validity;
  const valueMissing =
    Boolean(validity?.valueMissing) || (control.required && control.value.length === 0);
  const minLength = "minLength" in control ? control.minLength : -1;
  const maxLength = "maxLength" in control ? control.maxLength : -1;
  const tooShort =
    Boolean(validity?.tooShort) ||
    (minLength > 0 && control.value.length > 0 && control.value.length < minLength);
  const tooLong =
    Boolean(validity?.tooLong) || (maxLength >= 0 && control.value.length > maxLength);

  const flags: ValidityStateFlags = {
    badInput: Boolean(validity?.badInput),
    customError: Boolean(validity?.customError),
    patternMismatch: Boolean(validity?.patternMismatch),
    rangeOverflow: Boolean(validity?.rangeOverflow),
    rangeUnderflow: Boolean(validity?.rangeUnderflow),
    stepMismatch: Boolean(validity?.stepMismatch),
    tooLong,
    tooShort,
    typeMismatch: Boolean(validity?.typeMismatch),
    valueMissing,
  };

  const hasError = Object.values(flags).some(Boolean);
  if (!hasError) {
    return {
      valid: true,
      flags: {},
      message: "",
    };
  }

  let message = control.validationMessage;
  if (!message) {
    if (valueMissing) {
      message = "Please fill out this field.";
    } else if (tooShort) {
      message = `Please lengthen this text to ${minLength} characters or more.`;
    } else if (tooLong) {
      message = `Please shorten this text to ${maxLength} characters or fewer.`;
    } else {
      message = "Please enter a valid value.";
    }
  }

  return {
    valid: false,
    flags,
    message,
  };
}

export function syncValidity(
  internals: ElementInternals | null,
  control: FormTextControl | null,
  customError?: string,
): void {
  if (!internals) {
    return;
  }

  const result = evaluateValidity(control, customError);
  if (result.valid) {
    internals.setValidity({});
    return;
  }

  internals.setValidity(result.flags, result.message, control ?? undefined);
}

export function describedByIds(
  errorId: string,
  hintId: string,
  hasError: boolean,
  hasHint: boolean,
): string | undefined {
  const ids: string[] = [];
  if (hasError) {
    ids.push(errorId);
  }
  if (hasHint) {
    ids.push(hintId);
  }
  return ids.length > 0 ? ids.join(" ") : undefined;
}

export const formFieldStyles: CSSResult = css`
  :host {
    display: block;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: var(--gz-space-1_5);
  }

  .label {
    display: inline-flex;
    align-items: center;
    gap: var(--gz-space-1);
    font-family: var(--gz-font-sans);
    font-size: var(--gz-text-sm);
    font-weight: 500;
    line-height: 1.3;
    color: var(--gz-fg-primary);
  }

  .required-mark {
    color: var(--gz-danger-fg);
  }

  .hint {
    font-family: var(--gz-font-sans);
    font-size: var(--gz-text-xs);
    line-height: 1.4;
    color: var(--gz-fg-muted);
  }

  .error {
    font-family: var(--gz-font-sans);
    font-size: var(--gz-text-xs);
    line-height: 1.4;
    color: var(--gz-danger-fg);
  }

  @media (prefers-reduced-motion: no-preference) {
    .error {
      animation: gz-field-error-in var(--gz-duration-fast) var(--gz-ease-out);
    }
  }

  @keyframes gz-field-error-in {
    from {
      opacity: 0;
      transform: translateY(-2px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
`;
