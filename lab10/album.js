"use strict";

class Album {
  #photos;

  /** @param {Array} photos — анхны зургууд (хуулбарлан хадгална) */
  constructor(photos = []) {
    this.#photos = structuredClone(photos);
  }

  /** Зургийн тоо. */
  get size() {
    return this.#photos.length;
  }

  /** Бүх зургийн ГҮН хуулбар — буцаасан массивыг өөрчилсөн ч албом өөрчлөгдөхгүй. */
  get photos() {
    return structuredClone(this.#photos);
  }
  find(id) {
    const photo = this.#photos.find((p) => p.id === id);
    return photo === undefined ? undefined : structuredClone(photo);
  }

  add(photo) {
    const { id: givenId, likes = 0, tags = [], ...rest } = photo;
    const id = givenId ?? this.#nextId();
    if (this.#photos.some((p) => p.id === id)) {
      throw new Error(`id ${id} аль хэдийн байна`);
    }
    const stored = { ...structuredClone(rest), id, likes, tags: [...tags] };
    this.#photos = [...this.#photos, stored];
    return structuredClone(stored);
  }

  remove(id) {
    const before = this.#photos.length;
    this.#photos = this.#photos.filter((p) => p.id !== id);
    return this.#photos.length < before;
  }

  like(id) {
    if (!this.#photos.some((p) => p.id === id)) return undefined;
    this.#photos = this.#photos.map((p) => (p.id === id ? likePhoto(p) : p));
    return this.#photos.find((p) => p.id === id).likes;
  }

  toJSON() {
    return { photos: structuredClone(this.#photos) };
  }

  static from(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;
    const photos = Array.isArray(data) ? data : (data?.photos ?? []);
    return new this(photos);
  }

  #nextId() {
    return this.#photos.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  }
}

class FeaturedAlbum extends Album {
  #threshold;
  #featuredIds;

  constructor(photos = [], threshold = 3) {
    super(photos);                                  // super: суурь класс
    this.#threshold = threshold;
    this.#featuredIds = new Set(
      this.photos.filter((p) => p.likes >= threshold).map((p) => p.id)
    );
  }

  /** Онцлох зургуудын жагсаалт (ГҮН хуулбар). */
  get featured() {
    return this.photos.filter((p) => this.#featuredIds.has(p.id));
  }

  isFeatured(id) {
    return this.#featuredIds.has(id);
  }

  /** Гараар онцлох. Зураг олдохгүй бол false. */
  feature(id) {
    if (this.find(id) === undefined) return false;
    this.#featuredIds.add(id);
    return true;
  }

  unfeature(id) {
    return this.#featuredIds.delete(id);
  }

  add(photo) {
    const stored = super.add(photo);
    if (stored.likes >= this.#threshold) this.#featuredIds.add(stored.id);
    return stored;
  }

  like(id) {
    const likes = super.like(id);
    if (likes !== undefined && likes >= this.#threshold) this.#featuredIds.add(id);
    return likes;
  }

  remove(id) {
    const removed = super.remove(id);
    if (removed) this.#featuredIds.delete(id);
    return removed;
  }

  toJSON() {
    return { ...super.toJSON(), featured: [...this.#featuredIds] };
  }

  static from(json) {
    const data = typeof json === "string" ? JSON.parse(json) : json;
    const album = super.from(data);                 // this = FeaturedAlbum
    if (Array.isArray(data?.featured)) {
      album.#featuredIds = new Set(data.featured.filter((id) => album.find(id) !== undefined));
    }
    return album;
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { Album, FeaturedAlbum };
}
