export function hasMeaningfulNodes(nodes: Iterable<Node>): boolean {
  for (const node of nodes) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      return true;
    }
    if (node.nodeType === Node.TEXT_NODE && (node.textContent?.trim().length ?? 0) > 0) {
      return true;
    }
  }
  return false;
}

export function hasAssignedContent(slot: HTMLSlotElement | undefined): boolean {
  if (!slot) {
    return false;
  }
  return hasMeaningfulNodes(slot.assignedNodes({ flatten: true }));
}
