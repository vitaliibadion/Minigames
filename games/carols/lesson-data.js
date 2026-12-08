export function pictureFrames(url, columns = 4, rows = 3) {
  return Array.from({ length: columns * rows }, (_, index) => ({
    url,
    size: `${columns * 100}% ${rows * 100}%`,
    x: index % columns / (columns - 1) * 100,
    y: Math.floor(index / columns) / (rows - 1) * 100,
  }));
}

export function createLesson({ id, title, cover, pictures, audio, endOfSong, cues, lyrics, credits, sources = [] }) {
  const phrases = lyrics.map((words, index) => {
    const first = cues.findIndex(([, line]) => line === index);
    return {
      words,
      start: cues[first][0],
      end: cues[first + 1]?.[0] ?? endOfSong,
      clip: audio && new URL(`line-${index + 1}.mp3`, audio).href,
    };
  });

  return {
    id, title, cover, pictures, endOfSong, phrases, credits, sources,
    fullTrack: audio && new URL("complete.mp3", audio).href,
    phraseAt(seconds) {
      return cues.findLast(([start]) => start <= seconds)?.[1] ?? 0;
    },
  };
}
