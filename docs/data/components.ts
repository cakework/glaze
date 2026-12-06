import {
  CORE_COMPONENTS,
  type ComponentAnatomyItem,
  type ComponentAttributeDoc,
  type ComponentCategory,
  type ComponentDoc,
  type ComponentEventDoc,
  type ComponentKeyboardRow,
  type ComponentPracticePair,
  type ComponentSlotDoc,
} from "./components-core.js";
import { EXTRA_COMPONENTS } from "./components-extra.js";
import { UI_COMPONENTS } from "./components-ui.js";

export type {
  ComponentAnatomyItem,
  ComponentAttributeDoc,
  ComponentCategory,
  ComponentDoc,
  ComponentEventDoc,
  ComponentKeyboardRow,
  ComponentPracticePair,
  ComponentSlotDoc,
};

export const COMPONENTS: readonly ComponentDoc[] = [
  ...CORE_COMPONENTS,
  ...UI_COMPONENTS,
  ...EXTRA_COMPONENTS,
].sort((a, b) => a.name.localeCompare(b.name));

export const COMPONENTS_BY_SLUG: ReadonlyMap<string, ComponentDoc> = new Map(
  COMPONENTS.map((component) => [component.slug, component]),
);

export function getComponentDoc(slug: string): ComponentDoc | undefined {
  return COMPONENTS_BY_SLUG.get(slug);
}
