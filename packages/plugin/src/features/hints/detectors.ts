// Usage hints: detectors, small state machines that read the event stream and say when a pattern happened.
// A hint has two of them: one that triggers it and one that shows its feature is known (see definitions.ts).

import type { HintEvent } from "./events";

/** Values a hint's text is filled with, e.g. the change it is about or the names of lists */
export type HintParams = Record<string, string>;

/** A pattern that happened, with the values the hint's text needs */
export interface Match {
  params?: HintParams;
}

/** Reads events one by one; returns a match when its pattern is complete, and starts over after a match */
export interface Detector {
  feed(ev: HintEvent): Match | null;
}

type Pred = (ev: HintEvent) => boolean;

/** The first event `match` accepts */
export function once(match: Pred, params?: (ev: HintEvent) => HintParams): Detector {
  return {
    feed: (ev) => (match(ev) ? { params: params?.(ev) } : null),
  };
}

/** A match of any of `detectors`; every detector sees every event */
export function anyOf(...detectors: Detector[]): Detector {
  return {
    feed(ev) {
      let hit: Match | null = null;
      for (const d of detectors) hit = d.feed(ev) ?? hit;
      return hit;
    },
  };
}

/** Every `count`th match of `detector`, however far apart the matches are */
export function times(count: number, detector: Detector): Detector {
  let hits = 0;
  return {
    feed(ev) {
      const hit = detector.feed(ev);
      if (!hit || ++hits < count) return null;
      hits = 0;
      return hit;
    },
  };
}

export interface StreakOptions {
  /** Events that count for the streak */
  match: Pred;
  /** Events of one streak have the same key (e.g. the change and its target) */
  key: (ev: HintEvent) => string;
  /** Events of one streak have different values here (e.g. task ids); an event repeating one is ignored */
  distinct?: (ev: HintEvent) => string;
  /** Events needed for a match */
  count: number;
  /** Longest time between two events of the streak (ms) */
  maxGap: number;
  /** Events that end the streak; checked before `match`. Events neither accepts are ignored */
  breakOn?: Pred;
  /** The values for the hint's text, from the events of the streak */
  params?: (events: HintEvent[]) => HintParams;
}

/**
 * `count` events in a row that `match` accepts, with equal keys and distinct values, each within `maxGap` of the
 * previous one. A matching event with another key, or after a longer pause, starts a new streak; an event `breakOn`
 * accepts ends it. Other events are ignored, so unrelated actions in between don't break a streak.
 */
export function streak(opts: StreakOptions): Detector {
  let hits: HintEvent[] = [];
  return {
    feed(ev) {
      if (opts.breakOn?.(ev)) {
        hits = [];
        return null;
      }
      if (!opts.match(ev)) return null;
      const last = hits[hits.length - 1];
      if (!last || opts.key(last) !== opts.key(ev) || ev.time - last.time > opts.maxGap) {
        hits = [ev];
      } else if (opts.distinct && hits.some((h) => opts.distinct!(h) === opts.distinct!(ev))) {
        return null;
      } else {
        hits.push(ev);
      }
      if (hits.length < opts.count) return null;
      const done = hits;
      hits = [];
      return { params: opts.params?.(done) };
    },
  };
}

export interface SequenceOptions {
  /** Longest time between two steps (ms) */
  within: number;
  /** Events that start the sequence over */
  resetOn?: Pred;
}

/**
 * Events that the predicates in `steps` accept, in this order, each within `within` of the previous step. Events
 * the next step doesn't accept are ignored; a step that comes too late starts the sequence over (counting as its
 * first step if that accepts it).
 */
export function sequence(steps: Pred[], opts: SequenceOptions): Detector {
  let next = 0;
  let last = 0;
  return {
    feed(ev) {
      if (opts.resetOn?.(ev)) {
        next = 0;
        return null;
      }
      if (next > 0 && ev.time - last > opts.within) next = 0;
      if (!steps[next](ev)) return null;
      next++;
      last = ev.time;
      if (next < steps.length) return null;
      next = 0;
      return {};
    },
  };
}

export interface FrequentSetOptions {
  /** Events that count (e.g. choices of entries that aren't pinned) */
  match: Pred;
  /** What was chosen */
  key: (ev: HintEvent) => string;
  /** How many of the latest matching events are looked at */
  window: number;
  /** How old an event in the window may be (ms) */
  maxAge: number;
  /** How often each key of the set occurs in the window, at least */
  minHits: number;
  /** Smallest and largest number of keys in the set */
  minSize: number;
  maxSize: number;
  /** Share of the window the keys of the set make up together, at least (0 to 1) */
  share: number;
  /** Changes between different keys of the set in the window, at least */
  minSwitches: number;
  /** Whether the set is small next to everything that could be chosen, given the set's size and the latest event */
  small?: (size: number, ev: HintEvent) => boolean;
  /** The values for the hint's text, from the keys of the set (most frequent first) */
  params?: (keys: string[]) => HintParams;
}

/**
 * A few keys chosen again and again: over the latest `window` matching events no older than `maxAge`, the smallest
 * set of the most frequent keys (from `minSize` to `maxSize` of them) whose keys each occur at least `minHits` times,
 * that together make up at least `share` of the window, and between which the user switched at least `minSwitches`
 * times. Other keys may come in between, up to `1 - share` of the window. After a match the window starts empty.
 */
export function frequentSet(opts: FrequentSetOptions): Detector {
  let recent: { key: string; time: number }[] = [];
  return {
    feed(ev) {
      if (!opts.match(ev)) return null;
      recent.push({ key: opts.key(ev), time: ev.time });
      recent = recent.filter((r) => ev.time - r.time <= opts.maxAge).slice(-opts.window);
      const counts = new Map<string, number>();
      for (const r of recent) counts.set(r.key, (counts.get(r.key) ?? 0) + 1);
      const frequent = [...counts].filter(([, n]) => n >= opts.minHits).sort((a, b) => b[1] - a[1]);
      for (let size = opts.minSize; size <= Math.min(opts.maxSize, frequent.length); size++) {
        const keys = frequent.slice(0, size).map(([k]) => k);
        const inSet = recent.filter((r) => keys.includes(r.key));
        if (inSet.length < opts.share * recent.length) continue;
        let switches = 0;
        for (let i = 1; i < inSet.length; i++) if (inSet[i].key !== inSet[i - 1].key) switches++;
        if (switches < opts.minSwitches) continue;
        if (opts.small && !opts.small(size, ev)) continue;
        recent = [];
        return { params: opts.params?.(keys) };
      }
      return null;
    },
  };
}

export interface CountWithinOptions {
  /** Events that count */
  match: Pred;
  /** Events with the same value count once (e.g. task ids) */
  distinct?: (ev: HintEvent) => string;
  /** Events needed for a match */
  count: number;
  /** Longest time from the first to the last of them (ms) */
  within: number;
  /** Events that start the count over */
  resetOn?: Pred;
}

/**
 * `count` distinct events that `match` accepts within `within` of each other, first to last: older events drop out of
 * the window as new ones come. An event `resetOn` accepts empties the window; other events are ignored.
 */
export function countWithin(opts: CountWithinOptions): Detector {
  let hits: HintEvent[] = [];
  return {
    feed(ev) {
      if (opts.resetOn?.(ev)) {
        hits = [];
        return null;
      }
      if (!opts.match(ev)) return null;
      hits = hits.filter((h) => ev.time - h.time <= opts.within && (!opts.distinct || opts.distinct(h) !== opts.distinct(ev)));
      hits.push(ev);
      if (hits.length < opts.count) return null;
      hits = [];
      return {};
    },
  };
}
