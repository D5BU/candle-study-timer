const techniqueSelect = document.getElementById('technique-select');
const timeLeftDisplay = document.getElementById('time-left');
const currentModeBadge = document.getElementById('current-mode');

const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');

// Visual Elements
const flameWrapper = document.getElementById('flame');
const candleEnvironment = document.querySelector('.candle-environment');
const candleWax = document.getElementById('candle-wax');
const wick = document.querySelector('.wick');

// Manual Inputs
const manualInputsDiv = document.getElementById('manual-inputs');
const manualFocusInput = document.getElementById('manual-focus');
const manualBreakInput = document.getElementById('manual-break');

// Logic State variables
let timerInterval = null;
let isRunning = false;
let isFocusMode = true; // true = Focus, false = Break
let remainingTimeSeconds = 0;
let initialTimeSeconds = 0; // Needed to calc %

// Start un-lit
flameWrapper.classList.add('extinguished');
candleEnvironment.classList.add('extinguished');

function getSelectedTechniqueSettings() {
    const selectedOption = techniqueSelect.options[techniqueSelect.selectedIndex];
    
    if (selectedOption.value === 'manual') {
        return {
            focusMinutes: parseInt(manualFocusInput.value, 10) || 20,
            breakMinutes: parseInt(manualBreakInput.value, 10) || 5
        };
    }
    
    return {
        focusMinutes: parseInt(selectedOption.getAttribute('duration'), 10),
        breakMinutes: parseInt(selectedOption.getAttribute('break'), 10)
    };
}

function updateVisuals() {
    // Determine target mode (are we FOCUS or BREAK?)
    if (isFocusMode) {
        currentModeBadge.textContent = "FOCUS TIME";
        currentModeBadge.className = "mode-badge focus-mode";
        flameWrapper.classList.remove('extinguished');
        candleEnvironment.classList.remove('extinguished');
    } else {
        currentModeBadge.textContent = "BREAK TIME";
        currentModeBadge.className = "mode-badge break-mode";
        // Extinguish candle during break intuitively 
        flameWrapper.classList.add('extinguished');
        candleEnvironment.classList.add('extinguished');
    }

    // Format Text
    const mins = Math.floor(remainingTimeSeconds / 60).toString().padStart(2, '0');
    const secs = (remainingTimeSeconds % 60).toString().padStart(2, '0');
    timeLeftDisplay.textContent = `${mins}:${secs}`;

    // Melt Candle calculation (scaleY from 100% to 5%)
    // But we only melt during FOCUS mode.
    if (isFocusMode && initialTimeSeconds > 0) {
        const percentage = remainingTimeSeconds / initialTimeSeconds;
        // Don't shrink to 0 completely, leave a stump
        const minScale = 0.05; 
        const adjustedScale = percentage * (1 - minScale) + minScale;
        
        // Ensure scale doesn't exceed 1 or go below minScale
        const targetScale = Math.max(minScale, Math.min(1, adjustedScale));
        
        candleWax.style.transform = `scaleY(${targetScale})`;
        
        // In order to make the wick and flame drop down seamlessly, 
        // they must translate Y downward relative to the wax shrinking.
        // Wait, scaleY on wax shrinks it from top. But flame and wick are DOM siblings.
        // We know the wax is 320px tall. So 1% melt = 3.2px translation.
        const pxDrop = 320 * (1 - targetScale);
        flameWrapper.style.transform = `translateY(${pxDrop}px)`;
        wick.style.transform = `translateY(${pxDrop}px)`;
        candleEnvironment.style.transform = `translateY(${pxDrop}px)`;
        
    } else if (!isFocusMode) {
        // Keep it at lowest scaled size naturally if we wanted, or auto-replenish for the next round
        // Let's keep it burned down during the break. Wait, user might want a fresh candle.
        // We will leave it stumped.
    }
}

function loadConfiguration(reset=true) {
    if (reset) {
        isFocusMode = true;
    }
    const settings = getSelectedTechniqueSettings();
    initialTimeSeconds = (isFocusMode ? settings.focusMinutes : settings.breakMinutes) * 60;
    remainingTimeSeconds = initialTimeSeconds;
    
    // Reset visual candle completely if it's a new focus round
    if (isFocusMode) {
        candleWax.style.transform = `scaleY(1)`;
        flameWrapper.style.transform = `translateY(0px)`;
        wick.style.transform = `translateY(0px)`;
        candleEnvironment.style.transform = `translateY(0px)`;
    }
    
    updateVisuals();
}

function tick() {
    if (remainingTimeSeconds > 0) {
        remainingTimeSeconds--;
        updateVisuals();
    } else {
        // Complete current block!
        clearInterval(timerInterval);
        isRunning = false;
        
        // Notify user via Audio potentially
        const beep = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        beep.play().catch(e => console.log('Audio disabled without interaction'));
        
        // Switch modes automatically
        isFocusMode = !isFocusMode;
        loadConfiguration(false); // don't reset to focus mode, proceed to the new mode.
        startTimer(); // Auto start next phase
    }
}

function startTimer() {
    if (isRunning) return;
    isRunning = true;
    timerInterval = setInterval(tick, 1000);
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    
    // IGNITE!
    if (isFocusMode) {
        flameWrapper.classList.remove('extinguished');
        candleEnvironment.classList.remove('extinguished');
    }
}

function pauseTimer() {
    if (!isRunning) return;
    isRunning = false;
    clearInterval(timerInterval);
    startBtn.disabled = false;
    pauseBtn.disabled = true;
}

function resetTimer() {
    pauseTimer();
    loadConfiguration();
    // STOP fire completely
    flameWrapper.classList.add('extinguished');
    candleEnvironment.classList.add('extinguished');
}

// Event Listeners
techniqueSelect.addEventListener('change', () => {
    if (techniqueSelect.value === 'manual') {
        manualInputsDiv.classList.remove('hidden');
    } else {
        manualInputsDiv.classList.add('hidden');
    }
    resetTimer(); // Automatically load the new timing completely
});

manualFocusInput.addEventListener('change', resetTimer);
manualBreakInput.addEventListener('change', resetTimer);

startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);

// Init
loadConfiguration();
