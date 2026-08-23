# Нұрлы Хикая — V2

Готовый статический сайт для исламских и поучительных манхва-историй. Вторая версия добавляет:

- дневной и ночной режим;
- қазақша / русский интерфейс;
- двуязычный контент;
- сохранение выбранного языка и темы в `localStorage`;
- более заметные, но лёгкие фоновые анимации;
- декоративную CSS-бабочку, звёзды, облака и световые частицы;
- полную совместимость с PNG/JPG/WebP/AVIF/SVG;
- прежние Favorites, Continue Reading, achievements, Quiz, игры и Manga Reader.

## Запуск

Не открывайте сайт через `file://`. Запустите локальный сервер из папки проекта:

```bash
python -m http.server 8080
```

Потом откройте:

```text
http://localhost:8080
```

## Где что менять

```text
islami-hikayalar-manhwa/
├── index.html
├── styles.css                 ← дизайн, дневная/ночная тема, анимации
├── app.js                     ← логика сайта
├── data/
│   ├── stories.js             ← хикаялар, страницы, lessons, story quiz
│   ├── categories.js          ← категории
│   ├── quizzes.js             ← отдельный Quiz
│   ├── games.js               ← игры
│   ├── badges.js              ← достижения
│   └── translations.js        ← все тексты интерфейса KK/RU
└── assets/
    ├── covers/
    └── stories/
```

## Как добавить новую манхву

Создайте папку:

```text
assets/stories/my-story/
```

И положите туда изображения. **PNG работает нормально**:

```text
page-01.png
page-02.png
page-03.png
page-04.png
```

В `data/stories.js` добавьте объект:

```js
{
  id: 'my-story',
  category: 'lessons',

  title: {
    kk: 'Менің хикаям',
    ru: 'Моя история'
  },

  description: {
    kk: 'Қысқа сипаттама.',
    ru: 'Короткое описание.'
  },

  cover: './assets/covers/my-story.png',
  age: '8+',
  readingTime: { kk: '5 мин', ru: '5 мин' },
  badge: { kk: 'Жаңа', ru: 'Новое' },
  featured: false,
  isNew: true,

  pages: [
    './assets/stories/my-story/page-01.png',
    './assets/stories/my-story/page-02.png',
    './assets/stories/my-story/page-03.png',
    './assets/stories/my-story/page-04.png'
  ],

  pageAlt: [
    { kk: 'Бірінші бет', ru: 'Первая страница' },
    { kk: 'Екінші бет', ru: 'Вторая страница' }
  ],

  lessons: [
    { kk: 'Бірінші сабақ.', ru: 'Первый урок.' }
  ],

  quiz: []
}
```

### Если русского перевода пока нет

Можно оставить старый простой формат:

```js
title: 'Менің хикаям',
description: 'Қазақша сипаттама.'
```

Сайт не сломается. В русском режиме он покажет казахский текст как fallback. Позже можно заменить строку на:

```js
title: {
  kk: 'Менің хикаям',
  ru: 'Моя история'
}
```

## Как добавить категорию

Откройте `data/categories.js` и добавьте:

```js
{
  id: 'new-category',
  title: {
    kk: 'Жаңа категория',
    ru: 'Новая категория'
  },
  description: {
    kk: 'Сипаттама',
    ru: 'Описание'
  },
  icon: '✦',
  accent: 'gold'
}
```

После этого используйте `category: 'new-category'` в хикаялар.

## Как добавить Quiz к истории

Внутри нужной story:

```js
quiz: [
  {
    question: {
      kk: 'Сұрақ?',
      ru: 'Вопрос?'
    },
    answers: [
      { kk: 'Жауап 1', ru: 'Ответ 1' },
      { kk: 'Жауап 2', ru: 'Ответ 2' }
    ],
    correctAnswer: 1,
    explanation: {
      kk: 'Дұрыс!',
      ru: 'Правильно!'
    }
  }
]
```

`correctAnswer` начинается с нуля:

- `0` — первый ответ;
- `1` — второй;
- `2` — третий.

## Как поменять обложку

Положите новый файл в `assets/covers/` и поменяйте только путь:

```js
cover: './assets/covers/my-new-cover.png'
```

## Как удалить story

В `data/stories.js` удалите весь объект истории от `{` до соответствующего `}` с запятой.

## Как изменить игру

Откройте `data/games.js`. Ситуации, варианты ответов и feedback находятся в `rounds`.

## Как изменить тексты интерфейса

Откройте:

```text
data/translations.js
```

Там отдельно находятся `kk` и `ru`. Можно менять названия кнопок, заголовки, подсказки и сообщения без редактирования `app.js`.

## Как изменить ночной/дневной стиль

В конце `styles.css` есть секции:

```css
:root[data-theme="day"] { ... }
:root[data-theme="night"] { ... }
```

Меняйте CSS variables внутри них. Например:

```css
--bg:
--surface-solid:
--ink:
--muted:
--brand:
--gold:
```

Остальной интерфейс автоматически использует эти цвета.

## Как изменить или убрать бабочку

В `styles.css` найдите:

```css
.butterfly
@keyframes butterflyPath
```

Чтобы полностью убрать её:

```css
.butterfly { display: none; }
```

Бабочка нарисована CSS, отдельной картинки для неё нет.

## Audio

Можно добавить одно audio на всю историю:

```js
audio: './assets/audio/story-1.mp3'
```

Или отдельное audio на каждую страницу:

```js
pageAudio: [
  './assets/audio/story-1/page-01.mp3',
  './assets/audio/story-1/page-02.mp3'
]
```

Если audio не указано, плеер вообще не показывается.

## Форматы изображений

Reader использует обычный `<img>`, поэтому поддерживает форматы, которые поддерживает браузер:

- `.png` ✅
- `.jpg` / `.jpeg` ✅
- `.webp` ✅
- `.avif` ✅
- `.svg` ✅

Главное: путь и имя файла в `stories.js` должны **точно** совпадать с реальным файлом, включая регистр букв и расширение.

---

Контент находится в `data/`, дизайн — в `styles.css`, а изображения — в `assets/`. Поэтому новые истории можно добавлять без переписывания компонентов сайта.
