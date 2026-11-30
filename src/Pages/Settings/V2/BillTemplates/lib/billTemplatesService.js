// Bill templates v2 — the ONLY place this screen talks to the server.
// DUMMY: replace with API. There is no backend for draft / publish /
// versions / copies yet, so templates live in memory per property (they
// reset on a full page reload). Every function is async and returns the
// new state the screen should show, so swapping in real endpoints later
// changes this file only.
import { DOC_TYPES, applyDeleteVersion, applyPublish, applyRestore, applySaveDraft, defaultGlobal, makeCopy, newTemplate } from "./billTemplates";

const stores = new Map();
const wait = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

function storeFor(hostelId) {
  if (!stores.has(hostelId)) {
    const global = defaultGlobal();
    global.phone = "9876543210";
    global.email = "admin@smartstay.in";
    stores.set(hostelId, { global, templates: DOC_TYPES.map((type) => newTemplate(type)) });
  }
  return stores.get(hostelId);
}

const snapshot = (store) => ({ global: { ...store.global }, templates: [...store.templates] });

function replace(store, template) {
  store.templates = store.templates.map((item) => (item.id === template.id ? template : item));
  return template;
}

const find = (store, id) => {
  const template = store.templates.find((item) => item.id === id);
  if (!template) throw new Error("This template no longer exists.");
  return template;
};

export async function loadBillTemplates(hostelId) {
  await wait(300);
  return snapshot(storeFor(hostelId));
}

export async function saveGlobalBranding(hostelId, global) {
  await wait();
  const store = storeFor(hostelId);
  store.global = JSON.parse(JSON.stringify(global));
  return snapshot(store);
}

export async function saveTemplateDraft(hostelId, id, content) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applySaveDraft(find(store, id), content));
}

export async function publishTemplate(hostelId, id, content) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyPublish(find(store, id), content));
}

export async function restoreTemplateVersion(hostelId, id, version) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyRestore(find(store, id), version));
}

export async function deleteTemplateVersion(hostelId, id, version) {
  await wait();
  const store = storeFor(hostelId);
  return replace(store, applyDeleteVersion(find(store, id), version));
}

/** A new draft copy of a template (or of one of its saved versions). */
export async function duplicateTemplate(hostelId, id, content) {
  await wait();
  const store = storeFor(hostelId);
  const copy = makeCopy(find(store, id), content, store.templates);
  store.templates = [...store.templates, copy];
  return copy;
}
