"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * False while the server renders and while the page hydrates, true after.
 * Anything that depends on the browser's timezone waits for it, so the
 * server's UTC render and the browser's local render never disagree.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

type Props = { iso: string; dateOnly?: boolean };

/** A date in the reader's own timezone. The server renders it in UTC first. */
export default function LocalTime({ iso, dateOnly = false }: Props) {
  const hydrated = useHydrated();
  const date = new Date(iso);
  const options: Intl.DateTimeFormatOptions = dateOnly
    ? { day: "numeric", month: "short", year: "numeric" }
    : { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" };
  const text = hydrated
    ? date.toLocaleString(undefined, options)
    : `${date.toLocaleString("en-GB", { ...options, timeZone: "UTC" })}${dateOnly ? "" : " UTC"}`;
  return <time dateTime={iso}>{text}</time>;
}
