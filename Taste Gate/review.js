import { validateQueue } from './gate-core.js';

const empty = Object.freeze([]);

function loadFiles(ids, signal) {
  return Promise.all(ids.map(async (id) => {
    const response = await fetch(`./stories/${id}.json`, { signal });
    if (!response.ok) throw new Error('Story unavailable');
    return response.json();
  }));
}

function checkedStories(ids, records) {
  if (!Array.isArray(records) || records.length !== ids.length) throw new TypeError('Incomplete selection');
  return Object.freeze(ids.map((expected, index) => {
    const { id, name, handle, text, image } = records[index];
    const fields = [name, handle, text];
    if (image !== undefined) fields.push(image);
    if (id !== expected || fields.some((field) => typeof field !== 'string' || !field.trim())) {
      throw new TypeError('Invalid story');
    }
    const story = { id, name, handle, text };
    if (image !== undefined) story.image = image;
    return Object.freeze(story);
  }));
}

export function createReview({ load = loadFiles } = {}) {
  if (typeof load !== 'function') throw new TypeError('Expected a story loader');
  let selected = empty;
  let proposed = empty;
  let stories = empty;
  let error = '';
  let pending = null;

  function snapshot() {
    return Object.freeze({ selected, proposed, stories, loading: pending !== null, error });
  }

  function select(ids) {
    const previous = pending;
    pending = null;
    selected = Object.freeze(ids);
    stories = empty;
    error = '';
    if (previous) {
      previous.resolve(snapshot());
      previous.controller.abort();
    }
  }

  function toggle(id) {
    validateQueue([id]);
    select(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  function propose(ids) {
    proposed = Array.isArray(ids) && ids.length === 0 ? empty : Object.freeze(validateQueue(ids));
  }

  function clear() {
    proposed = empty;
    select(empty);
  }

  async function run(request, ids) {
    let batch;
    try {
      batch = checkedStories(ids, await load(ids, request.controller.signal));
    } catch {
      batch = null;
    }
    // A loader may finish after cancellation, even after the same cards are selected again.
    if (pending !== request) return;
    pending = null;
    if (batch) stories = batch;
    else error = 'Could not open this selection. Please retry.';
    request.resolve(snapshot());
    if (!batch) request.controller.abort();
  }

  function reveal() {
    if (pending) return pending.promise;
    if (!selected.length || stories.length) return Promise.resolve(snapshot());
    error = '';
    const request = { controller: new AbortController() };
    request.promise = new Promise((resolve) => { request.resolve = resolve; });
    pending = request;
    run(request, selected);
    return request.promise;
  }

  return Object.freeze({ toggle, propose, clear, reveal, snapshot });
}
