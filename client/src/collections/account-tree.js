define(['collections/tree'], TreeCollection => {
    /**
     * Tree-aware collection used only by the Account tree action.
     * It remains compatible with normal Account list responses.
     */
    return class AccountTreeCollection extends TreeCollection {};
});
