// Dockhands: hiring, ratings, movement and tending
const WALK_Y = 108;                       // top walkway
function randomWaitingSpot() {
    return {
        x: rand(280, 920),
        y: WALK_Y
    };
}
const NAMES = [
  'Liam', 'Noah', 'Oliver', 'Theodore', 'James', 'Henry', 'Mateo', 'Elijah', 'Lucas', 'William',
  'Benjamin', 'Levi', 'Ezra', 'Sebastian', 'Jack', 'Daniel', 'Samuel', 'Michael', 'Grayson', 'Ethan',
  'Asher', 'John', 'Hudson', 'Luca', 'Leo', 'Elias', 'Kai', 'Theo', 'Owen', 'Alexander',
  'Dylan', 'Gabriel', 'Santiago', 'Mason', 'Julian', 'David', 'Joseph', 'Carter', 'Matthew', 'Luke',
  'Aiden', 'Jackson', 'Maverick', 'Miles', 'Wyatt', 'Thomas', 'Isaac', 'Josiah', 'Hugo', 'Arthur',
  'Olivia', 'Emma', 'Amelia', 'Charlotte', 'Mia', 'Sophia', 'Isabella', 'Evelyn', 'Ava', 'Sofia',
  'Camila', 'Harper', 'Luna', 'Eleanor', 'Violet', 'Aurora', 'Elizabeth', 'Eliana', 'Hazel', 'Chloe',
  'Ellie', 'Nora', 'Gianna', 'Lily', 'Emily', 'Aria', 'Scarlett', 'Willow', 'Penelope', 'Zoe',
  'Ella', 'Avery', 'Elena', 'Abigail', 'Mila', 'Lucy', 'Isla', 'Ivy', 'Layla', 'Delilah',
  'Riley', 'Lainey', 'Nova', 'Grace', 'Goldie', 'Winter', 'Arabella', 'Anastasia', 'Myla', 'Leah',
  'Trey', 'Angus', 'Eden', 'Brandon', 'Ralph', 'Drew', 'Adam', 'Camden', 'Hailey', 'Jordan',
  'Tyler', 'Hannah', 'Chase', 'Marshall', 'Zack', 'Christian', 'McCall'
];
const DIRS = { down: 0, left: 1, right: 2, up: 3 };
const MAX_STAFF = 6;
let staff = [];
let toast = { text: '', until: 0 };
let hiringCandidates = [];
let lastHiringDay = -1;

const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const showToast = text => { toast = { text, until: performance.now() + 2800 }; };

// Price grows faster than the rating, with a random 15% either way
function hireCost(c) {
    const avg = (c.experience + c.service + c.speed) / 3;

    const prices = [700, 1250, 2450, 4700, 8400];
    const lower = Math.floor(avg) - 1;
    const upper = Math.min(lower + 1, 4);

    const base = prices[lower] +
        (prices[upper] - prices[lower]) *
        (avg - Math.floor(avg));

    return Math.round(
        base * (0.85 + Math.random() * 0.3) / 10
    ) * 10;
}

function randomRating(min = 1, max = 5) {
    const weights = [15, 30, 35, 17, 3];

    let total = 0;

    for (let i = min; i <= max; i++) {
        total += weights[i - 1];
    }

    let roll = Math.random() * total;

    for (let i = min; i <= max; i++) {
        roll -= weights[i - 1];

        if (roll < 0) return i;
    }

    return max;
}

// Named dockhands have their own sprites (rows in dockhands.png, 3 per person)
const SPECIAL_LOOKS = { McCall: 2, Christian: 3, Hannah: 4, Owen: 5, Brandon: 6 };
const recentNames = [];

function makeCandidate(min, max) {
    // No repeats: skip hired names and the other two cards on this screen
    const taken = [...staff.map(d => d.name), ...recentNames.slice(-2)];
    const pool = NAMES.filter(n => !taken.includes(n));
    //Test the new sprite characters
    //const pool = Object.keys(SPECIAL_LOOKS).filter(n => !taken.includes(n));
    const name = pool[rand(0, pool.length - 1)];
    recentNames.push(name);

    const c = { name, look: SPECIAL_LOOKS[name] ?? rand(0, 1),
        experience: randomRating(min, max),
        service: randomRating(min, max),
        speed: randomRating(min, max)
    };
    c.cost = hireCost(c);
    return c;
}

function openHiring(isFree) {
    if (staff.length >= MAX_STAFF) return;
    if (lastHiringDay !== gameState.day || isFree) {
        hiringCandidates = [0, 1, 2].map(() =>
            isFree ? makeCandidate(2, 4) : makeCandidate(1, 5)
        );

        lastHiringDay = gameState.day;
    }

    const options = hiringCandidates;
    const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
    const modal = document.getElementById('hire-modal');
    const list = document.getElementById('candidates');
    gameState.isPaused = true;
    document.getElementById('hire-title').innerText = isFree ? 'Pick your first dockhand, free' : `Hire a dockhand (you have $${gameState.money})`;
    document.getElementById('hire-cancel').hidden = isFree;
    list.innerHTML = '';

    options.forEach(c => {
        const card = document.createElement('button');
        card.className = 'candidate';
        card.disabled = c.hired || (!isFree && gameState.money < c.cost);
        card.innerHTML = `<span class="face" style="background-position: 0 ${-c.look * 3 * 130}px"></span>
            <strong>${c.name}</strong>
            <span>Experience <b>${stars(c.experience)}</b></span>
            <span>Service <b>${stars(c.service)}</b></span>
            <span>Speed <b>${stars(c.speed)}</b></span>
            <div class="tip-bonus">
                +${(c.service - 1) * 10}% Tip Chance
            </div>
            <em>${c.hired ? 'HIRED' : (isFree ? 'Free' : '$' + c.cost)}</em>`;
        card.onclick = () => {
            if (c.hired || staff.length >= MAX_STAFF) return;
            if (!isFree) gameState.money -= c.cost;
            c.hired = true;
            if (isFree) {
                lastHiringDay = -1;
            }
            staff.push({
                ...c,
                ...randomWaitingSpot(),
                state: 'idle',
                path: [],
                dir: 'down',
                slip: null,
                timeLeft: 0,
                lifetimeTips: 0
            });

            updateEmployeeButtons();
            modal.classList.add('hidden');
            // During the end-of-day shop the game stays paused
            gameState.isPaused = !document.getElementById('shop-modal').classList.contains('hidden');
            render();
        };
        list.appendChild(card);
    });
    modal.classList.remove('hidden');
}

const closeHiring = () => document.getElementById('hire-modal').classList.add('hidden');
const isFree = d => d.state === 'idle' || d.state === 'returning';

// Route along the concrete walkways, never across the water
function pathTo(d, x, y) {
    const path = [];
    if (d.y > WALK_Y && d.x !== x) path.push({ x: d.x, y: WALK_Y });
    path.push({ x, y: WALK_Y }, { x, y });
    return path;
}

const slipSpot = slip => ({ x: slip.x < 500 ? 252 : 952, y: slip.y + 38 });

// Sends the closest free dockhand. Returns false if everyone is busy.
function assignDockhand(slip) {
    const spot = slipSpot(slip);

    const available = staff.filter(isFree);

    if (available.length === 0) return false;

    const d = available[rand(0, available.length - 1)];
    d.state = 'going';
    d.slip = slip;
    d.path = pathTo(d, spot.x, spot.y);
    return true;
}

// Called when the dockhand reaches the boat
function startTending(d) {
    const boat = d.slip.occupiedBy;
    d.state = 'tending';
    d.dir = d.slip.x < 500 ? 'right' : 'left';
    boat.dockedAt = gameState.timeMinutes;                      // fueling clock starts now
    d.timeLeft = boat.isShortStay ? boat.stayDuration : 26 - 2 * d.experience;  // transient: 16-24 min
    const tipMultiplier = 1 + (d.service - 1) * 0.10;
    const roll = Math.random() * 100 / tipMultiplier;
    let tip = 0;
    let rarity = "";

    if (roll < 0.001) {
        tip = 1000;
        rarity = "Mythical";
    } else if (roll < 0.101) {
        tip = 500;
        rarity = "Legendary";
    } else if (roll < 0.601) {
        tip = 250;
        rarity = "Epic";
    } else if (roll < 2.601) {
        tip = 100;
        rarity = "Rare";
    } else if (roll < 10.101) {
        tip = 50;
        rarity = "Uncommon";
    } else if (roll < 35.101) {
        tip = 20;
        rarity = "Common";
    } else if (roll < 75.101) {
        tip = 10;
        rarity = "Basic";
    }

    if (tip > 0) {
        d.lifetimeTips = (d.lifetimeTips || 0) + tip;
        gameState.money += tip;
        gameState.dailyTips += tip;
        if (!gameState.dailyDockhandTips[d.name]) {
            gameState.dailyDockhandTips[d.name] = 0;
        }

        gameState.dailyDockhandTips[d.name] += tip;
        showToast(`${d.name} earned a $${tip} ${rarity} tip!`);
    }
}

function release(d) {
    if (d.slip.occupiedBy && d.slip.occupiedBy.isShortStay) {
        d.slip.occupiedBy = null;
    }

    d.slip = null;
    d.state = 'returning';

    const spot = randomWaitingSpot();

    d.path = pathTo(d, spot.x, spot.y);
}

// minutes = game minutes since the last frame
function updateStaff(minutes) {
    staff.forEach(d => {
        if (d.state === 'tending') {
            d.timeLeft -= minutes;
            if (d.timeLeft <= 0) release(d);
            return;
        }
        let step = (14 + 5 * d.speed) * minutes;
        while (step > 0 && d.path.length) {
            const t = d.path[0];
            const dx = t.x - d.x, dy = t.y - d.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0) d.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
            if (dist <= step) {
                d.x = t.x; d.y = t.y; step -= dist;
                d.path.shift();
            } else {
                d.x += dx / dist * step; d.y += dy / dist * step; step = 0;
            }
        }
        if (!d.path.length) {
            if (d.state === 'going') startTending(d);
            else if (d.state === 'returning') { d.state = 'idle'; d.dir = 'down'; }
        }
    });
}

function resetStaff() {
    staff.forEach(d => Object.assign(d, {
        ...randomWaitingSpot(),
        state: 'idle',
        path: [],
        slip: null,
        dir: 'down',
        timeLeft: 0
    }));
}

function drawStaff() {
    const now = performance.now();
    staff.forEach(d => {
        const moving = d.path.length > 0;
        const anim = !moving ? 0 : (d.speed >= 4 ? 2 : 1);      // idle, walk, run
        const frame = Math.floor(now / (moving ? 140 : 350)) % 4;
        ctx.drawImage(assets.dockhands, (DIRS[d.dir] * 4 + frame) * 90, (d.look * 3 + anim) * 130, 90, 130,
            d.x - 16, d.y - 45, 32, 46);
        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        const label = d.state === 'tending' ? `${d.name} ${Math.ceil(d.timeLeft)}m` : d.name;
        const w = ctx.measureText(label).width + 6;
        ctx.fillRect(d.x - w / 2, d.y + 1, w, 12);
        ctx.fillStyle = isFree(d) ? '#4ade80' : '#fbbf24';
        ctx.fillText(label, d.x - w / 2 + 3, d.y + 10);
    });

    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(420, 540, 260, 26);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`Dockhands free: ${staff.filter(isFree).length} of ${staff.length}`, 480, 558);
    if (now < toast.until) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(390, 505, 320, 28);
        ctx.fillStyle = '#facc15';
        ctx.fillText(toast.text, 402, 524, 296);
    }
}

function updateEmployeeButtons() {
    const hireBtn = document.getElementById('hire-staff-btn');
    const manageBtn = document.getElementById('manage-staff-btn');

    hireBtn.disabled = staff.length >= MAX_STAFF;

    hireBtn.innerText = staff.length >= MAX_STAFF
        ? 'Maximum Dockhands Reached (6/6)'
        : `Hire a Dockhand (${staff.length}/6)`;

    manageBtn.innerText =
        `Manage Employees (${staff.length}/6)`;
}

function openEmployees() {
    const shop = document.getElementById('shop-modal');

    if (shop.classList.contains('hidden')) return;

    const modal = document.getElementById('employee-modal');
    const list = document.getElementById('employee-list');

    document.getElementById('employee-count').innerText =
        `${staff.length} / ${MAX_STAFF} Dockhands Employed`;

    list.innerHTML = '';

    const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);

    if (staff.length === 0) {
        list.innerHTML = '<p>No employees currently hired.</p>';
    }

    staff.forEach((d, index) => {
        const card = document.createElement('div');
        card.className = 'employee-card';

        card.innerHTML = `
            <span class="face" style="
                background-position: 0 ${-d.look * 3 * 130}px">
            </span>

            <div class="employee-details">
                <h3>${d.name}</h3>

                <p>Experience:
                    <b>${stars(d.experience)}</b>
                </p>

                <p>Service:
                    <b>${stars(d.service)}</b>
                </p>

                <p>Speed:
                    <b>${stars(d.speed)}</b>
                </p>

                <p class="lifetime-tips">
                    Lifetime Tips:
                    $${(d.lifetimeTips || 0).toLocaleString()}
                </p>

                <button class="fire-btn"
                    onclick="confirmFire(${index})">
                    Fire Employee
                </button>

                <div class="fire-confirm hidden"
                    id="fire-confirm-${index}">

                    <p>Fire ${d.name}? No refund will be issued.</p>

                    <button class="fire-btn"
                        onclick="fireEmployee(${index})">
                        Confirm
                    </button>

                    <button onclick="cancelFire(${index})">
                        Cancel
                    </button>
                </div>
            </div>
        `;

        list.appendChild(card);
    });

    modal.classList.remove('hidden');
}

function closeEmployees() {
    document.getElementById('employee-modal')
        .classList.add('hidden');
}

function confirmFire(index) {
    document.getElementById(`fire-confirm-${index}`)
        .classList.remove('hidden');
}

function cancelFire(index) {
    document.getElementById(`fire-confirm-${index}`)
        .classList.add('hidden');
}

function fireEmployee(index) {
    if (document.getElementById('shop-modal')
        .classList.contains('hidden')) return;

    if (!staff[index]) return;

    staff.splice(index, 1);

    updateEmployeeButtons();
    openEmployees();
}