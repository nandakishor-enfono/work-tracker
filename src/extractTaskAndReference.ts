/**
 * Extracts ticket IDs or GitHub PR/Issue URLs from note text so the Work Entry modal
 * can pre-fill both Activity and Ticket / Reference cleanly.
 */
export function extractTaskAndReference(rawText: string): { activity: string; reference: string } {
  const cleanedRaw = rawText
    .replace(/^(\s*)[-*•]\s+\[[ xX]\]\s?/, '')
    .replace(/^(\s*)(?:[-*•]|\d+\.)\s+/, '')
    .replace(/^\[?\d{1,2}:\d{2}(?:\s?[APMapm]{2})?\]?\s*/, '')
    .trim();

  if (!cleanedRaw) return { activity: '', reference: '' };

  let reference = '';
  let activity = cleanedRaw;

  const ghUrlMatch = activity.match(/https?:\/\/github\.com\/[^\s)]+\/(?:pull|issues)\/\d+/i);
  if (ghUrlMatch) {
    reference = ghUrlMatch[0].replace(/[.,;!?)]+$/, '');
    activity = activity.replace(ghUrlMatch[0], '').trim();
  }

  if (!reference) {
    const keyMatch = activity.match(/\b([A-Z]{2,10}-\d{1,7})\b/);
    if (keyMatch) {
      reference = keyMatch[1];
      activity = activity.replace(new RegExp(`(?:\\(|\\[)?\\b${keyMatch[1]}\\b(?:\\)|\\])?[:\\s-]*`), ' ').trim();
    }
  }

  if (!reference) {
    const hashMatch = activity.match(/(?:^|\s)(#\d{2,7})\b/);
    if (hashMatch) {
      reference = hashMatch[1];
      activity = activity.replace(hashMatch[1], '').trim();
    }
  }

  activity = activity
    .replace(/\(\s*\)|\[\s*\]/g, '')
    .replace(/^[:\-–—|\s]+|[:\-–—|\s]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!activity) {
    activity = cleanedRaw;
  }

  return { activity, reference };
}
