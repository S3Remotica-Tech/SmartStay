/* eslint-env vitest */
/* eslint-disable react/prop-types */
import React from "react";
import { Outlet } from "react-router-dom";

// Records the last props every stubbed page/modal received so tests can call the callbacks
// the Sidebar hands down.
export const captured = {};

export const stub = (name) => ({
  default: (props) => {
    captured[name] = props;
    return <div data-testid={`page-${name}`} />;
  },
});

export const stubOutlet = (name) => ({
  default: (props) => {
    captured[name] = props;
    return (
      <div data-testid={`page-${name}`}>
        <Outlet />
      </div>
    );
  },
});

export const resetCaptured = () => {
  Object.keys(captured).forEach((k) => delete captured[k]);
};
