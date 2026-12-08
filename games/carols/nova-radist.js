import { createLesson, pictureFrames } from "./lesson-data.js";

const assets = new URL("../../assets/nova-radist/", import.meta.url);
// Timings follow the 2017 Maldivy performance with the original introduction.
// The last two lines of each verse are sung twice.
const groups = [
  [9.45, 12.70, 16.10, 19.65, 22.85, 25.90],
  [29.50, 33.00, 36.20, 39.15, 42.55, 45.80],
  [49.25, 52.75, 56.15, 59.20, 62.60, 65.85],
  [69.30, 72.75, 76.20, 79.20, 82.60, 85.85],
  [89.25, 92.75, 96.20, 99.20, 102.85, 105.65],
];
const order = [0, 1, 2, 3, 2, 3];
const cues = groups.flatMap((starts, verse) => starts.map((start, position) => [start, verse * 4 + order[position]]));

export const novaRadist = createLesson({
  id: "nova-radist-stala",
  title: "Нова радість стала",
  cover: new URL("star.webp", assets).href,
  pictures: [
    ...pictureFrames(new URL("pictures-a.webp", assets).href).slice(0, 8),
    ...pictureFrames(new URL("shepherds.webp", assets).href, 2, 2),
    ...pictureFrames(new URL("pictures-b.webp", assets).href).slice(4),
  ],
  endOfSong: 117.90,
  cues,
  lyrics: [
    "Нова радість стала,",
    "Яка не бувала.",
    "Над вертепом звізда ясна",
    "На весь світ засіяла.",
    "Де Христос родився,",
    "З Діви воплотився,",
    "Як чоловік пеленами",
    "Убого повився.",
    "Пастушки з ягнятком",
    "Перед тим дитятком",
    "На колінця припадають,",
    "Царя-Бога вихваляють.",
    "Ой Ти, Царю, Царю,",
    "Небесний Владарю,",
    "Даруй літа щасливії",
    "Сему дому господарю.",
    "Даруй господарю,",
    "Даруй господині,",
    "Даруй літа щасливії",
    "Нашій славній Україні.",
  ],
  credits: [
    "Українська народна колядка. Виконують Каріна й Софія з гурту МАЛДІВИ.",
    "Для вправи потрібен аудіофайл виконання 2017 року з оригінальним вступом. Тривалість — приблизно 1 хвилина 58 секунд.",
  ],
});
