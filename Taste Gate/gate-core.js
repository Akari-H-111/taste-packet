import { TasteDecoder } from '../xtaste-client-sdk/dist/index.js';

const MEDIA_TYPES = ['no media', 'image', 'video', 'audio', 'poll'];
const LAYOUTS = ['text', 'top media', 'side media', 'grid'];
const HEAT = new Map([[0, 'quiet'], [1, 'low'], [3, 'light'], [5, 'active'], [7, 'warm'], [9, 'hot'], [11, 'very hot'], [15, 'surging']]);

function deepFreeze(value) {
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') deepFreeze(child);
  }
  return Object.freeze(value);
}

export const CARD_PACKETS = deepFreeze([
  { id: 'gate-01', bytes: [8, 50, 132, 248, 84, 128, 48, 128, 1, 1, 1, 166, 7, 41, 0, 1] },
  { id: 'gate-02', bytes: [9, 50, 132, 248, 152, 255, 0, 128, 2, 1, 2, 182, 11, 33, 0, 1] },
  { id: 'gate-03', bytes: [10, 50, 132, 248, 108, 128, 48, 128, 3, 4, 1, 194, 7, 36, 0, 1] },
  { id: 'gate-04', bytes: [11, 50, 132, 248, 54, 64, 48, 128, 0, 0, 0, 121, 3, 32, 0, 1] },
  { id: 'gate-05', bytes: [12, 50, 132, 248, 190, 64, 48, 128, 1, 1, 3, 149, 5, 24, 0, 1] },
  { id: 'gate-muted', bytes: [13, 50, 132, 248, 224, 128, 48, 128, 1, 1, 1, 170, 7, 96, 0, 1] },
]);

function textShape(length) {
  if (length < 100) return 'brief';
  if (length < 175) return 'medium';
  return 'long';
}

function toPreview({ id, bytes }) {
  const decoded = TasteDecoder.decode(new Uint8Array(bytes));
  const { social } = decoded.state;
  return {
    cardId: id,
    paletteSeed: decoded.visual.vertexColors.map((byte) => byte.toString(16).padStart(2, '0')).join(''),
    media: { type: MEDIA_TYPES[decoded.layout.mediaType], count: decoded.layout.density },
    layout: LAYOUTS[decoded.layout.spec],
    textShape: textShape(decoded.layout.textLength),
    emotionBase: decoded.motion.emotionBase,
    heat: HEAT.get(decoded.state.hotBucket),
    interaction: {
      liked: social.liked,
      reposted: social.reposted,
      commented: social.commented,
      bookmarked: social.bookmarked,
      closeFriend: social.closeFriend,
      following: social.following,
    },
    excluded: social.muted || social.blocked,
  };
}

const ALL_PREVIEWS = CARD_PACKETS.map(toPreview);
export const PREVIEWS = deepFreeze(ALL_PREVIEWS
  .filter((preview) => !preview.excluded)
  .map(({ excluded, ...preview }) => preview));

export function getGateState(proposedQueue = []) {
  return {
    mode: 'preview-only',
    candidateCount: PREVIEWS.length,
    hiddenByGateCount: ALL_PREVIEWS.length - PREVIEWS.length,
    proposedQueue: [...proposedQueue],
    humanReviewRequired: true,
    reveal: 'Only the ordinary page interface can reveal full content.',
    toolFields: ['cardId', 'paletteSeed', 'media', 'layout', 'textShape', 'emotionBase', 'heat', 'interaction'],
  };
}

export function listPreviews(limit = PREVIEWS.length) {
  if (!Number.isInteger(limit) || limit < 1 || limit > PREVIEWS.length) {
    throw new RangeError(`limit must be an integer from 1 to ${PREVIEWS.length}`);
  }
  return PREVIEWS.slice(0, limit);
}

export function explainPreview(cardId) {
  const preview = PREVIEWS.find((item) => item.cardId === cardId);
  if (!preview) throw new RangeError('Unknown or gated cardId');

  const reasons = [`${preview.media.type} media with a ${preview.layout} layout`, `${preview.textShape} text geometry`, `${preview.heat} engagement bucket`];
  if (preview.interaction.following) reasons.push('the viewer follows this author');
  if (preview.interaction.liked) reasons.push('the viewer has liked this post');
  if (preview.interaction.commented) reasons.push('the viewer has commented on this post');
  if (preview.interaction.bookmarked) reasons.push('the viewer has bookmarked this post');
  if (preview.interaction.closeFriend) reasons.push('the post is in the close-friends circle');

  return { cardId, reasons, notInferred: ['author identity', 'topic', 'timestamp', 'full text'] };
}

export function validateQueue(cardIds) {
  if (!Array.isArray(cardIds) || cardIds.length < 1 || cardIds.length > PREVIEWS.length) {
    throw new RangeError(`cardIds must contain 1 to ${PREVIEWS.length} cards`);
  }
  const ids = [...cardIds];
  if (ids.some((cardId) => typeof cardId !== 'string')) throw new TypeError('cardIds must contain strings');
  if (new Set(ids).size !== ids.length) throw new RangeError('cardIds must not repeat a card');
  const available = new Set(PREVIEWS.map((preview) => preview.cardId));
  if (ids.some((cardId) => !available.has(cardId))) throw new RangeError('cardIds contains an unknown or gated card');
  return ids;
}
