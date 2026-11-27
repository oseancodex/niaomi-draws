// Local Portfolio IndexedDB Storage for Coloring and Drawing Book
class PortfolioDB {
  constructor() {
    this.dbName = 'ColoringBookPortfolioDB';
    this.version = 1;
    this.db = null;
  }

  async init() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('artworks')) {
          const store = db.createObjectStore('artworks', { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('IndexedDB error:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  async saveArtwork(artwork) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('artworks', 'readwrite');
      const store = tx.objectStore('artworks');

      const entry = {
        id: artwork.id || 'art-' + Date.now(),
        title: artwork.title || 'My Masterpiece',
        templateId: artwork.templateId || 'blank',
        thumbnail: artwork.thumbnail, // Data URL
        drawingData: artwork.drawingData, // Data URL of the colored layer
        fullData: artwork.fullData, // Data URL of merged finished canvas
        createdAt: artwork.createdAt || Date.now(),
        updatedAt: Date.now()
      };

      const request = store.put(entry);
      request.onsuccess = () => resolve(entry);
      request.onerror = () => reject(request.error);
    });
  }

  async getAllArtworks() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('artworks', 'readonly');
      const store = tx.objectStore('artworks');
      const index = store.index('updatedAt');
      const request = index.openCursor(null, 'prev'); // Most recent first
      const items = [];

      request.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor) {
          // Return item without heavy fullData for fast list rendering
          const { fullData, drawingData, ...summary } = cursor.value;
          items.push(summary);
          cursor.continue();
        } else {
          resolve(items);
        }
      };

      request.onerror = () => reject(request.error);
    });
  }

  async getArtwork(id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('artworks', 'readonly');
      const store = tx.objectStore('artworks');
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async deleteArtwork(id) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('artworks', 'readwrite');
      const store = tx.objectStore('artworks');
      const request = store.delete(id);

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    });
  }
}

window.portfolioDB = new PortfolioDB();
