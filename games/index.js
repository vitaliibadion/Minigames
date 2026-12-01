export const games = [
  {
    id: "star-garden",
    title: "Star Garden",
    events: new EventTarget(),
    load: () => import("./star-garden/star-garden.js"),
  },
];
