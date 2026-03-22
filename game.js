const canvas = document.getElementById('gameCanvas');
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const sizeEl = document.getElementById('size');
const gameOverEl = document.getElementById('gameOver');
const restartBtn = document.getElementById('restartBtn');

class Game {
    constructor() {
        this.state = {
            score: 0,
            level: 1,
            gameOver: false,
            eats: 0
        };
        this.currentScene = new IntroScene(this);
        this.lastTime = 0;
        this.loadSaveSlots();
    }

    changeScene(newScene) {
        this.currentScene = newScene;
    }

    init() {
        this.currentScene.init();
        this.state.gameOver = false;
        gameOverEl.style.display = 'none';
    }

    gameLoop(timestamp) {
        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        if (!this.state.gameOver) {
            this.currentScene.update(deltaTime);
        }
        this.currentScene.render();

        requestAnimationFrame(this.gameLoop.bind(this));
    }

    gameOver() {
        this.state.gameOver = true;
        gameOverEl.style.display = 'block';
    }

    saveGame(slot) {
        const saveData = {
            state: this.state,
            playerSize: this.currentScene.player ? this.currentScene.player.size : 50,
            timestamp: Date.now()
        };
        localStorage.setItem(`bacteriaGame_save_${slot}`, JSON.stringify(saveData));
        this.updateSaveSlotsUI();
    }

    loadGame(slot) {
        const saveData = localStorage.getItem(`bacteriaGame_save_${slot}`);
        if (saveData) {
            const data = JSON.parse(saveData);
            this.state = data.state;

            if (this.state.level === 1) {
                this.currentScene = new BacteriaScene(this);
            } else if (this.state.level === 2) {
                this.currentScene = new EvolutionScene(this);
            } else if (this.state.level === 3) {
                this.currentScene = new FishScene(this);
            } else if (this.state.level === 4) {
                this.currentScene = new AmphibianScene(this);
            } else if (this.state.level === 5) {
                this.currentScene = new ReptileScene(this);
            } else if (this.state.level === 6) {
                this.currentScene = new MammalScene(this);
            } else if (this.state.level === 7) {
                this.currentScene = new PrimateScene(this);
            } else {
                this.currentScene = new HumanScene(this);
            }

            if (this.currentScene.player) {
                this.currentScene.player.size = data.playerSize;
            }

            this.init();
            updateUI();
        }
    }

    loadSaveSlots() {
        this.saveSlots = [];
        for (let i = 1; i <= 3; i++) {
            const saveData = localStorage.getItem(`bacteriaGame_save_${i}`);
            this.saveSlots[i] = saveData ? JSON.parse(saveData) : null;
        }
        this.updateSaveSlotsUI();
    }

    updateSaveSlotsUI() {
        for (let i = 1; i <= 3; i++) {
            const btn = document.getElementById(`loadBtn${i}`);
            const saveData = localStorage.getItem(`bacteriaGame_save_${i}`);
            if (saveData) {
                const data = JSON.parse(saveData);
                const date = new Date(data.timestamp).toLocaleDateString();
                btn.textContent = `Load Slot ${i} (${date})`;
                btn.classList.remove('empty');
            } else {
                btn.textContent = `Load Slot ${i}`;
                btn.classList.add('empty');
            }
        }
    }

    restart() {
        this.state.score = 0;
        this.state.level = 1;
        this.state.eats = 0;
        this.currentScene = new IntroScene(this);
        this.init();
        updateUI();
    }
}

let game = new Game();

function updateUI() {
    scoreEl.textContent = game.state.score;
    const levelNames = ['Bacteria', 'Evolution', 'Fish', 'Amphibian', 'Reptile', 'Mammal', 'Primate', 'Human'];
    levelEl.textContent = levelNames[Math.min(game.state.level, levelNames.length - 1)] || 'Bacteria';
    document.getElementById('eats').textContent = game.state.eats;
    
    const thresholds = [20, 30, 25, 25, 25, 25, 25, 25];
    document.getElementById('target').textContent = thresholds[Math.min(game.state.level, thresholds.length - 1)] || 20;
    
    sizeEl.textContent = game.currentScene.player ? Math.floor(game.currentScene.player.size) : '0';
}

canvas.addEventListener('click', (e) => {
    if (!game.state.gameOver) {
        game.currentScene.handleInput(e);
        updateUI();
    }
});

restartBtn.addEventListener('click', () => {
    game.restart();
    updateUI();
});

// Save/Load functionality
document.getElementById('saveBtn').addEventListener('click', () => {
    // Find the next available slot (cycle through 1,2,3)
    let slotToUse = 1;
    for (let i = 1; i <= 3; i++) {
        if (!localStorage.getItem(`bacteriaGame_save_${i}`)) {
            slotToUse = i;
            break;
        }
        if (i === 3) slotToUse = 1; // If all full, overwrite first
    }
    game.saveGame(slotToUse);
});

document.getElementById('loadBtn1').addEventListener('click', () => game.loadGame(1));
document.getElementById('loadBtn2').addEventListener('click', () => game.loadGame(2));
document.getElementById('loadBtn3').addEventListener('click', () => game.loadGame(3));

game.init();
updateUI();
requestAnimationFrame(game.gameLoop.bind(game));