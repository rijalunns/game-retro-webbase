class RetroGameEngine {
    constructor(canvas, onScoreChange, onStateChange, audioController) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.onScoreChange = onScoreChange;
        this.onStateChange = onStateChange; // 'menu', 'playing', 'paused', 'gameover'
        this.audio = audioController;

        // Virtual internal dimensions for crisp pixel scaling
        this.width = 400;
        this.height = 300;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.activeGame = null; // 'snake', 'space', 'stacker', 'pong', 'flap', 'breakout', 'asteroids', 'maze', 'climber', 'racer', 'frog', 'copter'
        this.state = 'menu'; // 'menu', 'playing', 'paused', 'gameover'
        this.score = 0;
        this.highScores = { snake: 0, space: 0, stacker: 0, pong: 0, flap: 0, breakout: 0, asteroids: 0, maze: 0, climber: 0, racer: 0, frog: 0, copter: 0 };
        this.theme = 'nes'; // nes, gameboy, sega, ps1

        // Keyboard & on-screen button states
        this.inputs = {
            up: false,
            down: false,
            left: false,
            right: false,
            a: false,
            b: false,
            start: false,
            select: false
        };

        // Last state of button presses (to detect triggers)
        this.prevInputs = { ...this.inputs };

        this.gameInterval = null;
        this.lastTime = 0;
        this.fps = 60;
        this.fpsInterval = 1000 / this.fps;

        // Colors setup depending on console theme
        this.colors = this.getThemeColors();
    }

    setTheme(themeName) {
        this.theme = themeName;
        this.colors = this.getThemeColors();
    }

    getThemeColors() {
        const palettes = {
            nes: {
                bg: '#000000',
                text: '#ffffff',
                accent: '#ff0055',
                accent2: '#00ffcc',
                snakeHead: '#ffffff',
                snakeBody: '#58585a',
                food: '#ff0055',
                player: '#00ffcc',
                enemy: '#ff0055',
                bullet: '#ffffff',
                block1: '#d3d3d3',
                block2: '#58585a'
            },
            gameboy: {
                bg: '#8bac0f',
                text: '#0f380f',
                accent: '#306230',
                accent2: '#0f380f',
                snakeHead: '#0f380f',
                snakeBody: '#306230',
                food: '#0f380f',
                player: '#0f380f',
                enemy: '#306230',
                bullet: '#0f380f',
                block1: '#306230',
                block2: '#9bbc0f'
            },
            sega: {
                bg: '#050505',
                text: '#ffffff',
                accent: '#0066cc',
                accent2: '#ffcc00',
                snakeHead: '#00ffcc',
                snakeBody: '#0066cc',
                food: '#ff0055',
                player: '#ffcc00',
                enemy: '#e50914',
                bullet: '#00ffcc',
                block1: '#0066cc',
                block2: '#e50914'
            },
            ps1: {
                bg: '#1a1a1a',
                text: '#ffffff',
                accent: '#0070d2',
                accent2: '#f3c200',
                snakeHead: '#ffffff',
                snakeBody: '#cccccc',
                food: '#ff5252',
                player: '#00e676',
                enemy: '#ff1744',
                bullet: '#ffffff',
                block1: '#0070d2',
                block2: '#f3c200'
            }
        };
        return palettes[this.theme] || palettes.nes;
    }

    start(gameName) {
        this.activeGame = gameName;
        this.state = 'playing';
        this.score = 0;
        this.onScoreChange(this.score);
        this.onStateChange(this.state);
        this.audio.playCoin();

        // Game specific setups
        if (this.activeGame === 'snake') {
            this.initSnake();
        } else if (this.activeGame === 'space') {
            this.initSpaceInvaders();
        } else if (this.activeGame === 'stacker') {
            this.initStacker();
        } else if (this.activeGame === 'pong') {
            this.initPong();
        } else if (this.activeGame === 'flap') {
            this.initFlap();
        } else if (this.activeGame === 'breakout') {
            this.initBreakout();
        } else if (this.activeGame === 'asteroids') {
            this.initAsteroids();
        } else if (this.activeGame === 'maze') {
            this.initMaze();
        } else if (this.activeGame === 'climber') {
            this.initClimber();
        } else if (this.activeGame === 'racer') {
            this.initRacer();
        } else if (this.activeGame === 'frog') {
            this.initFrog();
        } else if (this.activeGame === 'copter') {
            this.initCopter();
        }

        this.lastTime = performance.now();
        this.runGameLoop();
    }

    stop() {
        this.state = 'menu';
        this.onStateChange(this.state);
        if (this.gameInterval) {
            cancelAnimationFrame(this.gameInterval);
            this.gameInterval = null;
        }
    }

    pause() {
        if (this.state === 'playing') {
            this.state = 'paused';
            this.onStateChange(this.state);
            this.audio.playBeep(400, 0.1, 'sine');
        } else if (this.state === 'paused') {
            this.state = 'playing';
            this.onStateChange(this.state);
            this.audio.playBeep(600, 0.1, 'sine');
        }
    }

    triggerGameOver() {
        this.state = 'gameover';
        this.onStateChange(this.state);
        this.audio.playGameOver();

        if (this.score > this.highScores[this.activeGame]) {
            this.highScores[this.activeGame] = this.score;
        }
    }

    runGameLoop() {
        if (this.state !== 'playing' && this.state !== 'paused' && this.state !== 'gameover') return;

        const loop = (time) => {
            this.gameInterval = requestAnimationFrame(loop);

            const elapsed = time - this.lastTime;
            if (elapsed > this.fpsInterval) {
                this.lastTime = time - (elapsed % this.fpsInterval);

                this.update();
                this.render();
                
                // Keep track of previous inputs to find edge triggers
                this.prevInputs = { ...this.inputs };
            }
        };
        this.gameInterval = requestAnimationFrame(loop);
    }

    // Input Trigger Helper: returns true if key was just pressed this frame
    isJustPressed(btn) {
        return this.inputs[btn] && !this.prevInputs[btn];
    }

    /* =========================================================================
       GAME 1: RETRO PIXEL SNAKE
       ========================================================================= */
    initSnake() {
        const grid = 15;
        this.snake = {
            gridSize: grid,
            x: grid * 5,
            y: grid * 5,
            dx: grid,
            dy: 0,
            cells: [],
            maxCells: 4,
            speedCount: 0,
            speedDelay: 7
        };
        this.generateFood();
    }

    generateFood() {
        const cols = Math.floor(this.width / this.snake.gridSize);
        const rows = Math.floor(this.height / this.snake.gridSize);
        
        this.food = {
            x: Math.floor(Math.random() * (cols - 2) + 1) * this.snake.gridSize,
            y: Math.floor(Math.random() * (rows - 2) + 1) * this.snake.gridSize
        };
    }

    updateSnake() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('snake');
            }
            return;
        }
        if (this.state === 'paused') return;

        if ((this.inputs.left || this.inputs.a) && this.snake.dx === 0) {
            this.snake.dx = -this.snake.gridSize;
            this.snake.dy = 0;
        } else if ((this.inputs.right || this.inputs.b) && this.snake.dx === 0) {
            this.snake.dx = this.snake.gridSize;
            this.snake.dy = 0;
        } else if (this.inputs.up && this.snake.dy === 0) {
            this.snake.dy = -this.snake.gridSize;
            this.snake.dx = 0;
        } else if (this.inputs.down && this.snake.dy === 0) {
            this.snake.dy = this.snake.gridSize;
            this.snake.dx = 0;
        }

        this.snake.speedCount++;
        if (this.snake.speedCount < this.snake.speedDelay) {
            return;
        }
        this.snake.speedCount = 0;

        this.snake.x += this.snake.dx;
        this.snake.y += this.snake.dy;

        if (this.snake.x < 0 || this.snake.x >= this.width || this.snake.y < 0 || this.snake.y >= this.height) {
            this.triggerGameOver();
            return;
        }

        this.snake.cells.unshift({ x: this.snake.x, y: this.snake.y });

        if (this.snake.cells.length > this.snake.maxCells) {
            this.snake.cells.pop();
        }

        if (this.snake.x === this.food.x && this.snake.y === this.food.y) {
            this.snake.maxCells++;
            this.score += 10;
            this.onScoreChange(this.score);
            this.audio.playCoin();
            this.generateFood();

            if (this.snake.speedDelay > 3 && this.score % 50 === 0) {
                this.snake.speedDelay--;
            }
        }

        for (let i = 1; i < this.snake.cells.length; i++) {
            if (this.snake.x === this.snake.cells[i].x && this.snake.y === this.snake.cells[i].y) {
                this.triggerGameOver();
            }
        }
    }

    renderSnake() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        this.ctx.fillStyle = this.colors.food;
        this.ctx.fillRect(this.food.x + 1, this.food.y + 1, this.snake.gridSize - 2, this.snake.gridSize - 2);

        this.snake.cells.forEach((cell, index) => {
            this.ctx.fillStyle = index === 0 ? this.colors.snakeHead : this.colors.snakeBody;
            this.ctx.fillRect(cell.x + 1, cell.y + 1, this.snake.gridSize - 2, this.snake.gridSize - 2);
        });

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 2: RETRO GALAXY / SPACE INVADERS
       ========================================================================= */
    initSpaceInvaders() {
        this.space = {
            player: {
                x: this.width / 2 - 15,
                y: this.height - 30,
                w: 30,
                h: 12,
                speed: 4,
                cooldown: 0
            },
            bullets: [],
            enemies: [],
            enemyDir: 1,
            enemySpeed: 1,
            enemyStepDown: 8,
            enemyTick: 0,
            enemyTickMax: 45
        };

        const rows = 4;
        const cols = 8;
        const spacingX = 35;
        const spacingY = 22;
        const startX = 40;
        const startY = 40;

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                this.space.enemies.push({
                    x: startX + c * spacingX,
                    y: startY + r * spacingY,
                    w: 20,
                    h: 14,
                    alive: true,
                    points: (rows - r) * 10
                });
            }
        }
    }

    updateSpaceInvaders() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('space');
            }
            return;
        }
        if (this.state === 'paused') return;

        const p = this.space.player;

        if (this.inputs.left) {
            p.x -= p.speed;
        } else if (this.inputs.right) {
            p.x += p.speed;
        }

        if (p.x < 5) p.x = 5;
        if (p.x > this.width - p.w - 5) p.x = this.width - p.w - 5;

        if (p.cooldown > 0) p.cooldown--;

        if ((this.inputs.up || this.inputs.a) && p.cooldown === 0) {
            this.space.bullets.push({
                x: p.x + p.w / 2 - 2,
                y: p.y - 6,
                w: 4,
                h: 8,
                speed: 5
            });
            this.audio.playLaser();
            p.cooldown = 25;
        }

        this.space.bullets.forEach((b, index) => {
            b.y -= b.speed;
            
            if (b.y < 0) {
                this.space.bullets.splice(index, 1);
                return;
            }

            this.space.enemies.forEach(e => {
                if (e.alive && b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
                    e.alive = false;
                    this.space.bullets.splice(index, 1);
                    this.score += e.points;
                    this.onScoreChange(this.score);
                    this.audio.playExplode();
                }
            });
        });

        this.space.enemyTick++;
        if (this.space.enemyTick >= this.space.enemyTickMax) {
            this.space.enemyTick = 0;

            let reachedEdge = false;
            this.space.enemies.forEach(e => {
                if (!e.alive) return;
                e.x += 10 * this.space.enemyDir;
                if (e.x > this.width - e.w - 10 || e.x < 10) {
                    reachedEdge = true;
                }
            });

            if (reachedEdge) {
                this.space.enemyDir *= -1;
                this.space.enemies.forEach(e => {
                    if (!e.alive) return;
                    e.y += this.space.enemyStepDown;

                    if (e.y + e.h >= p.y) {
                        this.triggerGameOver();
                    }
                });
            }
        }

        const livingEnemies = this.space.enemies.filter(e => e.alive);
        if (livingEnemies.length === 0) {
            this.audio.playWin();
            this.initSpaceInvaders();
            this.space.enemyTickMax = Math.max(15, this.space.enemyTickMax - 8);
        }
    }

    renderSpaceInvaders() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        this.ctx.fillStyle = this.colors.player;
        const p = this.space.player;
        this.ctx.fillRect(p.x, p.y + 4, p.w, p.h - 4);
        this.ctx.fillRect(p.x + p.w / 2 - 4, p.y, 8, 4);

        this.ctx.fillStyle = this.colors.bullet;
        this.space.bullets.forEach(b => {
            this.ctx.fillRect(b.x, b.y, b.w, b.h);
        });

        this.space.enemies.forEach(e => {
            if (!e.alive) return;
            this.ctx.fillStyle = this.colors.enemy;
            
            this.ctx.fillRect(e.x + 2, e.y, e.w - 4, e.h - 4);
            this.ctx.fillRect(e.x, e.y + 3, e.w, e.h - 8);
            this.ctx.fillRect(e.x + 2, e.y + e.h - 4, 3, 4);
            this.ctx.fillRect(e.x + e.w - 5, e.y + e.h - 4, 3, 4);
        });

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 3: RETRO BRICK STACKER (TETRIS-LITE)
       ========================================================================= */
    initStacker() {
        this.stacker = {
            gridCols: 10,
            gridRows: 16,
            blockSize: 16,
            board: [],
            currentPiece: null,
            tickCount: 0,
            tickDelay: 35
        };

        for (let r = 0; r < this.stacker.gridRows; r++) {
            this.stacker.board[r] = [];
            for (let c = 0; c < this.stacker.gridCols; c++) {
                this.stacker.board[r][c] = 0;
            }
        }

        this.shapes = {
            'I': [[1, 1, 1, 1]],
            'O': [[1, 1], [1, 1]],
            'T': [[0, 1, 0], [1, 1, 1]],
            'S': [[0, 1, 1], [1, 1, 0]],
            'Z': [[1, 1, 0], [0, 1, 1]],
            'J': [[1, 0, 0], [1, 1, 1]],
            'L': [[0, 0, 1], [1, 1, 1]]
        };

        this.spawnPiece();
    }

    spawnPiece() {
        const types = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
        const type = types[Math.floor(Math.random() * types.length)];
        const shape = this.shapes[type];
        
        this.stacker.currentPiece = {
            shape: shape,
            x: Math.floor((this.stacker.gridCols - shape[0].length) / 2),
            y: 0
        };

        if (this.checkCollision(0, 0, shape)) {
            this.triggerGameOver();
        }
    }

    checkCollision(dx, dy, shape = this.stacker.currentPiece.shape) {
        const piece = this.stacker.currentPiece;
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    const nextX = piece.x + c + dx;
                    const nextY = piece.y + r + dy;

                    if (nextX < 0 || nextX >= this.stacker.gridCols || nextY >= this.stacker.gridRows) {
                        return true;
                    }
                    if (nextY >= 0 && this.stacker.board[nextY][nextX]) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    rotatePiece() {
        const piece = this.stacker.currentPiece;
        const shape = piece.shape;
        const rotated = [];
        
        for (let c = 0; c < shape[0].length; c++) {
            rotated[c] = [];
            for (let r = shape.length - 1; r >= 0; r--) {
                rotated[c].push(shape[r][c]);
            }
        }

        if (!this.checkCollision(0, 0, rotated)) {
            piece.shape = rotated;
            this.audio.playBeep(450, 0.05, 'triangle');
        }
    }

    lockPiece() {
        const p = this.stacker.currentPiece;
        for (let r = 0; r < p.shape.length; r++) {
            for (let c = 0; c < p.shape[r].length; c++) {
                if (p.shape[r][c]) {
                    if (p.y + r >= 0) {
                        this.stacker.board[p.y + r][p.x + c] = 1;
                    }
                }
            }
        }

        this.checkLines();
        this.spawnPiece();
    }

    checkLines() {
        let linesCleared = 0;
        for (let r = this.stacker.gridRows - 1; r >= 0; r--) {
            let full = true;
            for (let c = 0; c < this.stacker.gridCols; c++) {
                if (this.stacker.board[r][c] === 0) {
                    full = false;
                    break;
                }
            }

            if (full) {
                linesCleared++;
                this.stacker.board.splice(r, 1);
                this.stacker.board.unshift(new Array(this.stacker.gridCols).fill(0));
                r++;
            }
        }

        if (linesCleared > 0) {
            this.score += linesCleared * linesCleared * 50;
            this.onScoreChange(this.score);
            this.audio.playCoin();
            
            this.stacker.tickDelay = Math.max(10, 35 - Math.floor(this.score / 200));
        } else {
            this.audio.playBeep(300, 0.08, 'sawtooth');
        }
    }

    updateStacker() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('stacker');
            }
            return;
        }
        if (this.state === 'paused') return;

        const piece = this.stacker.currentPiece;

        if (this.isJustPressed('left')) {
            if (!this.checkCollision(-1, 0)) {
                piece.x--;
                this.audio.playBeep(500, 0.03, 'sine');
            }
        } else if (this.isJustPressed('right')) {
            if (!this.checkCollision(1, 0)) {
                piece.x++;
                this.audio.playBeep(500, 0.03, 'sine');
            }
        }

        if (this.isJustPressed('a') || this.isJustPressed('up')) {
            this.rotatePiece();
        }

        let dropTimerSpeed = this.stacker.tickDelay;
        if (this.inputs.down) {
            dropTimerSpeed = 2;
        }

        this.stacker.tickCount++;
        if (this.stacker.tickCount >= dropTimerSpeed) {
            this.stacker.tickCount = 0;

            if (!this.checkCollision(0, 1)) {
                piece.y++;
            } else {
                this.lockPiece();
            }
        }
    }

    renderStacker() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const boxSize = this.stacker.blockSize;
        const gridW = this.stacker.gridCols * boxSize;
        const gridH = this.stacker.gridRows * boxSize;
        const startX = Math.floor((this.width - gridW) / 2);
        const startY = Math.floor((this.height - gridH) / 2);

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
        this.ctx.fillRect(startX, startY, gridW, gridH);
        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(startX, startY, gridW, gridH);

        for (let r = 0; r < this.stacker.gridRows; r++) {
            for (let c = 0; c < this.stacker.gridCols; c++) {
                if (this.stacker.board[r][c]) {
                    this.ctx.fillStyle = this.colors.block1;
                    this.ctx.fillRect(startX + c * boxSize + 1, startY + r * boxSize + 1, boxSize - 2, boxSize - 2);
                }
            }
        }

        const p = this.stacker.currentPiece;
        if (p) {
            this.ctx.fillStyle = this.colors.block2;
            for (let r = 0; r < p.shape.length; r++) {
                for (let c = 0; c < p.shape[r].length; c++) {
                    if (p.shape[r][c]) {
                        this.ctx.fillRect(
                            startX + (p.x + c) * boxSize + 1,
                            startY + (p.y + r) * boxSize + 1,
                            boxSize - 2,
                            boxSize - 2
                        );
                    }
                }
            }
        }

        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '8px "Press Start 2P"';
        this.ctx.fillText("SCORE", startX - 80, startY + 20);
        this.ctx.fillText(String(this.score).padStart(5, '0'), startX - 80, startY + 35);

        this.ctx.fillText("HIGH", startX + gridW + 20, startY + 20);
        this.ctx.fillText(String(this.highScores.stacker).padStart(5, '0'), startX + gridW + 20, startY + 35);
    }

    /* =========================================================================
       GAME 4: RETRO PONG
       ========================================================================= */
    initPong() {
        const paddleH = 46;
        const paddleW = 8;
        this.pong = {
            p1: {
                x: 15,
                y: this.height / 2 - paddleH / 2,
                w: paddleW,
                h: paddleH,
                score: 0,
                speed: 4
            },
            p2: {
                x: this.width - 15 - paddleW,
                y: this.height / 2 - paddleH / 2,
                w: paddleW,
                h: paddleH,
                score: 0,
                speed: 2.8
            },
            ball: {
                x: this.width / 2,
                y: this.height / 2,
                vx: 3,
                vy: 1.8,
                radius: 5,
                speedMultiplier: 1.05
            }
        };
    }

    resetPongBall(servingToPlayer) {
        const b = this.pong.ball;
        b.x = this.width / 2;
        b.y = Math.random() * (this.height - 40) + 20;
        b.vx = servingToPlayer ? -3.2 : 3.2;
        b.vy = (Math.random() * 2 - 1) * 2;
    }

    updatePong() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('pong');
            }
            return;
        }
        if (this.state === 'paused') return;

        const p1 = this.pong.p1;
        const p2 = this.pong.p2;
        const b = this.pong.ball;

        if (this.inputs.up) {
            p1.y -= p1.speed;
        } else if (this.inputs.down) {
            p1.y += p1.speed;
        }

        if (p1.y < 6) p1.y = 6;
        if (p1.y > this.height - p1.h - 6) p1.y = this.height - p1.h - 6;

        const targetY = b.y - p2.h / 2;
        const diff = targetY - p2.y;
        if (Math.abs(diff) > 2) {
            p2.y += Math.sign(diff) * p2.speed;
        }

        if (p2.y < 6) p2.y = 6;
        if (p2.y > this.height - p2.h - 6) p2.y = this.height - p2.h - 6;

        b.x += b.vx;
        b.y += b.vy;

        if (b.y - b.radius < 6) {
            b.y = 6 + b.radius;
            b.vy = -b.vy;
            this.audio.playBeep(350, 0.04, 'sine');
        } else if (b.y + b.radius > this.height - 6) {
            b.y = this.height - 6 - b.radius;
            b.vy = -b.vy;
            this.audio.playBeep(350, 0.04, 'sine');
        }

        if (b.vx < 0 && b.x - b.radius <= p1.x + p1.w && b.x + b.radius >= p1.x) {
            if (b.y >= p1.y && b.y <= p1.y + p1.h) {
                b.x = p1.x + p1.w + b.radius;
                b.vx = -b.vx * b.speedMultiplier;
                
                const hitPoint = (b.y - (p1.y + p1.h / 2)) / (p1.h / 2);
                b.vy = hitPoint * 3.5;
                
                this.audio.playBeep(580, 0.06, 'triangle');
            }
        }

        if (b.vx > 0 && b.x + b.radius >= p2.x && b.x - b.radius <= p2.x + p2.w) {
            if (b.y >= p2.y && b.y <= p2.y + p2.h) {
                b.x = p2.x - b.radius;
                b.vx = -b.vx * b.speedMultiplier;

                const hitPoint = (b.y - (p2.y + p2.h / 2)) / (p2.h / 2);
                b.vy = hitPoint * 3.5;

                this.audio.playBeep(520, 0.06, 'triangle');
            }
        }

        if (b.x < 0) {
            p2.score++;
            this.audio.playBeep(220, 0.15, 'sawtooth');
            if (p2.score >= 10) {
                this.triggerGameOver();
            } else {
                this.resetPongBall(false);
            }
        } else if (b.x > this.width) {
            p1.score++;
            this.score = p1.score;
            this.onScoreChange(this.score);
            this.audio.playCoin();
            if (p1.score >= 10) {
                this.audio.playWin();
                this.triggerGameOver();
            } else {
                this.resetPongBall(true);
            }
        }
    }

    renderPong() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const p1 = this.pong.p1;
        const p2 = this.pong.p2;
        const b = this.pong.ball;

        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        if (this.theme === 'gameboy') {
            this.ctx.strokeStyle = 'rgba(15, 56, 15, 0.2)';
        }
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([10, 10]);
        this.ctx.beginPath();
        this.ctx.moveTo(this.width / 2, 0);
        this.ctx.lineTo(this.width / 2, this.height);
        this.ctx.stroke();
        this.ctx.setLineDash([]);

        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(p1.x, p1.y, p1.w, p1.h);

        this.ctx.fillStyle = this.colors.enemy;
        this.ctx.fillRect(p2.x, p2.y, p2.w, p2.h);

        this.ctx.fillStyle = this.colors.bullet;
        this.ctx.fillRect(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);

        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '16px "Press Start 2P"';
        this.ctx.fillText(String(p1.score), this.width / 2 - 60, 40);
        this.ctx.fillText(String(p2.score), this.width / 2 + 35, 40);

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 5: PIXEL WING (FLAPPY BIRD CLONE)
       ========================================================================= */
    initFlap() {
        this.flap = {
            bird: {
                x: 70,
                y: 130,
                radius: 8,
                gravity: 0.28,
                velocity: 0,
                lift: -5.2
            },
            pipes: [],
            pipeSpeed: 2.2,
            pipeSpawnTimer: 0,
            pipeSpawnInterval: 95,
            minGap: 75,
            maxGap: 90
        };

        this.spawnFlapPipe();
    }

    spawnFlapPipe() {
        const gap = Math.floor(Math.random() * (this.flap.maxGap - this.flap.minGap)) + this.flap.minGap;
        const topHeight = Math.floor(Math.random() * (this.height - gap - 60)) + 30;
        
        this.flap.pipes.push({
            x: this.width,
            top: topHeight,
            bottom: topHeight + gap,
            width: 32,
            passed: false
        });
    }

    updateFlap() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('flap');
            }
            return;
        }
        if (this.state === 'paused') return;

        const b = this.flap.bird;

        if (this.isJustPressed('a') || this.isJustPressed('up')) {
            b.velocity = b.lift;
            this.audio.playBeep(650, 0.06, 'triangle');
        }

        b.velocity += b.gravity;
        b.y += b.velocity;

        if (b.y + b.radius >= this.height || b.y - b.radius <= 0) {
            this.triggerGameOver();
            return;
        }

        this.flap.pipeSpawnTimer++;
        if (this.flap.pipeSpawnTimer >= this.flap.pipeSpawnInterval) {
            this.flap.pipeSpawnTimer = 0;
            this.spawnFlapPipe();
        }

        this.flap.pipes.forEach((p, index) => {
            p.x -= this.flap.pipeSpeed;

            if (p.x + p.width < 0) {
                this.flap.pipes.splice(index, 1);
                return;
            }

            if (b.x + b.radius > p.x && b.x - b.radius < p.x + p.width) {
                if (b.y - b.radius < p.top || b.y + b.radius > p.bottom) {
                    this.triggerGameOver();
                }
            }

            if (!p.passed && p.x + p.width / 2 < b.x) {
                p.passed = true;
                this.score++;
                this.onScoreChange(this.score);
                this.audio.playCoin();

                if (this.score % 10 === 0 && this.flap.pipeSpeed < 4) {
                    this.flap.pipeSpeed += 0.25;
                    this.flap.pipeSpawnInterval = Math.max(65, this.flap.pipeSpawnInterval - 5);
                }
            }
        });
    }

    renderFlap() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const b = this.flap.bird;

        this.ctx.fillStyle = this.colors.enemy;
        this.flap.pipes.forEach(p => {
            this.ctx.fillRect(p.x, 0, p.width, p.top);
            this.ctx.fillStyle = this.colors.accent;
            this.ctx.fillRect(p.x - 2, p.top - 8, p.width + 4, 8);
            this.ctx.fillStyle = this.colors.enemy;

            this.ctx.fillRect(p.x, p.bottom, p.width, this.height - p.bottom);
            this.ctx.fillStyle = this.colors.accent;
            this.ctx.fillRect(p.x - 2, p.bottom, p.width + 4, 8);
            this.ctx.fillStyle = this.colors.enemy;
        });

        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);
        
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(b.x + b.radius - 4, b.y - b.radius + 2, 2, 2);
        
        this.ctx.fillStyle = this.colors.accent2;
        this.ctx.fillRect(b.x - b.radius + 2, b.y - 2, 4, 4);

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 6: RETRO PIXEL BREAKOUT (BRICK BREAKER)
       ========================================================================= */
    initBreakout() {
        const pWidth = 55;
        this.breakout = {
            paddle: {
                x: this.width / 2 - pWidth / 2,
                y: this.height - 20,
                w: pWidth,
                h: 8,
                speed: 5
            },
            ball: {
                x: this.width / 2,
                y: this.height - 35,
                vx: 2.2,
                vy: -2.2,
                radius: 4,
                active: true
            },
            bricks: [],
            rows: 4,
            cols: 7,
            brickW: 46,
            brickH: 10,
            padding: 5,
            offsetX: 24,
            offsetY: 40
        };

        this.spawnBricks();
    }

    spawnBricks() {
        const b = this.breakout;
        b.bricks = [];
        for (let r = 0; r < b.rows; r++) {
            for (let c = 0; c < b.cols; c++) {
                b.bricks.push({
                    x: b.offsetX + c * (b.brickW + b.padding),
                    y: b.offsetY + r * (b.brickH + b.padding),
                    w: b.brickW,
                    h: b.brickH,
                    active: true,
                    color: r % 2 === 0 ? this.colors.enemy : this.colors.accent
                });
            }
        }
    }

    updateBreakout() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('breakout');
            }
            return;
        }
        if (this.state === 'paused') return;

        const b = this.breakout;
        const p = b.paddle;
        const ball = b.ball;

        if (this.inputs.left) {
            p.x -= p.speed;
        } else if (this.inputs.right) {
            p.x += p.speed;
        }

        if (p.x < 10) p.x = 10;
        if (p.x > this.width - p.w - 10) p.x = this.width - p.w - 10;

        ball.x += ball.vx;
        ball.y += ball.vy;

        if (ball.x - ball.radius < 6) {
            ball.x = 6 + ball.radius;
            ball.vx = -ball.vx;
            this.audio.playBeep(350, 0.04, 'sine');
        } else if (ball.x + ball.radius > this.width - 6) {
            ball.x = this.width - 6 - ball.radius;
            ball.vx = -ball.vx;
            this.audio.playBeep(350, 0.04, 'sine');
        }

        if (ball.y - ball.radius < 6) {
            ball.y = 6 + ball.radius;
            ball.vy = -ball.vy;
            this.audio.playBeep(350, 0.04, 'sine');
        }

        if (ball.y + ball.radius > this.height) {
            this.triggerGameOver();
            return;
        }

        if (ball.vy > 0 && ball.y + ball.radius >= p.y && ball.y - ball.radius <= p.y + p.h) {
            if (ball.x >= p.x && ball.x <= p.x + p.w) {
                ball.y = p.y - ball.radius;
                ball.vy = -ball.vy;
                
                const hitLoc = (ball.x - (p.x + p.w / 2)) / (p.w / 2);
                ball.vx = hitLoc * 3.5;
                
                this.audio.playBeep(500, 0.05, 'triangle');
            }
        }

        let activeBricks = 0;
        b.bricks.forEach(brick => {
            if (!brick.active) return;
            activeBricks++;

            if (ball.x + ball.radius >= brick.x && ball.x - ball.radius <= brick.x + brick.w &&
                ball.y + ball.radius >= brick.y && ball.y - ball.radius <= brick.y + brick.h) {
                
                brick.active = false;
                this.score += 10;
                this.onScoreChange(this.score);
                this.audio.playExplode();
                
                const overlapX = Math.min(ball.x + ball.radius - brick.x, brick.x + brick.w - (ball.x - ball.radius));
                const overlapY = Math.min(ball.y + ball.radius - brick.y, brick.y + brick.h - (ball.y - ball.radius));
                
                if (overlapX < overlapY) {
                    ball.vx = -ball.vx;
                } else {
                    ball.vy = -ball.vy;
                }
            }
        });

        if (activeBricks === 0) {
            this.audio.playWin();
            this.spawnBricks();
            ball.vx *= 1.1;
            ball.vy *= 1.1;
        }
    }

    renderBreakout() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const b = this.breakout;

        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(b.paddle.x, b.paddle.y, b.paddle.w, b.paddle.h);

        this.ctx.fillStyle = this.colors.bullet;
        this.ctx.beginPath();
        this.ctx.arc(b.ball.x, b.ball.y, b.ball.radius, 0, Math.PI * 2);
        this.ctx.fill();

        b.bricks.forEach(brick => {
            if (!brick.active) return;
            this.ctx.fillStyle = brick.color;
            this.ctx.fillRect(brick.x, brick.y, brick.w, brick.h);
            this.ctx.strokeStyle = this.colors.bg;
            this.ctx.strokeRect(brick.x, brick.y, brick.w, brick.h);
        });

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 7: ASTEROIDS DODGER
       ========================================================================= */
    initAsteroids() {
        this.asteroidsGame = {
            ship: {
                x: this.width / 2,
                y: this.height / 2,
                radius: 8,
                speed: 3
            },
            bullets: [],
            rocks: [],
            spawnTimer: 0,
            spawnInterval: 60,
            cooldown: 0
        };
    }

    spawnAsteroid() {
        const ag = this.asteroidsGame;
        const size = Math.random() * 12 + 10;
        
        let x, y;
        const edge = Math.floor(Math.random() * 4);
        if (edge === 0) {
            x = Math.random() * this.width;
            y = -size;
        } else if (edge === 1) {
            x = this.width + size;
            y = Math.random() * this.height;
        } else if (edge === 2) {
            x = Math.random() * this.width;
            y = this.height + size;
        } else {
            x = -size;
            y = Math.random() * this.height;
        }

        const angle = Math.atan2(ag.ship.y - y, ag.ship.x - x);
        const speed = Math.random() * 1.5 + 0.8;

        ag.rocks.push({
            x: x,
            y: y,
            radius: size,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed
        });
    }

    updateAsteroids() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('asteroids');
            }
            return;
        }
        if (this.state === 'paused') return;

        const ag = this.asteroidsGame;
        const s = ag.ship;

        if (this.inputs.left) s.x -= s.speed;
        if (this.inputs.right) s.x += s.speed;
        if (this.inputs.up) s.y -= s.speed;
        if (this.inputs.down) s.y += s.speed;

        if (s.x < 10) s.x = 10;
        if (s.x > this.width - 10) s.x = this.width - 10;
        if (s.y < 10) s.y = 10;
        if (s.y > this.height - 10) s.y = this.height - 10;

        ag.spawnTimer++;
        if (ag.spawnTimer >= ag.spawnInterval) {
            ag.spawnTimer = 0;
            this.spawnAsteroid();
            if (ag.spawnInterval > 25 && this.score > 0 && this.score % 100 === 0) {
                ag.spawnInterval -= 3;
            }
        }

        if (ag.cooldown > 0) ag.cooldown--;
        if ((this.inputs.a || this.isJustPressed('b')) && ag.cooldown === 0) {
            let dx = 0, dy = -1;
            if (this.inputs.left) { dx = -1; dy = 0; }
            if (this.inputs.right) { dx = 1; dy = 0; }
            if (this.inputs.down) { dy = 1; dx = 0; }
            if (this.inputs.up) { dy = -1; dx = 0; }
            
            const length = Math.sqrt(dx * dx + dy * dy);
            if (length > 0) {
                dx /= length;
                dy /= length;
            } else {
                dx = 0; dy = -1;
            }

            ag.bullets.push({
                x: s.x,
                y: s.y,
                vx: dx * 5.5,
                vy: dy * 5.5,
                radius: 2
            });
            this.audio.playLaser();
            ag.cooldown = 18;
        }

        ag.bullets.forEach((b, bIdx) => {
            b.x += b.vx;
            b.y += b.vy;

            if (b.x < 0 || b.x > this.width || b.y < 0 || b.y > this.height) {
                ag.bullets.splice(bIdx, 1);
            }
        });

        ag.rocks.forEach((r, rIdx) => {
            r.x += r.vx;
            r.y += r.vy;

            if (r.x < -100 || r.x > this.width + 100 || r.y < -100 || r.y > this.height + 100) {
                ag.rocks.splice(rIdx, 1);
                return;
            }

            const distShip = Math.hypot(s.x - r.x, s.y - r.y);
            if (distShip < s.radius + r.radius - 2) {
                this.audio.playExplode();
                this.triggerGameOver();
            }

            ag.bullets.forEach((b, bIdx) => {
                const distBullet = Math.hypot(b.x - r.x, b.y - r.y);
                if (distBullet < b.radius + r.radius) {
                    ag.rocks.splice(rIdx, 1);
                    ag.bullets.splice(bIdx, 1);
                    this.score += 15;
                    this.onScoreChange(this.score);
                    this.audio.playExplode();
                }
            });
        });
    }

    renderAsteroids() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const ag = this.asteroidsGame;

        this.ctx.fillStyle = this.colors.player;
        const s = ag.ship;
        this.ctx.beginPath();
        this.ctx.moveTo(s.x, s.y - s.radius);
        this.ctx.lineTo(s.x - s.radius, s.y + s.radius);
        this.ctx.lineTo(s.x + s.radius, s.y + s.radius);
        this.ctx.closePath();
        this.ctx.fill();

        this.ctx.fillStyle = this.colors.bullet;
        ag.bullets.forEach(b => {
            this.ctx.beginPath();
            this.ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
            this.ctx.fill();
        });

        ag.rocks.forEach(r => {
            this.ctx.strokeStyle = this.colors.enemy;
            this.ctx.lineWidth = 2;
            this.ctx.fillStyle = 'rgba(255, 23, 68, 0.05)';
            this.ctx.beginPath();
            this.ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
        });

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 8: MAZE COLLECTOR (PAC-BOY)
       ========================================================================= */
    initMaze() {
        this.mazeGame = {
            gridSize: 20,
            map: [
                [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
                [1,0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0,0,0,1],
                [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,1,0,1],
                [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,1,0,1],
                [1,1,1,0,1,1,1,1,0,1,0,1,1,1,1,1,0,1,0,1],
                [1,0,0,0,1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,1],
                [1,0,1,0,1,0,1,1,1,0,1,1,1,0,1,0,1,1,0,1],
                [1,0,1,0,0,0,1,0,0,0,0,0,1,0,0,0,1,0,0,1],
                [1,0,1,1,1,1,1,0,1,1,1,0,1,1,1,1,1,0,1,1],
                [1,0,0,0,0,0,0,0,1,0,1,0,0,0,0,0,0,0,0,1],
                [1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,1,1,1,0,1],
                [1,0,1,0,0,0,1,0,0,0,0,0,1,0,0,0,1,0,0,1],
                [1,0,1,0,1,1,1,1,1,1,1,1,1,1,1,0,1,0,1,1],
                [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
                [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
            ],
            player: {
                x: 30,
                y: 30,
                radius: 7,
                speed: 2,
                dx: 0,
                dy: 0,
                nextDx: 0,
                nextDy: 0
            },
            ghosts: [
                { x: 370, y: 270, dx: -2, dy: 0, speed: 1.5, color: '#ff1744' },
                { x: 370, y: 30, dx: 0, dy: 2, speed: 1.2, color: '#e040fb' }
            ],
            dots: []
        };

        this.spawnDots();
    }

    spawnDots() {
        const mg = this.mazeGame;
        mg.dots = [];
        for (let r = 0; r < mg.map.length; r++) {
            for (let c = 0; c < mg.map[r].length; c++) {
                if (mg.map[r][c] === 0) {
                    mg.dots.push({
                        x: c * mg.gridSize + mg.gridSize / 2,
                        y: r * mg.gridSize + mg.gridSize / 2,
                        active: true
                    });
                }
            }
        }
    }

    checkWallCollision(x, y, radius) {
        const mg = this.mazeGame;
        const gs = mg.gridSize;

        const points = [
            { x: x - radius, y: y - radius },
            { x: x + radius, y: y - radius },
            { x: x - radius, y: y + radius },
            { x: x + radius, y: y + radius }
        ];

        for (let p of points) {
            const col = Math.floor(p.x / gs);
            const row = Math.floor(p.y / gs);

            if (col < 0 || col >= 20 || row < 0 || row >= 15) return true;
            if (mg.map[row][col] === 1) return true;
        }
        return false;
    }

    updateMaze() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('maze');
            }
            return;
        }
        if (this.state === 'paused') return;

        const mg = this.mazeGame;
        const p = mg.player;

        if (this.inputs.left) { p.nextDx = -p.speed; p.nextDy = 0; }
        else if (this.inputs.right) { p.nextDx = p.speed; p.nextDy = 0; }
        else if (this.inputs.up) { p.nextDy = -p.speed; p.nextDx = 0; }
        else if (this.inputs.down) { p.nextDy = p.speed; p.nextDx = 0; }

        if (p.nextDx !== 0 || p.nextDy !== 0) {
            if (!this.checkWallCollision(p.x + p.nextDx, p.y + p.nextDy, p.radius)) {
                p.dx = p.nextDx;
                p.dy = p.nextDy;
            }
        }

        if (!this.checkWallCollision(p.x + p.dx, p.y + p.dy, p.radius)) {
            p.x += p.dx;
            p.y += p.dy;
        } else {
            p.dx = 0;
            p.dy = 0;
        }

        let remainingDots = 0;
        mg.dots.forEach(d => {
            if (!d.active) return;
            remainingDots++;

            const dist = Math.hypot(p.x - d.x, p.y - d.y);
            if (dist < p.radius + 3) {
                d.active = false;
                this.score += 5;
                this.onScoreChange(this.score);
                this.audio.playBeep(800, 0.03, 'sine');
            }
        });

        if (remainingDots === 0) {
            this.audio.playWin();
            this.spawnDots();
            mg.ghosts.forEach(g => {
                g.speed += 0.25;
            });
        }

        mg.ghosts.forEach(g => {
            const cellX = Math.floor(g.x / mg.gridSize) * mg.gridSize + mg.gridSize/2;
            const cellY = Math.floor(g.y / mg.gridSize) * mg.gridSize + mg.gridSize/2;

            const distToCellCenter = Math.hypot(g.x - cellX, g.y - cellY);
            if (distToCellCenter < 1.5) {
                g.x = cellX;
                g.y = cellY;

                const dirs = [
                    { dx: g.speed, dy: 0 },
                    { dx: -g.speed, dy: 0 },
                    { dx: 0, dy: g.speed },
                    { dx: 0, dy: -g.speed }
                ];
                
                const validDirs = dirs.filter(d => {
                    if (this.checkWallCollision(g.x + d.dx * 6, g.y + d.dy * 6, 6)) return false;
                    if (d.dx === -g.dx && d.dy === -g.dy) return false;
                    return true;
                });

                if (validDirs.length > 0) {
                    validDirs.sort((a, b) => {
                        const distA = Math.hypot((g.x + a.dx * 10) - p.x, (g.y + a.dy * 10) - p.y);
                        const distB = Math.hypot((g.x + b.dx * 10) - p.x, (g.y + b.dy * 10) - p.y);
                        return distA - distB;
                    });
                    
                    const chosen = Math.random() < 0.65 ? validDirs[0] : (validDirs[1] || validDirs[0]);
                    g.dx = chosen.dx;
                    g.dy = chosen.dy;
                } else {
                    g.dx = -g.dx;
                    g.dy = -g.dy;
                }
            }

            g.x += g.dx;
            g.y += g.dy;

            const distToPlayer = Math.hypot(p.x - g.x, p.y - g.y);
            if (distToPlayer < p.radius + 6) {
                this.audio.playExplode();
                this.triggerGameOver();
            }
        });
    }

    renderMaze() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const mg = this.mazeGame;
        const gs = mg.gridSize;

        for (let r = 0; r < mg.map.length; r++) {
            for (let c = 0; c < mg.map[r].length; c++) {
                if (mg.map[r][c] === 1) {
                    this.ctx.fillStyle = this.colors.accent;
                    this.ctx.fillRect(c * gs, r * gs, gs, gs);
                    this.ctx.strokeStyle = '#050505';
                    this.ctx.lineWidth = 1;
                    this.ctx.strokeRect(c * gs, r * gs, gs, gs);
                }
            }
        }

        this.ctx.fillStyle = this.colors.text;
        mg.dots.forEach(d => {
            if (!d.active) return;
            this.ctx.beginPath();
            this.ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
            this.ctx.fill();
        });

        this.ctx.fillStyle = this.colors.player;
        this.ctx.beginPath();
        this.ctx.arc(mg.player.x, mg.player.y, mg.player.radius, 0.2 * Math.PI, 1.8 * Math.PI);
        this.ctx.lineTo(mg.player.x, mg.player.y);
        this.ctx.fill();

        mg.ghosts.forEach(g => {
            this.ctx.fillStyle = g.color;
            this.ctx.beginPath();
            this.ctx.arc(g.x, g.y - 1, 6, Math.PI, 0, false);
            this.ctx.lineTo(g.x + 6, g.y + 6);
            this.ctx.lineTo(g.x + 3, g.y + 4);
            this.ctx.lineTo(g.x, g.y + 6);
            this.ctx.lineTo(g.x - 3, g.y + 4);
            this.ctx.lineTo(g.x - 6, g.y + 6);
            this.ctx.closePath();
            this.ctx.fill();

            this.ctx.fillStyle = '#ffffff';
            this.ctx.fillRect(g.x - 4, g.y - 2, 2, 2);
            this.ctx.fillRect(g.x + 2, g.y - 2, 2, 2);
        });

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 9: PIXEL CLIMBER (JUMPING CLIMBER)
       ========================================================================= */
    initClimber() {
        this.climberGame = {
            player: {
                x: this.width / 2,
                y: this.height - 40,
                w: 14,
                h: 14,
                vx: 0,
                vy: 0,
                speed: 4,
                gravity: 0.22,
                jumpForce: -6.6
            },
            platforms: [],
            cameraY: 0,
            platW: 55,
            platH: 8
        };

        const cg = this.climberGame;
        cg.platforms.push({ x: this.width / 2 - cg.platW / 2, y: this.height - 20, w: cg.platW, h: cg.platH });

        for (let i = 0; i < 7; i++) {
            cg.platforms.push({
                x: Math.random() * (this.width - cg.platW - 20) + 10,
                y: this.height - 70 - i * 42,
                w: cg.platW,
                h: cg.platH
            });
        }
    }

    updateClimber() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('climber');
            }
            return;
        }
        if (this.state === 'paused') return;

        const cg = this.climberGame;
        const p = cg.player;

        if (this.inputs.left) {
            p.vx = -p.speed;
        } else if (this.inputs.right) {
            p.vx = p.speed;
        } else {
            p.vx = 0;
        }

        p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -p.w) p.x = this.width;
        if (p.x > this.width) p.x = -p.w;

        if (p.vy > 0) {
            cg.platforms.forEach(plat => {
                if (p.x + p.w > plat.x && p.x < plat.x + plat.w &&
                    p.y + p.h >= plat.y && p.y + p.h <= plat.y + 10) {
                    p.y = plat.y - p.h;
                    p.vy = p.jumpForce;
                    this.audio.playBeep(600, 0.05, 'triangle');
                }
            });
        }

        const targetCamY = p.y - this.height / 2;
        if (targetCamY < cg.cameraY) {
            const diff = cg.cameraY - targetCamY;
            cg.cameraY -= diff * 0.1;
        }

        cg.platforms.forEach((plat, index) => {
            if (plat.y - cg.cameraY > this.height + 20) {
                cg.platforms.splice(index, 1);
                
                let highestY = this.height;
                cg.platforms.forEach(pl => {
                    if (pl.y < highestY) highestY = pl.y;
                });

                cg.platforms.push({
                    x: Math.random() * (this.width - cg.platW - 20) + 10,
                    y: highestY - 42,
                    w: cg.platW,
                    h: cg.platH
                });
            }
        });

        const currentScore = Math.floor(-cg.cameraY / 8);
        if (currentScore > this.score) {
            this.score = currentScore;
            this.onScoreChange(this.score);
        }

        if (p.y - cg.cameraY > this.height + 20) {
            this.triggerGameOver();
        }
    }

    renderClimber() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const cg = this.climberGame;
        const cam = cg.cameraY;

        cg.platforms.forEach(plat => {
            const screenY = plat.y - cam;
            if (screenY >= -10 && screenY <= this.height + 10) {
                this.ctx.fillStyle = this.colors.accent;
                this.ctx.fillRect(plat.x, screenY, plat.w, plat.h);
                this.ctx.fillStyle = this.colors.bullet;
                this.ctx.fillRect(plat.x, screenY, plat.w, 2);
            }
        });

        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(cg.player.x, cg.player.y - cam, cg.player.w, cg.player.h);

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 10: ROAD FIGHTER (RETRO RACER)
       ========================================================================= */
    initRacer() {
        this.racerGame = {
            player: {
                x: this.width / 2 - 9,
                y: this.height - 50,
                w: 18,
                h: 28,
                speed: 3.8
            },
            roadLeft: 110,
            roadRight: 290,
            roadScroll: 0,
            scrollSpeed: 4.5,
            enemies: [],
            spawnTimer: 0,
            spawnInterval: 50
        };
    }

    spawnRacerEnemy() {
        const rg = this.racerGame;
        const lanes = [
            rg.roadLeft + 15,
            rg.roadLeft + 65,
            rg.roadLeft + 115
        ];
        
        const laneX = lanes[Math.floor(Math.random() * lanes.length)];
        
        rg.enemies.push({
            x: laneX,
            y: -40,
            w: 18,
            h: 28,
            speed: Math.random() * 1.5 + 2
        });
    }

    updateRacer() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('racer');
            }
            return;
        }
        if (this.state === 'paused') return;

        const rg = this.racerGame;
        const p = rg.player;

        if (this.inputs.left) p.x -= p.speed;
        if (this.inputs.right) p.x += p.speed;

        if (p.x < rg.roadLeft + 5) p.x = rg.roadLeft + 5;
        if (p.x > rg.roadRight - p.w - 5) p.x = rg.roadRight - p.w - 5;

        rg.roadScroll = (rg.roadScroll + rg.scrollSpeed) % 40;

        rg.spawnTimer++;
        if (rg.spawnTimer >= rg.spawnInterval) {
            rg.spawnTimer = 0;
            this.spawnRacerEnemy();
        }

        rg.enemies.forEach((e, index) => {
            e.y += rg.scrollSpeed - e.speed;

            if (e.y > this.height) {
                rg.enemies.splice(index, 1);
                this.score += 10;
                this.onScoreChange(this.score);
                this.audio.playCoin();
                return;
            }

            if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
                this.audio.playExplode();
                this.triggerGameOver();
            }
        });
    }

    renderRacer() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const rg = this.racerGame;

        this.ctx.fillStyle = this.theme === 'gameboy' ? '#306230' : '#1e3d14';
        this.ctx.fillRect(0, 0, rg.roadLeft, this.height);
        this.ctx.fillRect(rg.roadRight, 0, this.width - rg.roadRight, this.height);

        this.ctx.fillStyle = this.theme === 'gameboy' ? '#8bac0f' : '#2c2c2c';
        this.ctx.fillRect(rg.roadLeft, 0, rg.roadRight - rg.roadLeft, this.height);

        this.ctx.fillStyle = this.colors.accent;
        this.ctx.fillRect(rg.roadLeft - 4, 0, 4, this.height);
        this.ctx.fillRect(rg.roadRight, 0, 4, this.height);

        this.ctx.fillStyle = '#ffffff';
        if (this.theme === 'gameboy') this.ctx.fillStyle = '#0f380f';
        const lineOffset = Math.floor(rg.roadScroll);
        
        for (let y = -40; y < this.height + 40; y += 40) {
            this.ctx.fillRect(rg.roadLeft + 55, y + lineOffset, 4, 15);
            this.ctx.fillRect(rg.roadLeft + 115, y + lineOffset, 4, 15);
        }

        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(rg.player.x, rg.player.y, rg.player.w, rg.player.h);
        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(rg.player.x - 2, rg.player.y + 3, 2, 6);
        this.ctx.fillRect(rg.player.x + rg.player.w, rg.player.y + 3, 2, 6);
        this.ctx.fillRect(rg.player.x - 2, rg.player.y + 18, 2, 6);
        this.ctx.fillRect(rg.player.x + rg.player.w, rg.player.y + 18, 2, 6);

        rg.enemies.forEach(e => {
            this.ctx.fillStyle = this.colors.enemy;
            this.ctx.fillRect(e.x, e.y, e.w, e.h);
            this.ctx.fillStyle = '#000000';
            this.ctx.fillRect(e.x - 2, e.y + 3, 2, 6);
            this.ctx.fillRect(e.x + e.w, e.y + 3, 2, 6);
            this.ctx.fillRect(e.x - 2, e.y + 18, 2, 6);
            this.ctx.fillRect(e.x + e.w, e.y + 18, 2, 6);
        });

        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 11: PIXEL FROG (FROGGER CLONE)
       ========================================================================= */
    initFrog() {
        const startY = 265;
        this.frogGame = {
            player: {
                x: this.width / 2 - 8,
                y: startY,
                w: 16,
                h: 16
            },
            cars: [
                // Lane 1 (Left)
                { x: 100, y: 220, speed: -1.8, w: 25, h: 12, color: this.colors.enemy },
                { x: 260, y: 220, speed: -1.8, w: 25, h: 12, color: this.colors.enemy },
                // Lane 2 (Right)
                { x: 50, y: 180, speed: 1.5, w: 32, h: 12, color: this.colors.accent2 },
                { x: 220, y: 180, speed: 1.5, w: 32, h: 12, color: this.colors.accent2 },
                // Lane 3 (Left)
                { x: 120, y: 140, speed: -2.2, w: 24, h: 12, color: this.colors.enemy }
            ],
            logs: [
                // Lane 4 (Right)
                { x: 40, y: 90, speed: 1.2, w: 65, h: 16 },
                { x: 200, y: 90, speed: 1.2, w: 65, h: 16 },
                // Lane 5 (Left)
                { x: 100, y: 55, speed: -1.4, w: 55, h: 16 },
                { x: 260, y: 55, speed: -1.4, w: 55, h: 16 }
            ],
            safetyDocks: [
                { x: 60, y: 20, active: false, size: 20 },
                { x: 190, y: 20, active: false, size: 20 },
                { x: 320, y: 20, active: false, size: 20 }
            ],
            step: 20,
            startY: startY
        };
    }

    updateFrog() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('frog');
            }
            return;
        }
        if (this.state === 'paused') return;

        const fg = this.frogGame;
        const p = fg.player;

        // Discrete movements based on button hits
        if (this.isJustPressed('left')) {
            p.x -= fg.step;
            this.audio.playBeep(450, 0.04, 'triangle');
        } else if (this.isJustPressed('right')) {
            p.x += fg.step;
            this.audio.playBeep(450, 0.04, 'triangle');
        } else if (this.isJustPressed('up')) {
            p.y -= fg.step;
            this.audio.playBeep(500, 0.04, 'triangle');
        } else if (this.isJustPressed('down')) {
            p.y += fg.step;
            this.audio.playBeep(400, 0.04, 'triangle');
        }

        // Clamp screen boundaries
        if (p.x < 10) p.x = 10;
        if (p.x > this.width - p.w - 10) p.x = this.width - p.w - 10;
        if (p.y > fg.startY) p.y = fg.startY;

        // Move Cars
        fg.cars.forEach(car => {
            car.x += car.speed;
            
            // Loop screen wrap
            if (car.speed < 0 && car.x < -car.w) car.x = this.width;
            if (car.speed > 0 && car.x > this.width) car.x = -car.w;

            // Frog vs Car Collision Check
            if (p.x < car.x + car.w && p.x + p.w > car.x && p.y < car.y + car.h && p.y + p.h > car.y) {
                this.audio.playExplode();
                this.triggerGameOver();
            }
        });

        // Move Logs
        fg.logs.forEach(log => {
            log.x += log.speed;
            if (log.speed < 0 && log.x < -log.w) log.x = this.width;
            if (log.speed > 0 && log.x > this.width) log.x = -log.w;
        });

        // River area rules (between y = 50 and y = 110)
        if (p.y < 120 && p.y > 45) {
            let onLog = false;
            fg.logs.forEach(log => {
                if (p.x + p.w / 2 > log.x && p.x + p.w / 2 < log.x + log.w &&
                    p.y + p.h / 2 > log.y && p.y + p.h / 2 < log.y + log.h) {
                    onLog = true;
                    p.x += log.speed; // carry frog along with log speed
                }
            });

            if (!onLog) {
                this.audio.playExplode(); // drown sound
                this.triggerGameOver();
                return;
            }
        }

        // Reaching Docks
        if (p.y <= 30) {
            let landed = false;
            fg.safetyDocks.forEach(dock => {
                // Check if close to dock X
                if (Math.abs((p.x + p.w/2) - (dock.x + dock.size/2)) < 25) {
                    if (!dock.active) {
                        dock.active = true;
                        landed = true;
                        this.score += 100;
                        this.onScoreChange(this.score);
                        this.audio.playCoin();
                        p.x = this.width / 2 - 8;
                        p.y = fg.startY;
                    }
                }
            });

            if (!landed) {
                // Missed dock or hit active dock
                this.audio.playExplode();
                this.triggerGameOver();
                return;
            }

            // Check Win Condition (all docks filled)
            const activeCount = fg.safetyDocks.filter(d => d.active).length;
            if (activeCount === fg.safetyDocks.length) {
                this.audio.playWin();
                this.score += 200;
                this.onScoreChange(this.score);
                // Reset docks and speed up cars
                fg.safetyDocks.forEach(d => d.active = false);
                fg.cars.forEach(c => c.speed *= 1.2);
            }
        }
    }

    renderFrog() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const fg = this.frogGame;

        // Draw River blue background
        this.ctx.fillStyle = this.theme === 'gameboy' ? '#306230' : '#002244';
        this.ctx.fillRect(0, 45, this.width, 70);

        // Draw Safety banks (Top, Middle divider, Bottom start)
        this.ctx.fillStyle = this.theme === 'gameboy' ? '#8bac0f' : '#2e7d32';
        this.ctx.fillRect(0, 245, this.width, 55); // Bottom
        this.ctx.fillRect(0, 120, this.width, 20); // Divider

        // Draw top bank & docks spaces
        this.ctx.fillStyle = this.theme === 'gameboy' ? '#306230' : '#1b5e20';
        this.ctx.fillRect(0, 0, this.width, 45);

        // Draw Safety Docks
        fg.safetyDocks.forEach(dock => {
            this.ctx.fillStyle = dock.active ? this.colors.player : '#000000';
            if (this.theme === 'gameboy') this.ctx.fillStyle = dock.active ? '#0f380f' : '#8bac0f';
            
            this.ctx.fillRect(dock.x, dock.y, dock.size, dock.size);
            this.ctx.strokeStyle = this.colors.accent;
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(dock.x, dock.y, dock.size, dock.size);
        });

        // Draw Logs
        this.ctx.fillStyle = this.theme === 'gameboy' ? '#0f380f' : '#8d6e63';
        fg.logs.forEach(log => {
            this.ctx.fillRect(log.x, log.y, log.w, log.h);
        });

        // Draw Cars
        fg.cars.forEach(car => {
            this.ctx.fillStyle = car.color;
            this.ctx.fillRect(car.x, car.y, car.w, car.h);
            // tires
            this.ctx.fillStyle = '#000000';
            this.ctx.fillRect(car.x + 3, car.y - 1, 4, 1);
            this.ctx.fillRect(car.x + car.w - 7, car.y - 1, 4, 1);
            this.ctx.fillRect(car.x + 3, car.y + car.h, 4, 1);
            this.ctx.fillRect(car.x + car.w - 7, car.y + car.h, 4, 1);
        });

        // Draw Frog Player (Green block)
        this.ctx.fillStyle = this.colors.player;
        if (this.theme === 'gameboy') this.ctx.fillStyle = '#0f380f';
        this.ctx.fillRect(fg.player.x, fg.player.y, fg.player.w, fg.player.h);

        // Eyes
        this.ctx.fillStyle = '#ffffff';
        this.ctx.fillRect(fg.player.x + 2, fg.player.y + 2, 2, 2);
        this.ctx.fillRect(fg.player.x + fg.player.w - 4, fg.player.y + 2, 2, 2);

        // Frame Border
        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       GAME 12: COPTER ESCAPE (HELI CAVE)
       ========================================================================= */
    initCopter() {
        this.copterGame = {
            copter: {
                x: 80,
                y: 150,
                radius: 7,
                vy: 0,
                gravity: 0.22,
                lift: -4.5
            },
            cavern: [],
            cavernWidth: 10,
            cavernSpeed: 2.2,
            obstacles: [],
            spawnTimer: 0,
            spawnInterval: 120,
            tick: 0
        };

        const cg = this.copterGame;
        
        // Initialize cavern blocks
        const colsCount = Math.floor(this.width / cg.cavernWidth) + 2;
        let currentTop = 40;
        let currentBottom = 260;

        for (let i = 0; i < colsCount; i++) {
            cg.cavern.push({
                x: i * cg.cavernWidth,
                top: currentTop,
                bottom: currentBottom
            });
        }
    }

    updateCopter() {
        if (this.state === 'gameover') {
            if (this.isJustPressed('start') || this.isJustPressed('a')) {
                this.start('copter');
            }
            return;
        }
        if (this.state === 'paused') return;

        const cg = this.copterGame;
        const b = cg.copter;

        // Thrust input (A or Up)
        if (this.inputs.a || this.inputs.up) {
            b.vy = b.lift;
            this.audio.playBeep(250, 0.04, 'triangle');
        }

        // Apply physics
        b.vy += b.gravity;
        b.y += b.vy;

        // Cavern scroll (Shift left)
        cg.cavern.forEach(col => {
            col.x -= cg.cavernSpeed;
        });

        // Recycle columns
        if (cg.cavern[0].x + cg.cavernWidth < 0) {
            cg.cavern.shift();
            
            // Get last column stats
            const lastCol = cg.cavern[cg.cavern.length - 1];
            
            // Random walk cavern height
            let newTop = lastCol.top + Math.floor((Math.random() - 0.5) * 8);
            let newBottom = lastCol.bottom + Math.floor((Math.random() - 0.5) * 8);
            
            // Limit boundaries
            if (newTop < 20) newTop = 20;
            if (newTop > 100) newTop = 100;
            if (newBottom > 280) newBottom = 280;
            if (newBottom < 200) newBottom = 200;
            
            // Enforce minimum gap
            const gap = newBottom - newTop;
            if (gap < 120) {
                newBottom = newTop + 120;
            }

            cg.cavern.push({
                x: lastCol.x + cg.cavernWidth,
                top: newTop,
                bottom: newBottom
            });
        }

        // Copter vs Cavern Collision Check
        const colIdx = Math.floor(b.x / cg.cavernWidth);
        if (colIdx >= 0 && colIdx < cg.cavern.length) {
            const col = cg.cavern[colIdx];
            if (b.y - b.radius < col.top || b.y + b.radius > col.bottom) {
                this.audio.playExplode();
                this.triggerGameOver();
                return;
            }
        }

        // Spawn obstacles
        cg.spawnTimer++;
        if (cg.spawnTimer >= cg.spawnInterval) {
            cg.spawnTimer = 0;
            
            // Spawn inside the cavern gap
            const lastCol = cg.cavern[cg.cavern.length - 1];
            const gapCenter = (lastCol.top + lastCol.bottom) / 2;
            
            cg.obstacles.push({
                x: this.width,
                y: gapCenter - 15 + (Math.random() - 0.5) * 20,
                w: 15,
                h: 30,
                passed: false
            });
        }

        // Move obstacles and check collisions
        cg.obstacles.forEach((obs, index) => {
            obs.x -= cg.cavernSpeed;

            if (obs.x + obs.w < 0) {
                cg.obstacles.splice(index, 1);
                return;
            }

            // Copter vs Obstacle Collision Check
            if (b.x + b.radius > obs.x && b.x - b.radius < obs.x + obs.w &&
                b.y + b.radius > obs.y && b.y - b.radius < obs.y + obs.h) {
                this.audio.playExplode();
                this.triggerGameOver();
                return;
            }

            // Score point
            if (!obs.passed && obs.x + obs.w / 2 < b.x) {
                obs.passed = true;
                this.score += 10;
                this.onScoreChange(this.score);
                this.audio.playCoin();
            }
        });
    }

    renderCopter() {
        this.ctx.fillStyle = this.colors.bg;
        this.ctx.fillRect(0, 0, this.width, this.height);

        const cg = this.copterGame;
        const b = cg.copter;

        // Draw Cavern Top & Bottom blocks
        this.ctx.fillStyle = this.colors.accent;
        this.ctx.beginPath();
        
        // Top boundary path
        this.ctx.moveTo(cg.cavern[0].x, 0);
        cg.cavern.forEach(col => {
            this.ctx.lineTo(col.x, col.top);
        });
        this.ctx.lineTo(this.width + 10, 0);
        this.ctx.closePath();
        this.ctx.fill();

        // Bottom boundary path
        this.ctx.beginPath();
        this.ctx.moveTo(cg.cavern[0].x, this.height);
        cg.cavern.forEach(col => {
            this.ctx.lineTo(col.x, col.bottom);
        });
        this.ctx.lineTo(this.width + 10, this.height);
        this.ctx.closePath();
        this.ctx.fill();

        // Draw Obstacles
        this.ctx.fillStyle = this.colors.enemy;
        cg.obstacles.forEach(obs => {
            this.ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        });

        // Draw Copter (Heli block with rotor line)
        this.ctx.fillStyle = this.colors.player;
        this.ctx.fillRect(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);
        
        // Heli tail
        this.ctx.fillRect(b.x - b.radius - 6, b.y - 2, 6, 4);
        this.ctx.fillRect(b.x - b.radius - 8, b.y - 5, 2, 6); // tail wing

        // Rotor blades (animated rotor line)
        this.ctx.fillStyle = this.colors.bullet;
        const rotorOffset = (Date.now() / 50) % 2 === 0 ? 8 : 4;
        this.ctx.fillRect(b.x - rotorOffset, b.y - b.radius - 3, rotorOffset * 2, 2); // blade
        this.ctx.fillRect(b.x - 1, b.y - b.radius - 2, 2, 2); // blade stand

        // Frame Border
        this.ctx.strokeStyle = this.colors.accent;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(0, 0, this.width, this.height);
    }

    /* =========================================================================
       UNIVERSAL ROUTING & UPDATE LOOPS
       ========================================================================= */
    update() {
        if (this.activeGame === 'snake') {
            this.updateSnake();
        } else if (this.activeGame === 'space') {
            this.updateSpaceInvaders();
        } else if (this.activeGame === 'stacker') {
            this.updateStacker();
        } else if (this.activeGame === 'pong') {
            this.updatePong();
        } else if (this.activeGame === 'flap') {
            this.updateFlap();
        } else if (this.activeGame === 'breakout') {
            this.updateBreakout();
        } else if (this.activeGame === 'asteroids') {
            this.updateAsteroids();
        } else if (this.activeGame === 'maze') {
            this.updateMaze();
        } else if (this.activeGame === 'climber') {
            this.updateClimber();
        } else if (this.activeGame === 'racer') {
            this.updateRacer();
        } else if (this.activeGame === 'frog') {
            this.updateFrog();
        } else if (this.activeGame === 'copter') {
            this.updateCopter();
        }
    }

    render() {
        if (this.activeGame === 'snake') {
            this.renderSnake();
        } else if (this.activeGame === 'space') {
            this.renderSpaceInvaders();
        } else if (this.activeGame === 'stacker') {
            this.renderStacker();
        } else if (this.activeGame === 'pong') {
            this.renderPong();
        } else if (this.activeGame === 'flap') {
            this.renderFlap();
        } else if (this.activeGame === 'breakout') {
            this.renderBreakout();
        } else if (this.activeGame === 'asteroids') {
            this.renderAsteroids();
        } else if (this.activeGame === 'maze') {
            this.renderMaze();
        } else if (this.activeGame === 'climber') {
            this.renderClimber();
        } else if (this.activeGame === 'racer') {
            this.renderRacer();
        } else if (this.activeGame === 'frog') {
            this.renderFrog();
        } else if (this.activeGame === 'copter') {
            this.renderCopter();
        }
    }
}
