define(['views/record/list-tree'], ListTreeRecordView => {
    /**
     * Uses the core recursive renderer but disables category-specific move actions.
     */
    return class AccountListTreeRecordView extends ListTreeRecordView {

        readOnly = true
        createDisabled = true
        itemViewName = 'company-structure:views/account/record/list-tree-item'
        layoutName = 'listSmall'

        templateContent = `
            {{#if noData}}
                <div class="no-data">{{translate 'No Data'}}</div>
            {{/if}}
            <div class="list list-expanded list-tree account-company-tree{{#if noData}} hidden{{/if}}">
                {{#if showHeader}}
                    <table class="table account-company-tree-header" style="table-layout:fixed;margin-bottom:0;">
                        <thead>
                            <tr>
                                {{#each columnList}}
                                    <th class="field-header-cell" data-name="{{name}}" style="{{widthStyle}}">{{label}}</th>
                                {{/each}}
                            </tr>
                        </thead>
                    </table>
                {{/if}}
                <ul class="list-group list-group-tree list-group-no-border" style="width:100%;padding-left:0;">
                    {{#each rowList}}
                        <li data-id="{{./this}}" class="list-group-item" style="padding-left:0;">{{{var this ../this}}}</li>
                    {{/each}}
                </ul>
            </div>
        `

        setup() {
            this.columnList = [];

            this.wait(new Promise(resolve => {
                this.getHelper().layoutManager.get('Account', 'listSmall', layout => {
                    const forbiddenFieldList = this.getAcl()
                        .getScopeForbiddenFieldList('Account', 'read') || [];

                    this.columnList = (layout || [])
                        .filter(item => item && item.name && !forbiddenFieldList.includes(item.name));

                    if (!this.columnList.length) {
                        this.columnList = [{name: 'name', link: true}];
                    }

                    this.applyColumnWidths();

                    resolve();
                });
            }));

            super.setup();
        }

        applyColumnWidths() {
            const fixedWidth = this.columnList.reduce((sum, item) => sum + (item.width || 0), 0);
            const flexibleList = this.columnList.filter(item => !item.width);
            const flexibleWidth = flexibleList.length ?
                Math.max(0, 100 - fixedWidth) / flexibleList.length : 0;

            this.columnList = this.columnList.map(item => ({
                ...item,
                calculatedWidth: item.width || flexibleWidth,
            }));
        }

        data() {
            const data = super.data();

            // Empty nested collections represent leaf nodes, not an empty panel.
            // The core tree's generic "No Data" message is only useful at root level.
            data.noData = this.level === 0 && data.noData;
            data.showHeader = this.level === 0;
            data.columnList = this.columnList.map(item => ({
                name: item.name,
                label: item.customLabel || this.translate(item.name, 'fields', 'Account'),
                widthStyle: `width:${item.calculatedWidth}%;`,
            }));

            return data;
        }

        buildRows(callback) {
            this.options.companyTreeColumnList = this.columnList;

            super.buildRows(callback);

            this.rowList.forEach(key => {
                const view = this.getView(key);

                if (view) {
                    view.columnList = this.columnList;
                }
            });
        }
    };
});
