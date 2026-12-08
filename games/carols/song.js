const assets = new URL("../../assets/shchedryk/", import.meta.url);
const audio = new URL("solomiya/", assets);
export const cover = new URL("swallow.webp", assets).href;
export const fullTrack = new URL("complete.mp3", audio).href;
export const recordingSource = "https://commons.wikimedia.org/wiki/File:%D0%A9%D0%B5%D0%B4%D1%80%D0%B8%D0%BA100challenge-%D1%85%D0%BE%D1%80-%D0%A1%D0%BE%D0%BB%D0%BE%D0%BC%D1%96%D1%8F-%D0%92%D0%93%D0%9F%D0%9A.ogv";
export const scoreSource = "https://commons.wikimedia.org/wiki/File:%D0%A9%D0%B5%D0%B4%D1%80%D0%B8%D0%BA.pdf";
export const recordingLicense = "https://creativecommons.org/licenses/by-sa/4.0/";
export const endOfSong = 77.98;

// Bar entrances aligned to the choir's recording, after removing 110.47 seconds of introduction.
const cues = [
  [0, 0], [2.14, 1], [4.22, 2], [6.36, 3], [8.54, 4], [10.65, 5],
  [12.81, 6], [14.91, 7], [17.02, 8], [19.09, 9], [21.21, 8], [23.31, 9],
  [25.42, 10], [27.55, 11], [29.74, 10], [31.76, 11],
  [33.97, 0], [36.00, 1], [38.11, 2], [40.23, 3], [42.33, 4], [44.41, 5],
  [46.49, 6], [48.56, 7], [50.62, 8], [52.71, 9], [54.78, 8], [56.88, 9],
  [59.10, 10], [61.22, 11], [63.27, 10], [65.38, 11], [67.47, 0], [69.55, 1],
];

export const phrases = [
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
].map((words, index) => {
  const first = cues.findIndex(([, line]) => line === index);
  return { words, start: cues[first][0], end: cues[first + 1][0], clip: new URL(`line-${index + 1}.mp3`, audio).href };
});

export function phraseAt(seconds) {
  return cues.findLast(([start]) => start <= seconds)?.[1] ?? 0;
}
