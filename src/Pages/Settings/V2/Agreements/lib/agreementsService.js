// Agreements & policies v2 — the ONLY place this screen talks to the server.
// DUMMY: replace with API. There is no backend for agreement templates yet,
// so they live in memory per property (they reset on a full page reload).
// Every function is async and returns what the screen should show, so real
// endpoints later change this file only.
import {
  applyActivate,
  applyDeleteVersion,
  applyEnabled,
  applyRestore,
  applySaveDraft,
  emptyContent,
  makeCopy,
  newTemplate,
} from "./agreements";
import { DEFAULT_AGREEMENTS } from "./defaultAgreements";

const stores = new Map();
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

function seed() {
  const templates = [];
  DEFAULT_AGREEMENTS.forEach((item, index) => {
    const day = new Date(Date.UTC(2026, 2, 15 - index * 9)).toISOString();
    const { title, description, appliesTo, signatures, body } = item;
    const content = { ...emptyContent(), title, description, appliesTo, signatures, body };
    let template = newTemplate(content, templates, day);
    for (let n = 0; n < item.activate; n += 1) template = applyActivate(template, content, day);
    if (item.disabled) template = applyEnabled(template, false, day);
    templates.push(template);
  });
  return templates;
}

function storeFor(hostelId) {
  if (!stores.has(hostelId)) stores.set(hostelId, { templates: seed() });
  return stores.get(hostelId);
}

const find = (store, id) => {
  const template = store.templates.find((item) => item.id === id);
  if (!template) throw new Error("This template no longer exists.");
  return template;
};

function replace(store, template) {
  store.templates = store.templates.map((item) => (item.id === template.id ? template : item));
  return template;
}

export async function loadAgreements(hostelId) {
  await wait(300);
  return [...storeFor(hostelId).templates];
}

/** A brand-new template; `activate` makes it live as v1 straight away. */
export async function createAgreement(hostelId, content, { activate = false } = {}) {
  await wait();
  const store = storeFor(hostelId);
  let template = newTemplate(content, store.templates);
  if (activate) template = applyActivate(template, content);
  store.templates = [template, ...store.templates];
  return template;
}

export async function saveAgreementDraft(hostelId, id, content) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applySaveDraft(find(store, id), content));
}

export async function activateAgreement(hostelId, id, content) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyActivate(find(store, id), content));
}

export async function setAgreementEnabled(hostelId, id, enabled) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyEnabled(find(store, id), enabled));
}

export async function deleteAgreement(hostelId, id) {
  await wait();
  const store = storeFor(hostelId);
  find(store, id);
  store.templates = store.templates.filter((item) => item.id !== id);
}

/** A new draft copy of a template (or of one of its saved versions). */
export async function duplicateAgreement(hostelId, content) {
  await wait();
  const store = storeFor(hostelId);
  const copy = makeCopy(content, store.templates);
  store.templates = [copy, ...store.templates];
  return copy;
}

export async function restoreAgreementVersion(hostelId, id, version) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyRestore(find(store, id), version));
}

export async function deleteAgreementVersion(hostelId, id, version) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyDeleteVersion(find(store, id), version));
}
