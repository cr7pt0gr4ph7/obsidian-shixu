/** Where a value is kept that stays on this device */
export interface DeviceStorage {
  /** The saved value, or null when there is none or it cannot be read */
  load(): unknown;
  /** Save a plain value; null removes it. False if it could not be kept (no storage, or it is full) */
  save(value: unknown): boolean;
}
