export function addSpellModel(parent, models, name) {
  const model = models?.get(name)?.clone();
  if (!model) return null;
  model.traverse(node => {
    if (node.isMesh) node.userData.sharedSpellGeometry = true;
  });
  parent.add(model);
  return model;
}
