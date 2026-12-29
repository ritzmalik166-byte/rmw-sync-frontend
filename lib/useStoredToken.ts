"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** The sign-in token, or null on the server. */
export const useStoredToken = () => useSyncExternalStore(subscribe, () => localStorage.getItem("token"), () => null);
