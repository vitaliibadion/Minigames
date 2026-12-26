export const games = [
  {
    id: "first-flight",
    title: "Перший політ",
    ownControls: true,
    frameLayout: true,
    events: new EventTarget(),
    load: () => import("./first-flight/game.js"),
  },
  {
    id: "carols",
    title: "Колядки разом",
    ownControls: true,
    events: new EventTarget(),
    load: () => import("./carols/game.js"),
  },
  {
    id: "car-logos",
    title: "Car Logo Challenge",
    ownControls: true,
    events: new EventTarget(),
    load: () => import("./car-logos/game.js"),
  },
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
