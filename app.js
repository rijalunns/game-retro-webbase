// Console Database
const CONSOLE_DATA = {
    nes: {
        name: "Nintendo (NES)",
        fullName: "Nintendo Entertainment System",
        year: "1983",
        description: "Konsol legendaris generasi ketiga dari Nintendo yang mempopulerkan kembali industri video game pasca keruntuhan game di tahun 1983. Terkenal dengan game-game legendaris yang mendefinisikan genre dan estetika 8-bit.",
        specs: {
            cpu: "Ricoh 2A03 8-bit (1.79 MHz)",
            graphics: "256x240 piksel, 25 warna simultan",
            ram: "2 KB Work RAM + 2 KB Video RAM",
            audio: "5-channel PSG (Pulse, Triangle, Noise)"
        },
        games: [
            { name: "Super Mario Bros. 3", genre: "Platformer", rank: "01" },
            { name: "The Legend of Zelda", genre: "Action-Adventure", rank: "02" },
            { name: "Metroid", genre: "Action-SciFi", rank: "03" }
        ]
    },
    gameboy: {
        name: "Game Boy",
        fullName: "Nintendo Game Boy Color",
        year: "1989",
        description: "Handheld paling ikonik sepanjang sejarah yang terjual ratusan juta unit. Dengan layar monokromnya, ia menawarkan portabilitas bermain game di mana saja dengan daya tahan baterai luar biasa.",
        specs: {
            cpu: "Sharp LR35902 8-bit (4.19 MHz)",
            graphics: "160x144 piksel, 4 gradasi warna abu-hijau",
            ram: "8 KB Work RAM + 8 KB Video RAM",
            audio: "4-channel FM stereo sound"
        },
        games: [
            { name: "Tetris", genre: "Puzzle Block", rank: "01" },
            { name: "Pokémon Red & Blue", genre: "RPG Adventure", rank: "02" },
            { name: "The Legend of Zelda: Link's Awakening", genre: "Action-Adventure", rank: "03" }
        ]
    },
    sega: {
        name: "Sega Genesis",
        fullName: "Sega Genesis / Mega Drive",
        year: "1988",
        description: "Konsol 16-bit Sega yang bersaing ketat dengan SNES melalui kampanye pemasaran agresif 'Genesis does what Nintendon't'. Membawa karakter maskot berkecepatan tinggi, Sonic the Hedgehog.",
        specs: {
            cpu: "Motorola 68000 16-bit (7.67 MHz)",
            graphics: "320x224 piksel, 64 warna simultan",
            ram: "64 KB Main RAM + 64 KB Video RAM",
            audio: "Yamaha YM2612 6-channel FM synthesizer"
        },
        games: [
            { name: "Sonic the Hedgehog 2", genre: "Speed Platformer", rank: "01" },
            { name: "Streets of Rage 2", genre: "Beat 'em up", rank: "02" },
            { name: "Phantasy Star IV", genre: "RPG Fantasy", rank: "03" }
        ]
    },
    ps1: {
        name: "PlayStation 1",
        fullName: "Sony PlayStation (PS1)",
        year: "1994",
        description: "Konsol pertama Sony yang mengguncang dunia game dengan teknologi CD-ROM dan performa rendering 3D revolusioner. Menghadirkan era baru grafis game sinematik dan penyimpanan data memory card.",
        specs: {
            cpu: "MIPS R3000A 32-bit RISC (33.86 MHz)",
            graphics: "360.000 poligon/detik, resolusi 640x480",
            ram: "2 MB Main RAM + 1 MB Video RAM",
            audio: "24-channel ADPCM, kualitas suara CD"
        },
        games: [
            { name: "Final Fantasy VII", genre: "RPG Cinematic", rank: "01" },
            { name: "Metal Gear Solid", genre: "Tactical Stealth", rank: "02" },
            { name: "Castlevania: Symphony of the Night", genre: "Metroidvania", rank: "03" }
        ]
    }
};

document.addEventListener("DOMContentLoaded", () => {
    // --- Elements ---
    const playZone = document.getElementById("play-zone");
    const canvas = document.getElementById("game-canvas");
    const scoreVal = document.getElementById("score-value");
    
    // Menu Overlay and UI buttons
    const menuOverlay = document.getElementById("menu-overlay");
    const gameButtons = document.querySelectorAll(".menu-btn");
    const statusOverlay = document.getElementById("status-overlay");
    const statusText = document.getElementById("status-text");
    const statusSubtext = document.getElementById("status-subtext");
    
    // Header controls
    const toggleSoundBtn = document.getElementById("toggle-sound");
    const toggleCrtBtn = document.getElementById("toggle-crt");
    const toggleFullscreenBtn = document.getElementById("toggle-fullscreen");
    
    // Museum cards info
    const infoTitle = document.getElementById("info-title");
    const infoYear = document.getElementById("info-year");
    const infoDesc = document.getElementById("info-desc");
    const specCpu = document.getElementById("spec-cpu");
    const specGfx = document.getElementById("spec-gfx");
    const specRam = document.getElementById("spec-ram");
    const specSnd = document.getElementById("spec-snd");
    const gamesList = document.getElementById("games-list");
    
    // Console Tabs Selector
    const consoleTabs = document.querySelectorAll(".console-tab");
    
    // Virtual Controller buttons
    const vDpadUp = document.getElementById("v-up");
    const vDpadDown = document.getElementById("v-down");
    const vDpadLeft = document.getElementById("v-left");
    const vDpadRight = document.getElementById("v-right");
    const vBtnA = document.getElementById("v-a");
    const vBtnB = document.getElementById("v-b");
    const vBtnSelect = document.getElementById("v-select");
    const vBtnStart = document.getElementById("v-start");

    // --- Instantiating Game Engine ---
    const scoreCallback = (newScore) => {
        scoreVal.textContent = String(newScore).padStart(5, '0');
    };

    const stateCallback = (state) => {
        if (state === 'menu') {
            menuOverlay.style.display = "flex";
            statusOverlay.style.display = "none";
        } else if (state === 'playing') {
            menuOverlay.style.display = "none";
            statusOverlay.style.display = "none";
        } else if (state === 'paused') {
            menuOverlay.style.display = "none";
            statusOverlay.style.display = "flex";
            statusText.textContent = "GAME PAUSED";
            statusSubtext.textContent = "Tekan START atau tombol Jeda untuk melanjutkan";
        } else if (state === 'gameover') {
            menuOverlay.style.display = "none";
            statusOverlay.style.display = "flex";
            statusText.textContent = "GAME OVER";
            statusSubtext.textContent = "Tekan tombol A atau START untuk main lagi";
        }
    };

    const engine = new RetroGameEngine(canvas, scoreCallback, stateCallback, retroAudio);

    // --- CRT Shader & Sound Toggle Logic ---
    toggleCrtBtn.addEventListener("click", () => {
        const isCrt = playZone.classList.toggle("crt-active");
        toggleCrtBtn.classList.toggle("active", isCrt);
        retroAudio.playBeep(450, 0.05, 'sine');
    });

    toggleSoundBtn.addEventListener("click", () => {
        const isMuted = retroAudio.toggleMute();
        toggleSoundBtn.classList.toggle("active", !isMuted);
        toggleSoundBtn.querySelector("span").textContent = isMuted ? "UNMUTE SOUND" : "MUTE SOUND";
        
        // Triggers beep only if unmuted
        if (!isMuted) {
            retroAudio.playBeep(520, 0.08, 'sine');
        }
    });

    // --- Fullscreen Toggle Logic ---
    function enterFullscreen(elem) {
        if (elem.requestFullscreen) {
            elem.requestFullscreen();
        } else if (elem.webkitRequestFullscreen) { /* Safari / iOS */
            elem.webkitRequestFullscreen();
        } else if (elem.msRequestFullscreen) { /* IE11 */
            elem.msRequestFullscreen();
        }
    }

    function exitFullscreen() {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) { /* Safari / iOS */
            document.webkitExitFullscreen();
        } else if (document.msExitFullscreen) { /* IE11 */
            document.msExitFullscreen();
        }
    }

    function getFullscreenElement() {
        return document.fullscreenElement || 
               document.webkitFullscreenElement || 
               document.mozFullScreenElement || 
               document.msFullscreenElement;
    }

    toggleFullscreenBtn.addEventListener("click", () => {
        retroAudio.playBeep(550, 0.06, 'sine');
        if (!getFullscreenElement()) {
            enterFullscreen(playZone);
        } else {
            exitFullscreen();
        }
    });

    const onFullscreenChange = () => {
        const isFullscreen = getFullscreenElement() !== null && getFullscreenElement() !== undefined;
        toggleFullscreenBtn.classList.toggle("active", isFullscreen);
        toggleFullscreenBtn.querySelector("span").textContent = isFullscreen ? "EXIT FULLSCREEN" : "FULLSCREEN";
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    document.addEventListener("mozfullscreenchange", onFullscreenChange);
    document.addEventListener("MSFullscreenChange", onFullscreenChange);

    // --- Console Switching Logic ---
    function switchConsoleTheme(consoleKey) {
        // Play beep sound
        retroAudio.playBeep(350, 0.08, 'square');

        // Update active class in tabs
        consoleTabs.forEach(tab => {
            tab.classList.toggle("active", tab.dataset.console === consoleKey);
        });

        // Update styles theme in play-zone visual
        playZone.className = "play-zone crt-active"; // Keep CRT active if on
        if (toggleCrtBtn.classList.contains("active")) {
            playZone.classList.add("crt-active");
        } else {
            playZone.classList.remove("crt-active");
        }
        playZone.classList.add(`${consoleKey}-theme`);

        // Update games engine color palette
        engine.setTheme(consoleKey);
        
        // If playing/gameover, stop and go to menu
        engine.stop();
        
        // Update controller action labels visual
        const labelsA = { nes: "A", gameboy: "A", sega: "B", ps1: "✖" };
        const labelsB = { nes: "B", gameboy: "B", sega: "A", ps1: "●" };
        
        vBtnA.querySelector("span").textContent = labelsA[consoleKey] || "A";
        vBtnB.querySelector("span").textContent = labelsB[consoleKey] || "B";

        // Update museum details info
        const data = CONSOLE_DATA[consoleKey];
        if (data) {
            infoTitle.textContent = data.fullName;
            infoYear.textContent = data.year;
            infoDesc.textContent = data.description;
            specCpu.textContent = data.specs.cpu;
            specGfx.textContent = data.specs.graphics;
            specRam.textContent = data.specs.ram;
            specSnd.textContent = data.specs.audio;

            // Render top games list
            gamesList.innerHTML = "";
            data.games.forEach(g => {
                const gameDiv = document.createElement("div");
                gameDiv.className = "game-item";
                gameDiv.innerHTML = `
                    <div class="game-number">${g.rank}</div>
                    <div class="game-info">
                        <div class="game-name">${g.name}</div>
                        <div class="game-genre">${g.genre}</div>
                    </div>
                `;
                gamesList.appendChild(gameDiv);
            });
        }
    }

    // Connect tab click listeners
    consoleTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const consoleKey = tab.dataset.console;
            switchConsoleTheme(consoleKey);
        });
    });

    // Initialize default theme (NES)
    switchConsoleTheme('nes');

    // --- Game Select Menu Listeners ---
    gameButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const gameKey = btn.dataset.game;
            engine.start(gameKey);
        });
    });

    // --- Controls Hooking (PC & Virtual Controllers) ---

    // Unified input state modifiers
    function setInput(buttonName, isActive) {
        engine.inputs[buttonName] = isActive;
    }

    // 1. Keyboard bindings mapping
    const KEY_MAP = {
        "ArrowUp": "up",
        "KeyW": "up",
        "ArrowDown": "down",
        "KeyS": "down",
        "ArrowLeft": "left",
        "KeyA": "left",
        "ArrowRight": "right",
        "KeyD": "right",
        "KeyZ": "b",         // Action Button B
        "KeyK": "b",
        "KeyX": "a",         // Action Button A
        "KeyL": "a",
        "Space": "a",        // Space bar shoots/rotates
        "Enter": "start",    // Start button
        "Escape": "select",  // Select button
        "KeyC": "select"
    };

    window.addEventListener("keydown", (e) => {
        const mapped = KEY_MAP[e.code];
        if (mapped) {
            e.preventDefault(); // Prevent page scrolling during games
            setInput(mapped, true);

            // Handle system button clicks on Keydown triggers
            if (mapped === "start" && engine.isJustPressed("start")) {
                handleStartPress();
            }
            if (mapped === "select" && engine.isJustPressed("select")) {
                handleSelectPress();
            }
        }
    });

    window.addEventListener("keyup", (e) => {
        const mapped = KEY_MAP[e.code];
        if (mapped) {
            setInput(mapped, false);
        }
    });

    // 2. Mobile/Mouse Touch buttons helper
    function setupVirtualButton(element, inputKey, isSystem = false) {
        if (!element) return;

        // Helper event handlers
        const press = (e) => {
            e.preventDefault();
            setInput(inputKey, true);
            element.classList.add("active");

            // System buttons direct actions
            if (isSystem) {
                if (inputKey === "start") {
                    handleStartPress();
                } else if (inputKey === "select") {
                    handleSelectPress();
                }
            }
        };

        const release = (e) => {
            e.preventDefault();
            setInput(inputKey, false);
            element.classList.remove("active");
        };

        // Touch Events
        element.addEventListener("touchstart", press, { passive: false });
        element.addEventListener("touchend", release, { passive: false });
        element.addEventListener("touchcancel", release, { passive: false });

        // Mouse Events (Fallbacks for PC clicks)
        element.addEventListener("mousedown", press);
        element.addEventListener("mouseup", release);
        element.addEventListener("mouseleave", release);
    }

    setupVirtualButton(vDpadUp, "up");
    setupVirtualButton(vDpadDown, "down");
    setupVirtualButton(vDpadLeft, "left");
    setupVirtualButton(vDpadRight, "right");
    setupVirtualButton(vBtnA, "a");
    setupVirtualButton(vBtnB, "b");
    setupVirtualButton(vBtnSelect, "select", true);
    setupVirtualButton(vBtnStart, "start", true);

    // Helper behaviors on button presses
    function handleStartPress() {
        if (engine.state === 'playing' || engine.state === 'paused') {
            engine.pause();
        } else if (engine.state === 'gameover') {
            engine.start(engine.activeGame);
        }
    }

    function handleSelectPress() {
        if (engine.state === 'playing' || engine.state === 'paused' || engine.state === 'gameover') {
            engine.stop();
        }
    }
});
