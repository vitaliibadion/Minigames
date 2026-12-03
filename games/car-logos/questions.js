function shuffled(items, random) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

export function createQuestionGenerator(brands, random = Math.random) {
  const slugs = new Set();
  const images = new Set();
  const pool = brands.filter(({ slug, imageId }) => {
    if (slugs.has(slug) || images.has(imageId)) return false;
    slugs.add(slug);
    images.add(imageId);
    return true;
  });
  if (pool.length < 4) throw new Error("Для вікторини потрібно щонайменше чотири різні логотипи");

  let deck = [];
  let previousSlug;
  return () => {
    if (!deck.length) {
      deck = shuffled(pool, random);
      if (deck.at(-1).slug === previousSlug) [deck[0], deck[deck.length - 1]] = [deck.at(-1), deck[0]];
    }
    const correct = deck.pop();
    const others = shuffled(pool.filter(({ slug }) => slug !== correct.slug), random).slice(0, 3);
    previousSlug = correct.slug;
    return { correct, options: shuffled([correct, ...others], random) };
  };
}
