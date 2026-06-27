/**
 * Pure helper that computes the cloned `addon_groups_*` map and
 * `addon_group_order_*` array for a duplicated product.
 *
 * - `oldGroups`: map of oldAddonId -> groupName (from localStorage of source product)
 * - `oldOrder`: persisted group order for source product (defaults to ["Complementos"])
 * - `idMap`: mapping oldAddonId -> newAddonId produced when duplicating addons
 */
export interface CloneResult {
  newGroups: Record<string, string>;
  finalOrder: string[];
}

export function cloneAddonGroups(
  oldGroups: Record<string, string>,
  oldOrder: string[],
  idMap: Record<string, string>
): CloneResult {
  const order = oldOrder.length > 0 ? oldOrder : ["Complementos"];

  const newGroups: Record<string, string> = {};
  for (const [oldAddonId, groupName] of Object.entries(oldGroups)) {
    const newId = idMap[oldAddonId];
    if (newId) newGroups[newId] = groupName;
  }

  const all = new Set<string>(order);
  Object.values(oldGroups).forEach((g) => all.add(g));
  const finalOrder = [
    ...order,
    ...Array.from(all).filter((g) => !order.includes(g)),
  ];

  return { newGroups, finalOrder };
}