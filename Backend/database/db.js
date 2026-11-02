const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const { generateSeedData } = require('./seedData');

class DatabaseManager {
  constructor() {
    this.filePath = config.dataFile;
    this.data = {};
    this.saveTimeout = null;
    this.isDirty = false;
    this.init();
  }

  init() {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      if (fs.existsSync(this.filePath)) {
        const fileContent = fs.readFileSync(this.filePath, 'utf8').trim();
        if (fileContent) {
          this.data = JSON.parse(fileContent);
          // Ensure all tables exist
          const seed = generateSeedData();
          Object.keys(seed).forEach(table => {
            if (!this.data[table]) {
              this.data[table] = seed[table];
              this.isDirty = true;
            }
          });
        } else {
          this.seed();
        }
      } else {
        this.seed();
      }

      if (this.isDirty) {
        this.flushSync();
      }
      console.log(`[Database] Initialized successfully. File: ${this.filePath}`);
    } catch (err) {
      console.error('[Database] Initialization error, loading seed fallback:', err.message);
      this.seed();
    }
  }

  seed() {
    this.data = generateSeedData();
    this.flushSync();
    console.log('[Database] Seeded with default MediCare General Hospital data.');
  }

  scheduleSave() {
    this.isDirty = true;
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => {
      this.flush();
    }, 150);
  }

  flush() {
    if (!this.isDirty) return;
    try {
      const tempPath = `${this.filePath}.tmp`;
      const json = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(tempPath, json, 'utf8');
      fs.renameSync(tempPath, this.filePath);
      this.isDirty = false;
    } catch (err) {
      console.error('[Database] Flush error:', err.message);
    }
  }

  flushSync() {
    try {
      const tempPath = `${this.filePath}.tmp`;
      const json = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(tempPath, json, 'utf8');
      fs.renameSync(tempPath, this.filePath);
      this.isDirty = false;
    } catch (err) {
      console.error('[Database] FlushSync error:', err.message);
    }
  }

  generateId(prefix = '') {
    const timestamp = Date.now().toString(36);
    const rand = Math.random().toString(36).substring(2, 7);
    return prefix ? `${prefix}_${timestamp}${rand}` : `${timestamp}${rand}`;
  }

  getAll(collection) {
    return Array.isArray(this.data[collection]) ? [...this.data[collection]] : [];
  }

  getById(collection, id) {
    const list = this.data[collection] || [];
    return list.find(item => String(item.id) === String(id)) || null;
  }

  find(collection, filterFn) {
    const list = this.data[collection] || [];
    return typeof filterFn === 'function' ? list.filter(filterFn) : [...list];
  }

  findOne(collection, filterFn) {
    const list = this.data[collection] || [];
    return list.find(filterFn) || null;
  }

  insert(collection, doc) {
    if (!this.data[collection]) {
      this.data[collection] = [];
    }
    const newDoc = {
      ...doc,
      id: doc.id || this.generateId(collection.slice(0, 3)),
      createdAt: doc.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.data[collection].push(newDoc);
    this.scheduleSave();
    return newDoc;
  }

  update(collection, id, updates) {
    const list = this.data[collection] || [];
    const idx = list.findIndex(item => String(item.id) === String(id));
    if (idx === -1) return null;

    list[idx] = {
      ...list[idx],
      ...updates,
      id: list[idx].id, // preserve id
      updatedAt: new Date().toISOString()
    };
    this.scheduleSave();
    return list[idx];
  }

  remove(collection, id) {
    const list = this.data[collection] || [];
    const prevLength = list.length;
    this.data[collection] = list.filter(item => String(item.id) !== String(id));
    const deleted = this.data[collection].length < prevLength;
    if (deleted) {
      this.scheduleSave();
    }
    return deleted;
  }

  count(collection, filterFn) {
    const list = this.data[collection] || [];
    return typeof filterFn === 'function' ? list.filter(filterFn).length : list.length;
  }

  setCollection(collection, records) {
    this.data[collection] = Array.isArray(records) ? records : [];
    this.scheduleSave();
    return this.data[collection];
  }

  exportAll() {
    return { ...this.data };
  }

  importAll(fullData) {
    if (typeof fullData === 'object' && fullData !== null) {
      this.data = { ...fullData };
      this.flushSync();
      return true;
    }
    return false;
  }

  reset() {
    this.seed();
    return this.data;
  }
}

// Singleton database instance
const db = new DatabaseManager();
module.exports = db;

