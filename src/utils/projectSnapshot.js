export function getProjectSnapshot(state) {
    const ids = new Set(state.objects.map(object => object.assetId).filter(Boolean));
    return { documentId: state.document.id, pages: state.pages, objects: state.objects,
        assets: [...ids].map(id => state.assets[id]), activePageId: state.activePageId };
}
