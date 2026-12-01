export const games = [
  {
    id: "star-garden",
    title: "Зоряний патруль",
    events: new EventTarget(),
    load: () => import("./star-garden/star-garden.js"),
  },
];
