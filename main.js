(function() {
    const W = 450;
    const H = 300;
    const ROWS = 5;
    const COLS = 8;
    const CELL_H = H / ROWS;
    const CELL_W = W / COLS;

    let money = 50;
    let unlocked = [false, false, true, false, false]; // middle row unlocked
    let plants = [];
    let bullets = [];
    let enemies = [];

    let wave = 1;
    let inCooldown = false;
    let enemiesLeft = 0;
    let nextSpawnTime = 0;
    let cooldownStart = 0;

    // Create UI
    const container = document.createElement("div");
    container.style.position = "fixed";
    container.style.top = "20px";
    container.style.left = "20px";
    container.style.zIndex = 999999;
    container.style.border = "2px solid black";

    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    canvas.style.background = "#eef";

    container.appendChild(canvas);
    document.body.appendChild(container);

    const ctx = canvas.getContext("2d");

    // Click to buy row or place plant
    canvas.addEventListener("click", e => {
        const rect = canvas.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const row = Math.floor(y / CELL_H);

        if (!unlocked[row]) {
            if (money >= 40) {
                unlocked[row] = true;
                money -= 40;
            }
            return;
        }

        if (money >= 25) {
            plants.push({ row: row, x: 40, y: row * CELL_H + CELL_H / 2, reload: 0, type: 1 });
            money -= 25;
        }
    });

    // Start new wave
    function startWave() {
        inCooldown = false;
        enemiesLeft = 5 * wave;

        if (wave % 10 === 0) {
            enemies.push({ x: W - 20, row: 2, hp: 20, boss: true, spd: 0.08 });
        }

        nextSpawnTime = performance.now();
    }

    // Spawn enemies gradually
    function spawnEnemies(t) {
        if (enemiesLeft > 0 && t > nextSpawnTime) {
            let unlockedRows = [];
            for (let i = 0; i < ROWS; i++) if (unlocked[i]) unlockedRows.push(i);
            if (unlockedRows.length > 0) {
                const row = unlockedRows[Math.floor(Math.random() * unlockedRows.length)];
                enemies.push({ x: W - 20, row: row, hp: 3, boss: false, spd: 0.3 });
                enemiesLeft--;
                nextSpawnTime = t + 500; // 0.5s between spawns
            }
        }
    }

    // Wave logic
    function updateWaves(t) {
        if (inCooldown) {
            if (t - cooldownStart >= 5000) {
                wave++;
                startWave();
            }
            return;
        }

        spawnEnemies(t);

        if (enemiesLeft === 0 && enemies.length === 0 && !inCooldown) {
            inCooldown = true;
            cooldownStart = t;
        }
    }

    // Main loop
    function loop(t) {
        ctx.clearRect(0, 0, W, H);
        money += 0.02; // passive income
        updateWaves(t);

        // Draw grid
        for (let i = 0; i < ROWS; i++) {
            ctx.fillStyle = unlocked[i] ? "#bff" : "#aaa";
            ctx.fillRect(0, i * CELL_H, W, CELL_H);
            ctx.strokeRect(0, i * CELL_H, W, CELL_H);
        }

        // Draw plants
        plants.forEach(p => {
            p.reload--;
            ctx.fillStyle = "green";
            ctx.beginPath();
            ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
            ctx.fill();
            if (p.reload <= 0) {
                bullets.push({ x: p.x + 10, y: p.y, row: p.row, spd: 1, dmg: 1 });
                p.reload = 40;
            }
        });

        // Update bullets
        bullets.forEach(b => b.x += b.spd);
        bullets = bullets.filter(b => b.x < W);
        ctx.fillStyle = "black";
        bullets.forEach(b => ctx.fillRect(b.x, b.y - 2, 6, 4));

        // Update enemies
        enemies.forEach(e => e.x -= e.spd);
        enemies = enemies.filter(e => e.hp > 0 && e.x > 0);
        ctx.fillStyle = "red";
        enemies.forEach(e => ctx.fillRect(e.x - 6, e.row * CELL_H + CELL_H / 2 - 6, 12, 12));

        // Bullet hits
        for (let e of enemies) {
            for (let b of bullets) {
                if (b.row === e.row && Math.abs(e.x - b.x) < 8) {
                    e.hp -= b.dmg;
                    b.dead = true;
                    if (e.hp <= 0) money += 5;
                }
            }
        }
        bullets = bullets.filter(b => !b.dead);

        // UI
        ctx.fillStyle = "black";
        ctx.fillText(`Money: ${Math.floor(money)} | Wave: ${wave}`, 10, 10);

        requestAnimationFrame(loop);
    }

    startWave();
    requestAnimationFrame(loop);
})();
