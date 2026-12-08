import { createLesson, pictureFrames } from "./lesson-data.js";

const assets = new URL("../../assets/shchedryk/", import.meta.url);

// Bar entrances aligned to the choir's recording, after removing 110.47 seconds of introduction.
const cues = [
  [0, 0], [2.14, 1], [4.22, 2], [6.36, 3], [8.54, 4], [10.65, 5],
  [12.81, 6], [14.91, 7], [17.02, 8], [19.09, 9], [21.21, 8], [23.31, 9],
  [25.42, 10], [27.55, 11], [29.74, 10], [31.76, 11],
  [33.97, 0], [36.00, 1], [38.11, 2], [40.23, 3], [42.33, 4], [44.41, 5],
  [46.49, 6], [48.56, 7], [50.62, 8], [52.71, 9], [54.78, 8], [56.88, 9],
  [59.10, 10], [61.22, 11], [63.27, 10], [65.38, 11], [67.47, 0], [69.55, 1],
];

const lyrics = [
  "Щедрик, щедрик, щедрівочка,",
  "Прилетіла ластівочка,",
  "Стала собі щебетати,",
  "Господаря викликати:",
  "Вийди, вийди, господарю,",
  "Подивися на кошару,",
  "Там овечки покотились,",
  "А ягнички народились.",
  "В тебе товар весь хороший,",
  "Будеш мати мірку грошей.",
  "Хоч не гроші, то полова,",
  "В тебе жінка чорноброва.",
];

export const shchedryk = createLesson({
  id: "shchedryk",
  title: "Щедрик",
  cover: new URL("swallow.webp", assets).href,
  pictures: pictureFrames(new URL("pictures.webp", assets).href),
  audio: new URL("solomiya/", assets),
  endOfSong: 77.98,
  cues,
  lyrics,
  credits: [
    "Українська народна щедрівка в обробці Миколи Леонтовича. Співає вінницький хор «Соломія», 2016 рік. Автор запису — Oktoih.",
    "Аудіо виділено з відео, вирівняно за гучністю й поділено на навчальні фрагменти. Аудіозаписи поширюються за CC BY-SA 4.0.",
  ],
  sources: [
    ["Оригінальний запис", "https://commons.wikimedia.org/wiki/File:%D0%A9%D0%B5%D0%B4%D1%80%D0%B8%D0%BA100challenge-%D1%85%D0%BE%D1%80-%D0%A1%D0%BE%D0%BB%D0%BE%D0%BC%D1%96%D1%8F-%D0%92%D0%93%D0%9F%D0%9A.ogv"],
    ["Ліцензія аудіо", "https://creativecommons.org/licenses/by-sa/4.0/"],
    ["Ноти й слова", "https://commons.wikimedia.org/wiki/File:%D0%A9%D0%B5%D0%B4%D1%80%D0%B8%D0%BA.pdf"],
  ],
});
