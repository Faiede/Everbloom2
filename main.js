import './style.css';
import { GameEngine } from './engine/GameEngine.js';

const canvas = document.getElementById('game-canvas');
const engine = new GameEngine(canvas);

// Expose lightly for debugging/testing without polluting UX
window.__GAME__ = engine;

const params = new URLSearchParams(window.location.search);
const preview = params.get('preview');
if (preview === 'photo') {
  engine.ui.showScratchedPhoto(
    'A Faded Photograph',
    'A ginger kitten wearing a purple-and-red scarf... its face scratched away. On the back: "always find my way back..."'
  );
} else if (preview === 'ending') {
  engine.loadChapter(5, false, false);
  engine.currentChapter.ramensKitten.root.visible = true;
  engine.startChristmasEnding(engine.currentChapter.ramensKitten.root);
}

