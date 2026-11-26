import { initializeBatchDownload } from '../utils.js';

export function initializeTeachingCompatibility(page) {
    if (page === 'content') initializeBatchDownload();
}
