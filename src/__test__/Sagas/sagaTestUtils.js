import { applyMiddleware, createStore } from "redux";
import createSagaMiddleware from "redux-saga";

// Runs a root saga against a tiny store and records every action it sees.
// dispatched() = the actions the saga itself put (the trigger action excluded).
export function createSagaHarness(rootSaga) {
  const seen = [];
  const recorder = () => (next) => (action) => {
    seen.push(action);
    return next(action);
  };
  const sagaMiddleware = createSagaMiddleware();
  const store = createStore((state = {}) => state, applyMiddleware(sagaMiddleware, recorder));
  const task = sagaMiddleware.run(rootSaga);

  return {
    // Dispatch a trigger action and wait for the saga to settle.
    async run(action) {
      const start = seen.length;
      store.dispatch(action);
      await new Promise((resolve) => setTimeout(resolve, 0));
      return seen.slice(start + 1);
    },
    stop: () => task.cancel(),
  };
}

export const apiError = (status, data, extra = {}) => ({
  status,
  response: { status, data },
  ...extra,
});
