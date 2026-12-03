export const games = [
  {
    id: "tanks",
    title: "Танчики",
    events: new EventTarget(),
    load: () => import("./tanks/game.js"),
  },
  {
    id: "dragon-cave",
    title: "Драконяча печера",
    events: new EventTarget(),
    load: () => import("./dragon-cave/game.js"),
  },
  {
    id: "star-garden",
    title: "Зоряний патруль",
    events: new EventTarget(),
    load: () => import("./star-garden/star-garden.js"),
  },
];
