const assets = new URL("../../assets/shchedryk/", import.meta.url);
export const cover = new URL("swallow.webp", assets).href;
export const fullTrack = new URL("shchedryk-1922.mp3", assets).href;
export const recordingSource = "https://commons.wikimedia.org/wiki/File:Shchedryk%27s_%22Carol_of_the_Bells%22_(1922).oga";
export const scoreSource = "https://commons.wikimedia.org/wiki/File:%D0%A9%D0%B5%D0%B4%D1%80%D0%B8%D0%BA.pdf";
export const endOfSong = 73.06;

// Traditional words, following the sung lead in Leontovych's score.
// Times correspond to the bar entrances in the 1922 recording, including the repeat.
export const phrases = [
  ["Щедрик, щедрик, щедрівочка,", 1.18, 3.13],
  ["Прилетіла ластівочка,", 3.13, 4.97],
  ["Стала собі щебетати,", 4.97, 6.87],
  ["Господаря викликати:", 6.87, 8.73],
  ["Вийди, вийди, господарю,", 8.73, 10.53],
  ["Подивися на кошару,", 10.53, 12.40],
  ["Там овечки покотились,", 12.40, 14.30],
  ["А ягнички народились.", 14.30, 16.18],
  ["В тебе товар весь хороший,", 16.18, 18.08],
  ["Будеш мати мірку грошей.", 18.08, 19.98],
  ["Хоч не гроші, то полова,", 23.77, 25.69],
  ["В тебе жінка чорноброва.", 25.69, 27.62],
].map(([words, start, end], index) => ({
  words, start, end, clip: new URL(`line-${index + 1}.mp3`, assets).href,
}));

const cues = [
  ...phrases.slice(0, 10).map(({ start }, index) => [start, index]),
  [19.98, 8], [21.89, 9], [23.77, 10], [25.69, 11], [27.62, 10], [29.58, 11],
  [31.48, 0], [33.37, 1], [35.26, 2], [37.17, 3], [39.07, 4], [41.00, 5],
  [42.90, 6], [44.79, 7], [46.72, 8], [48.63, 9], [50.60, 8], [52.53, 9],
  [54.41, 10], [56.35, 11], [58.32, 10], [60.28, 11], [62.23, 0], [64.26, 1],
];

export function phraseAt(seconds) {
  return cues.findLast(([start]) => start <= seconds)?.[1] ?? 0;
}
