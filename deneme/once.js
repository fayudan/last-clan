// Trial version: everything is kept in memory, so the real account and save on this device are never read or written
Object.defineProperty(window, "localStorage", { configurable: true, value: new Proxy({}, { get: (o, k) => k === "getItem" ? n => Object.hasOwn(o, n) ? o[n] : null : k === "setItem" ? (n, v) => { o[n] = String(v); } : k === "removeItem" ? n => { delete o[n]; } : o[k] }) });
