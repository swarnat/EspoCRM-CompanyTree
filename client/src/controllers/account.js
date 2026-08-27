define(['controllers/record'], RecordController => {
    /**
     * Adds an Account tree action without replacing normal Account behavior.
     */
    return class AccountController extends RecordController {

        beforeListTree() {
            this.handleCheckAccess('read');
        }

        async actionListTree(options = {}) {
            const collection = await this.getCollection();

            collection.url = 'Account/action/accountTree';

            const isReturn = options.isReturn || this.getRouter().backProcessed;

            this.main('company-structure:views/account/list-tree', {
                scope: this.name,
                collection: collection,
            }, undefined, {
                key: 'listTree',
                useStored: isReturn,
            });
        }
    };
});
