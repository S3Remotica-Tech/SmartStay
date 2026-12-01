/* eslint-env vitest */
import React from "react";
import { render } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";

// Renders a component with a minimal Redux store and router, no sagas.
// `preloadedState` is the whole state tree the component reads via useSelector;
// every dispatched action is recorded on `store.dispatched`.
export function renderWithStore(ui, { preloadedState = {}, route = "/" } = {}) {
  const dispatched = [];
  const store = createStore((state, action) => {
    if (action?.type && !String(action.type).startsWith("@@redux")) {
      dispatched.push(action);
    }
    return state;
  }, preloadedState);
  store.dispatched = dispatched;

  const result = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </Provider>,
  );
  return { store, ...result };
}

// State slices read by useHasPermission(moduleName).
export const permissionState = (
  moduleName,
  flags = { canRead: true, canWrite: true, canUpdate: true, canDelete: true },
  subscriptionActive = true,
) => ({
  AssetList: {
    getPermissionRoleList: {
      rolesPermissionDetails: [{ moduleName, ...flags }],
    },
  },
  UsersList: { hotelDetailsinPg: { isSubscriptionActive: subscriptionActive } },
});
