// 动作库数据从 emotes.json 异步加载
let actionMap = {};
let allActionNames = [];
let actionDataLoaded = false;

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
const emoteListDiv = document.getElementById('emoteList');
const emoteSearchInput = document.getElementById('emoteSearch');
const emoteSearchResultsDiv = document.getElementById('emoteSearchResults');
const MAX_INPUT_LINES = 15;
let macroPreviewRunId = 0;

function splitInputLines(text) {
    if (!text) {
        return [];
    }

    return text.split(/\r?\n/);
}

function getActionLineInfo(line) {
    const trimmedLine = line.trim();
    const actionMatch = trimmedLine.match(/^\/([^\s]+)(?:\s+(.*))?$/);

    if (!actionMatch) {
        return {
            isAction: false,
            actionName: '',
            description: '',
            isKnownMotionAction: false
        };
    }

    const actionName = actionMatch[1];
    const description = (actionMatch[2] || '').trim();
    const isKnownMotionAction = !!(actionMap[actionName] && actionMap[actionName].motion);

    return {
        isAction: true,
        actionName,
        description,
        isKnownMotionAction
    };
}

function parseMacroLine(line) {
    const trimmedLine = line.trim();
    if (trimmedLine === '') {
        return null;
    }

    const waitOnlyMatch = trimmedLine.match(/^<wait\.(\d+(?:\.\d+)?)>$/);
    if (waitOnlyMatch) {
        return {
            type: 'wait',
            text: trimmedLine,
            waitSec: parseFloat(waitOnlyMatch[1]),
            displayText: ''
        };
    }

    const inlineWaitMatch = trimmedLine.match(/^(.*)\s+<wait\.(\d+(?:\.\d+)?)>$/);
    const commandText = inlineWaitMatch ? inlineWaitMatch[1].trim() : trimmedLine;
    const waitSec = inlineWaitMatch ? parseFloat(inlineWaitMatch[2]) : null;

    if (/^\/[^\s]+\s+motion$/.test(commandText)) {
        return {
            type: 'motion',
            text: commandText,
            waitSec,
            displayText: ''
        };
    }

    if (commandText.startsWith('/emote ')) {
        return {
            type: 'emote',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/emote\s+/, '')
        };
    }

    if (commandText.startsWith('/s ')) {
        return {
            type: 'say',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/s\s+/, '')
        };
    }

    if (commandText.startsWith('/y ')) {
        return {
            type: 'yell',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/y\s+/, '')
        };
    }

    if (commandText.startsWith('/p ')) {
        return {
            type: 'party',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/p\s+/, '')
        };
    }

    if (commandText.startsWith('/a ')) {
        return {
            type: 'alliance',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/a\s+/, '')
        };
    }

    if (commandText.startsWith('/fc ')) {
        return {
            type: 'fc',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/fc\s+/, '')
        };
    }

    if (/^\/(l|cwl)\d+\s/i.test(commandText)) {
        return {
            type: 'green',
            text: commandText,
            waitSec,
            displayText: commandText.replace(/^\/[^\s]+\s+/, '')
        };
    }

    return {
        type: 'default',
        text: commandText,
        waitSec,
        displayText: commandText
    };
}

function getMacroLineColorClass(lineType) {
    switch (lineType) {
        case 'emote': return 'preview-line-emote';
        case 'say': return 'preview-line-white';
        case 'yell': return 'preview-line-yellow';
        case 'party': return 'preview-line-blue';
        case 'alliance': return 'preview-line-orange';
        case 'fc': return 'preview-line-grayblue';
        case 'green': return 'preview-line-green';
        default: return 'preview-line-default';
    }
}

function appendPreviewLine(container, text, className, active = false) {
    const lineEl = document.createElement('div');
    lineEl.className = `macro-preview-line ${className}${active ? ' is-active' : ''}`;
    lineEl.textContent = text;
    container.appendChild(lineEl);
    lineEl.scrollIntoView({ block: 'nearest' });
    return lineEl;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function getPreviewDisplayText(parsedLine) {
    if (!parsedLine) {
        return '';
    }

    return parsedLine.text;
}

async function playMacroPreview() {
    if (!macroPreviewEl) {
        return;
    }

    const macroText = (macroOutput.value || '').trim();
    if (!macroText) {
        macroPreviewEl.innerHTML = '<div class="loading">请先生成宏</div>';
        return;
    }

    const previewPlayerName = document.getElementById('previewPlayerName')?.value.trim() || '';
    const runId = ++macroPreviewRunId;
    const lines = macroText.split(/\r?\n/);
    macroPreviewEl.innerHTML = '';

    for (const rawLine of lines) {
        if (runId !== macroPreviewRunId) {
            return;
        }

        const parsedLine = parseMacroLine(rawLine);
        if (!parsedLine) {
            continue;
        }

        if (parsedLine.type === 'wait') {
            await sleep(parsedLine.waitSec * 1000);
            continue;
        }

        if (parsedLine.type === 'motion') {
            // 提取动作名：例如 "/挥手 motion" -> "挥手"
            let actionName = parsedLine.text;
            actionName = actionName.replace(/^\//, '').replace(/\s+motion.*$/, '');
            const displayText = `（${actionName}）`;
            appendPreviewLine(macroPreviewEl, displayText, 'preview-line-motion', false);
            if (parsedLine.waitSec !== null) {
                await sleep(parsedLine.waitSec * 1000);
            }
            continue;
        }

        //对于emote类型，如果设置了预览角色名，则在显示文本前加上角色名
        let displayText = parsedLine.displayText;
        if (parsedLine.type === 'emote' && previewPlayerName) {
            displayText = `${previewPlayerName}${displayText}`;
        } else if (parsedLine.type === 'emote') {
            displayText = `玩家${displayText}`;
        }

        macroPreviewEl.querySelectorAll('.is-active').forEach(activeLine => activeLine.classList.remove('is-active'));
        appendPreviewLine(macroPreviewEl, displayText, getMacroLineColorClass(parsedLine.type), false);
        if (parsedLine.waitSec !== null) {
            await sleep(parsedLine.waitSec * 1000);
        }
    }
}

function analyzeInputLine(line, useAutoWait, defaultWaitSec) {
    const parsedLine = parseLineWithOptionalWait(line, useAutoWait, defaultWaitSec);
    const content = parsedLine.content.trim();

    return {
        content,
        waitSec: parsedLine.waitSec,
        hasWait: parsedLine.waitSec !== null,
        actionInfo: getActionLineInfo(content)
    };
}

function getLineBudgetUnits(lineInfo, waitOnNewLineEnabled, useAutoWait) {
    if (lineInfo.content === '') {
        return 0;
    }

    if (!waitOnNewLineEnabled) {
        return 1;
    }

    if (lineInfo.actionInfo.isKnownMotionAction) {
        return lineInfo.actionInfo.description === '' ? 1 : 2;
    }

    if (useAutoWait || lineInfo.hasWait) {
        return 2;
    }

    return 1;
}

function getBudgetedText(text, waitOnNewLineEnabled) {
    const lines = splitInputLines(text);
    let totalUnits = 0;
    const keptLines = [];
    const useAutoWait = autoWaitCheck ? autoWaitCheck.checked : false;
    const defaultWaitSec = parseFloat(waitSecondsInput.value) || 3;

    for (const line of lines) {
        const lineInfo = analyzeInputLine(line, useAutoWait, defaultWaitSec);
        const lineUnits = getLineBudgetUnits(lineInfo, waitOnNewLineEnabled, useAutoWait);
        if (totalUnits + lineUnits > MAX_INPUT_LINES) {
            break;
        }

        if (lineInfo.content === '') {
            continue;
        }

        keptLines.push(line);
        totalUnits += lineUnits;
    }

    return keptLines.join('\n');
}

// function enforceMaxInputLines() {
//     const waitOnNewLineEnabled = waitNewLineCheck ? waitNewLineCheck.checked : false;
//     const budgetedText = getBudgetedText(rawTextEl.value, waitOnNewLineEnabled);
//     if (budgetedText === rawTextEl.value) {
//         return;
//     }

//     rawTextEl.value = budgetedText;
// }

function updateLineCounter() {
    if (!lineCounterEl) {
        return;
    }

    const waitOnNewLineEnabled = waitNewLineCheck ? waitNewLineCheck.checked : false;
    const useAutoWait = autoWaitCheck ? autoWaitCheck.checked : false;
    const defaultWaitSec = parseFloat(waitSecondsInput.value) || 3;
    const lines = splitInputLines(rawTextEl.value);
    const lineCount = lines.reduce((total, line) => {
        const lineInfo = analyzeInputLine(line, useAutoWait, defaultWaitSec);
        return total + getLineBudgetUnits(lineInfo, waitOnNewLineEnabled, useAutoWait);
    }, 0);
    lineCounterEl.textContent = `${lineCount}/${MAX_INPUT_LINES}`;
    lineCounterEl.classList.toggle('is-limit', lineCount >= MAX_INPUT_LINES);
}

// 生成动作按钮列表（支持搜索）
function renderEmoteButtons(targetElement, names, emptyMessage) {
    if (!names.length) {
        targetElement.innerHTML = `<div class="loading">${emptyMessage}</div>`;
        return;
    }

    const buttonsHtml = names.map(name => `<button data-emote="${name}">${name}</button>`).join('');
    targetElement.innerHTML = buttonsHtml;

    targetElement.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            const emoteName = btn.getAttribute('data-emote');
            insertEmoteToInput(emoteName);
        });
    });
}

function populateEmoteList() {
    if (!actionDataLoaded) {
        emoteListDiv.innerHTML = '<div class="loading">加载动作库中...</div>';
        return;
    }

    if (!allActionNames.length) {
        emoteListDiv.innerHTML = '<div class="loading">暂无动作数据</div>';
        return;
    }

    renderEmoteButtons(emoteListDiv, allActionNames, '暂无动作数据');
}

function renderEmoteSearchResults(searchText = '') {
    if (!emoteSearchResultsDiv) {
        return;
    }

    if (!actionDataLoaded) {
        emoteSearchResultsDiv.innerHTML = '<div class="loading">加载动作库中...</div>';
        return;
    }

    const query = searchText.trim();
    if (query === '') {
        emoteSearchResultsDiv.innerHTML = '<div class="loading">输入关键词后显示搜索结果</div>';
        return;
    }

    const lowerSearch = query.toLowerCase();
    const filteredNames = allActionNames.filter(name => name.toLowerCase().includes(lowerSearch));

    if (filteredNames.length === 0) {
        emoteSearchResultsDiv.innerHTML = '<div class="loading">😢 没有找到匹配的动作</div>';
        return;
    }

    renderEmoteButtons(emoteSearchResultsDiv, filteredNames, '😢 没有找到匹配的动作');
}

//在光标位置插入 /动作名 
function insertEmoteToInput(emoteName) {
    const textarea = rawTextEl;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const insertText = `/${emoteName} `;
    const newText = text.substring(0, start) + insertText + text.substring(end);
    textarea.value = newText;
    const newCursorPos = start + insertText.length;
    textarea.setSelectionRange(newCursorPos, newCursorPos);
    textarea.focus();
}

//搜索框事件
if (emoteSearchInput) {
    emoteSearchInput.addEventListener('input', (e) => {
        renderEmoteSearchResults(e.target.value);
    });
}

if (rawTextEl) {
    rawTextEl.addEventListener('input', () => {
        // enforceMaxInputLines();
        updateLineCounter();
    });
}

if (waitNewLineCheck) {
    waitNewLineCheck.addEventListener('change', () => {
        // enforceMaxInputLines();
        updateLineCounter();
    });
}

function parseLineWithOptionalWait(line, useAutoWait, defaultWaitSec) {
    if (useAutoWait) {
        return {
            content: line,
            waitSec: defaultWaitSec,
            hasWait: true
        };
    }

    const explicitWaitMatch = line.match(/^(.*?)(?:\s+(\d+(?:\.\d+)?))$/);
    if (explicitWaitMatch && explicitWaitMatch[1].trim() !== '') {
        return {
            content: explicitWaitMatch[1].trim(),
            waitSec: parseFloat(explicitWaitMatch[2]),
            hasWait: true
        };
    }

    return {
        content: line,
        waitSec: null,
        hasWait: false
    };
}

function appendWaitSuffix(waitSec) {
    return waitSec !== null ? ` <wait.${waitSec}>` : '';
}

function getSelectedChatCommand() {
    return channelSelect && channelSelect.value ? channelSelect.value : '/s';
}

function pushLineWithWait(macroLines, lineText, waitSec, waitOnNewLine) {
    if (waitSec === null) {
        macroLines.push(lineText);
        return;
    }

    if (waitOnNewLine) {
        macroLines.push(lineText);
        macroLines.push(`<wait.${waitSec}>`);
        return;
    }

    macroLines.push(`${lineText} <wait.${waitSec}>`);
}

//生成宏
function generateMacro() {
    const playerName = document.getElementById('playerName')?.value.trim() || '';
    const rawText = rawTextEl.value;
    if (!rawText.trim()) {
        macroOutput.value = '// 请输入内容';
        return;
    }

    const lines = rawText.split(/\r?\n/);
    const waitSec = parseFloat(waitSecondsInput.value) || 3;
    const addWait = autoWaitCheck.checked;
    const waitOnNewLine = waitNewLineCheck ? waitNewLineCheck.checked : false;
    const chatCommand = getSelectedChatCommand();

    let macroLines = [];

    for (let line of lines) {
        if (line.trim() === '') continue;

        const lineInfo = analyzeInputLine(line, addWait, waitSec);

        if (lineInfo.actionInfo.isAction) {
            const actionName = lineInfo.actionInfo.actionName;
            const description = lineInfo.actionInfo.description;
            const motionActionInfo = actionMap[actionName];

            // if (motionActionInfo && motionActionInfo.motion) {
                const lineWaitSec = lineInfo.waitSec;
                if (description !== '') {
                    // 如果有描述，先输出 /emote 描述
                    macroLines.push(`/emote ${description}`);
                    // 动作行改为 /动作名 motion，并把 wait 直接附在同一行
                    const motionLine = `/${actionName} motion` + (lineWaitSec !== null ? ` <wait.${lineWaitSec}>` : '');
                    macroLines.push(motionLine);
                } else {
                    // 无描述时只生成 motion
                    const motionLine = `/${actionName} motion` + (lineWaitSec !== null ? ` <wait.${lineWaitSec}>` : '');
                    macroLines.push(motionLine);
                }
            // }
            // }
            // } else {
            //     // 未知动作当作普通对话
            //     pushLineWithWait(macroLines, `${chatCommand} ${lineInfo.content}`, lineInfo.waitSec, waitOnNewLine);
            // }
        } else {
            // 普通对话
            pushLineWithWait(macroLines, `${chatCommand} ${lineInfo.content}`, lineInfo.waitSec, waitOnNewLine);
        }
    }

    macroOutput.value = macroLines.join('\n');
}

// 复制到剪贴板
function copyToClipboard() {
    macroOutput.select();
    document.execCommand('copy');
    // alert('已复制到剪贴板');
}

if (playMacroBtn) {
    playMacroBtn.addEventListener('click', playMacroPreview);
}

async function loadActionData() {
    try {
        const response = await fetch('emotes.json');
        if (!response.ok) {
            throw new Error(`加载失败: ${response.status}`);
        }

        const data = await response.json();
        actionMap = data && typeof data === 'object' ? data : {};
        allActionNames = Object.keys(actionMap).sort();
        actionDataLoaded = true;
        populateEmoteList();
        renderEmoteSearchResults(emoteSearchInput ? emoteSearchInput.value : '');
        updateLineCounter();
    } catch (error) {
        actionDataLoaded = true;
        allActionNames = [];
        emoteListDiv.innerHTML = '<div class="loading">动作库加载失败，请检查 emotes.json</div>';
        if (emoteSearchResultsDiv) {
            emoteSearchResultsDiv.innerHTML = '<div class="loading">动作库加载失败，请检查 emotes.json</div>';
        }
        updateLineCounter();
        console.error('Failed to load emotes.json:', error);
    }
}

// 绑定事件
generateBtn.addEventListener('click', generateMacro);
copyBtn.addEventListener('click', copyToClipboard);

// 初始化动作库显示
populateEmoteList();
renderEmoteSearchResults(emoteSearchInput ? emoteSearchInput.value : '');
updateLineCounter();
loadActionData();