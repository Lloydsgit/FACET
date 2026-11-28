/* Local-first accounts and saved reads. Everything stays in this browser. */

const DB_NAME = "facet-db";
const DB_VERSION = 1;
const ITERATIONS = 150000;
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("This browser cannot store local accounts."));
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("users")) {
          const users = db.createObjectStore("users", { keyPath: "id" });
          users.createIndex("usernameLower", "usernameLower", { unique: true });
        }
        if (!db.objectStoreNames.contains("reports")) {
          const reports = db.createObjectStore("reports", { keyPath: "id" });
          reports.createIndex("userId", "userId", { unique: false });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Local storage could not open."));
    });
  }
  return dbPromise;
}

function tx(storeName, mode, action) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, mode);
    const store = transaction.objectStore(storeName);
    let result;
    try {
      result = action(store, transaction);
    } catch (error) {
      reject(error);
      return;
    }
    transaction.oncomplete = () => resolve(result);
    transaction.onerror = () => reject(transaction.error || new Error("Storage operation failed."));
    transaction.onabort = () => reject(transaction.error || new Error("Storage operation was cancelled."));
  }));
}

function requestValue(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function randomId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

async function derivePassword(password, saltBase64) {
  if (!window.crypto || !crypto.subtle) {
    throw new Error("Local accounts need HTTPS or localhost.");
  }
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: base64ToBytes(saltBase64), iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return bytesToBase64(new Uint8Array(bits));
}

function cleanUser(user) {
  if (!user) return null;
  const { passHash, salt, ...safe } = user;
  return safe;
}

export function defaultProfile() {
  return {
    age: 25,
    height: 175,
    gender: "unspecified",
    build: "average",
    skinType: "combination",
    hairType: "straight",
    facialHair: "none",
    glasses: "no",
    style: "minimal",
    goals: ["skin", "style"],
    time: 15,
  };
}

export async function createAccount({ displayName, username, password }) {
  if (!window.crypto || !crypto.subtle) throw new Error("Local accounts need HTTPS or localhost.");
  const name = String(displayName || "").trim().slice(0, 40);
  const handle = String(username || "").trim().toLowerCase();
  if (name.length < 2) throw new Error("Use a name with at least 2 characters.");
  if (!/^[a-z0-9._-]{3,24}$/.test(handle)) {
    throw new Error("Username must be 3-24 characters: letters, numbers, dot, dash or underscore.");
  }
  if (String(password || "").length < 6) throw new Error("Use a password with at least 6 characters.");

  const db = await openDb();
  const existing = await requestValue(
    db.transaction("users", "readonly").objectStore("users").index("usernameLower").get(handle)
  );
  if (existing) throw new Error("That username is already used in this browser.");

  const salt = bytesToBase64(crypto.getRandomValues(new Uint8Array(16)));
  const passHash = await derivePassword(password, salt);
  const user = {
    id: randomId(),
    username: handle,
    usernameLower: handle,
    displayName: name,
    salt,
    passHash,
    createdAt: Date.now(),
    profile: defaultProfile(),
  };
  await tx("users", "readwrite", (store) => store.add(user));
  return cleanUser(user);
}

export async function login(username, password) {
  const handle = String(username || "").trim().toLowerCase();
  const db = await openDb();
  const user = await requestValue(
    db.transaction("users", "readonly").objectStore("users").index("usernameLower").get(handle)
  );
  if (!user) throw new Error("No local account matches that username.");
  const passHash = await derivePassword(password, user.salt);
  if (passHash !== user.passHash) throw new Error("That password does not match.");
  return cleanUser(user);
}

export async function getUser(userId) {
  if (!userId) return null;
  const db = await openDb();
  const user = await requestValue(db.transaction("users", "readonly").objectStore("users").get(userId));
  return cleanUser(user);
}

export async function updateAccount(userId, patch) {
  const db = await openDb();
  const store = db.transaction("users", "readwrite").objectStore("users");
  const user = await requestValue(store.get(userId));
  if (!user) throw new Error("Account not found.");
  if (patch.displayName) user.displayName = String(patch.displayName).trim().slice(0, 40);
  if (patch.profile) user.profile = { ...user.profile, ...patch.profile };
  await tx("users", "readwrite", (target) => target.put(user));
  return cleanUser(user);
}

export async function saveReport(userId, report) {
  const record = {
    id: randomId(),
    userId,
    createdAt: Date.now(),
    ...report,
  };
  await tx("reports", "readwrite", (store) => store.add(record));
  return record;
}

export async function listReports(userId) {
  const db = await openDb();
  const reports = await requestValue(
    db.transaction("reports", "readonly").objectStore("reports").index("userId").getAll(userId)
  );
  return reports.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteReport(reportId, userId) {
  const db = await openDb();
  const store = db.transaction("reports", "readwrite").objectStore("reports");
  const record = await requestValue(store.get(reportId));
  if (record && record.userId === userId) {
    await tx("reports", "readwrite", (target) => target.delete(reportId));
  }
}

export async function deleteAccount(userId) {
  const db = await openDb();
  const reports = await listReports(userId);
  await Promise.all(reports.map((record) => deleteReport(record.id, userId)));
  await tx("users", "readwrite", (store) => store.delete(userId));
}

export async function exportAccount(userId) {
  const user = await getUser(userId);
  if (!user) throw new Error("Account not found.");
  return { exportedAt: new Date().toISOString(), user, reports: await listReports(userId) };
}
