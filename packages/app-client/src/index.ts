// Client for the interface between Quiet Tasks and applications outside Obsidian
export * from "#app-client/contract";
export { ApiError, isUnpaired, UnreachableError } from "#app-client/errors";
export { randomHex, serverProof, sha256Hex, spacedCode } from "#app-client/proof";
export { findServers, locate, type Connection, type DiscoveryOptions, type FoundServer, type Located } from "#app-client/discovery";
export { pair, type PairingAttempt, type PairingOptions, type PairingResult } from "#app-client/pairing";
export { QuietTasksClient, type ClientOptions } from "#app-client/client";
export { sseParser, watch, type SseMessage, type Watch, type WatchOptions, type WatchState } from "#app-client/events";
export {
  extensionStorage,
  memoryStorage,
  OfflineQueue,
  QueueFullError,
  type FlushResult,
  type QueueItem,
  type QueueStorage,
  type StorageArea,
} from "#app-client/queue";
export { mailLink, pageLink } from "#app-client/links";
export type { Fetch } from "#app-client/transport";
