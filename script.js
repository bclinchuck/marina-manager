let gameState = {
    day: 1,
    money: 500,
    dailyDockFees: 0,
    dailyTips: 0,
    dailyDockhandTips: {},
    timeMinutes: 480,       // 8:00 AM
    maxTimeMinutes: 1200,   // 8:00 PM
    dayBoatsPool: [],       
    incomingQueue: [],      
    selectedBoat: null,     // Currently selected boat from queue
    // Pre-defined slip slots matching your background map's dock locations
    slips: [
        { id: 1, x: 267, y: 120, w: 130, h: 40, maxLoa: 100, maxBeam: 23, isUnlocked: true, cost: 0, occupiedBy: null },
        { id: 2, x: 267, y: 191, w: 130, h: 40, maxLoa: 50, maxBeam: 16, isUnlocked: true, cost: 0, occupiedBy: null },
        { id: 3, x: 267, y: 262, w: 130, h: 40, maxLoa: 50, maxBeam: 16, isUnlocked: true, cost: 0, occupiedBy: null },
        { id: 4, x: 267, y: 333, w: 130, h: 40, maxLoa: 70, maxBeam: 18, isUnlocked: true, cost: 0, occupiedBy: null },
        { id: 5, x: 809, y: 120, w: 130, h: 40, maxLoa: 100, maxBeam: 23, isUnlocked: false, cost: 1000, occupiedBy: null },
        { id: 6, x: 809, y: 191, w: 130, h: 40, maxLoa: 50, maxBeam: 16, isUnlocked: false, cost: 1500, occupiedBy: null },
        { id: 7, x: 809, y: 262, w: 130, h: 40, maxLoa: 50, maxBeam: 14, isUnlocked: false, cost: 1750, occupiedBy: null },
        { id: 8, x: 809, y: 333, w: 130, h: 40, maxLoa: 50, maxBeam: 14, isUnlocked: false, cost: 2000, occupiedBy: null },
        { id: 9, x: 809, y: 404, w: 130, h: 40, maxLoa: 50, maxBeam: 16, isUnlocked: false, cost: 2350, occupiedBy: null },
        { id: 10, x: 809, y: 465, w: 130, h: 40, maxLoa: 150, maxBeam: 25, isUnlocked: false, cost: 2500, occupiedBy: null },
    ],
    // --- MANUALLY POSITION YOUR DOCKS HERE FOR AESTHETICS ---
    decorativeDocks: [
        { x: 260, y: 158, w: 135, h: 35, rotation: -Math.PI / 2 },
        { x: 260, y: 230, w: 135, h: 35, rotation: -Math.PI / 2 },
        { x: 260, y: 301, w: 135, h: 35, rotation: -Math.PI / 2 },
        // Add your right-side decorative docks here matching your y coordinates (120, 191, 262, etc.):
        { x: 815, y: 158, w: 135, h: 35, rotation: Math.PI / 2 },
        { x: 815, y: 228, w: 135, h: 35, rotation: Math.PI / 2 },
        { x: 815, y: 299, w: 135, h: 35, rotation: Math.PI / 2 },
        { x: 815, y: 370, w: 135, h: 35, rotation: Math.PI / 2 },
        { x: 815, y: 439, w: 135, h: 32, rotation: Math.PI / 2 },
    ],
    isPaused: false
};

let canvas, ctx;
const assets = {};
let assetsLoaded = false;

function loadGameAssets(onReady) {
    const sources = {
        bg: 'assets/background.png',
        dock: 'assets/dock_slip.png',
        catamaran: 'assets/catamaran.png',
        center_console: 'assets/center_console.png',
        cruise: 'assets/cruise.png',
        hinckley: 'assets/hinckley.png',
        motor_yacht: 'assets/motor_yacht.png',
        sailboat: 'assets/sailboat.png',
        viking: 'assets/viking.png',
        dockhands: 'assets/dockhands.png'
    };

    let loadedCount = 0;
    const totalToLoad = Object.keys(sources).length;

    for (let key in sources) {
        assets[key] = new Image();
        assets[key].src = sources[key];
        assets[key].onload = () => {
            loadedCount++;
            if (loadedCount === totalToLoad) {
                assetsLoaded = true;
                onReady();
            }
        };
        assets[key].onerror = (err) => console.error(`Failed to load: ${sources[key]}`, err);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    canvas = document.getElementById('marina-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    canvas.addEventListener('click', handleCanvasClick);

    loadGameAssets(() => {
        initDay();
        openHiring(true);
        requestAnimationFrame(gameLoop);
    });
});

function initDay() {
    gameState.dailyDockFees = 0;
    gameState.dailyTips = 0;
    gameState.dailyDockhandTips = {};
    gameState.timeMinutes = 480;
    gameState.selectedBoat = null;
    gameState.isPaused = false;
    const totalBoats = 4 + (gameState.day * 2);
    gameState.dayBoatsPool = [];
    gameState.incomingQueue = [];
    
    // Only list the sprite keys here; sizes are defined below
    const boatTypes = ['motor_yacht', 'viking', 'catamaran', 'hinckley', 'center_console', 'cruise', 'sailboat'];
    const boatNames = ['Motor Yacht', 'Viking Sportfish', 'Catamaran', 'Hinckley', 'Center Console', 'Cruise', 'Sailboat'];

    for (let i = 0; i < totalBoats; i++) {
        const arrivalTime = (i < 2) ? 480 : 480 + Math.floor(Math.random() * 360);
        const isShortStay = Math.random() < 0.5;
        let stayDuration = 1200 - arrivalTime;
        const typeIndex = Math.floor(Math.random() * boatTypes.length);
        const spriteKey = boatTypes[typeIndex];

        // --- DEFINE REALISTIC SIZE RANGES HERE ---
        let minLoa, maxLoa, minBeam, maxBeam;

        switch (spriteKey) {
            case 'motor_yacht':
                minLoa = 60; maxLoa = 100;
                minBeam = 18; maxBeam = 23; // Your specific range
                break;
            case 'viking':
                minLoa = 50; maxLoa = 90;
                minBeam = 17; maxBeam = 22; // Viking Sportfish are wide
                break;
            case 'catamaran':
                minLoa = 40; maxLoa = 60;
                minBeam = 20; maxBeam = 23; // Catamarans are very wide
                break;
            case 'hinckley':
                minLoa = 34; maxLoa = 45;
                minBeam = 11; maxBeam = 13; // Hinckley Picnic boats
                break;
            case 'center_console':
                minLoa = 25; maxLoa = 40;
                minBeam = 8;  maxBeam = 12;
                break;
            case 'cruise':
                minLoa = 30; maxLoa = 50;
                minBeam = 10; maxBeam = 14;
                break;
            case 'sailboat':
                minLoa = 30; maxLoa = 50;
                minBeam = 10; maxBeam = 15;
                break;
            default:
                minLoa = 20; maxLoa = 30;
                minBeam = 8;  maxBeam = 10;
        }

        // Generate final sizes within the defined range
        const loa = Math.floor(Math.random() * (maxLoa - minLoa + 1)) + minLoa;
        const beam = Math.floor(Math.random() * (maxBeam - minBeam + 1)) + minBeam;

        if (isShortStay) {
            stayDuration = loa < 70 ? 30 : 90;
        }

        const boat = {
            id: `boat-${gameState.day}-${i}`,
            name: `${boatNames[typeIndex]} ${i + 1}`,
            spriteKey: spriteKey,
            loa: loa,
            beam: beam,
            fee: 150 + (gameState.day * 25) + (loa * 2), // Fee now scales with size
            arrivalTime: arrivalTime,
            patience: rand(100, 350),
            isShortStay: isShortStay,
            stayDuration: stayDuration,
            dockedAt: null
        };

        if (arrivalTime === 480) {
            gameState.incomingQueue.push(boat);
        } else {
            gameState.dayBoatsPool.push(boat);
        }
    }

    gameState.dayBoatsPool.sort((a, b) => a.arrivalTime - b.arrivalTime);
    render();
}

let lastFrame = null;
function gameLoop(now) {
    // Time follows the clock, not the screen's refresh rate (4.2 game minutes per second)
    const minutes = lastFrame === null ? 0 : Math.min(now - lastFrame, 100) * 0.0042;
    lastFrame = now;
    if (!gameState.isPaused) {
        gameState.timeMinutes += minutes;
        while (gameState.dayBoatsPool.length > 0 && gameState.dayBoatsPool[0].arrivalTime <= gameState.timeMinutes) {
            gameState.incomingQueue.push(gameState.dayBoatsPool.shift());
        }
        // Remove vessels that have run out of patience
        gameState.incomingQueue = gameState.incomingQueue.filter(boat => {
            const waited = gameState.timeMinutes - boat.arrivalTime;

            if (waited >= boat.patience) {
                if (gameState.selectedBoat === boat) {
                    gameState.selectedBoat = null;
                }

                showToast(`${boat.name} left due to waiting too long!`);
                return false;
            }

            return true;
        });
        updateStaff(minutes);
        if (gameState.timeMinutes >= gameState.maxTimeMinutes) {
            checkEndOfDay();
        } else {
            checkWinCondition();
        }
        render();
    }
    requestAnimationFrame(gameLoop);
}

function formatTime(minutes) {
    let hours = Math.floor(minutes / 60);
    let mins = Math.floor(minutes % 60);
    let ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${hours}:${mins < 10 ? '0' : ''}${mins} ${ampm}`;
}

function render() {
    drawMarinaCanvas();
}

// Stats sit in the three framed boxes painted on the background
function drawHUD() {
    const write = (text, x, y, size = 16, color = '#38bdf8') => {
        ctx.font = `bold ${size}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y);
    };
    ctx.save();
    write('Dockmaster Dashboard', 130, 22);
    write(`Day ${gameState.day}`, 340, 22);
    write(`Money: $${gameState.money}`, 700, 22);
    write(`Queue: ${gameState.incomingQueue.length + gameState.dayBoatsPool.length} boats`, 910, 22);
    write(formatTime(gameState.timeMinutes), 510, 24, 20, '#f8fafc');

    // Day progress: fills left to right from 8 AM to 8 PM
    const done = Math.min(1, (gameState.timeMinutes - 480) / (gameState.maxTimeMinutes - 480));
    ctx.fillStyle = done < 0.75 ? '#38bdf8' : '#fb923c';
    ctx.fillRect(438, 43, 144 * done, 9);
    const left = Math.max(0, Math.ceil(gameState.maxTimeMinutes - gameState.timeMinutes));
    write(`${Math.floor(left / 60)}h ${left % 60}m left`, 510, 68, 11, '#94a3b8');
    ctx.restore();
}

function drawMarinaCanvas() {
    if (!ctx || !assetsLoaded) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Custom Background Map
    ctx.drawImage(assets.bg, 0, 0, canvas.width, canvas.height);

    // --- 2. Render Incoming Queue on the Left Background Area ---
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText("INCOMING VESSELS", 30, 85);

    const listX = 8;
    const listY = 98;
    const listW = 183;
    const listH = 465;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(listX, listY, listW, listH);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.strokeRect(listX, listY, listW, listH);

    // Render each boat card inside the bottom container
    gameState.incomingQueue.forEach((boat, index) => {
        const bx = listX + 5;
        const by = listY + 8 + (index * 72);
        if (by + 65 > listY + listH) return;

        const isSelected = gameState.selectedBoat === boat;

        ctx.fillStyle = isSelected ? '#0369a1' : '#1e293b';
        ctx.fillRect(bx, by, listW - 10, 65);
        ctx.strokeStyle = isSelected ? '#facc15' : (boat.isShortStay ? '#fbbf24' : '#38bdf8');
        ctx.lineWidth = isSelected ? 2 : 1;
        ctx.strokeRect(bx, by, listW - 10, 65);

        // --- DRAW BOAT THUMBNAIL SPRITE WITH SCREEN BLEND MODE ---
        const sprite = assets[boat.spriteKey] || assets.motor_yacht;
        
        ctx.save();
        ctx.drawImage(sprite, bx + 92, by + 12, 70, 35); 
        ctx.restore();
        // Text Info (shifted slightly left to make room for the sprite)
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 10px sans-serif';
        ctx.fillText(boat.name, bx + 6, by + 15, 85);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '9px sans-serif';
        ctx.fillText(`${boat.loa}' / ${boat.beam}'B`, bx + 6, by + 28);

        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`Fee: $${boat.fee}`, bx + 6, by + 41);

        const stayBadge = boat.isShortStay ? '⏱️ Fueling' : '🌙 Transient';
        ctx.fillStyle = boat.isShortStay ? '#fbbf24' : '#38bdf8';
        ctx.fillText(stayBadge, bx + 6, by + 54);
        // Customer patience bar
        const waited = gameState.timeMinutes - boat.arrivalTime;
        const patienceLeft = Math.max(0, 1 - waited / boat.patience);

        const barX = bx + 6;
        const barY = by + 59;
        const barW = listW - 22;
        const barH = 4;

        // Empty bar background
        ctx.fillStyle = '#334155';
        ctx.fillRect(barX, barY, barW, barH);

        // Change color based on remaining patience
        if (patienceLeft > 0.5) {
            ctx.fillStyle = '#4ade80';
        } else if (patienceLeft > 0.2) {
            ctx.fillStyle = '#facc15';
        } else {
            ctx.fillStyle = '#f87171';
        }

        // Remaining patience
        ctx.fillRect(barX, barY, barW * patienceLeft, barH);
    });

    // --- Render Manually Positioned Decorative Docks ---
    gameState.decorativeDocks.forEach(dock => {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over'; 
        ctx.globalAlpha = 1; 

        ctx.translate(dock.x + dock.w / 2, dock.y + dock.h / 2);
        
        // Uses the individual rotation property you define in the array, or defaults to -Math.PI / 2
        const angle = dock.rotation !== undefined ? dock.rotation : -Math.PI / 2;
        ctx.rotate(angle); 

        ctx.drawImage(assets.dock, -dock.h / 2, -dock.w / 2, dock.h, dock.w);
        ctx.restore();
    });

    // --- 4. Render Interactive Slips (Water Berths for Boats) ---
    gameState.slips.forEach(slip => {
        if (slip.isUnlocked) {
            // ONLY draw the empty slip box and text if NO boat is occupying it!
            if (!slip.occupiedBy) {
                ctx.fillStyle = 'rgba(2, 132, 199, 0)';
                ctx.fillRect(slip.x, slip.y, slip.w, slip.h);
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
                ctx.lineWidth = 1;
                ctx.strokeRect(slip.x, slip.y, slip.w, slip.h);

                ctx.fillStyle = '#fef3c7';
                ctx.font = 'bold 10px sans-serif';
                ctx.fillText(`Slip ${slip.id}`, slip.x + 8, slip.y + 16);
                
                ctx.font = '9px sans-serif';
                ctx.fillStyle = '#fde68a';
                ctx.fillText(`Max: ${slip.maxLoa}' / ${slip.maxBeam}'`, slip.x + 8, slip.y + 30);
            }

            /// --- 5. If Occupied, render the boat sprite and timer ---
            if (slip.occupiedBy) {
                const sprite = assets[slip.occupiedBy.spriteKey] || assets.motor_yacht;
                
                ctx.save();

                // --- 1. CHANGE BOAT PLACEMENT HERE ---
                // Current placement (centered vertically):
                // const boatDrawY = slip.y + 5;
                
                // Try this instead to shift the boat down to sit near the bottom of the slip:
                const boatDrawY = slip.y + 10; 

                // Draw the boat sprite
                ctx.drawImage(sprite, slip.x + 20, boatDrawY - 10, 90, 45);
                ctx.restore();

                // Calculate timer text
                let stayText = '🌙 Overnight';
                if (slip.occupiedBy.dockedAt === null) {
                    stayText = 'Awaiting crew';
                } else if (slip.occupiedBy.isShortStay) {
                    const currentTime = Math.floor(gameState.timeMinutes);
                    const timeLeft = (slip.occupiedBy.dockedAt + slip.occupiedBy.stayDuration) - currentTime;
                    const hoursLeft = Math.floor(timeLeft / 60);
                    const minsLeft = Math.max(0, Math.floor(timeLeft % 60));
                    stayText = `⏱️ ${hoursLeft}h ${minsLeft}m`;
                }
                
                // --- 2. CHANGE TIMER BOX DIMENSIONS HERE ---
                // Original Box: x: +20, y: +38, w: 90, h: 15
                // Original Text: x: +23, y: +50

                // --- OPTION A: Smaller box at the front of the boat (bottom left) ---
                const timerBoxX = slip.x + 25; // Shifted slightly in from the dock edge
                const timerBoxY = slip.y + 48; // Lowered to sit at the bottom of the slip area
                const timerBoxW = 65;          // Narrower box
                const timerBoxH = 14;          // Shorter box
                const timerTextX = timerBoxX + 4;
                const timerTextY = timerBoxY + 11;

                // --- OPTION B: (Alternative) Keep original width, but lower it and make it smaller ---
                // const timerBoxX = slip.x + 20;
                // const timerBoxY = slip.y + 42; // Just under the boat
                // const timerBoxW = 90;
                // const timerBoxH = 14; 
                // const timerTextX = timerBoxX + 5;
                // const timerTextY = timerBoxY + 11;

                // Render the background box
                ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                ctx.fillRect(timerBoxX, timerBoxY, timerBoxW, timerBoxH);
                
                // Render the timer text
                ctx.fillStyle = '#38bdf8';
                ctx.font = 'bold 9px sans-serif';
                ctx.fillText(stayText, timerTextX, timerTextY);
            }
        } else {
            // Locked Slip
            ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
            ctx.fillRect(slip.x, slip.y, slip.w, slip.h);
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(slip.x, slip.y, slip.w, slip.h);
            ctx.setLineDash([]);

            ctx.fillStyle = '#94a3b8';
            ctx.font = 'bold 10px sans-serif';
            ctx.fillText(`🔒 Slip ${slip.id} (Locked)`, slip.x + 8, slip.y + 22);
            ctx.fillStyle = '#facc15';
            ctx.fillText(`Unlock: $${slip.cost}`, slip.x + 8, slip.y + 38);
        }
    });

    drawStaff();
    drawHUD();
}

function handleCanvasClick(e) {
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;
    if (clickX >= 13 && clickX <= 186 && clickY >= 98 && clickY <= 563) {
        const index = Math.floor((clickY - 106) / 72);
        if (gameState.incomingQueue[index] && index < 6) {
            gameState.selectedBoat = gameState.incomingQueue[index];
            render();
        }
        return;
    }
    
    const clickedSlip = gameState.slips.find(slip => 
        clickX >= slip.x && clickX <= slip.x + slip.w && clickY >= slip.y && clickY <= slip.y + slip.h
    );

    if (clickedSlip) {
        if (!clickedSlip.isUnlocked) {
            if (gameState.money >= clickedSlip.cost) {
                gameState.money -= clickedSlip.cost;
                clickedSlip.isUnlocked = true;
                render();
                showToast(`✅ Successfully unlocked Slip #${clickedSlip.id}!`);
            } else {
                showToast(`⚠️ Insufficient funds! You need $${clickedSlip.cost - gameState.money} more.`);
            }
        } else if (clickedSlip.isUnlocked && !clickedSlip.occupiedBy) {
            if (gameState.selectedBoat) {
                const boat = gameState.selectedBoat;
                if (boat.loa <= clickedSlip.maxLoa && boat.beam <= clickedSlip.maxBeam) {
                    if (!assignDockhand(clickedSlip)) {
                        showToast('No dockhand available. Wait for one to finish.');
                        return;
                    }
                    boat.dockedAt = null;
                    clickedSlip.occupiedBy = boat;
                    
                    const qIndex = gameState.incomingQueue.findIndex(b => b.id === boat.id);
                    if (qIndex !== -1) gameState.incomingQueue.splice(qIndex, 1);

                    gameState.money += boat.fee;
                    gameState.dailyDockFees += boat.fee;
                    gameState.selectedBoat = null;
                    render();
                } else {
                    showToast(`⚠️ Vessel too large for Slip ${clickedSlip.id}! Requires ${boat.loa}ft LOA / ${boat.beam}ft Beam.`);
                }
            } else {
                alert("Click a boat in your incoming queue first to select it, then click an open slip!");
            }
        }
    }
}

function checkWinCondition() {
    if (gameState.dayBoatsPool.length === 0 && gameState.incomingQueue.length === 0 &&
        staff.every(isFree)) {
        endDay(true);
    }
}

function checkEndOfDay() {
    gameState.isPaused = true;
    const modal = document.getElementById('shop-modal');
    const summary = document.getElementById('summary-text');
    
    const unparked = gameState.incomingQueue.length + gameState.dayBoatsPool.length;
    if (unparked === 0) {
        summary.innerHTML = `🎉 <strong>Flawless Dockmaster Operations!</strong> All vessels successfully handled before sunset. Daily revenue collected!`;
    } else {
        summary.innerHTML = `⚠️ <strong>Sunset Reached!</strong> ${unparked} vessels were left unparked in the queue.`;
    }
    modal.classList.remove('hidden');
    renderDailyRevenue();
    
}

function manualEndDay() {
    if (gameState.isPaused) return;

    const unparked = gameState.incomingQueue.length
        + gameState.dayBoatsPool.length;

    gameState.isPaused = true;

    document.getElementById('end-day-warning').innerText =
        `⚠️ ${unparked} vessels will be left unparked.`;

    document.getElementById('end-day-modal')
        .classList.remove('hidden');
}

function confirmEndDay() {
    document.getElementById('end-day-modal')
        .classList.add('hidden');

    endDay(false);
}

function cancelEndDay() {
    document.getElementById('end-day-modal')
        .classList.add('hidden');

    gameState.isPaused = false;
}

function endDay(success = false) {
    gameState.isPaused = true;
    const modal = document.getElementById('shop-modal');
    const summary = document.getElementById('summary-text');
    
    if (success) {
        summary.innerHTML = `🎉 <strong>Great job, Dockmaster!</strong> All vessels safely berthed. Daily revenue collected!`;
    } else {
    const unparked = gameState.incomingQueue.length
        + gameState.dayBoatsPool.length;

    summary.innerHTML = `⚠️ <strong>Day Ended Early!</strong>
        ${unparked} vessels were left unparked.`;
}
    modal.classList.remove('hidden');
    renderDailyRevenue();
}

function buySlip() {
    alert("You can now unlock new slips directly on the marina map by clicking them!");
}

function startNextDay() {
    gameState.day++;
    gameState.slips.forEach(s => s.occupiedBy = null);
    gameState.isPaused = false;
    document.getElementById('shop-modal').classList.add('hidden');
    resetStaff();
    closeHiring();
    initDay();
}

function renderDailyRevenue() {
    const total = gameState.dailyDockFees + gameState.dailyTips;

    let dockhandBreakdown = "";

    staff.forEach(d => {
        const tips = gameState.dailyDockhandTips[d.name] || 0;

        dockhandBreakdown += `
            <div class="revenue-row">
                <span>${d.name}</span>
                <span>$${tips.toLocaleString()}</span>
            </div>
        `;
    });

    document.getElementById('daily-revenue').innerHTML = `
        <h3>Daily Revenue — Day ${gameState.day}</h3>

        <div class="revenue-row">
            <span>Dock Fees</span>
            <span>$${gameState.dailyDockFees.toLocaleString()}</span>
        </div>

        <div class="revenue-row">
            <span>Total Tips</span>
            <span>$${gameState.dailyTips.toLocaleString()}</span>
        </div>

        <div class="revenue-row revenue-total">
            <span>Total Earned Today</span>
            <span>$${total.toLocaleString()}</span>
        </div>

        <h3>Dockhand Earnings</h3>

        ${dockhandBreakdown}
    `;
}