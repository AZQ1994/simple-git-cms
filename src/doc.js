// The article being edited: its form fields and tags, opening, saving, publishing and deleting,
// the status bar, and the deployment indicator.
import { $, busy, toast } from './dom.js';
import { addPending, COLLECTION, CONFIG, displaySrc, emit, fmtDateInput, fmtDateTime, mediaRepoPath, on, pending, state, store } from './store.js';
import { dropDraft, getDraft, putDraft } from './recover.js';
import { rememberBody } from './articles.js';
import { editor, setBody, toMarkdown } from './editor.js';
import { keepAsWritten } from './schema.js';
import { compressImage, newImagePath, openCropper } from './images.js';
import { htmlProblems } from './html-scan.js';
import { languageName, renderList, setSidebar } from './list.js';
import { ConflictError } from './github.js';
import { parseArticle, serializeArticle } from './article.js';
import { icons } from './icons.js';
import { defaults, fieldLabel, missingFields, outOfRange } from './fields.js';
import { collectFields, formFields, markMissing, onFieldChange, relabelFields, showFields } from './field-form.js';
import { getLocale, t } from './i18n/index.js';
import { idIn, languagesOf, splitName, translatedFrom, translationOf, wordsOf } from '../integrations/languages.js';
import { changesOnly, lineDiff } from './diff.js';
import { newTranslation, outdatedOf, whereIs } from './translations.js';

// ---------- Tags ----------

let tags = [];

function renderTags() {
  const box = $('#tags');
  box.querySelectorAll('.chip').forEach((el) => el.remove());
  const input = $('#tag-input');
  for (const tag of tags) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = tag;
    const x = document.createElement('button');
    x.type = 'button';
    x.textContent = '×';
    x.setAttribute('aria-label', t('doc.removeTag', { tag }));
    x.addEventListener('click', () => {
      tags = tags.filter((v) => v !== tag);
      renderTags();
      markDirty();
    });
    chip.append(x);
    box.insertBefore(chip, input);
  }
  input.placeholder = tags.length ? '' : t('doc.addTag');
}

function addTag(v) {
  v = v.trim();
  if (!v || tags.includes(v)) return;
  tags.push(v);
  renderTags();
  markDirty();
}

$('#tag-input').addEventListener('keydown', (e) => {
  if (['Enter', ',', '，', '、'].includes(e.key)) {
    e.preventDefault();
    addTag(e.target.value);
    e.target.value = '';
  } else if (e.key === 'Backspace' && !e.target.value && tags.length) {
    tags.pop();
    renderTags();
    markDirty();
  }
});
$('#tag-input').addEventListener('input', (e) => {
  if (state.articles.some((a) => a.tags.includes(e.target.value))) {
    addTag(e.target.value);
    e.target.value = '';
  }
});
// Text typed but left without pressing Enter still counts as a tag
$('#tag-input').addEventListener('blur', (e) => {
  if (e.target.value.trim()) {
    addTag(e.target.value);
    e.target.value = '';
  }
});
$('#tags').addEventListener('click', (e) => e.target === e.currentTarget && $('#tag-input').focus());

// ---------- Opening ----------

function markDirty() {
  if (state.loading || !state.current) return;
  state.dirty = true;
  updateBar();
  emit('doc:changed');
}
on('doc:edited', markDirty);
onFieldChange(markDirty);
on('doc:changed', queueDraft);

// ---------- Unsaved work ----------
//
// Everything typed is copied into the browser a moment later, so closing the tab or losing the
// browser doesn't lose the article. The copy goes the moment it is committed, or the moment
// someone says they don't want it.

const draftKey = (id) => `${CONFIG.repo}/${COLLECTION.dir}/${id ?? 'new'}`;

/** Whether an article still points at an image — in the body, or as its cover. An image that has
 * been inserted and then deleted again is not committed. */
const isUsed = (article, path) => article.body.includes(`(${path}`) || (coverField() && article.extra?.[coverField()] === path);

let draftTimer;
let heldDraft = null; // { id } of an article whose kept copy is not to be overwritten yet (see restoreVersion)
function queueDraft() {
  clearTimeout(draftTimer);
  draftTimer = setTimeout(keepDraft, 1200);
}

async function keepDraft() {
  if (!state.current || !state.dirty || heldDraft?.id === state.current.id) return;
  const article = collect();
  const images = [];
  for (const [path, p] of pending) {
    if (!p.uploaded && isUsed(article, path)) images.push({ path, blob: p.blob });
  }
  await putDraft(draftKey(state.current.id), { article, images, savedAt: Date.now() });
}

function forgetDraft(id) {
  clearTimeout(draftTimer);
  dropDraft(draftKey(id));
}

/** Whether two versions of an article say the same thing, published or not. */
const sameContent = (a, b) => {
  const what = (x) => JSON.stringify([x.title, x.description, x.date, x.tags, x.body, x.extra]);
  return what(a) === what(b);
};

/** What was kept for this article, if it says anything the saved version doesn't. */
async function unsavedDraft(id, saved) {
  const kept = await getDraft(draftKey(id));
  if (!kept?.article) return null;
  return saved && sameContent(kept.article, saved) ? null : kept;
}

/** Put a kept draft back on screen, images and all. Nothing is committed by this. */
function restoreDraft(kept) {
  for (const { path, blob } of kept.images ?? []) {
    if (!pending.has(path)) pending.set(path, { blob, url: URL.createObjectURL(blob), uploaded: false });
  }
  load(kept.article);
  state.dirty = true;
  updateBar();
  renderList();
  toast(t('recover.restored'));
}

/** Offer the kept draft, and take no for an answer — permanently. */
async function offerDraft(id, saved, prompt = 'recover.prompt') {
  const kept = await unsavedDraft(id, saved);
  if (!kept) return;
  if (confirm(t(prompt, { when: fmtDateTime(kept.savedAt) }))) restoreDraft(kept);
  else forgetDraft(id);
}

// ---------- Restoring an earlier version ----------
//
// Restoring puts a version from the history in the editor as unsaved changes; saving it is the
// usual save, and the commit says which version it came from. Two things stay as they are now:
// whether the article is published — bringing back the words shouldn't take it off the site or put
// it on — and the version the save checks against, so a save someone else made meanwhile is still
// a conflict rather than quietly overwritten.
//
// What was in the editor before is not thrown away at once: the notice that says the version is in
// offers Undo for a few seconds, and until it goes the browser's copy of the unsaved work stays
// the work that was replaced, so a reload in that time still offers it back.

let restoredFrom = null; // { sha, when } of the version on screen, until it is saved or left

/** The saved article, as the list has it. */
const savedVersion = () => state.articles.find((a) => a.id === state.current?.id) ?? null;

/** Whether two versions would be the same file, leaving aside whether they are published. Compared
 * as written, since what was read back and what was saved differ in ways the file doesn't — an
 * empty summary, the whitespace around the body. */
const sameFile = (a, b) => serializeArticle({ ...a, draft: false }) === serializeArticle({ ...b, draft: false });

/** Whether restoring `version` would change anything: not when it is what is saved and there is
 * nothing unsaved on top of it. */
export const restoreChanges = (version) => state.dirty || !savedVersion() || !sameFile(version, savedVersion());

/** Put an earlier version of the open article in the editor. Nothing is committed by this. Returns
 * false when there were unsaved changes and they were to be kept. */
export function restoreVersion(version, from) {
  if (!state.current?.id) return false;
  if (state.dirty && !confirm(t('history.replaceConfirm', { when: from.when }))) return false;
  const id = state.current.id;
  const before = { article: collect(), dirty: state.dirty, from: restoredFrom };
  let hold = null;
  if (before.dirty) {
    // Write down what is about to be replaced now, rather than in a moment when it is gone — over
    // anything an earlier restore was still holding on to
    heldDraft = null;
    clearTimeout(draftTimer);
    keepDraft();
    heldDraft = hold = { id };
  }

  const saved = savedVersion();
  let msg;
  if (saved && sameFile(version, saved)) {
    // The version that is saved: that is just going back to it
    load(structuredClone(saved));
    msg = t('history.backToSaved');
  } else {
    load({ ...structuredClone(version), id, sha: before.article.sha, draft: before.article.draft });
    restoredFrom = from;
    state.dirty = true;
    updateBar();
    emit('doc:changed'); // sent to an open preview, and kept in the browser once Undo has gone
    msg = t('history.restored', { when: from.when });
  }

  const after = { current: state.current, article: collect() };
  toast(msg, 'ok', {
    label: t('history.undo'),
    run: () => undoRestore(before, after),
    // Too late to undo: what is on screen now is what the browser keeps
    expired: () => {
      if (!hold || heldDraft !== hold) return;
      heldDraft = null;
      if (state.current?.id !== id) return;
      if (state.dirty) queueDraft();
      else forgetDraft(id);
    },
  });
  return true;
}

/** Put back what was in the editor before restoring — unless it has been saved or left since. */
function undoRestore(before, after) {
  if (state.current !== after.current) return;
  // Typed into since: undoing would lose that too
  if (!sameFile(collect(), after.article) && !confirm(t('save.discardConfirm'))) return;
  heldDraft = null;
  load(before.article);
  restoredFrom = before.from;
  state.dirty = before.dirty;
  updateBar();
  if (before.dirty) emit('doc:changed');
  toast(t('history.undone'));
}

export function confirmDiscard() {
  if (!state.dirty) return true;
  if (!confirm(t('save.discardConfirm'))) return false;
  forgetDraft(state.current?.id); // they said they don't want it; don't offer it back later
  return true;
}
addEventListener('beforeunload', (e) => {
  if (state.dirty) e.preventDefault();
});

function autosizeTitle() {
  const el = $('#f-title');
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
}

// Which article is open lives in the address bar, so reloading the page comes back to it — and
// the address is a link to that article for anyone else who can sign in. With more than one
// collection, so does which collection it is in (?c=news&id=…): an id is only unique within one.
const idInUrl = () => new URLSearchParams(location.search).get('id');
/** The collection the address bar names, if it names one. */
export const collectionInUrl = () => new URLSearchParams(location.search).get('c');

function rememberOpen(id) {
  const params = new URLSearchParams();
  if (CONFIG.collections.length > 1) params.set('c', COLLECTION.name);
  if (id) params.set('id', id);
  const query = params.toString();
  history.replaceState(null, '', query ? `${location.pathname}?${query}` : location.pathname);
}

/** Reopen whatever was open before the reload. Called once the article list is in — at startup,
 * and again after switching to another collection. */
export function restoreOpen() {
  const named = collectionInUrl();
  const id = named === null || named === COLLECTION.name ? idInUrl() : null;
  if (!id) {
    rememberOpen(null); // a link to a collection there no longer is says where it really is
    return offerDraft(null, null, 'recover.promptNew'); // an article being written last time
  }
  if (state.articles.some((a) => a.id === id)) openArticle(id);
  else rememberOpen(null); // it was deleted, or this is someone else's link to another repository
}

/** Close whatever is open, with nothing in its place: after a delete, or a switch of collection. */
export function showNothing() {
  state.current = null;
  state.dirty = false;
  rememberOpen(null);
  $('#doc').hidden = true;
  $('#empty').hidden = false;
  updateBar();
}

function load(a) {
  state.loading = true;
  restoredFrom = null;
  state.current = a;
  $('#f-title').value = a.title;
  $('#f-date').value = fmtDateInput(a.date);
  $('#f-desc').value = a.description;
  $('#f-toc').checked = a.extra?.toc !== false;
  tags = [...a.tags];
  renderTags();
  cover = coverField() ? (typeof a.extra?.[coverField()] === 'string' ? a.extra[coverField()] : null) : null;
  renderCover();
  showFields(a.extra);
  setBody(a.body);
  updateDescHint();
  $('#empty').hidden = true;
  $('#doc').hidden = false;
  state.loading = false;
  state.dirty = !a.id;
  $('#img-bar').hidden = true;
  $('#table-bar').hidden = true;
  updateBar();
  renderList();
  autosizeTitle();
  $('.main').scrollTop = 0;
  rememberOpen(a.id);
}

function openArticle(id) {
  if (state.current?.id === id) return setSidebar(false);
  if (!confirmDiscard()) return;
  const a = state.articles.find((x) => x.id === id);
  if (a) {
    load(structuredClone({ ...a, extra: a.extra }));
    offerDraft(id, a);
  }
  setSidebar(false);
}
on('article:open', openArticle);

$('#new-article').addEventListener('click', () => {
  if (!confirmDiscard()) return;
  // In the first language, unless another is picked above the title before it is saved
  const lang = languagesOf(CONFIG, COLLECTION)[0];
  load({ id: null, ...(lang && { lang }), sha: null, title: '', description: '', date: new Date().toISOString(), tags: [], draft: true, extra: defaults(formFields()), body: '' });
  setSidebar(false);
  $('#f-title').focus();
});

// ---------- Cover image ----------
//
// The site uses it as the article's thumbnail and its share image, so it lives in the frontmatter
// rather than in the body. Which field it goes in is up to the collection's imageField; when
// that is empty there is no cover and no control.
//
// It is usually a picture the article already has, so choosing one offers those first: picking one
// points the frontmatter at the same file instead of uploading a second copy of it.

let cover = null; // the path on the site, or null

const coverField = () => COLLECTION.imageField;

function renderCover() {
  const field = coverField();
  // A field the editor did not write — Astro's { src, alt } object, say, or a path relative to the
  // article — is left exactly as it is, and the control stays out of the way
  const ours = !field || typeof (state.current?.extra?.[field] ?? '') === 'string';
  $('#cover').hidden = !field || !ours;
  if ($('#cover').hidden) return;
  $('#cover-img').hidden = !cover;
  if (cover) $('#cover-img').src = displaySrc(cover);
  $('#cover-empty').hidden = Boolean(cover);
  $('#cover-acts').hidden = !cover;
}

function setCover(path) {
  cover = path;
  renderCover();
  markDirty();
}

// A file chooser of its own, so a cover never lands in the body by mistake
const pickFile = () => {
  $('#cover-input').value = '';
  $('#cover-input').click();
};
$('#cover-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) busy(t('img.processingOne'), async () => setCover(addPending(newImagePath(), await compressImage(file))));
});

/** Every image this article already has, in the order it uses them. An article's cover is usually
 * one of them, and uploading the same picture twice is a second file on the site for nothing. */
function bodyImages() {
  const seen = new Set();
  const found = [];
  editor.state.doc.descendants((node) => {
    const src = node.type.name === 'image' ? node.attrs.src : null;
    if (src && !seen.has(src)) {
      seen.add(src);
      found.push({ src, text: node.attrs.title || node.attrs.alt || '' });
    }
  });
  return found;
}

/** Choose a cover: one of the article's own images, or a new file. With nothing in the body to
 * choose from there is nothing to show, so this is the file chooser. */
function pickCover() {
  const images = bodyImages();
  if (!images.length) return pickFile();
  const grid = $('#media-grid');
  grid.replaceChildren(
    ...images.map(({ src, text }) => {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'media-tile';
      tile.dataset.src = src;
      tile.title = text || src;
      const img = document.createElement('img');
      img.src = displaySrc(src);
      img.alt = text;
      tile.append(img);
      if (src === cover) {
        tile.classList.add('on');
        tile.append(Object.assign(document.createElement('span'), { className: 'media-current', textContent: t('media.current') }));
      }
      return tile;
    }),
  );
  $('#media-modal').hidden = false;
  return undefined;
}

const closeMedia = () => ($('#media-modal').hidden = true);

$('#media-modal').addEventListener('click', (e) => {
  if (e.target === e.currentTarget || e.target.closest('[data-media="close"]')) return closeMedia();
  if (e.target.closest('[data-media="upload"]')) {
    closeMedia();
    return pickFile();
  }
  const tile = e.target.closest('.media-tile');
  if (tile) {
    setCover(tile.dataset.src);
    closeMedia();
  }
  return undefined;
});
addEventListener('keydown', (e) => e.key === 'Escape' && !$('#media-modal').hidden && closeMedia());

$('#cover-pick').addEventListener('click', pickCover);
$('#cover-acts').addEventListener('click', async (e) => {
  const act = e.target.closest('[data-cover]')?.dataset.cover;
  if (!act || !cover) return;
  if (act === 'remove') return setCover(null);
  if (act === 'replace') return pickCover();
  if (act === 'crop') {
    const blob = await openCropper(displaySrc(cover));
    if (blob) setCover(addPending(newImagePath(), blob));
  }
  return undefined;
});

// ---------- Saving ----------

export function collect() {
  const date = $('#f-date').value;
  const keepTime = state.current.date && fmtDateInput(state.current.date) === date;
  const extra = collectFields({ ...state.current.extra });
  // Assigning to a field that is already there keeps its place in the frontmatter
  if (coverField()) {
    if (cover) extra[coverField()] = cover;
    else delete extra[coverField()];
  }
  // Only a table of contents turned off is written down; on is what every article is by default
  if (CONFIG.toc) {
    if ($('#f-toc').checked) delete extra.toc;
    else extra.toc = false;
  }
  return {
    ...state.current,
    extra,
    title: $('#f-title').value.trim(),
    description: $('#f-desc').value.trim(),
    tags: [...tags],
    // When only the date changed, store midday UTC so every zone within ±11 hours shows that day
    date: keepTime ? state.current.date : new Date(`${date}T12:00:00Z`).toISOString(),
    // Blocks nobody changed are written as the file had them, not as the editor would spell them
    body: keepAsWritten(state.current.body, toMarkdown()),
  };
}

function validate(a) {
  if (!a.title) return t('validate.title');
  if (!a.body.trim()) return t('validate.body');
  const externalImage = new RegExp(`!\\[[^\\]]*\\]\\((?!${CONFIG.media.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/)[^)]+\\)`);
  if (externalImage.test(a.body)) return t('validate.externalImage');
  // A draft can be saved half filled in; what goes on the site has to have what the site expects
  const gaps = a.draft ? [] : missingFields(formFields(), a.extra);
  if (gaps.length) {
    markMissing(gaps);
    return t('validate.required', { fields: new Intl.ListFormat(getLocale(), { type: 'conjunction' }).format(gaps.map(fieldLabel)) });
  }
  // min and max hold for what is published; the arrows keep to them, typing doesn't
  const off = a.draft ? null : formFields().find((f) => outOfRange(f, a.extra?.[f.name]));
  if (off) {
    markMissing([off]);
    const key = off.min === undefined ? 'validate.max' : off.max === undefined ? 'validate.min' : 'validate.between';
    return t(key, { field: fieldLabel(off), min: off.min, max: off.max });
  }
  return null;
}

/** HTML that doesn't close is still worth saving — someone may be halfway through writing it —
 * but not without saying what it does to the page it lands on. */
function confirmHtml(body) {
  const problems = htmlProblems(body);
  if (!problems.length) return true;
  const list = problems.slice(0, 5).map((p) => t(`html.${p.kind}Line`, p));
  return confirm(t('save.htmlConfirm', { list: list.join('\n') }));
}

/** Save. `draft` is the draft state to end up in. Returns whether it worked. */
async function save({ draft, force = false, label = t('save.saving') }) {
  const article = { ...collect(), draft };
  const err = validate(article);
  if (err) {
    toast(err, 'error');
    return false;
  }
  if (!confirmHtml(article.body)) return false;
  const wasLive = state.current.id && !state.current.draft;
  const keyBefore = state.current.id; // a new article is kept under 'new' until it has one
  const images = [];
  for (const [path, p] of pending) {
    if (!p.uploaded && isUsed(article, path)) {
      images.push({ url: path, path: mediaRepoPath(path), bytes: new Uint8Array(await p.blob.arrayBuffer()) });
    }
  }
  // A draft saved as a draft doesn't affect the site, so skip the deployment
  const skipCi = CONFIG.deploy.skipCiForDrafts && draft && !wasLive;
  const action = !state.current.id ? 'create' : draft && wasLive ? 'unpublish' : !draft && !wasLive ? 'publish' : 'update';
  let message = t('commit.article', { verb: t(`verb.${action}`), title: article.title });
  if (restoredFrom) message = t('commit.restored', { message, when: restoredFrom.when, sha: restoredFrom.sha.slice(0, 7) });
  message = `${skipCi ? '[skip ci] ' : ''}${message}`;

  return (
    (await busy(label, async () => {
      try {
        // A new translation has its file name already: the article's id and its language. A new
        // article gets its id now, and the store names it for the language it was written in
        const toSave = { ...article, id: article.id ?? article.target ?? null };
        const languages = languagesOf(CONFIG, COLLECTION);
        const lang = !toSave.id && languages.includes(article.lang) ? article.lang : null;
        delete toSave.target;
        delete toSave.lang;
        const r = await store.saveArticle(toSave, { baseSha: state.current.sha, images, message, force, lang, languages });
        rememberBody(store, r.sha, r.text);
        for (const img of images) pending.get(img.url).uploaded = true;
        const saved = { ...toSave, id: r.id, sha: r.sha };
        const i = state.articles.findIndex((a) => a.id === r.id);
        if (i >= 0) state.articles[i] = saved;
        else state.articles.unshift(saved);
        state.articles.sort((a, b) => String(b.date).localeCompare(String(a.date)));
        state.current = saved;
        state.dirty = false;
        restoredFrom = null;
        forgetDraft(keyBefore);
        if (saved.id !== keyBefore) forgetDraft(saved.id);
        rememberOpen(saved.id);
        updateBar();
        renderList();
        // Locally there is no site to wait for, so the usual "it will be live in a minute" is wrong
        toast(store.local ? t('done.local') : skipCi ? t('save.draftSaved') : t(`done.${action}`));
        if (store.local) showLocalSave(r);
        else if (!skipCi) watchDeploy(r.commit);
        return true;
      } catch (e) {
        if (e instanceof ConflictError) {
          resolveConflict(e.theirs, draft);
          return false;
        }
        throw e;
      }
    })) ?? false
  );
}

$('#btn-save').addEventListener('click', () => save({ draft: state.current.draft || !state.current.id }));
$('#btn-publish').addEventListener('click', () => {
  const live = state.current.id && !state.current.draft;
  if (!live && !confirm(t('save.publishConfirm'))) return;
  save({ draft: false, label: live ? t('save.updating') : t('save.publishing') });
});
$('#btn-unpublish').addEventListener('click', () => {
  if (confirm(t('save.unpublishConfirm'))) save({ draft: true, label: t('save.unpublishing') });
});
$('#btn-delete').addEventListener('click', async () => {
  if (!confirm(t('save.deleteConfirm', { title: state.current.title || t('list.untitled') }))) return;
  await busy(t('save.deleting'), async () => {
    await store.saveArticle(state.current, { baseSha: state.current.sha, deleteArticle: true, message: `${CONFIG.deploy.skipCiForDrafts ? '[skip ci] ' : ''}${t('commit.delete', { title: state.current.title })}` });
    state.articles = state.articles.filter((a) => a.id !== state.current.id);
    forgetDraft(state.current.id);
    showNothing();
    renderList();
    toast(t('save.deleted'));
  });
});

function resolveConflict(theirs, draft) {
  const modal = $('#conflict-modal');
  $('#conflict-text').textContent = theirs ? t('conflict.theirsText', { title: theirs.title }) : t('conflict.deletedText');
  modal.querySelector('[data-conflict="theirs"]').hidden = !theirs;
  modal.hidden = false;
  modal.onclick = (e) => {
    const b = e.target.closest('[data-conflict]');
    if (!b) return;
    modal.hidden = true;
    if (b.dataset.conflict === 'theirs') {
      const i = state.articles.findIndex((a) => a.id === theirs.id);
      if (i >= 0) state.articles[i] = theirs;
      state.dirty = false;
      load(theirs);
    } else if (b.dataset.conflict === 'mine') {
      save({ draft, force: true });
    }
  };
}

// ---------- Status bar ----------

// ---------- Languages ----------
//
// Above the title, every language the collection has: the one open, the others this article has —
// a click opens them — and the ones it doesn't, which start a translation. A new translation is
// an article like any other until it is saved; then it is <id>.<lang>.md next to the others.
// A new article has no other versions yet: there a click only says which language it is written
// in, so an article in one language need not be in the first.
//
// A translation keeps which version of its source it was made from (translatedFrom). When the
// source's words change it says so, and shows what changed, until whoever updates it says it is up
// to date again.


function renderLangs(langs) {
  const box = $('#langs');
  const here = whereIs(state.current, langs);
  box.hidden = !langs.length || !here;
  $('#tags-source').hidden = true;
  $('#translation-note').hidden = true;
  if (box.hidden) return;
  if (here.id === null) {
    box.replaceChildren(
      ...langs.map((l) => {
        const on = l === here.lang;
        const b = Object.assign(document.createElement('button'), { type: 'button', className: `lang${on ? ' on' : ''}`, textContent: languageName(l) });
        b.dataset.lang = l;
        b.title = t(on ? 'lang.new' : 'lang.writeIn', { name: languageName(l) });
        if (on) b.setAttribute('aria-current', 'true');
        return b;
      }),
    );
    return;
  }
  const versions = Object.fromEntries(state.articles.map((a) => [a.id, a]));
  // The open one as it is on screen, so marking it up to date shows before it is saved
  const byLang = Object.fromEntries(langs.map((l) => [l, l === here.lang ? state.current : versions[idIn(here.id, l, langs)]]).filter(([, v]) => v));
  const outdated = outdatedOf(byLang);
  if (outdated.includes(here.lang)) {
    const from = translatedFrom(state.current);
    $('#translation-note-text').textContent = t('lang.outdated', { name: languageName(from.lang) });
    $('#translation-note').hidden = false;
    // What changed is read when asked for, once for each pair of versions
    const key = `${here.id}:${from.sha}:${byLang[from.lang].sha}`;
    if ($('#translation-diff').dataset.key !== key) {
      $('#translation-diff').dataset.key = key;
      $('#translation-diff').open = false;
      $('#translation-diff-body').replaceChildren();
    }
  }
  // Tags are each language's own words; a translation is shown the original's, to tag it alike
  const original = langs.filter((l) => l !== here.lang).map((l) => [l, versions[idIn(here.id, l, langs)]]).find(([, v]) => v?.tags.length);
  if (original && here.lang !== langs[0]) {
    $('#tags-source').textContent = t('lang.sourceTags', { name: languageName(original[0]), tags: original[1].tags.join(t('lang.tagSep')) });
    $('#tags-source').hidden = false;
  }
  box.replaceChildren(
    ...langs.map((l) => {
      const v = versions[idIn(here.id, l, langs)];
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.lang = l;
      const on = l === here.lang;
      const old = outdated.includes(l);
      b.className = `lang${on ? ' on' : ''}${v || on ? '' : ' missing'}${v?.draft ? ' draft' : ''}${old ? ' outdated' : ''}`;
      b.textContent = v || on ? languageName(l) : t('lang.add', { name: languageName(l) });
      b.title = t(old ? 'lang.hasOutdated' : v ? (v.draft ? 'lang.hasDraft' : 'lang.has') : on ? 'lang.new' : 'lang.addHint', { name: languageName(l) });
      if (on) b.setAttribute('aria-current', 'true');
      return b;
    }),
  );
}

$('#langs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-lang]');
  if (!b || b.classList.contains('on')) return;
  const langs = languagesOf(CONFIG, COLLECTION);
  const here = whereIs(state.current, langs);
  if (here.id === null) {
    // A new article: the same article, now in that language
    state.current.lang = b.dataset.lang;
    markDirty();
    renderList();
    return;
  }
  const id = idIn(here.id, b.dataset.lang, langs);
  if (state.articles.some((a) => a.id === id)) return openArticle(id);
  if (!confirmDiscard()) return;
  // Started from the version that was open, or, from a new translation, from the saved one it is of
  const source = state.articles.find((a) => a.id === state.current.id) ?? state.articles.find((a) => splitName(a.id, langs).id === here.id);
  load(newTranslation(source, id, coverField(), langs));
  $('#f-title').focus();
});

/** The source of the open translation, as it is now, and its id. */
function sourceOf() {
  const langs = languagesOf(CONFIG, COLLECTION);
  const from = translatedFrom(state.current);
  const id = idIn(whereIs(state.current, langs).id, from.lang, langs);
  return { from, id, source: state.articles.find((a) => a.id === id) };
}

// Up to date with the source as it is now; saved with the rest
$('#mark-current').addEventListener('click', () => {
  const { from, source } = sourceOf();
  state.current.extra = { ...state.current.extra, translatedFrom: translationOf(from.lang, source) };
  markDirty();
});

// The source as it was translated, from git, against the source now: only the lines that changed
$('#translation-diff').addEventListener('toggle', async () => {
  const box = $('#translation-diff');
  const out = $('#translation-diff-body');
  if (!box.open || out.childNodes.length) return;
  const key = box.dataset.key;
  const { from, id, source } = sourceOf();
  out.textContent = t('lang.diffLoading');
  const then = await store.readBlob(id, from.sha).catch(() => null);
  if (box.dataset.key !== key) return; // another article or version by now
  if (then === null) {
    out.textContent = t('lang.diffMissing');
    return;
  }
  const kind = { '-': 'del', '+': 'add', ' ': 'same', '…': 'gap' };
  out.replaceChildren(
    ...changesOnly(lineDiff(wordsOf(parseArticle(id, then)), wordsOf(source))).map((d) =>
      Object.assign(document.createElement('div'), { className: `diff-line ${kind[d.op]}`, textContent: d.op === '…' ? '…' : `${d.op} ${d.text}` }),
    ),
  );
});

/** Put the open article's language on the boxes that hold its words. The interface is in one
 * language and the article may be in another — a Japanese article in a Chinese interface — and a
 * font for the one draws some characters of the other wrong; with `lang` there, app.css picks a font
 * for the article's language. Labels and buttons stay in the interface's. */
function markLanguage(langs) {
  const lang = whereIs(state.current, langs)?.lang;
  const boxes = [$('#f-title'), $('#f-desc'), $('#body'), $('#tags'), ...document.querySelectorAll('#fields-grid .field-text :is(input, textarea)')];
  for (const el of boxes) {
    if (lang) el.lang = lang;
    else el.removeAttribute('lang');
  }
}

/** The article's address on the site: `url` for the first language (or the only one), `urls` for
 * each of the others. Null for a language with no address there. */
function liveUrl(where, langs) {
  const first = where.lang === null || where.lang === langs[0];
  const path = COLLECTION.urls?.[where.lang] ?? (first ? COLLECTION.url : null);
  return path ? CONFIG.siteUrl + path.replace('{id}', where.id) : null;
}

export function updateBar() {
  const a = state.current;
  const has = Boolean(a);
  $('#btn-save').hidden = !has || (a.id && !a.draft); // a published article only offers Update
  $('#btn-publish').hidden = !has;
  $('#btn-preview').hidden = !has || !COLLECTION.preview;
  $('#btn-history').hidden = !has || !a.id;
  $('#btn-unpublish').hidden = !has || !a.id || a.draft;
  $('#btn-delete').hidden = !has || !a.id || !a.draft;
  const langs = has ? languagesOf(CONFIG, COLLECTION) : [];
  renderLangs(langs);
  markLanguage(langs);
  const where = a?.id ? splitName(a.id, langs) : null;
  const liveHref = has && a.id && !a.draft ? liveUrl(where, langs) : null;
  $('#view-live').hidden = !liveHref;
  if (!has) {
    $('#status').textContent = '';
    return;
  }
  const live = a.id && !a.draft;
  $('#btn-publish').textContent = live ? t('bar.update') : t('bar.publish');
  $('#btn-publish').disabled = live && !state.dirty;
  if (liveHref) $('#view-live').href = liveHref;
  const s = $('#status');
  s.className = `status ${live ? 'live' : 'draft'}`;
  const target = a.target ? splitName(a.target, langs).lang : null;
  s.textContent = !a.id ? (target ? t('status.newTranslation', { name: languageName(target) }) : t('status.new')) : live ? t('status.live') : t('status.draft');
  if (state.dirty) s.textContent += ` · ${t('status.unsaved')}`;
}

let deployTimer;
/** Locally there is no deployment to wait for: what there is to say is whether the save became a
 * commit, and when it didn't, why. */
function showLocalSave({ commit, why }) {
  const el = $('#deploy');
  el.hidden = false;
  el.className = commit ? 'deploy ok' : 'deploy pending';
  el.textContent = commit ? t('deploy.committed', { sha: commit.slice(0, 7) }) : t('deploy.written');
  el.title = commit ? t('deploy.pushHint') : t(why === 'busy' ? 'deploy.repoBusy' : 'deploy.notCommitted');
}

function watchDeploy(commit) {
  clearTimeout(deployTimer);
  const el = $('#deploy');
  el.hidden = false;
  el.className = 'deploy pending';
  el.textContent = t('deploy.pending');
  const started = Date.now();
  const tick = async () => {
    let s = 'pending';
    try {
      s = await store.deployStatus(commit);
    } catch {
      //
    }
    if (s === 'success') {
      el.className = 'deploy ok';
      el.innerHTML = icons.check;
      el.append(t('deploy.success'));
      deployTimer = setTimeout(() => (el.hidden = true), 8000);
    } else if (s === 'failure') {
      el.className = 'deploy fail';
      el.textContent = t('deploy.failure');
    } else if (s === 'superseded') {
      el.hidden = true; // superseded by a later save, which shows its own progress
    } else if (Date.now() - started < 10 * 60_000) {
      deployTimer = setTimeout(tick, 6000);
    } else {
      el.hidden = true;
    }
  };
  deployTimer = setTimeout(tick, 8000);
}

// ---------- Form fields ----------

for (const id of ['#f-title', '#f-date', '#f-desc', '#f-toc']) $(id).addEventListener('input', markDirty);
$('#f-title').addEventListener('input', autosizeTitle);
$('#f-title').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    editor.commands.focus('start');
  }
});

function updateDescHint() {
  const n = $('#f-desc').value.trim().length;
  $('#desc-hint').textContent = n ? t('doc.descCount', { n }) : t('doc.descAuto');
}
$('#f-desc').addEventListener('input', updateDescHint);

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && state.current) {
    e.preventDefault();
    const live = state.current.id && !state.current.draft;
    save({ draft: !live, label: live ? t('save.updating') : t('save.saving') });
  }
});

on('relabel', () => {
  renderTags();
  updateBar();
  updateDescHint();
  relabelFields();
  $('#toc-item').hidden = !CONFIG?.toc;
  $('#toc-item').title = t('doc.tocHint', { n: CONFIG?.toc?.minHeadings ?? 3 });
});
