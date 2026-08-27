define(['views/list-tree'], ListTreeView => {
    /**
     * Read-only hierarchy page. Parent assignments are edited on Account records.
     */
    return class AccountListTreeView extends ListTreeView {

        createButton = false

        prepareRecordViewOptions(options) {
            super.prepareRecordViewOptions(options);

            options.readOnly = true;
            options.createDisabled = true;
        }
    };
});
