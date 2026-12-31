declare module '@unitn-asa/deliveroo-js-assets/games.js' {
  export function parseJson(json: string): import('../src/types').Game
  export function loadGame(name: string): Promise<import('../src/types').Game>
}
