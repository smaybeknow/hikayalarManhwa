import { categories } from './data/categories.js';
import { stories } from './data/stories.js';
import { quizTopics } from './data/quizzes.js';
import { games } from './data/games.js';
import { badges } from './data/badges.js';
import { translations, supportedLanguages } from './data/translations.js';

const app = document.querySelector('#app');

const storage = {
  get(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
};

const settings = {
  language: supportedLanguages.includes(storage.get('nurly:language', 'kk')) ? storage.get('nurly:language', 'kk') : 'kk',
  theme: ['day', 'night'].includes(storage.get('nurly:theme', 'day')) ? storage.get('nurly:theme', 'day') : 'day'
};

const uiState = {
  filters: { search: '', category: 'all', age: 'all' }, reader: {}, quizSessions: {}, gameSessions: {}, toastTimer: null
};

const escapeHtml = (value = '') => String(value)
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');

// localize(value): мәтін string болса сол күйінде қалады; {kk, ru} болса ағымдағы тілді алады.
function localize(value, lang = settings.language) {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map((item) => localize(item, lang));
  if (typeof value === 'object') return value[lang] ?? value.kk ?? value.ru ?? '';
  return String(value);
}

function getT() { return translations[settings.language] || translations.kk; }
function categoryById(id) { return categories.find((item) => item.id === id); }
function storyById(id) { return stories.find((item) => item.id === id); }

function applyPreferences() {
  const t = getT();
  document.documentElement.lang = settings.language;
  document.documentElement.dataset.theme = settings.theme;
  document.title = `${t.siteName} — ${settings.language === 'ru' ? 'мир манхва-историй' : 'манхва хикаялар әлемі'}`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', t.siteDescription);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'night' ? '#0d1d22' : '#f7f1e7');
  const skip = document.querySelector('.skip-link');
  if (skip) skip.textContent = t.skip;
}
applyPreferences();

function getRoute() {
  const raw = location.hash.replace(/^#\/?/, '') || '';
  const [pathPart, queryPart = ''] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  return { page: segments[0] || 'home', id: segments[1] || null, query: new URLSearchParams(queryPart) };
}

function getFavorites() { return storage.get('nurly:favorites', []); }
function isFavorite(id) { return getFavorites().includes(id); }
function toggleFavorite(id) {
  const t = getT();
  const list = getFavorites();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  storage.set('nurly:favorites', next);
  showToast(next.includes(id) ? t.favoriteAdded : t.favoriteRemoved);
}

function getReadingProgress() { return storage.get('nurly:readingProgress', {}); }
function saveReadingProgress(storyId, pageIndex) {
  const progress = getReadingProgress();
  progress[storyId] = { page: pageIndex, updatedAt: Date.now() };
  storage.set('nurly:readingProgress', progress);
}
function clearReadingProgress(storyId) { const p = getReadingProgress(); delete p[storyId]; storage.set('nurly:readingProgress', p); }

function markStoryComplete(storyId) {
  const t = getT();
  const completed = storage.get('nurly:completedStories', []);
  if (!completed.includes(storyId)) {
    completed.push(storyId); storage.set('nurly:completedStories', completed); showToast(t.storyCompleteToast);
  }
  clearReadingProgress(storyId); unlockBadges();
}

function markQuizComplete(key, score, total) {
  const completed = storage.get('nurly:quizCompletions', {});
  if (!completed[key]) {
    completed[key] = { score, total, completedAt: Date.now() }; storage.set('nurly:quizCompletions', completed);
    if (score === total) {
      const perfect = storage.get('nurly:perfectQuizzes', []);
      if (!perfect.includes(key)) { perfect.push(key); storage.set('nurly:perfectQuizzes', perfect); }
    }
    unlockBadges();
  }
}

function getStats() {
  return {
    completedStories: storage.get('nurly:completedStories', []).length,
    completedQuizzes: Object.keys(storage.get('nurly:quizCompletions', {})).length,
    perfectQuizzes: storage.get('nurly:perfectQuizzes', []).length
  };
}

function unlockBadges() {
  const t = getT(); const unlocked = storage.get('nurly:badges', []); const stats = getStats(); let changed = false;
  badges.forEach((badge) => {
    if (!unlocked.includes(badge.id) && badge.condition(stats)) {
      unlocked.push(badge.id); changed = true;
      setTimeout(() => showToast(`${t.newBadge}: ${localize(badge.title)} ✦`), 220);
    }
  });
  if (changed) storage.set('nurly:badges', unlocked);
}

function showToast(message) {
  let toast = document.querySelector('.toast');
  if (!toast) { toast = document.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); document.body.appendChild(toast); }
  toast.textContent = message; toast.classList.add('show'); clearTimeout(uiState.toastTimer);
  uiState.toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function SettingsControls() {
  const t = getT();
  return `<div class="settings-controls">
    <div class="language-switch" role="group" aria-label="${escapeHtml(t.aria.language)}">
      ${supportedLanguages.map((lang) => `<button class="lang-btn ${settings.language === lang ? 'active' : ''}" data-language="${lang}" aria-pressed="${settings.language === lang}">${escapeHtml(t.language[lang])}</button>`).join('')}
    </div>
    <button class="icon-btn theme-btn" data-theme-toggle aria-label="${escapeHtml(t.aria.theme)}" title="${escapeHtml(settings.theme === 'day' ? t.theme.night : t.theme.day)}"><span aria-hidden="true">${settings.theme === 'day' ? '☾' : '☀'}</span></button>
  </div>`;
}

function Header(activePage) {
  const t = getT();
  const nav = [['home', t.nav.home, '#/'], ['stories', t.nav.stories, '#/stories'], ['quiz', t.nav.quiz, '#/quiz'], ['games', t.nav.games, '#/games'], ['favorites', t.nav.favorites, '#/favorites']];
  const links = nav.map(([id,label,href]) => `<a class="nav-link ${activePage === id ? 'active' : ''}" href="${href}">${escapeHtml(label)}</a>`).join('');
  return `<header class="site-header"><div class="shell header-inner">
    <a class="brand" href="#/" aria-label="${escapeHtml(t.siteName)}"><span class="brand-mark" aria-hidden="true">☾</span><span>${escapeHtml(t.siteName)}</span></a>
    <nav class="desktop-nav" aria-label="${escapeHtml(t.aria.mainNav)}">${links}</nav>
    <div class="header-actions">${SettingsControls()}<a class="icon-btn header-favorite" href="#/favorites" aria-label="${escapeHtml(t.aria.favorites)}">♡</a><button class="icon-btn menu-btn" id="menuBtn" aria-expanded="false" aria-controls="mobileMenu" aria-label="${escapeHtml(t.aria.openMenu)}">☰</button></div>
  </div><nav class="mobile-menu" id="mobileMenu" aria-label="${escapeHtml(t.aria.mobileNav)}">${links}</nav></header>`;
}

function Footer() { const t=getT(); return `<footer class="footer"><div class="shell footer-inner"><div><strong>${escapeHtml(t.siteName)}</strong><br><span>${escapeHtml(t.footer)}</span></div><span>${escapeHtml(t.footerWish)}</span></div></footer>`; }
function Layout(activePage, content) { return `${Header(activePage)}<main id="main" class="page-shell">${content}</main>${Footer()}`; }

function Hero() { const t=getT(); return `<section class="hero shell"><div class="hero-card"><div class="hero-orbit orbit-a"></div><div class="hero-orbit orbit-b"></div><div class="hero-content"><span class="hero-kicker">${escapeHtml(t.heroKicker)}</span><h1>${escapeHtml(t.heroTitle)}</h1><p>${escapeHtml(t.heroText)}</p><div class="hero-actions"><a class="btn btn-primary" href="#/stories">${escapeHtml(t.readStories)} <span aria-hidden="true">→</span></a><a class="btn btn-ghost" href="#/quiz">${escapeHtml(t.playQuiz)}</a></div></div></div></section>`; }

function CategoryCard(category) { return `<a class="category-card accent-${escapeHtml(category.accent)}" href="#/stories?category=${encodeURIComponent(category.id)}"><div class="category-icon" aria-hidden="true">${escapeHtml(category.icon)}</div><h3>${escapeHtml(localize(category.title))}</h3><p>${escapeHtml(localize(category.description))}</p></a>`; }

function StoryCard(story) {
  const t=getT(); const category=categoryById(story.category); const title=localize(story.title); const badge=localize(story.badge);
  return `<article class="story-card" data-story-card="${escapeHtml(story.id)}">
    <button class="favorite-btn ${isFavorite(story.id)?'active':''}" data-favorite="${escapeHtml(story.id)}" aria-label="${escapeHtml(isFavorite(story.id)?t.aria.removeFavorite:t.aria.addFavorite)}">${isFavorite(story.id)?'♥':'♡'}</button>
    <a class="story-cover-link" href="#/story/${encodeURIComponent(story.id)}" aria-label="${escapeHtml(title)}"><img class="story-cover" src="${escapeHtml(story.cover)}" ${story.coverSrcSet?`srcset="${escapeHtml(story.coverSrcSet)}" sizes="(min-width:900px) 33vw,(min-width:640px) 50vw,100vw"`:''} alt="${escapeHtml(title)}" loading="lazy" width="800" height="500"></a>
    <div class="story-body"><div class="story-meta"><span>${escapeHtml(category?localize(category.title):story.category)}</span><span>•</span><span>${escapeHtml(localize(story.readingTime))}</span>${story.age?`<span>•</span><span>${escapeHtml(story.age)}</span>`:''}</div>
    <h3 class="story-title"><a href="#/story/${encodeURIComponent(story.id)}">${escapeHtml(title)}</a></h3><p class="story-desc">${escapeHtml(localize(story.description))}</p>
    <div class="story-bottom">${badge?`<span class="badge-pill">✦ ${escapeHtml(badge)}</span>`:'<span></span>'}<a class="btn btn-soft" href="#/story/${encodeURIComponent(story.id)}">${escapeHtml(t.storyRead)}</a></div></div></article>`;
}
function StoryGrid(items, extraClass='') { const t=getT(); return items.length?`<div class="story-grid ${extraClass}">${items.map(StoryCard).join('')}</div>`:`<div class="empty-state">${escapeHtml(t.emptyStories)}</div>`; }

function ContinueReading() {
  const t=getT(); const progress=getReadingProgress();
  const items=Object.entries(progress).map(([id,v])=>({story:storyById(id),...v})).filter((x)=>x.story&&x.page<x.story.pages.length).sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,3);
  if(!items.length) return '';
  return `<section class="section shell"><div class="section-head"><div><p class="eyebrow">${escapeHtml(t.savedProgress)}</p><h2>${escapeHtml(t.continueReading)}</h2></div></div><div class="feature-row">${items.map(({story,page})=>{const percent=Math.round(((page+1)/story.pages.length)*100);return `<a class="continue-card" href="#/story/${encodeURIComponent(story.id)}"><img src="${escapeHtml(story.cover)}" alt="" loading="lazy" width="192" height="160"><div><h3>${escapeHtml(localize(story.title))}</h3><p>${page+1} / ${story.pages.length} ${escapeHtml(t.pageWord)}</p><div class="mini-progress" aria-label="${percent}% ${escapeHtml(t.readPercent)}"><span style="width:${percent}%"></span></div></div></a>`;}).join('')}</div></section>`;
}

function AchievementBadge(badge, unlocked) { const t=getT(); return `<article class="achievement ${unlocked?'':'locked'}"><span class="achievement-state">${escapeHtml(unlocked?t.unlocked:t.locked)}</span><div class="achievement-icon" aria-hidden="true">${escapeHtml(badge.icon)}</div><h3>${escapeHtml(localize(badge.title))}</h3><p>${escapeHtml(localize(badge.description))}</p></article>`; }
function AchievementSection() { const t=getT(); unlockBadges(); const unlocked=storage.get('nurly:badges',[]); return `<section class="section shell"><div class="section-head"><div><p class="eyebrow">${escapeHtml(t.achievementEyebrow)}</p><h2>${escapeHtml(t.achievements)}</h2></div></div><div class="achievement-grid">${badges.map((b)=>AchievementBadge(b,unlocked.includes(b.id))).join('')}</div></section>`; }

function HomePage() {
  const t=getT(); const featured=stories.filter(s=>s.featured).slice(0,3); const newer=stories.filter(s=>s.isNew).slice(0,3);
  return Layout('home', `${Hero()}${ContinueReading()}
    <section class="section shell"><div class="section-head"><div><p class="eyebrow">${escapeHtml(t.categoryEyebrow)}</p><h2>${escapeHtml(t.categories)}</h2></div><a class="muted" href="#/stories">${escapeHtml(t.viewAll)}</a></div><div class="category-grid">${categories.map(CategoryCard).join('')}</div></section>
    <section class="section shell"><div class="section-head"><div><p class="eyebrow">${escapeHtml(t.featuredEyebrow)}</p><h2>${escapeHtml(t.featured)}</h2></div></div>${StoryGrid(featured,'featured-grid')}</section>
    <section class="section shell"><div class="section-head"><div><p class="eyebrow">${escapeHtml(t.newEyebrow)}</p><h2>${escapeHtml(t.newStories)}</h2></div></div>${StoryGrid(newer)}</section>
    <section class="section shell"><div class="portal-grid"><a class="portal-card quiz" href="#/quiz"><span class="portal-icon" aria-hidden="true">✦</span><div><p class="eyebrow">${escapeHtml(t.portalQuizEyebrow)}</p><h3>${escapeHtml(t.portalQuizTitle)}</h3><p>${escapeHtml(t.portalQuizText)}</p></div><span class="btn btn-brand">${escapeHtml(t.portalQuizButton)}</span></a><a class="portal-card game" href="#/games"><span class="portal-icon" aria-hidden="true">❋</span><div><p class="eyebrow">${escapeHtml(t.portalGameEyebrow)}</p><h3>${escapeHtml(t.portalGameTitle)}</h3><p>${escapeHtml(t.portalGameText)}</p></div><span class="btn btn-brand">${escapeHtml(t.portalGameButton)}</span></a></div></section>${AchievementSection()}`);
}

function filterStories() {
  const locale=settings.language==='ru'?'ru':'kk'; const search=uiState.filters.search.trim().toLocaleLowerCase(locale);
  return stories.filter((story)=>{
    const hay=`${localize(story.title)} ${localize(story.description)}`.toLocaleLowerCase(locale);
    return (!search||hay.includes(search))&&(uiState.filters.category==='all'||story.category===uiState.filters.category)&&(uiState.filters.age==='all'||story.age===uiState.filters.age);
  });
}

function StoriesPage(route) {
  const t=getT(); uiState.filters.category=route.query.get('category')||uiState.filters.category||'all'; const ages=[...new Set(stories.map(s=>s.age).filter(Boolean))];
  return Layout('stories', `<section class="page-hero shell"><p class="eyebrow">${escapeHtml(t.storiesEyebrow)}</p><h1 class="page-title">${escapeHtml(t.storiesTitle)}</h1><p>${escapeHtml(t.storiesIntro)}</p><div class="filters" aria-label="${escapeHtml(t.filtersLabel)}"><label class="search-wrap"><span class="search-icon" aria-hidden="true">⌕</span><input id="storySearch" class="field" type="search" value="${escapeHtml(uiState.filters.search)}" placeholder="${escapeHtml(t.searchPlaceholder)}" aria-label="${escapeHtml(t.aria.storySearch)}"></label><select id="categoryFilter" class="field" aria-label="${escapeHtml(t.aria.categoryFilter)}"><option value="all">${escapeHtml(t.allCategories)}</option>${categories.map(c=>`<option value="${escapeHtml(c.id)}" ${uiState.filters.category===c.id?'selected':''}>${escapeHtml(localize(c.title))}</option>`).join('')}</select><select id="ageFilter" class="field" aria-label="${escapeHtml(t.aria.ageFilter)}"><option value="all">${escapeHtml(t.allAges)}</option>${ages.map(age=>`<option value="${escapeHtml(age)}" ${uiState.filters.age===age?'selected':''}>${escapeHtml(age)}</option>`).join('')}</select></div></section><section class="section-tight shell"><div id="filteredStories">${StoryGrid(filterStories())}</div></section>`);
}

function FavoritesPage() { const t=getT(); const items=getFavorites().map(storyById).filter(Boolean); return Layout('favorites', `<section class="page-hero shell"><p class="eyebrow">${escapeHtml(t.favoritesEyebrow)}</p><h1 class="page-title">${escapeHtml(t.favoritesTitle)}</h1><p>${escapeHtml(t.favoritesIntro)}</p></section><section class="section-tight shell">${items.length?StoryGrid(items):`<div class="empty-state">${escapeHtml(t.noFavorites)}<br><br><a class="btn btn-brand" href="#/stories">${escapeHtml(t.chooseStory)}</a></div>`}</section>`); }

function QuizPage() { const t=getT(); return Layout('quiz', `<section class="page-hero shell"><p class="eyebrow">${escapeHtml(t.quizEyebrow)}</p><h1 class="page-title">${escapeHtml(t.quizTitle)}</h1><p>${escapeHtml(t.quizIntro)}</p></section><section class="section-tight shell"><div class="quiz-topic-grid">${quizTopics.map(topic=>`<article class="quiz-topic"><div class="topic-icon" aria-hidden="true">${escapeHtml(topic.icon)}</div><h3>${escapeHtml(localize(topic.title))}</h3><p>${escapeHtml(localize(topic.description))}</p><a class="btn btn-brand" href="#/quiz/${encodeURIComponent(topic.id)}">${escapeHtml(t.start)}</a></article>`).join('')}</div></section>`); }
function getQuizSession(key,total){if(!uiState.quizSessions[key])uiState.quizSessions[key]={index:0,score:0,hadWrong:false,answeredCorrect:false,feedback:'',complete:false,total};return uiState.quizSessions[key];}
function QuizBlock(key,questions,title){const t=getT();if(!questions?.length)return `<div class="quiz-panel"><p class="muted">${escapeHtml(t.noStoryQuiz)}</p></div>`;const s=getQuizSession(key,questions.length);if(s.complete)return `<div class="quiz-panel quiz-score sparkles"><strong>${s.score} / ${questions.length} ${escapeHtml(t.correctSuffix)}</strong><p>${escapeHtml(s.score===questions.length?t.perfectQuiz:t.goodQuiz)}</p><button class="btn btn-soft" data-quiz-restart="${escapeHtml(key)}">${escapeHtml(t.restartQuiz)}</button></div>`;const q=questions[s.index];return `<div class="quiz-panel" data-quiz="${escapeHtml(key)}"><p class="eyebrow">${s.index+1} / ${questions.length} ${escapeHtml(t.questionWord)}</p><h3>${escapeHtml(title)}</h3><p class="quiz-question">${escapeHtml(localize(q.question))}</p><div class="answer-list">${q.answers.map((a,i)=>`<button class="answer-btn" data-quiz-answer="${i}" data-quiz-key="${escapeHtml(key)}" ${s.answeredCorrect?'disabled':''}>${escapeHtml(localize(a))}</button>`).join('')}</div>${s.feedback?`<p class="feedback ${s.answeredCorrect?'sparkles':''}">${escapeHtml(s.feedback)}</p>`:''}${s.answeredCorrect?`<button class="btn btn-brand" style="margin-top:14px" data-quiz-next="${escapeHtml(key)}">${escapeHtml(s.index+1===questions.length?t.seeResult:t.nextQuestion)}</button>`:''}</div>`;}
function QuizTopicPage(id){const t=getT();const topic=quizTopics.find(x=>x.id===id);if(!topic)return NotFoundPage();const key=`topic:${topic.id}`;return Layout('quiz',`<section class="page-hero shell"><a class="muted" href="#/quiz">${escapeHtml(t.backQuiz)}</a><p class="eyebrow" style="margin-top:24px">${escapeHtml(topic.icon)} ${escapeHtml(t.topicQuiz)}</p><h1 class="page-title">${escapeHtml(localize(topic.title))}</h1><p>${escapeHtml(localize(topic.description))}</p></section><section class="section-tight shell" style="max-width:820px">${QuizBlock(key,topic.questions,localize(topic.title))}</section>`);}

function GamesPage(){const t=getT();return Layout('games',`<section class="page-hero shell"><p class="eyebrow">${escapeHtml(t.gamesEyebrow)}</p><h1 class="page-title">${escapeHtml(t.gamesTitle)}</h1><p>${escapeHtml(t.gamesIntro)}</p></section><section class="section-tight shell"><div class="game-grid">${games.map(game=>`<article class="game-card"><div class="game-icon" aria-hidden="true">${escapeHtml(game.icon)}</div><h3>${escapeHtml(localize(game.title))}</h3><p>${escapeHtml(localize(game.description))}</p><a class="btn btn-brand" href="#/games/${encodeURIComponent(game.id)}">${escapeHtml(t.play)}</a></article>`).join('')}</div></section>`);}
function getGameSession(key){if(!uiState.gameSessions[key])uiState.gameSessions[key]={index:0,score:0,feedback:'',correct:false,complete:false};return uiState.gameSessions[key];}
function GamePage(id){const t=getT();const game=games.find(x=>x.id===id);if(!game)return NotFoundPage();const s=getGameSession(game.id);if(s.complete)return Layout('games',`<section class="page-hero shell"><a class="muted" href="#/games">${escapeHtml(t.backGames)}</a><p class="eyebrow" style="margin-top:24px">${escapeHtml(t.gameFinished)}</p><h1 class="page-title">${escapeHtml(t.wellDone)}</h1><p>${s.score} / ${game.rounds.length} ${escapeHtml(t.correctChoices)}</p><button class="btn btn-brand" data-game-restart="${escapeHtml(game.id)}">${escapeHtml(t.restartQuiz)}</button></section>`);const r=game.rounds[s.index];return Layout('games',`<section class="page-hero shell"><a class="muted" href="#/games">${escapeHtml(t.backGames)}</a><p class="eyebrow" style="margin-top:24px">${s.index+1} / ${game.rounds.length} ${escapeHtml(t.situationWord)}</p><h1 class="page-title">${escapeHtml(localize(game.title))}</h1></section><section class="section-tight shell" style="max-width:820px"><div class="game-play"><p class="situation">${escapeHtml(localize(r.situation))}</p><div class="answer-list">${r.answers.map((a,i)=>`<button class="answer-btn" data-game-answer="${i}" data-game-key="${escapeHtml(game.id)}" ${s.correct?'disabled':''}>${escapeHtml(localize(a))}</button>`).join('')}</div>${s.feedback?`<div class="game-result">${escapeHtml(s.feedback)}</div>`:''}${s.correct?`<button class="btn btn-brand" style="margin-top:12px" data-game-next="${escapeHtml(game.id)}">${escapeHtml(s.index+1===game.rounds.length?t.seeResult:t.nextSituation)}</button>`:''}</div></section>`);}

function ProgressBar(index,total){const t=getT();const percent=Math.max(0,Math.min(100,((index+1)/total)*100));return `<div class="reader-progress-wrap"><span class="reader-progress-text">${index+1} / ${total}</span><div class="progress-track" role="progressbar" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="${index+1}" aria-label="${escapeHtml(t.aria.readingProgress)}"><div class="progress-fill" style="width:${percent}%"></div></div></div>`;}
function ReaderControls(index,total){const t=getT();return `<div class="reader-controls"><div class="reader-controls-inner"><button class="btn btn-outline" data-reader-prev ${index===0?'disabled':''}>← ${escapeHtml(t.prev)}</button><button class="btn btn-brand" data-reader-next>${index===total-1?escapeHtml(t.complete):`${escapeHtml(t.next)} →`}</button></div></div>`;}
function LessonCard(text,index){return `<div class="lesson-card"><span>${String(index+1).padStart(2,'0')}</span><div>${escapeHtml(localize(text))}</div></div>`;}
function StoryComplete(story){const t=getT();const quizKey=`story:${story.id}`;return `<div class="complete-card"><div class="complete-icon" aria-hidden="true">✦</div><h2>${escapeHtml(t.complete)}</h2><p>${escapeHtml(t.completedSentenceBefore)}${escapeHtml(localize(story.title))}${escapeHtml(t.completedSentenceAfter)}</p>${story.lessons?.length?`<div class="lessons"><h3>${escapeHtml(t.lessonsTitle)}</h3>${story.lessons.map(LessonCard).join('')}</div>`:''}${story.quiz?.length?QuizBlock(quizKey,story.quiz,t.storyQuizTitle):''}<div class="completion-actions"><a class="btn btn-brand" href="#/stories">${escapeHtml(t.moreStories)}</a><button class="btn btn-soft" data-reader-restart>${escapeHtml(t.reread)}</button></div></div>`;}
function MangaReader(story){const t=getT();const saved=getReadingProgress()[story.id];if(!uiState.reader[story.id])uiState.reader[story.id]={index:Math.min(saved?.page??0,story.pages.length-1),complete:false};const r=uiState.reader[story.id];const pageAudio=story.pageAudio?.[r.index]||story.audio||null;const title=localize(story.title);if(r.complete)return `<div class="reader-page"><div class="reader-topbar"><div class="shell reader-topbar-inner"><a class="icon-btn" href="#/stories" aria-label="${escapeHtml(t.aria.backStories)}">←</a><div class="reader-title-wrap"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(t.readerFinished)}</span></div>${SettingsControls()}</div></div><main class="reader-stage">${StoryComplete(story)}</main></div>`;return `<div class="reader-page"><div class="reader-topbar"><div class="shell reader-topbar-inner"><a class="icon-btn" href="#/stories" aria-label="${escapeHtml(t.aria.backStories)}">←</a><div class="reader-title-wrap"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(t.readerHint)}</span></div><button class="icon-btn ${isFavorite(story.id)?'active':''}" data-favorite="${escapeHtml(story.id)}" aria-label="${escapeHtml(t.aria.favorites)}">${isFavorite(story.id)?'♥':'♡'}</button></div></div><main class="reader-stage" id="readerStage">${ProgressBar(r.index,story.pages.length)}<div class="manga-frame loading" id="mangaFrame" aria-label="${escapeHtml(t.aria.mangaPage)}"><img id="mangaImage" class="manga-page" src="${escapeHtml(story.pages[r.index])}" ${story.pageSrcSets?.[r.index]?`srcset="${escapeHtml(story.pageSrcSets[r.index])}" sizes="(min-width:900px) 900px,100vw"`:''} alt="${escapeHtml(localize(story.pageAlt?.[r.index])||`${title}, ${r.index+1}`)}"draggable="false"></div>${pageAudio?`<div class="audio-wrap"><audio controls preload="metadata" src="${escapeHtml(pageAudio)}">${escapeHtml(t.audioUnsupported)}</audio></div>`:''}</main>${ReaderControls(r.index,story.pages.length)}</div>`;}
function ReaderPage(id){const s=storyById(id);return s?MangaReader(s):NotFoundPage();}
function NotFoundPage(){const t=getT();return Layout('home',`<section class="page-hero shell"><p class="eyebrow">404</p><h1 class="page-title">${escapeHtml(t.notFoundTitle)}</h1><p>${escapeHtml(t.notFoundText)}</p><a class="btn btn-brand" href="#/">${escapeHtml(t.backHome)}</a></section>`);}

function bindCommonEvents(){
  const t=getT(); const menuBtn=document.querySelector('#menuBtn'); const mobileMenu=document.querySelector('#mobileMenu');
  menuBtn?.addEventListener('click',()=>{const open=mobileMenu.classList.toggle('open');menuBtn.setAttribute('aria-expanded',String(open));});
  document.querySelectorAll('[data-favorite]').forEach(btn=>btn.addEventListener('click',(e)=>{e.preventDefault();e.stopPropagation();const id=btn.dataset.favorite;toggleFavorite(id);const active=isFavorite(id);document.querySelectorAll(`[data-favorite="${CSS.escape(id)}"]`).forEach(el=>{el.classList.toggle('active',active);el.textContent=active?'♥':'♡';el.setAttribute('aria-label',active?t.aria.removeFavorite:t.aria.addFavorite);});if(getRoute().page==='favorites'&&!active)renderApp(false);}));
  document.querySelectorAll('[data-language]').forEach(btn=>btn.addEventListener('click',()=>{const lang=btn.dataset.language;if(!supportedLanguages.includes(lang)||lang===settings.language)return;settings.language=lang;storage.set('nurly:language',lang);applyPreferences();renderApp(false);}));
  document.querySelectorAll('[data-theme-toggle]').forEach(btn=>btn.addEventListener('click',()=>{settings.theme=settings.theme==='day'?'night':'day';storage.set('nurly:theme',settings.theme);applyPreferences();renderApp(false);}));
}
function bindStoryFilters(){const search=document.querySelector('#storySearch'),category=document.querySelector('#categoryFilter'),age=document.querySelector('#ageFilter'),output=document.querySelector('#filteredStories');const update=()=>{uiState.filters.search=search?.value||'';uiState.filters.category=category?.value||'all';uiState.filters.age=age?.value||'all';output.innerHTML=StoryGrid(filterStories());bindCommonEvents();};search?.addEventListener('input',update);category?.addEventListener('change',update);age?.addEventListener('change',update);}
function getQuizQuestionsByKey(key){if(key.startsWith('topic:'))return quizTopics.find(x=>`topic:${x.id}`===key)?.questions||[];if(key.startsWith('story:'))return storyById(key.replace('story:',''))?.quiz||[];return[];}
function bindQuizEvents(){const t=getT();document.querySelectorAll('[data-quiz-answer]').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.quizKey,questions=getQuizQuestionsByKey(key),s=getQuizSession(key,questions.length),q=questions[s.index],selected=Number(btn.dataset.quizAnswer);if(selected===q.correctAnswer){if(!s.hadWrong)s.score+=1;s.answeredCorrect=true;s.feedback=localize(q.explanation)||t.correct;}else{s.hadWrong=true;s.feedback=t.tryAgain;}renderApp(false);}));document.querySelectorAll('[data-quiz-next]').forEach(btn=>btn.addEventListener('click',()=>{const key=btn.dataset.quizNext,q=getQuizQuestionsByKey(key),s=getQuizSession(key,q.length);if(s.index+1>=q.length){s.complete=true;markQuizComplete(key,s.score,q.length);}else{s.index+=1;s.hadWrong=false;s.answeredCorrect=false;s.feedback='';}renderApp(false);}));document.querySelectorAll('[data-quiz-restart]').forEach(btn=>btn.addEventListener('click',()=>{delete uiState.quizSessions[btn.dataset.quizRestart];renderApp(false);}));}
function bindGameEvents(){const t=getT();document.querySelectorAll('[data-game-answer]').forEach(btn=>btn.addEventListener('click',()=>{const game=games.find(x=>x.id===btn.dataset.gameKey),s=getGameSession(game.id),round=game.rounds[s.index],selected=Number(btn.dataset.gameAnswer);if(selected===round.correctAnswer){s.correct=true;s.score+=1;s.feedback=localize(round.feedback)||t.gameCorrect;}else{s.feedback=t.gameTryAgain;}renderApp(false);}));document.querySelectorAll('[data-game-next]').forEach(btn=>btn.addEventListener('click',()=>{const game=games.find(x=>x.id===btn.dataset.gameNext),s=getGameSession(game.id);if(s.index+1>=game.rounds.length)s.complete=true;else{s.index+=1;s.correct=false;s.feedback='';}renderApp(false);}));document.querySelectorAll('[data-game-restart]').forEach(btn=>btn.addEventListener('click',()=>{delete uiState.gameSessions[btn.dataset.gameRestart];renderApp(false);}));}
function bindReaderEvents(story){const reader=uiState.reader[story.id],image=document.querySelector('#mangaImage'),frame=document.querySelector('#mangaFrame'); image?.addEventListener('load', () => {
  image.classList.add('loaded');
  frame?.classList.remove('loading');

  const stage = document.querySelector('#readerStage');

  if (stage) {
    const top =
      stage.getBoundingClientRect().top +
      window.scrollY;

    window.scrollTo(0, top);
  }
}); image.classList.ad;if(image?.complete){image.classList.add('loaded');frame?.classList.remove('loading');}const nextSrc=story.pages[reader.index+1];if(nextSrc){const img=new Image();img.src=nextSrc;} const move = (delta) => {
  if (reader.complete) return;

  const next = reader.index + delta;

  if (next < 0) return;

  if (next >= story.pages.length) {
    reader.complete = true;
    markStoryComplete(story.id);
    renderApp(false);

    window.scrollTo(0, 0);
    return;
  }

  reader.index = next;

  saveReadingProgress(story.id, next);

  renderApp(false);

  // Сразу отправляем reader наверх
  requestAnimationFrame(() => {
    const stage = document.querySelector('#readerStage');

    if (stage) {
      const top =
        stage.getBoundingClientRect().top +
        window.scrollY;

      window.scrollTo(0, top);
    }
  });
} ;document.querySelector('[data-reader-next]')?.addEventListener('click',()=>move(1));document.querySelector('[data-reader-prev]')?.addEventListener('click',()=>move(-1));let suppress=0;frame?.addEventListener('click',()=>{if(Date.now()<suppress)return;move(1);});let touchStartX=null;frame?.addEventListener('touchstart',(e)=>{touchStartX=e.changedTouches[0].clientX;},{passive:true});frame?.addEventListener('touchend',(e)=>{if(touchStartX===null)return;const diff=e.changedTouches[0].clientX-touchStartX;touchStartX=null;if(Math.abs(diff)<50)return;suppress=Date.now()+500;diff<0?move(1):move(-1);},{passive:true});window.__readerKeyHandler=(e)=>{if(e.key==='ArrowRight')move(1);if(e.key==='ArrowLeft')move(-1);};document.addEventListener('keydown',window.__readerKeyHandler);document.querySelector('[data-reader-restart]')?.addEventListener('click',()=>{uiState.reader[story.id]={index:0,complete:false};saveReadingProgress(story.id,0);renderApp(false);});}
function cleanupReaderKeyHandler(){if(window.__readerKeyHandler){document.removeEventListener('keydown',window.__readerKeyHandler);window.__readerKeyHandler=null;}}
function bindPageEvents(route){bindCommonEvents();if(route.page==='stories')bindStoryFilters();if(route.page==='quiz'||route.page==='story')bindQuizEvents();if(route.page==='games')bindGameEvents();if(route.page==='story'&&route.id){const s=storyById(route.id);if(s)bindReaderEvents(s);}}
function renderApp(scrollToTop=true){cleanupReaderKeyHandler();applyPreferences();const route=getRoute();let html;switch(route.page){case'home':html=HomePage();break;case'stories':html=StoriesPage(route);break;case'favorites':html=FavoritesPage();break;case'quiz':html=route.id?QuizTopicPage(route.id):QuizPage();break;case'games':html=route.id?GamePage(route.id):GamesPage();break;case'story':html=ReaderPage(route.id);break;default:html=NotFoundPage();}app.innerHTML=html;bindPageEvents(route);if(scrollToTop)window.scrollTo({top:0,behavior:'auto'});}

window.addEventListener('hashchange',()=>renderApp(true));
renderApp(true);
