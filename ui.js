// ui.js
// 负责绑定 DOM 元素、更新计数器、频道选择逻辑、生成按钮、复制等

import { splitLines, getLineUnits, generateMacroFromLines } from './core.js';
import { playMacroPreview } from './preview.js';
import { loadActionData } from './actions.js'; // 如果需要初始化动作库

// DOM 元素
const rawTextEl = document.getElementById('rawText');
const lineCounterEl = document.getElementById('lineCounter');
const autoWaitCheck = document.getElementById('autoWait');
const waitNewLineCheck = document.getElementById('waitNewLine');
const waitSecondsInput = document.getElementById('waitSeconds');
const channelSelect = document.getElementById('channelSelect');
const generateBtn = document.getElementById('generateBtn');
const macroOutput = document.getElementById('macroOutput');
const copyBtn = document.getElementById('copyBtn');
const playMacroBtn = document.getElementById('playMacroBtn');
const macroPreviewEl = document.getElementById('macroPreview');
const previewPlayerName = document.getElementById('previewPlayerName');

const MAX_INPUT_LINES = 15;

function getSelectedChatCommand() {
    const val = channelSelect.value;
    // 通讯贝联动部分（如果存在动态数字下拉框）
    const linkNumberDiv = document.getElementById('linkNumberDiv');
    const linkNumber = document.getElementById('linkNumber');
    if (val === 'link' && linkNumber) {
        return `/l${linkNumber.value}`;
    }
    if (val === 'cwlink' && linkNumber) {
        return `/cwl${linkNumber.value}`;
    }
    return val;
}

function updateLineCounter() {
    if (!lineCounterEl) return;
    const useAutoWait = autoWaitCheck.checked;
    const waitSec = parseFloat(waitSecondsInput.value) || 3;
    const waitOnNewLine = waitNewLineCheck.checked;
    const lines = splitLines(rawTextEl.value);
    let total = 0;
    for (const line of lines) {
        total += getLineUnits(line, useAutoWait, waitSec, waitOnNewLine);
    }
    lineCounterEl.textContent = `${total}/${MAX_INPUT_LINES}`;
    lineCounterEl.classList.toggle('is-limit', total >= MAX_INPUT_LINES);
}

function generateMacro() {
    const rawText = rawTextEl.value;
    if (!rawText.trim()) {
        macroOutput.value = '// 请输入内容';
        return;
    }
    const lines = splitLines(rawText);
    const options = {
        useAutoWait: autoWaitCheck.checked,
        defaultWaitSec: parseFloat(waitSecondsInput.value) || 3,
        waitOnNewLine: waitNewLineCheck.checked,
        chatCmd: getSelectedChatCommand()
    };
    const outputLines = generateMacroFromLines(lines, options);
    macroOutput.value = outputLines.join('\n');
}

function copyToClipboard() {
    macroOutput.select();
    document.execCommand('copy');
}

function onPlayMacro() {
    const macroText = macroOutput.value;
    const name = previewPlayerName?.value.trim() || '';
    playMacroPreview(macroText, macroPreviewEl, name);
}

// 通讯贝/跨服贝联动（如果页面上有对应元素）
function initChannelLink() {
    const linkNumberDiv = document.getElementById('linkNumberDiv');
    if (!linkNumberDiv) return;
    const channelSelectElem = channelSelect;
    function toggle() {
        const val = channelSelectElem.value;
        if (val === 'link' || val === 'cwlink') {
            linkNumberDiv.style.display = 'block';
        } else {
            linkNumberDiv.style.display = 'none';
        }
    }
    channelSelectElem.addEventListener('change', toggle);
    toggle();
}

// 绑定事件
rawTextEl.addEventListener('input', updateLineCounter);
waitNewLineCheck.addEventListener('change', updateLineCounter);
autoWaitCheck.addEventListener('change', updateLineCounter);
waitSecondsInput.addEventListener('input', updateLineCounter);
generateBtn.addEventListener('click', generateMacro);
copyBtn.addEventListener('click', copyToClipboard);
if (playMacroBtn) playMacroBtn.addEventListener('click', onPlayMacro);

initChannelLink();
updateLineCounter();

// 可选：加载动作库（如果有动作列表元素）
if (document.getElementById('emoteList')) {
    loadActionData();
}