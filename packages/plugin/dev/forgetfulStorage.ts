// Takes the place of the browser's `localStorage`, so that nothing of the demo outlives a reload, and that it runs where
// the browser blocks storage. A module of its own, imported first: the interface language is read while modules load
class ForgetfulStorage implements Storage {
  private readonly items = new Map<string, string>();
  [name: string]: unknown;

  get length() {
    return this.items.size;
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null;
  }
  getItem(key: string) {
    return this.items.get(String(key)) ?? null;
  }
  setItem(key: string, value: string) {
    this.items.set(String(key), String(value));
  }
  removeItem(key: string) {
    this.items.delete(String(key));
  }
  clear() {
    this.items.clear();
  }
}

Object.defineProperty(window, "localStorage", { value: new ForgetfulStorage() });
export {};
