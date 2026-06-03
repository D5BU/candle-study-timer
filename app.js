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

// AI UI bindings
const appContainer = document.getElementById('app-container');
const aiToggleBtn = document.getElementById('ai-toggle-btn');
const settingsBtn = document.getElementById('settings-btn');
const closeAiBtn = document.getElementById('close-ai-btn');
const aiPanel = document.getElementById('ai-panel');

const settingsModal = document.getElementById('settings-modal');
const apiKeyInput = document.getElementById('api-key-input');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');

const tabPlanner = document.getElementById('tab-planner');
const tabChat = document.getElementById('tab-chat');
const panelPlanner = document.getElementById('panel-planner');
const panelChat = document.getElementById('panel-chat');

const aiGoalInput = document.getElementById('ai-goal-input');
const generatePlanBtn = document.getElementById('generate-plan-btn');
const planOutput = document.getElementById('plan-output');
const planBlocksList = document.getElementById('plan-blocks-list');
const applyPlanBtn = document.getElementById('apply-plan-btn');

const chatMessages = document.getElementById('chat-messages');
const chatInput = document.getElementById('chat-input');
const sendChatBtn = document.getElementById('send-chat-btn');

// Logic State variables
let timerInterval = null;
let isRunning = false;
let isFocusMode = true; // true = Focus, false = Break
let remainingTimeSeconds = 0;
let initialTimeSeconds = 0; // Needed to calc %

// AI States
let aiPlanBlocks = [];
let currentAiBlockIndex = 0;
let chatHistory = [];

// Start un-lit
flameWrapper.classList.add('extinguished');
candleEnvironment.classList.add('extinguished');

function getSelectedTechniqueSettings() {
    const selectedOption = techniqueSelect.options[techniqueSelect.selectedIndex];
    
    if (selectedOption.value === 'ai-plan') {
        if (aiPlanBlocks.length > 0 && currentAiBlockIndex < aiPlanBlocks.length) {
            const block = aiPlanBlocks[currentAiBlockIndex];
            return {
                focusMinutes: block.focus_minutes,
                breakMinutes: block.break_minutes
            };
        }
    }
    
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
        if (techniqueSelect.value === 'ai-plan' && aiPlanBlocks[currentAiBlockIndex]) {
            currentModeBadge.textContent = `FOCUS: ${aiPlanBlocks[currentAiBlockIndex].title.toUpperCase()}`;
        } else {
            currentModeBadge.textContent = "FOCUS TIME";
        }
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
        
        if (isFocusMode) {
            isFocusMode = false;
        } else {
            isFocusMode = true;
            if (techniqueSelect.value === 'ai-plan') {
                currentAiBlockIndex++;
                if (currentAiBlockIndex >= aiPlanBlocks.length) {
                    alert("Congratulations! You completed your entire study plan!");
                    resetTimer();
                    return;
                }
            }
        }
        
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

// Event Listeners for main timer
techniqueSelect.addEventListener('change', () => {
    if (techniqueSelect.value === 'manual') {
        manualInputsDiv.classList.remove('hidden');
    } else {
        manualInputsDiv.classList.add('hidden');
    }
    
    // If user switches away from AI plan, remove the option or just reset index
    if (techniqueSelect.value !== 'ai-plan') {
        currentAiBlockIndex = 0;
    }
    
    resetTimer(); // Automatically load the new timing completely
});

manualFocusInput.addEventListener('change', resetTimer);
manualBreakInput.addEventListener('change', resetTimer);

startBtn.addEventListener('click', startTimer);
pauseBtn.addEventListener('click', pauseTimer);
resetBtn.addEventListener('click', resetTimer);

// ==========================================
// GEMINI API HELPER
// ==========================================
async function callGemini(prompt, systemInstruction, isJson = false) {
    const apiKey = localStorage.getItem('gemini_api_key');
    if (!apiKey) {
        alert('Please configure your Gemini API Key in the settings first.');
        settingsModal.classList.remove('hidden');
        return null;
    }
    
    flameWrapper.classList.add('thinking');
    candleEnvironment.classList.add('thinking');
    
    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
        const body = {
            contents: [{ parts: [{ text: prompt }] }],
            systemInstruction: { parts: [{ text: systemInstruction }] }
        };
        if (isJson) {
            body.generationConfig = {
                responseMimeType: "application/json"
            };
        }
        
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error?.message || 'Gemini API Error');
        }
        
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        return text;
    } catch (e) {
        console.error(e);
        alert('AI Error: ' + e.message);
        return null;
    } finally {
        flameWrapper.classList.remove('thinking');
        candleEnvironment.classList.remove('thinking');
    }
}

// ==========================================
// AI PANEL & SETTINGS INTERACTION
// ==========================================

// Toggle AI panel
aiToggleBtn.addEventListener('click', () => {
    appContainer.classList.toggle('ai-active');
    aiPanel.classList.toggle('hidden-panel');
});

closeAiBtn.addEventListener('click', () => {
    appContainer.classList.remove('ai-active');
    aiPanel.classList.add('hidden-panel');
});

// Settings Modal controls
settingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
});

closeSettingsBtn.addEventListener('click', () => {
    settingsModal.classList.add('hidden');
});

saveSettingsBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (key) {
        localStorage.setItem('gemini_api_key', key);
        alert('API Key saved successfully!');
        settingsModal.classList.add('hidden');
    } else {
        localStorage.removeItem('gemini_api_key');
        alert('API Key cleared.');
        settingsModal.classList.add('hidden');
    }
});

// Tab switching
tabPlanner.addEventListener('click', () => {
    tabPlanner.classList.add('active');
    tabChat.classList.remove('active');
    panelPlanner.classList.remove('hidden');
    panelChat.classList.add('hidden');
});

tabChat.addEventListener('click', () => {
    tabChat.classList.add('active');
    tabPlanner.classList.remove('active');
    panelChat.classList.remove('hidden');
    panelPlanner.classList.add('hidden');
});

// ==========================================
// AI PLANNER IMPLEMENTATION
// ==========================================
generatePlanBtn.addEventListener('click', async () => {
    const goal = aiGoalInput.value.trim();
    if (!goal) {
        alert('Please enter what you are studying.');
        return;
    }
    
    generatePlanBtn.disabled = true;
    generatePlanBtn.textContent = 'Generating Plan...';
    
    const systemPrompt = `You are an expert study planning engine. Your job is to analyze a study topic/goal and design a realistic, high-efficiency study schedule containing up to 4 focus blocks (each between 15 and 90 minutes) and corresponding breaks (between 3 and 20 minutes). Give specific, actionable descriptions of what the user should achieve in each block to make progress on the goal.
You MUST output ONLY a JSON array of objects. Do not write any markdown code blocks or explanations outside of it.
JSON structure:
[
  {
    "title": "Short descriptive title of the block",
    "focus_minutes": 25,
    "break_minutes": 5,
    "description": "Actionable task for this focus duration."
  }
]`;
    
    const responseText = await callGemini(`Study goal: "${goal}"`, systemPrompt, true);
    
    generatePlanBtn.disabled = false;
    generatePlanBtn.textContent = 'Generate Plan';
    
    if (responseText) {
        try {
            const blocks = JSON.parse(responseText.trim());
            if (Array.isArray(blocks) && blocks.length > 0) {
                aiPlanBlocks = blocks;
                renderPlanBlocks();
                planOutput.classList.remove('hidden');
            } else {
                throw new Error("Invalid plan structure");
            }
        } catch (err) {
            console.error("Failed to parse JSON response:", responseText, err);
            alert("Could not understand the AI's response. Please try again.");
        }
    }
});

function renderPlanBlocks() {
    planBlocksList.innerHTML = '';
    aiPlanBlocks.forEach((block, index) => {
        const item = document.createElement('div');
        item.className = 'plan-item';
        item.innerHTML = `
            <div class="plan-item-header">
                <span class="plan-item-title">${block.title}</span>
                <span>
                    <span class="plan-item-focus">${block.focus_minutes}m</span> / 
                    <span class="plan-item-break">${block.break_minutes}m</span>
                </span>
            </div>
            <div class="plan-item-desc">${block.description}</div>
        `;
        planBlocksList.appendChild(item);
    });
}

applyPlanBtn.addEventListener('click', () => {
    if (aiPlanBlocks.length === 0) return;
    
    let aiOption = document.getElementById('ai-plan-option');
    if (!aiOption) {
        aiOption = document.createElement('option');
        aiOption.id = 'ai-plan-option';
        aiOption.value = 'ai-plan';
        techniqueSelect.appendChild(aiOption);
    }
    
    aiOption.textContent = `AI Plan: ${aiPlanBlocks[0].title.substring(0, 15)}...`;
    techniqueSelect.value = 'ai-plan';
    currentAiBlockIndex = 0;
    
    manualInputsDiv.classList.add('hidden');
    
    // Close panel
    appContainer.classList.remove('ai-active');
    aiPanel.classList.add('hidden-panel');
    
    resetTimer();
});

// ==========================================
// AI CHAT COMPANION IMPLEMENTATION
// ==========================================
function getChatPrompt(newUserMessage) {
    let compiled = "";
    const startIdx = Math.max(0, chatHistory.length - 10);
    for (let i = startIdx; i < chatHistory.length; i++) {
        compiled += `${chatHistory[i].role === 'user' ? 'User' : 'Flame'}: ${chatHistory[i].text}\n`;
    }
    compiled += `User: ${newUserMessage}\nFlame:`;
    return compiled;
}

async function sendChatMessage(messageText) {
    if (!messageText.trim()) return;
    
    appendMessage(messageText, 'user');
    chatInput.value = '';
    
    const prompt = getChatPrompt(messageText);
    chatHistory.push({ role: 'user', text: messageText });
    
    const systemPrompt = `You are the friendly, motivating spirit of the candle flame. You act as a supportive study companion. Answer user questions concisely (under 4 sentences), explain complex concepts easily, or quiz the user on what they are studying. If they ask to be quizzed, present ONE question at a time and wait for their answer. Keep your tone mystical, warm, and helpful.`;
    
    const responseText = await callGemini(prompt, systemPrompt, false);
    
    if (responseText) {
        const cleanedResponse = responseText.trim();
        appendMessage(cleanedResponse, 'ai');
        chatHistory.push({ role: 'model', text: cleanedResponse });
    }
}

function appendMessage(text, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${sender === 'user' ? 'user-msg' : sender === 'system' ? 'system-msg' : 'ai-msg'}`;
    msgDiv.textContent = text;
    chatMessages.appendChild(msgDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

sendChatBtn.addEventListener('click', () => {
    sendChatMessage(chatInput.value);
});

chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        sendChatMessage(chatInput.value);
    }
});

// Quick chips triggers
const quickChips = document.querySelectorAll('.chip-btn');
quickChips.forEach(chip => {
    chip.addEventListener('click', () => {
        const prompt = chip.getAttribute('data-prompt');
        sendChatMessage(prompt);
    });
});

// Load key on init if exists
const savedKey = localStorage.getItem('gemini_api_key');
if (savedKey) {
    apiKeyInput.value = savedKey;
}

// Init
loadConfiguration();
