define(['views/record/list-tree-item'], ListTreeItemView => {
    /**
     * Account tree node with useful company context.
     */
    return class AccountListTreeItemView extends ListTreeItemView {

        listViewName = 'company-structure:views/account/record/list-tree'

        templateContent = `
            <table class="table account-company-tree-row" style="table-layout:fixed;margin-bottom:0;">
                <tbody>
                    <tr class="list-row{{#if isCurrent}} info{{/if}}" data-id="{{model.id}}">
                        {{#each fieldDataList}}
                            <td class="cell{{#if isFirst}} account-company-tree-name{{/if}}"
                            data-name="{{name}}"
                            style="{{widthStyle}}{{#if isFirst}}padding-left:{{../indent}};{{/if}}">
                        {{#if isFirst}}
                            <a role="button" tabindex="0"
                               class="action{{#unless ../showFold}} hidden{{/unless}} small"
                               data-action="fold" data-id="{{../model.id}}"><span class="fas fa-chevron-down"></span></a>
                            <a role="button" tabindex="0"
                               class="action{{#unless ../showUnfold}} hidden{{/unless}} small"
                               data-action="unfold" data-id="{{../model.id}}"><span class="fas fa-chevron-right"></span></a>
                            <span data-name="white-space" data-id="{{../model.id}}"
                                  class="empty-icon{{#unless ../isEnd}} hidden{{/unless}}">&nbsp;</span>
                        {{/if}}
                            <span class="field" data-name="{{name}}">{{{var key ../this}}}</span>
                        </td>
                        {{/each}}
                    </tr>
                </tbody>
            </table>
            <div class="children{{#unless isUnfolded}} hidden{{/unless}}" style="width:100%;">{{{children}}}</div>
        `

        setup() {
            this.columnList = [];

            this.addHandler('click', 'a.link', (event, target) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
                    return;
                }

                const id = target.dataset.id || this.model.id;

                event.preventDefault();
                event.stopPropagation();
                event.stopImmediatePropagation();

                this.getRouter().navigate(`#Account/view/${id}`, {trigger: false});
                this.getRouter().dispatch('Account', 'view', {id: id});
            });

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

                    this.createFieldViews();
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

        createFieldViews() {
            this.fieldDataList = this.columnList.map((item, i) => {
                const name = item.name;
                const key = `${name}Field`;
                let viewName = item.view || this.model.getFieldParam(name, 'view');

                if (!viewName) {
                    viewName = this.getFieldManager().getViewName(this.model.getFieldType(name) || 'base');
                }

                this.createView(key, viewName, {
                    model: this.model,
                    name: name,
                    mode: item.link ? 'listLink' : 'list',
                    readOnly: true,
                    selector: `.field[data-name="${name}"]`,
                });

                return {
                    name,
                    key,
                    isFirst: i === 0,
                    widthStyle: `width:${item.calculatedWidth}%;`,
                };
            });
        }

        data() {
            const currentId = this.rootView && this.rootView.collection ?
                this.rootView.collection.currentId : null;

            return {
                ...super.data(),
                fieldDataList: this.fieldDataList || [],
                indent: `calc(var(--table-cell-padding) + ${this.level * 22}px)`,
                isCurrent: Boolean(currentId && this.model.id === currentId),
            };
        }

        /**
         * The core tree calls Account/action/lastChildrenIdList after unfolding.
         * Account is not a native RecordTree scope and does not provide that endpoint.
         * Leaf information is already supplied by the custom accountTree endpoint.
         */
        checkLastChildren() {}
    };
});
