// Obsidian's event emitter and the base class of everything that is loaded and unloaded
import type { Scope } from "./keymap";

export interface EventRef {
  e: Events;
  name: string;
  fn: (...args: any[]) => unknown;
  ctx?: unknown;
}

export class Events {
  private _events: EventRef[] = [];

  on(name: string, fn: (...args: any[]) => unknown, ctx?: unknown): EventRef {
    const ref: EventRef = { e: this, name, fn, ctx };
    this._events.push(ref);
    return ref;
  }
  off(name: string, fn: (...args: any[]) => unknown) {
    this._events = this._events.filter((r) => r.name !== name || r.fn !== fn);
  }
  offref(ref: EventRef) {
    this._events = this._events.filter((r) => r !== ref);
  }
  trigger(name: string, ...args: unknown[]) {
    for (const ref of [...this._events]) if (ref.name === name) this.tryTrigger(ref, args);
  }
  /** Calls one handler. An error in it is reported, but keeps neither the other handlers nor the caller from going on */
  tryTrigger(ref: EventRef, args: unknown[]) {
    try {
      ref.fn.apply(ref.ctx, args);
    } catch (e) {
      setTimeout(() => {
        throw e;
      }, 0);
    }
  }
}

export class Component {
  _loaded = false;
  private _cleanups: (() => unknown)[] = [];
  private _children: Component[] = [];

  /** Runs `onload`, then loads the children; the promise ends when an asynchronous `onload` does */
  load(): void | Promise<void> {
    if (this._loaded) return;
    this._loaded = true;
    const loading = this.onload() as unknown;
    const loadChildren = () => {
      for (const c of [...this._children]) void c.load();
    };
    if (loading instanceof Promise) return loading.then(loadChildren);
    loadChildren();
  }
  onload(): void | Promise<void> {}

  unload() {
    if (!this._loaded) return;
    this._loaded = false;
    while (this._children.length) this._children.pop()!.unload();
    while (this._cleanups.length) this._cleanups.pop()!();
    this.onunload();
  }
  onunload() {}

  addChild<T extends Component>(child: T): T {
    this._children.push(child);
    if (this._loaded) void child.load();
    return child;
  }
  removeChild<T extends Component>(child: T): T {
    const i = this._children.indexOf(child);
    if (i >= 0) {
      this._children.splice(i, 1);
      child.unload();
    }
    return child;
  }

  /** Calls `cb` when the component is unloaded */
  register(cb: () => unknown) {
    this._cleanups.push(cb);
  }
  registerEvent(ref: EventRef) {
    this.register(() => ref.e.offref(ref));
  }
  registerDomEvent(el: EventTarget, type: string, cb: (ev: any) => unknown, options?: AddEventListenerOptions | boolean) {
    el.addEventListener(type, cb as EventListener, options);
    this.register(() => el.removeEventListener(type, cb as EventListener, options));
  }
  registerScopeEvent(handler: { scope: Scope }) {
    this.register(() => handler.scope.unregister(handler as never));
  }
  registerInterval(id: number) {
    this.register(() => window.clearInterval(id));
    return id;
  }
}
