define(['views/record/panels/bottom'], BottomPanelView => {
    /**
     * Focused company hierarchy embedded in an Account detail page.
     */
    return class CompanyStructurePanelView extends BottomPanelView {

        templateContent = `
            <div class="company-structure-tree list-container">
                <span class="text-muted fas fa-spinner fa-spin"></span>
            </div>
        `

        afterRender() {
            this.getCollectionFactory().create('Account', collection => {
                this.collection = collection;
                collection.url = 'Account/action/accountTree';
                collection.currentId = this.model.id;

                collection.fetch()
                    .then(() => this.createView('tree', 'company-structure:views/account/record/list-tree', {
                        selector: '.company-structure-tree',
                        collection: collection,
                        readOnly: true,
                        createDisabled: true,
                        isExpanded: true,
                    }))
                    .then(view => view.render());
            });
        }
    };
});
