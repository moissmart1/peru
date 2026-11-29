/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// The trip's backend address. Empty until this trip has its own Sheet and
// script: the app then says plainly that it is not connected yet.
export const API_URL = "https://script.google.com/macros/s/AKfycbx6cdpG-L64rt8T05BlJqrf2txlcX8N6WvuI3Plfs0wkgg6XnBPvbKGP0vw2GIOANII/exec";
// The app's name wherever a person reads it: PERU, a working name until Mo
// names it. Inside the code the app is "peru" (keys, caches, the folder).
export const APP_NAME = "PERU";
export const APP_VERSION = "2";
// Every key this app keeps in localStorage or sessionStorage starts with
// this. Another trip's app can be served from the same origin and so shares
// the same storage: a different prefix keeps their keys, caches and unsent
// lines apart.
export const STORAGE_PREFIX = "peru.";
// What sw.js says to the page when a new version has taken over; sw.js
// builds the same string from its own cache prefix ("peru-").
export const NEW_VERSION_MESSAGE = "peru-new-version";
// The offline worker's cache names start with this (sw.js PREFIX); Forget this
// phone removes only these, never the Japan or Chicago app's on the same origin.
export const CACHE_PREFIX = "peru-";
