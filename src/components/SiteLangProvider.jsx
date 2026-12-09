'use client';

import { useSyncExternalStore } from 'react';

const STORAGE_KEY = 'reemock_lang';
const CHANGE_EVENT = 'reemock-lang-change';

function subscribe(callback) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot() {
  if (typeof window === 'undefined') return 'en';
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

function getServerSnapshot() {
  return 'en';
}

export function setSiteLang(nextLang) {
  if (typeof window === 'undefined') return;
  const normalized = nextLang === 'hi' ? 'hi' : 'en';
  try {
    window.localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignore storage error
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function useSiteLang() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
