import { storageAdapter } from './storageAdapter.js';

const listeners = new Set();
let state = {
  activeTab: 'dashboard',
  search: '',
  statusFilter: 'ALL', // ALL | Valid | Overlap | Meleset
  onlyOpen: false,
  weighSearch: '',
  weighStatusFilter: 'ALL',
  exportFilter: 'ALL', // ALL | Valid
  modalAthleteId: null, // null | 'new' | athleteId
  auditAthleteId: null, // null | athleteId
  db: storageAdapter.load(),
};

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function updateDb(mutator) {
  const nextDb = structuredClone(state.db);
  mutator(nextDb);
  storageAdapter.save(nextDb);
  state = { ...state, db: nextDb };
  listeners.forEach((fn) => fn(state));
}

export function resetDb() {
  const fresh = storageAdapter.reset();
  state = {
    ...state,
    db: fresh,
    modalAthleteId: null,
    auditAthleteId: null,
  };
  listeners.forEach((fn) => fn(state));
}