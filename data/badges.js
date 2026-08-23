// Жаңа жетістік badge-ін осы жерден қосыңыз. title/description екі тілде беріле алады.
export const badges = [
  { id:'first-story', title:{kk:'Алғашқы қадам',ru:'Первый шаг'}, icon:'☾', description:{kk:'Алғашқы хикаяңды аяқта.',ru:'Заверши свою первую историю.'}, condition:(stats)=>stats.completedStories>=1 },
  { id:'story-seeker', title:{kk:'Хикая іздеуші',ru:'Искатель историй'}, icon:'✦', description:{kk:'3 хикая аяқта.',ru:'Заверши 3 истории.'}, condition:(stats)=>stats.completedStories>=3 },
  { id:'smart-reader', title:{kk:'Зерек оқырман',ru:'Внимательный читатель'}, icon:'◇', description:{kk:'Алғашқы quiz-ді аяқта.',ru:'Заверши первый quiz.'}, condition:(stats)=>stats.completedQuizzes>=1 },
  { id:'scholar', title:{kk:'Білімпаз',ru:'Знаток'}, icon:'❋', description:{kk:'Кемінде бір quiz-ді қатесіз аяқта.',ru:'Пройди хотя бы один quiz без ошибок.'}, condition:(stats)=>stats.perfectQuizzes>=1 }
];
